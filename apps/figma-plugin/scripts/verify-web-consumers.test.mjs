import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'

import { webConsumerAdapters } from './verify-web-consumers.mjs'

for (const platform of ['react', 'elements']) {
  test(`${platform} checks both current v7 exports against the workspace and retains the 7.0 floor`, async () => {
    for (const version of ['7.2.0', '7.1.0', '7.0.0']) {
      const adapters = await webConsumerAdapters(platform, version)
      const expected = version === '7.0.0' ? '7.0.0' : '7.2.0'

      assert.deepEqual(
        adapters.map(item => ({ scope: item.scope, version: item.version })),
        [{ scope: expected === '7.2.0' ? 'workspace' : 'baseline', version: expected }]
      )

      const installed = JSON.parse(await readFile(join(adapters[0].adapter, 'package.json'), 'utf8'))

      assert.equal(installed.name, `@santi020k/lumen-${platform}`)

      assert.equal(installed.version, expected)
    }
  })

  test(`${platform} rejects unknown v7 export targets`, async () => {
    for (const version of ['7.0.1', '7.1.1', '7.3.0'])
      await assert.rejects(webConsumerAdapters(platform, version), /Unsupported Lumen export target/u)
  })

  test(`${platform} compiles each retained v6 selection against its published baseline`, async () => {
    for (const version of ['6.0.0', '6.2.0']) {
      const adapters = await webConsumerAdapters(platform, version)
      assert.deepEqual(
        adapters.map(item => [item.scope, item.version]),
        [['baseline', '6.0.0']]
      )
    }
  })

  test(`${platform} verifies the advertised v5 baseline separately from the workspace adapter`, async () => {
    const adapters = await webConsumerAdapters(platform, '5.0.0')
    const workspace = JSON.parse(
      await readFile(new URL(`../../../packages/${platform}/package.json`, import.meta.url), 'utf8')
    )

    assert.deepEqual(
      adapters.map(({ scope, version }) => ({ scope, version })),
      [
        { scope: 'baseline', version: '5.0.0' },
        { scope: 'workspace', version: workspace.version }
      ]
    )

    assert.notEqual(adapters[0].adapter, adapters[1].adapter)

    for (const { adapter, version } of adapters) {
      const installed = JSON.parse(await readFile(join(adapter, 'package.json'), 'utf8'))

      assert.equal(installed.name, `@santi020k/lumen-${platform}`)

      assert.equal(installed.version, version)
    }
  })

  test(`${platform} retains the published v4 adapter for the 4.4.0 export contract`, async () => {
    const adapters = await webConsumerAdapters(platform, '4.4.0')

    assert.deepEqual(
      adapters.map(({ scope, version }) => ({ scope, version })),
      [{ scope: 'baseline', version: '4.3.0' }]
    )
  })
}
