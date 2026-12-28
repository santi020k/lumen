/**
 * Interactive setup: `npm run setup` or `pnpm run setup`. Asks for templates, brand, navigation, social links,
 * appearance, and features, previews every change, and writes `site.config.json` only after you confirm.
 * Pressing Enter keeps the current value, so running it again preserves your edits and unknown settings.
 * Pass `--dry-run` to preview without writing. Uses only Node.js built-ins.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { appearanceModes, isSafeHref, resolveSiteConfig, templateIds, templatePaths } from './src/lib/site-config.ts'
import { readSiteConfigFile, SiteConfigConflictError, writeSiteConfigFile } from './src/lib/site-config-file.ts'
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
  const changes = []
  const update = (path, value) => {
    if (same(get(current, path), value)) return
    changes.push(`  ${path.join('.')}: ${show(get(file.raw, path))} → ${show(value)}`)
    setPath(next, path, value)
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

  try {
    out('Lumen Astro Starter setup')
    out('Press Enter to keep the value in brackets. Nothing is written until you confirm.\n')
    await checkSiteSource()

    // Templates
    out('Templates:')
    templateIds.forEach((id, index) => {
      out(
        `  ${index + 1}. ${current.templates.includes(id) ? '[x]' : '[ ]'} ${templateNames[id]} (/${templatePaths[id]})`
      )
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

      const origin = URL.canParse(answer) ? new URL(answer) : undefined
      return origin &&
        /^https?:$/u.test(origin.protocol) &&
        origin.pathname === '/' &&
        !origin.search &&
        !origin.hash &&
        !origin.username &&
        !origin.password
        ? { value: answer }
        : { error: 'Enter an origin such as https://example.org, without a path.' }
    })

    update(['url'], url)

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

    if (changes.length === 0) {
      out('  No changes. site.config.json stays as it is.')

      return
    }

    out(changes.join('\n'))
    out('\nPages after this change:')

    for (const id of resolved.templates)
      out(`  /${templatePaths[id]}  ${templateNames[id]}${resolved.home === id ? ' (home)' : ''}`)

    if (!resolved.templates.includes('landing')) out(`  /  redirects to /${templatePaths[resolved.home]}`)
    if (resolved.templates.includes('blog') && resolved.features.rss) out('  /rss.xml  RSS feed')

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
