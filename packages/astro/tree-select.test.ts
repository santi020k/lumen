// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { initDisclosures } from './runtime/features/disclosures.js'
import { initTreeSelects } from './runtime/features/tree-select.js'

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const treeSelectFixture = () => {
  document.body.innerHTML = `
    <div data-surface="default" data-ui-popover data-ui-tree-select>
      <button aria-controls="tree-panel-1" aria-expanded="false" aria-haspopup="tree" data-ui-trigger type="button">
        <span data-ui-tree-select-placeholder="Select item" data-ui-tree-select-value>Select item</span>
      </button>
      <div data-ui-panel hidden id="tree-panel-1">
        <div aria-label="Select item" role="tree">
          <button aria-level="1" aria-selected="false" data-value="alpha" role="treeitem" type="button">Alpha</button>
          <button aria-disabled="true" aria-level="1" aria-selected="false" data-value="beta" role="treeitem" type="button">Beta</button>
          <button aria-level="1" aria-selected="false" data-value="gamma" role="treeitem" type="button">Gamma</button>
        </div>
      </div>
      <input data-ui-tree-select-input name="category" type="hidden">
    </div>
  `

  initDisclosures(document)
  initTreeSelects(document)

  const root = document.querySelector<HTMLElement>('[data-ui-tree-select]')
  const trigger = document.querySelector<HTMLButtonElement>('[data-ui-trigger]')
  const panel = document.querySelector<HTMLElement>('[data-ui-panel]')
  const input = document.querySelector<HTMLInputElement>('[data-ui-tree-select-input]')
  const label = document.querySelector<HTMLElement>('[data-ui-tree-select-value]')
  const [alpha, beta, gamma] = document.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')

  if (!root || !trigger || !panel || !input || !label || !alpha || !beta || !gamma) {
    throw new Error('Expected TreeSelect fixture')
  }

  return { alpha, beta, gamma, input, label, panel, root, trigger }
}

test('TreeSelect.astro wires aria-controls, panel id, tree aria-label, and initial aria-selected', async () => {
  const source = await readFile(join(dirname(fileURLToPath(import.meta.url)), 'components', 'TreeSelect.astro'), 'utf8')

  expect(source).toContain(`const panelId = \`ui-tree-select-\${crypto.randomUUID()}-panel\``)
  expect(source).toContain('aria-controls={panelId}')
  expect(source).toContain('id={panelId}')
  expect(source).toContain('aria-label={ariaLabel ?? placeholder}')
  expect(source).toContain("aria-selected={row === selected ? 'true' : 'false'}")
  expect(source).toContain("data-active={row === selected ? 'true' : 'false'}")
  expect(source).toContain("value={selected?.value ?? ''}")
  expect(source).toContain('disabled={disabled || row.disabled}')
})

test('updates aria-selected, closes panel, and restores focus to trigger on selection', () => {
  const { alpha, gamma, input, label, panel, root, trigger } = treeSelectFixture()
  const changes: string[] = []

  root.addEventListener('ui:tree-select-change', event => {
    if (!(event instanceof CustomEvent)) return

    const detail: unknown = event.detail

    if (typeof detail === 'object' && detail !== null && 'value' in detail && typeof detail.value === 'string') {
      changes.push(detail.value)
    }
  })

  trigger.focus()
  trigger.click()

  expect(panel.hidden).toBe(false)

  alpha.focus()
  alpha.click()

  expect(alpha.getAttribute('aria-selected')).toBe('true')
  expect(gamma.getAttribute('aria-selected')).toBe('false')
  expect(label.textContent).toBe('Alpha')
  expect(input.value).toBe('alpha')
  expect(panel.hidden).toBe(true)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger)
  expect(changes).toEqual(['alpha'])

  trigger.click()
  gamma.focus()
  gamma.click()

  expect(alpha.getAttribute('aria-selected')).toBe('false')
  expect(gamma.getAttribute('aria-selected')).toBe('true')
  expect(input.value).toBe('gamma')
  expect(document.activeElement).toBe(trigger)
  expect(changes).toEqual(['alpha', 'gamma'])
})

test('ignores aria-disabled and defaultPrevented tree items without selecting or closing', () => {
  const { beta, gamma, input, label, panel, root, trigger } = treeSelectFixture()
  const changes = vi.fn()

  root.addEventListener('ui:tree-select-change', changes)

  trigger.click()
  beta.focus()
  beta.click()

  expect(panel.hidden).toBe(false)
  expect(beta.getAttribute('aria-selected')).toBe('false')
  expect(input.value).toBe('')
  expect(label.textContent).toBe('Select item')
  expect(changes).not.toHaveBeenCalled()

  gamma.addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  gamma.focus()
  gamma.click()

  expect(panel.hidden).toBe(false)
  expect(gamma.getAttribute('aria-selected')).toBe('false')
  expect(input.value).toBe('')
  expect(changes).not.toHaveBeenCalled()
})
