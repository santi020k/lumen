// cspell:words spinbutton
import { expect, type Page, test } from '@playwright/test'

import { astroThemesUrl, starterSetupCommands } from '../../examples/astro-starter/src/lib/setup.js'
import {
  defaultStarterTheme,
  starterModeKey,
  starterThemeGalleryPreviewCount,
  starterThemes
} from '../../examples/astro-starter/src/scripts/themes.js'

const starterRoutes = [
  '',
  '/ecommerce',
  '/dashboard',
  '/portfolio',
  '/blog',
  '/blog/start-with-the-page-you-need',
  '/blog/accessible-defaults',
  '/blog/write-posts-in-markdown',
  '/blog/theme-with-semantic-tokens',
  '/blog/a-design-process-that-fits-on-one-page'
]

test('starter offers npm and pnpm setup without requiring a ZIP download', async ({ page }) => {
  await page.goto('/starters/astro')
  await page.getByRole('link', { name: 'Use this starter', exact: true }).first().click()
  await expect(page).toHaveURL(/#get-started$/u)

  const setup = page.locator('#get-started')

  await expect(setup.getByRole('link', { name: 'View on Astro Themes' })).toHaveAttribute('href', astroThemesUrl)
  await expect(setup.getByRole('link', { name: 'Download ZIP instead' })).toHaveAttribute(
    'href',
    'https://lumen.santi020k.com/downloads/lumen-astro-starter.zip'
  )

  for (const command of starterSetupCommands) {
    await setup.getByRole('tab', { name: command.label, exact: true }).click()
    await expect(setup.getByRole('tabpanel')).toContainText(command.code.split('\n')[0] ?? '')
    await expect(setup.getByRole('tabpanel')).toContainText('cd my-lumen-site')
    await expect(setup.getByRole('button', { name: 'Copy starter setup commands', exact: true })).toBeVisible()
  }
})

test('starter download and docs links have distinct phone touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/starters/astro')
  const links = page.locator('.starter-landing-closing-run a')
  await expect(links).toHaveCount(2)
  for (const link of await links.all()) {
    await expect(link).toBeVisible()
    expect(await link.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44)
  }
})

test.describe('static starter', () => {
  test.use({ javaScriptEnabled: false })

  test('renders its default theme and working template links without JavaScript', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/starters/astro')
    await expect(page.getByRole('navigation', { name: 'Template previews' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-starter-family', defaultStarterTheme.value)
    await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'example-harbor')
    await expect(page.locator('[data-starter-step]:visible')).toHaveCount(0)
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page.locator('main a[href="/starters/astro/dashboard"]').first()).toBeVisible()
  })
})

