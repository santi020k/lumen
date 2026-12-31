import assert from 'node:assert/strict'
import test from 'node:test'

import { retryVerification, verifyHostedMcp, verifyPublishedMcp } from './check-hosted-mcp.mjs'

const snapshot = {
  meta: {
    catalogHash: 'released-catalog',
    componentCount: 182,
    nativeComponentCount: 100,
    serverVersion: '7.0.0'
  },
  migrationV6: { changes: [{ id: 'removed-icon-aliases' }], status: 'draft', targetVersion: '6.0.0' },
  migrationV7: { changes: [{ id: 'core-phone-subpath' }], status: 'approved', targetVersion: '7.0.0' }
}

const mockHosted = (overrides = {}) => {
  const seen = []
  const coverage = { components: [], migrations: [], native: [], prompts: [], setups: [] }
  const adapters = {
    astro: '@santi020k/lumen-astro',
    compose: 'com.santi020k:lumen-compose',
    dioxus: 'lumen-dioxus',
    elements: '@santi020k/lumen-elements',
    gpui: 'lumen-gpui-theme',
    harmonyos: '@santi020k/lumen-arkui',
    react: '@santi020k/lumen-react',
    'react-native': '@santi020k/lumen-react-native',
    swiftui: 'LumenUI',
    wearos: 'com.santi020k:lumen-compose-wear',
    widgetkit: 'LumenWidgetUI'
  }

  const toTool = name =>
    name === 'lumen_validate'
      ? {
          inputSchema: {
            properties: Object.fromEntries(
              (overrides.validateProperties ?? ['code', 'framework']).map(key => [key, {}])
            ),
            type: 'object'
          },
          name
        }
      : { name }

  const request = async (url, options) => {
    if (!options?.body) return Response.json({ status: overrides.health ?? 'ok' })

    const { method, params } = JSON.parse(options.body)
    const { searchParams } = new URL(url)
    const target = overrides.ignoresTarget ? null : searchParams.get('target')

    if (target === 'unknown-target' && !overrides.acceptsUnknownTarget)
      return Response.json({ error: 'Unknown Lumen MCP target "unknown-target".' }, { status: 400 })

    if (method === 'initialize')
      return Response.json({ result: { serverInfo: { version: overrides.version ?? snapshot.meta.serverVersion } } })

    if (method === 'tools/list' && target === 'react')
      return Response.json({
        result: {
          tools: [
            'lumen_check_compatibility',
            'lumen_get_component',
            'lumen_get_components',
            'lumen_get_migration',
            'lumen_get_recipe',
            'lumen_get_rules',
            'lumen_get_setup',
            'lumen_get_tokens',
            'lumen_list_components',
            'lumen_search',
            'lumen_search_icons',
            'lumen_validate',
            ...(overrides.scopedProjectTool ? ['lumen_get_project'] : [])
          ].map(toTool)
        }
      })

    if (method === 'tools/list')
      return Response.json({
        result: {
          tools: [
            'lumen_list_components',
            'lumen_get_component',
            'lumen_get_components',
            'lumen_list_native_components',
            'lumen_get_native_component',
            'lumen_get_native_components',
            'lumen_get_recipe',
            'lumen_get_setup',
            'lumen_search',
            'lumen_check_compatibility',
            'lumen_get_migration',
            'lumen_get_meta',
            'lumen_get_catalog_manifest',
            'lumen_diff_catalog',
            'lumen_diagnose',
            'lumen_get_tokens',
            'lumen_search_icons',
            'lumen_validate',
            'lumen_get_rules',
            ...(overrides.extraTool ? [overrides.extraTool] : [])
          ]
            .filter(name => name !== overrides.missingTool)
            .map(toTool)
        }
      })

    if (method === 'prompts/list')
      return Response.json({
        result: {
          prompts: ['lumen-build', 'lumen-review', 'lumen-migrate']
            .filter(name => name !== overrides.missingPrompt)
            .map(name => ({ name }))
        }
      })

    if (method === 'prompts/get') {
      if (params.name === 'lumen-migrate') assert.equal(params.arguments.targetVersion, '7.0.0')

      coverage.prompts.push({ name: params.name, target: params.arguments.target })

      if (params.arguments.target === overrides.unsupportedPromptTarget)
        return Response.json({ error: { code: -32602, message: 'Unsupported target' } })

      return Response.json({
        result: {
          messages: [
            {
              content: {
                text: params.name === overrides.emptyPrompt ? '' : 'Follow the platform contracts.',
                type: 'text'
              },
              role: 'user'
            }
          ]
        }
      })
    }

    assert.equal(method, 'tools/call')

    if (!searchParams.has('structured')) {
      assert.equal(params.name, 'lumen_get_meta')

      return Response.json({
        result: {
          content: [{ text: overrides.metadataText ?? `Catalog hash: ${snapshot.meta.catalogHash}`, type: 'text' }],
          ...(overrides.structuredByDefault ? { structuredContent: { meta: snapshot.meta } } : {})
        }
      })
    }

    assert.equal(searchParams.get('structured'), '1')

    if (params.name === 'lumen_get_meta')
      return Response.json({ result: { structuredContent: { meta: { ...snapshot.meta, ...overrides.meta } } } })

    if (params.name === 'lumen_diagnose')
      return Response.json({ result: { structuredContent: { status: overrides.diagnosis ?? 'healthy' } } })

    if (params.name === 'lumen_get_migration') {
      coverage.migrations.push(params.arguments)

      const contract =
        params.arguments.targetVersion === '6.0.0'
          ? { ...snapshot.migrationV6, ...overrides.previousMigration }
          : { ...snapshot.migrationV7, ...overrides.defaultMigration }

      return Response.json({ result: { structuredContent: contract } })
    }

    if (params.name === 'lumen_get_setup') {
      const { target } = params.arguments

      coverage.setups.push(target)

      return Response.json({
        result: {
          structuredContent: {
            found: target !== overrides.missingSetup,
            setup: {
              packages: [{ name: overrides.setupPackage ?? adapters[target], role: 'adapter' }],
              target: overrides.wrongSetupTarget ?? target
            }
          }
        }
      })
    }

    if (params.name === 'lumen_get_native_component') {
      const { detail, name, platform } = params.arguments
      const key = `${platform}:${name}`
      let packageName = adapters[platform]

      if (name === 'widget-text') packageName = adapters.widgetkit
      else if (name === 'wearable-action' && platform === 'compose') packageName = adapters.wearos

      assert.equal(detail, 'usage')

      coverage.native.push(key)

      return Response.json({
        result: {
          structuredContent: {
            component: {
              implementation: {
                example: overrides.emptyNativeExample === key ? '' : 'A public platform example.',
                packageName: overrides.nativePackage ?? packageName
              },
              platform: overrides.wrongNativePlatform ?? platform,
              ...(name === 'widget-text'
                ? { supportedPlatforms: overrides.widgetPlatforms ?? ['iOS', 'macOS', 'watchOS'] }
                : {})
            },
            found: key !== overrides.missingNative
          }
        }
      })
    }

    assert.equal(params.name, 'lumen_get_component')

    assert.equal(params.arguments.detail, 'usage')

    seen.push(params.arguments.name)

    coverage.components.push(params.arguments.framework)

    return Response.json({
      result: {
        structuredContent: {
          found:
            params.arguments.name !== overrides.missingComponent &&
            params.arguments.framework !== overrides.missingFramework
        }
      }
    })
  }

  return { coverage, request, seen }
}

