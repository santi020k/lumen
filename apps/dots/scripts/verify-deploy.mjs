// Checks that the public Dots site serves the build in `dist`. Read-only: it only sends GET requests.
// Usage: node apps/dots/scripts/verify-deploy.mjs [--origin https://dots.santi020k.com] [--dist apps/dots/dist]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const readArgument = (name, fallback) => {
  const index = process.argv.indexOf(name)

  if (index === -1) return fallback

  const value = process.argv[index + 1]

  assert.ok(value && !value.startsWith('--'), `${name} requires a value`)

  return value
}

const origin = new URL(readArgument('--origin', 'https://dots.santi020k.com')).origin
const dist = resolve(readArgument('--dist', resolve(import.meta.dirname, '../dist')))
const attempts = 10
const pages = ['/', '/studio', '/explore', '/docs', '/docs/components']

const localFile = path => join(dist, path === '/' ? 'index.html' : `${path.slice(1)}/index.html`)

// Hashed bundle names change with every source change, so matching them ties the live page to this build.
const assetReferences = html => {
  const references = new Set()
  let start = html.indexOf('/_astro/')

  while (start !== -1) {
    let end = start

    while (end < html.length && !'"\' )>'.includes(html[end])) end += 1
    references.add(html.slice(start, end))
    start = html.indexOf('/_astro/', end)
  }

  return [...references]
}

const get = async path => {
  const response = await fetch(new URL(path, origin), {
    headers: { 'cache-control': 'no-cache' },
    signal: AbortSignal.timeout(15_000)
  })

  assert.equal(response.status, 200, `${path} answered ${response.status}`)

  return Buffer.from(await response.arrayBuffer())
}

const verify = async () => {
  for (const path of pages) {
    const local = await readFile(localFile(path), 'utf8')
    const live = (await get(path)).toString('utf8')
    const references = assetReferences(local)

    for (const reference of references) {
      assert.ok(live.includes(reference), `${path} does not reference ${reference} from this build`)
    }

    if (path === '/') {
      assert.ok(references.length > 0, 'The built home page references no bundled assets')

      const asset = references[0]

      assert.ok((await get(asset)).equals(await readFile(join(dist, asset))), `${asset} differs from this build`)
    }
  }

  for (const file of [
    'release.json',
    'sitemap-index.xml',
    'robots.txt',
    'og/pages/home.webp',
    'og/pages/studio.webp'
  ]) {
    const expected = await readFile(join(dist, file))

    assert.ok((await get(`/${file}`)).equals(expected), `Live ${file} differs from this build`)
  }
}

for (let attempt = 1; ; attempt += 1) {
  try {
    await verify()
    process.stdout.write(`${origin} serves the build in ${dist}.\n`)
    break
  } catch (error) {
    if (attempt === attempts) throw error

    process.stdout.write(`Attempt ${attempt} of ${attempts}: ${error.message}. Retrying.\n`)
    await delay(6_000)
  }
}
