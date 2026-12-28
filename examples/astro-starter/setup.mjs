/**
 * Interactive setup: `npm run setup` or `pnpm run setup`. Asks for templates, brand, branding mode, header logo,
 * icons, page metadata, footer copy, social links, appearance, and features. In production branding it then
 * offers to clear the Lumen links and starter credits that remain. It previews every change and the resulting
 * routes, and writes `site.config.json` only after you confirm. Pressing Enter keeps the current value, so
 * running it again preserves your edits and unknown settings. Only `site.config.json` is ever written: image
 * paths are recorded, never copied, created, or replaced. Pass `--dry-run` to preview without writing.
 * Uses only Node.js built-ins.
 */
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { basePath } from './env.mjs'
import {
  appearanceModes,
  brandingModes,
  isImageSource,
  isLocalPath,
  isSafeHref,
  isSiteOrigin,
  resolveSiteConfig,
  starterBrandingLeft,
  templateIds
} from './src/lib/site-config.ts'
import { readSiteConfigFile, SiteConfigConflictError, writeSiteConfigFile } from './src/lib/site-config-file.ts'
import { footerCopy, pageMetadata } from './src/lib/site-metadata.ts'
import { selectedRoutes } from './src/lib/starter-routes.ts'
import { starterThemes } from './src/scripts/themes.ts'

const root = fileURLToPath(new URL('.', import.meta.url))
const dryRun = process.argv.includes('--dry-run')
const out = text => process.stdout.write(`${text}\n`)
const fail = text => {
  process.stderr.write(`${text}\n`)
  process.exitCode = 1
}

const templateNames = {
  landing: 'Landing page',
  ecommerce: 'Store',
  dashboard: 'Dashboard',
  portfolio: 'Portfolio',
  blog: 'Blog'
}

const detailNames = { ecommerce: 'Product pages', portfolio: 'Case studies', blog: 'Blog posts' }

/** Sets `path` in `target`, creating objects on the way and keeping every other key in place. */
const setPath = (target, path, value) => {
  let node = target

  for (const key of path.slice(0, -1)) {
    if (typeof node[key] !== 'object' || node[key] === null || Array.isArray(node[key])) node[key] = {}
    node = node[key]
  }

  const last = path.at(-1)

  if (value === undefined) delete node[last]
  else node[last] = value
}

const show = value => (value === undefined ? '(default)' : JSON.stringify(value))

const get = (object, path) =>
  path.reduce((node, key) => (node && typeof node === 'object' ? node[key] : undefined), object)

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)

/** `null` and a missing key both mean "use the default". */
const stored = value => (value === null ? undefined : value)

const shorten = (text, max = 90) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

/** Warns when an older or hand-edited `src/site.ts` does not read the config, so settings would not apply. */
const checkSiteSource = async () => {
  try {
    const source = await readFile(join(root, 'src/site.ts'), 'utf8')

    if (!source.includes('site-settings')) {
      out('Note: src/site.ts does not read site.config.json, so brand and navigation settings will not apply.')
      out('      Your src/site.ts is left untouched. Compare it with the starter source to adopt the config.\n')
    }
  } catch {
    out('Note: src/site.ts was not found. Template selection still applies through astro.config.mjs.\n')
  }
}

/** Notes a local path whose file is not in public/ yet. Setup only records the path; it never creates files. */
const notePublicFile = async href => {
  if (typeof href !== 'string' || !href.startsWith('/')) return

  try {
    if ((await stat(join(root, 'public', decodeURIComponent(href.split('?')[0])))).isFile()) return
  } catch {
    // Missing or unreadable: report it below.
  }

  out(`  Note: public${href} does not exist yet. Add the file before you build.`)
}

