import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { APIRoute, GetStaticPaths } from 'astro'

// The shared DotImage and DotWave examples reference these local, licensed fixtures.
const files = ['lake-dusk.webp', 'coast-morning.webp', 'chime.mp3']
export const getStaticPaths: GetStaticPaths = () => files.map(file => ({ params: { file } }))
export const GET: APIRoute = async ({ params }) => {
  const file = params.file
  if (!file || !files.includes(file)) return new Response(null, { status: 404 })
  const asset = resolve('../docs/public/demo-media', file)
  const bytes = await readFile(asset)
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': file.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp' }
  })
}