test('the mobile header reserves its collapsed height and recovers if scripts fail', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/*.js', route => route.abort())
  await page.goto('/starters/astro', { waitUntil: 'domcontentloaded' })

  const navigation = page.getByRole('navigation', { name: 'Template previews', includeHidden: true })
  await expect(navigation).toBeHidden()
  await expect(navigation).toBeVisible()
})

test('Dots preview and motion pause follow keyboard users across templates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-starter-family', 'harbor')
  await expect(page.locator('.starter-beacon')).toHaveCount(0)
  await page.getByRole('button', { name: 'Try Dots' }).press('Enter')
  await expect(page.locator('.starter-beacon canvas')).toBeVisible()
  const pause = page.getByRole('button', { name: 'Pause motion' })
  await pause.press('Space')
  await expect(root).toHaveAttribute('data-ui-motion', 'reduce')

  for (const [route, selector] of [
    ['dashboard', '[data-slot="dot-counter"]'],
    ['portfolio', '[data-curve="both"]'],
    ['blog', '[data-slot="dot-poster"]'],
    ['blog/start-with-the-page-you-need', '[data-slot="dot-reading-progress"]'],
    ['ecommerce', '[data-slot="dot-burst"]']
  ] as const) {
    await page.goto(`/starters/astro/${route}`)
    await expect(root).toHaveAttribute('data-starter-family', 'dots')
    await expect(root).toHaveAttribute('data-ui-motion', 'reduce')
    await expect(page.locator(`${selector}:visible`).first()).toBeVisible()
  }

  await page.goto('/starters/astro')
  await pause.press('Space')
  await page.getByRole('button', { name: 'Try Harbor' }).press('Enter')
  await expect(root).toHaveAttribute('data-starter-family', 'harbor')
  await expect(page.locator('.starter-beacon')).toBeHidden()
})

test('Dots pairs motion with readable data and keeps the visitor’s palette', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/starters/astro')
  await page.getByRole('button', { name: 'Try Dots' }).click()
  const brand = () => page.locator('html').evaluate(root => getComputedStyle(root).getPropertyValue('--brand'))
  const selected = await brand()
  await expect(page.locator('.starter-tide path').first()).toHaveCSS('animation-name', 'none')
  await page.goto('/starters/astro/dashboard')
  const card = page.locator('[data-starter-revenue]:visible')
  await expect(card).toHaveCount(1)
  await expect(card.getByRole('heading', { name: 'Revenue flow' })).toBeVisible()
  await page.locator('#starter-period-trigger').click()
  await page.getByRole('option', { name: 'Last 7 days' }).click()
  await expect(card).toContainText('Last 7 days')
  await expect(card.locator('[data-slot="dot-chart"]')).toBeVisible()
  expect(await brand()).toBe(selected)
  await page.goto('/starters/astro/portfolio')
  const project = page.locator('.starter-folio-project-link').first()
  await project.focus()
  await expect(project).toBeFocused()
  await expect(page.locator('[data-project-dissolve]').first()).toHaveAttribute('data-phase', /[0-9]+/u)
  await page.goto('/starters/astro/blog')
  await expect(page.locator('.starter-cover-field')).toHaveCount(1)
  await expect(page.locator('.starter-cover-poster').first()).toHaveAttribute('data-seed', /start-with-the-page/u)
  await page.goto('/starters/astro/ecommerce')
  await page.getByRole('button', { name: 'Add to bag' }).first().click()
  await expect(page.locator('[data-store-bag-dots] [data-dot-word]')).toHaveText('1')
  expect(await brand()).toBe(selected)
})

test('the Dots storefront hero shows the solid lamp without dot overlays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    localStorage.setItem('lumen-starter-family', 'dots')
  })
  await page.goto('/starters/astro/ecommerce')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'dots')
  const stage = page.locator('[data-store-stage]')
  await expect(stage.locator('[data-slot="dot-morph"]')).toHaveCount(0)
  const lamp = stage.getByRole('img', { name: 'Illustration of the arc table lamp' })
  await expect(lamp).toBeVisible()
  await expect(lamp.locator('.starter-art-object')).toHaveCSS('opacity', '1')
  await expect(lamp.locator('#starter-arc-glass')).toHaveCount(1)
  await expect(lamp.locator('.starter-art-body')).toHaveCSS('fill', /#starter-arc-glass/u)
})

test('cycling the illustrated preview wraps and updates the header and gallery', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/starters/astro')
  const caption = page.locator('[data-starter-preview-caption]')
  await expect(caption).toHaveText('Harbor · Light')
  await page.getByRole('button', { name: 'Next theme' }).click()
  await expect(caption).toHaveText('Lumen · Light')
  await expect(page.locator('html')).not.toHaveAttribute('data-lumen-preset')
  await expect(page.locator('#starter-theme-trigger')).toContainText('Lumen')
  await expect(page.getByRole('radio', { name: 'Lumen', exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Previous theme' }).click()
  await expect(caption).toHaveText('Harbor · Light')
})

test('a family choice follows the OS until overridden and resumes when modes match', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('/starters/astro')
  const html = page.locator('html')
  const storedMode = () => page.evaluate(key => localStorage.getItem(key), starterModeKey)
  await page.getByRole('radio', { name: 'Santi020k Mono' }).check()
  await expect(html).toHaveAttribute('data-theme', 'santi020k-mono-light')
  expect(await storedMode()).toBeNull()

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(html).toHaveAttribute('data-theme', 'santi020k-mono-dark')
  await expect(html).toHaveAttribute('data-lumen-scheme', 'dark')
  await expect(page.locator('[data-starter-preview-caption]')).toHaveText('Santi020k Mono · Dark')
  await expect(page.locator('[data-starter-theme-gallery] [data-starter-theme-root="santi020k"]')).toHaveAttribute(
    'data-theme',
    'santi020k-dark'
  )
  await page.getByRole('button', { name: 'Switch to light mode' }).click()
  await expect(html).toHaveAttribute('data-theme', 'santi020k-mono-light')
  expect(await storedMode()).toBe('light')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'santi020k-mono-light')

  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(html).toHaveAttribute('data-theme', 'santi020k-mono-dark')
  expect(await storedMode()).toBeNull()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(html).toHaveAttribute('data-theme', 'santi020k-mono-light')
})

test('starter keeps appearance across templates and supports keyboard theme selection', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/starters/astro')
  await expect(page.locator('#starter-theme-trigger')).toBeVisible()
  await page.locator('#starter-theme-trigger').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'classic')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('navigation', { name: 'Template previews' }).getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'classic')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-dark')
  await expect(page.locator('#starter-theme-trigger')).toContainText('Lumen Classic')
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toHaveAttribute('aria-pressed', 'true')
})

test('theme picker previews preserve accessible names and keyboard typeahead', async ({ page }) => {
  await page.goto('/starters/astro')
  await expect(page.locator('#starter-theme-trigger')).toBeVisible()
  await page.locator('#starter-theme-trigger').focus()
  await page.keyboard.press('Enter')

  for (const theme of starterThemes) {
    const option = page.getByRole('option', { name: theme.label, exact: true })

    await expect(option).toHaveAttribute('aria-description', theme.description)
    await expect(option.locator('.starter-theme-preview')).toHaveAttribute('aria-hidden', 'true')
    if (theme.root !== 'lumen') {
      const mode = await page.locator('html').getAttribute('data-lumen-scheme')
      await expect(option.locator('.starter-theme-preview')).toHaveAttribute('data-theme', `${theme.root}-${mode}`)
    }
    await expect(option).toHaveText(theme.label)
  }

  await page.keyboard.press('p')
  await expect(page.getByRole('option', { name: 'Paper', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'paper')
  await expect(page.locator('#starter-theme-trigger')).toContainText('Paper')
})

test('rapid theme and mode changes keep the last choice and clean up the transition', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await page.goto('/starters/astro')
  await expect(page.locator('#starter-theme-trigger')).toBeVisible()

  await page.evaluate(() => {
    const select = document.querySelector<HTMLSelectElement>('#starter-theme')
    const mode = document.querySelector<HTMLButtonElement>('[data-starter-mode]')

    if (!select || !mode) throw new Error('Missing starter appearance controls')

    select.value = 'paper'
    select.dispatchEvent(new Event('change'))
    mode.click()
    select.value = 'harbor'
    select.dispatchEvent(new Event('change'))
  })

  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'example-harbor')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-scheme', 'dark')
  await expect(page.locator('html')).not.toHaveAttribute('data-starter-theme-transition')
  await expect(page.locator('#starter-theme-trigger')).toContainText('Harbor')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'example-harbor')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-scheme', 'dark')
})

test('reduced motion disables route snapshots and applies appearance without a transition', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('/starters/astro')
  await page.locator('#starter-theme-trigger').click()
  await page.getByRole('option', { name: 'Paper', exact: true }).click()
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'paper')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-scheme', 'dark')
  await expect(page.locator('html')).not.toHaveAttribute('data-starter-theme-transition')
  await expect(page.locator('html')).not.toHaveAttribute('data-ui-route-motion')
  expect(await page.locator('.starter-main').evaluate(element => getComputedStyle(element).viewTransitionName)).toBe(
    'none'
  )
})

test('theme changes still work without the View Transition API', async ({ page }) => {
  await page.goto('/starters/astro')
  await page.evaluate(() => {
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: undefined })
  })
  await page.locator('#starter-theme-trigger').click()
  await page.getByRole('option', { name: 'Paper', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'paper')
  await expect(page.locator('#starter-theme-trigger')).toContainText('Paper')
  await expect(page.locator('html')).not.toHaveAttribute('data-starter-theme-transition')
})

test('starter cart restores quantities and totals and returns to an empty state', async ({ page }) => {
  await page.goto('/starters/astro/ecommerce')
  await expect(page.getByRole('button', { name: 'Preview checkout' })).toBeDisabled()
  await page.getByRole('button', { name: 'Add to bag' }).first().click()
  await page.getByRole('button', { name: 'Add to bag' }).first().click()
  await expect(page.locator('[data-cart-total]')).toContainText('$178.00')
  await page.reload()
  await expect(page.locator('[data-cart-total]')).toContainText('$178.00')
  await page.getByRole('button', { name: 'Preview checkout' }).click()
  await expect(page.locator('[data-cart-status]')).toContainText('No order has been placed')
  await page.locator('[data-remove-product]').first().click()
  await expect(page.locator('[data-cart-total]')).toContainText('$0.00')
  await expect(page.locator('[data-cart-empty]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Preview checkout' })).toBeDisabled()
})

test('starter cart quantity fields update totals and stay within bounds', async ({ page }) => {
  await page.goto('/starters/astro/ecommerce')
  await page.getByRole('button', { name: 'Add to bag' }).first().click()
  const quantity = page.getByRole('spinbutton', { name: 'Quantity, Arc table lamp' })
  await quantity.fill('3')
  await quantity.press('Tab')
  await expect(page.locator('[data-cart-total]')).toContainText('$267.00')
  await expect(page.locator('[data-cart-count]')).toHaveText('3')
  await quantity.fill('150')
  await quantity.press('Tab')
  await expect(quantity).toHaveValue('99')
  await expect(page.locator('[data-cart-status]')).toContainText('up to 99')
  await expect(page.locator('[data-cart-total]')).toContainText('$8,811.00')
  await quantity.fill('')
  await quantity.press('Tab')
  await expect(quantity).toHaveValue('99')
  await expect(page.locator('[data-cart-status]')).toContainText('Enter a quantity from 1 to 99')
  await page.getByRole('button', { name: 'Remove Arc table lamp' }).click()
  await expect(page.locator('[data-cart-empty]')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Browse the collection' })).toBeFocused()
})

test('starter cart ignores invalid stored quantities and bounds additions', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-starter-cart', JSON.stringify({ arc: 99, form: -1, column: 100, still: '2' }))
  })
  await page.goto('/starters/astro/ecommerce')
  await expect(page.locator('[data-cart-row]:visible')).toHaveCount(1)
  await expect(page.locator('[data-cart-total]')).toContainText('$8,811.00')
  await page.getByRole('button', { name: 'Add to bag' }).first().click()
  await expect(page.locator('[data-cart-status]')).toContainText('up to 99')
  await expect(page.locator('[data-cart-total]')).toContainText('$8,811.00')
})

test('starter cart recovers from malformed storage', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-starter-cart', 'invalid JSON')
  })
  await page.goto('/starters/astro/ecommerce')
  await expect(page.locator('[data-cart-empty]')).toBeVisible()
  await page.getByRole('button', { name: 'Add to bag' }).first().click()
  await expect(page.locator('[data-cart-total]')).toContainText('$89.00')
})

test('dashboard periods and portfolio categories update the visible content', async ({ page }) => {
  await page.goto('/starters/astro/dashboard')
  await page.locator('#starter-period-trigger').click()
  await page.getByRole('option', { name: 'Last 7 days', exact: true }).click()
  await expect(page.locator('[data-period-panel="7"]')).toBeVisible()
  await expect(page.locator('[data-period-panel="30"]')).toBeHidden()
  await expect(page.locator('[data-period-panel="7"]')).toContainText('$4,820')
  await page.locator('#starter-order-status-trigger').click()
  await page.getByRole('option', { name: 'Shipped', exact: true }).click()
  await expect(page.locator('[data-order-status]:visible')).toHaveCount(1)
  await expect(page.locator('[data-order-status="Shipped"]')).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute('data-numeric', 'true')
  await expect(page.locator('[data-order-status="Shipped"] td[data-numeric="true"]')).toBeVisible()
  await page.getByRole('navigation', { name: 'Template previews' }).getByRole('link', { name: 'Portfolio' }).click()
  await page.waitForLoadState('load')
  await expect(page.locator('[data-starter-share]')).toHaveAttribute('data-copy-value', /.+/)
  const projectFilters = page.getByRole('group', { name: 'Filter projects' })
  await projectFilters.getByRole('radio', { name: 'Product', exact: true }).check()
  await expect(page.locator('[data-project-category]:visible')).toHaveCount(2)
  await expect(page.locator('[data-project-status]')).toContainText('Showing 2 product')
  await page.keyboard.press('ArrowRight')
  await expect(projectFilters.getByRole('radio', { name: 'Editorial', exact: true })).toBeChecked()
  await expect(page.locator('[data-project-category]:visible')).toHaveCount(1)
  await expect(page.locator('[data-project-status]')).toContainText('Showing 1 editorial')
  await projectFilters.getByRole('radio', { name: 'All', exact: true }).check()
  await expect(page.locator('[data-project-category]:visible')).toHaveCount(4)
})

test('the starter keeps Lumen colors and the Dots texture when switching modes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await page.goto('/starters/astro')
  await page.locator('#starter-theme-trigger').click()
  await page.getByRole('option', { name: 'Dots', exact: true }).click()
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-lumen-preset', 'dots')
  await expect(root).toHaveCSS('--canvas', '240 20% 98%')
  await expect(root).toHaveCSS('--brand', '250 72% 52%')
  await expect(root).toHaveCSS('--brand-solid', '240 16% 12%')
  await expect(page.locator('body')).toHaveCSS('background-image', /radial-gradient/u)
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(root).toHaveAttribute('data-lumen-preset', 'dots')
  await expect(root).toHaveCSS('--canvas', '240 12% 7%')
  await expect(root).toHaveCSS('--brand', '250 100% 80%')
  await expect(root).toHaveCSS('--brand-solid', '240 12% 96%')
})

test('starter copy counts the themes the picker offers', async ({ page }) => {
  await page.goto('/starters/astro')
  await page.locator('#starter-theme-trigger').click()
  await expect(page.getByRole('option')).toHaveCount(starterThemes.length)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('contentinfo')).toContainText(`${starterThemes.length} themes`)
})

test('starter blog lists posts, opens a post, and publishes a feed', async ({ page, request }) => {
  await page.goto('/starters/astro/blog')
  await expect(page.locator('main h1')).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Template previews' }).getByRole('link', { name: 'Blog' })
  ).toHaveAttribute('aria-current', 'page')
  await page.locator('main a[href="/starters/astro/blog/start-with-the-page-you-need"]').first().click()
  await expect(page).toHaveURL(/\/starters\/astro\/blog\/start-with-the-page-you-need$/u)
  await expect(page.locator('main h1')).toHaveText('Start with the page you need')
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  const share = page.getByRole('group', { name: 'Share this post' })
  await expect(share.getByRole('button', { name: 'Copy link' })).toBeVisible()
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  const email = await share.getByRole('link', { name: 'Email' }).getAttribute('href')
  expect(new URL(email ?? '').searchParams.get('body')).toBe(canonical)
  const feed = await request.get('/starters/astro/rss.xml')
  expect(feed.ok()).toBe(true)
  // The route answers with application/rss+xml, but a static build keeps only the body, so the static
  // host picks the type from the .xml extension (astro preview sends text/xml). Accept any XML type and
  // check that the body is the RSS 2.0 feed.
  expect(feed.headers()['content-type']).toMatch(/^(?:application\/rss\+xml|application\/xml|text\/xml)\b/u)
  const body = await feed.text()
  expect(body).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<rss version="2\.0"/u)
  expect(body).toContain('<channel>')
  expect(body).toContain('/starters/astro/blog/start-with-the-page-you-need</link>')
})

test('landing theme gallery and header picker stay in sync', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/starters/astro')
  const gallery = page.getByRole('group', { name: 'Theme family' })
  const more = page.getByRole('button', { name: `Show all ${starterThemes.length} themes` })
  // Collapsed, the gallery keeps the preview count and always includes the chosen family.
  await expect(gallery.getByRole('radio')).toHaveCount(starterThemeGalleryPreviewCount)
  await expect(gallery.getByRole('radio', { name: 'Harbor' })).toBeChecked()
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.click()
  await expect(page.getByRole('button', { name: 'Show fewer themes' })).toHaveAttribute('aria-expanded', 'true')
  await expect(gallery.getByRole('radio')).toHaveCount(starterThemes.length)
  await gallery.getByRole('radio', { name: 'Paper' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'paper')
  await expect(page.locator('#starter-theme-trigger')).toContainText('Paper')
  await page.locator('#starter-theme-trigger').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(gallery.getByRole('radio', { name: 'Harbor' })).toBeChecked()
  await expect(gallery.getByRole('radio', { name: 'Paper' })).not.toBeChecked()
})

test('storefront filters categories and adds from a quick view', async ({ page }) => {
  await page.goto('/starters/astro/ecommerce')
  await page
    .getByRole('group', { name: 'Filter products by category' })
    .getByRole('radio', { name: 'Lighting' })
    .check()
  await expect(page.locator('[data-product-category]:visible')).toHaveCount(2)
  await expect(page.locator('[data-store-filter-status]')).toHaveText('Showing 2 lighting pieces.')
  await page.getByRole('button', { name: 'Quick view, Arc table lamp' }).first().click()
  const quickView = page.getByRole('dialog', { name: 'Arc table lamp' })
  await expect(quickView).toBeVisible()
  await quickView.getByRole('button', { name: 'Add to bag, Arc table lamp' }).click()
  await expect(quickView.getByRole('status')).toContainText('1 in your bag')
  await quickView.getByRole('button', { name: 'View bag' }).click()
  await expect(quickView).toBeHidden()
  await expect(page.locator('#bag')).toBeFocused()
  await expect(page.locator('[data-cart-count]')).toHaveText('1')
  await expect(page.locator('[data-cart-total]')).toContainText('$89.00')
})

test('phone dashboard sections share the site menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/starters/astro/dashboard')
  const sections = page.locator('.starter-mobile-sections')
  await expect(sections).toBeHidden()
  await page.locator('[data-slot="site-header-toggle"]').click()
  await expect(sections).toBeVisible()
  await sections.getByRole('link', { name: 'Orders' }).click()
  await expect(sections).toBeHidden()
  await expect(page).toHaveURL(/#orders$/u)
})

test('phone dashboard features the selected metric and preserves all four values', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/starters/astro/dashboard')
  await page.evaluate(() => document.fonts.ready)
  const panel = page.locator('[data-period-panel]:visible')
  await expect(panel.locator('.starter-metrics')).toBeInViewport({ ratio: 1 })
  await expect(panel.locator('.starter-plot:visible')).toContainText('$18,640')
  await panel.locator('#chart-30-trigger').click()
  await page.getByRole('option', { name: 'Average order' }).click()
  await expect(panel.locator('.starter-plot:visible')).toContainText('$113.66')
  await expect(panel.locator('[data-summary]:visible')).toHaveCount(3)
  await expect(panel.locator('[data-summary="Revenue"]')).toBeVisible()
  await expect(panel.locator('[data-summary="Average order"]')).toBeHidden()
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(panel.locator('[data-summary]:visible')).toHaveCount(4)
})

test('blog tag filter narrows posts and opens from a shared link', async ({ page }) => {
  await page.goto('/starters/astro/blog')
  const filters = page.getByRole('group', { name: 'Filter posts by tag' })
  await filters.getByRole('radio', { name: 'Design', exact: true }).check()
  await expect(page.locator('[data-post-tags]:visible')).toHaveCount(3)
  await expect(page.locator('[data-post-status]')).toHaveText('Showing 3 posts tagged Design.')
  await expect(page).toHaveURL(/\?tag=Design/u)
  await page.goto('/starters/astro/blog?tag=Accessibility#posts')
  await expect(page.locator('[data-post-tags]:visible')).toHaveCount(1)
  await expect(filters.getByRole('radio', { name: 'Accessibility', exact: true })).toBeChecked()
})

test('portfolio contact form validates and confirms without sending', async ({ page }) => {
  await page.goto('/starters/astro/portfolio')
  const requests: string[] = []
  page.on('request', request => {
    if (request.method() !== 'GET') requests.push(request.url())
  })
  const send = page.getByRole('button', { name: 'Send message' })
  await send.click()
  await expect(page.locator('#contact-name')).toBeFocused()
  await expect(page.getByText('Add your name.')).toBeVisible()
  await page.locator('#contact-name').fill('Ada Rivera')
  await page.locator('#contact-email').fill('ada@example.com')
  await page.locator('#contact-message').fill('A small catalog site for a ceramics studio, ready by spring.')
  await send.click()
  await expect(page.locator('[data-contact-status]')).toContainText('Thanks, Ada. Your message is ready.')
  await expect(page.locator('[data-contact-status]')).toContainText('nothing was sent')
  expect(requests).toEqual([])
})

test('command palette opens with the shortcut, filters, switches themes, and navigates', async ({ page }) => {
  await page.goto('/starters/astro')
  await page.keyboard.press('ControlOrMeta+k')
  const palette = page.getByRole('dialog', { name: 'Search the starter' })
  await expect(palette).toBeVisible()
  const input = page.locator('#starter-command-input')
  await expect(input).toBeFocused()
  await input.fill('paper')
  await expect(page.locator('#starter-command-theme-paper')).toBeVisible()
  await expect(page.locator('#starter-command-page-dashboard')).toBeHidden()
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'paper')
  await page.locator('#starter-command-trigger').click()
  await expect(palette).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()
  await expect(page.locator('#starter-command-trigger')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+k')
  await input.fill('dashboard')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/starters\/astro\/dashboard$/u)
})

test('brand palette applies across pages, survives a reload, and resets from the command palette', async ({ page }) => {
  await page.goto('/starters/astro')
  const html = page.locator('html')
  await page.getByRole('button', { name: 'Apply to the starter' }).click()
  await expect(html).toHaveAttribute('data-lumen-palette', 'starter')
  await expect(page.locator('#starter-palette-style')).toHaveCount(1)
  await page.getByRole('navigation', { name: 'Template previews' }).getByRole('link', { name: 'Dashboard' }).click()
  await expect(html).toHaveAttribute('data-lumen-palette', 'starter')
  await page.reload()
  await expect(html).toHaveAttribute('data-lumen-palette', 'starter')
  await page.keyboard.press('ControlOrMeta+k')
  await page.locator('#starter-command-action-reset-palette').click()
  await expect(html).not.toHaveAttribute('data-lumen-palette', 'starter')
  await expect(page.locator('#starter-palette-style')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('lumen-starter-palette'))).toBeNull()
})

test('gradient previews, saved colors and portable exports agree in both modes', async ({ page }) => {
  await page.goto('/starters/astro')
  const options = page.locator('.starter-palette-controls summary', { hasText: 'Accent and gradient' })
  const gradient = page.getByRole('switch', { name: 'Gradient buttons' })
  const css = page.locator('[data-starter-palette-copy]')
  const pack = page.locator('[data-starter-palette-copy-pack]')
  // The accent and gradient settings start folded so the editor opens with one brand color.
  await expect(gradient).toBeHidden()
  await options.click()
  await gradient.check()
  await expect(css).toHaveAttribute('data-copy-value', /linear-gradient/u)
  const json: unknown = JSON.parse((await pack.getAttribute('data-copy-value')) ?? 'null')
  expect(json).toMatchObject({
    brandGradient: {
      light: { stops: [expect.any(String), expect.any(String), expect.any(String)] },
      dark: { stops: [expect.any(String), expect.any(String), expect.any(String)] }
    }
  })
  const panes = page.locator('[data-starter-palette-pane]')
  await expect(panes).toHaveCount(2)
  for (const pane of await panes.all()) await expect(pane).toHaveCSS('--ui-brand-fill', /linear-gradient/u)
  await page.getByRole('button', { name: 'Apply to the starter' }).click()
  await page.reload()
  await options.click()
  await expect(gradient).toBeChecked()
  await expect(page.locator('html')).toHaveCSS('--ui-brand-fill', /linear-gradient/u)
  await page.getByRole('switch', { name: 'Custom accent color' }).uncheck()
  await expect(gradient).toBeDisabled()
  await expect(gradient).not.toBeChecked()
  await expect(css).not.toHaveAttribute('data-copy-value', /linear-gradient/u)
  await expect(pack).not.toHaveAttribute('data-copy-value', /brandGradient/u)
  for (const pane of await panes.all()) await expect(pane).not.toHaveCSS('--ui-brand-fill', /linear-gradient/u)
})

test('a shared theme previews a page without replacing local preferences', async ({ page }) => {
  await page.goto('/starters/astro/portfolio')
  const share = page.getByRole('button', { name: 'Copy theme link' })
  await expect(share).toBeVisible()
  const original = await share.getAttribute('data-copy-value')
  await page.goto('/starters/astro/portfolio?theme=paper&mode=dark&brand=%239c4a1a&accent=%23006186&gradient=1')
  await expect(page.locator('html')).toHaveAttribute('data-starter-family', 'paper')
  await expect(page.locator('html')).toHaveAttribute('data-lumen-scheme', 'dark')
  await expect(page.locator('html')).toHaveCSS('--ui-brand-fill', /linear-gradient/u)
  await expect(share).toHaveAttribute('data-copy-value', page.url())
  await page.goto('/starters/astro/portfolio')
  await expect(share).toHaveAttribute('data-copy-value', original ?? '')
})

test('sample pricing switches between monthly and yearly prices', async ({ page }) => {
  await page.goto('/starters/astro')
  const billing = page.getByRole('group', { name: 'Billing period' })
  // Both prices are in the markup so CSS can switch them without JavaScript; check the visible one.
  const proPrice = page.locator('[data-starter-pricing-plan="pro"] .starter-pricing-amount:visible')
  await expect(proPrice).toContainText('$12')
  await billing.getByRole('radio', { name: 'Yearly' }).check()
  await expect(proPrice).toContainText('$10')
  await expect(page.locator('[data-starter-pricing-status]')).toHaveText(
    'Showing yearly prices in US dollars, with two months free.'
  )
  await billing.getByRole('radio', { name: 'Monthly' }).check()
  await expect(proPrice).toContainText('$12')
})

test('route handover marks the outgoing direction and cleans up after settling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro')
  await expect(page.locator('#starter-theme-trigger')).toBeVisible()

  const result = await page.evaluate(async () => {
    const destination = new URL('/starters/astro/dashboard', location.href).href
    const finished = Promise.resolve()
    const event = new Event('pageswap')

    Object.defineProperties(event, {
      activation: { value: { navigationType: 'push', entry: { url: destination }, from: null } },
      viewTransition: { value: { finished } }
    })
    window.dispatchEvent(event)

    const motion = document.documentElement.dataset.uiRouteMotion
    const handover = sessionStorage.getItem('lumen-starter-route-motion')

    await finished
    sessionStorage.removeItem('lumen-starter-route-motion')

    return { motion, handover, settled: !document.documentElement.hasAttribute('data-ui-route-motion') }
  })

  expect(result.motion).toBe('next')
  expect(result.handover).toContain('"motion":"next"')
  expect(result.settled).toBe(true)
  expect(await page.locator('.starter-main').evaluate(element => getComputedStyle(element).viewTransitionName)).toBe(
    'starter-motion-main'
  )
})

test('view transition names stay unique on every template', async ({ page }) => {
  for (const route of ['', '/ecommerce', '/dashboard', '/portfolio', '/blog', '/blog/start-with-the-page-you-need']) {
    await page.goto(`/starters/astro${route}`)
    // A repeated name makes the browser skip the whole page transition.
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .map(element => getComputedStyle(element).viewTransitionName)
        .filter(name => name !== '' && name !== 'none')
    )
    expect(new Set(names).size, `duplicate view-transition-name on ${route || '/'}`).toBe(names.length)
  }
})

/** Marks `<html data-test-morph-seen>` once a same-document morph starts, however briefly it runs. */
const watchMorphs = async (page: Page) => {
  await page.evaluate(() => {
    const root = document.documentElement

    new MutationObserver(() => {
      if (root.hasAttribute('data-starter-morph')) root.dataset.testMorphSeen = 'true'
    }).observe(root, { attributeFilter: ['data-starter-morph'] })
  })
}

test('the mode toggle reveals the new mode as a circle from the toggle', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await page.goto('/starters/astro')
  const toggle = page.getByRole('button', { name: 'Switch to dark mode' })
  await expect(toggle).toBeVisible()

  await expect(toggle).toHaveAttribute('data-ui-bound', 'true')
  const reveal = await toggle.evaluate(button => {
    const root = document.documentElement

    if (!(button instanceof HTMLButtonElement)) throw new Error('Expected a mode toggle button')

    button.click()

    const rect = button.getBoundingClientRect()

    return {
      style: root.dataset.starterThemeTransition,
      x: Number.parseFloat(root.style.getPropertyValue('--starter-reveal-x')),
      y: Number.parseFloat(root.style.getPropertyValue('--starter-reveal-y')),
      radius: Number.parseFloat(root.style.getPropertyValue('--starter-reveal-radius')),
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      corner: Math.hypot(root.clientWidth, root.clientHeight)
    }
  })

  expect(reveal.style).toBe('reveal')
  expect(Math.abs(reveal.x - reveal.centerX)).toBeLessThanOrEqual(1)
  expect(Math.abs(reveal.y - reveal.centerY)).toBeLessThanOrEqual(1)
  expect(reveal.radius).toBeGreaterThan(reveal.corner / 2)
  expect(reveal.radius).toBeLessThanOrEqual(Math.ceil(reveal.corner))

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-lumen-scheme', 'dark')
  await expect(root).not.toHaveAttribute('data-starter-theme-transition')
  expect(await root.evaluate(element => element.style.getPropertyValue('--starter-reveal-radius'))).toBe('')

  // A family change keeps its own dissolve instead of a circle.
  await page.evaluate(() => {
    const select = document.querySelector<HTMLSelectElement>('#starter-theme')

    if (!select) throw new Error('Missing the theme picker')

    select.value = 'paper'
    select.dispatchEvent(new Event('change'))
  })
  await expect(root).toHaveAttribute('data-lumen-preset', 'paper')
  await expect(root).not.toHaveAttribute('data-starter-theme-transition')
})

