import { expect, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

const editablePreview = '.component-doc-preview [data-ui-combobox]:not([data-mode="select"])'

for (const width of [390, 1440]) {
  test(`Combobox keeps editing focus during option navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await openPreview(page, 'combobox')
    const root = page.locator(editablePreview)
    const input = root.getByRole('combobox', { name: 'Framework', exact: true })

    await input.fill('rea')
    await input.press('ArrowDown')
    await expect(input).toBeFocused()
    const option = root.getByRole('option', { selected: true })

    await expect(option).toHaveText('React')
    await expect(input).toHaveAttribute('aria-activedescendant', (await option.getAttribute('id')) ?? '')
    await input.press('Backspace')
    await expect(input).toHaveValue('re')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await input.press('ArrowDown')
    await input.press('Enter')
    await expect(input).toHaveValue('react')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
  })
}

test('select mode keeps one status across repeated empty searches and restores focus on clear', async ({ page }) => {
  await openPreview(page, 'combobox')
  const root = page.locator('.component-doc-preview [data-ui-combobox][data-mode="select"]')
  const input = root.getByRole('combobox', { name: 'Country', exact: true })
  const value = root.locator('input[name="country"]')
  const status = root.getByRole('status')
  const popup = root.locator('[data-ui-combobox-empty]')

  await expect(status).toBeEmpty()
  await expect(popup).toHaveAttribute('aria-hidden', 'true')
  for (const query of ['zz', 'zzz']) {
    await input.fill('ja')
    await expect(root.getByRole('option', { name: 'Japan' })).toBeVisible()
    const width = await input.evaluate(field => field.getBoundingClientRect().width)
    await expect.poll(async () => (await root.getByRole('listbox').boundingBox())?.width).toBeCloseTo(width, 0)
    await expect(status).toBeEmpty()
    await input.fill(query)
    await expect(popup).toHaveText('No countries match')
    expect((await popup.boundingBox())?.width).toBeCloseTo(width, 0)
    await expect(status).toHaveText('No countries match')
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
  }
  await input.press('Escape')
  await expect(status).toBeEmpty()
  await expect(input).toHaveValue('Colombia')
  await expect(value).toHaveValue('co')

  await input.fill('jap')
  await input.press('ArrowDown')
  const option = root.getByRole('option', { name: 'Japan', selected: true })
  await expect(option).toBeVisible()
  await expect(input).toHaveAttribute('aria-activedescendant', (await option.getAttribute('id')) ?? '')
  await input.press('Enter')
  await expect(input).toHaveValue('Japan')
  await expect(value).toHaveValue('jp')
  const clear = root.getByRole('button', { name: 'Clear country' })
  await clear.press('Enter')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(value).toHaveValue('')
  await expect(clear).toBeHidden()
})

test('Combobox ignores composing keys and follows options added after initialization', async ({ page }) => {
  await openPreview(page, 'combobox')
  const root = page.locator(editablePreview)
  const input = root.locator('input')

  await input.fill('rea')
  await input.press('ArrowDown')
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await expect(input).toHaveValue('rea')
  await expect(input).toHaveAttribute('aria-expanded', 'true')
  await input.fill('angular')
  await root.locator('[role="listbox"]').evaluate(list => {
    const option = document.createElement('button')

    option.type = 'button'
    option.setAttribute('role', 'option')
    option.dataset.value = 'angular'
    option.textContent = 'Angular'
    list.append(option)
  })
  await input.press('ArrowDown')
  await expect(root.getByRole('option', { name: 'Angular' })).toHaveAttribute('aria-selected', 'true')
  await input.press('Enter')
  await expect(input).toHaveValue('angular')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
})

test('Escape closes a Combobox before its containing dialog', async ({ page }) => {
  await openPreview(page, 'combobox')
  const root = page.locator(editablePreview)

  await root.evaluate(element => {
    const dialog = document.createElement('dialog')

    dialog.setAttribute('aria-label', 'Nested control fixture')
    element.before(dialog)
    dialog.append(element)
    dialog.showModal()
  })
  const input = page.getByRole('combobox', { name: 'Framework' })
  const dialog = page.getByRole('dialog', { name: 'Nested control fixture' })

  await input.fill('rea')
  await input.press('Escape')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  await expect(dialog).toBeVisible()
  await input.press('Escape')
  await expect(dialog).not.toBeVisible()
})

test('nested disclosures consume Escape once from either the trigger or the panel', async ({ page }) => {
  await openPreview(page, 'combobox')
  const root = page.locator(editablePreview)

  await root.evaluate(async element => {
    const wrapper = document.createElement('div')

    wrapper.setAttribute('data-ui-popover', '')
    wrapper.innerHTML = `<button data-ui-trigger aria-controls="outer-keyboard-panel">Outer popup</button>
      <div id="outer-keyboard-panel" data-ui-panel hidden>
        <div data-ui-popover><button data-ui-trigger aria-controls="inner-keyboard-panel">Inner popup</button>
          <div id="inner-keyboard-panel" data-ui-panel hidden></div>
        </div>
      </div>`
    element.before(wrapper)
    wrapper.querySelector('#inner-keyboard-panel')?.append(element)
    const initialize = (window as Window & { LumenInitUiPrimitives?: (scope: ParentNode) => Promise<void> })
      .LumenInitUiPrimitives

    if (!initialize) throw new Error('Expected runtime initializer')

    await initialize(document)
  })
  const outer = page.getByRole('button', { name: 'Outer popup', exact: true })
  const inner = page.getByRole('button', { name: 'Inner popup', exact: true })

  await outer.click()
  await inner.click()
  await inner.press('Escape')
  await expect(inner).toHaveAttribute('aria-expanded', 'false')
  await expect(outer).toHaveAttribute('aria-expanded', 'true')
  await inner.click()
  const input = root.locator('input')

  await input.fill('rea')
  await input.press('Escape')
  await expect(inner).toHaveAttribute('aria-expanded', 'true')
  await input.press('Home')
  await expect(input).toBeFocused()
  await input.press('Escape')
  await expect(inner).toHaveAttribute('aria-expanded', 'false')
  await expect(inner).toBeFocused()
  await expect(outer).toHaveAttribute('aria-expanded', 'true')
  await inner.press('Escape')
  await expect(outer).toHaveAttribute('aria-expanded', 'false')
  await expect(outer).toBeFocused()
})

for (const width of [390, 1440]) {
  test(`Combobox selection preserves form and hidden options at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await openPreview(page, 'combobox')
    const root = page.locator(editablePreview)

    await root.evaluate(element => {
      const form = document.createElement('form')

      form.dataset.submits = '0'
      form.addEventListener('submit', event => {
        event.preventDefault()
        form.dataset.submits = String(Number(form.dataset.submits) + 1)
      })
      element.before(form)
      form.append(element)
      const hidden = element.querySelector<HTMLElement>('[data-value="Astro"]')
      const option = element.querySelector<HTMLButtonElement>('[data-value="react"]')

      if (!hidden || !option) throw new Error('Expected options')

      hidden.hidden = true
      option.removeAttribute('type')
    })
    const input = root.locator('input')

    await input.fill('rea')
    await input.fill('')
    await expect(root.locator('[data-value="Astro"]')).toBeHidden()
    await root.getByRole('option', { name: 'React', exact: true }).click()
    await expect(input).toHaveValue('react')
    await expect(input).toBeFocused()
    await expect(page.locator('form[data-submits]')).toHaveAttribute('data-submits', '0')
    await input.fill('rea')
    await input.press('ArrowDown')
    await root.evaluate(element => element.closest('form')?.reset())
    await expect(input).toHaveValue('')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
  })
}

