import { expect, type Page, test } from '@playwright/test'

const themeTrigger = (page: Page) => page.locator('header [data-theme-picker-trigger]')
const themeGallery = (page: Page) => page.locator('header [data-theme-picker]')

test('the documentation header groups the theme picker and mode switch under one accessible name', async ({ page }) => {
  await page.goto('/docs/migrations', { waitUntil: 'domcontentloaded' })
  const controls = page.getByRole('group', { name: 'Theme controls', exact: true })
  await expect(controls).toBeVisible()
  await expect(controls.locator('[data-theme-picker-trigger]')).toHaveAccessibleName(/Choose theme/)
  await expect(controls.locator('[data-theme-toggle]')).toHaveAccessibleName(/Switch/)
})

test.describe('documentation header without scripting', () => {
  test.use({ javaScriptEnabled: false })

  test('offers the theme guide without an inactive mode switch', async ({ page }) => {
    await page.goto('/docs/migrations', { waitUntil: 'domcontentloaded' })
    const controls = page.getByRole('group', { name: 'Theme controls', exact: true })
    const guide = controls.getByRole('link', { name: 'Themes', exact: true })
    await expect(guide).toBeVisible()
    await expect(guide).toHaveAttribute('href', '/docs/web#themes')
    await expect(controls.getByRole('button')).toHaveCount(0)
  })
})

const expectCurrentTheme = async (page: Page, label: string) => {
  await expect(themeTrigger(page)).toHaveAccessibleName(`Choose theme, current: ${label}`)
}

const chooseTheme = async (page: Page, label: string) => {
  await themeTrigger(page).click()
  const gallery = themeGallery(page)
  await expect(gallery).toBeVisible()
  await gallery.getByRole('button', { name: `${label} theme`, exact: true }).click()
  await expect(gallery).toBeHidden()
}

test('header theme gallery supports keyboard selection, dismissal, persistence and navigation', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('lumen-theme')) localStorage.setItem('lumen-theme', 'santi020k-dark')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/community')
  const trigger = themeTrigger(page)
  const gallery = themeGallery(page)

  await expectCurrentTheme(page, 'Santi020k')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(gallery).toBeVisible()
  await expect(gallery.getByRole('button', { name: 'Santi020k theme', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await page.keyboard.press('Escape')
  await expect(gallery).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-dark')

  await page.keyboard.press('Enter')
  const lumen = gallery.getByRole('button', { name: 'Lumen theme', exact: true })
  await lumen.focus()
  await page.keyboard.press('Enter')
  await expect(gallery).toBeHidden()
  await expect(trigger).toBeFocused()
  await expectCurrentTheme(page, 'Lumen')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-dark')
  await page.locator('.docs-theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-light')
  await page.reload()
  await expectCurrentTheme(page, 'Lumen')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-light')

  await chooseTheme(page, 'Santi020k')
  await page
    .getByRole('navigation', { name: 'Primary', exact: true })
    .getByRole('link', { name: 'Guides', exact: true })
    .click()
  await expect(page).toHaveURL(/\/guides$/)
  await expectCurrentTheme(page, 'Santi020k')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
})

const palettes = [
  { label: 'Paper', light: '41 45% 92%', dark: '24 15% 10%' },
  { label: 'Luminous', light: '210 33% 98%', dark: '224 40% 6%' },
  { label: 'Voltage', light: '220 14% 97%', dark: '228 12% 5%' },
  { label: 'Studio', light: '0 0% 98%', dark: '0 0% 4%' },
  { label: 'Mono', light: '0 0% 98%', dark: '0 0% 4%' },
  { label: 'Aura', light: '248 33% 98%', dark: '246 30% 6%' },
  { label: 'Dots', light: '36 20% 97%', dark: '24 8% 5%' },
  { label: 'Signal', light: '40 50% 97%', dark: '24 14% 7%' },
  { label: 'Lumen Classic', light: '45 24% 95%', dark: '190 14% 8%' },
  { label: 'Glass', light: '240 20% 98%', dark: '240 12% 7%' },
  { label: 'Harbor', light: '186 30% 97%', dark: '195 34% 9%' },
  { label: 'Santi020k', light: '0 0% 98%', dark: '0 0% 8%' },
  { label: 'Santi020k Mono', light: '0 0% 100%', dark: '0 0% 4%' },
  { label: 'Lumen', light: '240 20% 98%', dark: '240 12% 7%' }
]

for (const { label, light, dark } of palettes) {
  test(`${label} applies its palette in both modes and restores it on reload`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      if (!localStorage.getItem('lumen-theme')) localStorage.setItem('lumen-theme', 'paper-light')
    })
    await page.goto('/community')
    const root = page.locator('html')
    const toggle = page.locator('.docs-theme-toggle')

    await chooseTheme(page, label)
    await expect(root).toHaveCSS('--canvas', light)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', `hsl(${light})`)
    await toggle.click()
    await expect(root).toHaveCSS('--canvas', dark)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', `hsl(${dark})`)
    await expect(root).toHaveCSS('color-scheme', 'dark')
    await page.reload()
    await expectCurrentTheme(page, label)
    await expect(root).toHaveCSS('--canvas', dark)
    // Glass scales the default 10px base radius by 1.4.
    if (label === 'Glass') await expect(toggle).toHaveCSS('border-top-left-radius', '14px')
    // Studio uses a 6px base radius instead of the default 10px.
    if (label === 'Studio') await expect(toggle).toHaveCSS('border-top-left-radius', '6px')
    if (label === 'Mono') await expect(toggle).toHaveCSS('border-top-left-radius', '0px')
    // Aura uses a 12px base radius.
    if (label === 'Aura') await expect(toggle).toHaveCSS('border-top-left-radius', '12px')
  })
}

