import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { Client, InMemoryTransport } from '@modelcontextprotocol/client'

import { loadLumenData } from '../dist/data.js'
import { createLumenServer } from '../dist/server.js'

const searchCases = JSON.parse(await readFile(new URL('../evaluations/search-cases.json', import.meta.url), 'utf8'))

const searchOnly = process.argv.includes('--search-only')
const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
const client = new Client({ name: 'lumen-mcp-evaluation', version: '1.0.0' })
const server = createLumenServer({ structured: true })

await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

let evaluatedContracts = 0
let evaluatedDioxusContracts = 0
let evaluatedNativeContracts = 0
let evaluatedSetupTargets = 0

try {
  for (const searchCase of searchCases) {
    const result = await client.callTool({
      arguments: {
        framework: searchCase.framework,
        platform: searchCase.platform,
        limit: searchCase.top,
        query: searchCase.query
      },
      name: 'lumen_search'
    })

    const results = result.structuredContent?.results

    assert.ok(Array.isArray(results), `No structured search results for "${searchCase.query}"`)

    const names = results.map(item => item.name)

    for (const expected of searchCase.expectedInTop) {
      assert.ok(
        names.includes(expected),
        `"${searchCase.query}" expected ${expected} in top ${searchCase.top}; received ${names.join(', ')}`
      )
    }
  }

  if (!searchOnly) {
    const data = loadLumenData()

    for (const target of Object.keys(data.setup.targets)) {
      const result = await client.callTool({ arguments: { target }, name: 'lumen_get_setup' })
      const setup = result.structuredContent?.setup

      assert.equal(result.isError, false, `${target} setup returned an MCP error`)

      assert.equal(result.structuredContent?.found, true, `${target} setup was not found`)

      assert.equal(setup?.target, target, `${target} setup returned another target`)

      assert.ok(setup?.packages?.length > 0, `${target} setup omitted package identity`)

      assert.ok(setup?.verification?.length > 0, `${target} setup omitted verification guidance`)

      for (const [name, args] of [
        ['lumen-build', { request: 'Build an accessible status surface.', target }],
        ['lumen-review', { scope: 'Review the status surface without editing.', target }],
        ['lumen-migrate', { target, targetVersion: '7.0.0' }]
      ]) {
        const prompt = await client.getPrompt({ arguments: args, name })

        assert.ok(
          prompt.messages.some(message => message.content.type === 'text' && message.content.text.trim()),
          `${name} omitted the ${target} workflow`
        )
      }

      evaluatedSetupTargets += 1
    }

    const evaluateComponent = async component => {
      for (const framework of ['astro', 'react', 'elements']) {
        if (!Reflect.get(component.frameworks, framework)) continue

        const result = await client.callTool({
          arguments: { detail: 'usage', framework, name: component.name },
          name: 'lumen_get_component'
        })

        assert.equal(result.isError, false, `${component.name} returned an MCP error for ${framework}`)

        assert.equal(result.structuredContent?.found, true, `${component.name} was not found for ${framework}`)

        assert.match(
          String(result.content[0]?.text),
          /## Example/,
          `${component.name} omitted its ${framework} example`
        )

        evaluatedContracts += 1
      }
    }

    for (const component of data.components) {
      await evaluateComponent(component)
    }

    // lumen-dioxus contracts are Rust; packages/dioxus/tests/doc_examples.rs compiles their examples.
    for (const component of data.components) {
      if (!component.dioxus?.available) continue

      const result = await client.callTool({
        arguments: { detail: 'usage', framework: 'dioxus', name: component.name },
        name: 'lumen_get_component'
      })

      assert.equal(result.isError, false, `${component.name} returned an MCP error for dioxus`)

      assert.equal(result.structuredContent?.found, true, `${component.name} was not found for dioxus`)

      assert.match(
        String(result.content[0]?.text),
        /## Example\n```rust/,
        `${component.name} omitted its Dioxus example`
      )

      evaluatedDioxusContracts += 1
    }

    const dioxusRecipe = await client.callTool({
      arguments: { framework: 'dioxus', name: 'scheduler' },
      name: 'lumen_get_recipe'
    })

    assert.equal(dioxusRecipe.isError, true, 'Recipes must stay web-only for dioxus')

    for (const component of data.nativeComponents) {
      for (const platform of Object.keys(component.implementations)) {
        const result = await client.callTool({
          arguments: { detail: 'usage', name: component.name, platform },
          name: 'lumen_get_native_component'
        })

        assert.equal(result.isError, false, `${component.name} returned an MCP error for ${platform}`)

        assert.equal(result.structuredContent?.found, true, `${component.name} was not found for ${platform}`)

        assert.match(String(result.content[0]?.text), /## Example/, `${component.name} omitted its ${platform} example`)

        evaluatedNativeContracts += 1
      }
    }

    const matching = await client.callTool({
      arguments: { packageVersions: data.meta.packageVersions },
      name: 'lumen_check_compatibility'
    })

    assert.equal(matching.structuredContent?.compatible, true)

    const mismatched = await client.callTool({
      arguments: { packageVersions: { '@santi020k/lumen-react': '3.0.1' } },
      name: 'lumen_check_compatibility'
    })

    assert.equal(mismatched.structuredContent?.compatible, false)

    const migration = await client.callTool({
      arguments: { packageName: '@santi020k/lumen-mcp' },
      name: 'lumen_get_migration'
    })

    assert.equal(migration.structuredContent?.targetVersion, data.migrationV7.targetVersion)

    assert.equal(migration.structuredContent?.contractSource, 'registry/lumen-7-contract.json')

    const previousMigration = await client.callTool({
      arguments: { targetVersion: '6.0.0' },
      name: 'lumen_get_migration'
    })

    assert.equal(previousMigration.structuredContent?.targetVersion, '6.0.0')

    assert.equal(previousMigration.structuredContent?.contractSource, 'registry/lumen-6-contract.json')

    const retiredMigration = await client.callTool({
      arguments: { targetVersion: '5.0.0' },
      name: 'lumen_get_migration'
    })

    assert.equal(retiredMigration.isError, true)

    const diagnostics = await client.callTool({
      arguments: {},
      name: 'lumen_diagnose'
    })

    assert.equal(diagnostics.structuredContent?.status, 'healthy')

    const tokens = await client.callTool({ arguments: {}, name: 'lumen_get_tokens' })

    assert.ok(
      JSON.stringify(tokens.structuredContent).length < 8000,
      'lumen_get_tokens without a theme must return compact theme summaries'
    )

    const paperTheme = await client.callTool({ arguments: { theme: 'paper' }, name: 'lumen_get_tokens' })

    assert.equal(paperTheme.structuredContent?.found, true, 'lumen_get_tokens did not return the paper theme')

    const reactIcons = await client.callTool({
      arguments: { framework: 'react', limit: 5, query: 'ellipsis' },
      name: 'lumen_search_icons'
    })

    assert.match(
      String(reactIcons.content[0]?.text),
      /import \{ Icon, Ellipsis \} from '@santi020k\/lumen-react\/icons'/,
      'lumen_search_icons did not return the React static icon import'
    )

    const manifest = await client.callTool({
      arguments: {},
      name: 'lumen_get_catalog_manifest'
    })

    const unchanged = await client.callTool({
      arguments: {
        baseline: manifest.structuredContent?.manifest,
        baselineCatalogHash: manifest.structuredContent?.catalogHash
      },
      name: 'lumen_diff_catalog'
    })

    assert.equal(unchanged.structuredContent?.unchanged, true)

    for (const uri of [
      'lumen://meta',
      'lumen://catalog-manifest',
      'lumen://diagnostics',
      'lumen://native-components',
      'lumen://rules'
    ]) {
      const resource = await client.readResource({ uri })

      assert.ok(resource.contents.length > 0, `${uri} returned no content`)
    }
  }

  const evaluationSummary = searchOnly
    ? '\n'
    : `; ${evaluatedContracts} web framework contracts, ${evaluatedDioxusContracts} Dioxus contracts, and ` +
      `${evaluatedNativeContracts} native platform contracts, plus setup and workflow prompts for ` +
      `${evaluatedSetupTargets} targets passed end-to-end\n`

  process.stdout.write(`lumen-mcp: ${searchCases.length} search cases passed${evaluationSummary}`)
} finally {
  await client.close()

  if (server.isConnected()) await server.close()
}
