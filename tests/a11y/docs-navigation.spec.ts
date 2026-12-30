import { createRequire } from 'node:module'

import { expect, type Page, test } from '@playwright/test'

import { chartGuides } from '../../apps/docs/src/data/chart-guides.js'
import { chartTopics } from '../../apps/docs/src/data/chart-topics.js'
import { mcpGuideTopics } from '../../apps/docs/src/data/mcp-guides.js'
import { nativeGuideTopics } from '../../apps/docs/src/data/native-guide-topics.js'
import { reactHookGuides } from '../../apps/docs/src/data/react-hooks.js'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

const expectNoOverflow = async (page: Page): Promise<void> => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
}

test('a slow navigation announces loading only while waiting for the next page', async ({ page }) => {
  await page.goto('/docs/components/button')
  const indicator = page.locator('.docs-loading')
  await expect(indicator.locator('[data-slot="dot-status"]')).toHaveCount(0)
  let release = (): void => undefined
  const waiting = new Promise<void>(resolve => {
    release = resolve
  })
  await page.route('**/docs/components/card', async route => {
    await waiting
    await route.continue()
  })
  try {
    await page
      .locator('a[href="/docs/components/card"]')
      .first()
      .evaluate((link: HTMLAnchorElement) => {
        link.click()
      })
    await expect(indicator.getByRole('status')).toHaveText('Loading page')
  } finally {
    release()
  }
  await expect(page).toHaveURL(/\/docs\/components\/card\/?$/u)
  await expect(indicator).toBeHidden()
})

test('keyboard selection highlights the inactive example without changing its source', async ({ page }) => {
  await page.goto('/docs/components/button')
  const example = page.locator('[data-framework-example="code-button"]')
  const tabs = example.getByRole('tablist', { name: 'Framework', exact: true })
  const source = example.locator('.framework-example__code-tabs [role="tabpanel"]').nth(1).locator('pre code')
  await expect(source).toHaveAttribute('data-code-plain', '')
  const plain = await source.textContent()
  await tabs.getByRole('tab', { name: 'Astro', exact: true }).press('ArrowRight')
  await expect(tabs.getByRole('tab', { name: 'React', exact: true })).toBeFocused()
  await expect(source.locator('span').first()).toBeAttached()
  expect(await source.textContent()).toBe(plain)
  await page.reload()
  await expect(tabs.getByRole('tab', { name: 'React', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(source.locator('span').first()).toBeAttached()
  expect(await source.textContent()).toBe(plain)
})

test('reading progress stays continuous in the Dots theme', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-theme', 'dots-dark')
  })
  await page.goto('/docs/whats-new/v7', { waitUntil: 'domcontentloaded' })
  const progress = page.locator('.docs-site-header').getByRole('progressbar')
  await expect(progress).toHaveAttribute('data-ui-scroll-progress-target', 'docs-main-content')
  await expect(progress).toHaveCSS('mask-image', 'none')
  await page.keyboard.press('PageDown')
  await expect.poll(async () => Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThan(0)
})

test('the GitHub link keeps a visible icon when its text label is hidden', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 820 })
  await page.goto('/docs/whats-new/v7', { waitUntil: 'domcontentloaded' })
  const link = page.locator('[data-site-header]').getByRole('link', { name: 'Lumen on GitHub', exact: true })
  await expect(link.locator('.docs-header-github__label')).toBeHidden()
  await expect(link.locator('[aria-hidden="true"] svg')).toBeVisible()
  await link.focus()
  await expect(link).toBeFocused()
})

