import { expect, test } from '@playwright/test'

test('alerts trim paragraph margins and keep the text gap beside a leading icon', async ({ page }) => {
  await page.goto('/internal/success-feedback')
  await expect(page.locator('lumen-alert')).toHaveClass(/ui-alert/u)
  // Exercise the rem-based spacing at a larger root font size.
  await page.addStyleTag({ content: 'html { font-size: 20px; }' })

  const single = page.locator('lumen-alert > p')
  const react = page.getByRole('region', { name: 'React feedback' }).locator('.ui-alert > p')
  const icon = page.locator('.ui-alert > .ui-icon')
  const title = page.locator('.ui-alert > .ui-icon + strong')
  const detail = page.locator('.ui-alert > .ui-icon + strong + p')

  await expect(single).toHaveCSS('margin-block-start', '0px')
  await expect(single).toHaveCSS('margin-block-end', '0px')
  await expect(react).toHaveCSS('margin-block-start', '5px')
  await expect(react).toHaveCSS('margin-block-end', '0px')
  await expect(icon).toHaveCSS('grid-column-start', '1')
  await expect(icon).toHaveCSS('margin-block-start', '3.75px')
  await expect(title).toHaveCSS('grid-column-start', '2')
  await expect(title).toHaveCSS('margin-block-start', '0px')
  await expect(detail).toHaveCSS('grid-column-start', '2')
  await expect(detail).toHaveCSS('margin-block-start', '5px')
  await expect(detail).toHaveCSS('margin-block-end', '0px')
})

for (const preset of ['default', 'glass']) {
  for (const scheme of ['light', 'dark']) {
    test(`success feedback remains readable across web adapters in ${preset} ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/internal/success-feedback')
      await page.locator('html').evaluate(
        (element, appearance) => {
          element.dataset.lumenPreset = appearance.preset
          element.dataset.lumenScheme = appearance.scheme
        },
        { preset, scheme }
      )
      await expect(page.locator('lumen-alert')).toHaveClass(/ui-alert/u)
      await expect(page.locator('.ui-alert--success, .ui-toast--success')).toHaveCount(6)
      await page.addScriptTag({ path: 'packages/elements/node_modules/axe-core/axe.min.js' })
      const violations: unknown = await page.evaluate(
        'axe.run(document, { runOnly: ["color-contrast"] }).then(result => result.violations)'
      )

      expect(violations).toEqual([])
    })
  }
}