test('reduced motion and a motion pause switch modes without the circular reveal', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('/starters/astro')
  const root = page.locator('html')

  const reduced = await page.getByRole('button', { name: 'Switch to dark mode' }).evaluate(button => {
    if (!(button instanceof HTMLButtonElement)) throw new Error('Expected a mode toggle button')

    button.click()

    return {
      style: document.documentElement.dataset.starterThemeTransition ?? null,
      radius: document.documentElement.style.getPropertyValue('--starter-reveal-radius')
    }
  })

  expect(reduced).toEqual({ style: null, radius: '' })
  await expect(root).toHaveAttribute('data-lumen-scheme', 'dark')

  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await page.getByRole('button', { name: 'Pause motion' }).click()
  await expect(root).toHaveAttribute('data-ui-motion', 'reduce')

  const paused = await page.getByRole('button', { name: 'Switch to light mode' }).evaluate(button => {
    if (!(button instanceof HTMLButtonElement)) throw new Error('Expected a mode toggle button')

    button.click()

    return document.documentElement.dataset.starterThemeTransition ?? null
  })

  expect(paused).toBeNull()
  await expect(root).toHaveAttribute('data-lumen-scheme', 'light')
})

test('portfolio case studies morph from their card and keep keyboard focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro/portfolio')
  const trigger = page.getByRole('button', { name: 'Case study for Form, a quieter kind of commerce' })
  await expect(trigger).toHaveAttribute('data-ui-bound', 'true')
  await trigger.scrollIntoViewIfNeeded()
  await watchMorphs(page)
  await trigger.focus()
  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: 'Form, a quieter kind of commerce' })
  const root = page.locator('html')
  await expect(dialog).toBeVisible()
  await expect(root).toHaveAttribute('data-test-morph-seen', 'true')
  await expect(root).not.toHaveAttribute('data-starter-morph')
  await expect(dialog.locator(':focus')).toHaveCount(1)
  // Shared names exist only while the morph runs, so the page keeps one name per element.
  expect(
    await dialog.locator('.starter-folio-art').evaluate(element => getComputedStyle(element).viewTransitionName)
  ).toBe('none')

  await root.evaluate(element => {
    delete element.dataset.testMorphSeen
  })
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(root).toHaveAttribute('data-test-morph-seen', 'true')
  await expect(root).not.toHaveAttribute('data-starter-morph')
})

