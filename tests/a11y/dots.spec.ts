import { expect, type Page, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

const showPreview = async (page: Page, slug: string) => {
  await openPreview(page, slug)

  const preview = page.locator('.component-doc-preview').first()

  await preview.scrollIntoViewIfNeeded()

  return preview
}

const canvasPixels = (page: Page, selector: string) =>
  page
    .locator(`${selector} canvas`)
    .first()
    .evaluate(canvas => (canvas instanceof HTMLCanvasElement ? canvas.toDataURL() : ''))

test('a dot surface hides pending content, announces the change and shows the finished content', async ({ page }) => {
  const preview = await showPreview(page, 'dot-surface')
  const surface = preview.locator('.ui-dot-surface')
  const content = surface.locator('[data-slot="dot-surface-content"]')

  await expect(surface).toHaveAttribute('data-dots', 'live')
  await expect(surface.getByRole('status')).toHaveText('Adding your card')
  await expect(content).toBeHidden()

  await preview.getByRole('button', { name: 'Finish' }).click()

  await expect(surface.getByRole('status')).toHaveText('Card added')
  await expect(surface).toHaveAttribute('data-dots', 'settled')
  await expect(content).toBeVisible()

  await preview.getByRole('button', { name: 'Start again' }).click()
  await expect(content).toBeHidden()
})

test('a dot surface settles at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  const preview = await showPreview(page, 'dot-surface')
  const surface = preview.locator('.ui-dot-surface')

  await expect(surface).toHaveAttribute('data-dots', 'live')

  const before = await canvasPixels(page, '.component-doc-preview .ui-dot-surface')

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, '.component-doc-preview .ui-dot-surface')).toBe(before)

  await preview.getByRole('button', { name: 'Finish' }).click()
  await expect(surface).toHaveAttribute('data-dots', 'settled')
})

test('the motion toggle pauses the page, survives a reload and resumes', async ({ page }) => {
  const preview = await showPreview(page, 'motion-toggle')
  const toggle = preview.getByRole('button', { name: 'Pause motion' })
  const field = '.component-doc-preview .ui-dot-field'

  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(preview.locator('.ui-dot-field')).toHaveAttribute('data-dots', 'live')

  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-ui-motion', 'reduce')

  const paused = await canvasPixels(page, field)

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, field)).toBe(paused)

  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('html')).not.toHaveAttribute('data-ui-motion', 'reduce')
  await preview.scrollIntoViewIfNeeded()

  const resumed = await canvasPixels(page, field)

  await expect.poll(() => canvasPixels(page, field)).not.toBe(resumed)
})

test('an assembling map settles into the real map', async ({ page }) => {
  await page.goto('/docs/components/world-map')

  const map = page.locator('.ui-world-map[data-animated="assemble"]').first()

  await map.scrollIntoViewIfNeeded()
  await expect(map).toHaveAttribute('data-dots', 'settled')
  await expect(map.locator('.ui-world-map__countries').first()).toHaveCSS('opacity', '1')
})

test('dots give way to text and content in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })

  const shapes = await showPreview(page, 'dot-shape')

  await expect(shapes.locator('.ui-dot-shape canvas').first()).toBeHidden()
  await expect(shapes.getByText('100', { exact: true }).first()).toBeVisible()

  const field = await showPreview(page, 'dot-field')

  await expect(field.locator('.ui-dot-field canvas')).toBeHidden()
  await expect(field.getByRole('button', { name: 'Start a trip' })).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('dot shapes keep their text and dot fields keep their content', async ({ page }) => {
    await page.goto('/docs/components/dot-shape')
    await expect(page.locator('.component-doc-preview .ui-dot-shape').first()).toContainText('100')

    await page.goto('/docs/components/dot-field')
    await expect(page.locator('.component-doc-preview').getByRole('heading').first()).toBeVisible()
  })
})
