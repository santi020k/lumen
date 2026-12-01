// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { initCascaders } from './runtime/features/cascader.js'

afterEach(() => {
  document.body.replaceChildren()
})

const element = (id: string): HTMLElement => {
  const result = document.getElementById(id)

  if (!result) throw new Error(`Missing fixture ${id}`)

  return result
}

const mount = () => {
  document.body.innerHTML = `
    <form id="owner"></form>
    <form id="container">
      <div data-ui-cascader>
        <button id="trigger" type="button" data-ui-trigger aria-controls="panel" aria-expanded="true">
          <span id="label" data-ui-cascader-value><strong>Europe</strong></span>
        </button>
        <div id="panel">
          <ol class="ui-cascader__column">
            <li><button type="button" id="initial" data-ui-cascader-option aria-selected="true" data-active="true">Europe</button></li>
            <li><button type="button" id="branch" data-ui-cascader-option data-ui-cascader-next="#children">Americas</button></li>
          </ol>
          <ol id="children" class="ui-cascader__column" hidden>
            <li><button type="button" id="leaf" data-ui-cascader-option aria-selected="false" data-value="bogota">Bogotá</button></li>
          </ol>
        </div>
        <input id="value" data-ui-cascader-input form="owner" type="hidden" name="place" value="europe">
      </div>
      <button type="button" id="outside">Continue</button>
    </form>
  `
  initCascaders(document)

  const owner = element('owner')
  const container = element('container')
  if (!(owner instanceof HTMLFormElement) || !(container instanceof HTMLFormElement)) throw new Error('Missing forms')

  element('branch').click()
  element('leaf').click()
  return { container, owner }
}

test('reset restores the bound label nodes, submitted value, and branch selection without emitting change', async () => {
  const { owner } = mount()
  const changed = vi.fn()
  document.querySelector('[data-ui-cascader]')?.addEventListener('ui:cascader-change', changed)
  expect(new FormData(owner).get('place')).toBe('bogota')
  expect(element('label').textContent).toBe('Bogotá')

  element('panel').hidden = false
  element('trigger').setAttribute('aria-expanded', 'true')
  element('leaf').focus()
  owner.reset()
  await Promise.resolve()

  expect(new FormData(owner).get('place')).toBe('europe')
  expect(element('label').querySelector('strong')?.textContent).toBe('Europe')
  expect(element('initial').getAttribute('aria-selected')).toBe('true')
  expect(element('initial').dataset.active).toBe('true')
  expect(element('branch').hasAttribute('aria-selected')).toBe(false)
  expect(element('branch').hasAttribute('data-active')).toBe(false)
  expect(element('leaf').getAttribute('aria-selected')).toBe('false')
  expect(element('children').hidden).toBe(true)
  expect(element('panel').hidden).toBe(true)
  expect(element('trigger').getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(element('trigger'))
  expect(changed).not.toHaveBeenCalled()
})

test('ignores canceled and unrelated resets and preserves external focus on a successful reset', async () => {
  const { container, owner } = mount()
  element('outside').focus()
  container.reset()
  await Promise.resolve()
  expect(element('label').textContent).toBe('Bogotá')

  owner.addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  owner.reset()
  await Promise.resolve()
  expect(new FormData(owner).get('place')).toBe('bogota')
  expect(element('leaf').getAttribute('aria-selected')).toBe('true')
  expect(element('children').hidden).toBe(false)

  owner.reset()
  await Promise.resolve()
  expect(element('label').textContent).toBe('Europe')
  expect(document.activeElement).toBe(element('outside'))
})

test('follows a hidden input reassigned to a new owner after binding', async () => {
  const { owner } = mount()
  element('value').setAttribute('form', 'late-owner')
  const lateOwner = document.createElement('form')
  lateOwner.id = 'late-owner'
  document.body.append(lateOwner)

  owner.reset()
  await Promise.resolve()
  expect(new FormData(lateOwner).get('place')).toBe('bogota')

  lateOwner.reset()
  await Promise.resolve()
  expect(new FormData(lateOwner).get('place')).toBe('europe')
  expect(element('label').textContent).toBe('Europe')
})

test('leaves Cascaders owned by another adapter to their own reset lifecycle', () => {
  document.body.innerHTML = `
    <form>
      <lumen-cascader data-ui-cascader></lumen-cascader>
      <div data-ui-cascader data-ui-owner="react"></div>
    </form>
  `
  initCascaders(document)
  expect(document.querySelector('[data-ui-cascader-bound]')).toBeNull()
})
