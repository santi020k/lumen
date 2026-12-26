import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test(`home theme preview switches presets and follows the page scheme at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#themes')

    const section = page.locator('#themes')
    const stage = section.locator('[data-home-themes-stage]')
    const lumen = section.getByRole('button', { name: 'Lumen', exact: true })
    const aura = section.getByRole('button', { name: 'Aura', exact: true })

    await expect(section.getByRole('heading', { level: 2 })).toBeVisible()
    await expect(section).toHaveAttribute('data-ready', 'true')
    await expect(lumen).toHaveAttribute('aria-pressed', 'true')
    await expect(stage).toHaveAttribute('data-lumen-preset', 'default')

    await aura.focus()
    await page.keyboard.press('Enter')
    await expect(stage).toHaveAttribute('data-lumen-preset', 'aura')
    await expect(aura).toHaveAttribute('aria-pressed', 'true')
    await expect(lumen).toHaveAttribute('aria-pressed', 'false')
    await expect(stage.locator('[data-home-themes-label]')).toHaveText('Aura')

    // The preview is a picture of the theme, so its controls stay out of the tab order and the accessibility tree.
    await expect(stage.locator('.home-themes__preview')).toHaveAttribute('inert', '')

    for (const scheme of ['dark', 'light'] as const) {
      await page.evaluate(value => {
        document.documentElement.dataset.theme = `lumen-${value}`
      }, scheme)
      await expect(stage).toHaveAttribute('data-lumen-scheme', scheme)
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })
}

test('home theme choices stay readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } })
  const page = await context.newPage()

  await page.goto('/')

  const section = page.locator('#themes')

  const choices = section.getByRole('group', { name: 'Preview a theme' })
  await expect(choices.getByRole('button')).toHaveCount(10)
  await expect(choices.getByRole('button', { name: 'Mono', exact: true })).toBeVisible()
  await expect(choices.getByRole('button', { name: 'Dots', exact: true })).toBeVisible()
  await expect(section.locator('[data-home-themes-stage]')).toHaveAttribute('data-lumen-preset', 'default')
  await context.close()
})
