export const mcpGuideTopics = [
  {
    href: '/docs/mcp',
    label: 'Overview',
    description: 'How the Lumen catalog helps agents discover and use the right components.'
  },
  {
    href: '/docs/mcp/clients',
    label: 'Connect a client',
    description: 'Install a plugin or copy the configuration for your MCP client.'
  },
  {
    href: '/docs/mcp/reference',
    label: 'Tools and resources',
    description: 'Explore every tool, browsable resource, and the recommended agent workflow.'
  }
] as const

export const packageName = '@santi020k/lumen-mcp'
export const npmUrl = 'https://www.npmjs.com/package/@santi020k/lumen-mcp'
export const readmeUrl = 'https://github.com/santi020k/lumen/blob/main/packages/mcp/README.md'
export const pluginUrl = 'https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b'
export const claudePluginGuideUrl = 'https://github.com/santi020k/lumen/blob/main/docs/claude-code-plugin.md'

export const claudePluginInstall = `/plugin marketplace add santi020k/lumen
/plugin install lumen-ui@lumen`

export const tools = [
  [
    'lumen_check_compatibility',
    'Compare resolved installed versions before applying catalog contracts.',
    'git-compare-arrows'
  ],
  [
    'lumen_get_migration',
    'Read the latest migration contract by default (v7 in this catalog), or select targetVersion: "6.0.0" or "7.0.0" explicitly, without changing files.',
    'scroll-text'
  ],
  [
    'lumen_list_components',
    'List component names and one-line descriptions by category. Filter by framework, recipe, or a natural-language query.',
    'list'
  ],
  [
    'lumen_get_component',
    'Return Astro, React, Elements, or Dioxus imports, styles, props or attributes, compound parts, examples, accessibility behavior, events, and optional source.',
    'component'
  ],
  [
    'lumen_get_components',
    'Return up to 30 component contracts in one call, scoped to the framework, with one merged import block, stylesheets in load order, shared hooks once, and recipes that already compose the set.',
    'component'
  ],
  [
    'lumen_list_native_components',
    'List React Native, SwiftUI, Compose, and ArkUI pilot components with adapter and operating-system availability, accessibility, category, and contract tier.',
    'list'
  ],
  [
    'lumen_get_native_component',
    'Return native install and setup steps, imports, API rows, examples, supported operating systems, accessibility guidance, and optional adapter source.',
    'component'
  ],
  [
    'lumen_get_native_components',
    'Return up to 30 native contracts for one platform in one call, with the package, imports, and setup once and the rest of a large set deferred.',
    'component'
  ],
  [
    'lumen_get_setup',
    'Return installation, runtime, theme, and verification steps for web, Dioxus, React Native, SwiftUI, Compose, WidgetKit, Wear OS, or the ArkUI pilot.',
    'package-plus'
  ],
  [
    'lumen_get_recipe',
    'Return a recipe’s purpose, categories, components, files, and framework-specific install command.',
    'blocks'
  ],
  [
    'lumen_search',
    'Rank natural-language matches across web or native platform contracts, recipes, tokens, and rules.',
    'search'
  ],
  [
    'lumen_get_meta',
    'Return the schema version, package versions, component count, and deterministic catalog hash.',
    'fingerprint-pattern'
  ],
  [
    'lumen_get_catalog_manifest',
    'Return stable fingerprints for every web component, native component, and recipe.',
    'notebook-tabs'
  ],
  [
    'lumen_diff_catalog',
    'Compare a retained manifest with the current catalog and identify exactly which entries changed.',
    'git-compare-arrows'
  ],
  [
    'lumen_diagnose',
    'Verify snapshot integrity and report web framework plus native platform coverage.',
    'stethoscope'
  ],
  [
    'lumen_get_tokens',
    'Return semantic token names, base color values, glass tokens, and compact theme summaries. Pass a theme to get it in full.',
    'swatch-book'
  ],
  [
    'lumen_search_icons',
    'Find canonical Lucide and brand icon names, with usage for one framework or every target and the replacement for names Lumen 6 removed.',
    'shapes'
  ],
  [
    'lumen_validate',
    'Check generated Astro, React, or Elements code against component contracts, tokens, accessibility rules, icon names, and Lumen 6 removals. Locally, projectPath also reports variant values the project never uses.',
    'shield-check'
  ],
  [
    'lumen_get_project',
    'Local server only: summarize an existing app’s Lumen packages, root appearance, stylesheets, and the components and variant values it uses, so a new page or sibling app matches it.',
    'folder-code'
  ],
  [
    'lumen_get_rules',
    'Return the Lumen agent rules (llms.txt) and docs index. A loaded Lumen skill already carries the rules.',
    'scroll-text'
  ]
] as const

