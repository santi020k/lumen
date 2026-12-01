// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

beforeAll(() => {
  defineLumenElements()
})

afterEach(() => {
  document.body.replaceChildren()
})

const element = (selector: string): HTMLElement => {
  const result = document.querySelector(selector)
  if (!(result instanceof HTMLElement)) throw new Error(`Missing fixture: ${selector}`)
  return result
}

const mount = (): void => {
  document.body.innerHTML = `
    <lumen-cascader>
      <button id="trigger" data-ui-trigger aria-expanded="true"><span data-ui-cascader-value>Choose</span></button>
      <div data-ui-panel>
        <div class="ui-cascader__column">
          <button id="branch" data-ui-cascader-option data-ui-cascader-next="#children">Region</button>
          <fieldset disabled><button id="disabled" data-ui-cascader-option>Disabled</button></fieldset>
          <div hidden><button id="hidden" data-ui-cascader-option>Hidden</button></div>
          <div inert><button id="inert" data-ui-cascader-option>Inert</button></div>
          <button id="locked" data-ui-cascader-option aria-disabled="true">Locked</button>
          <button id="leaf" data-ui-cascader-option data-label="City" data-value="city">Select city</button>
        </div>
        <div id="children" class="ui-cascader__column" hidden>
          <button disabled data-ui-cascader-option>Unavailable</button>
          <button id="child" data-ui-cascader-option>District</button>
        </div>
      </div>
      <input data-ui-cascader-input name="place" type="hidden">
    </lumen-cascader>
    <button id="destination">Continue</button>
  `
}

const press = (selector: string, key: string, options: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...options })
  element(selector).dispatchEvent(event)
  return event
}

test('keyboard navigation skips unavailable options while keeping ARIA-disabled options discoverable', () => {
  mount()
  element('#branch').focus()
  press('#branch', 'ArrowDown')
  expect(document.activeElement).toBe(element('#locked'))
  press('#locked', 'End')
  expect(document.activeElement).toBe(element('#leaf'))
  press('#leaf', 'Home')
  expect(document.activeElement).toBe(element('#branch'))

  press('#branch', 'ArrowRight')
  expect(document.activeElement).toBe(element('#child'))
  element('#branch').setAttribute('disabled', '')
  press('#child', 'ArrowLeft')
  expect(element('#children').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#locked'))
})

test('unavailable, canceled, and unresolved branch activations preserve selection', () => {
  mount()
  const changed = vi.fn()
  element('lumen-cascader').addEventListener('ui:cascader-change', changed)
  element('#leaf').addEventListener('click', event => {
    event.preventDefault()
  })
  for (const id of ['disabled', 'hidden', 'inert', 'locked', 'leaf']) {
    element(`#${id}`).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(element(`#${id}`).hasAttribute('aria-selected')).toBe(false)
  }
  for (const selector of ['[', '#missing', '#destination']) {
    element('#branch').dataset.uiCascaderNext = selector
    element('#branch').click()
    expect(press('#branch', 'ArrowRight').defaultPrevented).toBe(false)
    expect(element('#branch').hasAttribute('aria-selected')).toBe(false)
  }
  expect(element('[data-ui-panel]').hidden).toBe(false)
  expect(element('[data-ui-cascader-value]').textContent).toBe('Choose')
  expect(changed).not.toHaveBeenCalled()
})

test('modified, composing, and canceled keyboard events leave the open branch and focus alone', () => {
  mount()
  element('#branch').focus()
  for (const modifier of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }]) {
    expect(press('#branch', 'ArrowRight', modifier).defaultPrevented).toBe(false)
    expect(press('#branch', 'Escape', modifier).defaultPrevented).toBe(false)
  }
  element('#branch').addEventListener('keydown', event => {
    event.preventDefault()
  })
  press('#branch', 'ArrowRight')
  expect(element('#children').hidden).toBe(true)
  expect(element('[data-ui-panel]').hidden).toBe(false)
  expect(document.activeElement).toBe(element('#branch'))
})

test('a reconnected cascader restores focus before notifying once and preserves explicitly transferred focus', () => {
  mount()
  const root = element('lumen-cascader')
  const trigger = element('#trigger')
  const leaf = element('#leaf')
  const destination = element('#destination')
  const focused: (Element | null)[] = []
  root.addEventListener('ui:cascader-change', () => {
    focused.push(document.activeElement)
    destination.focus()
  })
  root.remove()
  document.body.append(root)
  leaf.focus()
  leaf.click()
  expect(element('[data-ui-panel]').hidden).toBe(true)
  expect(element('[data-ui-cascader-value]').textContent).toBe('City')
  expect(document.querySelector<HTMLInputElement>('[data-ui-cascader-input]')?.value).toBe('city')
  expect(focused).toEqual([trigger])
  expect(document.activeElement).toBe(destination)

  trigger.click()
  leaf.focus()
  leaf.addEventListener('click', () => {
    destination.focus()
  })
  leaf.click()
  expect(focused).toEqual([trigger, destination])
})

