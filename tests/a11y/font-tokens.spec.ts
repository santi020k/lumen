import { expect, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

for (const component of ['code', 'terminal']) {
  test(`${component} inherits the code font across themes and accepts a local override`, async ({ page }) => {
    await openPreview(page, component)
    const preview = page.locator('.component-doc-preview')
    const sample = preview.locator(`.ui-${component}`).first()

    await expect(sample).toHaveCSS('font-family', /monospace/u)
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--ui-font-mono', 'Courier, monospace')
    })
    await expect(sample).toHaveCSS('font-family', 'Courier, monospace')

    await preview.evaluate(element => {
      element.setAttribute('data-lumen-preset', 'classic')
      element.setAttribute('data-lumen-scheme', 'dark')
    })
    await expect(sample).toHaveCSS('font-family', 'Courier, monospace')

    await sample.evaluate(element => {
      if (!(element instanceof HTMLElement)) throw new Error('Expected a code sample')
      element.style.setProperty('--ui-font-mono', 'monospace')
    })
    await expect(sample).toHaveCSS('font-family', 'monospace')

    await sample.evaluate(element => {
      if (!(element instanceof HTMLElement)) throw new Error('Expected a code sample')
      element.style.removeProperty('--ui-font-mono')
    })
    await expect(sample).toHaveCSS('font-family', 'Courier, monospace')
  })
}
