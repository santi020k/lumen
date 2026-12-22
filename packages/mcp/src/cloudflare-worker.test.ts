import {
  Client,
  InMemoryTransport,
  type ReconnectionScheduler,
  StreamableHTTPClientTransport
} from '@modelcontextprotocol/client'
import { describe, expect, test as it, vi } from 'vitest'

import worker from './cloudflare-worker.js'
import { lumenSetupTargets } from './data.js'
import { parseScopeTargets } from './scope.js'
import { createLumenServer } from './server.js'
import { getMeta } from './tools.js'

const nativeTools = ['lumen_get_native_component', 'lumen_list_native_components']
const catalogTools = ['lumen_diagnose', 'lumen_diff_catalog', 'lumen_get_catalog_manifest', 'lumen_get_meta']

/** The tool names and instructions a client sees when it connects to the worker at this URL. */
const connectToWorker = async (url: string) => {
  const limit = vi.fn().mockResolvedValue({ success: true })
  const environment = { LUMEN_MCP_RATE_LIMITER: { limit } }
  const client = new Client({ name: 'lumen-worker-scope-test', version: '1.0.0' })
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    fetch: (input, init) => worker.fetch(new Request(input, init), environment)
  })

  try {
    await client.connect(transport)

    const { tools } = await client.listTools()

    return {
      instructions: client.getInstructions() ?? '',
      names: tools.map(tool => tool.name).sort(),
      validateArguments: Object.keys(tools.find(tool => tool.name === 'lumen_validate')?.inputSchema.properties ?? {})
    }
  } finally {
    await client.close()
  }
}

/**
 * The tool names a server for `--target <targets>` registers without a local project, for parity
 * checks. The stdio bin adds lumen_get_project on top; hosted servers never do.
 */
const stdioToolNames = async (targets: string) => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'lumen-worker-parity-test', version: '1.0.0' })
  const server = createLumenServer({ scope: parseScopeTargets(targets) })

  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

  try {
    return (await client.listTools()).tools.map(tool => tool.name).sort()
  } finally {
    await client.close()

    if (server.isConnected()) await server.close()
  }
}

describe('Cloudflare Worker MCP transport', () => {
  it('returns 405 with Allow: POST for non-POST MCP requests and connects without SSE reconnects', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true })
    const environment = { LUMEN_MCP_RATE_LIMITER: { limit } }

    for (const method of ['GET', 'DELETE'] as const) {
      const response = await worker.fetch(
        new Request('https://lumen.example/mcp', {
          headers: { 'cf-connecting-ip': '192.0.2.1' },
          method
        }),
        environment
      )

      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('POST')
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(response.headers.get('referrer-policy')).toBe('no-referrer')
      expect(response.headers.get('x-content-type-options')).toBe('nosniff')
      expect(response.headers.get('x-frame-options')).toBe('DENY')
      await expect(response.json()).resolves.toEqual({
        error: { code: -32000, message: 'Method not allowed.' },
        id: null,
        jsonrpc: '2.0'
      })
    }

    const client = new Client({ name: 'lumen-worker-sdk-test', version: '1.0.0' })
    const reconnectionScheduler = vi.fn<ReconnectionScheduler>(() => () => undefined)
    const transport = new StreamableHTTPClientTransport(new URL('https://lumen.example/mcp'), {
      fetch: (url, init) => worker.fetch(new Request(url, init), environment),
      reconnectionScheduler
    })

    try {
      await client.connect(transport)
      const tools = await client.listTools()

      expect(reconnectionScheduler).not.toHaveBeenCalled()
      expect(tools.tools.map(tool => tool.name)).toContain('lumen_get_meta')
    } finally {
      await client.close()
    }
  })

  it('keeps the existing stateless protocol handshake and tool responses', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true })
    const environment = { LUMEN_MCP_RATE_LIMITER: { limit } }
    const headers = {
      accept: 'application/json, text/event-stream',
      'cf-connecting-ip': '192.0.2.1',
      'content-type': 'application/json',
      'mcp-protocol-version': '2025-11-25'
    }
    const initialize = await worker.fetch(
      new Request('https://lumen.example/mcp', {
        body: JSON.stringify({
          id: 1,
          jsonrpc: '2.0',
          method: 'initialize',
          params: {
            capabilities: {},
            clientInfo: { name: 'lumen-worker-test', version: '1.0.0' },
            protocolVersion: '2025-11-25'
          }
        }),
        headers,
        method: 'POST'
      }),
      environment
    )

    expect(initialize.status).toBe(200)
    expect(initialize.headers.get('mcp-session-id')).toBeNull()
    expect(initialize.headers.get('cache-control')).toBe('no-store')
    const initializationBody: unknown = await initialize.json()

    expect(initializationBody).toMatchObject({
      id: 1,
      jsonrpc: '2.0',
      result: {
        capabilities: { resources: {}, tools: {} },
        protocolVersion: '2025-11-25',
        serverInfo: { name: '@santi020k/lumen-mcp' }
      }
    })

    const response = await worker.fetch(
      new Request('https://lumen.example/mcp?structured=1', {
        body: JSON.stringify({
          id: 2,
          jsonrpc: '2.0',
          method: 'tools/call',
          params: { arguments: {}, name: 'lumen_get_meta' }
        }),
        headers,
        method: 'POST'
      }),
      environment
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    expect(response.headers.get('x-frame-options')).toBe('DENY')
    const responseBody: unknown = await response.json()

    expect(responseBody).toMatchObject({
      id: 2,
      jsonrpc: '2.0',
      result: {
        content: [expect.objectContaining({ type: 'text' })],
        isError: false,
        structuredContent: getMeta().data
      }
    })
    expect(limit).toHaveBeenCalledTimes(2)
  })
})

