import { expect, test } from '@playwright/test'

test('inspect one component at a time and keep the last report if a request fails', async ({ page }) => {
  await page.goto('/docs/parity#quality-dashboard')
  const dashboard = page.locator('[data-quality-dashboard]')
  const name = dashboard.locator('[data-quality-name]')
  const input = dashboard.getByLabel('Find a component')
  const submit = dashboard.getByRole('button', { name: 'View evidence' })

  await expect(name).toHaveText('SearchDialog')
  await expect(dashboard.locator('[data-quality-check]')).toHaveCount(9)
  await input.fill('DotField')
  await input.press('ArrowDown')
  await input.press('Enter')
  await submit.press('Enter')
  await expect(name).toHaveText('DotField')
  await expect(dashboard.locator('[data-quality-platforms]')).toContainText('Astro')

  await page.route('**/quality/Button.json', route => route.abort())
  await input.fill('Button')
  await submit.click()
  await expect(dashboard.locator('[data-quality-status]')).toContainText('Try again')
  await expect(name).toHaveText('DotField')
  await page.unroute('**/quality/Button.json')
  await submit.click()
  await expect(name).toHaveText('Button')
})
