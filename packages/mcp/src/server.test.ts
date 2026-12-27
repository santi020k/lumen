// cspell:words qwertyzzz serach
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import type { McpServer } from '@modelcontextprotocol/server'
import { afterAll, beforeAll, describe, expect, test as it } from 'vitest'

import { loadLumenData } from './data.js'
import { iconSearchOutputSchema } from './icons.js'
import { parseScopeTargets } from './scope.js'
import { createLumenServer, type LumenServerOptions } from './server.js'

const isTextContent = (item: unknown): item is { text: string; type: 'text' } =>
  typeof item === 'object' &&
  item !== null &&
  'text' in item &&
  typeof item.text === 'string' &&
  'type' in item &&
  item.type === 'text'

const resultText = (result: unknown): string => {
  if (typeof result !== 'object' || result === null || !('content' in result) || !Array.isArray(result.content))
    return ''

  const content: unknown[] = result.content

  return content
    .filter(isTextContent)
    .map(item => item.text)
    .join('\n')
}

const resultStructuredContent = (result: unknown): Record<string, unknown> => {
  if (
    typeof result !== 'object' ||
    result === null ||
    !('structuredContent' in result) ||
    typeof result.structuredContent !== 'object' ||
    result.structuredContent === null
  )
    return {}

  return result.structuredContent as Record<string, unknown>
}

const withClient = async (
  callback: (client: Client, server: McpServer) => Promise<void> | void,
  options: LumenServerOptions = {}
) => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'lumen-mcp-tests', version: '1.0.0' })
  const server = createLumenServer({ structured: true, ...options })

  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

  try {
    await callback(client, server)
  } finally {
    await client.close()

    if (server.isConnected()) await server.close()
  }
}