test('nested TreeSelect controls and declarative Cascader parts keep their own selection state', () => {
  document.body.innerHTML = `
    <lumen-cascader>
      <div data-ui-cascader>
        <button data-ui-trigger aria-expanded="true">Nested</button><div data-ui-panel></div>
        <span data-ui-cascader-value>Nested value</span>
      </div>
      <button id="outer-trigger" data-ui-trigger aria-expanded="true">Outer</button>
      <div id="outer-panel" data-ui-panel>
        <lumen-tree-select>
          <button id="inner-trigger" data-ui-trigger aria-expanded="true">Inner</button>
          <div data-ui-panel><button id="inner-option" data-value="inside">Inside</button></div>
          <span data-ui-tree-select-value></span>
        </lumen-tree-select>
        <button id="outer-option" data-ui-cascader-option>Outside</button>
      </div>
      <span id="outer-label" data-ui-cascader-value></span>
    </lumen-cascader>
  `
  element('#inner-option').focus()
  press('#inner-option', 'Escape')
  expect(document.activeElement).toBe(element('#inner-trigger'))
  expect(element('#outer-trigger').getAttribute('aria-expanded')).toBe('true')

  element('#inner-trigger').click()
  element('#inner-option').click()
  expect(element('[data-ui-tree-select-value]').textContent).toBe('Inside')
  expect(element('#outer-label').textContent).toBe('')
  element('#outer-option').click()
  expect(element('#outer-label').textContent).toBe('Outside')
  expect(element('[data-ui-cascader] [data-ui-cascader] [data-ui-cascader-value]').textContent).toBe('Nested value')
  expect(element('#outer-panel').hidden).toBe(true)
})

const form = (id: string): HTMLFormElement => {
  const result = element(id)
  if (!(result instanceof HTMLFormElement)) throw new Error(`Missing form: ${id}`)
  return result
}

test('an uncanceled reset of the input owner restores the configured value and column path across reconnection', async () => {
  document.body.innerHTML = `
    <form id="owner"></form>
    <form id="wrapper"><lumen-cascader>
      <button type="button" data-ui-trigger aria-expanded="true">Pick</button>
      <div data-ui-panel>
        <div class="ui-cascader__column">
          <button type="button" id="branch" data-ui-cascader-option data-ui-cascader-next="#cities">Cities</button>
          <button type="button" id="initial" data-ui-cascader-option data-active="true" aria-selected="true">Original</button>
        </div>
        <div class="ui-cascader__column" id="cities" hidden>
          <button type="button" id="new" data-ui-cascader-option data-value="new">New city</button>
        </div>
      </div>
      <span data-ui-cascader-value><em id="original-label">Original</em></span>
      <input type="hidden" form="owner" name="place" value="original" data-ui-cascader-input>
    </lumen-cascader></form>
  `
  const owner = form('#owner')
  const wrapper = form('#wrapper')
  const root = element('lumen-cascader')
  const originalLabel = element('#original-label')
  const changed = vi.fn()
  root.addEventListener('ui:cascader-change', changed)
  element('#branch').click()
  element('#new').click()
  expect(new FormData(owner).get('place')).toBe('new')
  root.remove()
  wrapper.append(root)
  wrapper.reset()
  await Promise.resolve()
  expect(element('[data-ui-cascader-value]').textContent).toBe('New city')
  owner.addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  owner.reset()
  await Promise.resolve()
  expect(new FormData(owner).get('place')).toBe('new')
  expect(element('#new').getAttribute('aria-selected')).toBe('true')

  element('[data-ui-trigger]').click()
  element('#new').focus()
  owner.reset()
  await Promise.resolve()
  expect(document.activeElement).toBe(element('[data-ui-trigger]'))
  expect(element('[data-ui-panel]').hidden).toBe(true)
  expect(element('#cities').hidden).toBe(true)
  expect(element('#initial').dataset.active).toBe('true')
  expect(element('#initial').getAttribute('aria-selected')).toBe('true')
  expect(element('#new').hasAttribute('data-active')).toBe(false)
  expect(element('#new').hasAttribute('aria-selected')).toBe(false)
  expect(element('[data-ui-cascader-value]').textContent).toBe('Original')
  expect(element('#original-label')).toBe(originalLabel)
  expect(new FormData(owner).get('place')).toBe('original')
  expect(changed).toHaveBeenCalledTimes(1)

  element('[data-ui-cascader-input]').setAttribute('form', 'late-owner')
  const nextOwner = document.createElement('form')
  nextOwner.id = 'late-owner'
  document.body.append(nextOwner)
  element('[data-ui-trigger]').click()
  element('#branch').click()
  element('#new').click()
  owner.reset()
  await Promise.resolve()
  expect(new FormData(nextOwner).get('place')).toBe('new')
  element('[data-ui-trigger]').click()
  element('[data-ui-trigger]').blur()
  expect(document.activeElement).toBe(document.body)
  nextOwner.reset()
  await Promise.resolve()
  expect(new FormData(nextOwner).get('place')).toBe('original')
  expect(document.activeElement).toBe(document.body)
})

test('a pending reset releases a disconnected picker and an unnamed picker follows its surrounding form', async () => {
  document.body.innerHTML = `
    <form id="wrapper"><lumen-cascader>
      <button type="button" data-ui-trigger aria-expanded="true">Pick</button>
      <div data-ui-panel><button type="button" id="leaf" data-ui-cascader-option>Selected</button></div>
      <span data-ui-cascader-value>Choose</span>
    </lumen-cascader></form>
  `
  const root = element('lumen-cascader')
  const wrapper = form('#wrapper')
  element('#leaf').click()
  wrapper.reset()
  root.remove()
  wrapper.append(root)
  await Promise.resolve()
  expect(element('[data-ui-cascader-value]').textContent).toBe('Selected')

  wrapper.reset()
  await Promise.resolve()
  expect(element('[data-ui-cascader-value]').textContent).toBe('Choose')
})
