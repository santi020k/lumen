import { expect, test } from '@playwright/test'

for (const path of ['/', '/docs', '/docs/lu']) {
  test(`${path} keeps the site free of mascot artwork and links`, async ({ page }) => {
    const response = await page.goto(path)
    if (path === '/docs/lu') {
      expect(response?.status()).toBe(404)
      await expect(page.getByRole('link', { name: 'Return home' })).toBeVisible()
    }
    await expect(page.locator('.docs-site-footer')).toBeAttached()
    await expect(
      page.locator(
        'a[href="/docs/lu"], [data-lu-mascot], [data-dot-notice="lu"], .lu-walk, .home-ai__lu, .not-found-lu'
      )
    ).toHaveCount(0)
  })
}
