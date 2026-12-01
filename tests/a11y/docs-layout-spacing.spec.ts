import { expect, test } from '@playwright/test'

for (const direction of ['ltr', 'rtl']) {
  test(`docs overview reflows at 320px with 200% text in ${direction}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/docs')
    await page.evaluate(value => {
      document.documentElement.dir = value
      document.documentElement.style.fontSize = '200%'
    }, direction)
    await page.evaluate(() => document.fonts.ready)

    const hero = page.locator('.docs-page-hero')
    const heading = hero.getByRole('heading', { level: 1 })
    const summary = page.locator('[data-docs-page-navigation] summary')
    const browse = page.getByRole('button', { name: 'Browse all documentation' })

    for (const text of [
      heading,
      hero.getByText('Lumen documentation', { exact: true }),
      summary,
      page.locator('#foundations-title')
    ]) {
      expect(
        await text.evaluate(element => {
          const bounds = element.getBoundingClientRect()
          const range = document.createRange()

          range.selectNodeContents(element)

          return (
            bounds.left >= 0 &&
            bounds.right <= innerWidth &&
            Array.from(range.getClientRects()).every(
              rect => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1
            )
          )
        })
      ).toBe(true)
    }

    const summaryBounds = await summary.boundingBox()
    const browseBounds = await browse.boundingBox()

    if (!summaryBounds || !browseBounds) throw new Error('Missing docs navigation controls')

    expect(summaryBounds.y + summaryBounds.height).toBeLessThanOrEqual(browseBounds.y)

    await summary.press('Enter')
    const menu = page.getByRole('navigation', { name: 'On this page', exact: true })
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Start with the platform' }).press('Enter')
    await expect(page.locator('#platforms')).toBeFocused()
    await expect(page.locator('#platforms-title')).toBeInViewport()
    await expect(menu).toBeHidden()
  })
}

for (const width of [320, 390, 768, 1200]) {
  test(`page menu stays compact and aligned with its trigger at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/docs/visual-playground/motion')

    const summary = page.locator('.docs-page-navigation summary')
    const menu = page.getByRole('navigation', { name: 'On this page', exact: true })

    await summary.press('Enter')
    await expect(menu).toBeVisible()

    const triggerBounds = await summary.boundingBox()
    const menuBounds = await menu.boundingBox()
    const links = await menu.getByRole('link').all()
    const linkBounds = await Promise.all(links.map(link => link.boundingBox()))

    if (!triggerBounds || !menuBounds) throw new Error('Missing page menu bounds')

    expect(menuBounds.width).toBeLessThanOrEqual(352)
    expect(Math.abs(menuBounds.x - triggerBounds.x)).toBeLessThanOrEqual(1)
    expect(menuBounds.y - triggerBounds.y - triggerBounds.height).toBeGreaterThanOrEqual(4)
    expect(menuBounds.x + menuBounds.width).toBeLessThanOrEqual(width)

    let previousBottom = 0

    for (const bounds of linkBounds) {
      if (!bounds) throw new Error('Missing page menu link bounds')

      expect(bounds.height).toBeGreaterThanOrEqual(44)
      expect(bounds.y).toBeGreaterThanOrEqual(previousBottom)

      previousBottom = bounds.y + bounds.height
    }

    await links[0]?.press('Escape')
    await expect(menu).toBeHidden()
    await expect(summary).toBeFocused()
  })
}

