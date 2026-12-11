import { expect, type Page, test } from '@playwright/test'

const openPage = async (page: Page) => {
  await page.goto('/visual/adapter-ownership')
  await expect(page.locator('main')).toHaveAttribute('data-elements-registered', 'true')
  await page.getByRole('button', { name: 'Mount late islands' }).click()
  await expect(page.locator('[data-ownership-island="late"]')).toBeVisible()
  await page.getByRole('button', { name: 'Enhance controls' }).click()
  await expect(page.locator('main')).toHaveAttribute('data-elements-enhanced', 'true')
}

for (const prefix of ['early', 'late'] as const) {
  test(`${prefix} React ListBox selection changes once with Elements registered`, async ({ page }) => {
    await openPage(page)
    const island = page.locator(`[data-ownership-island="${prefix}"]`)
    const list = island.getByRole('listbox', { name: `${prefix} reviewers`, exact: true })
    await list.getByRole('option', { name: 'Bruno' }).click()
    await expect(island.locator('[data-ownership-reviewers]')).toHaveText('Bruno')
    await expect(island.locator('[data-ownership-reviewer-changes]')).toHaveText('1')
    await expect(island.locator('[data-ownership-reviewer-inputs]')).toHaveText('1')
    await expect(list.getByRole('option', { name: 'Bruno' })).toHaveAttribute('aria-selected', 'true')
    await list.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('Space')
    await expect(island.locator('[data-ownership-reviewers]')).toHaveText('Bruno,Amina')
    await expect(island.locator('[data-ownership-reviewer-changes]')).toHaveText('2')
    await expect(island.locator('[data-ownership-reviewer-inputs]')).toHaveText('2')
  })

  test(`${prefix} React islands keep React ownership after Elements registration`, async ({ page }) => {
    await openPage(page)
    const island = page.locator(`[data-ownership-island="${prefix}"]`)
    const trigger = island.getByRole('button', { name: `${prefix} due date` })

    await expect(trigger).toHaveAttribute('id', `${prefix}-due`)
    await expect(island.locator(`#${prefix}-due-native`)).toHaveCount(1)
    await expect(island.locator('[data-ui-bound]')).toHaveCount(0)

    await island.getByRole('button', { name: `${prefix} set March` }).click()
    await trigger.click()
    await expect(island.locator('[data-ui-date-picker-popover] [data-date="2024-03-12"]')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toBeFocused()

    const calendar = island.getByRole('grid').last()

    await calendar.locator('[data-date="2026-09-15"]').click()
    await expect(island.locator('[data-ownership-calendar-value]')).toHaveText('2026-09-15')

    await island.getByRole('textbox', { name: `${prefix} code` }).pressSequentially('12')
    await expect(island.locator('[data-ownership-code]')).toHaveText('12')
    await expect(island.locator('[data-ui-input-otp-char]')).toHaveText(['1', '2', '', ''])
    await island.getByRole('textbox', { name: `${prefix} code` }).fill('6543')
    await expect(island.locator('[data-ownership-code]')).toHaveText('6543')
    await island.getByRole('textbox', { name: `${prefix} code` }).fill('9876')
    await expect(island.locator('[data-ownership-code]')).toHaveText('9876')
    await expect(island.locator('[data-ui-input-otp-char]')).toHaveText(['9', '8', '7', '6'])
    await island.getByRole('textbox', { name: `${prefix} code` }).selectText()
    await page.keyboard.type('1234')
    await expect(island.locator('[data-ownership-code]')).toHaveText('1234')
  })
}

for (const touch of [false, true]) {
  test.describe(touch ? 'touch OTP editing' : 'mouse OTP editing', () => {
    test.use({ hasTouch: touch })

    for (const prefix of ['early', 'late'] as const) {
      test(`${prefix} React OTP replaces and deletes clicked digits without trapping the final digit`, async ({
        page
      }) => {
        // Mobile WebKit scrolls each target into view between keyboard edits.
        test.slow()
        await openPage(page)
        const island = page.locator(`[data-ownership-island="${prefix}"]`)
        const input = island.getByRole('textbox', { name: `${prefix} code` })
        const buttons = island.locator('[data-ui-input-otp-segment]')
        const chars = island.locator('[data-ui-input-otp-char]')
        const clickSegment = async (index: number) => {
          if (touch) await buttons.nth(index).tap()
          else await buttons.nth(index).click()
        }

        await input.fill('1234')
        await clickSegment(3)

        for (const remaining of ['123', '12', '1', '']) {
          await page.keyboard.press('Backspace')
          await expect(input).toHaveValue(remaining)
          await expect(island.locator('[data-ownership-code]')).toHaveText(remaining || 'empty')
          await expect(chars).toHaveText(Array.from({ length: 4 }, (_, index) => remaining[index] ?? ''))
        }

        for (let index = 0; index < 4; index++) {
          await input.fill('1234')
          await clickSegment(index)
          await page.keyboard.press('9')
          const replaced = `${'1234'.slice(0, index)}9${'1234'.slice(index + 1)}`
          await expect(input).toHaveValue(replaced)
          await expect(chars).toHaveText(Array.from({ length: 4 }, (_, index) => replaced[index] ?? ''))
          await clickSegment(index)
          await page.keyboard.press('Delete')
          await expect(input).toHaveValue(`${'1234'.slice(0, index)}${'1234'.slice(index + 1)}`)
        }

        await input.fill('7')
        await clickSegment(0)
        await page.keyboard.press('Backspace')
        await expect(input).toHaveValue('')
        await input.pressSequentially('56')
        await clickSegment(3)
        await page.keyboard.press('7')
        await expect(input).toHaveValue('567')
      })
    }
  })
}
