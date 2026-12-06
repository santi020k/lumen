import { expect, type Page, test } from '@playwright/test'

// The Astro ThemeToggle, React useThemeToggle and Elements lumen-theme-toggle share one contract:
// one storage key, one bubbling ui:theme-change, restore-only mounts, and the root as the source
// of truth, so the three stay in step on one page.

const toggles = (page: Page) => ({
  astro: page.locator('#astro-toggle'),
  elements: page.locator('#elements-toggle'),
  react: page.locator('#react-toggle')
})

const expectDark = async (page: Page, dark: boolean): Promise<void> => {
  const { astro, elements, react } = toggles(page)

  await expect(astro).toHaveAttribute('aria-pressed', String(dark))
  await expect(react).toHaveAttribute('aria-pressed', String(dark))
  await expect(elements).toHaveAttribute('aria-checked', String(dark))
}

const storedTheme = (page: Page) => page.evaluate(() => localStorage.getItem('lumen-theme'))

const open = async (page: Page, query = ''): Promise<void> => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`/internal/theme-toggle-adapters${query}`)
  await expect(page.locator('#elements-toggle')).toHaveAttribute('role', 'switch')
  await expect(page.locator('#astro-toggle')).toHaveAttribute('data-ui-bound', 'true')
}

test('toggles from any adapter switch, save and announce one shared theme', async ({ page }) => {
  await open(page)

  const html = page.locator('html')
  const changes = page.locator('#theme-changes li')

  await expect(html).not.toHaveAttribute('data-theme')
  await expectDark(page, false)
  expect(await storedTheme(page)).toBeNull()

  await toggles(page).astro.click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expectDark(page, true)
  expect(await storedTheme(page)).toBe('dark')

  await toggles(page).elements.click()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await expectDark(page, false)

  await toggles(page).react.click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('[data-react-theme]')).toHaveText('dark')
  await expectDark(page, true)

  await expect(changes).toHaveText(['astro-toggle:dark', 'elements-toggle:light', 'react-toggle:dark'])

  await page.reload()
  await expect(page.locator('#astro-toggle')).toHaveAttribute('data-ui-bound', 'true')
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expectDark(page, true)
  await expect(changes).toHaveCount(0)
})

test('leaves a theme the page set alone until a visitor picks one', async ({ page }) => {
  await open(page, '?page-theme=ocean')

  const html = page.locator('html')

  await expect(html).toHaveAttribute('data-theme', 'ocean')
  await expectDark(page, false)
  expect(await storedTheme(page)).toBeNull()
  await expect(page.locator('#theme-changes li')).toHaveCount(0)

  await open(page, '?page-theme=paper-dark')
  await expect(html).toHaveAttribute('data-theme', 'paper-dark')
  await expectDark(page, true)

  // Any -dark theme counts as dark, so the toggle switches to the light theme.
  await toggles(page).elements.click()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await expectDark(page, false)
})
