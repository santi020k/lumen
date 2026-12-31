import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { mapWithConcurrency, syncDirectory, syncRouteSocialImages } from './sync-og-images.mjs'

const withDirectory = async run => {
  const directory = await mkdtemp(path.join(tmpdir(), 'lumen-og-sync-'))

  try {
    await run(directory)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
}

const write = async (filePath, contents) => {
  await mkdir(path.dirname(filePath), { recursive: true })

  await writeFile(filePath, contents)
}

const listFiles = async directory =>
  (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => path.relative(directory, path.join(entry.parentPath ?? entry.path, entry.name)))
    .sort()

const past = new Date('2020-01-01T00:00:00Z')

test('limits concurrency and preserves result order', async () => {
  let active = 0
  let peak = 0

  const results = await mapWithConcurrency([5, 1, 4, 2, 3], 2, async value => {
    active += 1

    peak = Math.max(peak, active)

    await new Promise(resolve => setTimeout(resolve, value))

    active -= 1

    return value * 2
  })

  assert.deepEqual(results, [10, 2, 8, 4, 6])

  assert.equal(peak, 2)

  assert.deepEqual(await mapWithConcurrency([], 4, () => 1), [])
})

test('copies only changed files and removes stale entries', async () => {
  await withDirectory(async directory => {
    const source = path.join(directory, 'source')
    const destination = path.join(directory, 'destination')

    await write(path.join(source, 'manifest.json'), '{"v":2}')
    await write(path.join(source, 'pages/same.webp'), 'same')
    await write(path.join(source, 'pages/edited.webp'), 'AAAA')
    await write(path.join(source, 'pages/new.webp'), 'new')
    await write(path.join(source, 'pages/was-directory.webp'), 'file')
    await write(path.join(source, 'nested/was-file/card.webp'), 'card')

    await write(path.join(destination, 'manifest.json'), '{"v":1}')
    await write(path.join(destination, 'pages/same.webp'), 'same')
    // Same size and a newer timestamp must still be detected as changed content.
    await write(path.join(destination, 'pages/edited.webp'), 'BBBB')
    await write(path.join(destination, 'pages/removed.webp'), 'gone')
    await write(path.join(destination, 'pages/was-directory.webp/inner.webp'), 'inner')
    await write(path.join(destination, 'nested/was-file'), 'plain')
    await write(path.join(destination, 'stale/deep/card.webp'), 'stale')

    await utimes(path.join(destination, 'pages/same.webp'), past, past)

    const result = await syncDirectory(source, destination, { concurrency: 2 })

    assert.deepEqual(await listFiles(destination), await listFiles(source))

    for (const file of await listFiles(source)) {
      assert.equal(
        await readFile(path.join(destination, file), 'utf8'),
        await readFile(path.join(source, file), 'utf8')
      )
    }

    assert.equal((await stat(path.join(destination, 'pages/same.webp'))).mtime.getTime(), past.getTime())

    assert.deepEqual(result, { copied: 5, removed: 4, unchanged: 1 })

    assert.deepEqual(await syncDirectory(source, destination), { copied: 0, removed: 0, unchanged: 6 })
  })
})

test('creates a missing destination for standalone builds', async () => {
  await withDirectory(async directory => {
    const source = path.join(directory, 'public/og')
    const destination = path.join(directory, 'dist/og')

    await write(path.join(source, 'pages/docs.webp'), 'docs')

    assert.deepEqual(await syncDirectory(source, destination), { copied: 1, removed: 0, unchanged: 0 })

    assert.equal(await readFile(path.join(destination, 'pages/docs.webp'), 'utf8'), 'docs')
  })
})

test('rejects a missing source and overlapping directories', async () => {
  await withDirectory(async directory => {
    await assert.rejects(syncDirectory(path.join(directory, 'missing'), path.join(directory, 'out')))

    await mkdir(path.join(directory, 'og'))

    await assert.rejects(syncDirectory(path.join(directory, 'og'), path.join(directory, 'og')), /overlap/u)

    await assert.rejects(syncDirectory(path.join(directory, 'og'), path.join(directory, 'og/copy')), /overlap/u)
  })
})

const manifestFor = routes => ({
  version: 1,
  routes: Object.fromEntries(
    Object.entries(routes).map(([pathname, url]) => [
      pathname,
      { pathname, images: [{ format: 'webp', primary: true, url }] }
    ])
  )
})

test('rewrites only pages whose social image URLs change', async () => {
  await withDirectory(async directory => {
    const siteUrl = 'https://lumen.santi020k.com'
    const docs = path.join(directory, 'docs/index.html')
    const home = path.join(directory, 'index.html')
    const current = `${siteUrl}/og/pages/home.webp?v=aaaaaaaaaaaa`

    await write(docs, `<meta content="${siteUrl}/og/pages/docs.webp?v=111111111111">`)
    await write(home, `<meta content="${current}">`)

    await utimes(home, past, past)

    const manifest = manifestFor({
      '/': '/og/pages/home.webp?v=aaaaaaaaaaaa',
      '/docs': '/og/pages/docs.webp?v=222222222222'
    })

    const result = await syncRouteSocialImages({ concurrency: 1, manifest, outputDirectory: directory, siteUrl })

    assert.deepEqual(result, { unchanged: 1, updated: 1 })

    assert.equal(await readFile(docs, 'utf8'), `<meta content="${siteUrl}/og/pages/docs.webp?v=222222222222">`)

    assert.equal((await stat(home)).mtime.getTime(), past.getTime())

    assert.deepEqual(await syncRouteSocialImages({ manifest, outputDirectory: directory, siteUrl }), {
      unchanged: 2,
      updated: 0
    })
  })
})

test('validates every route before writing any page', async () => {
  await withDirectory(async directory => {
    const siteUrl = 'https://lumen.santi020k.com'
    const docs = path.join(directory, 'docs/index.html')
    const original = `<meta content="${siteUrl}/og/pages/docs.webp">`

    await write(docs, original)

    const manifest = manifestFor({ '/docs': '/og/pages/docs.webp?v=222222222222' })

    manifest.routes['/missing'] = { pathname: '/missing', images: [] }

    await assert.rejects(
      syncRouteSocialImages({ manifest, outputDirectory: directory, siteUrl }),
      /Missing generated social image for \/missing/u
    )

    assert.equal(await readFile(docs, 'utf8'), original)
  })
})