test('verifies the exact released catalog and retrieves old and new usage contracts', async () => {
  const { coverage, request, seen } = mockHosted()

  await verifyHostedMcp(snapshot, request)

  assert.deepEqual(coverage.migrations, [{}, { targetVersion: '6.0.0' }])

  for (const name of ['Button', 'DataTable', 'WaterfallChart', 'CalendarHeatmap', 'FunnelChart', 'BoxPlot']) {
    assert.ok(seen.includes(name))
  }
})

test('requires text by default and the released v7 and v6 migration contracts in structured mode', async () => {
  for (const [overrides, diagnostic] of [
    [{ metadataText: '' }, /metadata omitted the released catalog hash/u],
    [{ structuredByDefault: true }, /returned structured data by default/u],
    [{ defaultMigration: snapshot.migrationV6 }, /default target returned the wrong version/u],
    [{ defaultMigration: { status: 'draft' } }, /default target returned a stale contract status/u],
    [{ previousMigration: snapshot.migrationV7 }, /6\.0\.0 returned the wrong version/u],
    [{ previousMigration: { changes: [] } }, /6\.0\.0 does not match the released changes/u]
  ]) {
    await assert.rejects(verifyHostedMcp(snapshot, mockHosted(overrides).request), diagnostic)
  }
})

