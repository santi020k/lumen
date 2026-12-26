import { expect, type Page, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

const inputStyles = (page: Page, form: string) =>
  page
    .getByRole('form', { name: form })
    .getByRole('textbox')
    .first()
    .evaluate(input => {
      const { borderBottomWidth, borderTopWidth, boxShadow } = getComputedStyle(input)

      return { borderBottomWidth, borderTopWidth, boxShadow }
    })

test('each field look draws its own frame and shows focus', async ({ page }) => {
  await openPreview(page, 'form')

  const outline = await inputStyles(page, 'Outline fields')
  const underline = await inputStyles(page, 'Underline fields')

  expect(Number.parseFloat(outline.borderTopWidth)).toBeGreaterThan(0)
  expect(Number.parseFloat(underline.borderTopWidth)).toBe(0)
  expect(Number.parseFloat(underline.borderBottomWidth)).toBeGreaterThan(0)

  for (const name of ['Outline fields', 'Filled fields', 'Underline fields', 'Quiet fields']) {
    const input = page.getByRole('form', { name }).getByRole('textbox').first()
    const rest = await inputStyles(page, name)

    await input.focus()
    await page.keyboard.press('Shift')
    await expect.poll(async () => (await inputStyles(page, name)).boxShadow).not.toBe(rest.boxShadow)
  }
})

test('labels keep naming their field inside the frame and beside it', async ({ page }) => {
  await openPreview(page, 'form')

  const inside = page.getByRole('form', { name: 'Labels inside the field' })
  const input = inside.getByLabel('Full name')
  const label = inside.getByText('Full name', { exact: true })

  // Mouse clicks use viewport coordinates, so bring the field into view before measuring it.
  await input.scrollIntoViewIfNeeded()

  const [inputBox, labelBox] = [await input.boundingBox(), await label.boundingBox()]

  if (!inputBox || !labelBox) throw new Error('Expected the field and its label to be visible')

  expect(labelBox.y).toBeGreaterThanOrEqual(inputBox.y)
  expect(labelBox.y + labelBox.height).toBeLessThan(inputBox.y + inputBox.height)

  // The label sits over the field, so a click on it must still reach the control.
  await page.mouse.click(labelBox.x + 4, labelBox.y + labelBox.height / 2)
  await expect(input).toBeFocused()
})

test('inside labels wrap above a narrow field when text is enlarged', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 375 })
  await openPreview(page, 'form')
  const form = page.getByRole('form', { name: 'Labels inside the field' })
  const label = form.getByText('Full name', { exact: true })
  const longName = 'Full name of the person receiving the order'
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  await label.evaluate((element, name) => {
    element.textContent = name
  }, longName)
  const wrapped = form.getByText(longName, { exact: true })
  const input = form.getByLabel(longName)
  const [inputBox, labelBox] = await Promise.all([input.boundingBox(), wrapped.boundingBox()])
  if (!inputBox || !labelBox) throw new Error('Expected the enlarged field and its label to be visible')
  expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(inputBox.y)
  expect(await wrapped.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await wrapped.click()
  await expect(input).toBeFocused()
})

test('side labels return to the top on a phone', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 340 })
  await openPreview(page, 'form')

  const form = page.getByRole('form', { name: 'Labels beside the field' })
  const inputBox = await form.getByLabel('Full name').boundingBox()
  const labelBox = await form.getByText('Full name', { exact: true }).boundingBox()

  if (!inputBox || !labelBox) throw new Error('Expected the field and its label to be visible')

  expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(inputBox.y)
})

test('chips and list rows keep native keyboard behavior', async ({ page }) => {
  await openPreview(page, 'choice-list')

  const standard = page.getByRole('radio', { name: 'Standard' })

  await standard.focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Express' })).toBeChecked()

  await openPreview(page, 'checkbox-card')

  const chip = page.getByRole('checkbox', { name: 'Writing' })

  await chip.focus()
  await page.keyboard.press('Space')
  await expect(chip).toBeChecked()
})
