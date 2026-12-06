import { describe, expect, test as it } from 'vitest'

import { lumenSetupTargets } from '../../../../packages/mcp/src/data'

import {
  createCursorInstallLink,
  cursorInstallLinks,
  hostedEndpoint,
  hostedScopedEndpoint,
  hostedTargets,
  mcpClients,
  packageName,
  serverName
} from './mcp-guides'

const jsonClients = mcpClients.filter(client => client.language === 'json')

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const readServer = (code: string, rootKey: string) => {
  const parsed: unknown = JSON.parse(code)

  if (!isRecord(parsed)) throw new Error('Expected a JSON object')

  const servers = parsed[rootKey]

  if (!isRecord(servers)) throw new Error(`Expected ${rootKey} to be an object`)

  return servers[serverName]
}

const rootKeyFor = (id: string) => (id === 'zed' ? 'context_servers' : 'mcpServers')

describe('MCP client configurations', () => {
  it('keeps client ids unique and documents every client', () => {
    expect(new Set(mcpClients.map(client => client.id)).size).toBe(mcpClients.length)

    for (const client of mcpClients) {
      expect(client.location.length).toBeGreaterThan(0)
      expect(client.docsUrl.startsWith('https://')).toBe(true)
    }
  })

  it.each(jsonClients.map(client => [client.id, client] as const))(
    'starts the published package from the %s local configuration',
    (_id, client) => {
      expect(readServer(client.local, rootKeyFor(client.id))).toMatchObject({
        command: 'npx',
        args: ['-y', packageName]
      })
    }
  )

  const hostedExpectations: Record<string, Record<string, unknown>> = {
    cline: { type: 'streamableHttp', url: hostedScopedEndpoint },
    cursor: { url: hostedScopedEndpoint },
    devin: { url: hostedScopedEndpoint, transport: 'http' },
    gemini: { httpUrl: hostedScopedEndpoint },
    vscode: { type: 'http', url: hostedScopedEndpoint },
    zed: { url: hostedScopedEndpoint }
  }

  const hostedJsonClients = jsonClients.flatMap(({ id, hosted }) => (hosted === null ? [] : [[id, hosted] as const]))

  it('covers every hosted JSON configuration with an expectation', () => {
    expect(hostedJsonClients.map(([id]) => id).sort()).toEqual(Object.keys(hostedExpectations).sort())
  })

  it('scopes the hosted examples with a target the server accepts', () => {
    expect(hostedScopedEndpoint).toBe(`${hostedEndpoint}?target=react`)
    expect(hostedTargets).toEqual(lumenSetupTargets)
  })

  it.each(hostedJsonClients)('points the %s hosted configuration at the public endpoint', (id, hosted) => {
    expect(readServer(hosted, rootKeyFor(id))).toMatchObject(hostedExpectations[id] ?? {})
  })

  it('uses the published connector instead of a hosted file for Claude Desktop', () => {
    expect(mcpClients.find(client => client.id === 'claude')?.hosted).toBeNull()
  })

  it('renders TOML and YAML configurations with the shared server definition', () => {
    const codex = mcpClients.find(client => client.id === 'codex')
    const continueClient = mcpClients.find(client => client.id === 'continue')

    expect(codex?.local).toContain(`[mcp_servers.${serverName}]`)
    expect(codex?.local).toContain(`args = ["-y", "${packageName}"]`)
    expect(codex?.hosted).toContain(`url = "${hostedScopedEndpoint}"`)
    expect(continueClient?.local).toContain(`  - name: ${serverName}\n    type: stdio`)
    expect(continueClient?.hosted).toContain(`type: streamable-http\n    url: ${hostedScopedEndpoint}`)
  })
})

describe('Cursor install links', () => {
  it('encodes the server object without the name wrapper', () => {
    const link = new URL(cursorInstallLinks.local)
    const config = link.searchParams.get('config') ?? ''

    expect(`${link.protocol}//${link.host}${link.pathname}`).toBe('cursor://anysphere.cursor-deeplink/mcp/install')
    expect(link.searchParams.get('name')).toBe(serverName)
    expect(JSON.parse(atob(config))).toEqual({ command: 'npx', args: ['-y', packageName] })
  })

  it('round-trips base64 characters that need URL encoding', () => {
    const link = new URL(createCursorInstallLink({ url: `${hostedEndpoint}?q=>>>` }))

    expect(JSON.parse(atob(link.searchParams.get('config') ?? ''))).toEqual({ url: `${hostedEndpoint}?q=>>>` })
    expect(JSON.parse(atob(new URL(cursorInstallLinks.hosted).searchParams.get('config') ?? ''))).toEqual({
      url: hostedEndpoint
    })
  })
})
