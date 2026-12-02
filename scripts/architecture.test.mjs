import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { architecture } from './architecture.mjs'

function detected(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-graph-'))
  try {
    for (const project of ['api', 'web']) {
      fs.mkdirSync(path.join(root, project, 'src'), { recursive: true })
      fs.writeFileSync(path.join(root, project, 'tsconfig.json'), JSON.stringify({ compilerOptions: { moduleResolution: 'Node' } }))
    }
    for (const [file, content] of Object.entries(files)) fs.writeFileSync(path.join(root, 'api/src', file), content)
    const cycles = new Set()
    architecture(root, (id, file) => { if (id === 'G9') cycles.add(path.basename(file)) })
    return cycles
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
}

test('G9 reports every file in overlapping cycles, including type-only edges', () => {
  assert.deepEqual(detected({
    'a.ts': "import './b'; import './c'",
    'b.ts': "import './a'; export type B = string",
    'c.ts': "import type { B } from './b'; export type C = B",
  }), new Set(['a.ts', 'b.ts', 'c.ts']))
})

test('G9 detects a self import', () => {
  assert.deepEqual(detected({ 'self.ts': "import './self'" }), new Set(['self.ts']))
})

test('G9 does not flag a shared dependency without cycles', () => {
  assert.deepEqual(detected({
    'a.ts': "import './b'; import './c'", 'b.ts': "import './c'", 'c.ts': 'export const value = 1',
  }), new Set())
})