test('Combobox respects disabled fieldset ancestors and the first legend exception', async ({ page }) => {
  await openPreview(page, 'combobox')
  const root = page.locator(editablePreview)

  await root.evaluate(element => {
    const fieldset = document.createElement('fieldset')

    fieldset.dataset.comboboxFixture = ''
    element.before(fieldset)
    fieldset.append(element)
  })
  const input = root.locator('input')
  const fieldset = page.locator('fieldset[data-combobox-fixture]')

  await input.fill('rea')
  await input.press('ArrowDown')
  await fieldset.evaluate(element => {
    if (!(element instanceof HTMLFieldSetElement)) throw new Error('Expected fieldset')

    element.disabled = true
  })
  await expect(input).toBeDisabled()
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  await expect(input).not.toHaveAttribute('aria-activedescendant')
  await root.evaluate(element => {
    const legend = document.createElement('legend')
    const fieldset = element.closest('fieldset')

    if (!fieldset) throw new Error('Expected fieldset')

    fieldset.prepend(legend)
    legend.append(element)
  })
  await expect(input).toBeEnabled()
  await input.fill('rea')
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(input).toHaveValue('react')
})

test('Combobox observes form resets and disabled ancestors inside shadow DOM', async ({ page }) => {
  await openPreview(page, 'combobox')
  await page.locator(editablePreview).evaluate(async element => {
    const host = document.createElement('div')

    host.id = 'shadow-combobox-fixture'
    document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const form = document.createElement('form')
    const fieldset = document.createElement('fieldset')

    fieldset.append(element.cloneNode(true))
    form.append(fieldset)
    shadow.append(form)
    const initialize = (window as Window & { LumenInitUiPrimitives?: (scope: ParentNode) => Promise<void> })
      .LumenInitUiPrimitives

    if (!initialize) throw new Error('Expected runtime initializer')

    await initialize(shadow)
  })
  const host = page.locator('#shadow-combobox-fixture')
  const input = host.locator('input[role="combobox"]')

  await input.fill('rea')
  await input.press('ArrowDown')
  await host.locator('form').evaluate(form => {
    if (!(form instanceof HTMLFormElement)) throw new Error('Expected form')

    form.reset()
  })
  await expect(input).toHaveValue('')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  await expect(input).not.toHaveAttribute('aria-activedescendant')
  await input.fill('rea')
  await input.press('ArrowDown')
  await host.locator('fieldset').evaluate(fieldset => {
    if (!(fieldset instanceof HTMLFieldSetElement)) throw new Error('Expected fieldset')

    fieldset.disabled = true
  })
  await expect(input).toBeDisabled()
  await expect(input).toHaveAttribute('aria-expanded', 'false')
})
