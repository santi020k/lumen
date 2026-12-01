import { expect, type Page, test } from '@playwright/test'

type NavigationLayout = 'mobile' | 'bar' | 'rail'

const layoutFor = (width: number): NavigationLayout => {
  if (width >= 1280) return 'rail'

  return width >= 1024 ? 'bar' : 'mobile'
}

const expectAlignedNavigation = async (page: Page, width: number): Promise<void> => {
  const layout = layoutFor(width)
  const selector = layout === 'rail' ? '[data-docs-page-rail]' : '[data-docs-page-bar]'

  await expect
    .poll(async () =>
      page.locator(selector).evaluate((element, mode) => {
        const header = document.querySelector('.docs-site-header')

        if (!header) throw new Error('Missing documentation header')

        const headerBottom = header.getBoundingClientRect().bottom
        const top = element.getBoundingClientRect().top

        // Phones and tablets keep the page bar flush under the (possibly hidden) site header.
        if (mode === 'mobile') return Math.abs(top - Math.max(0, headerBottom))

        const sidebar = document.querySelector('[data-docs-sidebar]')

        if (!sidebar) throw new Error('Missing documentation sidebar')

        const sidebarTop = sidebar.getBoundingClientRect().top

        if (mode === 'rail') return Math.abs(top - sidebarTop)

        // The desktop bar sticks flush under the header and paints the gap above its visible box.
        const box = element.querySelector('.docs-mobile-navigation-bar__header')

        if (!box) throw new Error('Missing documentation page bar box')

        return Math.max(Math.abs(top - headerBottom), Math.abs(box.getBoundingClientRect().top - sidebarTop))
      }, layout)
    )
    .toBeLessThan(1)
}

for (const theme of ['lumen-light', 'lumen-dark']) {
  for (const width of [390, 768, 1023, 1024, 1440]) {
    test(`sticky documentation navigation aligns at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.addInitScript(value => {
        localStorage.setItem('lumen-theme', value)
      }, theme)
      await page.goto('/docs/web/tailwind')
      await expect(
        page.locator(`[data-docs-page-navigation="${layoutFor(width) === 'rail' ? 'rail' : 'bar'}"]`)
      ).toBeVisible()

      for (const top of [300, 1000, 600]) {
        await page.evaluate(value => {
          window.scrollTo({ top: value, behavior: 'instant' })
        }, top)
        await expectAlignedNavigation(page, width)
      }
    })
  }

  test(`sticky documentation bars follow header resizing in ${theme}`, async ({ page }) => {
    await page.addInitScript(value => {
      localStorage.setItem('lumen-theme', value)
    }, theme)
    await page.goto('/docs/web/tailwind')

    for (const fontSize of ['100%', '200%']) {
      await page.evaluate(value => {
        document.documentElement.style.fontSize = value
      }, fontSize)

      for (const width of [390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate(() => {
          window.scrollTo({ top: 1000, behavior: 'instant' })
        })
        await expectAlignedNavigation(page, width)
      }
    }
  })
}
