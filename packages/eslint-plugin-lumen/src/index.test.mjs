import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { describe, it } from 'node:test'

import { Linter } from 'eslint'
import { registry as biomeRegistry } from '../../lumen-biome/css/registry.js'
import plugin from './index.js'
import { registry } from './registry.js'

const manifest = createRequire(import.meta.url)('../package.json')

describe('eslint-plugin-lumen', () => {
  it('names itself after the package and registers the lumen namespace', () => {
    assert.deepEqual(plugin.meta, { name: manifest.name, namespace: 'lumen', version: manifest.version })
    assert.deepEqual(Object.keys(plugin.rules).sort(), Object.keys(registry).sort())
    assert.deepEqual(biomeRegistry, registry)
  })

  it('ships self-contained presets for every registered rule', () => {
    const { recommended, strict, migration } = plugin.configs
    assert.equal(recommended.plugins.lumen, plugin)
    assert.equal(recommended.rules['lumen/no-implicit-secret-embedding'], 'error')
    assert.equal(recommended.rules['lumen/prefer-typography-tokens'], undefined)
    for (const name of Object.keys(registry)) {
      assert.ok(['warn', 'error'].includes(strict.rules[`lumen/${name}`]))
      assert.equal(migration.rules[`lumen/${name}`], 'warn')
    }
  })

  it('warns about hand-rolled controls and hardcoded styles in JSX', () => {
    const code = [
      'export const Row = () => (',
      "  <div role=\"switch\" style={{ padding: '1rem', color: '#333' }} />",
      ')',
      ''
    ].join('\n')

    const config = {
      ...plugin.configs.recommended,
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } }
    }
    const messages = new Linter().verify(code, [config], 'row.js')

    assert.deepEqual(
      messages.map(({ column, ruleId, severity }) => ({ column, ruleId, severity })),
      [
        { column: 13, ruleId: 'lumen/prefer-primitives', severity: 1 },
        { column: 40, ruleId: 'lumen/prefer-design-tokens', severity: 1 },
        { column: 55, ruleId: 'lumen/prefer-design-tokens', severity: 1 }
      ]
    )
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
