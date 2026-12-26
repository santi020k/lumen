// @vitest-environment jsdom

import { afterEach, describe, expect, test as it, test, vi } from 'vitest'

import { createLumenComboboxController, resolveLumenComboboxMode } from './combobox.js'

const cleanups: (() => void)[] = []
const fixture = (form?: HTMLFormElement) => {
  const root = document.createElement('div')

  root.innerHTML = `<label>Framework<input role="combobox"></label><div role="listbox">
    <button role="option" data-value="astro">Astro</button>
    <button role="option" data-value="react">React</button>
    <button role="option" data-value="vue" disabled>Vue</button>
  </div>`
  if (form) {
    document.body.append(form)
    form.append(root)
  } else {
    document.body.append(root)
  }
  const input = root.querySelector('input')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')

  if (!input || !list) throw new Error('Missing Combobox fixture')
  const controller = createLumenComboboxController(root)

  cleanups.push(controller.destroy)
  return { root, input, list, controller }
}
const press = (input: HTMLElement, key: string, extra: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...extra })

  input.dispatchEvent(event)
  return event
}
const type = (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new InputEvent('input', { bubbles: true }))
}
const activeText = (input: HTMLInputElement) =>
  document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.textContent

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe('Combobox DOM controller', () => {
  it('accepted reset closes stale options and filters using the restored default without changes', () => {
    vi.useFakeTimers()
    const form = document.createElement('form')
    const { input, list } = fixture(form)
    input.defaultValue = 'astro'
    const change = vi.fn()
    input.addEventListener('change', change)
    type(input, 'rea')
    press(input, 'ArrowDown')
    expect(activeText(input)).toBe('React')
    form.reset()
    vi.runAllTimers()
    expect(input.value).toBe('astro')
    expect(list.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    expect(list.querySelector('[data-value="react"]')?.hasAttribute('hidden')).toBe(true)
    expect(change).not.toHaveBeenCalled()
    press(input, 'ArrowDown')
    expect(activeText(input)).toBe('Astro')
  })

  it('cancelled reset preserves the open list and active option', () => {
    vi.useFakeTimers()
    const form = document.createElement('form')
    const { input, list } = fixture(form)
    form.addEventListener('reset', event => {
      event.preventDefault()
    })
    type(input, 'rea')
    press(input, 'ArrowDown')
    form.reset()
    vi.runAllTimers()
    expect(input.value).toBe('rea')
    expect(list.hidden).toBe(false)
    expect(activeText(input)).toBe('React')
  })

  it('destroy cancels pending reset work and removes the reset listener', () => {
    vi.useFakeTimers()
    const form = document.createElement('form')
    const { controller } = fixture(form)
    form.reset()
    expect(vi.getTimerCount()).toBe(1)
    controller.destroy()
    expect(vi.getTimerCount()).toBe(0)
    form.reset()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps editing focus, skips disabled choices, commits the active option once', () => {
    const { input, list } = fixture()
    const changes: string[] = []

    input.addEventListener('change', () => changes.push(input.value))
    input.focus()
    press(input, 'ArrowUp')
    expect(activeText(input)).toBe('React')
    expect(document.activeElement).toBe(input)
    press(input, 'ArrowDown')
    expect(activeText(input)).toBe('Astro')
    press(input, 'ArrowDown')
    press(input, 'Enter')
    expect(input.value).toBe('react')
    expect(changes).toEqual(['react'])
    expect(list.hidden).toBe(true)
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    expect(press(input, 'Enter').defaultPrevented).toBe(false)
  })

  it('leaves text editing keys alone and clears the active option after typing', () => {
    const { input } = fixture()

    input.focus()
    press(input, 'ArrowDown')
    for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
      expect(press(input, key).defaultPrevented).toBe(false)
    }
    type(input, 'rea')
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    expect(press(input, 'Enter').defaultPrevented).toBe(false)
    press(input, 'ArrowDown')
    expect(activeText(input)).toBe('React')
  })

  it('ignores composing and canceled shortcuts', () => {
    const { input, list } = fixture()

    input.focus()
    press(input, 'ArrowDown')
    for (const key of ['Enter', 'Escape', 'ArrowDown']) {
      expect(press(input, key, { isComposing: true }).defaultPrevented).toBe(false)
    }
    expect(activeText(input)).toBe('Astro')
    expect(input.value).toBe('')
    expect(list.hidden).toBe(false)
    const canceled = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })

    canceled.preventDefault()
    input.dispatchEvent(canceled)
    expect(input.value).toBe('')
  })

  it('discovers new options, filters labels, and clears removed or disabled active options', async () => {
    const { input, list } = fixture()

    input.focus()
    type(input, 'angular')
    const option = document.createElement('button')

    option.setAttribute('role', 'option')
    option.dataset.value = 'ng'
    option.textContent = 'Angular'
    list.append(option)
    await Promise.resolve()
    expect(option.tabIndex).toBe(-1)
    press(input, 'ArrowDown')
    expect(activeText(input)).toBe('Angular')
    option.disabled = true
    await Promise.resolve()
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    option.disabled = false
    await Promise.resolve()
    press(input, 'ArrowDown')
    option.remove()
    await Promise.resolve()
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
  })

  it('delegates pointer selection to new options and refuses disabled choices', () => {
    const { input, list } = fixture()

    input.focus()
    const option = document.createElement('button')

    option.setAttribute('role', 'option')
    option.textContent = 'New choice'
    option.setAttribute('aria-disabled', 'true')
    list.append(option)
    option.click()
    expect(input.value).toBe('')
    option.removeAttribute('aria-disabled')
    option.click()
    expect(input.value).toBe('New choice')
    expect(document.activeElement).toBe(input)
    expect(list.hidden).toBe(true)
  })

  it('handles only the first Escape and closes when focus leaves', () => {
    const { root, input, list } = fixture()
    const outside = document.createElement('button')

    document.body.append(outside)
    input.focus()
    expect(press(input, 'Escape').defaultPrevented).toBe(true)
    expect(press(input, 'Escape').defaultPrevented).toBe(false)
    type(input, '')
    outside.focus()
    expect(list.hidden).toBe(true)
    root.remove()
  })

  it.each(['disabled', 'readOnly'] as const)(
    'settles observer deliveries when an open input becomes %s',
    async state => {
      const { input, list, controller } = fixture()
      input.focus()
      press(input, 'ArrowDown')
      const hiddenWrites = vi.spyOn(list, 'hidden', 'set')
      try {
        input[state] = true
        // Drain several observer deliveries without using a timer that a mutation loop could starve.
        for (let delivery = 0; delivery < 5; delivery += 1) await Promise.resolve()
        expect(list.hidden).toBe(true)
        expect(input.getAttribute('aria-expanded')).toBe('false')
        expect(input.hasAttribute('aria-activedescendant')).toBe(false)
        expect(hiddenWrites).toHaveBeenCalledOnce()
        input[state] = false
        await Promise.resolve()
        press(input, 'ArrowDown')
        expect(list.hidden).toBe(false)
        expect(activeText(input)).toBe('Astro')
      } finally {
        controller.destroy()
        hiddenWrites.mockRestore()
      }
    }
  )

  it('respects readonly and disabled inputs and releases listeners on destroy', () => {
    const { input, list, controller } = fixture()

    input.readOnly = true
    input.focus()
    expect(press(input, 'ArrowDown').defaultPrevented).toBe(false)
    expect(list.hidden).toBe(true)
    input.readOnly = false
    input.disabled = true
    expect(press(input, 'ArrowDown').defaultPrevented).toBe(false)
    input.disabled = false
    controller.destroy()
    type(input, 'rea')
    expect(list.hidden).toBe(true)
  })
})

