import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { describe, it } from 'node:test'

import { Linter } from 'eslint'

import plugin from './index.js'

const manifest = createRequire(import.meta.url)('../package.json')

describe('eslint-plugin-lumen', () => {
  it('names itself after the package and registers the lumen namespace', () => {
    assert.deepEqual(plugin.meta, { name: manifest.name, namespace: 'lumen', version: manifest.version })
    assert.deepEqual(Object.keys(plugin.rules).sort(), ['no-deprecated-imports', 'no-internal-imports'])
  })

  it('ships a self-contained flat recommended config', () => {
    const { recommended } = plugin.configs

    assert.equal(recommended.plugins?.lumen, plugin)
    assert.deepEqual(recommended.rules, { 'lumen/no-deprecated-imports': 'warn', 'lumen/no-internal-imports': 'error' })
  })

  it('reports through the recommended config with the configured severities', () => {
    const code = [
      "import { Button } from '@santi020k/lumen-react/dist/index.js'",
      "import { Note } from '@santi020k/lumen-react'",
      "import '@santi020k/lumen-react/styles/components/particles.css'",
      ''
    ].join('\n')

    const messages = new Linter().verify(code, [plugin.configs.recommended], 'page.js')

    assert.deepEqual(
      messages.map(({ line, ruleId, severity }) => ({ line, ruleId, severity })),
      [
        { line: 1, ruleId: 'lumen/no-internal-imports', severity: 2 },
        { line: 2, ruleId: 'lumen/no-deprecated-imports', severity: 1 },
        { line: 3, ruleId: 'lumen/no-deprecated-imports', severity: 1 }
      ]
    )
  })
})
