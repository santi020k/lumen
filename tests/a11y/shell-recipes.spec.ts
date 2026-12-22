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