test('selecting an option cancels its native form submission', () => {
  const form = document.createElement('form')
  const { input, list } = fixture(form)
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault()
  })

  form.addEventListener('submit', submit)
  const option = list.querySelector<HTMLButtonElement>('[data-value="astro"]')

  if (!option) throw new Error('Expected option')

  input.focus()
  option.click()
  expect(input.value).toBe('astro')
  expect(submit).not.toHaveBeenCalled()
})

test('filtering preserves application-hidden options and restores only its own changes', async () => {
  const { input, list, controller } = fixture()
  const astro = list.querySelector<HTMLElement>('[data-value="astro"]')
  const react = list.querySelector<HTMLElement>('[data-value="react"]')

  if (!astro || !react) throw new Error('Expected options')

  astro.hidden = true
  type(input, 'vue')
  expect(react.hidden).toBe(true)
  type(input, '')
  await Promise.resolve()
  expect(astro.hidden).toBe(true)
  expect(react.hidden).toBe(false)
  react.hidden = true
  await Promise.resolve()
  expect(react.hidden).toBe(true)
  astro.hidden = false
  type(input, 'vue')
  expect(astro.hidden).toBe(true)
  controller.destroy()
  expect(astro.hidden).toBe(false)
  expect(react.hidden).toBe(true)
})