// 1200px is the widest layout with the collapsed page bar; wider screens use the contents rail.
for (const width of [390, 1024, 1200]) {
  for (const theme of ['lumen-light', 'lumen-dark']) {
    test(`section navigation groups its arrow with the section label at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.addInitScript(value => {
        localStorage.setItem('lumen-theme', value)
      }, theme)
      await page.goto('/docs/components/box-plot')
      const summary = page.locator('[data-docs-page-navigation] summary')
      const disclosure = page.locator('[data-docs-page-navigation] details')
      for (const open of [false, true]) {
        if (open) await summary.press('Enter')
        await expect(disclosure).toHaveJSProperty('open', open)
        await expect
          .poll(async () =>
            summary.evaluate(element => {
              const background = getComputedStyle(element, '::before')
              const arrow = element.querySelector('.docs-page-navigation__chevron')
              const bounds = element.getBoundingClientRect()
              const current = element.querySelector('[data-docs-page-current]')
              if (!current || !arrow) throw new Error('Missing section label or arrow')
              const arrowBounds = arrow.getBoundingClientRect()
              const gap = arrowBounds.left - current.getBoundingClientRect().right
              return {
                backgroundHidden: background.content === 'none',
                arrowFollowsLabel: gap >= 8 && gap <= 12,
                arrowCentered: Math.abs(arrowBounds.y + arrowBounds.height / 2 - bounds.y - bounds.height / 2) < 1,
                touchTarget: bounds.height >= 44
              }
            })
          )
          .toEqual({ backgroundHidden: true, arrowFollowsLabel: true, arrowCentered: true, touchTarget: true })
      }
      await summary.press('Escape')
      await expect(disclosure).toHaveJSProperty('open', false)
      await expect(summary).toBeFocused()
      await expectNoOverflow(page)
    })
  }

  test(`visual chart directory supports discovery at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/docs/web/data-visualization')
    const cards = page.locator('[data-chart-tile]:visible')
    await expect(cards).toHaveCount(chartGuides.length)
    await expect(page.locator('[data-chart-count]')).toHaveText(`${chartGuides.length} chart guides`)
    for (const guide of chartGuides) {
      const card = page.locator(`#${guide.slug}-usage`)
      const link = card.getByRole('link', { name: guide.name, exact: true })
      await expect(link).toHaveAttribute('href', `/docs/components/${guide.slug}`)
      await expect(link.locator('svg')).toBeAttached()
      await expect(card.locator('.chart-tile-preview').locator('figure, .ui-sparkline').first()).toBeVisible()
    }
    const dotPreview = page.locator('#dot-chart-usage [data-slot="dot-chart-plot"]')
    await expect(dotPreview.locator('canvas')).toBeVisible()
    await expect(dotPreview.locator('[data-slot="dot-chart-groups"] > li')).toHaveCount(4)
    await page.getByLabel('Search charts', { exact: true }).fill('trend')
    for (const name of ['LineChart', 'RangeChart', 'Sparkline']) {
      await expect(cards.getByRole('link', { name, exact: true })).toBeVisible()
    }
    await page.getByLabel('Search charts', { exact: true }).fill('distribution')
    await expect(cards).toHaveCount(2)
    await expect(cards).toContainText(['Histogram', 'BoxPlot'])
    await page.getByLabel('Search charts', { exact: true }).fill('unavailable-chart')
    await expect(cards).toHaveCount(0)
    await expect(page.locator('[data-chart-empty]')).toBeVisible()
    await page.getByLabel('Search charts', { exact: true }).fill('')
    await page.getByRole('combobox', { name: 'Your question', exact: true }).click()
    await page.getByRole('option', { name: 'Trend', exact: true }).click()
    await expect(cards).toHaveCount(3)
    await expectNoOverflow(page)
    await cards.getByRole('link', { name: 'LineChart', exact: true }).click()
    await expect(page).toHaveURL(/\/docs\/components\/line-chart$/)
  })

  test(`section navigation keeps headings visible and focused at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    for (const route of [
      '/docs/components/box-plot',
      '/docs/frameworks/react/hooks/use-dialog',
      '/docs/mcp/reference',
      '/docs/migrations/v3-to-v4',
      '/docs/react-native/hooks'
    ]) {
      await page.goto(route)
      const summary = page.locator('[data-docs-page-navigation] summary')
      await summary.press('Enter')
      const navigation = page.getByRole('navigation', { name: 'On this page', exact: true })
      await expect(navigation).toBeVisible()
      await navigation.getByRole('link').last().press('Escape')
      await expect(navigation).toBeHidden()
      await expect(summary).toBeFocused()
      await summary.press('Enter')
      const destination = navigation.getByRole('link').last()
      const href = await destination.getAttribute('href')
      if (!href) throw new Error(`Missing section destination on ${route}`)
      await destination.press('Enter')
      await expect(navigation).toBeHidden()
      const heading = page.locator(`[id="${href.slice(1)}"]`)
      await expect(heading).toBeFocused()
      await expect
        .poll(async () =>
          heading.evaluate(element => {
            const bottom = Math.max(
              ...Array.from(document.querySelectorAll('.docs-site-header, .docs-mobile-navigation-bar')).map(
                header => header.getBoundingClientRect().bottom
              )
            )
            return element.getBoundingClientRect().top >= bottom - 1
          })
        )
        .toBe(true)
      await expectNoOverflow(page)
    }
  })
}

for (const width of [320, 360]) {
  test(`migration instructions stay inside the upgrade card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    await page.goto('/docs/migrations')
    const card = page.getByRole('region', { name: 'Lumen 6 → Lumen 7' })
    await expect(card.getByRole('link', { name: 'Read the v6 → v7 guide' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    // The page clips horizontal overflow. Only the command block may scroll inside the card.
    expect(await card.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await expectNoOverflow(page)
  })
}

for (const width of [320, 390, 626, 1200]) {
  test(`section navigation aligns its chevron and truncates long labels at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/docs/components/box-plot')
    const summary = page.locator('[data-docs-page-navigation] summary')
    const current = page.locator('[data-docs-page-current]')
    // Exercise a long heading without depending on the page's current scroll position.
    await current.evaluate(element => {
      element.textContent = 'Help improve DeviceFrame and its responsive previews'
    })
    const chevron = summary.locator('.docs-page-navigation__chevron')
    const summaryBounds = await summary.boundingBox()
    const chevronBounds = await chevron.boundingBox()
    const currentBounds = await current.boundingBox()
    if (!summaryBounds || !chevronBounds || !currentBounds) throw new Error('Missing section navigation layout')
    expect(summaryBounds.height).toBeGreaterThanOrEqual(44)
    expect(
      Math.abs(chevronBounds.y + chevronBounds.height / 2 - summaryBounds.y - summaryBounds.height / 2)
    ).toBeLessThan(1)
    expect(chevronBounds.x - currentBounds.x - currentBounds.width).toBeGreaterThanOrEqual(8)
    await expectNoOverflow(page)
    await summary.press('Enter')
    const navigation = page.getByRole('navigation', { name: 'On this page', exact: true })
    await expect(navigation).toBeVisible()
    await navigation.getByRole('link').last().press('Escape')
    await expect(navigation).toBeHidden()
    await expect(summary).toBeFocused()
  })
}

for (const guide of chartGuides) {
  test(`${guide.name} has a live example, collapsed copyable code, data guidance, and API`, async ({ page }) => {
    await page.goto(`/docs/components/${guide.slug}`)
    const preview = page.locator('[data-playground-preview]').first()
    await expect(preview.locator('figure, .ui-sparkline').first()).toBeVisible()
    const code = page.locator('.framework-example__code').first()
    await expect(code).not.toHaveAttribute('open')
    await code.locator('summary').press('Enter')
    const tabs = code.getByRole('tablist', { name: 'Framework', exact: true })
    for (const name of ['Astro', 'React', 'Elements']) {
      await tabs.getByRole('tab', { name, exact: true }).click()
      await expect(code.getByRole('tabpanel').filter({ visible: true })).toContainText(guide.name)
      await expect(
        code.getByRole('button', { name: 'Copy code to clipboard', exact: true }).filter({ visible: true })
      ).toBeVisible()
    }
    await code.locator('summary').press('Space')
    await expect(tabs).toBeHidden()
    for (const id of ['chart-reading-title', 'chart-data-title', 'chart-pitfalls-title', 'api-title']) {
      await expect(page.locator(`[id="${id}"]`)).toBeAttached()
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await expectNoOverflow(page)
  })
}

test('all new guides have unique metadata, canonical URLs, and structured breadcrumbs', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/docs/frameworks/react/hooks')
  const hookLinks = await page
    .locator('.hook-catalog__link')
    .evaluateAll(links => links.map(link => link.getAttribute('href') ?? ''))
  expect(hookLinks.sort()).toEqual(reactHookGuides.map(hook => hook.href).sort())
  const routes = [
    ...chartTopics.slice(1),
    ...mcpGuideTopics.slice(1),
    ...nativeGuideTopics,
    ...reactHookGuides,
    { href: '/docs/frameworks/react/hooks' }
  ]
  const titles = new Set<string>()
  for (const { href } of routes) {
    const response = await page.goto(href)
    expect(response?.status(), href).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    const title = await page.title()
    expect(titles.has(title), title).toBe(false)
    titles.add(title)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://lumen.santi020k.com${href}`)
    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description?.length, href).toBeGreaterThan(30)
    const metadata = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(metadata.join(' '), href).toContain('BreadcrumbList')
    expect(metadata.join(' '), href).not.toContain('https://lumen.santi020k.com/docs/frameworks"')
    await expectNoOverflow(page)
  }
})