export const workflow = [
  [
    '01',
    'Verify the snapshot',
    'lumen_get_meta identifies the snapshot and lumen_diagnose verifies web and native coverage.'
  ],
  [
    '02',
    'Check installed versions',
    'lumen_check_compatibility compares resolved versions; use installed types when the catalog differs.'
  ],
  ['03', 'Discover', 'The agent lists web or native components, or searches with a target framework or platform.'],
  [
    '04',
    'Read target usage',
    'The matching get tool returns installation, setup, imports, API, examples, accessibility, and runtime guidance.'
  ],
  [
    '05',
    'Compose a recipe',
    'lumen_get_recipe explains multi-component patterns and gives the correct framework install command.'
  ],
  [
    '06',
    'Track changes',
    'Retain lumen://catalog-manifest and compare it after upgrades to refresh only contracts that changed.'
  ]
] as const

export const prompts = [
  [
    'lumen-build',
    'Build or restyle an interface from Lumen contracts, with setup, search, tokens, icons, and validation steps.'
  ],
  [
    'lumen-review',
    'Review a Lumen interface for contracts, setup, tokens, accessibility, and Lumen 6 removals without editing files.'
  ],
  [
    'lumen-migrate',
    'Plan and verify an explicitly requested upgrade using the migration contract for the requested major, including Lumen 7.'
  ]
] as const

export const resources = [
  ['lumen://meta', 'Snapshot provenance, package versions, and deterministic catalog hash.'],
  ['lumen://catalog-manifest', 'Stable web, native, and recipe fingerprints for change detection.'],
  ['lumen://diagnostics', 'Snapshot integrity checks and web plus native coverage.'],
  ['lumen://rules', 'Agent generation rules as Markdown.'],
  ['lumen://tokens', 'Structured semantic, color, and glass tokens with compact theme summaries.'],
  ['lumen://components', 'Compact structured component catalog.'],
  ['lumen://components/{name}', 'One component’s metadata and default Astro usage.'],
  ['lumen://native-components', 'Native component catalog with platform availability.'],
  ['lumen://native-components/{name}', 'One native component’s metadata and platform usage.'],
  ['lumen://recipes/{name}', 'Recipe metadata and framework install commands.']
] as const

export const serverName = 'lumen'
export const hostedEndpoint = 'https://mcp.lumen.santi020k.com/mcp'
/** The values `?target=` accepts on the hosted endpoint: the `lumen_get_setup` and `--target` names. */
export const hostedTargets = [
  'astro',
  'react',
  'elements',
  'dioxus',
  'gpui',
  'react-native',
  'swiftui',
  'compose',
  'harmonyos',
  'widgetkit',
  'wearos'
] as const
/** The target the hosted examples use; readers replace it with their own. */
export const hostedExampleTarget = 'react'
/** The hosted endpoint scoped to the tools one kind of project uses. */
export const hostedScopedEndpoint = `${hostedEndpoint}?target=${hostedExampleTarget}`
export const skillInstallUrl = '/docs/ai-skill#install'

const stdioServer = { command: 'npx', args: ['-y', packageName] }
const json = (value: unknown) => JSON.stringify(value, null, 2)
const withServer = <Server>(server: Server) => ({ [serverName]: server })

type McpClientLanguage = 'json' | 'toml' | 'yaml'

export interface McpClientSetup {
  /** Stable tab value. */
  readonly id: string
  readonly label: string
  /** Where the configuration is saved. */
  readonly location: string
  readonly language: McpClientLanguage
  /** Starts the published package locally over stdio. Requires Node.js. */
  readonly local: string
  /**
   * Connects to the hosted read-only catalog without a local runtime, scoped with `?target=`; null
   * when the client uses a connector UI instead.
   */
  readonly hosted: string | null
  readonly docsUrl: string
}

const toToml = (server: { command: string; args: readonly string[] } | { url: string }) =>
  [
    `[mcp_servers.${serverName}]`,
    'enabled = true',
    ...('url' in server
      ? [`url = ${JSON.stringify(server.url)}`]
      : [
          `command = ${JSON.stringify(server.command)}`,
          `args = [${server.args.map(argument => JSON.stringify(argument)).join(', ')}]`
        ]),
    'startup_timeout_sec = 10.0',
    'tool_timeout_sec = 30.0'
  ].join('\n')

const toContinueYaml = (server: string[]) =>
  [
    'name: Lumen UI',
    'version: 0.0.1',
    'schema: v1',
    'mcpServers:',
    `  - name: ${serverName}`,
    ...server.map(line => `    ${line}`)
  ].join('\n')