test('closes and refuses selection when an ancestor fieldset becomes disabled', async () => {
  const { root, input, list } = fixture()
  const fieldset = document.createElement('fieldset')

  root.before(fieldset)
  fieldset.append(root)
  input.focus()
  press(input, 'ArrowDown')
  fieldset.disabled = true
  // An event still reaches a disabled input when an application dispatches it.
  press(input, 'Enter')
  expect(input.value).toBe('')
  await Promise.resolve()
  expect(list.hidden).toBe(true)
  fieldset.disabled = false
  await Promise.resolve()
  press(input, 'ArrowDown')
  expect(activeText(input)).toBe('Astro')
})

test('tracks current form ownership for resets after initialization', () => {
  vi.useFakeTimers()
  const { input, list } = fixture()
  const form = document.createElement('form')

  form.id = 'late-combobox-form'
  document.body.append(form)
  input.setAttribute('form', form.id)
  type(input, 'rea')
  press(input, 'ArrowDown')
  form.reset()
  vi.runAllTimers()
  expect(input.value).toBe('')
  expect(list.hidden).toBe(true)
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
})

test('preserves application re-hiding while filtered, even before observer delivery', async () => {
  const { input, list } = fixture()
  const react = list.querySelector<HTMLElement>('[data-value="react"]')

  if (!react) throw new Error('Expected option')

  type(input, 'vue')
  react.hidden = true
  type(input, '')
  await Promise.resolve()
  expect(react.hidden).toBe(true)
})

test('repeated filter transitions retain filter ownership before observer delivery', async () => {
  const { input, list, controller } = fixture()
  const react = list.querySelector<HTMLElement>('[data-value="react"]')

  if (!react) throw new Error('Expected option')

  type(input, 'vue')
  type(input, '')
  type(input, 'vue')
  await Promise.resolve()
  controller.destroy()
  expect(react.hidden).toBe(false)
})

test('handles resets and disabled fieldset ancestors inside a shadow root', async () => {
  vi.useFakeTimers()
  const host = document.createElement('div')

  document.body.append(host)
  const shadow = host.attachShadow({ mode: 'open' })
  const form = document.createElement('form')
  const fieldset = document.createElement('fieldset')
  const root = document.createElement('div')

  root.innerHTML =
    '<input role="combobox"><div role="listbox"><button type="button" role="option" data-value="react">React</button></div>'
  fieldset.append(root)
  form.append(fieldset)
  shadow.append(form)
  const input = root.querySelector('input')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')

  if (!input || !list) throw new Error('Expected shadow controls')

  cleanups.push(createLumenComboboxController(root).destroy)
  type(input, 'rea')
  press(input, 'ArrowDown')
  form.reset()
  vi.runAllTimers()
  expect(input.value).toBe('')
  expect(list.hidden).toBe(true)
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
  type(input, 'rea')
  press(input, 'ArrowDown')
  fieldset.disabled = true
  await Promise.resolve()
  expect(list.hidden).toBe(true)
})

test('preserves application visibility after synchronous unhide and re-hide', () => {
  const { input, list, controller } = fixture()
  const react = list.querySelector<HTMLElement>('[data-value="react"]')

  if (!react) throw new Error('Expected option')

  type(input, 'vue')
  react.hidden = false
  react.hidden = true
  type(input, '')
  expect(react.hidden).toBe(true)
  controller.destroy()
  expect(react.hidden).toBe(true)
})

test('combobox uses its iframe realm for selection, focus and outside presses', async () => {
  const frame = document.createElement('iframe')

  document.body.append(frame)

  const owner = frame.contentDocument
  if (!owner) throw new Error('Missing iframe document')

  const root = owner.createElement('div')

  root.innerHTML =
    '<input role="combobox"><div role="listbox"><button role="option" data-value="astro">Astro</button><button role="option" data-value="react">React</button></div>'

  owner.body.append(root)

  const input = root.querySelector('input')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')
  const option = list?.querySelector('button')
  const Event = owner.defaultView?.Event
  const FocusEvent = owner.defaultView?.FocusEvent

  if (!input || !list || !option || !Event || !FocusEvent) throw new Error('Missing iframe controls')

  const controller = createLumenComboboxController(root)

  cleanups.push(controller.destroy)

  input.focus()

  const down = new Event('pointerdown', { bubbles: true, cancelable: true })

  option.dispatchEvent(down)

  expect(down.defaultPrevented).toBe(true)

  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: option }))

  expect(list.hidden).toBe(false)

  option.click()

  expect(input.value).toBe('astro')

  expect(list.hidden).toBe(true)

  input.focus()

  input.dispatchEvent(new Event('focus'))

  owner.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

  expect(list.hidden).toBe(true)

  controller.destroy()

  option.click()

  expect(input.value).toBe('astro')

  await Promise.resolve()
})

