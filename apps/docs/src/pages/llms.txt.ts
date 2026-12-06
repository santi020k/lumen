import type { APIRoute } from 'astro'

// The repository's llms.txt is the one source; the MCP snapshot bundles the same file as its agent rules.
import llmsText from '../../../../llms.txt?raw'

export const GET: APIRoute = () =>
  new Response(llmsText, {
    headers: {
      'Cache-Control': 'public, max-age=3600',
      'Content-Type': 'text/plain; charset=utf-8'
    }
  })
