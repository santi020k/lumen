import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { preprocessCSS, resolveConfig } from 'vite'

import { readFontCatalog, resolveNamedThemes } from './lib/named-themes.mjs'
import { mapSanti020kSiteColors, readSanti020kSiteColors } from './lib/santi020k-site-colors.mjs'

// Read actual CSS in a browser so inherited and aliased colors are checked against the
// same native RGB values in full and selective installations.
const compareNativePalette = async (page, css, name, scheme, expected) => {
  const rootTheme = name === 'santi020k' ? name : 'lumen'

  await page.setContent(
    `<html data-theme="${rootTheme}-${scheme}"><style>${css}</style><body><section></section></body></html>`
  )

  const actual = await page.locator('section').evaluate(
    (scope, { name: theme, palette }) => {
      if (theme !== 'santi020k') scope.dataset.lumenPreset = theme

      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      const style = getComputedStyle(scope)

      return Object.fromEntries(
        Object.keys(palette).map(key => {
          const property = `--${key.replaceAll(/[A-Z]/gu, match => `-${match.toLowerCase()}`)}`
          const value = style.getPropertyValue(property).trim()

          if (!CSS.supports('color', `hsl(${value})`)) throw new Error(`Unresolved ${property}: ${value}`)

          context.fillStyle = `hsl(${value})`

          context.fillRect(0, 0, 1, 1)

          return [key, Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3)]
        })
      )
    },
    { name, palette: expected }
  )

  for (const [role, hex] of Object.entries(expected)) {
    const channels = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16))

    assert.ok(
      channels.every((channel, i) => Math.abs(channel - actual[role][i]) <= 1),
      `${name}.${scheme}.${role}: expected ${hex}, got ${actual[role]}`
    )
  }
}

const compareNativeThemes = async (page, repo, siteColors, { full, base, readings, branded }) => {
  const tokens = JSON.parse(await readFile(join(repo, 'tokens/lumen.tokens.json'), 'utf8'))
  const named = resolveNamedThemes(tokens, siteColors, await readFontCatalog(repo))

  for (const [name, optional] of [...Object.entries(readings), ['santi020k', branded]]) {
    for (const scheme of ['light', 'dark']) {
      for (const cssText of [full, base + optional]) {
        await compareNativePalette(page, cssText, name, scheme, named[name][scheme])
      }
    }
  }
}

// Each optional reading theme carries only its own palette and preset selector.
const assertIsolatedReadings = readings => {
  const names = Object.keys(readings)

  for (const name of names) {
    const others = names.filter(other => other !== name).join('|')

    assert.doesNotMatch(readings[name], new RegExp(`--_(?:${others})-|data-lumen-preset="(?:${others})"`, 'u'))
  }
}

// santi020k-mono uses ink for brand roles so actions stay monochrome.
const monoInk = { light: '0 0% 4%', dark: '0 0% 100%' }

// Resolve the public imports from a real consumer package, including adapter and Core re-exports.

