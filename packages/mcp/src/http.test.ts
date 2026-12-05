import { request } from 'node:http'

import { Client, type ReconnectionScheduler, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { describe, expect, test as it, vi } from 'vitest'

import { lumenSetupTargets } from './data.js'
import { startLumenMcpHttp } from './index.js'

/** The sorted tool names and the instructions a client sees at this URL. */
const connectTo = async (url: URL) => {
  const client = new Client({ name: 'lumen-http-scope-test', version: '1.0.0' })

  try {
    await client.connect(new StreamableHTTPClientTransport(url))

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

describe('Lumen MCP Streamable HTTP transport', () => {
  it('returns 405 with Allow: POST for non-POST MCP requests', async () => {
    const running = await startLumenMcpHttp({ port: 0 })

    try {
      for (const method of ['GET', 'DELETE'] as const) {
        const response = await fetch(running.url, { method })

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
    } finally {
      await running.close()
    }
  })

  it('keeps the existing protocol handshake for connected clients', async () => {
    const running = await startLumenMcpHttp({ port: 0 })

    try {
      const response = await fetch(running.url, {
        body: JSON.stringify({
          id: 1,
          jsonrpc: '2.0',
          method: 'initialize',
          params: {
            capabilities: {},
            clientInfo: { name: 'lumen-legacy-http-test', version: '1.0.0' },
            protocolVersion: '2025-11-25'
          }
        }),
        headers: {
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json'
        },
        method: 'POST'
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('mcp-session-id')).toBeNull()
      const body: unknown = await response.json()

      expect(body).toMatchObject({
        id: 1,
        jsonrpc: '2.0',
        result: { protocolVersion: '2025-11-25' }
      })
    } finally {
      await running.close()
    }
  })

  it('rejects untrusted hosts on the loopback listener', async () => {
    const running = await startLumenMcpHttp({ port: 0 })

    try {
      const status = await new Promise<number | undefined>((resolve, reject) => {
        const outgoing = request(
          running.url,
          {
            headers: { host: 'untrusted.example' },
            method: 'POST'
          },
          response => {
            response.resume()
            response.on('end', () => {
              resolve(response.statusCode)
            })
          }
        )

        outgoing.on('error', reject)
        outgoing.end()
      })

      expect(status).toBe(403)
    } finally {
      await running.close()
    }
  })

  it('serves MCP tools and a health endpoint on loopback', async () => {
    const running = await startLumenMcpHttp({ port: 0 })
    const client = new Client({ name: 'lumen-http-test', version: '1.0.0' })
    const reconnectionScheduler = vi.fn<ReconnectionScheduler>(() => () => undefined)
    const transport = new StreamableHTTPClientTransport(running.url, { reconnectionScheduler })

    try {
      await client.connect(transport)

      const [tools, health, readiness] = await Promise.all([
        client.listTools(),
        fetch(new URL('/health', running.url)),
        fetch(new URL('/ready', running.url))
      ])

      expect(reconnectionScheduler).not.toHaveBeenCalled()
      expect(tools.tools.map(tool => tool.name)).toContain('lumen_diagnose')
      expect(await health.json()).toEqual({ status: 'ok' })
      const readinessText = await readiness.text()

      expect(readinessText).toMatch(/"catalogHash":"[a-f0-9]{64}"/u)
      expect(readinessText).toMatch(/"serverVersion":"[^"]+"/u)
      expect(readinessText).toContain('"status":"ready"')
    } finally {
      await client.close()
      await running.close()
    }
  })

  it('serves the OpenAI verification challenge with hardened response headers', async () => {
    const running = await startLumenMcpHttp({
      openAiChallenge: 'verification-token',
      port: 0
    })

    try {
      const response = await fetch(new URL('/.well-known/openai-apps-challenge', running.url))

      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(response.headers.get('referrer-policy')).toBe('no-referrer')
      expect(response.headers.get('x-content-type-options')).toBe('nosniff')
      expect(await response.text()).toBe('verification-token')
    } finally {
      await running.close()
    }
  })

  it('rate limits repeated MCP requests with a safe response', async () => {
    const running = await startLumenMcpHttp({
      port: 0,
      rateLimit: { maxRequests: 1, windowMs: 60_000 }
    })

    try {
      const first = await fetch(running.url, { method: 'POST' })
      const second = await fetch(running.url, { method: 'POST' })

      expect(first.status).not.toBe(429)
      expect(second.status).toBe(429)
      expect(second.headers.get('retry-after')).toBe('60')
      expect(await second.json()).toEqual({ error: 'Too many MCP requests. Try again later.' })
    } finally {
      await running.close()
    }
  })

  it('rejects unsafe OpenAI challenge tokens', async () => {
    await expect(
      startLumenMcpHttp({
        openAiChallenge: 'unsafe\ntoken',
        port: 0
      })
    ).rejects.toThrow('openAiChallenge must be a non-empty single-line token.')
  })

  it('returns bounded JSON errors for malformed HTTP bodies', async () => {
    const errors: unknown[] = []
    const running = await startLumenMcpHttp({
      onError: error => errors.push(error),
      port: 0
    })

    try {
      const response = await fetch(running.url, {
        body: '{',
        headers: { 'content-type': 'application/json' },
        method: 'POST'
      })

      expect(response.status).toBe(400)
      expect(response.headers.get('content-type')).toMatch(/^application\/json/u)
      expect(response.headers.get('x-frame-options')).toBe('DENY')
      expect(await response.json()).toEqual({ error: 'Invalid Lumen MCP HTTP request.' })
      expect(errors).toHaveLength(1)
    } finally {
      await running.close()
    }
  })
})

describe('Lumen MCP Streamable HTTP tool scope', () => {
  it('scopes the tools with ?target= and keeps every tool without it', async () => {
    const running = await startLumenMcpHttp({ port: 0 })
    const at = (query: string) => new URL(query, running.url)

    try {
      const unscoped = await connectTo(running.url)
      const react = await connectTo(at('?target=react'))
      const mixed = await connectTo(at('?target=react,swiftui'))
      const all = await connectTo(at('?target=all'))

      expect(unscoped.names).toContain('lumen_get_meta')
      expect(unscoped.names).toContain('lumen_get_native_component')
      expect(all.names).toEqual(unscoped.names)
      expect(all.instructions).not.toContain('scoped to')

      expect(react.names).toContain('lumen_get_components')
      expect(react.names).toContain('lumen_get_migration')
      expect(react.names).not.toContain('lumen_get_meta')
      expect(react.names).not.toContain('lumen_get_native_component')
      expect(react.names.length).toBeLessThan(unscoped.names.length)
      expect(react.instructions).toContain('This server is scoped to react (set by ?target= in the server URL)')

      expect(mixed.names).toContain('lumen_get_components')
      expect(mixed.names).toContain('lumen_get_native_component')

      // The HTTP server never reads its own filesystem, so the local project tools stay off.
      for (const scoped of [unscoped, react, mixed]) {
        expect(scoped.names).not.toContain('lumen_get_project')
        expect(scoped.validateArguments).toEqual(['code', 'framework'])
      }
    } finally {
      await running.close()
    }
  })

  it('rejects an unknown target with a 400 and leaves health and readiness alone', async () => {
    const running = await startLumenMcpHttp({ port: 0 })

    try {
      const rejected = await fetch(new URL('?target=preact', running.url), {
        body: JSON.stringify({ id: 1, jsonrpc: '2.0', method: 'tools/list' }),
        headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json' },
        method: 'POST'
      })

      expect(rejected.status).toBe(400)
      expect(rejected.headers.get('content-type')).toMatch(/^application\/json/u)
      expect(rejected.headers.get('x-frame-options')).toBe('DENY')
      expect(await rejected.json()).toEqual({
        error: `Unknown Lumen MCP target "preact". Use all or one of: ${lumenSetupTargets.join(', ')}.`,
        validTargets: ['all', ...lumenSetupTargets]
      })

      const [health, readiness] = await Promise.all([
        fetch(new URL('/health?target=preact', running.url)),
        fetch(new URL('/ready?target=preact', running.url))
      ])

      expect(await health.json()).toEqual({ status: 'ok' })
      expect(await readiness.text()).toContain('"status":"ready"')
    } finally {
      await running.close()
    }
  })

  it('rate limits scoped requests per client, whatever the target', async () => {
    const running = await startLumenMcpHttp({
      port: 0,
      rateLimit: { maxRequests: 1, windowMs: 60_000 }
    })

    try {
      const first = await fetch(new URL('?target=react', running.url), { method: 'POST' })
      const second = await fetch(new URL('?target=swiftui', running.url), { method: 'POST' })

      expect(first.status).not.toBe(429)
      expect(second.status).toBe(429)
    } finally {
      await running.close()
    }
  })
})