test('a stored preset applies before enhancement and survives client navigation', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-theme', 'paper-dark')
  })
  await page.route('**/*.js', route => route.abort())
  await page.goto('/community')
  const root = page.locator('html')
  await expect(root).toHaveCSS('--canvas', '24 15% 10%')
  await expect(root).toHaveClass(/dark/)

  await page.unroute('**/*.js')
  await page.reload()
  await page
    .getByRole('navigation', { name: 'Primary', exact: true })
    .getByRole('link', { name: 'Guides', exact: true })
    .click()
  await expect(page).toHaveURL(/\/guides$/)
  await expectCurrentTheme(page, 'Paper')
  await expect(root).toHaveCSS('--canvas', '24 15% 10%')
})

test('a stored retired theme falls back to the system Lumen scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    localStorage.setItem('lumen-theme', 'field-light')
  })
  await page.goto('/community')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'lumen-dark')
  await expect(root).not.toHaveAttribute('data-lumen-preset')
  await expectCurrentTheme(page, 'Lumen')
})

for (const themeName of ['lumen-light', 'lumen-dark', 'santi020k-light', 'santi020k-dark']) {
  for (const width of [320, 390, 1440]) {
    test(`header theme gallery remains visible and usable at ${width}px in ${themeName}`, async ({
      page
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.addInitScript(theme => {
        localStorage.setItem('lumen-theme', theme)
      }, themeName)
      await page.goto('/community')
      await themeTrigger(page).click()
      const gallery = themeGallery(page)
      await expect(gallery).toBeVisible()
      const bounds = await gallery.boundingBox()
      if (!bounds) throw new Error('Expected a visible theme gallery')
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
      // The gallery scrolls inside the dialog; every choice must still be reachable.
      for (const choice of await gallery.locator('[data-theme-choice]').all()) {
        await choice.scrollIntoViewIfNeeded()
        await expect(choice).toBeInViewport()
        const choiceBounds = await choice.boundingBox()
        expect(choiceBounds?.height).toBeGreaterThanOrEqual(44)
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', themeName)
      await page.screenshot({ path: testInfo.outputPath(`theme-gallery-${themeName}-${width}.png`) })
      await page.keyboard.press('Escape')
      await expect(gallery).toBeHidden()
    })
  }
}

test('theme controls remain usable when preference storage is denied', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('Storage blocked', 'SecurityError')
      }
    })
  })
  await page.goto('/community')
  await chooseTheme(page, 'Santi020k')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
  await page.locator('.docs-theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-dark')
  await expectCurrentTheme(page, 'Santi020k')
  await page.locator('.docs-theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
})

test('a failed preference write does not restore a stale family during toggles or navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    localStorage.setItem('lumen-theme', 'santi020k-dark')
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    }
  })
  await page.goto('/community')
  await expectCurrentTheme(page, 'Santi020k')
  await chooseTheme(page, 'Lumen')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-dark')
  await page.locator('.docs-theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-light')
  await page.locator('.docs-theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-dark')
  await page
    .getByRole('navigation', { name: 'Primary', exact: true })
    .getByRole('link', { name: 'Guides', exact: true })
    .click()
  await expect(page).toHaveURL(/\/guides$/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-dark')
  await expectCurrentTheme(page, 'Lumen')
})

test('component preview changes and persists the site-wide theme', async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.localStorage.getItem('lumen-theme')) {
      window.localStorage.setItem('lumen-theme', 'santi020k-dark')
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/docs/components/theme-toggle')

  const previewToggle = page.locator('.component-doc-preview [data-ui-theme-toggle]')

  await expect(previewToggle).toHaveCount(1)
  await expect(previewToggle).toHaveJSProperty('tagName', 'BUTTON')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-dark')
  await expect(previewToggle.locator('.ui-theme-toggle__moon')).toHaveCSS('opacity', '1')

  await previewToggle.click()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
  await expect(previewToggle).toHaveAttribute('aria-label', 'Switch to dark mode')
  await expect(previewToggle.locator('.ui-theme-toggle__sun')).toHaveCSS('opacity', '1')

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
})
