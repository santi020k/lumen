import { expect, type Page, test } from '@playwright/test'

const openDocsDrawer = async (page: Page): Promise<void> => {
  await page.setViewportSize({ width: 1023, height: 900 })
  await page.locator('[data-ui-drawer-trigger="docs-mobile-navigation"]').click()
  await expect(page.locator('#docs-mobile-navigation')).toBeVisible()
  await expect(page.locator('#docs-mobile-navigation')).toHaveJSProperty('open', true)
  await expect(page.locator('#docs-mobile-navigation:modal')).toHaveCount(1)
}

const expectDrawerClosed = async (page: Page): Promise<void> => {
  await expect(page.locator('#docs-mobile-navigation')).toHaveJSProperty('open', false)
  await expect(page.locator('#docs-mobile-navigation:modal')).toHaveCount(0)
}

test('the mobile drawer copies navigation once on first keyboard activation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/docs/components/button')
  const navigation = page.locator('#docs-mobile-navigation [data-docs-nav]')
  const trigger = page.locator('[data-ui-drawer-trigger="docs-mobile-navigation"]')
  await expect(navigation).toHaveCount(0)
  for (const key of ['Enter', 'Space']) {
    await trigger.press(key)
    await expect(navigation).toHaveCount(1)
    await expect(navigation.locator('a[aria-current="page"]').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expectDrawerClosed(page)
  }
})

test('the docs drawer closes at the desktop breakpoint and transfers keyboard navigation', async ({ page }) => {
  await page.goto('/docs')

  for (let cycle = 0; cycle < 2; cycle += 1) {
    await openDocsDrawer(page)
    await page.locator('#docs-mobile-navigation').getByRole('link', { name: 'Web', exact: true }).focus()
    await page.setViewportSize({ width: 1024, height: 900 })
    await expectDrawerClosed(page)
    await expect(page.locator('[data-docs-sidebar]').getByRole('link', { name: 'Web', exact: true })).toBeFocused()
  }

  // Activating the transferred focus proves the formerly modal page is interactive again.
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/docs\/web$/u)
  await openDocsDrawer(page)
  await page.keyboard.press('Escape')
  await expectDrawerClosed(page)
  await expect(page.locator('[data-ui-drawer-trigger="docs-mobile-navigation"]')).toBeFocused()
})

test('responsive drawer handling survives client navigation without stale focus recovery', async ({ page }) => {
  await page.goto('/docs')

  for (let cycle = 0; cycle < 2; cycle += 1) {
    await openDocsDrawer(page)
    await page.locator('#docs-mobile-navigation').getByRole('link', { name: 'Web', exact: true }).click()
    await expect(page).toHaveURL(/\/docs\/web$/u)
    await openDocsDrawer(page)
    await page.locator('#docs-mobile-navigation').getByRole('button', { name: 'Close documentation menu' }).focus()
    await page.setViewportSize({ width: 1024, height: 900 })
    await expectDrawerClosed(page)
    await expect(page.locator('[data-docs-sidebar] a[aria-current="page"]').first()).toBeFocused()

    const primary = page.getByRole('navigation', { name: 'Primary', exact: true })

    await primary.getByRole('link', { name: 'Guides', exact: true }).click()
    await expect(page).toHaveURL(/\/guides$/u)
    await expect(page.locator('#docs-mobile-navigation')).toHaveCount(0)

    const docs = primary.getByRole('link', { name: 'Docs', exact: true })

    await docs.focus()
    await page.setViewportSize({ width: 1023, height: 900 })
    await page.setViewportSize({ width: 1024, height: 900 })
    await expect(docs).toBeFocused()
    await docs.press('Enter')
    await expect(page).toHaveURL(/\/docs$/u)
  }
})
