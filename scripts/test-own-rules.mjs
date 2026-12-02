import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
for (const id of ['G11', 'G12']) {
  const relative = `api/src/services/exemplo-${id.toLowerCase()}.ts`
  const file = path.join(root, relative)
  if (fs.existsSync(file)) throw new Error(`Não sobrescrever: ${file}`)
  fs.copyFileSync(path.join(root, 'harness-examples', `${id}.ts.modelo`), file)
  try {
    const result = spawnSync(process.execPath, ['scripts/gates.mjs'], { cwd: root, encoding: 'utf8' })
    const found = result.stdout.split('\n').some(line => line.startsWith(`${id} ${relative} `))
    if (result.status === 0 || !found) throw new Error(`${id} não foi barrada: ${result.stdout}\n${result.stderr}`)
    console.log(`${id}: barrada com ID e arquivo corretos`)
  } finally { fs.unlinkSync(file) }
}