test('rejects an old server, a different snapshot, missing tools, and broken catalog integrity', async () => {
  for (const [overrides, diagnostic] of [
    [{ version: '1.6.0' }, /server version is stale/u],
    [{ meta: { catalogHash: 'another-release' } }, /catalogHash does not match/u],
    [{ meta: { componentCount: 179 } }, /componentCount does not match/u],
    [{ missingTool: 'lumen_check_compatibility' }, /missing lumen_check_compatibility/u],
    [{ missingTool: 'lumen_search' }, /missing lumen_search/u],
    [{ missingTool: 'lumen_list_native_components' }, /missing lumen_list_native_components/u],
    [{ missingTool: 'lumen_get_native_component' }, /missing lumen_get_native_component/u],
    [{ missingTool: 'lumen_get_native_components' }, /missing lumen_get_native_components/u],
    [{ missingTool: 'lumen_get_tokens' }, /missing lumen_get_tokens/u],
    [{ missingTool: 'lumen_get_rules' }, /missing lumen_get_rules/u],
    [{ diagnosis: 'issues' }, /catalog integrity failed/u],
    [{ health: 'unhealthy' }, /is unhealthy/u],
    [{ missingComponent: 'BoxPlot' }, /missing BoxPlot/u]
  ]) {
    await assert.rejects(verifyHostedMcp(snapshot, mockHosted(overrides).request), diagnostic)
  }
})

test('retrieves every adapter and the focused widget and wearable packages', async () => {
  const { coverage, request } = mockHosted()

  await verifyHostedMcp(snapshot, request)

  assert.deepEqual([...new Set(coverage.components)].sort(), ['astro', 'dioxus', 'elements', 'react'])

  assert.deepEqual(coverage.native, [
    'react-native:button',
    'swiftui:button',
    'compose:button',
    'harmonyos:button',
    'swiftui:widget-text',
    'swiftui:wearable-action',
    'compose:wearable-action'
  ])

  assert.deepEqual(coverage.setups.sort(), [
    'astro',
    'compose',
    'dioxus',
    'elements',
    'gpui',
    'harmonyos',
    'react',
    'react-native',
    'swiftui',
    'wearos',
    'widgetkit'
  ])

  for (const target of coverage.setups) {
    assert.deepEqual(
      coverage.prompts.filter(prompt => prompt.target === target).map(prompt => prompt.name),
      ['lumen-build', 'lumen-review', 'lumen-migrate']
    )
  }
})

test('rejects missing platform contracts and incorrect native package or OS metadata', async () => {
  for (const [overrides, diagnostic] of [
    [{ missingFramework: 'dioxus' }, /missing Button for dioxus/u],
    [{ missingNative: 'harmonyos:button' }, /missing button for harmonyos/u],
    [{ missingNative: 'swiftui:widget-text' }, /missing widget-text for swiftui/u],
    [{ missingNative: 'compose:wearable-action' }, /missing wearable-action for compose/u],
    [{ nativePackage: 'wrong-adapter' }, /wrong package/u],
    [{ wrongNativePlatform: 'wrong-platform' }, /wrong platform/u],
    [{ emptyNativeExample: 'swiftui:widget-text' }, /omitted the usage example for widget-text/u],
    [{ widgetPlatforms: [] }, /omitted WidgetKit OS availability/u]
  ]) {
    await assert.rejects(verifyHostedMcp(snapshot, mockHosted(overrides).request), diagnostic)
  }
})

