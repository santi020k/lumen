// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { TreeSelect, type TreeSelectNode, type TreeSelectProps } from './components.js'

const nodes: TreeSelectNode[] = [
  {
    children: [
      { children: [{ label: 'Private child', value: 'secret' }], disabled: true, label: 'Private', value: 'private' },
      { label: <strong>Draft</strong>, value: 'draft' }
    ],
    label: 'Projects',
    value: 'projects'
  },
  { label: 'Archive', value: 'archive' }
]

let container: HTMLDivElement
let root: Root

const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()
    await Promise.resolve()
  })
}

const render = (props: TreeSelectProps = {}) =>
  run(() => {
    root.render(
      <form>
        <TreeSelect name="destination" placeholder="Choose destination" treeData={nodes} {...props} />
        <button id="outside" type="button">
          Outside
        </button>
      </form>
    )
  })

const button = (selector: string): HTMLButtonElement => {
  const found = container.querySelector<HTMLButtonElement>(selector)

  if (!found) throw new Error(`Missing button: ${selector}`)

  return found
}
const trigger = () => button('[data-ui-trigger]')
const row = (value: string) => button(`[data-value="${value}"]`)
const click = (target: HTMLButtonElement) =>
  run(() => {
    target.click()
  })
const press = (target: HTMLElement, key: string) =>
  run(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }))
  })
const form = (): HTMLFormElement => {
  const found = container.querySelector('form')

  if (!found) throw new Error('Missing form')

  return found
}
const submitted = () => new FormData(form()).get('destination')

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

test('opens a named tree, exposes hierarchy levels and selects leaves and parents', async () => {
  const onValueChange = vi.fn()
  const change = vi.fn()

  await render({ onValueChange })
  form().addEventListener('ui:tree-select-change', change)
  expect(trigger().getAttribute('aria-haspopup')).toBe('tree')
  expect(document.getElementById(trigger().getAttribute('aria-controls') ?? '')?.getAttribute('role')).toBe('tree')
  expect(container.querySelector('[data-ui-panel]')?.hasAttribute('hidden')).toBe(true)
  expect(row('secret').getAttribute('aria-level')).toBe('3')
  expect(container.querySelector('[role="tree"]')?.getAttribute('aria-label')).toBe('Choose destination')
  expect(submitted()).toBe('')

  await click(trigger())
  expect(document.activeElement).toBe(row('projects'))
  await press(row('projects'), 'ArrowDown')
  expect(document.activeElement).toBe(row('draft'))
  await click(row('draft'))
  expect(trigger().getAttribute('aria-expanded')).toBe('false')
  expect(trigger().querySelector('strong')?.textContent).toBe('Draft')
  expect(document.activeElement).toBe(trigger())
  expect(row('draft').getAttribute('aria-selected')).toBe('true')
  expect(submitted()).toBe('draft')
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('draft')
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: 'draft' } }))

  await press(trigger(), 'Enter')
  expect(document.activeElement).toBe(row('draft'))
  await press(row('draft'), 'Home')
  await click(row('projects'))
  expect(row('draft').getAttribute('aria-selected')).toBe('false')
  expect(submitted()).toBe('projects')
})

test('Escape restores trigger focus and outside interaction dismisses without selecting', async () => {
  const onValueChange = vi.fn()

  await render({ defaultValue: 'draft', onValueChange })
  await press(trigger(), 'ArrowDown')
  await press(row('draft'), 'End')
  expect(document.activeElement).toBe(row('archive'))
  await press(row('archive'), 'Escape')
  expect(document.activeElement).toBe(trigger())
  expect(trigger().getAttribute('aria-expanded')).toBe('false')

  await click(trigger())
  await run(() => {
    button('#outside').dispatchEvent(new Event('pointerdown', { bubbles: true }))
    button('#outside').focus()
  })
  expect(trigger().getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(button('#outside'))
  expect(submitted()).toBe('draft')
  expect(onValueChange).not.toHaveBeenCalled()
})

test('receives controlled updates and retains the owner value when tree data changes', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange, value: 'archive' })
  await click(trigger())
  await click(row('draft'))
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('draft')
  expect(submitted()).toBe('archive')
  expect(trigger().textContent).toBe('Archive')
  await render({ onValueChange, value: 'draft' })
  expect(submitted()).toBe('draft')
  await render({ onValueChange, treeData: [], value: 'draft' })
  expect(submitted()).toBe('')
  expect(trigger().textContent).toBe('Choose destination')
  await render({ onValueChange, value: 'draft' })
  expect(submitted()).toBe('draft')
  expect(onValueChange).toHaveBeenCalledTimes(1)
})

