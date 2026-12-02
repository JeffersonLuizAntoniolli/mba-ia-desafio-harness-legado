import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))
const local = path.join(root, '.local')
const project = `balcao-${crypto.createHash('sha256').update(root).digest('hex').slice(0, 12)}`
const action = process.argv[2]
if (!['up', 'down'].includes(action)) throw new Error('Use: node scripts/env.mjs up|down')
if (process.platform === 'win32') throw new Error('Execute no Ubuntu/WSL, Linux ou macOS.')
function run(command, args, cwd = root, capture = false) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit', maxBuffer: 8 * 1024 * 1024 })
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${result.error?.message || result.stderr || `código ${result.status}`}`)
  return result.stdout?.trim()
}
const compose = args => run('docker', ['compose', '-p', project, ...args])
run('docker', ['info'], root, true)
fs.mkdirSync(local, { recursive: true })
// Exclusive file prevents two invocations of up/down racing for the same copy.
const lock = path.join(local, 'operation.lock')
let handle
try { handle = fs.openSync(lock, 'wx') } catch { throw new Error(`Outra operação está em andamento. Se foi interrompida, confira os processos antes de remover ${lock}.`) }
try {
  if (action === 'down') {
    compose(['down', '--remove-orphans'])
    fs.rmSync(path.join(local, 'state.json'), { force: true })
    console.log(`Cópia ${project} parada. Banco e anexos preservados.`)
  } else {
    run('git', ['rev-parse', '--show-toplevel'], root, true)
    for (const folder of ['.', 'api', 'web']) {
      const cwd = path.join(root, folder)
      const stamp = path.join(local, `deps-${folder === '.' ? 'root' : folder}.sha256`)
      const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(cwd, 'package-lock.json'))).digest('hex')
      if (!fs.existsSync(path.join(cwd, 'node_modules')) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== digest) {
        run('npm', ['ci'], cwd)
        fs.writeFileSync(stamp, digest)
      }
    }
    run('git', ['config', '--local', 'core.hooksPath', '.githooks'])
    fs.chmodSync(path.join(root, '.githooks/pre-commit'), 0o755)
    fs.mkdirSync(path.join(local, 'uploads'), { recursive: true })
    compose(['up', '-d', '--build', '--wait', '--wait-timeout', '180'])
    function port(service, target) {
      return run('docker', ['compose', '-p', project, 'port', service, String(target)], root, true).split(':').at(-1)
    }
    const state = { project, api: `http://localhost:${port('api', 4000)}`, web: `http://localhost:${port('web', 5173)}`,
      database: `postgresql://balcao:balcao@localhost:${port('db', 5432)}/balcao`, volume: `${project}_pgdata`, uploads: path.join(local, 'uploads') }
    fs.writeFileSync(path.join(local, 'state.json'), JSON.stringify(state, null, 2) + '\n')
    console.log(`\nCópia: ${project}\nAPI: ${state.api}\nFront: ${state.web}\nBanco: ${state.database}\nVolume: ${state.volume}\nAnexos: ${state.uploads}\nIA: fake\nHook: .githooks/pre-commit`)
  }
} finally {
  fs.closeSync(handle)
  fs.unlinkSync(lock)
}
