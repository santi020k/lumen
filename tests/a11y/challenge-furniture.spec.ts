import { expect, test } from '@playwright/test'

const route = '/guides/design-challenges/furniture'

for (const width of [320, 1440]) {
  test(`the bench stays measurable while its finish changes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(route)
    const product = page.getByRole('main')
    const finishes = product.getByRole('group', { name: 'Oak finish' })
    const photo = product.getByRole('img')
    const price = product.getByRole('status').locator('[data-finish]:visible')
    const copy = product.getByRole('button', { name: 'Copy specifications' })
    await expect(photo).toHaveAttribute('src', '/examples/rowan/oak.webp')
    await expect(price).toContainText('£860')
    await expect(product.getByText('132 cm')).toBeVisible()
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const position = () => finishes.evaluate(group => group.getBoundingClientRect().top + window.scrollY)
    const original = await position()

    await finishes.getByRole('radio', { name: 'Natural' }).press('ArrowRight')
    const smoked = finishes.getByRole('radio', { name: 'Smoked' })
    await expect(smoked).toBeFocused()
    await expect(smoked).toBeChecked()
    await expect(photo).toHaveAttribute('src', '/examples/rowan/smoked.webp')
    await expect(price).toContainText('£940')
    await expect(price).toContainText('Made to order')
    await expect(copy).toHaveAttribute('data-copy-value', /Smoked oak · £940/u)
    await smoked.press('ArrowRight')
    await expect(photo).toHaveAttribute('src', '/examples/rowan/limed.webp')
    await expect(price).toContainText('Sold out')
    await expect(copy).toHaveAttribute('data-copy-value', /Limed oak · £890/u)
    expect(Math.abs((await position()) - original)).toBeLessThan(1)
    expect(await product.evaluate(item => item.scrollWidth <= item.clientWidth)).toBe(true)

    const space = product.getByRole('spinbutton', { name: 'Alcove width (cm)' })
    const result = page.locator('#clearance')
    await expect(result).toHaveText('Fits with 4 cm on each side.')
    await space.fill('132')
    await expect(result).toContainText('Exact width')
    await space.fill('130.5')
    await expect(result).toHaveText('Too narrow by 1.5 cm.')
    await space.fill('')
    await expect(space).toHaveAttribute('aria-invalid', 'true')
    await space.fill('132.1')
    await expect(result).toHaveText('Fits with 0.05 cm on each side.')
    await expect(space).not.toHaveAttribute('aria-invalid')
    await expect(price).toContainText('Sold out')
  })
}

test.describe('static product view', () => {
  test.use({ javaScriptEnabled: false })

  test('the finish still controls the price and image without client scripts', async ({ page }) => {
    await page.goto(route)
    const product = page.getByRole('main')
    await product.getByRole('radio', { name: 'Smoked' }).check()
    await expect(product.getByRole('img')).toHaveAttribute('src', '/examples/rowan/smoked.webp')
    await expect(product.getByText('£940')).toBeVisible()
    await expect(product.getByRole('spinbutton')).toHaveCount(0)
    // Playwright's text matching skips <noscript>, so check the rendered fallback element itself.
    const clearance = product.locator('noscript')
    await expect(clearance).toBeVisible()
    expect(await clearance.textContent()).toMatch(/centered bench leaves 4 cm/u)
  })
})
