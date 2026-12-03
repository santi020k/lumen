import { expect, test } from '@playwright/test'

import { createLumenPalette } from '../../packages/core/src/theme-palette.js'

const primary = createLumenPalette({ brand: '#2563eb' })
const nested = createLumenPalette({ brand: '#0f766e' })

test('palette colors follow nested schemes and presets without leaking across palettes', async ({ page }) => {
  await page.goto('/internal/palette-colors')
  for (const [id, colors] of [
    ['palette-light', primary.light],
    ['palette-dark', primary.dark],
    ['palette-preset', primary.light],
    ['palette-nested', nested.dark],
    ['palette-nested-light', nested.light],
    ['palette-sibling', primary.light]
  ] as const) {
    const surface = page.locator(`#${id}`)
    await expect(surface).toHaveCSS('--canvas', colors.canvas)
    await expect(surface).toHaveCSS('--brand-solid', colors['brand-solid'])
  }
})

test('hover preserves a contrast-fitted brand fill', async ({ page }) => {
  await page.goto('/internal/palette-colors')
  const button = page.getByRole('button', { name: 'Light action', exact: true })
  const fill = await button.evaluate(element => getComputedStyle(element).backgroundColor)
  const label = await button.evaluate(element => getComputedStyle(element).color)
  await button.hover()
  await expect(button).toHaveCSS('background-color', fill)
  await expect(button).toHaveCSS('color', label)
})