test('combobox handles parent-created controls adopted into an iframe', async () => {
  const frame = document.createElement('iframe')

  document.body.append(frame)

  const owner = frame.contentDocument
  if (!owner) throw new Error('Missing iframe document')

  const root = document.createElement('div')

  root.innerHTML =
    '<input role="combobox"><div role="listbox"><button role="option" data-value="astro">Astro</button><button role="option" data-value="react">React</button></div>'

  owner.body.append(root)

  const input = root.querySelector('input')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')
  const option = list?.querySelector('button')
  const Event = owner.defaultView?.Event
  const FocusEvent = owner.defaultView?.FocusEvent

  if (!input || !list || !option || !Event || !FocusEvent) throw new Error('Missing iframe controls')

  const controller = createLumenComboboxController(root)

  cleanups.push(controller.destroy)

  input.focus()

  const down = new Event('pointerdown', { bubbles: true, cancelable: true })

  option.dispatchEvent(down)

  expect(down.defaultPrevented).toBe(true)

  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: option }))

  expect(list.hidden).toBe(false)

  input.value = 'react'

  input.dispatchEvent(new Event('input', { bubbles: true }))

  expect(option.hidden).toBe(true)

  option.hidden = false

  await Promise.resolve()

  input.dispatchEvent(new Event('input', { bubbles: true }))

  expect(option.hidden).toBe(true)

  input.value = ''

  input.dispatchEvent(new Event('input', { bubbles: true }))

  option.click()

  expect(input.value).toBe('astro')

  expect(list.hidden).toBe(true)

  input.focus()

  input.dispatchEvent(new Event('focus'))

  owner.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

  expect(list.hidden).toBe(true)

  controller.destroy()

  option.click()

  expect(input.value).toBe('astro')

  await Promise.resolve()
})

test('combobox keyboard selection skips effectively disabled fieldset options', () => {
  const { root, input, list } = fixture()
  const option = list.querySelector('button')

  if (!option) throw new Error('Missing fieldset option')

  const fieldset = document.createElement('fieldset')

  fieldset.disabled = true

  option.replaceWith(fieldset)

  fieldset.append(option)

  expect(option.hasAttribute('disabled')).toBe(false)

  press(input, 'ArrowDown')

  press(input, 'Enter')

  expect(input.value).toBe('react')

  expect(root.querySelector('[aria-selected="true"]')).toBeNull()
})

const selectFixture = (value = '', form?: HTMLFormElement) => {
  const root = document.createElement('div')

  root.innerHTML = `<label>Country<input role="combobox"></label>
    <input type="hidden" data-ui-combobox-value name="country" value="${value}">
    <div role="listbox">
      <button role="option" data-value="co">Colombia</button>
      <button role="option" data-value="jp">Japan</button>
      <button role="option" data-value="pe" disabled>Peru</button>
    </div>`
  if (form) {
    document.body.append(form)
    form.append(root)
  } else {
    document.body.append(root)
  }
  const input = root.querySelector<HTMLInputElement>('input[role="combobox"]')
  const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')

  if (!input || !hidden || !list) throw new Error('Missing select-mode Combobox fixture')
  const controller = createLumenComboboxController(root)

  cleanups.push(controller.destroy)
  return { root, input, hidden, list, controller }
}

const visibleLabels = (list: HTMLElement) =>
  [...list.querySelectorAll<HTMLElement>('[role="option"]')]
    .filter(option => !option.hidden)
    .map(option => option.textContent)

