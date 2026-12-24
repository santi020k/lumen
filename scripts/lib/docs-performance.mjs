import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

import { JSDOM } from 'jsdom'

// Mobile Lighthouse 13.9.1 at v6.1.0 (4118695d9), rounded up to whole milliseconds.
// Cover the docs entry points, each starter layout and a post with sharing controls.
export const lcpLimits = new Map([
  ['/', 2104],
  ['/docs/icons', 1955],
  ['/docs/components/button', 2105],
  ['/guides/build-ui-with-ai', 1953],
  ['/starters/astro', 1207],
  ['/starters/astro/blog', 1203],
  ['/starters/astro/blog/accessible-defaults', 1203],
  ['/starters/astro/dashboard', 1358],
  ['/starters/astro/ecommerce', 1204],
  ['/starters/astro/portfolio', 1203]
])

// The smallest v6.1 docs response was /404. The changelog and embedded map data
// exceed it, as do their v6.1 equivalents. Each starter has a smaller baseline.
const pageLimits = new Map([
  ['/changelog', 228234],
  ['/docs/components/world-map', 358256],
  ['/docs/web/world-map', 249662],
  ['/docs/web/world-map/destinations', 257602],
  ['/starters/astro', 83683],
  ['/starters/astro/blog', 54265],
  ['/starters/astro/blog/a-design-process-that-fits-on-one-page', 55476],
  ['/starters/astro/blog/accessible-defaults', 55777],
  ['/starters/astro/blog/start-with-the-page-you-need', 55642],
  ['/starters/astro/blog/theme-with-semantic-tokens', 55809],
  ['/starters/astro/blog/write-posts-in-markdown', 55744],
  ['/starters/astro/dashboard', 84714],
  ['/starters/astro/ecommerce', 66942],
  ['/starters/astro/portfolio', 65279]
])

/** @param {string} directory Cloudflare Pages output. */
export const measurePageSizes = async directory => {
  /** @type {Map<string, number>} */
  const styles = new Map()
  const pages = []

  for (const file of await readdir(directory, { recursive: true })) {
    const relative = file.split(path.sep).join('/')
    if (!relative.endsWith('.html') || relative.startsWith('internal/') || relative.startsWith('native-previews/'))
      continue

    const route = relative === 'index.html' ? '/' : `/${relative.slice(0, -5)}`
    const html = await readFile(path.join(directory, file), 'utf8')
    const end = html.indexOf('</head>')
    const head = JSDOM.fragment(end < 0 ? html : html.slice(0, end))
    const hrefs = new Set(
      Array.from(head.querySelectorAll('link[rel="stylesheet"][href]'), link => link.getAttribute('href'))
    )
    let bytes = gzipSync(html).length

    for (const href of hrefs) {
      if (!href || !/^\/_astro\/[\w.-]+\.css$/u.test(href)) continue
      let size = styles.get(href)
      if (size === undefined) {
        size = gzipSync(await readFile(path.join(directory, href))).length
        styles.set(href, size)
      }
      bytes += size
    }

    pages.push({ route, bytes, limit: pageLimits.get(route) ?? 132036 })
  }

  return pages
}
