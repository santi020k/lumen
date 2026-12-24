import { cp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { auditSite } from '@santi020k/og/audit'
import { JSDOM } from 'jsdom'

/**
 * Astro interleaves stylesheet links with long blocks of inline CSS. Let the browser
 * discover the blocking files together without changing their order in the cascade.
 * @param {string} html
 */
export const preloadPageStyles = html => {
  const end = html.indexOf('</head>')
  const opening = /<head>\s*<meta charset="utf-8">\s*<meta name="viewport"[^>]*>/iu.exec(html)

  if (!opening || opening.index >= end) return html

  const start = opening.index + opening[0].length
  const head = JSDOM.fragment(html.slice(0, end))
  /** @type {Set<string>} */
  const styles = new Set()

  for (const link of head.querySelectorAll('link[rel="stylesheet"][href]')) {
    const href = link.getAttribute('href')

    // Only plain, same-origin Astro links. Leave conditional and credentialed fetches alone.
    if (link.attributes.length === 2 && href && /^\/_astro\/[\w.-]+\.css$/u.test(href)) styles.add(href)
  }

  for (const link of head.querySelectorAll('link[rel="preload"][as="style"]')) {
    styles.delete(link.getAttribute('href') ?? '')
  }

  const hints = Array.from(styles, href => `<link rel="preload" as="style" href="${href}">`).join('')

  return html.slice(0, start) + hints + html.slice(start)
}

/**
 * Preserve the audited Astro tree, while packaging HTML for Pages URLs without trailing slashes.
 * @param {{source: string, destination: string}} options
 */
export const prepareCloudflarePages = async ({ source, destination }) => {
  const sourceRoot = path.resolve(source)
  const destinationRoot = path.resolve(destination)

  if (
    sourceRoot === destinationRoot ||
    destinationRoot.startsWith(`${sourceRoot}${path.sep}`) ||
    sourceRoot.startsWith(`${destinationRoot}${path.sep}`)
  ) {
    throw new Error('The Cloudflare artifact and Astro output must be separate directories.')
  }

  const { pages } = await auditSite({ directory: sourceRoot })

  const routes = pages.flatMap(page => {
    const relative = path.relative(sourceRoot, page.file).split(path.sep).join('/')

    // Embedded Expo output has its own asset and routing contract.
    if (relative.startsWith('native-previews/')) return []

    const target = relative.endsWith('/index.html') ? `${relative.slice(0, -11)}.html` : relative
    const servingPath = target === 'index.html' ? '/' : `/${target.slice(0, -5)}`

    if (page.indexable && !page.redirect && (!page.canonical || new URL(page.canonical).pathname !== servingPath)) {
      throw new Error(`Canonical URL does not match the Cloudflare serving path for ${relative}: ${servingPath}`)
    }

    return [{ relative, target }]
  })

  await rm(destinationRoot, { force: true, recursive: true })

  await cp(sourceRoot, destinationRoot, { recursive: true })

  let moved = 0

  for (const { relative, target } of routes) {
    const file = path.join(destinationRoot, target)

    if (relative !== target) {
      await rename(path.join(destinationRoot, relative), file)
      moved++
    }

    if (relative.startsWith('internal/')) continue

    const html = await readFile(file, 'utf8')
    const optimized = preloadPageStyles(html)

    if (optimized !== html) await writeFile(file, optimized)
  }

  return moved
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const docsRoot = fileURLToPath(new URL('../', import.meta.url))

  const moved = await prepareCloudflarePages({
    source: path.resolve(docsRoot, process.env.LUMEN_DOCS_OUT_DIR ?? 'dist'),
    destination: path.join(docsRoot, 'cloudflare/dist')
  })

  process.stdout.write(`Prepared Cloudflare Pages artifact: ${moved} HTML routes now serve without trailing slashes.\n`)
}