describe('Combobox select mode', () => {
  it('resolves only select as select mode', () => {
    expect(resolveLumenComboboxMode('select')).toBe('select')
    expect(resolveLumenComboboxMode('text')).toBe('text')
    expect(resolveLumenComboboxMode('Select')).toBe('text')
    expect(resolveLumenComboboxMode(undefined)).toBe('text')
  })

  it('shows the label of the initial value and submits the value', () => {
    const form = document.createElement('form')
    const { input } = selectFixture('jp', form)

    expect(input.value).toBe('Japan')
    expect(new FormData(form).get('country')).toBe('jp')
  })

  it('writes the chosen value to the hidden input, shows its label and reports the change there', () => {
    const { input, hidden } = selectFixture()
    const fieldChange = vi.fn()
    const valueChange = vi.fn()

    input.addEventListener('change', fieldChange)
    hidden.addEventListener('change', valueChange)
    input.focus()
    type(input, 'jap')
    press(input, 'ArrowDown')
    press(input, 'Enter')

    expect(hidden.value).toBe('jp')
    expect(input.value).toBe('Japan')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(valueChange).toHaveBeenCalledTimes(1)
    expect(fieldChange).not.toHaveBeenCalled()
  })

  it('reverts typed text when the list closes without a choice', () => {
    const { input, hidden } = selectFixture('co')

    input.focus()
    type(input, 'zzz')
    press(input, 'Escape')

    expect(input.value).toBe('Colombia')
    expect(hidden.value).toBe('co')

    type(input, 'jap')
    input.blur()

    expect(input.value).toBe('Colombia')
  })

  it('clears the value when the text is emptied, and only then', () => {
    const { input, hidden } = selectFixture('co')
    const valueChange = vi.fn()

    hidden.addEventListener('change', valueChange)
    input.focus()
    type(input, '  ')
    input.blur()

    expect(hidden.value).toBe('')
    expect(input.value).toBe('')
    expect(valueChange).toHaveBeenCalledTimes(1)
  })

  it('shows every option again after a filtered list closes', () => {
    const { input, list } = selectFixture('co')

    input.focus()
    type(input, 'jap')

    expect(visibleLabels(list)).toEqual(['Japan'])

    press(input, 'Escape')
    input.blur()
    input.focus()

    expect(visibleLabels(list)).toEqual(['Colombia', 'Japan', 'Peru'])
  })

  it('reverts on Enter without an active option and lets the form submit the shown choice', () => {
    const { input } = selectFixture('co')

    input.focus()
    type(input, 'zzz')
    const enter = press(input, 'Enter')

    expect(enter.defaultPrevented).toBe(false)
    expect(input.value).toBe('Colombia')
  })

  it('refuses disabled options', () => {
    const { input, hidden, list } = selectFixture('co')
    const peru = list.querySelector<HTMLElement>('[data-value="pe"]')

    input.focus()
    peru?.click()

    expect(hidden.value).toBe('co')
  })

  it('restores the first value on reset without change events', () => {
    vi.useFakeTimers()
    const form = document.createElement('form')
    const { input, hidden } = selectFixture('co', form)
    const valueChange = vi.fn()

    input.focus()
    type(input, 'jap')
    press(input, 'ArrowDown')
    press(input, 'Enter')
    hidden.addEventListener('change', valueChange)
    form.reset()
    vi.runAllTimers()

    expect(hidden.value).toBe('co')
    expect(input.value).toBe('Colombia')
    expect(valueChange).not.toHaveBeenCalled()
  })

  it('shows the label of a value set by the application', async () => {
    const { input, hidden } = selectFixture()

    hidden.value = 'jp'
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(input.value).toBe('Japan')
  })

  it('tracks the choice and late labels while focused without overwriting a query', async () => {
    const { input, hidden, list } = selectFixture('co')

    input.focus()
    hidden.value = 'br'
    await Promise.resolve()
    expect(input.value).toBe('br')

    list.insertAdjacentHTML('beforeend', '<button type="button" role="option" data-value="br">Brazil</button>')
    await Promise.resolve()
    expect(input.value).toBe('Brazil')
    expect(list.hidden).toBe(false)

    type(input, 'col')
    hidden.value = 'jp'
    await Promise.resolve()
    expect(input.value).toBe('col')
    expect(visibleLabels(list)).toEqual(['Colombia'])

    press(input, 'Escape')
    expect(input.value).toBe('Japan')
  })

  it('preserves composing text when the application updates the choice', async () => {
    const { input, hidden } = selectFixture('co')

    input.focus()
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    type(input, 'に')
    hidden.value = 'jp'
    await Promise.resolve()
    expect(input.value).toBe('に')

    input.dispatchEvent(new CompositionEvent('compositionend'))
    input.blur()
    expect(input.value).toBe('Japan')
  })

  it('keeps a separately disabled submission control disabled when the field is enabled again', async () => {
    const form = document.createElement('form')
    const { input, hidden } = selectFixture('co', form)

    hidden.disabled = true
    input.disabled = true
    await Promise.resolve()
    input.disabled = false
    await Promise.resolve()

    expect(hidden.disabled).toBe(true)
    expect(new FormData(form).has('country')).toBe(false)
  })

  it('shows a value that no option carries as text', () => {
    const { input } = selectFixture('br')

    expect(input.value).toBe('br')
  })
})