test('older section links arrive at the focused documentation', async ({ page, baseURL }) => {
  for (const [oldPath, newPath] of [
    ['/docs/web/data-visualization#calendar-heatmap-usage', '/docs/components/calendar-heatmap'],
    ['/docs/web/data-visualization#chart-gallery', '/docs/web/data-visualization/gallery'],
    ['/docs/react-native#installation', '/docs/react-native/installation'],
    ['/docs/apple#theme', '/docs/apple/theming'],
    ['/docs/android#ai-usage', '/docs/android/ai'],
    ['/docs/mcp#tools-title', '/docs/mcp/reference#tools-title'],
    ['/docs/mcp#setup-title', '/docs/mcp/clients#setup-title']
  ] as const) {
    await page.goto(oldPath)
    await expect(page).toHaveURL(new URL(newPath, baseURL).href)
  }
  await page.goto('/docs/frameworks/react#useDialog')
  await expect(page.locator('a#useDialog')).toHaveAttribute('href', '/docs/frameworks/react/hooks/use-dialog')
})

test('split guide links remain usable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const [path, selector, href] of [
    ['/docs/web/data-visualization#chart-setup', '#chart-setup', '/docs/web/data-visualization/setup'],
    ['/docs/frameworks/react#useDialog', '#useDialog', '/docs/frameworks/react/hooks/use-dialog'],
    ['/docs/react-native#installation', '#installation', '/docs/react-native/installation'],
    ['/docs/mcp#tools-title', '#tools-title', '/docs/mcp/reference#tools-title']
  ] as const) {
    await page.goto(path)
    await expect(page.locator(`${selector}[href], ${selector} a`).first()).toHaveAttribute('href', href)
  }
  await context.close()
})