test('requires setup and all workflow prompts for every platform target', async () => {
  for (const [overrides, diagnostic] of [
    [{ missingSetup: 'gpui' }, /missing setup for gpui/u],
    [{ missingSetup: 'harmonyos' }, /missing setup for harmonyos/u],
    [{ missingSetup: 'widgetkit' }, /missing setup for widgetkit/u],
    [{ missingSetup: 'wearos' }, /missing setup for wearos/u],
    [{ setupPackage: 'wrong-adapter' }, /setup is missing the/u],
    [{ wrongSetupTarget: 'wrong-target' }, /wrong setup target/u],
    [{ missingPrompt: 'lumen-review' }, /missing prompt lumen-review/u],
    [{ unsupportedPromptTarget: 'harmonyos' }, /prompts\/get returned a protocol error/u],
    [{ emptyPrompt: 'lumen-migrate' }, /lumen-migrate has no instructions/u]
  ]) {
    await assert.rejects(verifyHostedMcp(snapshot, mockHosted(overrides).request), diagnostic)
  }
})

test('requires ?target= to scope the hosted tools and reject unknown targets', async () => {
  for (const [overrides, diagnostic] of [
    [{ ignoresTarget: true }, /\?target=react still registers lumen_get_native_component/u],
    [{ acceptsUnknownTarget: true }, /accepted an unknown target/u]
  ]) {
    await assert.rejects(verifyHostedMcp(snapshot, mockHosted(overrides).request), diagnostic)
  }
})

test('rejects a hosted server that reads its own filesystem through the project tools', async () => {
  for (const [overrides, diagnostic] of [
    [{ extraTool: 'lumen_get_project' }, /Hosted catalog registers lumen_get_project/u],
    [{ scopedProjectTool: true }, /Hosted \?target=react registers lumen_get_project/u],
    [{ validateProperties: ['code', 'framework', 'projectPath'] }, /Hosted catalog lumen_validate accepts projectPath/u]
  ]) {
    await assert.rejects(verifyHostedMcp(snapshot, mockHosted(overrides).request), diagnostic)
  }
})

test('rejects HTTP and protocol failures rather than treating them as successful deployment', async () => {
  await assert.rejects(
    verifyHostedMcp(snapshot, async () => new Response('', { status: 503 })),
    /health failed/u
  )

  const request = async (_url, options) =>
    options?.body ? Response.json({ error: { code: -32603, message: 'Unavailable' } }) : Response.json({ status: 'ok' })

  await assert.rejects(verifyHostedMcp(snapshot, request), /protocol error/u)
})

test('retries a stale hosted catalog a bounded number of times and still fails when it stays stale', async () => {
  const waits = []
  const logs = []
  const options = { attempts: 3, delayMs: 15_000, log: message => logs.push(message), wait: async ms => waits.push(ms) }

  let calls = 0

  await retryVerification(async () => {
    calls += 1

    if (calls < 3) await verifyHostedMcp(snapshot, mockHosted({ version: '6.9.0' }).request)
    else await verifyHostedMcp(snapshot, mockHosted().request)
  }, options)

  assert.equal(calls, 3)
  assert.deepEqual(waits, [15_000, 15_000])
  assert.match(logs[0], /check 1 of 3 failed: Hosted server version is stale/u)

  calls = 0
  waits.length = 0

  await assert.rejects(
    retryVerification(async () => {
      calls += 1

      await verifyHostedMcp(snapshot, mockHosted({ version: '6.9.0' }).request)
    }, options),
    /server version is stale/u
  )

  assert.equal(calls, 3)
  assert.equal(waits.length, 2)

  // Without a retry budget, the first failure is final and nothing waits.
  calls = 0
  waits.length = 0

  await assert.rejects(
    retryVerification(
      async () => {
        calls += 1

        throw new Error('stale')
      },
      { wait: async ms => waits.push(ms) }
    ),
    /stale/u
  )

  assert.equal(calls, 1)
  assert.equal(waits.length, 0)
})

test('requires the exact npm package version before deployment', async () => {
  await verifyPublishedMcp('4.0.0', async url => {
    assert.equal(url, 'https://registry.npmjs.org/@santi020k%2flumen-mcp/4.0.0')

    return Response.json({ version: '4.0.0' })
  })

  await assert.rejects(
    verifyPublishedMcp('4.0.0', async () => new Response('', { status: 404 })),
    /not published/u
  )

  await assert.rejects(
    verifyPublishedMcp('4.0.0', async () => Response.json({ version: '1.6.0' })),
    /does not match/u
  )
})