describe('Lumen MCP protocol server', () => {
  it('sends only text unless structured output is requested', async () => {
    await withClient(
      async client => {
        const { tools } = await client.listTools()

        expect(tools.length).toBeGreaterThan(0)
        expect(tools.every(tool => tool.outputSchema === undefined)).toBe(true)

        const result = await client.callTool({
          arguments: { framework: 'react', names: ['Dialog'] },
          name: 'lumen_get_components'
        })

        expect(result.structuredContent).toBeUndefined()
        expect(result.content).toEqual([expect.objectContaining({ type: 'text' })])
      },
      { structured: false }
    )
  })

  it('declares output schemas and returns structured content when asked', async () => {
    await withClient(async client => {
      const { tools } = await client.listTools()

      expect(tools.find(tool => tool.name === 'lumen_get_components')?.outputSchema).toBeDefined()
    })
  })

  it('reports the package version and usage instructions', async () => {
    await withClient(client => {
      expect(client.getServerVersion()).toEqual({
        name: '@santi020k/lumen-mcp',
        version: loadLumenData().meta.serverVersion
      })

      const instructions = client.getInstructions() ?? ''

      expect(instructions).toContain('lumen_check_compatibility')
      expect(instructions).toContain('lumen://meta')
      expect(instructions).toContain('lumen://diagnostics')
      expect(instructions).toContain('Read lumen://rules only when no Lumen skill is loaded')
      expect(instructions).toContain('lumen_search_icons with framework')
      expect(instructions).toContain('lumen_get_components call with includeSetup: true')
      expect(instructions).not.toContain('before generating')
    })
  })

  it('tells clients that a loaded skill replaces the rules tool and resource', async () => {
    await withClient(async client => {
      const { tools } = await client.listTools()
      const { resources } = await client.listResources()

      expect(tools.find(tool => tool.name === 'lumen_get_rules')?.description).toContain(
        'A loaded Lumen skill already carries these rules'
      )
      expect(resources.find(resource => resource.uri === 'lumen://rules')?.description).toContain(
        'not needed when a Lumen skill is loaded'
      )
    })
  })

  it('validates generated code through the tool contract', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: { code: '<button className="ui-button">Save</button>', framework: 'react' },
        name: 'lumen_validate'
      })

      expect(result.isError).toBe(false)
      expect(result.structuredContent).toMatchObject({
        framework: 'react',
        summary: { errors: 1 },
        valid: false
      })
    })
  })

  it('searches icons and reports removed names through the tool contract', async () => {
    await withClient(async client => {
      const result = await client.callTool({ arguments: { limit: 3, query: 'trash-2' }, name: 'lumen_search_icons' })
      const structured = resultStructuredContent(result)

      expect(result.isError).toBe(false)
      expect(iconSearchOutputSchema.safeParse(structured).success).toBe(true)
      expect(structured).toMatchObject({ limit: 3, removedAlias: 'trash-2', replacedBy: 'trash' })
      expect(iconSearchOutputSchema.parse(structured)).not.toHaveProperty('framework')
      const matches: readonly { name: string }[] = iconSearchOutputSchema.parse(structured).matches
      const trash = matches.find(match => match.name === 'trash')

      expect(trash).toMatchObject({ matchedBy: 'replacement', name: 'trash', pack: 'lucide' })
      expect(trash).toHaveProperty('usage.swiftui', 'LumenIcon(name: .trash)')
      expect(trash).toHaveProperty('usage.web', '<Icon name="trash" />')
      expect(resultText(result)).toContain('"trash-2" was removed in Lumen 6. Use "trash" instead.')

      const brand = await client.callTool({ arguments: { pack: 'brand', query: 'github' }, name: 'lumen_search_icons' })

      expect(brand.isError).toBe(false)
      expect(iconSearchOutputSchema.safeParse(resultStructuredContent(brand)).success).toBe(true)
      expect(resultStructuredContent(brand)).toMatchObject({ pack: 'brand' })

      const react = await client.callTool({
        arguments: { framework: 'react', limit: 3, query: 'trash-2' },
        name: 'lumen_search_icons'
      })
      const reactStructured = resultStructuredContent(react)

      expect(react.isError).toBe(false)
      expect(iconSearchOutputSchema.safeParse(reactStructured).success).toBe(true)
      expect(reactStructured).toMatchObject({ framework: 'react', removedAlias: 'trash-2', replacedBy: 'trash' })
      expect(reactStructured.matches).toEqual(
        expect.arrayContaining([
          {
            code: "import { Icon, Trash } from '@santi020k/lumen-react/icons'\n\n<Icon icon={Trash} />",
            matchedBy: 'replacement',
            name: 'trash',
            pack: 'lucide',
            score: 100
          }
        ])
      )
      expect(JSON.stringify(reactStructured).length).toBeLessThan(JSON.stringify(structured).length / 2)

      const none = await client.callTool({ arguments: { query: 'qwertyzzz' }, name: 'lumen_search_icons' })

      expect(none.isError).toBe(false)
      expect(resultStructuredContent(none)).toMatchObject({ matches: [], total: 0 })
    })
  })

  it('reports Lumen 6 and 7 removals and unknown icons through the validation contract', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: {
          code: [
            "import { lumenColors, getLumenIcon } from '@santi020k/lumen-core'",
            "import { Icon } from '@santi020k/lumen-react'",
            '<Icon name="serach" />',
            '<Icon name="trash-2" />'
          ].join('\n'),
          framework: 'react'
        },
        name: 'lumen_validate'
      })

      expect(result.isError).toBe(false)
      const report = resultStructuredContent(result)
      expect(report).toMatchObject({
        issues: [
          { column: 10, line: 1, ruleId: 'removed-api' },
          { column: 23, line: 1, ruleId: 'removed-api' },
          { column: 7, line: 3, ruleId: 'unknown-icon' },
          { column: 7, line: 4, ruleId: 'removed-api' }
        ],
        valid: false
      })
      expect(report).toHaveProperty('issues.1.suggestion', expect.stringContaining('loadLumenIcon'))
    })
  })

  it('registers the complete read-only tool surface with unique display titles', async () => {
    await withClient(async client => {
      const response = await client.listTools()

      expect(response.tools.map(tool => tool.name)).toEqual([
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
      ])

      const titles = new Set<string>()

      for (const tool of response.tools) {
        const title = tool.annotations?.title ?? ''
        expect(title).toMatch(/\p{L}+ \p{L}+/u)
        expect(titles.has(title)).toBe(false)
        titles.add(title)
        expect(tool.outputSchema).toBeDefined()
        expect(tool.annotations).toMatchObject({
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
          readOnlyHint: true
        })
      }
    })
  })

  it('calls a tool and serializes its text result', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: { detail: 'usage', framework: 'react', name: 'data-table' },
        name: 'lumen_get_component'
      })

      expect(result.isError).toBe(false)
      expect(resultText(result)).toContain('# DataTable')
      expect(resultText(result)).toContain('@santi020k/lumen-react')
      expect(resultStructuredContent(result)).toMatchObject({
        found: true
      })
    })
  })

  it('returns a native component batch that satisfies its output schema', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: { names: ['Button', 'Settings row', 'NotAComponent'], platform: 'compose' },
        name: 'lumen_get_native_components'
      })
      const structured = resultStructuredContent(result)

      expect(result.isError).toBe(false)
      expect(structured).toMatchObject({ deferred: [], platform: 'compose' })
      expect(structured.missing).toEqual([expect.objectContaining({ name: 'NotAComponent' })])
      expect(structured.packages).toEqual([expect.objectContaining({ packageName: 'com.santi020k:lumen-compose' })])
      expect(resultText(result)).toContain('import com.santi020k.lumen.LumenSettingsRow')
    })
  })

  it('returns a lean component batch that satisfies its output schema', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: { framework: 'react', names: ['Dialog', 'Drawer', 'Badge', 'Select'] },
        name: 'lumen_get_components'
      })
      const structured = resultStructuredContent(result)

      expect(result.isError).toBe(false)
      expect(resultText(result)).toContain('### useDialog')
      expect(structured).toMatchObject({ deferred: [], framework: 'react', missing: [] })
      expect(structured.hooks).toHaveProperty('useDialog')
      expect(JSON.stringify(structured).length).toBeLessThan(20_000)
    })
  })

  it('resolves a task recipe in the same component batch', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: { framework: 'react', includeSetup: true, task: 'Editable customer dashboard' },
        name: 'lumen_get_components'
      })
      const structured = resultStructuredContent(result)
      const text = resultText(result)

      expect(result.isError).toBe(false)
      expect(structured).toMatchObject({ framework: 'react', missing: [], task: { id: 'editable-customer-dashboard' } })
      expect(text).toContain('## Task: Editable customer dashboard (editable-customer-dashboard)')
      expect(text).toContain('### Avoid')
      expect(text).toContain('@santi020k/lumen-react')

      const entryNames = (value: unknown): string[] =>
        Array.isArray(value)
          ? value.flatMap((entry: unknown) => {
              if (typeof entry === 'string') return [entry]

              return typeof entry === 'object' && entry !== null && 'name' in entry && typeof entry.name === 'string'
                ? [entry.name]
                : []
            })
          : []

      // Every task component comes back as a contract or as a deferred name for the next call.
      expect([...entryNames(structured.components), ...entryNames(structured.deferred)]).toEqual(
        expect.arrayContaining(['PageHeader', 'DataTable', 'Sheet', 'AlertDialog'])
      )
    })
  })

  it('asks for names or a task and corrects a misspelled task', async () => {
    await withClient(async client => {
      const empty = await client.callTool({ arguments: { framework: 'react' }, name: 'lumen_get_components' })

      expect(empty.isError).toBe(true)
      expect(resultText(empty)).toContain('Pass names, task, or both.')

      const misspelled = await client.callTool({
        arguments: { framework: 'react', task: 'editable-customers-dashboard' },
        name: 'lumen_get_components'
      })

      expect(misspelled.isError).toBe(true)
      expect(resultText(misspelled)).toContain('Did you mean editable-customer-dashboard?')
    })
  })

  const requestWebSetup = async (client: Client) => {
    const result = await client.callTool({
      arguments: { includeSetup: true, names: ['Dialog', 'ThemeToggle'] },
      name: 'lumen_get_components'
    })
    const text = resultText(result)

    expect(result.isError).toBe(false)
    expect(text).toContain('## Setup')
    expect(text).toContain('body {')
    expect(text).toContain('useThemeToggle()')
    expect(text).toContain('DialogTitle')
    return result
  }

  it('returns web setup as text when structured output is off', async () => {
    await withClient(
      async client => {
        const result = await requestWebSetup(client)

        expect(result.structuredContent).toBeUndefined()
      },
      { scope: parseScopeTargets('react', false), structured: false }
    )
  })

  it('includes web setup in structured output when requested', async () => {
    await withClient(
      async client => {
        const batch = resultStructuredContent(await requestWebSetup(client))

        expect(batch).toMatchObject({ deferred: [], framework: 'react' })
        expect(batch.setup).toContain('data-theme="dark"')
      },
      { scope: parseScopeTargets('react', false), structured: true }
    )
  })

  it('executes every catalog discovery tool over MCP', async () => {
    await withClient(async client => {
      const discoveryResults = await Promise.all([
        client.callTool({
          arguments: { framework: 'astro', query: 'button' },
          name: 'lumen_list_components'
        }),
        client.callTool({
          arguments: { platform: 'react-native', query: 'button' },
          name: 'lumen_list_native_components'
        }),
        client.callTool({
          arguments: { name: 'Button', platform: 'swiftui' },
          name: 'lumen_get_native_component'
        }),
        client.callTool({
          arguments: { framework: 'elements', name: 'scheduler' },
          name: 'lumen_get_recipe'
        }),
        client.callTool({
          arguments: { limit: 5, query: 'date input' },
          name: 'lumen_search'
        }),
        client.callTool({ arguments: {}, name: 'lumen_get_meta' }),
        client.callTool({ arguments: {}, name: 'lumen_get_tokens' }),
        client.callTool({ arguments: {}, name: 'lumen_get_rules' }),
        client.callTool({ arguments: { theme: 'paper' }, name: 'lumen_get_tokens' })
      ])
      const [
        listResult,
        nativeListResult,
        nativeResult,
        recipeResult,
        searchResult,
        metaResult,
        tokensResult,
        rulesResult,
        themeResult
      ] = discoveryResults

      expect(resultText(listResult)).toContain('Button')
      expect(resultText(nativeListResult)).toContain('Button')
      expect(resultText(nativeResult)).toContain('import LumenUI')
      expect(resultText(recipeResult)).toContain('lumen add scheduler --target elements')
      expect(resultText(searchResult)).toContain('DatePicker')
      expect(resultText(metaResult)).toContain('Catalog hash')
      expect(resultText(tokensResult)).toContain('Lumen design tokens')
      expect(JSON.stringify(resultStructuredContent(tokensResult)).length).toBeLessThan(8000)
      expect(resultText(rulesResult)).toContain('@santi020k/lumen')
      expect(resultStructuredContent(themeResult)).toMatchObject({ found: true, theme: { id: 'paper' } })

      for (const result of discoveryResults) {
        expect(result.isError).toBe(false)
        expect(resultStructuredContent(result)).not.toEqual({})
      }
    })
  })

  it('filters search kind over the MCP input/output boundary', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        name: 'lumen_search',
        arguments: { query: 'button', kind: 'component', framework: 'react', limit: 1 }
      })
      expect(result.isError).not.toBe(true)
      const structured = resultStructuredContent(result)
      expect(structured.results).toEqual([expect.objectContaining({ kind: 'component', name: 'Button' })])
      expect(structured.total).toBeGreaterThan(1)
    })
  })

  it('reports an unknown token theme with the valid ids', async () => {
    await withClient(async client => {
      const result = await client.callTool({ arguments: { theme: 'neon' }, name: 'lumen_get_tokens' })

      expect(result.isError).toBe(true)
      const structured = resultStructuredContent(result)

      expect(structured).toMatchObject({ found: false })
      expect(structured).toHaveProperty('themes', expect.arrayContaining(['paper']))
      expect(resultText(result)).toContain('Unknown theme "neon". Theme ids: default, glass')
    })
  })

  it.each([
    {
      arguments: { kind: 'everything', query: 'button' },
      name: 'lumen_search'
    },
    {
      arguments: { framework: 'gpui', query: 'trash' },
      name: 'lumen_search_icons'
    },
    {
      arguments: { theme: '   ' },
      name: 'lumen_get_tokens'
    },
    {
      arguments: { name: 'Button', platform: 'ios' },
      name: 'lumen_get_native_component'
    },
    {
      arguments: { platform: 'arkui' },
      name: 'lumen_list_native_components'
    },
    {
      arguments: { framework: 'vue' },
      name: 'lumen_list_components'
    },
    {
      arguments: { extra: true, name: 'Button' },
      name: 'lumen_get_component'
    },
    {
      arguments: { detail: 'everything', name: 'Button' },
      name: 'lumen_get_component'
    },
    {
      arguments: { framework: 'rust', name: 'Button' },
      name: 'lumen_get_component'
    },
    {
      arguments: { code: '<Button>Save</Button>', framework: 'dioxus' },
      name: 'lumen_validate'
    },
    {
      arguments: { limit: 101, query: 'button' },
      name: 'lumen_search'
    },
    {
      arguments: { targetVersion: '5.0.0' },
      name: 'lumen_get_migration'
    },
    {
      arguments: { pack: 'material', query: 'trash' },
      name: 'lumen_search_icons'
    },
    {
      arguments: { limit: 101, query: 'trash' },
      name: 'lumen_search_icons'
    },
    {
      arguments: { query: '   ' },
      name: 'lumen_search_icons'
    },
    {
      arguments: { query: 'x'.repeat(201) },
      name: 'lumen_search_icons'
    },
    {
      arguments: { query: 'x'.repeat(501) },
      name: 'lumen_search'
    },
    {
      arguments: { query: 'x'.repeat(501) },
      name: 'lumen_list_components'
    },
    {
      arguments: { recipe: 'x'.repeat(81) },
      name: 'lumen_list_components'
    },
    {
      arguments: { name: 'x'.repeat(81) },
      name: 'lumen_get_component'
    },
    {
      arguments: { query: 'x'.repeat(501) },
      name: 'lumen_list_native_components'
    },
    {
      arguments: { name: 'x'.repeat(81), platform: 'swiftui' },
      name: 'lumen_get_native_component'
    },
    {
      arguments: { name: 'x'.repeat(81) },
      name: 'lumen_get_recipe'
    },
    {
      arguments: {
        packageVersions: Object.fromEntries(Array.from({ length: 101 }, (_, index) => [`package-${index}`, '1.0.0']))
      },
      name: 'lumen_check_compatibility'
    },
    {
      arguments: { baseline: { components: { ['x'.repeat(81)]: '0'.repeat(64) }, recipes: {} } },
      name: 'lumen_diff_catalog'
    },
    {
      arguments: {
        baseline: {
          components: Object.fromEntries(Array.from({ length: 2_001 }, (_, index) => [`c${index}`, '0'.repeat(64)])),
          recipes: {}
        }
      },
      name: 'lumen_diff_catalog'
    }
  ])('rejects invalid arguments for $name', async ({ arguments: args, name }) => {
    await withClient(async client => {
      const result = await client.callTool({ arguments: args, name })

      expect(result.isError).toBe(true)
      expect(resultText(result)).toContain('Invalid arguments')
    })
  })

  it('accepts inputs at their length limits and keeps repeated-word searches small', async () => {
    await withClient(async client => {
      const query = `${'button '.repeat(71)}btn`
      const name = 'x'.repeat(80)
      const hash = '0'.repeat(64)
      const results = await Promise.all([
        client.callTool({ arguments: { limit: 100, query }, name: 'lumen_search' }),
        client.callTool({ arguments: { query, recipe: name }, name: 'lumen_list_components' }),
        client.callTool({ arguments: { query }, name: 'lumen_list_native_components' }),
        client.callTool({ arguments: { name }, name: 'lumen_get_component' }),
        client.callTool({ arguments: { name, platform: 'swiftui' }, name: 'lumen_get_native_component' }),
        client.callTool({ arguments: { name }, name: 'lumen_get_recipe' }),
        client.callTool({
          arguments: {
            packageVersions: Object.fromEntries(
              Array.from({ length: 100 }, (_, index) => [`package-${index}`, '1.0.0'])
            )
          },
          name: 'lumen_check_compatibility'
        }),
        client.callTool({
          arguments: {
            baseline: {
              components: Object.fromEntries(Array.from({ length: 2_000 }, (_, index) => [`c${index}`, hash])),
              recipes: {}
            }
          },
          name: 'lumen_diff_catalog'
        })
      ])

      expect(query).toHaveLength(500)
      expect(results.filter(result => resultText(result).includes('Invalid arguments'))).toEqual([])

      // Each distinct word is ranked once; before the limit, every repeat was listed again per result.
      expect(JSON.stringify(results[0]).length).toBeLessThan(80_000)
      expect(resultStructuredContent(results[0]).results).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Button' })])
      )
    })
  })

  it('serves lumen-dioxus contracts over MCP while recipes stay web-only', async () => {
    await withClient(async client => {
      const componentCount = loadLumenData().components.length

      const [usage, source, summary, list, searchResult, recipe, unknown, diagnostics, astroResource] =
        await Promise.all([
          client.callTool({
            arguments: { framework: 'dioxus', name: 'date-range-picker' },
            name: 'lumen_get_component'
          }),
          client.callTool({
            arguments: { detail: 'source', framework: 'dioxus', name: 'Button' },
            name: 'lumen_get_component'
          }),
          client.callTool({
            arguments: { detail: 'summary', framework: 'dioxus', name: 'Button' },
            name: 'lumen_get_component'
          }),
          client.callTool({ arguments: { framework: 'dioxus' }, name: 'lumen_list_components' }),
          client.callTool({
            arguments: { framework: 'dioxus', limit: 5, query: 'searchable select options' },
            name: 'lumen_search'
          }),
          client.callTool({ arguments: { framework: 'dioxus', name: 'scheduler' }, name: 'lumen_get_recipe' }),
          client.callTool({
            arguments: { framework: 'dioxus', name: 'NotARealComponent' },
            name: 'lumen_get_component'
          }),
          client.callTool({ arguments: {}, name: 'lumen_diagnose' }),
          client.readResource({ uri: 'lumen://components/button' })
        ])

      expect(usage.isError).toBe(false)
      expect(resultText(usage)).toContain('# DateRangePicker')
      expect(resultText(usage)).toContain('use lumen_dioxus::prelude::*;')
      expect(resultStructuredContent(usage)).toMatchObject({
        component: { framework: { crate: 'lumen-dioxus', language: 'rust' }, name: 'DateRangePicker' },
        found: true
      })

      expect(source.isError).toBe(false)
      expect(resultStructuredContent(source)).toMatchObject({
        component: { framework: { sourceFile: 'packages/dioxus/src/button.rs' } },
        found: true
      })
      expect(summary.isError).toBe(false)
      expect(resultText(summary)).not.toContain('## Example')

      expect(list.isError).toBe(false)
      expect(resultStructuredContent(list)).toMatchObject({ count: componentCount })

      expect(searchResult.isError).toBe(false)
      expect(JSON.stringify(resultStructuredContent(searchResult))).toContain('"Combobox"')
      expect(resultText(searchResult)).not.toContain('recipe:')

      expect(recipe.isError).toBe(true)
      expect(resultText(recipe)).toContain('dioxus starter files are not available')
      expect(resultText(recipe)).not.toContain('Invalid arguments')
      expect(resultStructuredContent(recipe)).toMatchObject({ found: false })

      expect(unknown.isError).toBe(true)
      expect(resultText(unknown)).toContain('Unknown component')

      expect(diagnostics.isError).toBe(false)
      expect(resultStructuredContent(diagnostics)).toMatchObject({
        frameworkCoverage: { dioxus: componentCount },
        status: 'healthy'
      })
      expect(resultText(diagnostics)).toContain(`Dioxus: ${componentCount}`)

      const [resource] = astroResource.contents
      const astroComponent: unknown = resource && 'text' in resource ? JSON.parse(resource.text) : undefined

      expect(astroComponent).toMatchObject({
        component: {
          framework: { packageName: '@santi020k/lumen-astro' },
          frameworks: ['astro', 'elements', 'react', 'dioxus']
        },
        found: true
      })
    })
  })

  it('compares native catalogs over MCP', async () => {
    await withClient(async client => {
      const gaps = await client.callTool({
        arguments: { detail: 'descriptions', missingOn: 'harmonyos', platform: 'react-native' },
        name: 'lumen_list_native_components'
      })

      expect(gaps.isError).toBe(false)
      expect(resultText(gaps)).toContain('(character-count)')
      expect(resultText(gaps)).not.toContain('(floating-badge)')
      expect(resultText(gaps)).not.toContain('(wearable-action)')
    })
  })

  it('serves the ArkUI pilot catalog for harmonyos over MCP', async () => {
    await withClient(async client => {
      const [list, button, wearableAction, diagnostics] = await Promise.all([
        client.callTool({
          arguments: { detail: 'descriptions', platform: 'harmonyos' },
          name: 'lumen_list_native_components'
        }),
        client.callTool({
          arguments: { detail: 'source', name: 'Button', platform: 'harmonyos' },
          name: 'lumen_get_native_component'
        }),
        client.callTool({
          arguments: { name: 'wearable-action', platform: 'harmonyos' },
          name: 'lumen_get_native_component'
        }),
        client.callTool({ arguments: {}, name: 'lumen_diagnose' })
      ])

      expect(list.isError).toBe(false)
      expect(resultStructuredContent(list)).toMatchObject({ count: 132 })
      expect(resultText(list)).toContain('Text field (text-field)')
      expect(resultText(list)).toContain('Radio group (radio-group)')
      expect(resultText(list)).toContain('Icon button (icon-button)')
      expect(resultText(list)).toContain('Tabs (tabs)')

      expect(button.isError).toBe(false)
      expect(resultStructuredContent(button)).toMatchObject({
        component: {
          implementation: { language: 'arkts', maturity: 'Pilot', packageName: '@santi020k/lumen-arkui' },
          platform: 'harmonyos'
        },
        found: true
      })
      expect(resultText(button)).toContain('export struct LumenButton')

      expect(wearableAction.isError).toBe(true)
      expect(resultStructuredContent(wearableAction)).toMatchObject({ found: false })
      expect(resultText(wearableAction)).toContain('Available platforms: compose, swiftui.')

      expect(diagnostics.isError).toBe(false)
      expect(resultStructuredContent(diagnostics)).toMatchObject({
        nativeCoverage: { harmonyos: 132 },
        status: 'healthy'
      })
      expect(resultText(diagnostics)).toContain('ArkUI (pilot): 132')
    })
  })

  it('compares catalog manifests and reports snapshot health over MCP', async () => {
    await withClient(async client => {
      const manifest = await client.callTool({
        arguments: {},
        name: 'lumen_get_catalog_manifest'
      })
      const manifestContent = resultStructuredContent(manifest)
      const [diff, diagnostics] = await Promise.all([
        client.callTool({
          arguments: {
            baseline: manifestContent.manifest,
            baselineCatalogHash: manifestContent.catalogHash
          },
          name: 'lumen_diff_catalog'
        }),
        client.callTool({ arguments: {}, name: 'lumen_diagnose' })
      ])

      expect(resultStructuredContent(diff)).toMatchObject({ unchanged: true })
      expect(resultStructuredContent(diagnostics)).toMatchObject({ status: 'healthy' })
    })
  })

  it('rejects ambiguous whitespace catalog keys instead of collapsing entries', async () => {
    await withClient(async client => {
      const data = loadLumenData()
      const componentName = Object.keys(data.catalogManifest.components)[0]

      if (componentName === undefined) throw new Error('Expected a component in the catalog')

      const componentHash = data.catalogManifest.components[componentName]

      if (componentHash === undefined) throw new Error('Expected a component fingerprint')
      const spacedName = ` ${componentName} `
      const diff = await client.callTool({
        arguments: {
          baseline: {
            components: { [componentName]: componentHash, [spacedName]: componentHash },
            recipes: {}
          }
        },
        name: 'lumen_diff_catalog'
      })

      expect(diff.isError).toBe(true)
      expect(resultText(diff)).toContain(`baseline.components.${spacedName}: Invalid key in record`)

      const valid = await client.callTool({
        arguments: {
          baseline: {
            components: {
              [componentName]: componentHash,
              constructor: '2'.repeat(64),
              toString: '3'.repeat(64)
            },
            recipes: {}
          }
        },
        name: 'lumen_diff_catalog'
      })

      expect(valid.isError).toBeFalsy()
      expect(resultStructuredContent(valid)).toMatchObject({
        components: { removed: ['constructor', 'toString'], unchanged: [componentName] }
      })
    })
  })

  it('preserves domain errors as MCP tool errors', async () => {
    await withClient(async client => {
      const result = await client.callTool({
        arguments: { name: 'NotARealComponent' },
        name: 'lumen_get_component'
      })

      expect(result.isError).toBe(true)
      expect(resultText(result)).toContain('Unknown component')
      expect(resultStructuredContent(result)).toMatchObject({ found: false })
    })
  })

  it('lists and reads stable catalog resources', async () => {
    await withClient(async client => {
      const resources = await client.listResources()
      const templates = await client.listResourceTemplates()

      expect(resources.resources.some(resource => resource.uri === 'lumen://rules')).toBe(true)
      expect(resources.resources.some(resource => resource.uri === 'lumen://meta')).toBe(true)
      expect(resources.resources.some(resource => resource.uri === 'lumen://catalog-manifest')).toBe(true)
      expect(resources.resources.some(resource => resource.uri === 'lumen://diagnostics')).toBe(true)
      expect(resources.resources.some(resource => resource.uri === 'lumen://components/button')).toBe(true)
      expect(resources.resources.some(resource => resource.uri === 'lumen://native-components')).toBe(true)
      expect(templates.resourceTemplates.map(template => template.uriTemplate)).toEqual([
        'lumen://components/{name}',
        'lumen://native-components/{name}',
        'lumen://recipes/{name}'
      ])

      const [rules, component, nativeComponent, recipe] = await Promise.all([
        client.readResource({ uri: 'lumen://rules' }),
        client.readResource({ uri: 'lumen://components/date-range-picker' }),
        client.readResource({ uri: 'lumen://native-components/button' }),
        client.readResource({ uri: 'lumen://recipes/advanced-fields' })
      ])

      expect(rules.contents[0]).toMatchObject({ mimeType: 'text/markdown' })
      expect(JSON.stringify(component.contents[0])).toContain('DateRangePicker')
      expect(JSON.stringify(nativeComponent.contents[0])).toContain('LumenButton')
      expect(JSON.stringify(recipe.contents[0])).toContain('advanced-fields')
    })
  })

  it('decodes resource template variables once safely and resolves native component aliases', async () => {
    await withClient(async client => {
      const parseResource = (resource: Awaited<ReturnType<Client['readResource']>>): unknown => {
        const first = resource.contents[0]

        if (!first || !('text' in first)) throw new Error('Expected text resource content')

        return JSON.parse(first.text)
      }

      const completion = await client.complete({
        argument: { name: 'name', value: 'Symbol' },
        ref: { type: 'ref/resource', uri: 'lumen://native-components/{name}' }
      })

      expect(completion.completion.values).toContain('Symbol picker')

      const [
        encodedSpaceNative,
        rawSpaceNative,
        symbolAliasNative,
        underscoreNative,
        wearComposeNative,
        wearSwiftNative,
        encodedComponent,
        doubleEncodedNative,
        malformedComponent,
        malformedNative,
        malformedRecipe
      ] = await Promise.all([
        client.readResource({ uri: 'lumen://native-components/Symbol%20picker' }),
        client.readResource({ uri: 'lumen://native-components/Symbol picker' }),
        client.readResource({ uri: 'lumen://native-components/LumenSymbolPicker' }),
        client.readResource({ uri: 'lumen://native-components/SYMBOL_PICKER' }),
        client.readResource({ uri: 'lumen://native-components/LumenWearActionButton' }),
        client.readResource({ uri: 'lumen://native-components/lumen-watch-action-button' }),
        client.readResource({ uri: 'lumen://components/Date%20Range%20Picker' }),
        client.readResource({ uri: 'lumen://native-components/Symbol%2520picker' }),
        client.readResource({ uri: 'lumen://components/%E0%A4%A' }),
        client.readResource({ uri: 'lumen://native-components/%E0%A4%A' }),
        client.readResource({ uri: 'lumen://recipes/%E0%A4%A' })
      ])

      for (const match of [encodedSpaceNative, rawSpaceNative, symbolAliasNative, underscoreNative]) {
        expect(parseResource(match)).toMatchObject({
          component: {
            implementation: { symbol: 'LumenSymbolPicker' },
            name: 'Symbol picker',
            platform: 'swiftui'
          },
          found: true
        })
      }

      expect(parseResource(wearComposeNative)).toMatchObject({
        component: {
          implementation: { symbol: 'LumenWearActionButton' },
          name: 'Wearable action',
          platform: 'compose'
        },
        found: true
      })
      expect(parseResource(wearSwiftNative)).toMatchObject({
        component: {
          implementation: { symbol: 'LumenWatchActionButton' },
          name: 'Wearable action',
          platform: 'swiftui'
        },
        found: true
      })
      expect(parseResource(encodedComponent)).toMatchObject({
        component: { name: 'DateRangePicker' },
        found: true
      })
      expect(parseResource(doubleEncodedNative)).toMatchObject({ found: false })
      expect(parseResource(malformedComponent)).toMatchObject({ found: false })
      expect(parseResource(malformedNative)).toMatchObject({ found: false })
      expect(parseResource(malformedRecipe)).toMatchObject({ found: false })
    })
  })
})