test('portfolio case studies open without a morph under reduced motion and lead to the contact form', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/starters/astro/portfolio')
  await watchMorphs(page)
  const trigger = page.getByRole('button', { name: 'Case study for Field notes, collected' })
  await expect(trigger).toHaveAttribute('data-ui-bound', 'true')
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Field notes, collected' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('list', { name: 'Scope of Field notes, collected' })).toBeVisible()
  await dialog.getByRole('link', { name: 'Discuss a similar project' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('#contact :focus')).toHaveCount(1)
  await expect(page.locator('html')).not.toHaveAttribute('data-test-morph-seen')
})

test('a storefront quick view morphs from its product and back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro/ecommerce')
  const trigger = page.locator('.starter-product-card').getByRole('button', { name: 'Quick view, Arc table lamp' })
  await expect(trigger).toHaveAttribute('data-ui-bound', 'true')
  await trigger.scrollIntoViewIfNeeded()
  await watchMorphs(page)
  await trigger.click()

  const quickView = page.getByRole('dialog', { name: 'Arc table lamp' })
  const root = page.locator('html')
  await expect(quickView).toBeVisible()
  await expect(root).toHaveAttribute('data-test-morph-seen', 'true')
  await expect(root).not.toHaveAttribute('data-starter-morph')

  await quickView.getByRole('button', { name: 'Close quick view' }).click()
  await expect(quickView).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(root).not.toHaveAttribute('data-starter-morph')
})