test('rejects unavailable options, canceled activation and disabled controls', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange })
  await click(row('draft'))
  await click(trigger())
  expect(row('private').disabled).toBe(true)
  expect(row('secret').disabled).toBe(true)
  await click(row('secret'))
  row('draft').addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  await click(row('draft'))
  expect(trigger().getAttribute('aria-expanded')).toBe('true')
  expect(onValueChange).not.toHaveBeenCalled()

  await render({ disabled: true, onValueChange })
  expect(trigger().disabled).toBe(true)
  expect(trigger().getAttribute('aria-expanded')).toBe('false')
  expect(submitted()).toBeNull()
  await render({ onValueChange })
  expect(trigger().getAttribute('aria-expanded')).toBe('false')
})

test('resets uncontrolled selection silently and honors canceled resets and controlled ownership', async () => {
  const onValueChange = vi.fn()

  await render({ defaultValue: 'draft', onValueChange })
  await click(trigger())
  await click(row('archive'))
  await click(trigger())
  form().addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  await run(() => {
    form().reset()
  })
  expect(submitted()).toBe('archive')
  expect(trigger().getAttribute('aria-expanded')).toBe('true')
  await run(() => {
    form().reset()
  })
  expect(submitted()).toBe('draft')
  expect(trigger().getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger())

  await render({ defaultValue: 'draft', onValueChange, value: 'archive' })
  await run(() => {
    form().reset()
  })
  expect(submitted()).toBe('archive')
  expect(onValueChange).toHaveBeenCalledTimes(1)
})

test('navigates and expands branches independently of selection', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange })
  await press(trigger(), 'ArrowDown')
  expect(row('projects').getAttribute('aria-expanded')).toBe('true')
  await press(row('projects'), 'ArrowRight')
  expect(document.activeElement).toBe(row('draft'))
  await press(row('draft'), 'ArrowLeft')
  expect(document.activeElement).toBe(row('projects'))
  await press(row('projects'), 'ArrowLeft')
  expect(row('projects').getAttribute('aria-expanded')).toBe('false')
  expect(container.querySelector('[data-value="draft"]')).toBeNull()
  await press(row('projects'), 'ArrowRight')
  expect(row('projects').getAttribute('aria-expanded')).toBe('true')
  expect(document.activeElement).toBe(row('projects'))
  await press(row('projects'), 'ArrowRight')
  expect(document.activeElement).toBe(row('draft'))
  expect(row('draft').hasAttribute('aria-expanded')).toBe(false)
  expect(onValueChange).not.toHaveBeenCalled()
})

test('preserves slotted controls and leaves modified navigation to the host', async () => {
  const children = <input aria-label="Other" defaultValue="initial" />

  await render({ children })
  await click(trigger())
  await run(() => {
    row('projects').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ctrlKey: true, key: 'ArrowDown' }))
  })
  expect(document.activeElement).toBe(row('projects'))

  const input = container.querySelector('input[aria-label="Other"]')

  if (!(input instanceof HTMLInputElement)) throw new Error('Missing input')

  await run(() => {
    input.focus()
    input.value = 'edited'
  })
  await press(input, 'Home')
  expect(document.activeElement).toBe(input)
  await render({ children, disabled: true })
  expect(container.querySelector('input[aria-label="Other"]')).toBe(input)
  expect(input.value).toBe('edited')
})