const partsFixture = ({ mode = 'text', value = '' }: { mode?: 'select' | 'text'; value?: string } = {}) => {
  const root = document.createElement('div')
  const field =
    mode === 'select'
      ? `<input role="combobox"><input type="hidden" data-ui-combobox-value name="country" value="${value}">`
      : `<input role="combobox" name="country" value="${value}">`

  root.innerHTML = `${field}
    <button aria-label="Clear country" data-ui-combobox-clear hidden type="button">x</button>
    <div role="listbox">
      <button role="option" data-value="co">Colombia</button>
      <button role="option" data-value="jp">Japan</button>
    </div>
    <div data-message="No countries match" data-state="closed" data-ui-combobox-empty role="status"></div>`
  document.body.append(root)
  const input = root.querySelector<HTMLInputElement>('input[role="combobox"]')
  const clear = root.querySelector<HTMLButtonElement>('[data-ui-combobox-clear]')
  const status = root.querySelector<HTMLElement>('[data-ui-combobox-empty]')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')

  if (!input || !clear || !status || !list) throw new Error('Missing Combobox parts fixture')
  const controller = createLumenComboboxController(root)

  cleanups.push(controller.destroy)
  return { root, input, clear, status, list, controller }
}

const announcementFixture = () => {
  vi.useFakeTimers()
  const { root, status: popup, ...parts } = partsFixture({ mode: 'select', value: 'co' })
  popup.removeAttribute('role')
  popup.setAttribute('aria-hidden', 'true')
  const status = document.createElement('span')
  status.dataset.uiComboboxStatus = ''
  status.setAttribute('role', 'status')
  root.append(status)
  parts.input.focus()
  return { ...parts, popup, status }
}

describe('Combobox with a separate live region', () => {
  it('shows the popup immediately and announces once per uninterrupted run of empty results', () => {
    const { input, popup, status } = announcementFixture()
    const observer = new MutationObserver(() => undefined)
    observer.observe(status, { childList: true })

    for (const query of ['zz', 'zzz']) {
      type(input, 'ja')
      expect(status.textContent).toBe('')
      expect(popup.textContent).toBe('')
      observer.takeRecords()

      type(input, query)
      expect(popup.textContent).toBe('No countries match')
      expect(status.textContent).toBe('')
      vi.runAllTimers()
      expect(status.textContent).toBe('No countries match')

      type(input, `${query}z`)
      vi.runAllTimers()
      expect(observer.takeRecords()).toHaveLength(1)
    }
    observer.disconnect()
  })

  it('drops the pending announcement if a matching option arrives', async () => {
    const { input, list, status } = announcementFixture()
    type(input, 'italy')
    list.insertAdjacentHTML('beforeend', '<button role="option" data-value="it">Italy</button>')
    await Promise.resolve()
    vi.runAllTimers()
    expect(list.hidden).toBe(false)
    expect(status.textContent).toBe('')
  })

  it.each(['escape', 'blur', 'clear', 'destroy', 'handoff'])('cancels the pending status on %s', action => {
    const { input, clear, controller, status } = announcementFixture()
    type(input, 'zz')
    if (action === 'escape') press(input, 'Escape')
    else if (action === 'blur') input.blur()
    else if (action === 'clear') clear.click()
    else controller.destroy({ preserveDOM: action === 'handoff' })
    vi.runAllTimers()
    expect(status.textContent).toBe('')
  })

  it('waits for composition to finish before announcing a new empty result', () => {
    const { input, status } = announcementFixture()
    type(input, 'zz')
    input.dispatchEvent(new Event('compositionstart'))
    vi.runAllTimers()
    expect(status.textContent).toBe('')
    input.dispatchEvent(new Event('compositionend'))
    vi.runAllTimers()
    expect(status.textContent).toBe('No countries match')
  })
})

