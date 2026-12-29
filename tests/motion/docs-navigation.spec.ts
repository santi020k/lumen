import { expect, type Page, test } from '@playwright/test'

// Astro replaces the root attributes at each swap. Mark the incoming route only after its
// scripts have run, so Back cannot race the previous navigation on software-rendered WebKit.
const trackNavigation = async (page: Page) => {
  await page.addInitScript(() => {
    document.addEventListener('astro:page-load', () => {
      document.documentElement.dataset.loadedRoute = location.pathname
    })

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

const waitForRoute = async (page: Page, path: string) => {
  await expect(page.locator('html')).toHaveAttribute('data-loaded-route', path, { timeout: 20_000 })
}

test('section navigation reverses on Back and respects reduced motion', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await trackNavigation(page)
  await page.goto('/blog')
  await waitForRoute(page, '/blog')
  const root = page.locator('html')
  const community = page.locator('.docs-nav-link[href="/community"]')
  await community.press('Enter')
  await waitForRoute(page, '/community')
  await expect(root).toHaveAttribute('data-swap-motion', 'next')
  await expect(root).not.toHaveAttribute('data-ui-route-motion')
  await page.goBack()
  await waitForRoute(page, '/blog')
  await expect(root).toHaveAttribute('data-swap-motion', 'prev')
  await expect(root).not.toHaveAttribute('data-ui-route-glide')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await community.press('Enter')
  await waitForRoute(page, '/community')
  await expect(root).toHaveAttribute('data-swap-motion', 'none')
})

test('the catalog title travels to the component heading and back, then releases its name', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await trackNavigation(page)
  await page.goto('/docs/components')
  await waitForRoute(page, '/docs/components')
  const root = page.locator('html')
  const card = page.locator('[data-component-card] h3 a[href="/docs/components/button"]')
  await card.scrollIntoViewIfNeeded()
  await card.click()
  await waitForRoute(page, '/docs/components/button')
  await expect(root).toHaveAttribute('data-swap-title', 'docs-component-title')
  await expect(root).toHaveAttribute('data-swap-motion', 'none')
  await expect(page.locator('.component-doc-hero h1')).toHaveCSS('view-transition-name', 'none')
  await page.goBack()
  await waitForRoute(page, '/docs/components')
  await expect(card).toBeVisible()
  await expect(root).toHaveAttribute('data-swap-title', 'docs-component-title')
  await expect(page.locator('[data-component-card] h3[style*="view-transition-name"]')).toHaveCount(0)
})
