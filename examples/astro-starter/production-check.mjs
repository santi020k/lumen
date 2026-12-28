/**
 * Production readiness check: `npm run check:production` or `pnpm run check:production`.
 * Reads `site.config.json` and the published templates' sources, and reports starter demo content, demo
 * forms and checkout, sample products and data, and placeholder links that should not reach production.
 * It looks for markers the starter ships with, so it complements a review rather than replacing one.
 * Exits with 1 when it finds a problem. Pass `--json` for machine-readable output. Uses only Node.js built-ins.
 */
import { Buffer } from 'node:buffer'
import { open, readdir, readFile, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { publicOrigin } from './env.mjs'
import { defaultSiteConfig } from './src/lib/site-config.ts'
import { readSiteConfigFile } from './src/lib/site-config-file.ts'
import {
  footerCopy,
  pageMetadata,
  siteDescription,
  starterFooter,
  starterPageDefaults,
  starterSiteDescription
} from './src/lib/site-metadata.ts'

const root = fileURLToPath(new URL('.', import.meta.url))
const asJson = process.argv.includes('--json')
const maxFileBytes = 1024 * 1024

/** @type {{ level: 'error' | 'warning', file: string, message: string }[]} */
const findings = []
const report = (level, file, message) => findings.push({ level, file, message })

const read = async path => {
  try {
    const info = await stat(join(root, path))

    if (!info.isFile() || info.size > maxFileBytes) {
      report('warning', path, 'Skipped a non-file or a source larger than 1 MB.')
      return
    }

    return await readFile(join(root, path), 'utf8')
  } catch (error) {
    // Removed demo files are expected when teams replace a template.
    if (error?.code !== 'ENOENT') report('error', path, 'Could not read this source file.')
  }
}

/** Files that belong to one template. Shared files are always checked. */
const templateFiles = {
  landing: ['src/components/Landing.astro', 'src/components/landing/'],
  ecommerce: [
    'src/components/Storefront.astro',
    'src/components/ProductArt.astro',
    'src/components/store/',
    'src/scripts/cart.ts',
    'src/scripts/cart-store.ts',
    'src/scripts/product.ts',
    'src/routes/product.astro',
    'src/scripts/storefront-hero.ts'
  ],
  dashboard: ['src/components/Dashboard.astro', 'src/components/dashboard/', 'src/scripts/dashboard.ts'],
  portfolio: [
    'src/components/Portfolio.astro',
    'src/components/portfolio/',
    'src/content/projects/',
    'src/routes/project.astro'
  ],
  blog: ['src/components/Blog.astro', 'src/components/BlogPost.astro', 'src/components/blog/', 'src/content/blog/']
}

const demoMarkers = {
  landing: [
    ['src/components/landing/Pricing.astro', 'Sample pricing', 'The landing page still shows sample pricing plans.'],
    ['src/components/Landing.astro', 'What is only a demo?', 'The landing page FAQ still describes the starter demo.']
  ],
  ecommerce: [
    [
      'src/components/store/products.ts',
      [
        'Arc table lamp',
        'Form lounge chair',
        'Column side table',
        'Still ceramic vase',
        'Halo pendant',
        'Tide mug pair'
      ],
      'The store still lists the sample products and prices.'
    ],
    [
      'src/components/Storefront.astro',
      'data-demo-checkout',
      'Checkout is still the demo button; connect a commerce provider.'
    ],
    ['src/components/Storefront.astro', 'A sample store.', 'The store hero still says it is a sample store.'],
    ['src/components/store/Newsletter.astro', 'A demo form', 'The newsletter form is still a demo that sends nothing.']
  ],
  dashboard: [
    ['src/components/dashboard/data.ts', 'the fictional store', 'The dashboard still shows the sample figures.'],
    ['src/components/Dashboard.astro', 'Every number is a sample', 'The dashboard still says its numbers are samples.']
  ],
  portfolio: [
    [
      'src/components/Portfolio.astro',
      'sample content for a fictional designer',
      'The portfolio still shows the fictional designer.'
    ],
    [
      'src/components/portfolio/ContactForm.astro',
      'method="dialog"',
      'The contact form is still a demo; give it your form service action.'
    ]
  ],
  blog: [
    ['src/components/Blog.astro', 'Sample posts by Alex', 'The blog header still introduces the sample posts.'],
    [
      'src/components/BlogPost.astro',
      'A sample post by a fictional author',
      'Post footers still call every post a sample.'
    ],
    [
      'src/content.config.ts',
      "default('Alex Morgan')",
      'Posts without an author are credited to the fictional Alex Morgan.'
    ]
  ]
}

const samplePosts = [
  'a-design-process-that-fits-on-one-page.md',
  'accessible-defaults.md',
  'start-with-the-page-you-need.md',
  'theme-with-semantic-tokens.md',
  'write-posts-in-markdown.md'
]

const placeholderDomains = ['example.com', 'example.org', 'example.net']

const isPlaceholderUrl = href => {
  if (href === '#' || href.trim() === '') return true

  try {
    const { hostname, protocol, pathname } = new URL(href)
    const host = protocol === 'mailto:' ? pathname.split('@').pop() : hostname

    return placeholderDomains.some(domain => host === domain || host?.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

/** Reads the width and height of a PNG from its header, or `undefined` for other formats. */
const pngSize = async path => {
  try {
    const file = await open(join(root, path))
    const bytes = Buffer.alloc(24)
    try {
      const { bytesRead } = await file.read(bytes)
      if (bytesRead < 24) return
    } finally {
      await file.close()
    }

    if (bytes.toString('latin1', 1, 4) !== 'PNG') return
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
  } catch {
    // The file exists, but its dimensions are unavailable. Keep the size check optional.
  }
}

/** Checks that a configured local file exists in public/, and optionally that a PNG has the expected size. */
const checkPublicFile = async (setting, href, size) => {
  if (!href?.startsWith('/')) return

  let path

  try {
    path = join('public', decodeURIComponent(href.split('?')[0]))
    if (path !== 'public' && !path.startsWith(`public${sep}`)) throw new Error('Outside public/')

    const info = await stat(join(root, path))

    if (!info.isFile()) throw new Error('Not a file')
  } catch {
    report('error', 'site.config.json', `${setting} points to ${href}, but public${href} does not exist.`)
    return
  }

  if (!size) return

  const actual = await pngSize(path)

  if (actual && (actual.width !== size.width || actual.height !== size.height)) {
    report(
      'warning',
      path,
      `${setting} is ${actual.width}×${actual.height}; use ${size.width}×${size.height} for the recommended dimensions.`
    )
  }
}

/** Branding, page metadata, icons, social images, and footer copy the starter ships with. */
const checkMetadata = async config => {
  const file = 'site.config.json'

  if (config.branding === 'starter') {
    report('error', file, 'branding is still "starter". Set "production" to use your brand in titles and the footer.')
  }

  if (config.features.starterPromo) {
    report(
      'error',
      file,
      'The starter promotion is shown. Set features.starterPromo to false or use production branding.'
    )
  }

  if (siteDescription(config) === starterSiteDescription || siteDescription(config) === config.brand.name) {
    report('error', file, 'Set brand.description: pages without their own description use it.')
  }

  for (const id of config.templates) {
    const meta = pageMetadata(config, id)
    const defaults = starterPageDefaults[id]

    if (meta.title === defaults.title)
      report('error', file, `The ${id} title is still the starter's "${defaults.title}".`)
    if (meta.description === defaults.description) {
      report('error', file, `The ${id} description still describes the starter template. Set pages.${id}.description.`)
    }
    if (meta.description.length > 160) {
      report(
        'warning',
        file,
        `The ${id} description has ${meta.description.length} characters; search results show about 160.`
      )
    }
  }

  if (!config.brand.favicon && !config.brand.logo) {
    report('warning', file, 'brand.favicon is not set, so browser tabs show the Lumen icon.')
  }
  if (!config.brand.touchIcon) {
    report('warning', file, 'brand.touchIcon is not set, so home screens show the Lumen icon.')
  }
  if (!config.brand.socialImage && config.templates.some(id => !config.pages[id]?.image)) {
    report('warning', file, 'Some pages use the generated social cards. Set brand.socialImage or pages.<id>.image.')
  }

  const social = { width: 1200, height: 630 }

  await checkPublicFile('brand.logo', config.brand.logo)
  await checkPublicFile('brand.favicon', config.brand.favicon)
  await checkPublicFile('brand.touchIcon', config.brand.touchIcon, { width: 180, height: 180 })
  await checkPublicFile('brand.socialImage', config.brand.socialImage, social)

  for (const id of config.templates) await checkPublicFile(`pages.${id}.image`, config.pages[id]?.image, social)

  const footer = footerCopy(config)

  if (footer.tagline === starterFooter.tagline) report('warning', file, 'The footer still says "Make it yours."')
  if (footer.text === starterFooter.text(config.templates.length)) {
    report('error', file, 'The footer still describes the starter templates. Set footer.text or false.')
  }
  if (footer.colophon === starterFooter.colophon) {
    report('warning', file, 'The footer colophon still shows the starter license line. Set footer.colophon.')
  }

  // An older or customized src/site.ts may still hold the starter's titles.
  const source = await read('src/site.ts')

  if (source && Object.values(starterPageDefaults).some(page => source.includes(page.title))) {
    report('error', 'src/site.ts', 'Still contains starter page titles. Move your titles to pages in site.config.json.')
  }
}

const listFiles = async directory => {
  try {
    const entries = await readdir(join(root, directory), { recursive: true, withFileTypes: true })

    return entries
      .filter(entry => entry.isFile())
      .map(entry => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
  } catch {
    report('error', directory, 'Could not read this source directory.')
    return []
  }
}

/**
 * Scans one file for placeholder links with plain string searches, so long inputs stay linear. Input
 * placeholders such as `placeholder="you@example.com"` are hints, not links, and are skipped.
 */
const scanLinks = (file, text) => {
  let lineNumber = 0

  for (const line of text.split('\n')) {
    lineNumber += 1

    if (line.includes('placeholder=')) continue

    const where = `${file}:${lineNumber}`

    if (
      line.includes("href=''") ||
      line.includes('href="#"') ||
      line.includes("href='#'") ||
      line.includes('href=""')
    ) {
      report('error', where, 'Link without a destination (href="#" or empty).')
    }

    for (const domain of placeholderDomains) {
      const index = line.indexOf(domain)

      if (index < 0) continue

      const before = line.slice(Math.max(0, index - 12), index)

      if (before.includes('@') || before.includes('//')) report('error', where, `Placeholder address on ${domain}.`)
    }
  }
}

const main = async () => {
  let config

  try {
    const file = await readSiteConfigFile(root)

    config = file.config
  } catch (error) {
    report('error', 'site.config.json', error instanceof Error ? error.message : String(error))

    return
  }

  const defaults = defaultSiteConfig
  const siteUrl = publicOrigin || config.url

  // Site settings
  if (!siteUrl) {
    report(
      'error',
      'site.config.json',
      'No production URL. Set "url" or PUBLIC_SITE_URL for canonical links, the sitemap, and the feed.'
    )
  } else if (!URL.canParse(siteUrl) || !['http:', 'https:'].includes(new URL(siteUrl).protocol)) {
    report('error', 'site.config.json', 'Set a valid HTTP or HTTPS production URL.')
  } else if (isPlaceholderUrl(siteUrl) || ['localhost', '127.0.0.1', '[::1]'].includes(new URL(siteUrl).hostname)) {
    report('error', 'site.config.json', `The production URL ${siteUrl} is a placeholder.`)
  }

  if (config.brand.name === defaults.brand.name)
    report('error', 'site.config.json', 'brand.name is still the starter name.')
  if (config.brand.shortName === defaults.brand.shortName)
    report('warning', 'site.config.json', 'brand.shortName is still "Astro starter".')
  if (
    config.brand.author.name === defaults.brand.author.name ||
    config.brand.author.url === defaults.brand.author.url
  ) {
    report('error', 'site.config.json', 'brand.author still credits the starter author.')
  }
  if (config.footer.credit !== false && config.brand.credit === defaults.brand.credit)
    report('error', 'site.config.json', 'brand.credit still names the starter author.')
  if (!config.brand.logo)
    report(
      'warning',
      'site.config.json',
      'brand.logo is not set, so the header shows the Lumen icon. Add a file to public/ and choose it in setup.'
    )
  await checkMetadata(config)

  if (JSON.stringify(config.navigation.footerLinks) === JSON.stringify(defaults.navigation.footerLinks)) {
    report(
      'warning',
      'site.config.json',
      'navigation.footerLinks still point to Lumen documentation. Setup offers to clear them in production branding.'
    )
  } else if (
    config.navigation.footerLinks.length > 0 &&
    config.navigation.footerTitle === defaults.navigation.footerTitle
  ) {
    report('warning', 'site.config.json', `navigation.footerTitle is still "${defaults.navigation.footerTitle}".`)
  }

  for (const link of [
    ...config.social,
    ...config.navigation.footerLinks,
    { label: 'author', href: config.brand.author.url }
  ]) {
    if (isPlaceholderUrl(link.href))
      report('error', 'site.config.json', `The "${link.label}" link (${link.href}) is a placeholder.`)
  }

  // Demo content in the published templates
  for (const id of config.templates) {
    if (id === 'landing' && !config.features.starterPromo) continue
    for (const [file, marker, message] of demoMarkers[id]) {
      const text = await read(file)

      if (text && [marker].flat().some(sample => text.includes(sample))) report('error', file, message)
    }
  }

  if (config.templates.includes('blog')) {
    const posts = await listFiles('src/content/blog')
    const sample = posts.filter(post => samplePosts.some(name => post.endsWith(`/${name}`)))

    if (sample.length > 0)
      report('error', 'src/content/blog', `${sample.length} sample posts are still published or present.`)
    if (!posts.some(post => !sample.includes(post) && post.endsWith('.md'))) {
      report('warning', 'src/content/blog', 'The blog has no posts of your own yet.')
    }
  }

  // Placeholder links in every file that ships with the published templates
  const leftOut = Object.entries(templateFiles)
    .filter(([id]) => !config.templates.includes(id))
    .flatMap(([id, files]) => [...files, id === 'blog' ? 'src/routes/blog/' : `src/routes/${id}.astro`])
  if (!config.templates.includes('blog') || !config.features.rss) leftOut.push('src/routes/rss.xml.ts')
  const isLeftOut = file => leftOut.some(entry => (entry.endsWith('/') ? file.startsWith(entry) : file === entry))

  for (const file of await listFiles('src')) {
    if (isLeftOut(file) || !/\.(astro|ts|md|mdx)$/u.test(file)) continue

    const text = await read(file)

    if (text) scanLinks(file, text)
  }
}

await main()

const errors = findings.filter(finding => finding.level === 'error')
const warnings = findings.filter(finding => finding.level === 'warning')

if (asJson) {
  process.stdout.write(`${JSON.stringify({ ok: errors.length === 0, findings }, null, 2)}\n`)
} else {
  for (const finding of [...errors, ...warnings]) {
    process.stdout.write(`${finding.level === 'error' ? '✗' : '!'} ${finding.file}  ${finding.message}\n`)
  }

  process.stdout.write(
    errors.length === 0
      ? `Ready for production review: no blocking issues${warnings.length > 0 ? `, ${warnings.length} warnings` : ''}.\n`
      : `Not ready: ${errors.length} problems, ${warnings.length} warnings. Replace the starter content above before launch.\n`
  )
}

if (errors.length > 0) process.exitCode = 1
