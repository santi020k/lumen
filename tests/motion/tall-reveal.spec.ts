import { expect, type Locator, type Page, test } from '@playwright/test'

const ids = ['false-single', 'false-group', 'true-single', 'true-group']
const visible = async (root: Locator, id: string) => {
  await expect(root).toHaveClass(/is-revealed/)
  const content = id.endsWith('group') ? root.locator(':scope > *') : root
  for (const item of await content.all()) await expect(item).toHaveCSS('opacity', '1')
}
const setText = async (page: Page, size: number) => {
  await page.evaluate(value => { document.documentElement.style.fontSize = `${value}%` }, size)
  await expect(page.locator('html')).toHaveCSS('font-size', `${16 * size / 100}px`)
}

for (const framework of ['astro', 'react', 'elements']) {
  for (const width of [390, 1440]) {
    for (const size of [100, 200]) {
      test(`${framework}: tall reveals at ${width}px and ${size}% text`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        for (const id of ids) {
          await page.goto(`/internal/tall-reveal/${framework}`)
          await setText(page, size)
          const root = page.locator(`[data-tall-id="${id}"]`)
          await expect(root).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
          await page.evaluate(() => { scrollTo(0, 0) })
          await expect(root).not.toHaveClass(/is-revealed/)
          const maximumRatio = await root.evaluate(element => innerHeight / element.getBoundingClientRect().height)
          expect(maximumRatio, 'A full viewport cannot meet the default 15% threshold').toBeLessThan(0.15)
          // Native scrolling, with only a sliver of the target entering the viewport.
          await root.evaluate(element => {
            scrollTo(0, scrollY + element.getBoundingClientRect().top - innerHeight + 40)
          })
          await visible(root, id)
          await root.getByRole('button').last().scrollIntoViewIfNeeded()
          await visible(root, id)
          await expect(root.getByRole('button').last()).toBeInViewport()
          // Reflow after entry must not leave content hidden.
          await setText(page, size === 100 ? 200 : 100)
          await root.getByRole('button').last().scrollIntoViewIfNeeded()
          await visible(root, id)
          await page.evaluate(() => { scrollTo(0, 0) })
          if (id.startsWith('false')) await expect(root).not.toHaveClass(/is-revealed/)
          else await visible(root, id)
          await root.getByRole('button').last().scrollIntoViewIfNeeded()
          await visible(root, id)
          await setText(page, size)
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      })
    }
  }
  test(`${framework}: custom thresholds also reveal short content on entry`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(`/internal/tall-reveal/${framework}`)
    const root = page.locator('[data-tall-id="false-single"]')
    await expect(root).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    // This fixture uses threshold 0.5. Resize it while it is still offscreen.
    await root.locator('.tall-content').evaluate(element => { element.style.minHeight = '6rem' })
    await expect(root).not.toHaveClass(/is-revealed/)
    expect(await root.evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(900)
    await root.evaluate(element => {
      scrollTo(0, scrollY + element.getBoundingClientRect().top - innerHeight + 12)
    })
    await visible(root, 'false-single')
    const ratio = await root.evaluate(element => {
      const rect = element.getBoundingClientRect()
      return Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top)) / rect.height
    })
    expect(ratio).toBeGreaterThan(0)
    expect(ratio).toBeLessThan(0.5)
  })
  for (const fallback of ['reduced-motion', 'missing-observer', 'no-javascript'] as const) {
    test(`${framework}: tall content remains visible with ${fallback}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: fallback !== 'no-javascript', reducedMotion: fallback === 'reduced-motion' ? 'reduce' : 'no-preference' })
      if (fallback === 'missing-observer') {
        await context.addInitScript(() => { Object.defineProperty(window, 'IntersectionObserver', { value: undefined }) })
      }
      const page = await context.newPage()
      await page.goto(`/internal/tall-reveal/${framework}`)
      await setText(page, 200)
      for (const id of ids) {
        const root = page.locator(`[data-tall-id="${id}"]`)
        const content = id.endsWith('group') ? root.locator(':scope > *') : root
        for (const item of await content.all()) await expect(item).toHaveCSS('opacity', '1')
      }
      await context.close()
    })
  }
}
