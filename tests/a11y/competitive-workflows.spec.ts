import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

for (const width of [390, 1440]) {
  test(`paired theme exports validate and recover at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/docs/theme-packs')
    const input = page.locator('#theme-pack-input')
    const original = await input.inputValue()
    await page.getByRole('button', { name: 'Export CSS', exact: true }).click()
    await expect(page.locator('#theme-pack-output')).toHaveValue(/data-lumen-theme-pack/)
    await input.fill('{"schemaVersion":2}')
    await page.getByRole('button', { name: 'Export CSS', exact: true }).click()
    await expect(page.locator('#theme-pack-output')).toHaveValue('')
    await input.fill(original)
    await page.getByRole('button', { name: 'Export Figma variables' }).click()
    await expect(page.locator('#theme-pack-output')).toHaveValue(/collectionName/)
    const figma = await page.locator('#theme-pack-output').inputValue()
    await input.fill(figma)
    await page.getByRole('button', { name: 'Export CSS', exact: true }).click()
    await expect(page.locator('#theme-pack-output')).toHaveValue(/data-lumen-theme-pack/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('paired previews retain a palette gradient through Figma and clear it on a solid pack', async ({ page }) => {
  await page.goto('/docs/palettes')
  await page.locator('[data-palette-generator-ready="true"] label[for="palette-gradient"]').click()
  const palette = page.locator('#palette-pack')
  await expect(palette).toHaveValue(/"brandGradient"/)
  const gradient = await palette.inputValue()

  await page.goto('/docs/theme-packs')
  const input = page.locator('#theme-pack-input')
  const output = page.locator('#theme-pack-output')
  const solid = await input.inputValue()
  await input.fill(gradient)
  await page.getByRole('button', { name: 'Export Figma variables' }).click()
  await expect(output).toHaveValue(/color\/brand-fill\/mid/)
  await input.fill(await output.inputValue())
  await page.getByRole('button', { name: 'Export CSS', exact: true }).click()
  await expect(output).toHaveValue(/--ui-brand-fill: linear-gradient\(135deg/)
  const buttons = page.locator('[data-pack-preview]').getByRole('button', { name: 'Primary action' })
  await expect(buttons).toHaveCount(2)
  for (const button of await buttons.all()) await expect(button).toHaveCSS('background-image', /linear-gradient/)

  await input.fill(solid)
  await page.getByRole('button', { name: 'Export CSS', exact: true }).click()
  for (const button of await buttons.all()) await expect(button).toHaveCSS('background-image', 'none')
})

test('adaptive overlay preserves the same draft and restores focus after resizing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/docs/web/adaptive-overlay')
  const trigger = page.getByRole('button', { name: 'Edit preferences', exact: true })
  await trigger.click()
  const draft = page.getByRole('textbox', { name: 'Display name' })
  await draft.fill('Retained draft')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(draft).toHaveValue('Retained draft')
  await expect(draft).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(draft).toHaveValue('Retained draft')
})

test('component customization exposes supported hooks and evidence guidance', async ({ page }) => {
  await page.goto('/docs/components/copy-button')
  await expect(page.getByRole('heading', { name: 'Customize CopyButton' })).toBeVisible()
  await expect(page.getByText('Documented styling parts:')).toContainText('copy-button')
  await page.getByRole('link', { name: 'Accessibility verification scope' }).click()
  await expect(page.getByRole('heading', { name: 'Quality : Accessibility evidence', exact: true })).toBeVisible()
})

test('records retain rejected edits and save after retry', async ({ page }) => {
  await page.goto('/docs/web/workbenches')
  const records = page.locator('[data-records-workbench]')
  await records.getByRole('checkbox', { name: 'Reject the next save to try recovery' }).check()
  await records.getByRole('button', { name: 'Edit record', exact: true }).first().click()
  await records.getByRole('textbox', { name: 'Record name', exact: true }).fill('Reviewed customer research')
  await records.getByRole('button', { name: 'Review changes', exact: true }).click()
  await records.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(records.getByRole('alert')).toContainText('draft is retained')
  await expect(records.getByRole('textbox', { name: 'Record name', exact: true })).toHaveValue(
    'Reviewed customer research'
  )
  await records.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(records.getByRole('button', { name: 'Edit name for Reviewed customer research' })).toBeVisible()
})

for (const route of [
  '/create',
  '/docs/theme-packs',
  '/docs/web/workbenches',
  '/docs/web/adaptive-overlay',
  '/docs/accessibility-evidence'
]) {
  test(`workflow accessibility scan on ${route}`, async ({ page }) => {
    await page.goto(route)
    await page.addScriptTag({ path: axePath })
    const report: unknown = await page.evaluate(
      'axe.run("main", { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } })'
    )
    expect(report).toMatchObject({ violations: [] })
  })
}
