import { expect, test as it, test } from '@playwright/test'

const previewTitle = 'Empty state interactive preview'

for (const width of [390, 1440]) {
  test.describe(`native Empty state preview at ${width}px`, () => {
    it.use({ viewport: { height: 900, width } })

    it('fills and resets the sample project example', async ({ page }) => {
      await page.goto('/docs/react-native/components/empty-state')

      // Component pages show a capture until the reader asks for the Expo web preview.
      const load = page.getByRole('button', { name: 'Load interactive preview of Empty state', exact: true })

      await load.scrollIntoViewIfNeeded()
      await load.click()

      const iframe = page.locator(`iframe[title="${previewTitle}"]`)

      await expect(iframe).toBeFocused()
      await iframe.scrollIntoViewIfNeeded()
      await expect(iframe).toBeVisible()

      const content = page.frameLocator(`iframe[title="${previewTitle}"]`)

      await expect(content.getByText('No projects yet')).toBeVisible()
      await expect(content.getByText('My first project')).toHaveCount(0)

      const createButton = content.getByRole('button', { name: 'Create project' })

      await createButton.focus()
      await createButton.press('Enter')
      await expect(content.getByText('My first project')).toBeVisible()
      await expect(content.getByText('No projects yet')).toHaveCount(0)

      const resetButton = content.getByRole('button', { name: 'Reset example' })

      await page.keyboard.press('Tab')
      await expect(resetButton).toBeFocused()
      await resetButton.press('Enter')
      await expect(content.getByText('No projects yet')).toBeVisible()
      await expect(content.getByText('My first project')).toHaveCount(0)
    })
  })
}