/**
 * Client configurations, all derived from one server definition so the package name, server name,
 * and hosted endpoint cannot drift between tabs. Formats follow each client's documentation as of
 * December 2026; keep `docsUrl` current when a client changes its configuration contract.
 */
export const mcpClients: readonly McpClientSetup[] = [
  {
    id: 'codex',
    label: 'Codex',
    location: '~/.codex/config.toml or a trusted project .codex/config.toml',
    language: 'toml',
    local: toToml(stdioServer),
    hosted: toToml({ url: hostedScopedEndpoint }),
    docsUrl: 'https://developers.openai.com/codex/mcp'
  },
  {
    id: 'claude',
    label: 'Claude Desktop',
    location: 'claude_desktop_config.json',
    language: 'json',
    local: json({ mcpServers: withServer(stdioServer) }),
    hosted: null,
    docsUrl: 'https://modelcontextprotocol.io/docs/develop/connect-local-servers'
  },
  {
    id: 'cursor',
    label: 'Cursor',
    location: '.cursor/mcp.json',
    language: 'json',
    local: json({ mcpServers: withServer(stdioServer) }),
    hosted: json({ mcpServers: withServer({ url: hostedScopedEndpoint }) }),
    docsUrl: 'https://docs.grok.com/build/agents-window/mcp'
  },
  {
    id: 'vscode',
    label: 'VS Code (Copilot)',
    location: '~/.copilot/mcp-config.json or a workspace .mcp.json',
    language: 'json',
    local: json({ mcpServers: withServer({ type: 'stdio', ...stdioServer, tools: ['*'] }) }),
    hosted: json({ mcpServers: withServer({ type: 'http', url: hostedScopedEndpoint, tools: ['*'] }) }),
    docsUrl: 'https://code.visualstudio.com/docs/agents/reference/mcp-configuration'
  },
  {
    id: 'devin',
    label: 'Devin Desktop (Windsurf)',
    location: '.devin/mcp_config.json',
    language: 'json',
    local: json({ mcpServers: withServer(stdioServer) }),
    hosted: json({ mcpServers: withServer({ url: hostedScopedEndpoint, transport: 'http' }) }),
    docsUrl: 'https://docs.devin.ai/desktop/cascade/mcp'
  },
  {
    id: 'zed',
    label: 'Zed',
    location: 'Zed settings.json',
    language: 'json',
    local: json({ context_servers: withServer(stdioServer) }),
    hosted: json({ context_servers: withServer({ url: hostedScopedEndpoint }) }),
    docsUrl: 'https://zed.dev/docs/ai/mcp'
  },
  {
    id: 'gemini',
    label: 'Gemini CLI',
    location: '.gemini/settings.json',
    language: 'json',
    local: json({ mcpServers: withServer(stdioServer) }),
    hosted: json({ mcpServers: withServer({ httpUrl: hostedScopedEndpoint }) }),
    docsUrl: 'https://geminicli.com/docs/tools/mcp-server/'
  },
  {
    id: 'cline',
    label: 'Cline',
    location: 'cline_mcp_settings.json (Configure MCP Servers)',
    language: 'json',
    local: json({ mcpServers: withServer(stdioServer) }),
    hosted: json({ mcpServers: withServer({ type: 'streamableHttp', url: hostedScopedEndpoint }) }),
    docsUrl: 'https://docs.cline.bot/mcp/configuring-mcp-servers'
  },
  {
    id: 'continue',
    label: 'Continue',
    location: '.continue/mcpServers/lumen.yaml',
    language: 'yaml',
    local: toContinueYaml(['type: stdio', 'command: npx', `args: ["-y", "${packageName}"]`]),
    hosted: toContinueYaml(['type: streamable-http', `url: ${hostedScopedEndpoint}`]),
    docsUrl: 'https://docs.continue.dev/customize/deep-dives/mcp'
  }
]

/**
 * Cursor one-click install link. Cursor expects base64 of the server object alone, without the
 * name wrapper, and the name as a separate query parameter.
 */
export const createCursorInstallLink = (server: Readonly<Record<string, unknown>>) => {
  const query = new URLSearchParams({ name: serverName, config: btoa(JSON.stringify(server)) })

  return `cursor://anysphere.cursor-deeplink/mcp/install?${query.toString()}`
}

export const cursorInstallLinks = {
  local: createCursorInstallLink(stdioServer),
  hosted: createCursorInstallLink({ url: hostedEndpoint })
} as const

export const genericConfig = json({ name: serverName, transport: 'stdio', ...stdioServer })

export const httpCommand = `npx -y --package ${packageName} lumen-mcp-http
# MCP endpoint: http://127.0.0.1:3000/mcp
# Health check: http://127.0.0.1:3000/health
# Default limit: 120 requests per minute`
