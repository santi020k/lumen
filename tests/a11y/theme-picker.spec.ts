import { expect, test } from '@playwright/test'

import { openEnhancedPage } from './open-preview.js'

test('theme gallery searches, preserves mode, saves Classic, and restores focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await openEnhancedPage(page, '/templates/project-workspace')
  const trigger = page.locator('[data-theme-picker-trigger]')
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('[data-theme-picker]')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('[data-theme-choice]')).toHaveCount(14)
  await expect(dialog.getByRole('button', { name: 'Mono theme', exact: true })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Dots theme', exact: true })).toBeVisible()
  const search = dialog.getByRole('searchbox', { name: 'Search themes' })
  await expect(search).toBeFocused()
  await search.fill('nothing matches this theme')
  await expect(dialog.getByRole('status')).toHaveText('No themes found.')
  await expect(dialog.locator('[data-theme-choice]:visible')).toHaveCount(0)
  await search.fill('classic')
  const classic = dialog.getByRole('button', { name: 'Lumen Classic theme', exact: true })
  await expect(dialog.locator('[data-theme-choice]:visible')).toHaveCount(1)
  await classic.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'classic')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-dark')
  await page.reload()
  await expect(trigger).toHaveAccessibleName('Choose theme, current: Lumen Classic')
  await trigger.click()
  await expect(classic).toHaveAttribute('aria-pressed', 'true')
  await expect(search).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test('theme gallery contains usable choices at narrow widths and enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await openEnhancedPage(page, '/docs')
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  await page.locator('[data-theme-picker-trigger]').click()
  const dialog = page.locator('[data-theme-picker]')
  await expect(dialog).toBeVisible()
  const metrics = await dialog.evaluate(element => ({
    width: element.getBoundingClientRect().width,
    viewport: window.innerWidth,
    scroll: element.scrollWidth,
    client: element.clientWidth
  }))
  expect(metrics.width).toBeLessThanOrEqual(metrics.viewport)
  expect(metrics.scroll).toBeLessThanOrEqual(metrics.client + 1)
  const harbor = dialog.getByRole('button', { name: 'Harbor theme', exact: true })
  await harbor.scrollIntoViewIfNeeded()
  await harbor.click()
  await expect(page.locator('html')).toHaveAttribute('data-lumen-preset', 'example-harbor')
})

for (const mode of ['light', 'dark'] as const) {
  test(`nested Classic charts resolve their own semantic colors in ${mode} mode`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: mode })
    await openEnhancedPage(page, '/docs')
    await expect(page.locator('html')).toHaveAttribute('data-theme', `lumen-${mode}`)
    const roles =
      mode === 'light'
        ? {
            axis: '189 8% 36%',
            grid: '39 11% 76%',
            reference: '190 11% 29%',
            selection: '193 79% 26%',
            'tooltip-background': '190 22% 12%',
            'tooltip-foreground': '48 40% 99%'
          }
        : {
            axis: '166 7% 68%',
            grid: '182 7% 32%',
            reference: '160 8% 79%',
            selection: '185 56% 72%',
            'tooltip-background': '45 18% 94%',
            'tooltip-foreground': '190 14% 8%'
          }
    const resolved = await page.evaluate(expectedRoles => {
      // A preset-only boundary must rebind inherited chart roles to its local palette.
      const classic = document.createElement('div')
      classic.dataset.lumenPreset = 'classic'
      document.body.append(classic)
      const values = Object.entries(expectedRoles).map(([role, expected]) => {
        const actualProbe = document.createElement('span')
        const expectedProbe = document.createElement('span')
        actualProbe.style.color = `hsl(var(--chart-${role}))`
        expectedProbe.style.color = `hsl(${expected})`
        classic.append(actualProbe, expectedProbe)
        return {
          role,
          actual: getComputedStyle(actualProbe).color,
          expected: getComputedStyle(expectedProbe).color
        }
      })
      classic.remove()
      return values
    }, roles)
    for (const { role, actual, expected } of resolved) {
      expect(actual, `Classic ${mode} chart ${role}`).toBe(expected)
    }
  })
}

test('without JavaScript the header links to the theme guide instead of a dead gallery button', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/community')
  const header = page.locator('header')
  await expect(header.locator('[data-theme-picker-trigger]')).toBeHidden()
  const fallback = header.getByRole('link', { name: 'Themes', exact: true })
  await expect(fallback).toBeVisible()
  await expect(fallback).toHaveAttribute('href', '/docs/web#themes')
  const bounds = await fallback.boundingBox()
  expect(bounds?.height).toBeGreaterThanOrEqual(44)
  await fallback.click()
  await expect(page).toHaveURL(/\/docs\/web#themes$/)
  await expect(page.locator('#themes')).toBeInViewport()
  await context.close()
})

test('with JavaScript the gallery button replaces the theme guide link', async ({ page }) => {
  await page.goto('/community')
  const header = page.locator('header')
  await expect(header.locator('[data-theme-picker-trigger]')).toBeVisible()
  await expect(header.getByRole('link', { name: 'Themes', exact: true })).toBeHidden()
})
