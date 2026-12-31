import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

for (const width of [390, 1280]) {
  test(`feedback and navigation work at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })
    await page.route('**/ideas?*', route => route.fulfill({ status: 200, body: '{}' }))
    await page.route('**/submit', route => route.fulfill({ status: 500, body: '{}' }))
    await page.route('**/vote', route => route.fulfill({ status: 200, body: '{}' }))
    await page.goto('/')
    const board = page.locator('#feedback')
    await expect(board.getByRole('heading', { name: 'Newest idea' })).toBeVisible()
    await board.getByLabel('Idea title').fill('Keep my draft')
    await board.getByLabel('Message', { exact: true }).fill('My message')
    await board.getByRole('button', { name: 'Send idea' }).click()
    await expect(board.locator('[data-feedback-action-status]')).toHaveText('Unable to complete request')
    await expect(board.getByLabel('Idea title')).toHaveValue('Keep my draft')
    await expect(board.locator('[data-feedback-action-status]')).toBeFocused()
    await board.getByRole('button', { name: 'Support' }).click()
    await expect(board.locator('[data-feedback-action-status]')).toHaveText('Saved')
    await expect(board.locator('[data-feedback-list]')).toHaveAttribute('aria-busy', 'false')
    if (width === 390) {
      const sheetToggle = page.getByRole('button', { name: 'Open menu', exact: true })
      const sheet = page.locator('#dialog-nav-panel')
      const isSheetOpen = () => sheet.evaluate(element => element.matches(':popover-open'))
      await sheetToggle.click()
      await expect.poll(isSheetOpen).toBe(true)
      await expect(sheet.getByRole('button', { name: 'Close menu', exact: true })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect.poll(isSheetOpen).toBe(false)
      await expect(sheetToggle).toBeFocused()
      await sheetToggle.click()
      await expect.poll(isSheetOpen).toBe(true)
      await expect(sheet.getByRole('button', { name: 'Close menu', exact: true })).toBeFocused()
      await page.setViewportSize({ width: 1280, height: 900 })
      await expect.poll(isSheetOpen).toBe(false)
      // The hidden close button hands focus to the same links, now inline in the header.
      await expect(sheet.getByRole('link', { name: 'Other page', exact: true })).toBeFocused()
      await page.setViewportSize({ width: 390, height: 900 })
      const panelToggle = page.getByRole('button', { name: 'Browse pages', exact: true })
      await panelToggle.click()
      await expect(panelToggle).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Escape')
      await expect(panelToggle).toHaveAttribute('aria-expanded', 'false')
      await expect(panelToggle).toBeFocused()
    }
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth', width)
    await page.addScriptTag({ path: axePath })
    const violations: unknown = await page.evaluate(
      'axe.run("#feedback", { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } }).then(result => result.violations)'
    )
    expect(violations).toEqual([])
    await page.screenshot({ path: testInfo.outputPath(`consumer-${width}.png`), fullPage: true })
  })
}

test('new sort results survive a late response and navigation remounts listeners', async ({ page }) => {
  let releaseOlder: (() => void) | undefined
  const older = new Promise<void>(resolve => {
    releaseOlder = resolve
  })
  let count = 0
  await page.route('**/ideas?*', async route => {
    count += 1
    if (count === 1) await older
    await route.fulfill({ status: 200, body: '{}' }).catch(() => undefined)
  })
  await page.goto('/')
  const sort = page.locator('#feedback-sort')
  await expect.poll(() => count).toBe(1)
  await page.locator('#feedback [data-ui-select-trigger]').click()
  await page.getByRole('option', { name: 'Popular', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Popular idea' })).toBeVisible()
  releaseOlder?.()
  await expect(page.getByRole('heading', { name: 'Popular idea' })).toBeVisible()
  await Promise.all([
    page.waitForURL('**/other/'),
    page.getByRole('link', { name: 'Continue to another page' }).click()
  ])
  await expect(page.getByRole('heading', { name: 'Another page' })).toBeVisible()
  const previousLoads = count
  await page.goBack()
  await expect.poll(() => count).toBeGreaterThan(previousLoads)
  const restoredSort = await sort.inputValue()
  await expect(
    page.getByRole('heading', { name: restoredSort === 'popular' ? 'Popular idea' : 'Newest idea' })
  ).toBeVisible()
})

test('mobile navigation retains its server links without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  try {
    const page = await context.newPage()
    await page.goto('/')
    const panelHeader = page.locator('#disclosure-nav')
    await expect(panelHeader.getByRole('button', { name: 'Browse pages', exact: true })).toBeHidden()
    await expect(panelHeader.getByRole('link', { name: 'Other page', exact: true })).toBeVisible()
    // The sheet opens from its toggle through the native Popover API, so it needs no script either.
    const sheetHeader = page.locator('#dialog-nav')
    await sheetHeader.getByRole('button', { name: 'Open menu', exact: true }).click()
    await sheetHeader.getByRole('link', { name: 'Other page', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Another page' })).toBeVisible()
  } finally {
    await context.close()
  }
})