describe('Cloudflare Worker rate limiting', () => {
  it('reports catalog readiness without consuming rate-limit capacity', async () => {
    const limit = vi.fn()
    const response = await worker.fetch(new Request('https://lumen.example/ready'), {
      LUMEN_MCP_RATE_LIMITER: { limit }
    })

    expect(response.status).toBe(200)
    const responseText = await response.text()

    expect(responseText).toMatch(/"catalogHash":"[a-f0-9]{64}"/u)
    expect(responseText).toMatch(/"serverVersion":"[^"]+"/u)
    expect(responseText).toContain('"status":"ready"')
    expect(limit).not.toHaveBeenCalled()
  })

  it('scopes rate-limit keys to the connecting client', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false })
    const environment = { LUMEN_MCP_RATE_LIMITER: { limit } }

    const firstResponse = await worker.fetch(
      new Request('https://lumen.example/mcp', {
        headers: { 'cf-connecting-ip': '192.0.2.1' }
      }),
      environment
    )
    const secondResponse = await worker.fetch(
      new Request('https://lumen.example/mcp', {
        headers: { 'cf-connecting-ip': '192.0.2.2' }
      }),
      environment
    )

    expect(firstResponse.status).toBe(429)
    expect(secondResponse.status).toBe(429)
    expect(limit).toHaveBeenNthCalledWith(1, { key: 'public-mcp:192.0.2.1' })
    expect(limit).toHaveBeenNthCalledWith(2, { key: 'public-mcp:192.0.2.2' })
  })

  it('uses a stable fallback when the client header is unavailable', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false })

    await worker.fetch(new Request('https://lumen.example/mcp'), {
      LUMEN_MCP_RATE_LIMITER: { limit }
    })

    expect(limit).toHaveBeenCalledWith({ key: 'public-mcp:unknown' })
  })

  it('fails closed when the rate limiter is missing or unavailable', async () => {
    const missing = await worker.fetch(new Request('https://lumen.example/mcp'), {
      LUMEN_MCP_RATE_LIMITER: undefined
    })
    const unavailable = await worker.fetch(new Request('https://lumen.example/mcp'), {
      LUMEN_MCP_RATE_LIMITER: {
        limit: vi.fn().mockRejectedValue(new Error('binding unavailable'))
      }
    })

    expect(missing.status).toBe(503)
    expect(unavailable.status).toBe(503)
    await expect(missing.json()).resolves.toEqual({
      error: 'Lumen MCP rate limiting is unavailable.'
    })
    await expect(unavailable.json()).resolves.toEqual({
      error: 'Lumen MCP rate limiting is unavailable.'
    })
  })
})

