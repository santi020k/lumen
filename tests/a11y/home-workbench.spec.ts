import { expect, test } from '@playwright/test'

for (const [pageTheme, example] of [
  ['lumen-light', 'lumen-dark'],
  ['lumen-dark', 'lumen-light'],
  ['santi020k-mono-dark', 'santi020k-mono-light']
] as const) {
  test(`home example starts in the opposite scheme of ${pageTheme}`, async ({ page }) => {
    await page.addInitScript(value => {
      localStorage.setItem('lumen-theme', value)
    }, pageTheme)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const app = page.locator('[data-home-workbench-app]')

    await expect(page.locator('[data-home-workbench]')).toHaveAttribute('data-ready', 'true')
    await expect(app).toHaveAttribute('data-theme', example)

    const scheme = app.getByRole('group', { name: 'Color scheme of the example' })
    const next = pageTheme.endsWith('dark') ? 'Dark' : 'Light'

    await scheme.getByRole('radio', { checked: true }).focus()
    await page.keyboard.press(next === 'Dark' ? 'ArrowRight' : 'ArrowLeft')
    await expect(scheme.getByRole('radio', { name: next })).toBeChecked()
    await expect(app).toHaveAttribute('data-theme', pageTheme)
  })
}

test('home example tasks update the count and the progress bar from the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('[data-home-workbench]')).toHaveAttribute('data-ready', 'true')

  const tasks = page.locator('[data-home-workbench-tasks]')
  const progress = tasks.getByRole('progressbar', { name: 'Launch tasks' })

  await tasks.getByRole('checkbox', { name: 'Test checkout on mobile' }).focus()
  await page.keyboard.press('Space')
  await expect(tasks.getByText('3 of 4 done')).toBeVisible()
  await expect(progress).toHaveAttribute('aria-valuenow', '3')

  await tasks.getByRole('textbox', { name: 'New task' }).fill('Book the launch call')
  await page.keyboard.press('Enter')
  await expect(tasks.getByRole('checkbox', { name: 'Book the launch call' })).not.toBeChecked()
  await expect(tasks.getByText('3 of 5 done')).toBeVisible()
  await expect(progress).toHaveAttribute('aria-valuemax', '5')
})

test('home example outlines the part that a listed component draws', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const link = page.getByRole('link', { name: 'LineChart documentation' })

  await expect(link).toHaveAttribute('href', '/docs/components/line-chart')
  await page.locator('.home-workbench__tool summary').first().focus()
  await page.keyboard.press('Tab')
  await expect(link).toBeFocused()
  await expect(page.locator('[data-part="line-chart"]')).toHaveCSS('outline-style', 'solid')
})