describe('a server scoped to one kind of project', () => {
  const toolNames = async (client: Client) => (await client.listTools()).tools.map(tool => tool.name).sort()

  const toolArguments = async (client: Client, name: string): Promise<Record<string, unknown>> => {
    const tool = (await client.listTools()).tools.find(entry => entry.name === name)

    if (!tool) throw new Error(`Missing ${name}`)

    return { ...tool.inputSchema.properties }
  }

  /** The values a tool argument accepts, or undefined when the tool leaves the argument out. */
  const argumentValues = async (client: Client, name: string, argument: string): Promise<unknown> => {
    const property = (await toolArguments(client, name))[argument]

    return typeof property === 'object' && property !== null && 'enum' in property ? property.enum : undefined
  }

  const resourceUris = async (client: Client): Promise<string[]> =>
    (await client.listResources()).resources.map(resource => resource.uri)

  const countWithPrefix = (uris: readonly string[], prefix: string): number =>
    uris.filter(uri => uri.startsWith(prefix)).length

  it('registers only the tools a React project uses and defaults to react', async () => {
    await withClient(
      async client => {
        expect(await toolNames(client)).toEqual([
          'lumen_check_compatibility',
          'lumen_get_component',
          'lumen_get_components',
          'lumen_get_recipe',
          'lumen_get_rules',
          'lumen_get_setup',
          'lumen_get_tokens',
          'lumen_list_components',
          'lumen_search',
          'lumen_search_icons',
          'lumen_validate'
        ])
        expect(client.getInstructions()).toContain('This server is scoped to react (set by --target)')

        const batch = await client.callTool({ arguments: { names: ['Dialog'] }, name: 'lumen_get_components' })
        const setup = await client.callTool({ arguments: {}, name: 'lumen_get_setup' })
        const validation = await client.callTool({
          arguments: {
            code: "import { Button } from '@santi020k/lumen-react'\nexport const A = () => <Button>Go</Button>"
          },
          name: 'lumen_validate'
        })
        const icons = await client.callTool({ arguments: { limit: 1, query: 'menu' }, name: 'lumen_search_icons' })

        expect(resultStructuredContent(batch)).toMatchObject({ framework: 'react' })
        expect(resultStructuredContent(setup)).toMatchObject({ setup: { target: 'react' } })
        expect(resultStructuredContent(validation)).toMatchObject({ framework: 'react' })
        expect(resultText(icons)).toContain('@santi020k/lumen-react')
      },
      { scope: parseScopeTargets('react', false) }
    )
  })

  it('lists only the React target in a React project and rejects other targets', async () => {
    await withClient(
      async client => {
        for (const [tool, argument] of [
          ['lumen_get_component', 'framework'],
          ['lumen_get_components', 'framework'],
          ['lumen_get_recipe', 'framework'],
          ['lumen_get_setup', 'target'],
          ['lumen_list_components', 'framework'],
          ['lumen_search', 'framework'],
          ['lumen_search_icons', 'framework'],
          ['lumen_validate', 'framework']
        ] as const) {
          expect(await argumentValues(client, tool, argument)).toEqual(['react'])
        }

        expect(await toolArguments(client, 'lumen_search')).not.toHaveProperty('platform')
        expect(await argumentValues(client, 'lumen_search', 'kind')).toEqual(['component', 'recipe', 'rule', 'token'])

        const { tools } = await client.listTools()
        const descriptions = JSON.stringify(tools.map(tool => [tool.description, tool.inputSchema]))

        expect(descriptions).not.toContain('dioxus')
        expect(descriptions).not.toContain('harmonyos')
        expect(descriptions).toContain('Defaults to react in this project.')
        expect(tools.find(tool => tool.name === 'lumen_validate')?.description).toContain('check a React snippet')

        const [astro, nativeSearch] = await Promise.all([
          client.callTool({ arguments: { framework: 'astro', names: ['Button'] }, name: 'lumen_get_components' }),
          client.callTool({ arguments: { platform: 'swiftui', query: 'button' }, name: 'lumen_search' })
        ])

        expect(astro.isError).toBe(true)
        expect(nativeSearch.isError).toBe(true)
      },
      { scope: parseScopeTargets('react', false) }
    )
  })

  it('lists only the resources a React project uses and still reads any resource', async () => {
    await withClient(
      async client => {
        const data = loadLumenData()
        const uris = await resourceUris(client)
        const recipes = data.recipes.filter(recipe => !recipe.frameworks || recipe.frameworks.includes('react'))

        expect(countWithPrefix(uris, 'lumen://native-components/')).toBe(0)
        expect(countWithPrefix(uris, 'lumen://components/')).toBe(
          data.components.filter(component => component.frameworks.react).length
        )
        expect(countWithPrefix(uris, 'lumen://recipes/')).toBe(recipes.length)
        expect(recipes.length).toBeLessThan(data.recipes.length)

        const native = await client.readResource({ uri: 'lumen://native-components/button' })

        expect(JSON.stringify(native.contents[0])).toContain('LumenButton')
      },
      { scope: parseScopeTargets('react', false) }
    )
  })

  it('lists only SwiftUI resources and leaves web arguments out of a SwiftUI project', async () => {
    await withClient(
      async client => {
        const data = loadLumenData()
        const uris = await resourceUris(client)

        expect(countWithPrefix(uris, 'lumen://components/')).toBe(0)
        expect(countWithPrefix(uris, 'lumen://recipes/')).toBe(0)
        expect(countWithPrefix(uris, 'lumen://native-components/')).toBe(
          data.nativeComponents.filter(component => component.implementations.swiftui).length
        )
        expect(JSON.stringify(await client.readResource({ uri: 'lumen://components/button' }))).toContain('Button')

        expect(await toolArguments(client, 'lumen_search')).not.toHaveProperty('framework')
        expect(await toolArguments(client, 'lumen_search')).not.toHaveProperty('kind')
        expect(await argumentValues(client, 'lumen_search', 'platform')).toEqual(['swiftui'])
        expect(await argumentValues(client, 'lumen_get_native_components', 'platform')).toEqual(['swiftui'])
        expect(await argumentValues(client, 'lumen_list_native_components', 'platform')).toEqual(['swiftui'])

        const batch = await client.callTool({
          arguments: { names: ['Button', 'Toggle'] },
          name: 'lumen_get_native_components'
        })

        expect(batch.isError).toBe(false)
        expect(resultStructuredContent(batch)).toMatchObject({ imports: ['import LumenUI'], platform: 'swiftui' })

        const list = await client.callTool({ arguments: {}, name: 'lumen_list_native_components' })

        expect(resultStructuredContent(list)).toMatchObject({ detail: 'names' })
        expect(resultText(list)).toContain('for swiftui')
      },
      { scope: { migration: false, source: 'detected', targets: ['swiftui'] } }
    )
  })

  it('defaults native tools to the one platform beside a web framework', async () => {
    await withClient(
      async client => {
        const button = await client.callTool({ arguments: { name: 'button' }, name: 'lumen_get_native_component' })

        expect(button.isError).toBe(false)
        expect(resultStructuredContent(button)).toMatchObject({ component: { platform: 'swiftui' } })
        expect(await argumentValues(client, 'lumen_search', 'framework')).toEqual(['react'])
        expect(await argumentValues(client, 'lumen_search', 'platform')).toEqual(['swiftui'])
        expect(await argumentValues(client, 'lumen_get_setup', 'target')).toEqual(['react', 'swiftui'])
      },
      { scope: parseScopeTargets('react,swiftui', false) }
    )
  })

  it('describes the lumen-dioxus crate only where the scope uses it', async () => {
    await withClient(
      async client => {
        const { tools } = await client.listTools()

        expect(tools.find(tool => tool.name === 'lumen_get_component')?.description).toContain('lumen-dioxus')
        expect(tools.find(tool => tool.name === 'lumen_search')?.description).not.toContain('recipes')
        expect(await argumentValues(client, 'lumen_search', 'kind')).toEqual(['component', 'rule', 'token'])
        expect(await argumentValues(client, 'lumen_get_components', 'framework')).toEqual(['dioxus'])
      },
      { scope: parseScopeTargets('dioxus', false) }
    )
  })

  it('registers native tools for a SwiftUI project and defaults the platform', async () => {
    await withClient(
      async client => {
        const names = await toolNames(client)

        expect(names).toContain('lumen_get_native_component')
        expect(names).toContain('lumen_get_migration')
        expect(names).not.toContain('lumen_get_components')
        expect(names).not.toContain('lumen_validate')

        const button = await client.callTool({ arguments: { name: 'button' }, name: 'lumen_get_native_component' })

        expect(button.isError).toBe(false)
        expect(resultText(button)).toContain('SwiftUI')
      },
      { scope: { migration: true, source: 'detected', targets: ['swiftui'] } }
    )
  })

  it('keeps every tool, target and resource without a scope', async () => {
    await withClient(async client => {
      const data = loadLumenData()
      const uris = await resourceUris(client)

      expect(await toolNames(client)).toHaveLength(19)
      expect(client.getInstructions()).not.toContain('scoped to')
      expect(await argumentValues(client, 'lumen_search', 'framework')).toEqual([
        'astro',
        'react',
        'elements',
        'dioxus'
      ])
      expect(await argumentValues(client, 'lumen_search', 'platform')).toEqual([
        'react-native',
        'swiftui',
        'compose',
        'harmonyos'
      ])
      expect(await argumentValues(client, 'lumen_search_icons', 'framework')).toHaveLength(10)
      expect(await argumentValues(client, 'lumen_get_setup', 'target')).toHaveLength(11)
      expect(countWithPrefix(uris, 'lumen://components/')).toBe(data.components.length)
      expect(countWithPrefix(uris, 'lumen://native-components/')).toBe(data.nativeComponents.length)
      expect(countWithPrefix(uris, 'lumen://recipes/')).toBe(data.recipes.length)
    })
  })
})

