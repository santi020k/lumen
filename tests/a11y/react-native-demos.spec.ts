import { expect, test } from '@playwright/test'

const demoPath = '/docs/react-native/demos/text'
const docsPath = '/docs/react-native/components/text'
const rawPath = '/native-previews/react-native-live/index.html?embed=true&component=Text'

// Demos repeat the live preview already embedded in each component page, so they stay out of the index
// and the sitemap (apps/docs/src/lib/seo.ts) while still linking readers to that documentation.
test('the component demo stays out of search results and links to its documentation', async ({ page }) => {
  const response = await page.goto(demoPath)

  expect(response?.ok()).toBe(true)
  await expect(page.getByRole('heading', { level: 1, name: 'Text React Native demo' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^noindex, follow\b/u)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Read Text documentation' })).toHaveAttribute('href', docsPath)

  const banner = page.frameLocator('iframe[title="Text interactive preview"]').locator('#preview-docs-banner')
  await expect(banner).toBeAttached()
  await expect(banner).toBeHidden()
})

test('a raw preview opened directly links to the matching component documentation', async ({ page }) => {
  const response = await page.goto(rawPath)

  expect(response?.ok()).toBe(true)
  await expect(page.getByRole('complementary', { name: 'React Native preview documentation' })).toBeVisible()
  const docsLink = page.getByRole('link', { name: 'Read the React Native preview documentation' })

  await expect(docsLink).toHaveAttribute('href', docsPath)
  await expect(docsLink).toHaveCSS(
    'color',
    await page.locator('#preview-docs-banner').evaluate(banner => getComputedStyle(banner).color)
  )
  await docsLink.hover()
  await expect(docsLink).toHaveCSS('text-decoration-thickness', '2px')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^noindex\b/u)
})
