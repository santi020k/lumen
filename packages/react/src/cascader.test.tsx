// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Cascader, type CascaderOption, type CascaderProps } from './components.js'

const sampleOptions: CascaderOption[] = [
  {
    children: [
      { label: 'Disabled Child', value: 'disabled-child' },
      { label: <strong>Bogotá</strong>, value: 'bogota' },
      { label: 'Lima', value: 'lima' }
    ],
    label: 'Americas',
    value: 'americas'
  },
  {
    children: [{ label: 'Paris', value: 'paris' }],
    disabled: true,
    label: 'Europe',
    value: 'europe'
  },
  { label: 'Remote', value: 'remote' }
]

let container: HTMLDivElement
let root: Root

const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()

    await Promise.resolve()
  })
}

const render = (props: CascaderProps = {}) =>
  run(() => {
    root.render(
      <>
        <form id="external-owner" />
        <form id="main-form">
          <Cascader name="location" options={sampleOptions} placeholder="Pick location" {...props} />
          <button id="outside" type="button">
            Outside
          </button>
        </form>
        <button id="destination" type="button">
          Destination
        </button>
      </>
    )
  })

const getElement = <ElementType extends HTMLElement>(
  selector: string,
  elementType: new () => ElementType
): ElementType => {
  const found = container.querySelector(selector)

  if (!(found instanceof elementType)) throw new Error(`Missing element: ${selector}`)

  return found
}

const rootEl = () => getElement('[data-ui-cascader]', HTMLDivElement)
const trigger = () => getElement('[data-ui-trigger]', HTMLButtonElement)
const panel = () => getElement('[data-ui-panel]', HTMLDivElement)
const option = (value: string) => getElement(`[data-value="${value}"]`, HTMLButtonElement)
const input = () => getElement('[data-ui-cascader-input]', HTMLInputElement)
const mainForm = () => getElement('#main-form', HTMLFormElement)
const externalForm = () => getElement('#external-owner', HTMLFormElement)

const click = (target: HTMLElement) =>
  run(() => {
    target.click()
  })

const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}) =>
  run(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init }))
  })

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)

  container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })

  container.remove()

  vi.restoreAllMocks()

  vi.unstubAllGlobals()
})

test('exposes react ownership, opens branches, and restores trigger focus before change handlers on leaf selection', async () => {
  const events: string[] = []
  const onValueChange = vi.fn((value: string) => {
    events.push(`prop:${value}:${document.activeElement === trigger()}`)
  })

  await render({ onValueChange })

  expect(rootEl().dataset.uiOwner).toBe('react')
  expect(rootEl().dataset.uiCascaderBound).toBe('true')
  expect(trigger().getAttribute('aria-haspopup')).toBe('listbox')
  expect(panel().hidden).toBe(true)
  expect(new FormData(mainForm()).get('location')).toBe('')

  rootEl().addEventListener('ui:cascader-change', event => {
    const detail = (event as CustomEvent<{ value: string }>).detail

    events.push(`dom:${detail.value}:${document.activeElement === trigger()}`)

    getElement('#destination', HTMLButtonElement).focus()
  })

  await click(trigger())

  expect(panel().hidden).toBe(false)
  expect(document.activeElement).toBe(option('americas'))

  await click(option('americas'))

  expect(panel().hidden).toBe(false)
  expect(option('americas').dataset.active).toBe('true')
  expect(option('americas').getAttribute('aria-selected')).toBe('true')
  expect(onValueChange).not.toHaveBeenCalled()

  await click(option('bogota'))

  expect(panel().hidden).toBe(true)
  expect(trigger().querySelector('strong')?.textContent).toBe('Bogotá')
  expect(option('bogota').dataset.label).toBeUndefined()
  expect(option('lima').dataset.label).toBe('Lima')
  expect(input().value).toBe('bogota')
  expect(events).toEqual(['dom:bogota:true', 'prop:bogota:false'])
  expect(document.activeElement).toBe(getElement('#destination', HTMLButtonElement))
})

