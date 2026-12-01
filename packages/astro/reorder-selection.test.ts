// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, test as it, vi } from 'vitest'
import { cleanupReorderableLists, initReorderableLists } from './runtime/features/reorderable-list.js'
import { cleanupSelectionBars, initSelectionBars } from './runtime/features/selection-bar.js'
import { runtimeFeatures } from './runtime/features.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the ReorderableList.astro output so the runtime is exercised against the real contract.
const renderedList = (attributes = ''): string => `
<div class="ui-reorderable-list" data-slot="reorderable-list" data-ui-reorderable-list ${attributes}>
  <ol class="ui-reorderable-list__items" data-slot="reorderable-list-items" aria-label="Photos">
    ${['One', 'Two', 'Three']
      .map(
        (label, index) => `
    <li class="ui-reorderable-list__item" data-slot="reorderable-list-item" data-value="p${String(index + 1)}" data-label="Photo ${label}">
      <button type="button" class="ui-reorderable-list__handle" data-slot="reorderable-list-handle" aria-label="Reorder Photo ${label}" aria-describedby="i" aria-pressed="false" hidden></button>
      <div class="ui-reorderable-list__content" data-slot="reorderable-list-content">Photo ${label}</div>
      <div class="ui-reorderable-list__moves" data-slot="reorderable-list-moves" hidden>
        <button type="button" class="ui-reorderable-list__move" data-slot="reorderable-list-move-up" aria-disabled="false"></button>
        <button type="button" class="ui-reorderable-list__move" data-slot="reorderable-list-move-down" aria-disabled="false"></button>
      </div>
    </li>`
      )
      .join('')}
  </ol>
  <p class="ui-reorderable-list__instructions" id="i" data-slot="reorderable-list-instructions">Instructions</p>
  <span class="ui-reorderable-list__status" data-slot="reorderable-list-status" role="status" aria-live="polite" aria-atomic="true"></span>
</div>`

const renderedBar = (count: number): string => `
<div class="ui-selection-bar" data-slot="selection-bar" data-ui-selection-bar data-count="${String(count)}" data-placement="container" data-state="${count ? 'open' : 'closed'}">
  <div class="ui-selection-bar__panel" data-slot="selection-bar-panel" role="group" aria-label="Selection actions" ${count ? '' : 'hidden'}>
    <p class="ui-selection-bar__count" data-slot="selection-bar-count">${String(count)} selected</p>
    <button class="ui-button ui-selection-bar__clear" data-slot="selection-bar-clear">Clear selection</button>
  </div>
  <span class="ui-selection-bar__status" data-slot="selection-bar-status" role="status" aria-live="polite" aria-atomic="true"></span>
</div>`

const order = (): string[] =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')).map(
    item => item.dataset.value ?? ''
  )

afterEach(() => {
  cleanupReorderableLists()

  cleanupSelectionBars()

  document.body.replaceChildren()
})

describe('ReorderableList', () => {
  it('renders labelled no-script markup with hidden controls and a live region', async () => {
    const source = await read('./components/ReorderableList.astro')

    expect(source).toContain('data-ui-reorderable-list\n')
    expect(source).toContain('aria-label={label}')
    expect(source).toMatch(/data-slot="reorderable-list-handle"[\s\S]*?\n\s+hidden\n/u)
    expect(source).toContain('data-slot="reorderable-list-moves" hidden')
    expect(source).toContain('role="status" aria-live="polite"')
    expect(source).toContain('lumenReorderableListLabelAttributes')
    expect(source).toContain('<slot />')
  })

  it('registers lazily loaded runtime features for both behavior hooks', () => {
    expect(runtimeFeatures.find(feature => feature.name === 'reorderable-list')?.selector).toBe(
      '[data-ui-reorderable-list]'
    )
    expect(runtimeFeatures.find(feature => feature.name === 'selection-bar')?.selector).toBe('[data-ui-selection-bar]')
  })

  it('enhances rendered markup: reveals handles and reorders by keyboard', () => {
    document.body.innerHTML = renderedList('data-move-buttons')

    initReorderableLists(document)

    const root = document.querySelector<HTMLElement>('[data-ui-reorderable-list]')
    const handle = document.querySelector<HTMLButtonElement>('[data-value="p1"] [data-slot="reorderable-list-handle"]')
    const listener = vi.fn()

    root?.addEventListener('ui:reorder', listener)

    expect(handle?.hidden).toBe(false)
    expect(document.querySelector('[data-slot="reorderable-list-moves"]')?.hasAttribute('hidden')).toBe(false)

    handle?.focus()
    handle?.click()
    handle?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowDown' }))
    handle?.click()

    expect(order()).toEqual(['p2', 'p1', 'p3'])
    expect(listener).toHaveBeenCalledOnce()
    expect(document.querySelector('[data-slot="reorderable-list-status"]')?.textContent).toBe(
      'Dropped Photo One at position 2 of 3.'
    )
  })

  it('binds once, skips adapter-owned markup, and cleanup restores no-script controls', () => {
    document.body.innerHTML = `${renderedList()}${renderedList('data-ui-owner="react"')}`

    initReorderableLists(document)
    initReorderableLists(document)

    const [astro, react] = document.querySelectorAll<HTMLElement>('[data-ui-reorderable-list]')

    expect(astro?.querySelector<HTMLButtonElement>('[data-slot="reorderable-list-handle"]')?.hidden).toBe(false)
    expect(react?.querySelector<HTMLButtonElement>('[data-slot="reorderable-list-handle"]')?.hidden).toBe(true)

    cleanupReorderableLists()

    expect(astro?.querySelector<HTMLButtonElement>('[data-slot="reorderable-list-handle"]')?.hidden).toBe(true)
    expect(astro?.dataset.enhanced).toBeUndefined()
  })
})

describe('SelectionBar', () => {
  it('renders the panel hidden at 0 with a separate live region and the shared Button', async () => {
    const source = await read('./components/SelectionBar.astro')

    expect(source).toContain('hidden={value === 0}')
    expect(source).toContain('role="group" aria-label={regionLabel}')
    expect(source).toContain('data-slot="selection-bar-status" role="status" aria-live="polite"')
    expect(source).toContain("import Button from './Button.astro'")
    expect(source).toContain('formatLumenSelectionCount(value, label, locale)')
    expect(source).toContain("placement = 'container'")
  })

  it('follows data-count changes and dispatches ui:selection-clear', async () => {
    document.body.innerHTML = renderedBar(0)

    initSelectionBars(document)

    const root = document.querySelector<HTMLElement>('[data-ui-selection-bar]')
    const panel = document.querySelector<HTMLElement>('[data-slot="selection-bar-panel"]')
    const listener = vi.fn()

    root?.addEventListener('ui:selection-clear', listener)

    root?.setAttribute('data-count', '4')
    await Promise.resolve()

    expect(panel?.hidden).toBe(false)
    expect(document.querySelector('[data-slot="selection-bar-count"]')?.textContent).toBe('4 selected')

    document.querySelector<HTMLButtonElement>('[data-slot="selection-bar-clear"]')?.click()

    expect(listener).toHaveBeenCalledOnce()
  })
})
