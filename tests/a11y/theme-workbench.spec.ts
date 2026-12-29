import { expect, test } from '@playwright/test'

test('theme typography remains the default and can be restored after an override', async ({ page }) => {
  await page.goto('/docs/theme-playground')
  await expect(page.locator('[data-theme-playground]')).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  const font = page.locator('#theme-font-family')
  const preview = page.locator('#theme-playground-preview')
  const opposite = page.locator('[data-theme-comparison]')
  const output = page.locator('[data-ui-theme-output]')

  await expect(font).toHaveValue('default')
  await expect(preview).toHaveCSS('--ui-font', /Lumen Inter/u)
  await expect(opposite).toHaveCSS('--ui-font', /Lumen Inter/u)
  await expect(output).toHaveValue(/--ui-font: "Lumen Inter"/u)

  await font.selectOption('sans', { force: true })
  await expect(preview).toHaveCSS('--ui-font', 'ui-sans-serif, system-ui, sans-serif')
  await expect(output).toHaveValue(/--ui-font: ui-sans-serif, system-ui, sans-serif;/u)
  await font.selectOption('default', { force: true })
  await expect(preview).toHaveCSS('--ui-font', /Lumen Inter/u)
  await expect(output).toHaveValue(/--ui-font: "Lumen Inter"/u)

  await page.locator('[data-ui-theme-preset="glass"]').click()
  await expect(preview).toHaveCSS('--ui-font', /Lumen Inter/u)
  await page.locator('[data-ui-theme-preset="default"]').click()
  await expect(preview).toHaveCSS('--ui-font', /Lumen Inter/u)
  await expect(opposite).toHaveCSS('--ui-font', /Lumen Inter/u)
})

test('font and elevation update independently and generated comparison follows the chosen hue', async ({ page }) => {
  await page.goto('/docs/theme-playground')
  await expect(page.locator('[data-theme-playground]')).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  const preview = page.locator('#theme-playground-preview')
  const opposite = page.locator('[data-theme-comparison]')
  const output = page.locator('[data-ui-theme-output]')
  await page.locator('#theme-font-family').selectOption('serif', { force: true })
  await expect(preview).toHaveCSS('--ui-font', 'ui-serif, Georgia, serif')
  await expect(output).toHaveValue(/--ui-font: ui-serif, Georgia, serif;/u)
  await page.locator('#theme-elevation').selectOption('flat', { force: true })
  await expect(preview).toHaveCSS('--ui-shadow-md', 'none')
  await expect(opposite).toHaveCSS('--ui-shadow-md', 'none')
  await expect(opposite).toHaveCSS('--brand', /^264 /u)
  await page.locator('#theme-brand-hue-value').fill('180')
  await expect(opposite).toHaveCSS('--brand', /^180 /u)
  await page.locator('[data-ui-theme-scheme="dark"]').click()
  await expect(preview).toHaveCSS('color-scheme', 'dark')
  await expect(opposite).toHaveCSS('color-scheme', 'light')
  await expect(opposite).toHaveCSS('--brand', /^180 /u)
})

for (const preset of ['glass', 'custom']) {
  test(`shared ${preset} workbench reload preserves preview, export and controls`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: (value: string) => {
            document.documentElement.dataset.testCopiedLink = value
            return Promise.resolve()
          }
        }
      })
    })
    await page.goto('/docs/theme-playground')
    const builder = page.locator('[data-theme-playground]')
    await expect(builder).toHaveAttribute('data-ui-theme-builder-bound', 'true')
    await page.locator(`[data-ui-theme-preset="${preset}"]`).click()
    await page.locator('[data-ui-theme-scheme="dark"]').click()
    await page.locator('[data-ui-theme-mode="manual"]').click()
    await page.locator('#theme-primary-hex').fill('#287a5c')
    await page.locator('#theme-secondary-hex').fill('#864ab0')
    await page.locator('#theme-radius-scale').fill('1.6')
    await page.locator('#theme-spacing-scale').fill('1.2')
    await page.locator('#theme-font-family').selectOption('mono', { force: true })
    await page.locator('#theme-elevation').selectOption('flat', { force: true })
    await page.locator('#theme-density').selectOption('compact', { force: true })
    await page.locator('#theme-state').selectOption('readonly', { force: true })
    const output = await page.locator('[data-ui-theme-output]').inputValue()
    const oppositeStyle = await page.locator('[data-theme-comparison]').getAttribute('style')
    await page.locator('[data-theme-share]').click()
    const link = await page.locator('html').getAttribute('data-test-copied-link')
    if (!link) throw new Error('Share action did not produce a link')

    await page.goto(link)
    await expect(builder).toHaveAttribute('data-ui-theme-builder-bound', 'true')
    await expect(page.locator('[data-ui-theme-output]')).toHaveValue(output)
    await expect(page.locator(`[data-ui-theme-preset="${preset}"]`)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-ui-theme-mode="manual"]')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('#theme-font-family')).toHaveValue('mono')
    await expect(page.locator('#theme-density')).toHaveValue('compact')
    await expect(page.locator('#theme-state-field')).toHaveAttribute('readonly', '')
    await expect(page.locator('#theme-playground-preview')).toHaveAttribute('data-ui-density', 'compact')
    await expect(page.locator('[data-theme-comparison]')).toHaveAttribute('style', oppositeStyle ?? '')
  })
}