test('adding to the bag flies a decorative token only when motion is allowed', async ({ page }) => {
  const watchFlights = () =>
    page.evaluate(() => {
      new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node instanceof HTMLElement && node.classList.contains('starter-flight-token')) {
              document.documentElement.dataset.testFlight = node.getAttribute('aria-hidden') ?? 'exposed'
            }
          }
        }
      }).observe(document.body, { childList: true })
    })

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro/ecommerce')
  await page.getByRole('button', { name: 'Quick view, Arc table lamp' }).first().click()
  const quickView = page.getByRole('dialog', { name: 'Arc table lamp' })
  await expect(quickView).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-starter-morph')
  await watchFlights()
  await quickView.getByRole('button', { name: 'Add to bag, Arc table lamp' }).click()
  // The count and status never wait for the flight.
  await expect(quickView.getByRole('status')).toContainText('1 in your bag')
  await expect(page.locator('[data-cart-count]')).toHaveText('1')
  await expect(page.locator('html')).toHaveAttribute('data-test-flight', 'true')
  await expect(page.locator('.starter-flight-token')).toHaveCount(0)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await watchFlights()
  await page.locator('.starter-product-card').getByRole('button', { name: 'Add to bag, Arc table lamp' }).click()
  await expect(page.locator('[data-cart-count]')).toHaveText('2')
  // The card path starts its flight on the next frame; let two frames pass before checking.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(page.locator('html')).not.toHaveAttribute('data-test-flight')
})

