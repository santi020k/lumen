import { expect, type Page, test } from '@playwright/test'

const openCompatibility = async (page: Page) => {
  await page.goto('/docs/web/consumer-workflows')

  const form = page.getByRole('form', { name: 'Consumer compatibility' })

  await expect(form).toBeVisible()

  return {
    form,
    amount: form.getByRole('textbox', { name: 'Whole pesos (COP)' }),
    city: form.getByRole('combobox', { name: 'Delivery city', exact: true }),
    tag: form.getByRole('combobox', { name: 'Catalog tag', exact: true }),
    submission: page.locator('[data-compat-submission]')
  }
}

test('whole-peso amounts submit canonical digits and reset to the default', async ({ page }) => {
  const { form, amount, submission } = await openCompatibility(page)

  await expect(amount).toHaveValue('1.250.000')

  await expect(submission).toHaveText('No values submitted yet.')

  await amount.fill('')

  await amount.fill('1234567')
  await amount.evaluate(input => {
    if (input instanceof HTMLInputElement) input.setSelectionRange(3, 3)
  })
  await amount.press('9')
  await expect(amount).toHaveValue('12.934.567')
  await expect(amount).toHaveJSProperty('selectionStart', 4)
  await amount.fill('')

  // Negative signs and decimal separators are rejected for nonnegative whole pesos.
  await amount.pressSequentially('-')

  await expect(amount).toHaveValue('')

  await amount.pressSequentially('12,')

  await expect(amount).toHaveValue('12')

  await amount.fill('')

  // The visible length allows 15 digits plus four group separators; a sixteenth digit is ignored.
  await amount.pressSequentially('1234567890123456')

  await expect(amount).toHaveValue('123.456.789.012.345')

  await form.getByRole('button', { name: 'Show submitted values' }).click()

  await expect(submission).toHaveText('FormData: {"amount":"123456789012345","city":"bog","tag":""}')

  await form.getByRole('button', { name: 'Reset sample form' }).click()

  await expect(amount).toHaveValue('1.250.000')

  await expect(submission).toHaveText('Form reset. Submit again to see the original values.')

  await form.getByRole('button', { name: 'Show submitted values' }).click()

  await expect(submission).toHaveText('FormData: {"amount":"1250000","city":"bog","tag":""}')
})

test('filled amounts past 15 digits report overflow instead of truncating silently', async ({ page }) => {
  const { amount } = await openCompatibility(page)

  await amount.fill('1234567890123456')

  expect(await amount.evaluate(input => (input instanceof HTMLInputElement ? input.validity.customError : false))).toBe(
    true
  )

  expect(await amount.evaluate(input => (input instanceof HTMLInputElement ? input.validationMessage : ''))).toContain(
    '15 digits'
  )
})

test('searchable selects separate empty catalogs from no matches and submit option values', async ({ page }) => {
  const { form, amount, city, tag, submission } = await openCompatibility(page)
  const cityRoot = form
    .locator('[data-ui-combobox]')
    .filter({ has: page.getByRole('combobox', { name: 'Delivery city', exact: true }) })
  const tagRoot = form
    .locator('[data-ui-combobox]')
    .filter({ has: page.getByRole('combobox', { name: 'Catalog tag', exact: true }) })

  await expect(city).toHaveValue('Bogotá')

  await form.getByRole('button', { name: 'Clear delivery city' }).click()

  await expect(city).toHaveValue('')

  await expect(city).toBeFocused()

  // Accent-insensitive filtering is supplied by the application through filterOption.
  await city.fill('medellin')

  await expect(cityRoot.getByRole('option')).toHaveText(['Medellín'])

  await city.press('ArrowDown')

  await expect(city).toHaveAttribute('aria-activedescendant', 'consumer-compat-city-list-option-0')

  await city.press('Enter')

  await expect(city).toHaveValue('Medellín')

  await expect(submission).toHaveText('No values submitted yet.')

  await city.fill('zzz')

  await expect(cityRoot.getByRole('status')).toHaveText('No matching city. Clear the search or try a different name.')

  await expect(city).toHaveAttribute('aria-expanded', 'false')

  await expect(cityRoot.getByRole('option')).toHaveCount(0)

  // Escape discards the query and keeps the chosen option.
  await city.press('Escape')

  await expect(city).toHaveValue('Medellín')

  await tag.focus()

  await expect(tagRoot.getByRole('status')).toHaveText('This catalog has no tags yet.')

  await expect(tag).toHaveAttribute('aria-expanded', 'false')

  await tag.press('Escape')

  await expect(amount).toHaveValue('1.250.000')

  await form.getByRole('button', { name: 'Show submitted values' }).click()

  await expect(submission).toHaveText('FormData: {"amount":"1250000","city":"mde","tag":""}')

  await form.getByRole('button', { name: 'Reset sample form' }).click()

  await expect(city).toHaveValue('Bogotá')

  await form.getByRole('button', { name: 'Show submitted values' }).click()

  await expect(submission).toHaveText('FormData: {"amount":"1250000","city":"bog","tag":""}')
})

test('compatibility labels are unique on the page', async ({ page }) => {
  await openCompatibility(page)

  await expect(page.getByRole('textbox', { name: 'Whole pesos (COP)', exact: true })).toHaveCount(1)

  for (const name of ['Delivery city', 'Catalog tag'])
    await expect(page.getByRole('combobox', { name, exact: true })).toHaveCount(1)

  for (const name of ['Clear delivery city', 'Show submitted values', 'Reset sample form'])
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(1)
})

test('shared search dialog recovers from no matches by keyboard and restores focus', async ({ page }) => {
  await page.goto('/docs/web/consumer-workflows')

  const trigger = page.getByRole('button', { name: 'Search Lumen', exact: true })

  await expect(trigger).toHaveAttribute('data-ready', '')

  await trigger.focus()

  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: 'Search Lumen', exact: true })
  const input = dialog.getByRole('combobox', { name: 'Search docs' })
  const results = page.locator('#global-docs-search-results')

  await expect(dialog).toBeVisible()

  await expect(input).toBeFocused()

  await input.fill('kumquat')

  await expect(dialog.getByRole('status')).toHaveText('No results for “kumquat”. Try a component, prop, or task.')

  await expect(input).toHaveAttribute('aria-expanded', 'false')

  await expect(results.getByRole('option')).toHaveCount(0)

  // Recovery: editing the query from the keyboard brings results back without reopening.
  await input.press('ControlOrMeta+a')

  await input.pressSequentially('button')

  await expect(results.getByRole('option').first()).toBeVisible()

  await expect(input).toHaveAttribute('aria-expanded', 'true')

  await input.press('ArrowDown')

  await expect(input).toBeFocused()

  await expect(input).toHaveAttribute('aria-activedescendant', /^global-docs-search-option-\d+$/u)

  await input.press('Escape')

  await expect(dialog).toBeHidden()

  await expect(trigger).toBeFocused()
})