for (const width of [390, 1440]) {
  test(`homepage final section meets the footer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)

    const layout = await page.evaluate(() => {
      const section = document.querySelector('.home-principles')
      const footer = document.querySelector('.docs-site-footer')

      if (!section || !footer) throw new Error('Missing homepage section or footer')

      return {
        gap: footer.getBoundingClientRect().top - section.getBoundingClientRect().bottom,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      }
    })

    expect(Math.abs(layout.gap)).toBeLessThanOrEqual(1)
    expect(layout.overflow).toBeLessThanOrEqual(0)
  })
}

for (const theme of ['lumen-light', 'lumen-dark']) {
  test(`docs navigation and footer maintain compact spacing in ${theme}`, async ({ page }) => {
    await page.addInitScript(value => {
      localStorage.setItem('lumen-theme', value)
    }, theme)
    await page.goto('/docs/foundations')
    await page.evaluate(() => document.fonts.ready)

    for (const viewport of [
      ...[320, 390, 768, 900, 1024, 1440].map(width => ({ width, height: 900 })),
      { width: 1440, height: 2400 }
    ]) {
      const { width } = viewport

      await page.setViewportSize(viewport)
      await page.evaluate(() => {
        window.scrollTo(0, 600)
      })

      await expect
        .poll(
          async () =>
            page.evaluate(() => {
              const header = document.querySelector('.docs-site-header')
              const navigation = document.querySelector(
                window.innerWidth < 1024 ? '.docs-mobile-navigation-bar' : '.docs-sidebar'
              )

              if (!header || !navigation) throw new Error('Missing docs navigation')

              const gap = navigation.getBoundingClientRect().top - header.getBoundingClientRect().bottom

              return Math.abs(gap - (window.innerWidth < 1024 ? 0 : 16))
            }),
          `Sticky navigation spacing at ${width}px`
        )
        .toBeLessThanOrEqual(1)

      const pageBar = page.locator('.docs-mobile-navigation-bar')

      if (await pageBar.isVisible()) {
        const bounds = await pageBar.boundingBox()
        const headerBounds = await page.locator('.docs-site-header').boundingBox()

        if (!bounds || !headerBounds) throw new Error('Missing sticky page bar bounds')

        // The page bar sticks flush under the header; on desktop its visible box sits 1rem lower,
        // in line with the sidebar, and the bar paints the space above it.
        expect(Math.abs(bounds.y - headerBounds.y - headerBounds.height)).toBeLessThanOrEqual(1)

        if (width >= 1024) {
          const box = await pageBar.locator('.docs-mobile-navigation-bar__header').boundingBox()

          if (!box) throw new Error('Missing desktop page bar box')

          expect(Math.abs(box.y - headerBounds.y - headerBounds.height - 16)).toBeLessThanOrEqual(1)
        }

        if (width < 1024) {
          expect(Math.abs(bounds.x)).toBeLessThanOrEqual(1)
          expect(Math.abs(bounds.width - width)).toBeLessThanOrEqual(1)
        }
      }

      const layout = await page.evaluate(() => {
        const lastSection = document.querySelector('.docs-content > :last-child')
        const footer = document.querySelector('.docs-site-footer')

        if (!lastSection || !footer) throw new Error('Missing docs content or footer')

        return {
          footerGap: footer.getBoundingClientRect().top - lastSection.getBoundingClientRect().bottom,
          overflow: document.documentElement.scrollWidth - window.innerWidth
        }
      })

      expect(layout.footerGap, `Footer spacing at ${width}px`).toBeGreaterThanOrEqual(32)
      expect(layout.footerGap, `Footer spacing at ${width}px`).toBeLessThanOrEqual(64)
      expect(layout.overflow, `Horizontal overflow at ${width}px`).toBeLessThanOrEqual(0)
    }
  })
}

test('docs spacing survives client navigation and the browse drawer remains keyboard usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/docs/foundations')
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Guides', exact: true }).click()
  await expect(page).toHaveURL(/\/guides$/u)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--docs-sticky-header-height')))
    .toBe('')
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Docs', exact: true }).click()
  await expect(page).toHaveURL(/\/docs$/u)
  await expect
    .poll(() =>
      page.evaluate(() =>
        Number.parseFloat(document.documentElement.style.getPropertyValue('--docs-sticky-header-height'))
      )
    )
    .toBeGreaterThan(0)

  const trigger = page.getByRole('button', { name: 'Browse all documentation' })

  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test('narrow docs headers stay compact and never overflow', async ({ page }) => {
  await page.goto('/docs/components')

  for (const width of [320, 390, 768, 1100, 1440, 320]) {
    await page.setViewportSize({ width, height: 844 })

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    // The primary navigation never slides under the header actions.
    expect(
      await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('.docs-nav-link'))
        const actions = Array.from(document.querySelectorAll('.docs-header-actions > *')).filter(
          element => element.getBoundingClientRect().width > 0
        )

        return links.every(link =>
          actions.every(action => {
            const a = link.getBoundingClientRect()
            const b = action.getBoundingClientRect()

            return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom
          })
        )
      })
    ).toBe(true)

    if (width === 320) {
      const header = await page.locator('.docs-site-header').boundingBox()

      if (!header) throw new Error('Missing site header')

      expect(header.height).toBeLessThan(120)
      await expect(page.getByRole('link', { name: 'Lumen UI home' })).toBeVisible()
      await expect(page.locator('.docs-theme-toggle')).toBeVisible()
    }
  }
})

for (const width of [320, 390, 900, 1440]) {
  test(`section anchors clear the sticky navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/docs/foundations#principles')

    await expect
      .poll(() =>
        page.evaluate(() => {
          const section = document.querySelector('#principles')
          const header = document.querySelector('.docs-site-header')
          const navigation = document.querySelector('.docs-mobile-navigation-bar')

          if (!section || !header || !navigation) throw new Error('Missing anchor or navigation')

          return (
            section.getBoundingClientRect().top -
            Math.max(header.getBoundingClientRect().bottom, navigation.getBoundingClientRect().bottom)
          )
        })
      )
      .toBeGreaterThanOrEqual(8)
  })
}

test('component search precedes demos and filters the catalog on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/docs/components')

  const search = page.getByRole('searchbox', { name: 'Search the component library' })
  const bounds = await search.boundingBox()

  if (!bounds) throw new Error('Missing component search')

  expect(bounds.y + bounds.height).toBeLessThanOrEqual(844)
  await search.fill('ImageComparison')
  await expect(page.locator('[data-component-card]:visible')).toHaveCount(1)
  await expect(page.locator('[data-component-card]:visible')).toContainText('ImageComparison')
})