test('dashboard periods animate their charts and counters, and settle instantly with reduced motion', async ({
  page
}) => {
  const switchPeriod = (period: string) =>
    page.evaluate(value => {
      const select = document.querySelector<HTMLSelectElement>('#starter-period')
      const panel = document.querySelector(`[data-period-panel="${value}"]`)

      if (!select || !panel) throw new Error('Missing the reporting period')

      select.value = value
      select.dispatchEvent(new Event('change'))

      const scripted = panel
        .getAnimations({ subtree: true })
        .filter(animation => !(animation instanceof CSSAnimation) && !(animation instanceof CSSTransition))
      const targetOf = (animation: Animation) =>
        animation.effect instanceof KeyframeEffect ? animation.effect.target : null

      return {
        total: scripted.length,
        bars: scripted.filter(animation => targetOf(animation)?.matches('.ui-bar-chart rect') ?? false).length
      }
    }, period)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro/dashboard')
  await expect(page.locator('#starter-period-trigger')).toBeVisible()
  const moving = await switchPeriod('7')
  expect(moving.total).toBeGreaterThan(0)
  expect(moving.bars).toBeGreaterThan(0)
  // The data is final at once; only the decoration moves.
  await expect(page.locator('[data-period-panel="7"]')).toBeVisible()
  await expect(page.locator('[data-period-panel="7"]')).toContainText('$4,820')
  await expect(page.locator('[data-period-status]')).toContainText('last 7 days')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await switchPeriod('30')).toEqual({ total: 0, bars: 0 })
  await expect(page.locator('[data-period-panel="30"]')).toBeVisible()
  await expect(page.locator('[data-period-panel="7"]')).toBeHidden()
})

test('the landing hero enters in one sequence and appears at once with reduced motion', async ({ page }) => {
  // Computed names stay readable after the short entrance has finished.
  const heroAnimations = () =>
    page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.starter-landing-hero :is(.ui-hero__eyebrow, .ui-hero__description, .ui-hero__actions, .starter-print)'
        )
      ].map(element => getComputedStyle(element).animationName)
    )

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/starters/astro')
  expect(await heroAnimations()).toEqual([
    'starter-hero-rise',
    'starter-hero-rise',
    'starter-hero-rise',
    'starter-hero-print'
  ])
  await expect(page.getByRole('link', { name: 'Use this starter' }).first()).toBeVisible()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  expect(await heroAnimations()).toEqual(['none', 'none', 'none', 'none'])
  await expect(page.locator('.starter-landing-hero .ui-hero__actions')).toHaveCSS('opacity', '1')
})