test('component customization exposes one named landmark for its reference table', async ({ page }) => {
  for (const [slug, name] of [
    ['box-plot', 'BoxPlot'],
    ['button', 'Button']
  ] as const) {
    await page.goto(`/docs/components/${slug}`)
    const region = page.getByRole('region', { name: `Customize ${name}`, exact: true })

    await expect(region).toHaveCount(1)
    await expect(region).toBeVisible()
    await expect(region.getByRole('table', { name: `Customize ${name}`, exact: true })).toHaveCount(1)
  }
})

test('hook references expose one Options landmark with or without a table', async ({ page }) => {
  for (const hook of ['use-dialog', 'use-toast']) {
    await page.goto(`/docs/frameworks/react/hooks/${hook}`)
    const options = page.getByRole('region', { name: 'Options', exact: true })

    await expect(options).toHaveCount(1)
    await expect(options).toBeVisible()
    await expect(options.getByRole('table', { name: 'Options', exact: true })).toHaveCount(hook === 'use-toast' ? 0 : 1)
  }
})

for (const theme of ['lumen-light', 'lumen-dark', 'santi020k-light', 'santi020k-dark']) {
  for (const route of [
    '/docs/web/data-visualization',
    '/docs/components/box-plot',
    '/docs/frameworks/react/hooks',
    '/docs/react-native',
    '/docs/mcp/clients',
    '/docs/web/data-visualization/data',
    '/docs/web/data-visualization/accessibility',
    '/docs/migrations/v4-to-v5',
    '/docs/web'
  ]) {
    test(`visual guides remain accessible in ${theme} on ${route}`, async ({ page }) => {
      await page.addInitScript(value => {
        localStorage.setItem('lumen-theme', value)
      }, theme)
      await page.goto(route)
      if (route === '/docs/components/box-plot') {
        await page.locator('.framework-example__code > summary').press('Enter')
        await expect(page.locator('.framework-example__code')).toHaveJSProperty('open', true)

        // Scrolling to the code can trigger the preview's intersection-driven fade. Audit the fully visible chart.
        const preview = page.locator('.framework-example__preview').filter({ has: page.locator('.ui-box-plot') })
        await preview.evaluate(
          element =>
            new Promise<void>(resolve => {
              const observer = new IntersectionObserver(() => {
                observer.disconnect()
                resolve()
              })

              observer.observe(element)
            })
        )
        await expect(preview).toHaveCSS('opacity', '1')
      }

      await page.addScriptTag({ path: axePath })
      const report: unknown = await page.evaluate('axe.run(".docs-content")')
      expect(report, route).toMatchObject({ violations: [] })
    })
  }
}

test('wide screens list every section in the contents rail and track the reading position', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/docs/components/box-plot')

  const rail = page.locator('[data-docs-page-rail]').getByRole('navigation', { name: 'On this page', exact: true })

  await expect(rail).toBeVisible()
  await expect(page.locator('[data-docs-page-bar]')).toBeHidden()

  const links = rail.getByRole('link')

  expect(await links.count()).toBeGreaterThanOrEqual(3)
  await expect(links.first()).toHaveAttribute('aria-current', 'location')

  const destination = links.last()
  const href = await destination.getAttribute('href')

  if (!href) throw new Error('Missing rail destination')

  await destination.click()
  await expect(page.locator(`[id="${href.slice(1)}"]`)).toBeFocused()
  await expect(destination).toHaveAttribute('aria-current', 'location')
  await expectNoOverflow(page)
})