test('supports full keyboard navigation across trigger and columns', async () => {
  const onValueChange = vi.fn()

  await render({ defaultValue: 'lima', onValueChange })

  await press(trigger(), 'ArrowUp')

  expect(panel().hidden).toBe(false)
  expect(document.activeElement).toBe(option('lima'))

  await press(option('lima'), 'Home')
  expect(document.activeElement).toBe(option('disabled-child'))

  await press(option('disabled-child'), 'End')
  expect(document.activeElement).toBe(option('lima'))

  await press(option('lima'), 'ArrowLeft')
  expect(document.activeElement).toBe(option('americas'))

  const childColumn = option('lima').closest<HTMLElement>('.ui-cascader__column')

  expect(childColumn?.hidden).toBe(true)

  await press(option('americas'), 'ArrowDown')
  expect(document.activeElement).toBe(option('europe'))
  expect(option('europe').getAttribute('aria-disabled')).toBe('true')
  expect(option('paris').getAttribute('aria-disabled')).toBe('true')

  await press(option('europe'), 'ArrowRight')
  expect(document.activeElement).toBe(option('europe'))

  await press(option('europe'), 'ArrowUp')
  await press(option('americas'), 'ArrowRight')
  expect(document.activeElement).toBe(option('disabled-child'))

  await press(option('disabled-child'), 'Escape')
  expect(panel().hidden).toBe(true)
  expect(document.activeElement).toBe(trigger())
  expect(onValueChange).not.toHaveBeenCalled()
})

test('skips native disabled targets on ArrowRight and ignores modified keys and outside dismissal', async () => {
  const options: CascaderOption[] = [
    {
      children: [
        { label: 'Blocked', value: 'blocked' },
        { label: 'Enabled Child', value: 'enabled-child' }
      ],
      label: 'Branch',
      value: 'branch'
    },
    { label: 'Leaf', value: 'leaf' }
  ]

  await render({ options })
  await press(trigger(), 'Enter')
  expect(document.activeElement).toBe(option('branch'))

  option('blocked').setAttribute('disabled', '')

  await press(option('branch'), 'ArrowRight', { ctrlKey: true })
  expect(document.activeElement).toBe(option('branch'))

  await press(option('branch'), 'ArrowRight')
  expect(document.activeElement).toBe(option('enabled-child'))

  await run(() => {
    const outside = getElement('#outside', HTMLButtonElement)

    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    outside.focus()
  })

  expect(panel().hidden).toBe(true)
  expect(document.activeElement).toBe(getElement('#outside', HTMLButtonElement))
})

test('blocks disabled, aria-disabled, hidden, inert, and canceled activations', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange })
  await press(trigger(), ' ')

  await click(option('europe'))
  expect(panel().hidden).toBe(false)
  expect(option('europe').getAttribute('aria-selected')).toBe('false')

  option('remote').addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  await click(option('remote'))
  expect(panel().hidden).toBe(false)
  expect(onValueChange).not.toHaveBeenCalled()

  option('americas').setAttribute('inert', '')
  await click(option('americas'))
  expect(onValueChange).not.toHaveBeenCalled()
  option('americas').removeAttribute('inert')

  await render({ disabled: true, onValueChange })
  expect(trigger().disabled).toBe(true)
  expect(input().disabled).toBe(true)
  expect(panel().hidden).toBe(true)
  expect(new FormData(mainForm()).get('location')).toBeNull()
})

test('supports controlled values and unmatched options placeholders', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange, value: 'bogota' })

  expect(trigger().textContent).toBe('Bogotá')
  expect(input().value).toBe('bogota')

  await click(trigger())
  await click(option('remote'))

  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('remote')
  expect(input().value).toBe('bogota')
  expect(trigger().textContent).toBe('Bogotá')

  await render({ onValueChange, options: [], value: 'remote' })
  expect(trigger().textContent).toBe('Pick location')
  expect(input().value).toBe('')

  await render({ onValueChange, options: sampleOptions, value: 'remote' })
  expect(trigger().textContent).toBe('Remote')
  expect(input().value).toBe('remote')
})

test('handles form reset for uncontrolled, controlled, prevented, and reassigned owners', async () => {
  const onValueChange = vi.fn()

  await render({ defaultValue: 'bogota', onValueChange })

  await click(trigger())
  await click(option('remote'))
  expect(input().value).toBe('remote')

  await click(trigger())

  mainForm().addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  await run(() => {
    mainForm().reset()
  })

  expect(input().value).toBe('remote')
  expect(panel().hidden).toBe(false)

  await run(() => {
    mainForm().reset()
  })

  expect(input().value).toBe('bogota')
  expect(trigger().textContent).toBe('Bogotá')
  expect(panel().hidden).toBe(true)
  expect(document.activeElement).toBe(trigger())
  expect(onValueChange).toHaveBeenCalledTimes(1)

  input().setAttribute('form', 'external-owner')

  await click(trigger())
  await click(option('remote'))
  await click(trigger())
  await run(() => {
    getElement('#outside', HTMLButtonElement).focus()

    externalForm().reset()
  })

  expect(input().value).toBe('bogota')
  expect(panel().hidden).toBe(true)
  expect(document.activeElement).toBe(getElement('#outside', HTMLButtonElement))

  await render({ defaultValue: 'bogota', onValueChange, value: 'remote' })
  await run(() => {
    mainForm().reset()
  })
  expect(input().value).toBe('remote')
})