describe('Combobox clear button and no-match status', () => {
  it('shows the clear button only while an editable field has text', async () => {
    const { input, clear } = partsFixture()

    expect(clear.hidden).toBe(true)

    input.focus()
    type(input, 'col')

    expect(clear.hidden).toBe(false)

    type(input, '')

    expect(clear.hidden).toBe(true)

    type(input, 'col')
    input.readOnly = true
    await Promise.resolve()

    expect(clear.hidden).toBe(true)
  })

  it('clears free text with input and change events, closes the list and keeps focus', () => {
    const { input, clear, list } = partsFixture({ value: 'Colombia' })
    const change = vi.fn()

    expect(clear.hidden).toBe(false)

    input.addEventListener('change', change)
    input.focus()
    clear.click()

    expect(input.value).toBe('')
    expect(change).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(input)
    expect(list.hidden).toBe(true)
    expect(clear.hidden).toBe(true)
  })

  it('keeps focus in the input when the clear button is pressed', () => {
    const { clear } = partsFixture({ value: 'Colombia' })
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })

    clear.dispatchEvent(press)

    expect(press.defaultPrevented).toBe(true)
  })

  it('dismisses the popup with Escape from the clear button before an enclosing control', () => {
    const { input, clear, list } = partsFixture({ mode: 'select', value: 'co' })

    input.focus()
    type(input, 'jap')
    clear.focus()
    expect(list.hidden).toBe(false)
    expect(press(clear, 'Escape', { isComposing: true }).defaultPrevented).toBe(false)
    expect(press(clear, 'Escape').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('Colombia')
    expect(list.hidden).toBe(true)
    expect(press(input, 'Escape').defaultPrevented).toBe(false)
  })

  it('clears the choice in select mode', () => {
    const form = document.createElement('form')
    const { input, clear, root } = partsFixture({ mode: 'select', value: 'jp' })
    const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]')
    const valueChange = vi.fn()

    document.body.append(form)
    form.append(root)
    hidden?.addEventListener('change', valueChange)

    expect(input.value).toBe('Japan')
    expect(clear.hidden).toBe(false)

    clear.click()

    expect(hidden?.value).toBe('')
    expect(input.value).toBe('')
    expect(new FormData(form).get('country')).toBe('')
    expect(valueChange).toHaveBeenCalledTimes(1)
    expect(clear.hidden).toBe(true)
  })

  it('leaves a click the application cancelled alone', () => {
    const { input, clear, root } = partsFixture({ value: 'Colombia' })

    root.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { capture: true }
    )
    clear.click()

    expect(input.value).toBe('Colombia')
  })

  it('swaps the list for the status message while a typed query matches nothing', () => {
    const { input, list, status } = partsFixture()

    input.focus()

    expect(status.textContent).toBe('')
    expect(status.dataset.state).toBe('closed')

    type(input, 'zzz')

    expect(status.textContent).toBe('No countries match')
    expect(status.dataset.state).toBe('open')
    expect(list.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')

    type(input, 'ja')

    expect(status.textContent).toBe('')
    expect(list.hidden).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('true')
  })

  it('closes the status with Escape and leaves Enter to the form', () => {
    const { input, status } = partsFixture()

    input.focus()
    type(input, 'zzz')

    expect(press(input, 'Enter').defaultPrevented).toBe(false)

    const escapeEvent = press(input, 'Escape')

    expect(escapeEvent.defaultPrevented).toBe(true)
    expect(status.textContent).toBe('')
    expect(status.dataset.state).toBe('closed')
  })

  it('reverts select-mode text and empties the status when the list closes', () => {
    const { input, status } = partsFixture({ mode: 'select', value: 'co' })

    input.focus()
    type(input, 'zzz')

    expect(status.textContent).toBe('No countries match')

    input.blur()

    expect(input.value).toBe('Colombia')
    expect(status.textContent).toBe('')
  })

  it('keeps the empty list without a message', () => {
    const { input, list, status } = partsFixture()

    status.removeAttribute('data-message')
    input.focus()
    type(input, 'zzz')

    expect(status.textContent).toBe('')
    expect(list.hidden).toBe(false)
  })

  it('hides the clear button and empties the status on destroy', () => {
    const { input, clear, status, controller } = partsFixture({ value: 'zz' })

    input.focus()
    type(input, 'zzz')
    controller.destroy()

    expect(clear.hidden).toBe(true)
    expect(status.textContent).toBe('')
  })
})
