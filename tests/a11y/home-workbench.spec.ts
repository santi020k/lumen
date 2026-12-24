import { expect, test } from '@playwright/test'

test('the Atlas film loads on request and keeps the selected cut until the dialog closes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const trigger = page.getByRole('button', { name: 'Watch 15s demo' })
  const dialog = page.getByRole('dialog', { name: 'Atlas launch' })
  const video = page.locator('#atlas-film video')

  await expect(trigger).toBeVisible()
  await expect(video).toHaveAttribute('preload', 'none')
  await expect(video).not.toHaveAttribute('src')
  await trigger.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(video).toHaveAttribute('src', '/launch/atlas-launch.mp4')
  await expect(video).toHaveJSProperty('controls', true)

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(video).toHaveAttribute('src', '/launch/atlas-launch.mp4')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(video).toHaveJSProperty('paused', true)
  await expect(trigger).toBeFocused()

  await trigger.click()
  await expect(video).toHaveAttribute('src', '/launch/atlas-launch-vertical.mp4')
  await dialog.getByRole('button', { name: 'Close demo' }).click()
  await expect(dialog).toBeHidden()
  await expect(video).toHaveJSProperty('paused', true)
})

test.describe('Atlas film without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('links directly to the video', async ({ page }) => {
    await page.goto('/')
    const link = page.getByRole('link', { name: 'Watch 15s demo' })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/launch/atlas-launch.mp4')
  })
})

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