for (const width of [320, 390, 480, 640, 768, 1024, 1280, 1440, 1920, 2560]) {
  test(`all starter templates fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const route of starterRoutes) {
      await page.goto(`/starters/astro${route}`)
      await expect(page.locator('main h1')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), {
          message: `${route || '/'} overflows at ${width}px`
        })
        .toBe(true)
    }
  })
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 640, height: 360 },
  { width: 768, height: 1024 }
]) {
  test(`starter navigation and themes remain reachable at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/starters/astro/blog')
    const menu = page.getByRole('button', { name: 'Pages and themes' })
    const navigation = page.getByRole('navigation', { name: 'Template previews' })
    await expect(menu).toBeVisible()
    await expect(navigation).toBeHidden()
    await menu.click()
    await page.locator('#starter-theme-trigger').click()
    // Pointer selection must reach the last option, including in a short landscape menu.
    await page.getByRole('option', { name: 'Harbor', exact: true }).click()
    await expect(page.locator('#starter-theme-trigger')).toContainText('Harbor')
    await page.locator('#starter-theme-trigger').click()
    await page.keyboard.press('Escape')
    await expect(navigation).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(navigation).toBeHidden()
    await expect(menu).toBeFocused()
    await menu.click()
    await page.locator('#starter-command-trigger').click()
    await expect(page.getByRole('dialog', { name: 'Search the starter' })).toBeVisible()
    await page.locator('#starter-command-input').fill('portfolio')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/portfolio$/u)
    await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'example-harbor')
  })
}

for (const theme of starterThemes) {
  test(`starter content fits narrow phones with the ${theme.label} font and density`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.addInitScript(family => {
      localStorage.setItem('lumen-starter-family', family)
    }, theme.value)
    for (const route of ['', '/ecommerce', '/dashboard', '/portfolio', '/blog']) {
      await page.goto(`/starters/astro${route}`)
      await page.evaluate(() => document.fonts.ready)
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), {
          message: `${route || '/'} overflows in ${theme.label}`
        })
        .toBe(true)
      if (route === '/dashboard') {
        await expect(page.locator('[data-period-panel]:visible .starter-metrics .ui-stat')).toHaveCount(4)
        const clipped = await page
          .locator('[data-period-panel]:visible .starter-metrics .ui-stat')
          .evaluateAll(stats =>
            stats.flatMap(stat =>
              [...stat.querySelectorAll<HTMLElement>('.ui-stat-value, .ui-stat-label')]
                .filter(element => element.scrollWidth > element.clientWidth + 1)
                .map(element => element.textContent)
            )
          )
        expect(clipped, `clipped dashboard text in ${theme.label}`).toEqual([])
      }
    }
  })
}

test('expanded landing answers and source paths fit narrow phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/starters/astro')
  await expect(page.locator('main details > summary')).not.toHaveCount(0)
  for (const summary of await page.locator('main details > summary').all()) await summary.click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('case studies show the design comparison and results on phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/starters/astro/portfolio/form')
  const story = page.locator('.starter-case-story')
  await expect(story.getByRole('figure')).toHaveCount(2)
  await expect(story.getByText('Before', { exact: true })).toBeVisible()
  await expect(story.getByText('After', { exact: true })).toBeVisible()
  await expect(story.getByRole('heading', { name: 'Before and after' })).toBeVisible()
  // The strongest result leads beside the heading; the rest follow the story.
  await expect(page.locator('.starter-case-header .starter-case-lead-result')).toContainText('18%')
  await expect(page.locator('.starter-case-outcomes')).toContainText('2 of 3')
  await expect(page.locator('.starter-case-outcomes')).not.toContainText('18%')
})

test('case studies name client and year once and emphasize the redesigned frame', async ({ page }) => {
  await page.goto('/starters/astro/portfolio/northlight')
  const header = page.locator('.starter-case-header')
  const facts = page.getByRole('complementary', { name: 'Project details' })
  await expect(header.getByRole('heading', { level: 1 })).toHaveText('Field notes, collected')
  await expect(header).toContainText('Editorial')
  await expect(header).not.toContainText('Northlight Press')
  await expect(header).not.toContainText('2026')
  await expect(facts).toContainText('Northlight Press')
  await expect(facts).toContainText('2026')
  await expect(header.locator('.starter-case-lead-result')).toContainText('2×')

  const comparison = page.locator('.starter-case-comparison')
  await expect(comparison.getByRole('heading', { name: 'Before and after' })).toBeVisible()
  const frames = await comparison.locator('figure > svg').evaluateAll(svgs =>
    svgs.map(svg => {
      const style = getComputedStyle(svg)
      return { background: style.backgroundColor, border: style.borderTopWidth, opacity: style.opacity }
    })
  )
  expect(frames).toHaveLength(2)
  const [before, after] = frames
  expect(after?.border).toBe('2px')
  expect(Number(before?.opacity)).toBeLessThan(1)
  // Northlight's editorial art uses the soft brand tint, so the after frame must not match it.
  expect(after?.background).not.toBe(before?.background)
})

