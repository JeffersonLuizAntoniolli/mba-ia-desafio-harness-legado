import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { ESLint } from 'eslint'
import { architecture } from './architecture.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(root)
const problems = []
const relative = file => path.relative(root, path.resolve(file)).replaceAll('\\', '/')
const add = (id, file, message) => problems.push(`${id} ${relative(file)} ${String(message).replaceAll(/\s+/g, ' ')}`)
const quick = process.argv.includes('--quick')
function run(program, args, cwd = root) {
  return spawnSync(program, args, { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, FORCE_COLOR: '0', AI_MODE: 'fake', DATABASE_URL: 'postgresql://unused:unused@localhost:1/unit', NODE_ENV: 'test' } })
}
async function check(id, action) {
  console.log(`Verificando ${id}...`)
  try { await action() } catch (error) { add(id, 'scripts/gates.mjs', error.stack || error.message) }
}
await check('G1', () => {
  for (const project of ['api', 'web']) {
    const config = ts.readConfigFile(`${project}/tsconfig.json`, ts.sys.readFile)
    if (config.error) { add('G1', `${project}/tsconfig.json`, ts.flattenDiagnosticMessageText(config.error.messageText, ' ')); continue }
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, path.resolve(project))
    const program = ts.createProgram(parsed.fileNames, { ...parsed.options, configFilePath: path.resolve(project, 'tsconfig.json'), noEmit: true })
    for (const diagnostic of [...parsed.errors, ...ts.getPreEmitDiagnostics(program)]) {
      add('G1', diagnostic.file?.fileName || `${project}/tsconfig.json`, `TS${diagnostic.code} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`)
    }
  }
})
await check('G2', async () => {
  const eslint = new ESLint({ cwd: root })
  const results = await eslint.lintFiles(['api/src', 'api/prisma', 'api/test', 'api/*.mts', 'web/src', 'web/vite.config.ts'])
  for (const result of results) for (const message of result.messages) {
    if (message.severity) add('G2', result.filePath, `${message.line}:${message.column} ${message.ruleId || 'parse'} ${message.message}`)
  }
})
if (!quick) {
  await check('G3', () => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-unit-'))
    const output = path.join(temp, 'results.json')
    const result = run(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--reporter=json', '--outputFile', output], path.resolve('api'))
    let report
    try { report = JSON.parse(fs.readFileSync(output, 'utf8')) } catch { /* A crashed runner must also fail the gate. */ }
    if (report) for (const suite of report.testResults || []) {
      if (suite.status !== 'passed') add('G3', suite.name, suite.message || suite.assertionResults.filter(t => t.status === 'failed').map(t => t.fullName).join('; '))
    }
    if (result.status !== 0 && !problems.some(x => x.startsWith('G3 '))) add('G3', 'api/vitest.config.mts', result.stderr || result.stdout || result.error)
    if (!report) add('G3', 'api/vitest.config.mts', 'Relatório de testes ausente ou inválido')
    if (result.status === 0) console.log(`G3: ${report?.numPassedTests ?? '?'} testes passaram`)
    fs.rmSync(temp, { recursive: true, force: true })
  })
  await check('G4–G9 / G11–G12', () => architecture(root, add))
  await check('G10', () => {
    const result = run(process.execPath, ['node_modules/knip/bin/knip.js', '--workspace', 'api', '--workspace', 'web', '--reporter', 'json', '--no-progress'])
    const report = JSON.parse(result.stdout)
    for (const file of report.files || []) add('G10', file, 'arquivo sem uso')
    for (const issue of report.issues || []) {
      for (const [kind, entries] of Object.entries(issue)) {
        if (kind === 'file' || !Array.isArray(entries)) continue
        for (const item of entries) add('G10', issue.file, `${kind}: ${item.name || item.symbol || JSON.stringify(item)}`)
      }
    }
    if (result.status !== 0 && !problems.some(x => x.startsWith('G10 '))) add('G10', 'knip.json', result.stderr || 'Knip não concluiu')
  })
}
console.log('\nLista final de violações:')
for (const problem of [...new Set(problems)].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) console.log(problem)
console.log(problems.length ? `${problems.length} violação(ões).` : 'Nenhuma violação. Gates aprovados.')
process.exitCode = problems.length ? 1 : 0
import fs from 'node:fs'
import os from 'node:os'