describe('Cloudflare Worker tool scope', () => {
  it('registers only the tools a React project uses for ?target=react', async () => {
    const { instructions, names } = await connectToWorker('https://lumen.example/mcp?target=react')

    expect(names).toEqual(await stdioToolNames('react'))
    expect(names).toContain('lumen_get_components')
    expect(names).toContain('lumen_validate')
    // The hosted server can't read the project's Lumen version, so migration guidance stays.
    expect(names).toContain('lumen_get_migration')

    for (const name of [...nativeTools, ...catalogTools]) expect(names).not.toContain(name)

    expect(instructions).toContain('This server is scoped to react (set by ?target= in the server URL)')
    expect(instructions).toContain('Remove ?target= from the server URL for every tool.')
  })

  it('combines comma-separated and repeated targets', async () => {
    const commaSeparated = await connectToWorker('https://lumen.example/mcp?target=React,%20swiftui')
    const repeated = await connectToWorker('https://lumen.example/mcp?target=react&target=swiftui')

    expect(commaSeparated.names).toEqual(await stdioToolNames('react,swiftui'))
    expect(repeated.names).toEqual(commaSeparated.names)
    expect(commaSeparated.names).toContain('lumen_get_components')
    expect(commaSeparated.names).toContain('lumen_get_native_component')
    expect(commaSeparated.instructions).toContain('This server is scoped to react, swiftui')
  })

  it('keeps every tool for target=all, an empty target, or no target', async () => {
    const unscoped = await connectToWorker('https://lumen.example/mcp')

    expect(unscoped.names).toEqual(await stdioToolNames('all'))

    for (const name of [...nativeTools, ...catalogTools, 'lumen_get_components']) {
      expect(unscoped.names).toContain(name)
    }

    expect(unscoped.instructions).not.toContain('scoped to')

    for (const url of ['https://lumen.example/mcp?target=all', 'https://lumen.example/mcp?target=']) {
      const { instructions, names } = await connectToWorker(url)

      expect(names).toEqual(unscoped.names)
      expect(instructions).not.toContain('scoped to')
    }
  })

  it('never registers the local project tools, which would read the Worker filesystem', async () => {
    for (const url of ['https://lumen.example/mcp', 'https://lumen.example/mcp?target=react']) {
      const { names, validateArguments } = await connectToWorker(url)

      expect(names).not.toContain('lumen_get_project')
      expect(validateArguments).toEqual(['code', 'framework'])
    }
  })

  it('rejects an unknown target with a 400 that names the valid targets', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true })
    const response = await worker.fetch(
      new Request('https://lumen.example/mcp?target=react,preact', {
        body: JSON.stringify({ id: 1, jsonrpc: '2.0', method: 'tools/list' }),
        headers: { 'cf-connecting-ip': '192.0.2.1', 'content-type': 'application/json' },
        method: 'POST'
      }),
      { LUMEN_MCP_RATE_LIMITER: { limit } }
    )

    expect(response.status).toBe(400)
    expect(response.headers.get('content-type')).toBe('application/json')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    await expect(response.json()).resolves.toEqual({
      error: `Unknown Lumen MCP target "preact". Use all or one of: ${lumenSetupTargets.join(', ')}.`,
      validTargets: ['all', ...lumenSetupTargets]
    })
    // A rejected target still spends rate-limit capacity, keyed by client only.
    expect(limit).toHaveBeenCalledWith({ key: 'public-mcp:192.0.2.1' })
  })

  it('keeps the method check first and the rate-limit key independent of the target', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true })
    const environment = { LUMEN_MCP_RATE_LIMITER: { limit } }
    const get = await worker.fetch(
      new Request('https://lumen.example/mcp?target=preact', { headers: { 'cf-connecting-ip': '192.0.2.1' } }),
      environment
    )

    expect(get.status).toBe(405)

    await worker.fetch(
      new Request('https://lumen.example/mcp?target=swiftui', {
        headers: { 'cf-connecting-ip': '192.0.2.1' },
        method: 'DELETE'
      }),
      environment
    )

    expect(limit).toHaveBeenNthCalledWith(1, { key: 'public-mcp:192.0.2.1' })
    expect(limit).toHaveBeenNthCalledWith(2, { key: 'public-mcp:192.0.2.1' })
  })

  it('serves health and readiness whatever the target parameter says', async () => {
    const limit = vi.fn()
    const environment = { LUMEN_MCP_RATE_LIMITER: { limit } }
    const health = await worker.fetch(new Request('https://lumen.example/health?target=preact'), environment)
    const ready = await worker.fetch(new Request('https://lumen.example/ready?target=react'), environment)

    expect(health.status).toBe(200)
    await expect(health.json()).resolves.toEqual({ status: 'ok' })
    expect(ready.status).toBe(200)
    expect(await ready.text()).toContain('"status":"ready"')
    expect(limit).not.toHaveBeenCalled()
  })
})