describe('a local server that reads the project', () => {
  let root = ''

  const inputProperties = async (client: Client, name: string): Promise<string[]> => {
    const tool = (await client.listTools()).tools.find(entry => entry.name === name)

    return Object.keys(tool?.inputSchema.properties ?? {})
  }

  beforeAll(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'lumen-mcp-project-')))

    await mkdir(join(root, 'src'), { recursive: true })
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({
        dependencies: {
          '@santi020k/lumen-react': `^${loadLumenData().meta.packageVersions['@santi020k/lumen-react']}`,
          react: '^19.0.0'
        },
        name: 'fixture-app'
      })
    )
    await writeFile(
      join(root, 'src', 'App.tsx'),
      'import { Button } from \'@santi020k/lumen-react\'\nexport const App = () => <Button variant="ghost">Save</Button>\n'
    )
  })

  afterAll(async () => {
    await rm(root, { force: true, recursive: true })
  })

  it('adds lumen_get_project and projectPath only when the server is given a project', async () => {
    await withClient(
      async client => {
        const { tools } = await client.listTools()
        const names = tools.map(tool => tool.name)

        expect(names).toHaveLength(20)
        expect(names.slice(-3)).toEqual(['lumen_get_project', 'lumen_validate', 'lumen_get_rules'])
        const projectTool = tools.find(tool => tool.name === 'lumen_get_project')

        expect(projectTool?.annotations).toMatchObject({
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
          readOnlyHint: true
        })
        expect(projectTool?.outputSchema).toBeDefined()
        expect(await inputProperties(client, 'lumen_get_project')).toEqual(['path'])
        expect(await inputProperties(client, 'lumen_validate')).toEqual(['code', 'framework', 'projectPath'])
        expect(client.getInstructions()).toContain('read the existing app with lumen_get_project')
      },
      { project: { cwd: root } }
    )

    await withClient(async client => {
      const names = (await client.listTools()).tools.map(tool => tool.name)

      expect(names).not.toContain('lumen_get_project')
      expect(await inputProperties(client, 'lumen_validate')).toEqual(['code', 'framework'])
      expect(client.getInstructions()).not.toContain('lumen_get_project')
      await expect(client.callTool({ arguments: {}, name: 'lumen_get_project' })).rejects.toThrow(
        'Tool lumen_get_project not found'
      )

      const rejected = await client.callTool({
        arguments: { code: '<Button>Go</Button>', framework: 'react', projectPath: root },
        name: 'lumen_validate'
      })

      expect(rejected.isError).toBe(true)
    })
  })

  it('keeps project tools for web scopes and leaves them out of native-only scopes', async () => {
    await withClient(
      async client => {
        const names = (await client.listTools()).tools.map(tool => tool.name)

        expect(names).toContain('lumen_get_project')
        expect(names).toHaveLength(12)
      },
      { project: { cwd: root }, scope: parseScopeTargets('react', false) }
    )

    await withClient(
      async client => {
        const names = (await client.listTools()).tools.map(tool => tool.name)

        expect(names).not.toContain('lumen_get_project')
        expect(names).not.toContain('lumen_validate')
        expect(client.getInstructions()).toContain('lumen_get_native_components')
        expect(client.getInstructions()).not.toContain('includeSetup')
      },
      { project: { cwd: root }, scope: { migration: true, source: 'detected', targets: ['swiftui'] } }
    )
  })

  it('summarizes the project and compares validated code with it', async () => {
    await withClient(
      async client => {
        const [summary, missing, compared, alone, unreadable] = await Promise.all([
          client.callTool({ arguments: {}, name: 'lumen_get_project' }),
          client.callTool({ arguments: { path: 'missing-app' }, name: 'lumen_get_project' }),
          client.callTool({
            arguments: {
              code: 'import { Button } from \'@santi020k/lumen-react\'\n<Button variant="outline">Cancel</Button>',
              framework: 'react',
              projectPath: '.'
            },
            name: 'lumen_validate'
          }),
          client.callTool({
            arguments: {
              code: 'import { Button } from \'@santi020k/lumen-react\'\n<Button variant="outline">Cancel</Button>',
              framework: 'react'
            },
            name: 'lumen_validate'
          }),
          client.callTool({
            arguments: { code: '<p>Hi</p>', framework: 'react', projectPath: 'missing-app' },
            name: 'lumen_validate'
          })
        ])

        expect(summary.isError).toBe(false)
        expect(resultStructuredContent(summary)).toMatchObject({
          components: { Button: { count: 1, props: { variant: { ghost: 1 } } } },
          name: 'fixture-app',
          root
        })
        expect(resultText(summary)).toContain('Lumen project fixture-app at')

        expect(missing.isError).toBe(true)
        expect(resultStructuredContent(missing)).toEqual({
          found: false,
          message: `Can't read the project at ${join(root, 'missing-app')}: it does not exist.`
        })

        expect(compared.isError).toBe(false)
        expect(resultStructuredContent(compared)).toMatchObject({
          issues: [{ component: 'Button', ruleId: 'new-variant', severity: 'info' }],
          project: { components: 1, excludedFiles: [], root, truncated: false },
          valid: true
        })
        expect(resultText(compared)).toContain(`Compared with 1 component used in ${root}.`)

        expect(resultStructuredContent(alone)).not.toHaveProperty('project')
        expect(resultStructuredContent(alone)).toMatchObject({ issues: [] })

        expect(unreadable.isError).toBe(true)
        expect(resultText(unreadable)).toContain('leave it out to validate the snippet alone')
      },
      { project: { cwd: root } }
    )
  })
})
