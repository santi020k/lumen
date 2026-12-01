// cspell:words Dienstagnachmittag

import { expect, test } from '@playwright/test'

for (const width of [320, 390, 1440]) {
  test(`commerce category labels remain separated at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/templates/commerce-dashboard')
    const chart = page.locator('.ui-bar-chart').first()
    const labels = await chart.locator('.ui-chart__axis-labels text').evaluateAll(elements =>
      elements
        .filter(element => element.getClientRects().length > 0)
        .map(element => {
          const bounds = element.getBoundingClientRect()

          return { left: bounds.left, right: bounds.right }
        })
    )

    expect(labels.length).toBeGreaterThan(1)
    for (const [index, label] of labels.entries()) {
      const previous = labels[index - 1]

      if (previous) expect(label.left - previous.right).toBeGreaterThanOrEqual(2)
    }
    await expect(chart.locator('.ui-bar-chart__marks rect')).toHaveCount(7)
    await chart.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(chart.locator('tbody tr')).toHaveCount(7)
    await expect(chart.locator('tbody')).toBeVisible()
  })
}

for (const width of [320, 390, 1440]) {
  test(`long localized chart categories remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/internal/chart-category-labels')
    const chart = page.locator('.ui-bar-chart')
    const labels = await chart.locator('.ui-chart__axis-labels text').evaluateAll(elements =>
      elements
        .filter(element => element.getClientRects().length > 0)
        .map(element => ({
          left: element.getBoundingClientRect().left,
          right: element.getBoundingClientRect().right
        }))
    )
    expect(labels.length).toBeGreaterThan(1)
    for (const [index, label] of labels.entries()) {
      const previous = labels[index - 1]
      if (previous) expect(label.left - previous.right).toBeGreaterThanOrEqual(2)
    }
    await chart.locator('summary').click()
    await expect(chart.locator('tbody tr')).toHaveCount(7)
    await expect(chart.locator('tbody')).toContainText('Dienstagnachmittag')
  })
}