test('sharing provides an address-bar fallback when clipboard API is absent', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/docs/theme-playground')
  await expect(page.locator('[data-theme-playground]')).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  await page.locator('[data-theme-share]').click()
  await expect(page.locator('[data-theme-share-status]')).toContainText('address bar')
  expect(new URL(page.url()).hash).toContain('theme-density=comfortable')
  expect(errors).toEqual([])
})

test('workbench controls reconnect after client navigation away and back', async ({ page }) => {
  await page.goto('/docs/theme-playground')
  await expect(page.locator('[data-theme-playground]')).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  await page.locator('a[href="/docs/web/themes"]').first().click()
  await page.waitForURL(/\/docs\/web\/themes$/u)
  await page.goBack()
  await expect(page).toHaveURL(/\/docs\/theme-playground$/u)
  await expect(page.locator('[data-theme-playground]')).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  await page.locator('#theme-density').selectOption('spacious', { force: true })
  await expect(page.locator('#theme-playground-preview')).toHaveAttribute('data-ui-density', 'spacious')
  await page.locator('#theme-state').selectOption('disabled', { force: true })
  await expect(page.locator('#theme-state-field')).toBeDisabled()
  await page.locator('#theme-brand-hue-value').fill('90')
  await expect(page.locator('[data-theme-comparison]')).toHaveCSS('--brand', /^90 /u)
})

test('appearance gallery compares every scoped Lumen theme in light and dark', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-theme', 'lumen-light')
  })
  await page.goto('/docs/theme-playground')

  const gallery = page.locator('[data-theme-gallery]')
  const tiles = gallery.locator('li[data-lumen-preset]')

  await expect(gallery).toHaveAttribute('data-ready', 'true')
  await expect(tiles).toHaveCount(11)
  const dots = gallery.locator('li[data-lumen-preset="dots"]')
  await expect(dots).toHaveCSS('--canvas', '36 20% 97%')
  await expect(gallery.getByRole('heading', { level: 3, name: 'Mono', exact: true })).toBeVisible()
  await expect(gallery.getByRole('heading', { level: 3, name: 'Classic' })).toBeVisible()
  await expect(gallery.locator('li[data-lumen-preset="signal"]')).toHaveAttribute('data-lumen-scheme', 'light')

  await gallery
    .getByRole('group', { name: 'Appearance gallery color scheme' })
    .getByRole('radio', { name: 'Dark' })
    .check()

  for (const tile of await tiles.all()) {
    await expect(tile).toHaveAttribute('data-lumen-scheme', 'dark')
    await expect(tile).toHaveCSS('color-scheme', 'dark')
  }

  await expect(dots).toHaveCSS('--canvas', '24 8% 5%')
  const paperCanvas = await gallery
    .locator('li[data-lumen-preset="paper"]')
    .evaluate(node => getComputedStyle(node).getPropertyValue('--canvas').trim())
  const voltageCanvas = await gallery
    .locator('li[data-lumen-preset="voltage"]')
    .evaluate(node => getComputedStyle(node).getPropertyValue('--canvas').trim())

  expect(paperCanvas).not.toBe(voltageCanvas)

  // Studio's dark tile uses its pure grey canvas and the compact 32px control height.
  const studio = gallery.locator('li[data-lumen-preset="studio"]')
  await expect(studio.getByRole('heading', { level: 3, name: 'Studio' })).toBeVisible()
  await expect(studio).toHaveCSS('--canvas', '0 0% 4%')
  await expect(studio).toHaveCSS('--ui-density-control-height', '2rem')

  // Aura's dark tile paints its progress bar with the light-stop gradient over the solid brand.
  const aura = gallery.locator('li[data-lumen-preset="aura"]')
  await expect(aura.getByRole('heading', { level: 3, name: 'Aura' })).toBeVisible()
  await expect(aura).toHaveCSS('--canvas', '246 30% 6%')
  await expect(aura.getByRole('button', { name: 'Publish' })).toHaveCSS('background-color', 'rgb(92, 204, 152)')
  await expect(aura.locator('.ui-progress__bar')).toHaveCSS('background-image', /^linear-gradient\(/u)
  await expect(aura.locator('.ui-progress__bar')).toHaveCSS('background-color', 'rgb(147, 145, 247)')
})

test('the theme workspace keeps edits across motion changes and restores its sample tasks', async ({ page }) => {
  await page.goto('/docs/theme-playground#theme-motion=calm')
  const preview = page.locator('#theme-playground-preview')
  await expect(preview).toHaveAttribute('data-ui-motion', 'calm')
  const input = preview.getByLabel('New task')
  await input.fill('Check <draft> translations')
  await input.press('Enter')
  await expect(input).toBeFocused()
  const task = preview.getByRole('checkbox', { name: 'Check <draft> translations' })
  await expect(task).not.toBeChecked()
  await task.press('Space')
  await page.locator('#theme-motion').selectOption('reduce', { force: true })
  await expect(preview).toHaveAttribute('data-ui-motion', 'reduce')
  await expect(task).toBeChecked()
  await expect(preview.locator('[data-task-count]')).toHaveText('2 of 4 done')
  await preview.getByRole('button', { name: 'Reset tasks' }).click()
  await expect(task).toHaveCount(0)
  await expect(preview.locator('[data-task-count]')).toHaveText('1 of 3 done')
})
