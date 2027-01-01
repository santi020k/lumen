import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export const verifyPublishedMcp = async (expectedVersion, request = fetch) => {
  const response = await request(`https://registry.npmjs.org/@santi020k%2flumen-mcp/${expectedVersion}`, {
    signal: AbortSignal.timeout(15_000)
  })

  assert.ok(response.ok, `MCP ${expectedVersion} is not published (HTTP ${response.status})`)

  const metadata = await response.json()

  assert.equal(metadata.version, expectedVersion, 'Published MCP version does not match the candidate')
}

export const verifyHostedMcp = async (snapshot, request = fetch) => {
  const endpoint = 'https://mcp.lumen.santi020k.com/mcp'

  const health = await request('https://mcp.lumen.santi020k.com/health', {
    signal: AbortSignal.timeout(15_000)
  })

  assert.ok(health.ok, `Hosted MCP health failed (HTTP ${health.status})`)

  assert.equal((await health.json()).status, 'ok', 'Hosted MCP is unhealthy')

  const post = (url, method, params) =>
    request(url, {
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
      headers: { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' },
      method: 'POST',
      signal: AbortSignal.timeout(15_000)
    })

  const rpc = async (method, params, url = endpoint) => {
    const response = await post(url, method, params)

    assert.ok(response.ok, `${method} failed (HTTP ${response.status})`)

    const message = await response.json()

    assert.ok(!message.error, `${method} returned a protocol error`)

    assert.ok(message.result, `${method} omitted its result`)

    return message.result
  }

  const initialization = await rpc('initialize', {
    capabilities: {},
    clientInfo: { name: 'lumen-hosted-release-check', version: '1.0.0' },
    protocolVersion: '2025-03-26'
  })

  assert.equal(initialization.serverInfo?.version, snapshot.meta.serverVersion, 'Hosted server version is stale')

  // lumen_get_project and lumen_validate's projectPath read the server's own filesystem, so only the
  // local stdio server may register them.
  const assertNoProjectTools = (list, label) => {
    assert.ok(!list.some(tool => tool.name === 'lumen_get_project'), `${label} registers lumen_get_project`)

    const validate = list.find(tool => tool.name === 'lumen_validate')

    assert.ok(
      !Object.hasOwn(validate?.inputSchema?.properties ?? {}, 'projectPath'),
      `${label} lumen_validate accepts projectPath`
    )
  }

  const tools = await rpc('tools/list', {})
  const names = tools.tools.map(tool => tool.name)

  assertNoProjectTools(tools.tools, 'Hosted catalog')

  for (const name of [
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
    'lumen_get_rules'
  ]) {
    assert.ok(names.includes(name), `Hosted catalog is missing ${name}`)
  }

  // ?target=react registers only the tools a React project uses; an unknown target is a client error.
  const scopedTools = (await rpc('tools/list', {}, `${endpoint}?target=react`)).tools
  const scopedNames = scopedTools.map(tool => tool.name)

  assertNoProjectTools(scopedTools, 'Hosted ?target=react')

  for (const name of ['lumen_get_components', 'lumen_validate', 'lumen_get_migration']) {
    assert.ok(scopedNames.includes(name), `Hosted ?target=react is missing ${name}`)
  }

  for (const name of [
    'lumen_get_native_component',
    'lumen_get_native_components',
    'lumen_list_native_components',
    'lumen_get_meta'
  ]) {
    assert.ok(!scopedNames.includes(name), `Hosted ?target=react still registers ${name}`)
  }

  const unknownTarget = await post(`${endpoint}?target=unknown-target`, 'tools/list', {})

  await unknownTarget.body?.cancel()

  assert.equal(unknownTarget.status, 400, `Hosted MCP accepted an unknown target (HTTP ${unknownTarget.status})`)

  // The directory plugins use the default text-only endpoint. Opt in to JSON for machine checks.
  const preview = await rpc('tools/call', { arguments: {}, name: 'lumen_get_meta' })

  assert.ok(!preview.isError, 'Hosted text-only metadata call failed')

  assert.ok(
    preview.content?.some(item => item.type === 'text' && item.text?.includes(snapshot.meta.catalogHash)),
    'Hosted text-only metadata omitted the released catalog hash'
  )

  assert.equal(preview.structuredContent, undefined, 'Hosted MCP returned structured data by default')

  const call = async (name, args = {}) => {
    const result = await rpc('tools/call', { arguments: args, name }, `${endpoint}?structured=1`)

    assert.ok(!result.isError, `${name} returned a tool error`)

    assert.ok(result.structuredContent, `${name} omitted structured data`)

    return result.structuredContent
  }

  const { meta } = await call('lumen_get_meta')

  for (const key of ['catalogHash', 'componentCount', 'nativeComponentCount', 'serverVersion']) {
    assert.equal(meta[key], snapshot.meta[key], `Hosted catalog ${key} does not match the released snapshot`)
  }

  assert.equal((await call('lumen_diagnose')).status, 'healthy', 'Hosted catalog integrity failed')

  for (const [args, contract] of [
    [{}, snapshot.migrationV7],
    [{ targetVersion: snapshot.migrationV6.targetVersion }, snapshot.migrationV6]
  ]) {
    const migration = await call('lumen_get_migration', args)
    const label = `Hosted migration for ${args.targetVersion ?? 'the default target'}`

    assert.equal(migration.targetVersion, contract.targetVersion, `${label} returned the wrong version`)

    assert.equal(migration.status, contract.status, `${label} returned a stale contract status`)

    assert.deepEqual(
      migration.changes?.map(change => change.id),
      contract.changes.map(change => change.id),
      `${label} does not match the released changes`
    )
  }

  const samples = [
    'Button',
    'DataTable',
    'ImageComparison',
    'FilterBar',
    'ChangeSummary',
    'Sparkline',
    'BarChart',
    'LineChart',
    'PieChart',
    'ScatterChart',
    'Heatmap',
    'RangeChart',
    'ComboChart',
    'BulletChart',
    'LollipopChart',
    'DumbbellChart',
    'Histogram',
    'WaterfallChart',
    'CalendarHeatmap',
    'FunnelChart',
    'BoxPlot'
  ]

  for (const name of samples) {
    const result = await call('lumen_get_component', { detail: 'usage', framework: 'react', name })

    assert.equal(result.found, true, `Hosted catalog is missing ${name}`)
  }

  for (const framework of ['astro', 'elements', 'dioxus']) {
    const result = await call('lumen_get_component', { detail: 'usage', framework, name: 'Button' })

    assert.equal(result.found, true, `Hosted catalog is missing Button for ${framework}`)
  }

  const nativeSamples = [
    { name: 'button', packageName: '@santi020k/lumen-react-native', platform: 'react-native' },
    { name: 'button', packageName: 'LumenUI', platform: 'swiftui' },
    { name: 'button', packageName: 'com.santi020k:lumen-compose', platform: 'compose' },
    { name: 'button', packageName: '@santi020k/lumen-arkui', platform: 'harmonyos' },
    { name: 'widget-text', packageName: 'LumenWidgetUI', platform: 'swiftui' },
    { name: 'wearable-action', packageName: 'LumenUI', platform: 'swiftui' },
    { name: 'wearable-action', packageName: 'com.santi020k:lumen-compose-wear', platform: 'compose' }
  ]

  for (const { name, packageName, platform } of nativeSamples) {
    const result = await call('lumen_get_native_component', { detail: 'usage', name, platform })
    const label = `${name} for ${platform}`

    assert.equal(result.found, true, `Hosted catalog is missing ${label}`)

    assert.equal(result.component?.platform, platform, `Hosted catalog returned the wrong platform for ${label}`)

    assert.equal(
      result.component?.implementation?.packageName,
      packageName,
      `Hosted catalog returned the wrong package for ${label}`
    )

    assert.ok(
      result.component?.implementation?.example?.trim(),
      `Hosted catalog omitted the usage example for ${label}`
    )

    if (name === 'widget-text') {
      assert.deepEqual(
        result.component.supportedPlatforms,
        ['iOS', 'macOS', 'watchOS'],
        'Hosted catalog omitted WidgetKit OS availability'
      )
    }
  }

  const targets = [
    ['astro', '@santi020k/lumen-astro'],
    ['react', '@santi020k/lumen-react'],
    ['elements', '@santi020k/lumen-elements'],
    ['dioxus', 'lumen-dioxus'],
    ['gpui', 'lumen-gpui-theme'],
    ['react-native', '@santi020k/lumen-react-native'],
    ['swiftui', 'LumenUI'],
    ['compose', 'com.santi020k:lumen-compose'],
    ['harmonyos', '@santi020k/lumen-arkui'],
    ['widgetkit', 'LumenWidgetUI'],
    ['wearos', 'com.santi020k:lumen-compose-wear']
  ]
  const workflows = [
    { args: { request: 'Build an accessible status surface.' }, name: 'lumen-build' },
    { args: { scope: 'Review the status surface.' }, name: 'lumen-review' },
    { args: { targetVersion: snapshot.migrationV7.targetVersion }, name: 'lumen-migrate' }
  ]
  const prompts = await rpc('prompts/list', {})

  for (const { name } of workflows) {
    assert.ok(
      prompts.prompts?.some(prompt => prompt.name === name),
      `Hosted catalog is missing prompt ${name}`
    )
  }

  for (const [target, packageName] of targets) {
    const result = await call('lumen_get_setup', { target })

    assert.equal(result.found, true, `Hosted catalog is missing setup for ${target}`)

    assert.equal(result.setup?.target, target, `Hosted catalog returned the wrong setup target for ${target}`)

    assert.ok(
      result.setup?.packages?.some(entry => entry.name === packageName && entry.role === 'adapter'),
      `Hosted setup is missing the ${packageName} adapter for ${target}`
    )

    for (const { args, name } of workflows) {
      const prompt = await rpc('prompts/get', { arguments: { ...args, target }, name })

      assert.ok(
        prompt.messages?.some(message => message.content?.type === 'text' && message.content.text?.trim()),
        `Hosted prompt ${name} has no instructions for ${target}`
      )
    }
  }
}

// Cloudflare can serve the previous Worker for a short time after an upload. Retry a bounded number of
// times, report each failed attempt, and rethrow the last failure so a stale catalog still fails.
export const retryVerification = async (
  verify,
  { attempts = 1, delayMs = 15_000, log = message => process.stderr.write(`${message}\n`), wait } = {}
) => {
  const pause = wait ?? (ms => new Promise(resolve => setTimeout(resolve, ms)))
  const total = Math.max(1, Math.trunc(attempts))

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await verify()
    } catch (error) {
      if (attempt >= total) throw error

      log(`Hosted MCP check ${attempt} of ${total} failed: ${error.message}. Retrying in ${delayMs / 1000}s.`)

      await pause(delayMs)
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const snapshot = JSON.parse(await readFile(new URL('../packages/mcp/data/lumen-data.json', import.meta.url), 'utf8'))

  await verifyPublishedMcp(snapshot.meta.serverVersion)

  // `--retry` is for the check right after an upload. Pre-approval checks stay single-shot, so a
  // stale catalog there means "deploy" without waiting.
  if (!process.argv.includes('--published-only'))
    await retryVerification(() => verifyHostedMcp(snapshot), { attempts: process.argv.includes('--retry') ? 5 : 1 })

  process.stdout.write(
    `MCP ${snapshot.meta.serverVersion}: ${process.argv.includes('--published-only') ? 'published package verified' : 'published package and hosted catalog verified'}\n`
  )
}
