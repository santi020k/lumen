import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

import { expect, test } from 'vitest'

import { lcpLimits, measurePageSizes } from '../../../../scripts/lib/docs-performance.mjs'
import { preloadPageStyles, prepareCloudflarePages } from '../../scripts/prepare-cloudflare-pages.mjs'

test('discovers each blocking Astro stylesheet early without reordering the cascade', () => {
  const start = '<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width">'
  const first = '<link rel="stylesheet" href="/_astro/Button.0123.css">'
  const last = '<link rel="stylesheet" href="/_astro/global.A_b-c.css">'
  const tail = [
    '<style>body { color: blue }</style>',
    first,
    '<link rel="stylesheet" media="print" href="/_astro/print.css">',
    '<link rel="stylesheet" crossorigin href="/_astro/cors.css">',
    '<link rel="stylesheet" href="https://example.org/remote.css">',
    '<script>const example = \'<link rel="stylesheet" href="/_astro/example.css">\'</script>',
    '<link rel="preload" as="style" href="/_astro/theme.css">',
    '<link rel="stylesheet" href="/_astro/theme.css">',
    last,
    first,
    '</head><body><link rel="stylesheet" href="/_astro/late.css"></body></html>'
  ].join('')
  const hints =
    '<link rel="preload" as="style" href="/_astro/Button.0123.css"><link rel="preload" as="style" href="/_astro/global.A_b-c.css">'
  const result = preloadPageStyles(start + tail)

  expect(result).toBe(start + hints + tail)
  expect(preloadPageStyles(result)).toBe(result)
  expect(preloadPageStyles(first)).toBe(first)
})

test('packages canonical HTML routes while preserving assets, embedded previews, and audited source', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'lumen-pages-'))
  const source = path.join(root, 'source')
  const destination = path.join(root, 'output')
  const html =
    '<meta name="robots" content="index, follow"><link rel="canonical" href="https://lumen.santi020k.com/docs"><h1>Docs</h1>'
  const start = '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
  const stylesheet = '<link rel="stylesheet" href="/_astro/base.css">'
  const home = `${start}<link rel="canonical" href="https://lumen.santi020k.com/">${stylesheet}</head>`
  const preview = `${start}<meta name="robots" content="noindex">${stylesheet}</head>`

  try {
    await mkdir(path.join(source, 'docs'), { recursive: true })
    await mkdir(path.join(source, 'native-previews/live'), { recursive: true })
    await writeFile(path.join(source, 'docs/index.html'), html)
    await writeFile(path.join(source, 'docs/data.json'), '{}')
    await writeFile(path.join(source, 'native-previews/live/index.html'), preview)
    await writeFile(path.join(source, 'index.html'), home)
    await writeFile(path.join(source, '404.html'), '<meta name="robots" content="noindex">')

    expect(await prepareCloudflarePages({ source, destination })).toBe(1)
    expect(await readFile(path.join(destination, 'docs.html'), 'utf8')).toBe(html)
    expect(await readFile(path.join(source, 'docs/index.html'), 'utf8')).toBe(html)
    expect(
      await stat(path.join(destination, 'docs/index.html')).then(
        () => true,
        () => false
      )
    ).toBe(false)
    expect(await readFile(path.join(destination, 'docs/data.json'), 'utf8')).toBe('{}')
    expect(await readFile(path.join(destination, 'native-previews/live/index.html'), 'utf8')).toBe(preview)
    expect(await readFile(path.join(destination, 'index.html'), 'utf8')).toBe(preloadPageStyles(home))
    expect(await readFile(path.join(source, 'index.html'), 'utf8')).toBe(home)
    expect((await stat(path.join(destination, '404.html'))).isFile()).toBe(true)

    await writeFile(path.join(destination, 'stale.txt'), 'stale')
    expect(await prepareCloudflarePages({ source, destination })).toBe(1)
    expect(
      await stat(path.join(destination, 'stale.txt')).then(
        () => true,
        () => false
      )
    ).toBe(false)

    await writeFile(path.join(source, 'docs/index.html'), html.replace('/docs', '/wrong'))
    await expect(prepareCloudflarePages({ source, destination })).rejects.toThrow('Canonical URL does not match')
    expect(await readFile(path.join(destination, 'docs.html'), 'utf8')).toBe(html)
    await expect(prepareCloudflarePages({ source, destination: source })).rejects.toThrow('separate directories')
    await expect(prepareCloudflarePages({ source, destination: path.join(source, 'nested') })).rejects.toThrow(
      'separate directories'
    )
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test('applies shared and route-specific gzip limits and counts each stylesheet once', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'lumen-page-sizes-'))
  const link = '<link rel="stylesheet" href="/_astro/button.css">'
  const html = `<head>${link}${link}<link rel="preload" as="style" href="/_astro/button.css"></head>`
  const css = '.button { display: flex }'

  try {
    for (const folder of ['_astro', 'starters', 'native-previews', 'internal']) {
      await mkdir(path.join(root, folder))
    }
    await writeFile(path.join(root, '_astro/button.css'), css)
    await writeFile(path.join(root, 'index.html'), html)
    await writeFile(path.join(root, 'starters/astro.html'), html)
    await writeFile(path.join(root, 'internal/demo.html'), html)
    await writeFile(path.join(root, 'native-previews/index.html'), html)

    const bytes = gzipSync(html).length + gzipSync(css).length
    const pages = await measurePageSizes(root)

    expect(pages).toHaveLength(2)
    expect(pages).toContainEqual({ route: '/', bytes, limit: 132036 })
    expect(pages).toContainEqual({ route: '/starters/astro', bytes, limit: 100700 })
    expect(lcpLimits.get('/')).toBeLessThan(2253)
    expect(lcpLimits.get('/starters/astro/blog/accessible-defaults')).toBe(1203)
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})
