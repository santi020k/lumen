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

// Keep all five Dots entry points within the 2.5 second mobile LCP target.
export const dotsLcpLimits = new Map([
  ['/', 2500],
  ['/showcase', 2500],
  ['/studio', 2500],
  ['/docs', 2500],
  ['/explore', 2500]
])

// The shared limit is the smallest v6.1 response (/404). For the routes that outgrew
// their v6.1 limits, see the 7.1 and 7.2 measurements in docs/import-and-icon-performance.md.
const pageLimits = new Map([
  ['/changelog', 228234],
  ['/docs/components', 179350],
  ['/docs/components/button', 161200],
  ['/docs/components/data-table', 145250],
  ['/docs/components/line-chart', 138900],
  ['/docs/components/phone-input', 140700],
  ['/docs/components/qrcode', 153400],
  ['/docs/components/seat-map', 151050],
  ['/docs/components/table', 158650],
  ['/docs/components/world-map', 515350],
  ['/docs/forms', 145050],
  ['/docs/motion-playground', 148950],
  ['/docs/parity', 147200],
  ['/docs/web/consumer-workflows', 144500],
  ['/docs/web/world-map', 249662],
  ['/docs/web/world-map/destinations', 257602],
  ['/playground', 186150],
  ['/starters/astro', 100700],
  ['/starters/astro/blog', 73750],
  ['/starters/astro/blog/a-design-process-that-fits-on-one-page', 77750],
  ['/starters/astro/blog/accessible-defaults', 78000],
  ['/starters/astro/blog/start-with-the-page-you-need', 77700],
  ['/starters/astro/blog/theme-with-semantic-tokens', 77950],
  ['/starters/astro/blog/write-posts-in-markdown', 77950],
  ['/starters/astro/dashboard', 101400],
  ['/starters/astro/ecommerce', 85650],
  ['/starters/astro/portfolio', 91700]
])

// Dots HTML and linked CSS measured in the 7.2 production build, with room for copy changes.
// Home measured 34 KB, Studio 49 KB, Docs 29 KB and component guides at most 44 KB.
const dotsPageLimits = new Map([
  ['/', 40000],
  ['/studio', 55000],
  ['/docs', 34000],
  ['/explore', 50000]
])

/** @param {string} directory Static site output. */
export const measurePageSizes = async (directory, dots = false) => {
  /** @type {Map<string, number>} */
  const styles = new Map()
  const pages = []

  for (const file of await readdir(directory, { recursive: true })) {
    const relative = file.split(path.sep).join('/')
    if (!relative.endsWith('.html') || relative.startsWith('internal/') || relative.startsWith('native-previews/'))
      continue

    const pathName = relative === 'index.html' ? '/' : `/${relative.slice(0, -5)}`
    const route = dots && pathName.endsWith('/index') ? pathName.slice(0, -6) : pathName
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

    pages.push({ route, bytes, limit: dots ? (dotsPageLimits.get(route) ?? 50000) : (pageLimits.get(route) ?? 132036) })
  }

  return pages
}

/**
 * One cold run normally suffices. A timing miss needs two consecutive clean
 * measurements on that route. Other failures and thrown errors are final.
 * @param {(attempt: number) => Promise<'pass' | 'timing' | 'fail'>} measure
 */
export const confirmRouteTiming = async measure => {
  const first = await measure(1)
  if (first !== 'timing') return first === 'pass'
  return (await measure(2)) === 'pass' && (await measure(3)) === 'pass'
}