for (const route of ['', '/ecommerce', '/dashboard', '/portfolio', '/blog']) {
  test(`the open header menu keeps appearance controls in view at 640×360 on ${route || '/'}`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 })
    await page.goto(`/starters/astro${route}`)
    await page.getByRole('button', { name: 'Pages and themes' }).click()
    const appearance = page.locator('.starter-appearance')
    await expect(appearance).toBeVisible()
    const overflow = await page.evaluate(() => {
      const panel = document.querySelector<HTMLElement>('.starter-header [data-slot="site-header-panel"]')
      const controls = [...document.querySelectorAll<HTMLElement>('.starter-appearance > :not([hidden])')]
      return {
        controls: controls.map(control => Math.round(control.getBoundingClientRect().right - window.innerWidth)),
        panel: panel ? panel.scrollWidth - panel.clientWidth : 0
      }
    })
    expect(overflow.panel).toBeLessThanOrEqual(1)
    for (const right of overflow.controls) expect(right).toBeLessThanOrEqual(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('the landing hero offers templates and customization, with the brand editor after the templates', async ({
  page
}) => {
  await page.goto('/starters/astro')
  const hero = page.locator('.starter-landing-hero')
  await expect(hero.getByRole('link', { name: 'Browse templates' })).toHaveAttribute('href', '#templates')
  await expect(hero.getByRole('link', { name: 'Customize the look' })).toHaveAttribute('href', '#themes')
  const order = await page.evaluate(() =>
    ['themes', 'templates', 'brand'].map(id => {
      const section = document.getElementById(id)
      return section ? [...document.querySelectorAll('main section[id]')].indexOf(section) : -1
    })
  )
  expect(order.every(index => index >= 0)).toBe(true)
  expect(order).toEqual([...order].sort((first, second) => first - second))
  await expect(page.getByRole('group', { name: 'Theme family' }).getByRole('radio')).toHaveCount(
    starterThemeGalleryPreviewCount
  )
  await page.locator('#themes').getByRole('link', { name: 'Open the brand editor' }).click()
  await expect(page).toHaveURL(/#brand$/u)
})

test('the dashboard collapses its sidebar on tablets and keeps orders compact', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 })
  await page.goto('/starters/astro/dashboard')
  const sections = page.getByRole('navigation', { name: 'Dashboard sections' })
  await expect(sections).toBeVisible()
  const content = page.locator('.starter-dashboard-content')
  const sidebarBox = await page.locator('.starter-dashboard-sidebar').boundingBox()
  const contentBox = await content.boundingBox()
  // The sections sit in a strip above the content instead of a column beside it.
  expect(sidebarBox && contentBox && sidebarBox.y + sidebarBox.height <= contentBox.y + 1).toBe(true)
  expect(contentBox && contentBox.width > 600).toBe(true)
  await expect(page.locator('.starter-orders tbody .ui-table__label').first()).toBeHidden()
  const rows = await page
    .locator('.starter-orders tbody tr:visible')
    .evaluateAll(items => items.map(item => item.getBoundingClientRect().height))
  expect(rows.length).toBeGreaterThan(0)
  for (const height of rows) expect(height).toBeLessThan(110)

  await page.setViewportSize({ width: 1280, height: 900 })
  const wideSidebar = await page.locator('.starter-dashboard-sidebar').boundingBox()
  const wideContent = await content.boundingBox()
  expect(wideSidebar && wideContent && wideSidebar.x + wideSidebar.width <= wideContent.x).toBe(true)
})

test('portfolio phones show selected work before the numbers, and tablets set services two by two', async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/starters/astro/portfolio')
  await expect(page.locator('[data-folio-proof="lead"]')).toBeHidden()
  const numbers = page.locator('[data-folio-proof="after"]')
  await expect(numbers.getByRole('group', { name: 'Alex Morgan in numbers' })).toBeVisible()
  const workTop = await page.locator('#selected-work').evaluate(element => element.getBoundingClientRect().top)
  const numbersTop = await numbers.evaluate(element => element.getBoundingClientRect().top)
  expect(workTop).toBeLessThan(numbersTop)

  await page.setViewportSize({ width: 820, height: 1180 })
  await expect(page.locator('[data-folio-proof="lead"]')).toBeVisible()
  await expect(page.locator('[data-folio-proof="after"]')).toBeHidden()
  const services = await page
    .locator(
      '.starter-folio-services > [data-slot="feature-grid-item"], .starter-folio-services > .ui-feature-grid__item'
    )
    .evaluateAll(items => items.map(item => Math.round(item.getBoundingClientRect().top)))
  expect(services).toHaveLength(4)
  expect(services[0]).toBe(services[1])
  expect(services[2]).toBe(services[3])
  expect(services[2]).toBeGreaterThan(services[0] ?? 0)
})

test('the Markdown guide gives explanations room beside field names on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/starters/astro/blog/write-posts-in-markdown')
  const prose = page.locator('.starter-post-prose')
  await expect(prose.getByRole('columnheader', { name: 'What it changes' })).toBeVisible()
  await expect(prose.locator('[data-code-language]')).toHaveText('yaml')
  await expect(prose.getByRole('button', { name: 'Copy code' })).toHaveAttribute(
    'data-copy-value',
    (await prose.locator('pre').first().textContent()) ?? ''
  )
  await page.evaluate(() => document.fonts.ready)
  const widths = await prose.locator('th').evaluateAll(cells => cells.map(cell => cell.clientWidth))
  expect(widths[1]).toBeGreaterThan(140)
  expect(
    await prose
      .locator('pre')
      .first()
      .evaluate(block => block.scrollWidth <= block.clientWidth)
  ).toBe(true)
})

test('the featured Quick view icon stays beside its label as the grid expands', async ({ page }) => {
  await page.goto('/starters/astro/ecommerce')
  const quick = page.locator('.starter-product--lead .starter-product-peek')
  for (const width of [832, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(quick).toBeVisible()
    const icon = await quick.locator('svg').boundingBox()
    const label = await quick.locator('.starter-product-peek-label').boundingBox()
    if (!icon || !label) throw new Error('Missing Quick view icon or label')
    expect(icon.x + icon.width).toBeLessThan(label.x)
  }
})

test('sample articles link to the previews and demonstrate keyboard focus', async ({ page }) => {
  await page.goto('/starters/astro/blog/start-with-the-page-you-need')
  await page.getByRole('link', { name: 'Browse templates' }).click()
  await expect(page.locator('#templates')).toBeInViewport()
  await page.goto('/starters/astro/blog/accessible-defaults')
  const example = page.getByRole('link', { name: 'Back to the first paragraph' })
  await example.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(example).toBeFocused()
  await expect(example).toHaveCSS('outline-style', 'solid')
})

test('the product gallery follows arrow keys and keeps the mobile purchase action in view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/starters/astro/ecommerce/arc')
  const pictures = page.getByRole('group', { name: 'Choose a picture' })
  const selected = page.locator('[data-product-frame]:visible')
  const add = page.locator('[data-product-add]')
  await expect(add).toBeInViewport()
  await expect(pictures.getByRole('radio')).toHaveCount(3)
  await pictures.getByRole('radio', { name: 'Whole piece' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(selected).toHaveAttribute('data-product-frame', 'detail')
  await page.keyboard.press('ArrowRight')
  await expect(selected).toHaveAttribute('data-product-frame', 'pair')
  await expect(selected.locator('.starter-product-art')).toHaveCount(2)
  await expect(selected.locator('[data-follow-finish]')).toHaveCount(1)
  await expect(selected).toContainText('Only Arc table lamp goes in your bag.')
  await expect(add).toHaveAccessibleName('Add to bag, Arc table lamp')
  await add.click()
  await expect(page.locator('[data-product-bag] [data-cart-count]')).toHaveText('1')
  await expect(page.getByRole('list', { name: 'Related products' }).locator(':scope > li')).toHaveCount(4)
})

test('the product gallery keeps every picture without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto('/starters/astro/ecommerce/arc')
    await expect(page.locator('[data-product-frame]:visible')).toHaveCount(3)
    await expect(page.locator('[data-product-thumbs]')).toBeHidden()
  } finally {
    await context.close()
  }
})

test('dashboard metrics use distinct chart tones and highlight revenue', async ({ page }) => {
  await page.goto('/starters/astro/dashboard')
  const metrics = page.locator('[data-period-panel]:visible .starter-metrics')
  await expect(metrics.locator('.starter-metric--primary')).toContainText('Revenue')
  const tones = await metrics
    .locator('.ui-sparkline')
    .evaluateAll(charts => charts.map(chart => [...chart.classList].find(name => name.startsWith('ui-chart-tone--'))))
  expect(new Set(tones).size).toBe(4)
})
