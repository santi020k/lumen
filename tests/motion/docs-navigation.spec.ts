import { expect, type Page, test } from '@playwright/test'

// Record the swap itself so a slow frame cannot race transition cleanup.
const recordSwaps = async (page: Page) => {
  await page.evaluate(() => {
    document.addEventListener('astro:after-swap', () => {
      const root = document.documentElement
      root.dataset.swapMotion = root.dataset.uiRouteMotion ?? 'none'
      root.dataset.swapTitle =
        document.querySelector<HTMLElement>(
          '.component-doc-hero h1, [data-component-card] h3[style*="view-transition-name"]'
        )?.style.viewTransitionName || 'none'
    })
  })
}

test('section navigation reverses on Back and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    document.addEventListener(
      'astro:page-load',
      () => {
        document.documentElement.dataset.routerReady = 'true'
      },
      { once: true }
    )
  })
  await page.goto('/blog')
  await expect(page.locator('html')).toHaveAttribute('data-router-ready', 'true')
  await recordSwaps(page)
  const root = page.locator('html')
  const community = page.locator('.docs-nav-link[href="/community"]')
  await community.press('Enter')
  await expect(root).toHaveAttribute('data-swap-motion', 'next')
  await expect(root).not.toHaveAttribute('data-ui-route-motion')
  await page.goBack()
  await expect(root).toHaveAttribute('data-swap-motion', 'prev')
  await expect(root).not.toHaveAttribute('data-ui-route-glide')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await community.press('Enter')
  await expect(root).toHaveAttribute('data-swap-motion', 'none')
})

test('the catalog title travels to the component heading and back, then releases its name', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/docs/components')
  await recordSwaps(page)
  const root = page.locator('html')
  const card = page.locator('[data-component-card] h3 a[href="/docs/components/button"]')
  await card.scrollIntoViewIfNeeded()
  await card.click()
  await expect(root).toHaveAttribute('data-swap-title', 'docs-component-title')
  await expect(root).toHaveAttribute('data-swap-motion', 'none')
  await expect(page.locator('.component-doc-hero h1')).toHaveCSS('view-transition-name', 'none')
  await page.goBack()
  await expect(card).toBeVisible()
  await expect(root).toHaveAttribute('data-swap-title', 'docs-component-title')
  await expect(page.locator('[data-component-card] h3[style*="view-transition-name"]')).toHaveCount(0)
})
