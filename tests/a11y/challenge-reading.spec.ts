import { expect, test } from '@playwright/test'

const gallery = '/guides/design-challenges'

test.use({ javaScriptEnabled: false })

for (const width of [320, 1440]) {
  test(`the project index distinguishes built work from proposals without scripts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`${gallery}/architecture`)
    const index = page.getByRole('navigation', { name: 'Project index' })
    const project = page.getByRole('article')
    await expect(project).toHaveAccessibleName('Orchard School')
    await expect(index.getByRole('link', { name: /Orchard School/u })).toContainText('Completed renovation')
    await expect(index.getByRole('link', { name: /Meadow School/u })).toContainText('New build proposal')

    for (const [id, name] of [
      ['meadow', 'Meadow School'],
      ['harbor', 'Harbor Library'],
      ['orchard', 'Orchard School']
    ] as const) {
      await index.locator(`a[href="#${id}"]`).press('Enter')
      await expect(project).toHaveAccessibleName(name)
      await expect(project.getByRole('img')).toHaveCount(2)
      await project.getByRole('img').last().scrollIntoViewIfNeeded()
      await expect
        .poll(() =>
          project
            .locator('img')
            .evaluateAll(images => images.every(img => img instanceof HTMLImageElement && img.naturalWidth > 0))
        )
        .toBe(true)
      const [exterior = 0, plan = 0] = await project
        .locator('figcaption')
        .evaluateAll(captions => captions.map(caption => caption.getBoundingClientRect().top))
      if (width === 1440) expect(Math.abs(exterior - plan)).toBeLessThan(2)
      else expect(plan).toBeGreaterThan(exterior)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }

    await project.getByRole('link', { name: 'Back to project index' }).press('Enter')
    await expect(index).toBeFocused()
  })

  test(`readers can bookmark an essay and return to the issue without scripts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`${gallery}/magazine`)
    const issue = page.getByRole('main')
    const lead = issue.getByRole('link', { name: 'What the ferry leaves behind' })
    const contents = issue.getByRole('navigation', { name: 'In this issue' })
    await expect(contents.getByRole('link')).toHaveCount(3)
    await expect(issue.getByText('By Mina Calder', { exact: true }).filter({ visible: true })).toBeVisible()
    await lead.press('Enter')
    await expect(page).toHaveURL(/#ferry-wake$/u)
    await expect(issue.getByRole('article')).toHaveAccessibleName('What the ferry leaves behind')
    await expect(issue.getByRole('article').locator('[data-slot="prose"] p')).toHaveCount(4)
    await page.goBack()
    await expect(lead).toBeVisible()
    await contents.getByRole('link', { name: 'The blue thread' }).press('Enter')
    await expect(page).toHaveURL(/#blue-thread$/u)
    await page.reload()
    await expect(issue.getByRole('article')).toHaveAccessibleName('The blue thread')
    await issue.getByRole('link', { name: 'Back to issue 07' }).press('Enter')
    await expect(contents).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