export const checkAppearanceDelivery = async (browser, repo) => {
  const root = join(repo, 'apps/docs')
  const config = await resolveConfig({ configFile: false, root, logLevel: 'silent' }, 'build')

  const css = async paths => {
    const source = paths.map(path => `@import "@santi020k/lumen-astro/${path}.css";`).join('\n')
    const result = await preprocessCSS(source, join(root, 'appearances.css'), config)

    return result.code
  }

  const base = await css([
    'styles/foundation',
    'styles/components/card',
    'styles/components/button',
    'styles/components/stack',
    'styles/components/code',
    'styles/components/stat'
  ])
  const readingNames = ['paper', 'luminous', 'voltage', 'signal', 'classic', 'studio', 'mono', 'aura', 'dots']
  const readings = Object.fromEntries(
    await Promise.all(readingNames.map(async name => [name, await css([`styles/themes/${name}`])]))
  )
  const { paper } = readings
  const readingPattern = readingNames.join('|')
  const glass = await css(['styles/effects/glass'])
  const branded = await css(['styles/themes/santi020k'])
  const full = await css(['styles'])
  const siteColors = await readSanti020kSiteColors()
  const tokens = JSON.parse(await readFile(join(repo, 'tokens/lumen.tokens.json'), 'utf8'))
  const defaultBrand = scheme => tokens.color[scheme].brand.$extensions['com.santi020k.lumen'].cssValue

  assert.doesNotMatch(
    base,
    new RegExp(`data-lumen-preset="(?:glass|${readingPattern})"|santi020k-dark|ui-card--glass|--glass-bg:`, 'u')
  )

  assert.doesNotMatch(base + branded + glass, new RegExp(`--_(?:${readingPattern})-`, 'u'))

  // The foundation bundles the default Inter faces; every other theme font loads only with its theme.
  const sharedSheets = base + branded + glass
  const fontFaces = [...sharedSheets.matchAll(/@font-face\s*\{[^}]*?font-family:\s*["']?([^"';}]+?)["']?\s*[;}]/gu)]

  // Every face must name its family, so an unquoted or unexpected family cannot slip past the check.
  assert.equal(fontFaces.length, [...sharedSheets.matchAll(/@font-face\s*\{/gu)].length)
  assert.deepEqual([...new Set(fontFaces.map(([, family]) => family))], ['Lumen Inter'])

  assertIsolatedReadings(readings)

  assert.doesNotMatch(Object.values(readings).join('') + branded, /backdrop-filter\s*:/u)

  assert.doesNotMatch(glass, new RegExp(`data-lumen-preset="(?:${readingPattern})"|santi020k-(?:light|dark)`, 'u'))

  const page = await browser.newPage({ reducedMotion: 'reduce' })

  for (const styles of [full, base + paper + glass + branded]) {
    for (const [theme, boundary, scheme] of [
      ['lumen-dark', 'data-theme="lumen-light"', 'light'],
      ['santi020k-dark', '', 'dark'],
      ['santi020k-mono-dark', '', 'dark'],
      ['lumen-light', 'data-lumen-scheme="dark"', 'dark']
    ]) {
      for (const preset of ['default', 'paper', 'glass']) {
        await page.setContent(
          `<html data-theme="${theme}"><style>${styles}</style><section ${boundary}><div data-lumen-preset="${preset}"></div></section></html>`
        )

        assert.equal(
          await page.locator('[data-lumen-preset]').evaluate(element => getComputedStyle(element).colorScheme),
          scheme
        )
      }
    }
  }

  try {
    await compareNativeThemes(page, repo, siteColors, { full, base, readings, branded })

    for (const preset of ['studio', 'mono', 'signal', 'aura']) {
      const calm = preset === 'studio' || preset === 'mono'
      const expected = calm ? ['0.75', '0.985', '0px'] : ['1.2', '0.95', '-4px']

      for (const styles of [full, base + readings[preset], readings[preset] + base]) {
        await page.setContent(`<!doctype html><html data-lumen-preset="${preset}"><style>${styles}</style>
          <div data-lumen-preset="default"></div>
          <div data-lumen-preset="${preset}" data-ui-motion="standard"></div>
          <section data-ui-motion="reduce"><div data-lumen-preset="${preset}"></div></section></html>`)

        const travel = await page.locator('[data-lumen-preset]').evaluateAll(elements =>
          elements.map(element => {
            const style = getComputedStyle(element)

            return ['--_ui-motion-scale', '--ui-press-scale', '--ui-hover-lift'].map(key =>
              style.getPropertyValue(key).trim()
            )
          })
        )
        const standard = ['1', '0.975', '-2px']

        assert.deepEqual(travel, [expected, standard, standard, [expected[0], '1', '0px']], preset)
      }
    }

    const read = async (styles, theme, preset) => {
      await page.setContent(`<!doctype html><html data-theme="${theme}" data-lumen-preset="${preset}"><head>
        <style>${styles}</style></head><body><div class="ui-card ui-card--glass ui-glass-subtle">Toolbar</div>
        <div class="ui-stat ui-stat--glass">Metric</div><code class="ui-code" data-code-theme="auto">value</code>
        <article class="ui-card" style="color: hsl(var(--ink))"><button class="ui-button ui-button--default">Read</button></article>
        <div class="ui-stack ui-stack--gap-section"></div>
        <section data-lumen-preset="default" data-lumen-scheme="light"><article class="ui-card"></article></section></body></html>`)

      return page.evaluate(() => {
        const rootStyle = getComputedStyle(document.documentElement)
        const card = getComputedStyle(document.querySelector('.ui-card'))

        return {
          brand: rootStyle.getPropertyValue('--brand').trim(),
          radius: rootStyle.getPropertyValue('--ui-radius').trim(),
          nestedBrand: getComputedStyle(document.querySelector('section')).getPropertyValue('--brand').trim(),
          code: getComputedStyle(document.querySelector('code')).getPropertyValue('--ui-code-fg').trim(),
          sheet: getComputedStyle(document.querySelector('article')).borderRadius,
          primary: getComputedStyle(document.querySelector('button')).backgroundColor,
          ink: getComputedStyle(document.querySelector('article')).color,
          sectionGap: getComputedStyle(document.querySelector('.ui-stack')).rowGap,
          nestedSheet: getComputedStyle(document.querySelector('section article')).borderRadius,
          background: card.backgroundImage,
          filter: card.backdropFilter,
          statPadding: getComputedStyle(document.querySelector('.ui-stat')).paddingTop
        }
      })
    }

    for (const scheme of ['light', 'dark']) {
      const theme = `lumen-${scheme}`
      const plain = await read(base, theme, '')

      assert.equal(plain.filter, 'none')

      assert.equal(plain.brand, defaultBrand(scheme))

      // An optional preset applies only when its stylesheet is installed, and a nested default resets it.
      assert.deepEqual(await read(base, theme, 'paper'), plain)

      const solidPaper = await read(base + paper, theme, 'paper')

      assert.equal(solidPaper.brand, scheme === 'light' ? '354 43% 34%' : '8 58% 74%')

      assert.equal(solidPaper.filter, 'none')

      assert.equal(solidPaper.nestedBrand, defaultBrand('light'))

      const brandTheme = `santi020k-${scheme}`
      const brandOnly = await read(base + branded, brandTheme, '')

      const colors = await page.evaluate(roles => {
        const style = getComputedStyle(document.documentElement)

        return Object.fromEntries(roles.map(role => [role, style.getPropertyValue(`--${role}`).trim()]))
      }, Object.keys(siteColors[scheme]))

      const published = siteColors[scheme]

      // The shared stylesheet takes its santi020k block from this mapping; --ui-website-brand is checked below.
      const mapped = mapSanti020kSiteColors(published, scheme)

      assert.deepEqual(colors, Object.fromEntries(Object.keys(published).map(role => [role, mapped[role]])))

      assert.equal(
        await page
          .locator('html')
          .evaluate(root => getComputedStyle(root).getPropertyValue('--ui-website-brand').trim()),
        published.brand
      )

      assert.equal(brandOnly.filter, 'none')

      assert.equal(brandOnly.sheet, '24px 24px 8px')

      assert.equal(brandOnly.primary, brandOnly.ink)

      assert.equal(brandOnly.sectionGap, '112px')

      assert.equal(brandOnly.nestedSheet, plain.sheet)

      assert.deepEqual(await read(branded + base, theme, ''), plain)

      // The monochrome santi020k palette keeps ink actions and the published violet for brand marks.
      const monoTheme = `santi020k-mono-${scheme}`
      const monoOnly = await read(base + branded, monoTheme, '')

      assert.equal(monoOnly.brand, monoInk[scheme])

      assert.equal(
        await page
          .locator('html')
          .evaluate(root => getComputedStyle(root).getPropertyValue('--ui-website-brand').trim()),
        published.brand
      )

      assert.equal(monoOnly.filter, 'none')

      assert.equal(monoOnly.sheet, brandOnly.sheet)

      assert.equal(monoOnly.primary, monoOnly.ink)

      assert.equal(monoOnly.sectionGap, brandOnly.sectionGap)

      assert.equal(monoOnly.nestedSheet, plain.sheet)

      for (const [activeTheme, preset, extra] of [
        [theme, '', ''],
        ...readingNames.map(name => [theme, name, readings[name]]),
        [theme, 'glass', ''],
        [brandTheme, '', branded],
        [brandTheme, 'paper', branded + paper],
        [`santi020k-mono-${scheme}`, '', branded]
      ]) {
        const reference = await read(full, activeTheme, preset)

        assert.match(reference.filter, /blur/u)

        assert.deepEqual(await read(base + extra + glass, activeTheme, preset), reference)

        assert.deepEqual(await read(glass + extra + base, activeTheme, preset), reference)
      }
    }

    const session = await page.context().newCDPSession(page)

    await session.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }]
    })

    assert.equal((await read(base + glass, 'lumen-dark', 'glass')).filter, 'none')
  } finally {
    await page.close()
  }
}
