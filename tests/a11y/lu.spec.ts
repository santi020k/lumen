import { expect, test as it, test } from '@playwright/test'

for (const width of [390, 1440]) {
  for (const theme of ['light', 'dark']) {
    test(`Lu controls work at ${width}px in ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/docs/lu')
      await page.evaluate(value => {
        document.documentElement.dataset.theme = value
      }, theme)
      const demo = page.locator('[data-lu-demo]')
      const mascot = demo.locator('[data-lu-mascot]')
      await demo.scrollIntoViewIfNeeded()
      await expect(mascot).toHaveAttribute('data-lu-ready', 'true')
      await expect(demo.getByRole('button', { name: 'Play Lu animation' })).toBeEnabled()
      await demo.getByRole('button', { name: 'Thinking', exact: true }).press('Enter')
      await expect(mascot).toHaveAttribute('data-lu-state', 'thinking')
      await expect.poll(() => mascot.getAttribute('data-lu-frame')).not.toBe('0')
      await demo.getByRole('button', { name: 'Pause Lu animation' }).click()
      const frame = await mascot.getAttribute('data-lu-frame')
      await page.waitForTimeout(300)
      await expect(mascot).toHaveAttribute('data-lu-frame', frame ?? '')
      await demo.getByRole('button', { name: 'Celebrate', exact: true }).click()
      await expect(mascot).toHaveAttribute('data-lu-state', 'celebration')
      await expect(mascot).toHaveAttribute('data-lu-state', 'idle')
      await expect(demo.getByRole('button', { name: 'Idle', exact: true })).toHaveAttribute('aria-pressed', 'true')
      await demo.getByRole('button', { name: 'Pause Lu animation' }).click()
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
        .toBeLessThanOrEqual(1)
      await page.locator('.lu-guide-preview').screenshot({ path: testInfo.outputPath('lu-preview.png') })

      // The site's client router must destroy the old instance and mount a new one when the guide returns.
      await page.getByRole('link', { name: 'Lumen UI home' }).click()
      await expect(page).toHaveURL('/')
      await page.goBack()
      await expect(page).toHaveURL('/docs/lu')
      const guide = page.locator('[data-lu-demo]')
      await guide.scrollIntoViewIfNeeded()
      await expect(guide.locator('[data-lu-mascot]')).toHaveAttribute('data-lu-ready', 'true')
      await guide.getByRole('button', { name: 'Thinking', exact: true }).click()
      await expect(guide.locator('[data-lu-mascot]')).toHaveAttribute('data-lu-state', 'thinking')
    })
  }
}

test('Lu keeps reduced-motion poses selectable and updates an existing player when the preference changes', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/docs/lu')
  const demo = page.locator('[data-lu-demo]')
  const mascot = demo.locator('[data-lu-mascot]')
  await demo.scrollIntoViewIfNeeded()
  await expect(mascot).toHaveAttribute('data-lu-ready', 'true')
  await demo.getByRole('button', { name: 'Thinking', exact: true }).click()
  await expect(demo.getByRole('status')).toContainText('Reduced motion')
  await expect(demo.locator('[data-lu-playback]')).toBeDisabled()
  await page.waitForTimeout(600)
  await expect(mascot).toHaveAttribute('data-lu-frame', '0')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(demo.locator('[data-lu-playback]')).toBeEnabled()
  await expect.poll(() => mascot.getAttribute('data-lu-frame')).not.toBe('0')
})

test('Lu retains its accessible still when the atlas cannot load', async ({ page }) => {
  await page.route('**/*lu-sprites*', route => route.abort())
  await page.goto('/docs/lu')
  const demo = page.locator('[data-lu-demo]')
  await demo.scrollIntoViewIfNeeded()
  await expect(demo.getByRole('status')).toContainText('Refresh')
  await expect(demo.locator('[data-lu-mascot] > img')).toBeVisible()
  await expect(demo.locator('[data-lu-controls]')).toHaveAttribute('inert', '')
})

test.describe('Lu without JavaScript', () => {
  it.use({ javaScriptEnabled: false })
  it('preserves the mascot, still pose and integration guide', async ({ page }) => {
    await page.goto('/docs/lu')
    const demo = page.locator('[data-lu-demo]')
    await demo.scrollIntoViewIfNeeded()
    await expect(demo.getByRole('img', { name: /Lu, Lumen/ })).toBeVisible()
    await expect(demo.locator('[data-lu-mascot] > img')).toBeVisible()
    await expect(demo.locator('[data-lu-controls]')).toHaveAttribute('inert', '')
    await expect(page.getByRole('heading', { level: 2, name: 'Where Lu appears' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Use Lu in a Lumen-branded project' })).toBeVisible()
  })
})

for (const width of [390, 1440]) {
  test(`Lu stays decorative on the 404 page and the homepage AI card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })

    await page.goto('/this-path-has-gone-dark')
    const lost = page.locator('.not-found-lu')
    await expect(page.getByRole('heading', { level: 1, name: 'This path has gone dark.' })).toBeVisible()
    await expect(lost).toHaveAttribute('aria-hidden', 'true')
    await expect(lost.locator('img')).toHaveAttribute('alt', '')
    await expect(lost.locator('img')).toBeVisible()

    await page.goto('/#ai-native')
    const card = page.locator('.home-ai__terminal')
    const lu = card.locator('.home-ai__lu')
    await card.scrollIntoViewIfNeeded()
    await expect(lu).toHaveAttribute('aria-hidden', 'true')
    await expect(lu.locator('img')).toBeVisible()

    // Lu stands on the card's top edge without covering the install command's copy button.
    const copy = card.getByRole('button', { name: 'Copy AI skill install command' })
    await expect
      .poll(async () => {
        const [luBox, copyBox] = await Promise.all([lu.boundingBox(), copy.boundingBox()])

        return luBox && copyBox ? copyBox.y - (luBox.y + luBox.height) : -1
      })
      .toBeGreaterThanOrEqual(0)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
      .toBeLessThanOrEqual(1)
  })
}
