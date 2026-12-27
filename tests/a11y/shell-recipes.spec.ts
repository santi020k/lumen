import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

const shells = ['dashboard-shell', 'docs-shell', 'marketing-shell'] as const
const frameworks = ['astro', 'react', 'elements'] as const
// Each shell's collapsible Sidebar opens from this trigger below 48rem and stays in flow from it.
const sheetTriggers: Partial<Record<(typeof shells)[number], string>> = {
  'dashboard-shell': 'Open navigation',
  'docs-shell': 'Browse documentation'
}
const sidebarNavigation: Partial<Record<(typeof shells)[number], string>> = {
  'dashboard-shell': 'Workspace',
  'docs-shell': 'Documentation'
}

for (const framework of frameworks) {
  for (const shell of shells) {
    for (const width of [320, 900, 1440]) {
      test(`${shell} ${framework} frame at ${width}px`, async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', error => errors.push(error.message))
        page.on('console', message => {
          if (message.type() === 'error') errors.push(message.text())
        })

        await page.setViewportSize({ width, height: 900 })
        await page.goto(`/internal/shell-recipes/${framework}/${shell}`)
        await page.waitForLoadState('networkidle')

        await page.keyboard.press('Tab')
        await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
        await expect(page.locator('main#main-content')).toHaveCount(1)
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0)

        const trigger = sheetTriggers[shell]
        const navigation = sidebarNavigation[shell]

        if (trigger && navigation) {
          const button = page.getByRole('button', { name: trigger, exact: true })

          if (width < 768) {
            await expect(button).toBeVisible()
            // The focused skip link from the Tab above overlays the top-left trigger, as skip links do,
            // until focus moves on.
            await button.focus()
            await expect(page.getByRole('link', { name: 'Skip to main content' })).not.toBeFocused()
            await button.click()
            const sheet = page.locator(`#${(await button.getAttribute('aria-controls')) ?? ''}`)
            await expect(sheet).toHaveAttribute('popover', 'auto')
            await expect(sheet).toBeVisible()
            await expect(sheet.getByRole('link', { name: /Overview|Introduction/u }).first()).toBeVisible()
            await page.keyboard.press('Escape')
            await expect(sheet).toBeHidden()
            await expect(button).toBeFocused()
          } else {
            await expect(button).toBeHidden()
            await expect(page.getByRole('navigation', { name: navigation, exact: true }).first()).toBeVisible()
          }
        }

        await page.addScriptTag({ path: axePath })
        const report: unknown = await page.evaluate(
          'axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } })'
        )
        expect(report).toMatchObject({ violations: [] })
        expect(errors).toEqual([])
      })
    }
  }
}

// The dashboard sidebar is a compact icon-over-label rail from 48rem to under 64rem and a full
// sidebar from 64rem. Both widths reuse the same links, so order, state, badges, and focus match.
const dashboardLinks = ['Overview', 'Projects', 'Reports', 'Team', 'Settings'] as const

