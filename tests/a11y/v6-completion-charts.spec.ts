import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test(`compact charts retain readable labels, explicit dashes and fitted pies at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/internal/v6-completion-contracts')
    await page.evaluate(() => document.fonts.ready)

    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => {
        document.documentElement.dataset.theme = value
      }, theme)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)

      for (const section of await page.locator('[data-chart-width]').all()) {
        for (const chart of await section.locator('.ui-bar-chart, .ui-line-chart, .ui-combo-chart').all()) {
          const svg = chart.locator('.ui-chart__plot > svg')
          const labels = await svg.evaluate(element => {
            const bounds = element.getBoundingClientRect()
            const scale = element instanceof SVGSVGElement ? (element.getScreenCTM()?.a ?? 1) : 1
            return [...element.querySelectorAll('.ui-chart__grid text, .ui-chart__axis-labels text')]
              .filter(
                label => getComputedStyle(label).visibility !== 'hidden' && label.getBoundingClientRect().width > 0
              )
              .map(label => ({
                pixels: Number.parseFloat(getComputedStyle(label).fontSize) * scale,
                left: label.getBoundingClientRect().left - bounds.left,
                right: label.getBoundingClientRect().right - bounds.right
              }))
          })
          expect(labels.length).toBeGreaterThan(0)
          for (const label of labels) {
            expect(label.pixels).toBeGreaterThanOrEqual(10.9)
            expect(label.left).toBeGreaterThanOrEqual(-1)
            expect(label.right).toBeLessThanOrEqual(1)
          }
        }
        for (const path of await section.locator('.ui-line-chart__line').all()) {
          await expect(path).toHaveCSS('stroke-dasharray', '6px, 4px')
        }
        const pie = section.locator('.ui-pie-chart')
        await expect(pie).toHaveClass(/ui-chart--bare/)
        const pieSize = await pie.locator('.ui-pie-chart__plot').evaluate(plot => ({
          available: plot.getBoundingClientRect().width,
          svg: plot.querySelector('svg')?.getBoundingClientRect().width ?? 0,
          scroll: plot.scrollWidth
        }))
        expect(pieSize.svg).toBeGreaterThan(0)
        expect(pieSize.svg).toBeLessThanOrEqual(Math.min(pieSize.available, 240) + 1)
        expect(pieSize.scroll).toBeLessThanOrEqual(pieSize.available + 1)
      }
    }
  })

  test(`Elements records preserve cell semantics and keyboard sorting at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/internal/v6-completion-contracts')
    const table = page.locator('lumen-data-table')
    await expect(table.locator('tbody tr')).toHaveCount(2)
    await expect(table.locator('.ui-table__label')).toHaveCount(4)
    // Records stack when the table itself is narrower than 48rem; the 60rem section stacks only on phones.
    const stacked = await table.evaluate(
      element =>
        element.getBoundingClientRect().width <
        48 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    )
    expect(stacked).toBe(width < 640)
    for (const cell of await table.locator('tbody td').all()) {
      await expect(cell).toHaveAttribute('role', 'cell')
      await expect(cell).toHaveCSS('display', stacked ? 'block' : 'table-cell')
    }
    const sort = table.locator('[data-ui-datatable-sort-key="name"]')
    const sortButton = sort.locator('button')

    if (stacked) {
      // Record cards hide the column header row until a sort control takes keyboard focus.
      await sortButton.focus()
      await expect(table.locator('thead')).toHaveCSS('clip-path', 'none')
      await sortButton.press('Enter')
    } else {
      await sortButton.click()
    }
    await expect(sort).toHaveAttribute('aria-sort', 'ascending')
    await sort.locator('button').press('Enter')
    await expect(sort).toHaveAttribute('aria-sort', 'descending')
    await expect(table.locator('tbody tr').first()).toHaveAttribute('data-value', 'studio')
    await expect(table.locator('tbody tr').last()).toHaveAttribute('data-value', 'lumen')
  })
}
