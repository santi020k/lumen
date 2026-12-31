import assert from 'node:assert/strict'
import test from 'node:test'

import { planVersionPackageCommands } from './version-packages.mjs'

const scripts = names => planVersionPackageCommands(names).map(([, arguments_]) => arguments_.join(' '))

test('a core and MCP release regenerates native catalogs and the plugin package after versioning', () => {
  const steps = scripts(['@santi020k/lumen-core', '@santi020k/lumen-mcp'])

  assert.deepEqual(steps, [
    'run sync:compose-version',
    'install --lockfile-only',
    'run generate:release-manifest',
    '--filter @santi020k/lumen-mcp run generate',
    'run generate:native-playground-catalogs',
    'run sync:plugin-mcp-version',
    'run generate:plugin-package'
  ])
})

test('the umbrella release keeps its Swift synchronization ahead of generated outputs', () => {
  const steps = scripts(['@santi020k/lumen', '@santi020k/lumen-mcp'])

  assert.ok(steps.indexOf('run sync:swift-version') < steps.indexOf('run generate:native-playground-catalogs'))

  assert.ok(steps.indexOf('install --lockfile-only') < steps.indexOf('run sync:plugin-mcp-version'))

  assert.ok(steps.indexOf('run sync:plugin-mcp-version') < steps.indexOf('run generate:plugin-package'))
})

test('web releases without umbrella or core leave native catalogs and the plugin package alone', () => {
  for (const names of [['@santi020k/lumen-react'], ['@santi020k/lumen-react-hook-form']]) {
    const steps = scripts(names)

    assert.ok(!steps.includes('run generate:native-playground-catalogs'), names.join(','))

    assert.ok(!steps.includes('run sync:plugin-mcp-version'), names.join(','))

    assert.ok(!steps.includes('run generate:plugin-package'), names.join(','))
  }
})

test('independent releases refresh the embedded manifest without repinning the plugin', () => {
  for (const name of [
    'lumen',
    'lumen-react',
    'lumen-react-hook-form',
    'lumen-react-native',
    'lumen-icons-brand',
    'lumen-dots'
  ]) {
    const steps = scripts([`@santi020k/${name}`])

    const manifest = steps.indexOf('run generate:release-manifest')

    assert.ok(manifest >= 0 && steps.indexOf('--filter @santi020k/lumen-mcp run generate') > manifest, name)

    assert.ok(!steps.includes('run sync:plugin-mcp-version'))
  }
})

test('a React Native release refreshes its displayed version without repinning the plugin', () => {
  const steps = scripts(['@santi020k/lumen-react-native'])

  assert.ok(steps.includes('run generate:native-playground-catalogs'))

  assert.ok(!steps.includes('run sync:plugin-mcp-version'))
})