for (const framework of frameworks) {
  for (const { layout, width } of [
    { layout: 'rail', width: 768 },
    { layout: 'rail', width: 1023 },
    { layout: 'sidebar', width: 1024 },
    { layout: 'sidebar', width: 1440 }
  ] as const) {
    test(`dashboard-shell ${framework} ${layout} navigation at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 })
      await page.goto(`/internal/shell-recipes/${framework}/dashboard-shell`)
      await page.waitForLoadState('networkidle')

      const navigation = page.getByRole('navigation', { name: 'Workspace', exact: true })
      const links = navigation.getByRole('link')

      await expect(page.getByRole('button', { name: 'Open navigation', exact: true })).toBeHidden()
      await expect(links).toHaveCount(dashboardLinks.length)

      for (const [index, label] of dashboardLinks.entries()) {
        const link = links.nth(index)
        await expect(link).toBeVisible()
        await expect(link).toContainText(label)
        // Labels stay readable in the rail: never clipped to an icon or truncated.
        const labelText = link.locator('[data-slot="sidebar-item-label"]')
        await expect(labelText).toBeVisible()
        expect(await labelText.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
      }

      await expect(links.first()).toHaveAttribute('aria-current', 'page')
      await expect(navigation.locator('[aria-current="page"]')).toHaveCount(1)
      const badge = links.nth(1).locator('[data-slot="sidebar-item-badge"]')
      await expect(badge).toBeVisible()
      await expect(links.nth(1)).toHaveAccessibleName(/Projects\s*\(\s*12\s*\)/u)

      // The sidebar stays in view while the page scrolls and scrolls on its own when short.
      const sidebar = page.locator('.lumen-dashboard-shell__sidebar')
      const placement = await sidebar.evaluate(node => {
        const style = getComputedStyle(node)
        return { overflowY: style.overflowY, position: style.position, width: node.getBoundingClientRect().width }
      })
      expect(placement.position).toBe('sticky')
      expect(placement.overflowY).toBe('auto')

      const direction = await links.first().evaluate(node => getComputedStyle(node).flexDirection)

      if (layout === 'rail') {
        expect(placement.width).toBeLessThanOrEqual(120)
        expect(direction).toBe('column')
        // Icon above label.
        const icon = await links.first().locator('[data-slot="sidebar-item-icon"]').boundingBox()
        const text = await links.first().locator('[data-slot="sidebar-item-label"]').boundingBox()
        expect(icon && text && icon.y + icon.height <= text.y + 1).toBe(true)
      } else {
        expect(placement.width).toBeGreaterThanOrEqual(240)
        expect(direction).toBe('row')
      }

      // Keyboard order is the same at every width: skip link, then the navigation links in order.
      await page.keyboard.press('Tab')
      await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()

      for (const index of dashboardLinks.keys()) {
        await page.keyboard.press('Tab')
        await expect(links.nth(index)).toBeFocused()
        expect(await links.nth(index).evaluate(node => getComputedStyle(node).outlineStyle)).not.toBe('none')
      }
    })
  }
}

for (const framework of frameworks) {
  test(`dashboard-shell ${framework} keeps keyboard navigation across breakpoints`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 720 })
    await page.goto(`/internal/shell-recipes/${framework}/dashboard-shell`)
    await page.waitForLoadState('networkidle')
    const menu = page.getByRole('button', { name: 'Open navigation' })
    const nav = page.getByRole('navigation', { name: 'Workspace', exact: true })
    const link = nav.getByRole('link', { name: /Projects/u })
    await link.focus()
    await page.setViewportSize({ width: 900, height: 720 })
    await expect(link).toBeFocused()
    await page.setViewportSize({ width: 390, height: 720 })
    await expect(nav).toBeHidden()
    await expect(menu).toBeFocused()
    await menu.press('Enter')
    await expect(nav).toBeVisible()
    // Tab through Close and Overview to Projects without assigning focus inside the sheet.
    for (let index = 0; index < 3; index++) await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await page.setViewportSize({ width: 900, height: 720 })
    await expect(link).toBeFocused()
    await expect(menu).toBeHidden()

    const overview = nav.getByRole('link', { name: 'Overview' })
    for (const keys of [[], ['Enter'], ['Enter', 'Tab'], ['Enter', 'Escape']]) {
      await page.setViewportSize({ width: 390, height: 720 })
      await expect(menu).toBeFocused()
      for (const key of keys) await page.keyboard.press(key)
      if (keys.includes('Tab')) {
        await expect(page.getByRole('button', { name: 'Close navigation' })).toBeFocused()
      }
      await page.setViewportSize({ width: 900, height: 720 })
      await expect(overview).toBeFocused()
    }

    const search = page.locator('.lumen-dashboard-shell__header input')
    await search.fill('International project')
    await search.evaluate(node => {
      if (node instanceof HTMLInputElement) node.setSelectionRange(4, 7)
    })
    for (const width of [390, 320, 480, 1440]) {
      await page.setViewportSize({ width, height: 720 })
      await expect(search).toBeVisible()
      await expect(search).toBeFocused()
      await expect(search).toHaveValue('International project')
      await expect(search).toHaveJSProperty('selectionStart', 4)
      await expect(search).toHaveJSProperty('selectionEnd', 7)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
}
