import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

for (const theme of ['lumen-light', 'lumen-dark']) {
  for (const width of [390, 1440]) {
    test(`benchmark page passes axe and switches screenshots from the keyboard at ${width}px in ${theme}`, async ({
      page
    }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.addInitScript(value => {
        localStorage.setItem('lumen-theme', value)
      }, theme)
      await page.goto('/benchmark')

      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

      const tabs = page.getByRole('tablist', { name: 'Screenshot view', exact: true })
      const dashboard = tabs.getByRole('tab', { name: 'Dashboard', exact: true })
      const dark = tabs.getByRole('tab', { name: 'Dark theme', exact: true })

      await expect(dashboard).toHaveAttribute('aria-selected', 'true')
      await dashboard.focus()
      await dashboard.press('ArrowRight')
      await expect(dark).toBeFocused()
      await expect(dark).toHaveAttribute('aria-selected', 'true')
      await expect(
        page
          .getByRole('tabpanel', { name: 'Dark theme', exact: true })
          .getByRole('img', { name: 'Fieldnote dashboard, dark theme, in a 1440-pixel window, built with Lumen' })
      ).toBeVisible()

      await page.addScriptTag({ path: axePath })
      const violations: unknown = await page.evaluate(
        'axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }).then(result => result.violations)'
      )

      expect(violations).toEqual([])
    })
  }
}
