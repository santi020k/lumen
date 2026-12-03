import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

const recipes = ['error-handling', 'context-navigation', 'data-visualization'] as const
const frameworks = ['astro', 'react', 'elements'] as const

for (const framework of frameworks) {
  for (const recipe of recipes) {
    for (const width of [375, 1440]) {
      test(`${recipe} ${framework} starter at ${width}px`, async ({ page }) => {
        const errors: string[] = []

        page.on('pageerror', error => errors.push(error.message))
        page.on('console', message => {
          if (message.type() === 'error') errors.push(message.text())
        })

        await page.setViewportSize({ width, height: 900 })
        await page.goto(`/internal/recipe-starters/${framework}/${recipe}`)
        await page.waitForLoadState('networkidle')

        await expect(page.locator(`main .lumen-${recipe}`)).toHaveCount(1)
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0)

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
