import { expect, test } from '@playwright/test'

for (const width of [320, 390, 768, 1440]) {
  test(`component preview controls and content stay inside their frame at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/docs/components/grid')
    await page.evaluate(() => document.fonts.ready)

    const example = page.locator('[data-framework-example]').first()

    for (const selector of ['.framework-example__toolbar', '.framework-example__canvas', '.framework-example__code']) {
      const contained = await example.locator(selector).evaluate(element => {
        const frame = element.parentElement

        if (!frame) throw new Error('Missing preview frame')

        const bounds = element.getBoundingClientRect()
        const frameBounds = frame.getBoundingClientRect()

        return bounds.left >= frameBounds.left && bounds.right <= frameBounds.right
      })

      expect(contained, `${selector} fits the preview frame`).toBe(true)
    }

    await example.getByRole('button', { name: 'Phone preview width', exact: true }).click()
    await example.getByRole('button', { name: 'Toggle preview grid', exact: true }).click()
    const reset = example.getByRole('button', { name: 'Reset playground', exact: true })

    await reset.focus()
    await expect(reset).toBeInViewport({ ratio: 1 })
    await reset.press('Enter')
    await expect(example.getByRole('button', { name: 'Desktop preview width', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(example.locator('[data-playground-canvas]')).toHaveAttribute('data-playground-grid-visible', 'false')
  })
}

for (const viewport of [
  { width: 320, height: 900, textSize: '200%' },
  { width: 667, height: 375, textSize: '100%' },
  { width: 1440, height: 900, textSize: '100%' }
]) {
  test(`global search keeps its last result reachable at ${viewport.width}px with ${viewport.textSize} text`, async ({
    page
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/docs')
    await page.evaluate(size => {
      document.documentElement.style.fontSize = size
    }, viewport.textSize)
    await page.getByRole('button', { name: 'Search Lumen', exact: true }).click()

    const dialog = page.getByRole('dialog', { name: 'Search Lumen', exact: true })
    const input = dialog.getByRole('combobox')
    const results = dialog.getByRole('listbox', { name: 'Search results', exact: true })

    await input.fill('grid')
    await expect(results.getByRole('option').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await results.evaluate(element => {
      element.scrollTop = element.scrollHeight
    })

    const lastResult = results.getByRole('option').last()
    const resultBounds = await lastResult.boundingBox()
    const dialogBounds = await dialog.boundingBox()

    if (!resultBounds || !dialogBounds) throw new Error('Missing search result or dialog bounds')

    expect(resultBounds.y + resultBounds.height).toBeLessThanOrEqual(dialogBounds.y + dialogBounds.height)
    await expect(input).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Close search', exact: true })).toBeInViewport()

    const destination = await lastResult.getAttribute('href')

    if (!destination) throw new Error('Missing search result destination')

    await lastResult.click()
    await expect(page).toHaveURL(new URL(destination, page.url()).href)
  })
}