const main = async () => {
  let file

  try {
    file = await readSiteConfigFile(root)
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error))
    fail('Fix site.config.json by hand, then run setup again. Nothing was written.')

    return
  }

  const current = file.config
  const next = structuredClone(file.raw)
  const themes = starterThemes.map(theme => theme.value)
  const rl = createInterface({ input: process.stdin, output: process.stdout, crlfDelay: Number.POSITIVE_INFINITY })
  const answers = rl[Symbol.asyncIterator]()
  const cancelled = new Error('Cancelled')
  let interrupted = false

  /** Touches the file only when the answer differs from the effective value, so reruns change nothing. */
  const changes = new Map()
  const update = (path, value) => {
    if (same(get(current, path), value)) return
    changes.set(path.join('.'), `  ${path.join('.')}: ${show(get(file.raw, path))} → ${show(value)}`)
    setPath(next, path, value)
  }

  /** Like `update`, for optional settings whose effective value depends on other answers: compares the file. */
  const updateStored = (path, value) => {
    if (same(stored(get(file.raw, path)), value)) {
      if (changes.delete(path.join('.'))) setPath(next, path, get(file.raw, path))
      return
    }
    changes.set(path.join('.'), `  ${path.join('.')}: ${show(stored(get(file.raw, path)))} → ${show(value)}`)
    setPath(next, path, value)
  }

  /** Writes a flag only when the file already sets it or the answer differs from its derived default. */
  const updateFlag = (path, value, fallback) =>
    updateStored(path, stored(get(file.raw, path)) !== undefined || value !== fallback ? value : undefined)

  /** The config as answered so far, for showing defaults that depend on earlier answers. */
  const draft = () => {
    try {
      return resolveSiteConfig(next)
    } catch {
      return current
    }
  }

  rl.on('SIGINT', () => {
    interrupted = true
    rl.close()
  })

  const ask = async (question, fallback) => {
    process.stdout.write(`${question}${fallback ? ` [${fallback}]` : ''}: `)
    const line = await answers.next()
    if (line.done || interrupted) throw cancelled
    return line.value.trim() || fallback
  }

  /** Asks until `parse` accepts the answer. `parse` returns `{ value }` or `{ error }`. */
  const askValid = async (question, fallback, parse) => {
    for (;;) {
      const result = parse(await ask(question, fallback))

      if (!('error' in result)) return result.value

      out(`  ${result.error}`)
    }
  }

  const text =
    (max = 300) =>
    answer =>
      answer && answer.length <= max ? { value: answer } : { error: `Enter text of at most ${max} characters.` }

  const yesNo = answer => {
    if (/^(y|yes)$/iu.test(answer)) return { value: true }
    if (/^(n|no)$/iu.test(answer)) return { value: false }
    return { error: 'Answer y or n.' }
  }

  /**
   * Asks for an optional value stored at `path`. Enter keeps the stored value, `-` removes it so the default
   * applies, and `none` (with `hide`) stores `false` to hide the item. Writes only when the answer changes.
   */
  const askOptional = async (question, path, parse, { hide = false } = {}) => {
    const existing = stored(get(file.raw, path))
    const shown = existing === false ? 'none' : (existing ?? '')
    const hint = hide ? 'Enter keeps it, - uses the default, none hides it' : 'Enter keeps it, - uses the default'
    const value = await askValid(`${question} (${hint})`, shown, answer => {
      if (answer === shown) return { value: existing }
      if (!answer || answer === '-') return { value: undefined }
      if (hide && answer.toLowerCase() === 'none') return { value: false }

      return parse(answer)
    })

    updateStored(path, value)

    return value
  }

  const localPath = example => answer =>
    isLocalPath(answer) ? { value: answer } : { error: `Enter a path in public/, such as ${example}.` }

  const imageSource = example => answer =>
    isImageSource(answer)
      ? { value: answer }
      : { error: `Enter a path in public/, such as ${example}, or an https:// URL.` }

  try {
    out('Lumen Astro Starter setup')
    out('Press Enter to keep the value in brackets. Nothing is written until you confirm.\n')
    await checkSiteSource()

    // Templates
    out('Templates:')
    templateIds.forEach((id, index) => {
      out(`  ${index + 1}. ${current.templates.includes(id) ? '[x]' : '[ ]'} ${templateNames[id]}`)
    })

    const templates = await askValid(
      'Templates to publish, in navigation order (numbers or names, comma separated)',
      current.templates.join(','),
      answer => {
        const picked = []

        for (const part of answer.split(',')) {
          const token = part.trim().toLowerCase()
          const id = /^\d+$/u.test(token)
            ? templateIds[Number(token) - 1]
            : templateIds.find(entry => entry === token || templateNames[entry].toLowerCase() === token)

          if (!id)
            return {
              error: `Unknown template "${part.trim()}". Use 1-${templateIds.length} or ${templateIds.join(', ')}.`
            }
          if (!picked.includes(id)) picked.push(id)
        }

        return picked.length > 0 ? { value: picked } : { error: 'Choose at least one template.' }
      }
    )

    update(['templates'], templates)

    if (templates.includes('landing')) {
      update(['home'], 'landing')
    } else if (templates.length === 1) {
      update(['home'], templates[0])
    } else {
      const fallback = templates.includes(current.home) ? current.home : templates[0]
      const home = await askValid(`Home template, where / leads (${templates.join(', ')})`, fallback, answer =>
        templates.includes(answer) ? { value: answer } : { error: `Choose one of ${templates.join(', ')}.` }
      )

      update(['home'], home)
    }

    // Brand
    out('\nBrand:')
    update(['brand', 'name'], await askValid('Site name', current.brand.name, text()))
    update(['brand', 'shortName'], await askValid('Short name for the header', current.brand.shortName, text()))

    const description = await ask(
      'Site description (Enter keeps it, - uses the starter default)',
      current.brand.description ?? ''
    )

    update(['brand', 'description'], description === '-' || !description ? undefined : description)
    update(['brand', 'author', 'name'], await askValid('Author or company', current.brand.author.name, text()))
    update(
      ['brand', 'author', 'url'],
      await askValid('Author URL', current.brand.author.url, answer =>
        isSafeHref(answer) ? { value: answer } : { error: 'Enter an https:// URL or a path starting with /.' }
      )
    )
    update(['brand', 'credit'], await askValid('Name in the footer credit', current.brand.credit, text()))
    update(
      ['brand', 'locale'],
      await askValid('Language tag', current.brand.locale, answer => {
        try {
          return Intl.getCanonicalLocales(answer).length === 1 ? { value: answer } : { error: 'Enter one tag.' }
        } catch {
          return { error: 'Enter a language tag such as en or es-CO.' }
        }
      })
    )

    const url = await askValid('Production URL (Enter keeps it, - clears it)', current.url ?? '', answer => {
      if (!answer || answer === '-') return { value: undefined }

      return isSiteOrigin(answer)
        ? { value: answer }
        : { error: 'Enter an origin such as https://example.org, without a path.' }
    })

    update(['url'], url)

    // Branding
    out('\nBranding: starter keeps the demo titles, footer copy, and promotion. Production uses your brand instead.')

    const branding = await askValid(`Branding (${brandingModes.join(', ')})`, current.branding, answer =>
      brandingModes.includes(answer) ? { value: answer } : { error: `Choose one of ${brandingModes.join(', ')}.` }
    )

    update(['branding'], branding)

    const promoDefault = branding === 'starter'
    const promoPath = ['features', 'starterPromo']
    const promo = await askValid(
      'Show the starter promotion: setup commands, FAQ, and "Use this starter" links? (y/n)',
      (stored(get(file.raw, promoPath)) ?? promoDefault) ? 'y' : 'n',
      yesNo
    )

    updateFlag(promoPath, promo, promoDefault)

    // Logo, icons and social images
    out('\nLogo, icons and social preview images. Put the files in public/ and enter their paths.')
    out('Setup records paths only. Your image files stay unchanged.')
    await notePublicFile(
      await askOptional(
        'Header logo, such as an SVG (default: the Lumen icon)',
        ['brand', 'logo'],
        localPath('/logo.svg')
      )
    )
    await notePublicFile(
      await askOptional(
        'Favicon, defaults to the logo or the Lumen icon',
        ['brand', 'favicon'],
        localPath('/favicon.svg')
      )
    )
    await notePublicFile(
      await askOptional(
        'Home-screen icon, a 180×180 PNG',
        ['brand', 'touchIcon'],
        localPath('/apple-touch-icon-custom.png')
      )
    )
    await notePublicFile(
      await askOptional(
        'Social preview image for every page, 1200×630 (default: generated cards)',
        ['brand', 'socialImage'],
        imageSource('/social.png')
      )
    )

    // Page metadata
    const customizePages = await askValid('\nEdit page titles, descriptions, and social images? (y/n)', 'n', yesNo)

    if (customizePages) {
      for (const id of templates) {
        const meta = pageMetadata({ ...draft(), pages: {} }, id)

        out(
          `\n${templateNames[id]}. Default title: "${meta.title}". Default description: "${shorten(meta.description)}"`
        )
        await askOptional('  Title', ['pages', id, 'title'], text())
        await askOptional('  Description, ideally under 160 characters', ['pages', id, 'description'], text())
        await askOptional('  Social preview image, 1200×630', ['pages', id, 'image'], imageSource(`/social/${id}.png`))
      }
    }

    // Footer
    const footerDefaults = footerCopy({ ...draft(), footer: {} })

    out('\nFooter:')
    out(`  Defaults: tagline "${footerDefaults.tagline ?? ''}", colophon "${footerDefaults.colophon ?? ''}"`)
    await askOptional('Footer tagline', ['footer', 'tagline'], text(), { hide: true })
    await askOptional('Footer text', ['footer', 'text'], text(), { hide: true })
    await askOptional('Footer colophon, such as a copyright line', ['footer', 'colophon'], text(), { hide: true })

    const credit = await askValid(
      `Show the "Made by ${draft().brand.credit}" credit? (y/n)`,
      (stored(get(file.raw, ['footer', 'credit'])) ?? true) ? 'y' : 'n',
      yesNo
    )

    updateFlag(['footer', 'credit'], credit, true)

    // Social links
    out('\nSocial links appear in the footer. Use Label=https://… pairs separated by commas.')

    const socialDefault = current.social.map(link => `${link.label}=${link.href}`).join(', ')
    const social = await askValid('Social links (Enter keeps them, - removes all)', socialDefault, answer => {
      if (answer === socialDefault) return { value: current.social }
      if (!answer || answer === '-') return { value: [] }

      const links = []

      for (const pair of answer.split(',')) {
        const index = pair.indexOf('=')
        const label = pair.slice(0, index).trim()
        const href = pair.slice(index + 1).trim()

        if (index < 1 || !label || !isSafeHref(href)) return { error: `"${pair.trim()}" is not Label=https://… .` }

        links.push({ label, href })
      }

      return { value: links }
    })

    update(['social'], social)

    // Appearance
    out('\nAppearance:')

    out(`  Themes: ${themes.join(', ')}`)

    update(
      ['appearance', 'theme'],
      await askValid('Default theme', current.appearance.theme, answer =>
        themes.includes(answer) ? { value: answer } : { error: `Choose one of ${themes.join(', ')}.` }
      )
    )
    update(
      ['appearance', 'mode'],
      await askValid(`Default mode (${appearanceModes.join(', ')})`, current.appearance.mode, answer =>
        appearanceModes.includes(answer) ? { value: answer } : { error: `Choose one of ${appearanceModes.join(', ')}.` }
      )
    )

    // Features
    out('\nFeatures:')

    if (templates.includes('blog')) {
      update(['features', 'rss'], await askValid('Publish an RSS feed? (y/n)', current.features.rss ? 'y' : 'n', yesNo))
    }

    update(['features', 'search'], await askValid('Show ⌘K search? (y/n)', current.features.search ? 'y' : 'n', yesNo))

    // Remaining Lumen branding, asked last so it reflects every answer above. Enter keeps everything.
    const remainingBranding = config => starterBrandingLeft(config, get(next, ['navigation', 'footerLinks']))
    const leftovers = remainingBranding(draft())

    if (leftovers.length > 0) {
      out('\nProduction branding still shows these Lumen and starter defaults:')
      for (const item of leftovers) {
        out(`  - ${item.description} (${item.path.join('.')} → ${JSON.stringify(item.value)})`)
      }

      if (await askValid('Clear them? Your other settings and files stay as they are (y/n)', 'n', yesNo)) {
        for (const item of leftovers) updateStored(item.path, item.value)
      }
    }

    // Preview
    let resolved

    try {
      resolved = resolveSiteConfig(next)
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error))
      fail('Nothing was written.')

      return
    }

    out('\nPreview')

    if (changes.size === 0) {
      out('  No changes. site.config.json stays as it is.')
    } else {
      out([...changes.values()].join('\n'))
    }

    // The same list `starterRoutes` registers in astro.config.mjs, so the preview matches the build.
    out('\nRoutes after this change:')

    const prefix = basePath.slice(0, -1)
    for (const route of selectedRoutes(resolved)) {
      if (route.kind === 'redirect') {
        out(`  ${prefix}${route.pattern}  redirects to ${prefix}${route.to}`)
      } else if (route.kind === 'feed') {
        out(`  ${prefix}${route.pattern}  RSS feed`)
      } else if (route.kind === 'detail') {
        out(`  ${prefix}${route.pattern}  ${detailNames[route.template]}, one per entry`)
      } else {
        const meta = pageMetadata(resolved, route.template)

        out(
          `  ${prefix}${route.pattern}  ${templateNames[route.template]}${resolved.home === route.template ? ' (home)' : ''}`
        )
        out(`      Title: ${meta.title} · ${resolved.brand.name}`)
        out(`      Description: ${shorten(meta.description)}`)
        out(`      Social image: ${meta.image ?? 'generated card'}`)
      }
    }

    out(
      `  Also built under ${basePath}: 404.html, robots.txt, apple-touch-icon.png, generated og/ cards, and a sitemap with a URL.`
    )

    const footer = footerCopy(resolved)

    out(
      `\nBranding: ${resolved.branding}. Starter promotion ${resolved.features.starterPromo ? 'shown' : 'hidden'}. Header logo: ${resolved.brand.logo ?? 'Lumen icon'}. Favicon: ${resolved.brand.favicon ?? resolved.brand.logo ?? 'Lumen icon'}.`
    )

    const stillLeft = remainingBranding(resolved)

    if (stillLeft.length > 0) {
      out(`Lumen and starter defaults still shown: ${stillLeft.map(item => item.path.join('.')).join(', ')}.`)
    }
    out(
      `Footer: ${[footer.tagline, footer.text && shorten(footer.text, 60), footer.colophon].filter(Boolean).join(' / ') || '(empty)'}${footer.credit ? ` / Made by ${resolved.brand.credit}` : ''}`
    )

    const left = templateIds.filter(id => !resolved.templates.includes(id))

    if (left.length > 0) {
      out(
        `\nLeft out: ${left.map(id => templateNames[id]).join(', ')}. Their files stay in src/; add them back any time.`
      )
    }

    if (dryRun) {
      out('\nDry run. Nothing was written.')

      return
    }

    if (changes.size === 0) return

    const confirmed = await ask('\nWrite these changes to site.config.json? Type yes to confirm', '')

    if (confirmed.toLowerCase() !== 'yes') {
      out('Nothing was written.')

      return
    }

    await writeSiteConfigFile(file, next)
    out('Saved site.config.json. Restart any running dev server to pick up the new routes.')
    out('Before launch, run npm run check:production or pnpm run check:production.')
  } catch (error) {
    if (error === cancelled) {
      out('\nCancelled. Nothing was written.')
      process.exitCode = 130
    } else if (error instanceof SiteConfigConflictError) {
      fail(error.message)
    } else {
      fail(error instanceof Error ? error.message : String(error))
    }
  } finally {
    rl.close()
  }
}

await main()
