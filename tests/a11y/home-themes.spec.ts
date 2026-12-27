import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test(`home dashboard switches themes and keeps its own scheme at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const workbench = page.locator('[data-home-workbench]')
    const app = workbench.locator('[data-home-workbench-app]')
    const themes = workbench.getByRole('group', { name: 'Preview a theme' })
    const lumen = themes.getByRole('button', { name: 'Lumen', exact: true })
    const aura = themes.getByRole('button', { name: 'Aura', exact: true })

    await expect(workbench).toHaveAttribute('data-ready', 'true')
    await expect(themes.getByRole('button')).toHaveCount(10)
    await expect(lumen).toHaveAttribute('aria-pressed', 'true')

    await aura.focus()
    await page.keyboard.press('Enter')
    await expect(app).toHaveAttribute('data-lumen-preset', 'aura')
    await expect(aura).toHaveAttribute('aria-pressed', 'true')
    await expect(lumen).toHaveAttribute('aria-pressed', 'false')

    // The chosen theme survives a page scheme change, and the example keeps the opposite scheme.
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'lumen-dark'
    })
    await expect(app).toHaveAttribute('data-theme', 'lumen-light')
    await expect(app).toHaveAttribute('data-lumen-preset', 'aura')

    await lumen.click()
    await expect(app).toHaveAttribute('data-lumen-preset', 'default')

    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })
}

test('home theme buttons stay out of the way without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } })
  const page = await context.newPage()

  await page.goto('/')

  await expect(page.locator('[data-home-workbench-themes]')).toBeHidden()
  await expect(page.locator('[data-home-workbench-app]')).toBeVisible()
  await context.close()
})

test('homepage demos keep typed values and announce the simulated result', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#new')
  const name = page.locator('#home-look-name')
  await name.fill('Ada')
  const form = page.locator('[data-home-look-form]')
  for (const variant of ['filled', 'underline', 'quiet', 'soft', 'inset', 'outline']) {
    const button = page.locator(`[data-home-look="${variant}"]`)
    await button.press('Enter')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(form).toHaveAttribute('data-ui-field-variant', variant)
    await expect(name).toHaveValue('Ada')
  }
  const status = page.locator('[data-home-status-text]')
  await page.locator('[data-home-status-run="error"]').press('Enter')
  await expect(status).toHaveText('Publishing…')
  await expect(status).toHaveText('Couldn’t publish. Try again.')
  await page.locator('[data-home-status-run="success"]').press('Enter')
  await expect(status).toHaveText('Published')
})
