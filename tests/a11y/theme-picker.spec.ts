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
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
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
