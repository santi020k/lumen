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

test('a dot veil opens from a press on its dots', async ({ page }) => {
  const preview = await showPreview(page, 'dot-veil')
  const veil = preview.locator('.ui-dot-veil')
  const content = veil.locator('[data-slot="dot-veil-content"]')

  await expect(veil).toHaveAttribute('data-dots', 'live')
  await expect(content).toHaveAttribute('inert', '')
  await expect(content).toBeHidden()

  await veil.locator('[data-slot="dot-veil-frame"]').click()
  await expect(content).toBeVisible()
  await expect(content).not.toHaveAttribute('inert', '')
  await expect(veil.getByRole('button', { name: 'Hide the ending' })).toHaveAttribute('aria-expanded', 'true')
  await expect(veil).toHaveAttribute('data-dots', 'settled')
})

test('a dot veil keeps its dots still and clears them at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  const preview = await showPreview(page, 'dot-veil')
  const veil = preview.locator('.ui-dot-veil')

  await expect(veil).toHaveAttribute('data-dots', 'live')

  const before = await canvasPixels(page, '.component-doc-preview .ui-dot-veil')

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, '.component-doc-preview .ui-dot-veil')).toBe(before)

  await veil.getByRole('button', { name: 'Show the ending' }).click()
  await expect(veil).toHaveAttribute('data-dots', 'settled')
})

test('a dotted secret value draws its mask and shows the value it requests', async ({ page }) => {
  await openPreview(page, 'secret-value')

  const root = page.locator('.component-doc-variant-preview .ui-secret-value[data-mask="dots"]')

  await root.scrollIntoViewIfNeeded()
  await expect(root).toHaveAttribute('data-dots', 'live')
  await expect(root).not.toContainText('demo-0000-0000')

  await root.getByRole('button', { name: 'Show Recovery code' }).click()
  await expect(root.locator('[data-slot="secret-value-text"]')).toHaveText('demo-0000-0000')
  await expect(root).toHaveAttribute('data-dots', 'settled')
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

test('planned routes move on an assembled map and finished routes rest', async ({ page }) => {
  await page.goto('/docs/components/world-map')

  const map = page.locator('.component-doc-variant-preview .ui-world-map').filter({
    has: page.locator('.ui-world-map__route')
  })
  const planned = map.locator('.ui-world-map__route[data-status="planned"]')
  const done = map.locator('.ui-world-map__route[data-status="done"]').first()

  await map.scrollIntoViewIfNeeded()
  await expect(map).toHaveAttribute('data-dots', 'settled')
  await expect(done).not.toHaveAttribute('data-dots', '')
  await expect(planned).toHaveAttribute('data-dots', '')

  // The canvas draws the moving dots only while motion is allowed.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(planned).not.toHaveAttribute('data-dots', '')
  await expect(planned).toHaveCSS('opacity', '1')
})

test('dots give way to text and content in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })

  const shapes = await showPreview(page, 'dot-shape')

  await expect(shapes.locator('.ui-dot-shape canvas').first()).toBeHidden()
  await expect(shapes.getByText('100', { exact: true }).first()).toBeVisible()

  const field = await showPreview(page, 'dot-field')

  await expect(field.locator('.ui-dot-field canvas')).toBeHidden()
  await expect(field.getByRole('button', { name: 'Start a trip' })).toBeVisible()

  const covered = await showPreview(page, 'dot-veil')

  await expect(covered.locator('.ui-dot-veil canvas')).toBeHidden()
  await expect(covered.locator('[data-slot="dot-veil-frame"]')).toHaveCSS('outline-style', 'dashed')
  await covered.getByRole('button', { name: 'Show the ending' }).click()
  await expect(covered.locator('[data-slot="dot-veil-content"]')).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('dot shapes keep their text and dot fields keep their content', async ({ page }) => {
    await page.goto('/docs/components/dot-shape')
    await expect(page.locator('.component-doc-preview .ui-dot-shape').first()).toContainText('100')

    await page.goto('/docs/components/dot-field')
    await expect(page.locator('.component-doc-preview').getByRole('heading').first()).toBeVisible()
  })

  test('a dot veil shows its content and no button', async ({ page }) => {
    await page.goto('/docs/components/dot-veil')

    const veil = page.locator('.component-doc-preview .ui-dot-veil')

    await expect(veil.locator('[data-slot="dot-veil-content"]')).toBeVisible()
    await expect(veil.getByRole('button')).toHaveCount(0)
  })
})
