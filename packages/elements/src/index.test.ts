/* cspell:ignore valuenow */

// @vitest-environment jsdom

import { lumenComponentNames, registerLumenIconPack } from '@santi020k/lumen-core'
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, vi } from 'vitest'

import * as lumenChartElements from './chart-elements.js'
import * as lumenElements from './index.js'
import {
  defineLumenElements,
  enhanceLumenCalendars,
  enhanceLumenContextMenus,
  enhanceLumenDatePickers,
  enhanceLumenDateRangePickers,
  enhanceLumenForms,
  enhanceLumenInputOTPs,
  enhanceLumenListBoxes,
  enhanceLumenPasswordFields,
  enhanceLumenResizable,
  enhanceLumenRichTextEditors,
  enhanceLumenSchedules,
  LumenBackdropElement,
  LumenButtonElement,
  LumenCardElement,
  type LumenElement,
  LumenErrorStateElement,
  LumenGraphicElement,
  LumenIconElement,
  LumenIllustrationElement,
  LumenToast,
  lumenElementDefinitions
} from './index.js'
import * as lumenPhoneElements from './phone-elements.js'

const requireValue = <Value>(value: Value | null | undefined): Value => {
  if (value === null || value === undefined) {
    throw new Error('Expected the test fixture to provide a value')
  }

  return value
}

const press = (element: Element, key: string, init: KeyboardEventInit = {}) => {
  element.dispatchEvent(
    new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key,
      ...init
    })
  )
}

const createMemoryStorage = (): Storage => {
  const entries = new Map<string, string>()

  return {
    get length() {
      return entries.size
    },
    clear: () => {
      entries.clear()
    },
    getItem: key => entries.get(key) ?? null,
    key: index => [...entries.keys()][index] ?? null,
    removeItem: key => {
      entries.delete(key)
    },
    setItem: (key, value) => {
      entries.set(key, value)
    }
  }
}

const createDragEvent = (type: string, dataTransfer: Pick<DataTransfer, 'getData' | 'setData'>) => {
  const event = new Event(type, { bubbles: true, cancelable: true })

  Object.defineProperty(event, 'dataTransfer', {
    configurable: true,
    value: dataTransfer
  })

  return event
}

const replaceElementFromPoint = (callback: (x: number, y: number) => Element | null): (() => void) => {
  const descriptor = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')

  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: callback
  })

  return () => {
    if (descriptor) Object.defineProperty(document, 'elementFromPoint', descriptor)
    else Reflect.deleteProperty(document, 'elementFromPoint')
  }
}

beforeAll(() => {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: createMemoryStorage()
  })

  Object.defineProperty(HTMLElement.prototype, 'checkVisibility', {
    configurable: true,
    value: () => true
  })

  defineLumenElements(customElements)
})

beforeEach(() => {
  document.body.innerHTML = ''
  defineLumenElements(customElements)
})

afterEach(() => {
  document.documentElement.lang = 'en'

  window.localStorage.clear()

  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('@santi020k/lumen-elements', () => {
  it('registers one custom element for every shared catalog name', async () => {
    const definitions = [
      ...lumenElementDefinitions,
      ...lumenChartElements.lumenChartElementDefinitions,
      [lumenPhoneElements.LumenPhoneInputElement.config.tagName, lumenPhoneElements.LumenPhoneInputElement] as const
    ]

    await Promise.all([customElements.whenDefined('lumen-bar-chart'), customElements.whenDefined('lumen-phone-input')])

    expect(definitions).toHaveLength(lumenComponentNames.length)

    for (const [tagName, element] of definitions) {
      expect(customElements.get(tagName)).toBe(element)
    }
  })

  it('exports a constructor for every shared catalog name from the root, charts or phone entry', () => {
    const exports = { ...lumenElements, ...lumenChartElements, ...lumenPhoneElements }

    for (const componentName of lumenComponentNames) {
      expect(exports).toHaveProperty(`Lumen${componentName}Element`)
    }
  })

  it('keeps chart and phone elements out of the root entry', () => {
    expect(lumenElements).not.toHaveProperty('LumenBarChartElement')
    expect(lumenElements).not.toHaveProperty('LumenPhoneInputElement')
    expect(lumenElements).not.toHaveProperty('LumenCountryFlagElement')
  })

  it('registers custom elements once', () => {
    defineLumenElements(customElements)
    defineLumenElements(customElements)

    expect(customElements.get('lumen-button')).toBe(LumenButtonElement)
    expect(customElements.get('lumen-backdrop')).toBe(LumenBackdropElement)
    expect(customElements.get('lumen-card')).toBe(LumenCardElement)
    expect(customElements.get('lumen-graphic')).toBe(LumenGraphicElement)
    expect(customElements.get('lumen-icon')).toBe(LumenIconElement)
    expect(customElements.get('lumen-illustration')).toBe(LumenIllustrationElement)
  })

  it('registers the complete catalog independently in each supplied registry', () => {
    const createRegistry = () => {
      const constructors = new Map<string, CustomElementConstructor>()

      return {
        define: (name: string, elementConstructor: CustomElementConstructor) => {
          constructors.set(name, elementConstructor)
        },
        get: (name: string) => constructors.get(name)
      }
    }
    const firstRegistry = createRegistry()
    const secondRegistry = createRegistry()

    defineLumenElements(firstRegistry)
    defineLumenElements(secondRegistry)

    for (const [tagName, element] of lumenElementDefinitions) {
      expect(firstRegistry.get(tagName)).toBe(element)
      expect(secondRegistry.get(tagName)).toBe(element)
    }
  })

  it('registers only an explicit component set in a supplied registry', () => {
    const constructors = new Map<string, CustomElementConstructor>()
    const registry = {
      define: (name: string, elementConstructor: CustomElementConstructor) => {
        constructors.set(name, elementConstructor)
      },
      get: (name: string) => constructors.get(name)
    }

    defineLumenElements(['Button', 'Card', 'Button'], registry)

    expect([...constructors.keys()]).toEqual(['lumen-button', 'lumen-card'])
    expect(registry.get('lumen-button')).toBe(LumenButtonElement)
    expect(registry.get('lumen-card')).toBe(LumenCardElement)
    expect(registry.get('lumen-dialog')).toBeUndefined()

    defineLumenElements(['Button', 'Card'], registry)

    expect(constructors).toHaveLength(2)
  })

  it('registers error states with semantic kind and layout hooks', () => {
    const state = new LumenErrorStateElement()

    document.body.appendChild(state)

    expect(state.tagName).toBe('LUMEN-ERROR-STATE')
    expect(state.getAttribute('kind')).toBe('error')
    expect(state.getAttribute('layout')).toBe('default')
    expect(state.hasAttribute('data-ui-error-state')).toBe(true)
    expect(state.className).toContain('ui-error-state--error')
    expect(state.className).toContain('ui-error-state--default')

    state.setAttribute('kind', 'offline')
    state.setAttribute('layout', 'page')

    expect(state.className).toContain('ui-error-state--offline')
    expect(state.className).toContain('ui-error-state--page')

    state.setAttribute('kind', 'not-found')

    expect(state.className).toContain('ui-error-state--not-found')
    expect(state.className).not.toContain('ui-error-state--offline')
  })

  it('rejects an unknown component name in the granular registration path', () => {
    const registry = {
      define: vi.fn(),
      get: vi.fn()
    }

    expect(() => {
      defineLumenElements(['NotAComponent' as unknown as (typeof lumenComponentNames)[number]], registry)
    }).toThrow('Unknown Lumen component name: NotAComponent')

    expect(registry.define).not.toHaveBeenCalled()
  })

  it('keeps graphics decorative until they receive a label', () => {
    const graphic = document.createElement('lumen-graphic')

    document.body.appendChild(graphic)

    expect(graphic.className).toContain('ui-graphic--orbit')
    expect(graphic.getAttribute('aria-hidden')).toBe('true')

    graphic.setAttribute('label', 'Product constellation')

    expect(graphic.getAttribute('aria-hidden')).toBeNull()
    expect(graphic.getAttribute('aria-label')).toBe('Product constellation')
    expect(graphic.getAttribute('role')).toBe('img')

    graphic.removeAttribute('label')

    expect(graphic.getAttribute('aria-hidden')).toBe('true')
    expect(graphic.getAttribute('aria-label')).toBeNull()
    expect(graphic.getAttribute('role')).toBeNull()
  })

  it('applies backdrop presets while preserving child content', () => {
    const backdrop = document.createElement('lumen-backdrop')
    backdrop.textContent = 'Readable content'
    backdrop.setAttribute('intensity', 'strong')
    backdrop.setAttribute('tone', 'neutral')
    backdrop.setAttribute('variant', 'rays')
    document.body.appendChild(backdrop)

    expect(backdrop.className).toContain('ui-backdrop--rays')
    expect(backdrop.className).toContain('ui-backdrop--neutral')
    expect(backdrop.className).toContain('ui-backdrop--strong')
    expect(backdrop.textContent).toContain('Readable content')
  })

  it('keeps illustrations decorative until they receive a label', () => {
    const illustration = document.createElement('lumen-illustration')
    illustration.setAttribute('variant', 'success')
    document.body.appendChild(illustration)

    expect(illustration.className).toContain('ui-illustration--success')
    expect(illustration.getAttribute('aria-hidden')).toBe('true')

    illustration.setAttribute('label', 'Saved successfully')

    expect(illustration.getAttribute('aria-hidden')).toBeNull()
    expect(illustration.getAttribute('aria-label')).toBe('Saved successfully')
    expect(illustration.getAttribute('role')).toBe('img')
  })

  it('renders translated routes without changing page language and restores button behavior', () => {
    document.documentElement.lang = 'en'
    const host = document.createElement('lumen-language-toggle')
    host.setAttribute('variant', 'segmented')
    host.setAttribute('value', 'es')
    host.setAttribute(
      'locales',
      JSON.stringify([
        { href: '/en', label: 'English', value: 'en' },
        { href: '/es', label: 'Español', value: 'es' },
        { href: 'javascript:bad', label: 'Other', value: 'xx' }
      ])
    )
    document.body.append(host)

    expect(host.hasAttribute('role')).toBe(false)
    expect(host.hasAttribute('tabindex')).toBe(false)
    expect(host.querySelectorAll('a')).toHaveLength(2)
    expect(host.querySelector('[aria-current="page"]')?.getAttribute('hreflang')).toBe('es')
    expect(document.documentElement.lang).toBe('en')
    host.removeAttribute('locales')
    expect(host.querySelector('a')).toBeNull()
    expect(host.getAttribute('role')).toBe('button')
    expect(host.tabIndex).toBe(0)
  })

  it('coordinates uncontrolled language state, persistence, labels, and events', () => {
    window.localStorage.clear()

    document.documentElement.lang = 'en'

    const toggle = document.createElement('lumen-language-toggle')

    toggle.setAttribute('storage-key', 'test-language')

    const changes: unknown[] = []

    toggle.addEventListener('ui:language-change', event => {
      if (event instanceof CustomEvent) changes.push(event.detail)
    })

    document.body.append(toggle)

    expect(toggle.getAttribute('aria-label')).toContain('English')
    expect(toggle.textContent).toBe('Español')

    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(document.documentElement.lang).toBe('es')
    expect(window.localStorage.getItem('test-language')).toBe('es')
    expect(changes).toEqual([{ previousValue: 'en', value: 'es' }])
  })

  it('prefers an explicit language default over the document language', () => {
    document.documentElement.lang = 'en'

    const toggle = document.createElement('lumen-language-toggle')

    toggle.setAttribute('default-value', 'es')
    document.body.append(toggle)

    expect(toggle.dataset.uiLanguageValue).toBe('es')
    expect(document.documentElement.lang).toBe('es')
  })

  it('maps reveal animation, distance, duration and stagger attributes to tokenized styles', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        addEventListener: vi.fn(),
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        removeEventListener: vi.fn()
      }))
    )

    const reveal = document.createElement('lumen-scroll-reveal')

    reveal.setAttribute('animation', 'curtain')
    reveal.setAttribute('distance', 'lg')
    reveal.setAttribute('duration', 'scene')

    const group = document.createElement('lumen-reveal-group')

    group.setAttribute('animation', 'rule')
    group.setAttribute('duration', 'entrance')
    group.setAttribute('stagger', '0')
    group.innerHTML = '<hr><hr>'
    document.body.append(reveal, group)

    expect([...reveal.classList]).toEqual(
      expect.arrayContaining(['ui-scroll-reveal-curtain', 'ui-reveal-distance-lg', 'ui-motion-duration-scene'])
    )
    expect([...group.classList]).toEqual(
      expect.arrayContaining(['ui-reveal-group-rule', 'ui-reveal-distance-md', 'ui-motion-duration-entrance'])
    )
    expect(group.style.getPropertyValue('--ui-reveal-stagger')).toBe('0ms')

    reveal.setAttribute('distance', 'sm')

    expect(reveal.classList).toContain('ui-reveal-distance-sm')
    expect(reveal.classList).not.toContain('ui-reveal-distance-lg')

    group.setAttribute('stagger', 'not-a-number')
    group.remove()
    document.body.append(group)

    expect(group.style.getPropertyValue('--ui-reveal-stagger')).toBe('80ms')

    vi.unstubAllGlobals()
  })

  it('keeps motion elements readable when motion is reduced', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        addEventListener: vi.fn(),
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        removeEventListener: vi.fn()
      }))
    )

    const number = document.createElement('lumen-animated-number')

    number.setAttribute('decimals', '1')
    number.setAttribute('suffix', '%')
    number.setAttribute('value', '99.8')

    const group = document.createElement('lumen-reveal-group')

    group.innerHTML = '<article>Plan</article><article>Ship</article>'
    document.body.append(number, group)

    expect(number.textContent).toBe('99.8%')
    expect(number.getAttribute('aria-label')).toBe('99.8%')
    expect(group.classList).toContain('is-revealed')
    expect((group.children[1] as HTMLElement).style.getPropertyValue('--ui-reveal-index')).toBe('1')

    vi.unstubAllGlobals()
  })

  it('creates density-controlled drifting particles when motion is allowed', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        addEventListener: vi.fn(),
        matches: false,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        removeEventListener: vi.fn()
      }))
    )

    const particles = document.createElement('lumen-particles')

    particles.setAttribute('data-ui-particles', 'low')
    document.body.append(particles)

    expect(particles.hasAttribute('data-ui-particles-initialized')).toBe(true)
    expect(particles.querySelectorAll('.ui-particles__particle')).toHaveLength(15)
  })

  it('applies primitive classes when elements connect', () => {
    const button = document.createElement('lumen-button')
    const card = document.createElement('lumen-card')
    const contextNavigation = document.createElement('lumen-context-navigation')

    contextNavigation.setAttribute('variant', 'unstyled')
    document.body.append(button, card, contextNavigation)

    expect([...button.classList].sort()).toEqual(['ui-button', 'ui-button--default', 'ui-button--default-size'].sort())
    expect(button.getAttribute('role')).toBe('button')
    expect(button.tabIndex).toBe(0)
    expect([...card.classList]).toEqual(['ui-card', 'ui-card--comfortable'])
    expect([...contextNavigation.classList]).toEqual(['ui-context-navigation', 'ui-context-navigation--unstyled'])
    expect(contextNavigation.dataset.slot).toBe('context-navigation')
  })

  it('exposes lumen-navigation-menu as a navigation landmark like the nav Astro and React render', () => {
    document.body.innerHTML = `
      <lumen-navigation-menu aria-label="Docs sections"><a href="/docs">Docs</a></lumen-navigation-menu>
    `

    const menu = requireValue(document.querySelector<HTMLElement>('lumen-navigation-menu'))

    expect(menu.getAttribute('role')).toBe('navigation')
    expect(menu.classList.contains('ui-navigation-menu')).toBe(true)
    expect(menu.dataset.slot).toBe('navigation-menu')

    // A menu created by script gains the role when it connects.
    const created = document.createElement('lumen-navigation-menu')

    expect(created.hasAttribute('role')).toBe(false)

    document.body.append(created)

    expect(created.getAttribute('role')).toBe('navigation')
  })

  it('keeps an authored lumen-navigation-menu role, such as none inside an authored nav', () => {
    document.body.innerHTML = `
      <nav aria-label="Docs sections">
        <lumen-navigation-menu role="none"><a href="/docs">Docs</a></lumen-navigation-menu>
      </nav>
    `

    const menu = requireValue(document.querySelector<HTMLElement>('lumen-navigation-menu'))

    expect(menu.getAttribute('role')).toBe('none')
    expect(document.querySelectorAll('[role="navigation"]')).toHaveLength(0)
  })

  it('registers stable compound Card and Stat part contracts', () => {
    const cardHeader = document.createElement('lumen-card-header')
    const cardTitle = document.createElement('lumen-card-title')
    const stat = document.createElement('lumen-stat')
    const statTrend = document.createElement('lumen-stat-trend')

    stat.setAttribute('variant', 'bare')
    statTrend.setAttribute('tone', 'success')
    document.body.append(cardHeader, cardTitle, stat, statTrend)

    expect([...cardHeader.classList]).toEqual(['ui-card__header'])
    expect(cardHeader.dataset.slot).toBe('card-header')
    expect([...cardTitle.classList]).toEqual(['ui-card__title'])
    expect(stat.classList.contains('ui-stat--bare')).toBe(true)
    expect(stat.dataset.slot).toBe('stat')
    expect(statTrend.classList.contains('ui-stat-trend--success')).toBe(true)
    expect(statTrend.dataset.slot).toBe('stat-trend')
  })

  it('emits controlled Kanban keyboard move requests without moving cards', () => {
    const board = document.createElement('lumen-kanban-board')

    board.setAttribute('aria-label', 'Delivery board')
    board.innerHTML = `
      <lumen-kanban-column value="inbox">
        <lumen-card data-ui-kanban-item="feedback-1">
          <button data-ui-kanban-handle aria-label="Move feedback">Move</button>
        </lumen-card>
      </lumen-kanban-column>
      <lumen-kanban-column value="planned"><h2>Planned</h2></lumen-kanban-column>
    `

    const moves: unknown[] = []

    board.addEventListener('ui:kanban-move-request', event => {
      moves.push((event as CustomEvent<unknown>).detail)
    })
    document.body.append(board)

    const handle = requireValue(board.querySelector<HTMLElement>('[data-ui-kanban-handle]'))
    const item = requireValue(board.querySelector<HTMLElement>('[data-ui-kanban-item]'))
    const inbox = requireValue(board.querySelector('lumen-kanban-column[value="inbox"]'))

    expect(handle.draggable).toBe(true)

    press(handle, 'ArrowRight')

    expect(moves).toEqual([
      {
        fromColumn: 'inbox',
        input: 'keyboard',
        itemId: 'feedback-1',
        toColumn: 'planned'
      }
    ])
    expect(item.parentElement).toBe(inbox)
  })

  it('initializes added Kanban handles and rejects foreign pointer drops', async () => {
    const board = document.createElement('lumen-kanban-board')
    const foreignBoard = document.createElement('lumen-kanban-board')

    board.innerHTML = `
      <lumen-kanban-column value="inbox"></lumen-kanban-column>
      <lumen-kanban-column value="planned"></lumen-kanban-column>
    `
    foreignBoard.innerHTML = '<lumen-kanban-column value="foreign"></lumen-kanban-column>'
    document.body.append(board, foreignBoard)

    const item = document.createElement('lumen-card')
    const handle = document.createElement('button')

    item.dataset.uiKanbanItem = 'feedback-1'
    handle.dataset.uiKanbanHandle = ''
    handle.textContent = 'Move'
    handle.setPointerCapture = vi.fn()
    item.append(handle)
    board.querySelector('lumen-kanban-column[value="inbox"]')?.append(item)

    await vi.waitFor(() => {
      expect(handle.draggable).toBe(true)
    })

    const foreignColumn = requireValue(foreignBoard.querySelector<HTMLElement>('lumen-kanban-column'))

    const restoreElementFromPoint = replaceElementFromPoint(() => foreignColumn)

    const moves: unknown[] = []

    board.addEventListener('ui:kanban-move-request', event => {
      moves.push((event as CustomEvent<unknown>).detail)
    })

    const dispatchPointer = (type: string, clientX = 20, clientY = 20) => {
      const event = new Event(type, { bubbles: true, cancelable: true })

      Object.defineProperties(event, {
        clientX: { value: clientX },
        clientY: { value: clientY },
        pointerId: { value: 7 },
        pointerType: { value: 'touch' }
      })
      handle.dispatchEvent(event)
    }

    try {
      dispatchPointer('pointerdown', 0, 0)
      dispatchPointer('pointermove')
      dispatchPointer('pointerup')

      expect(moves).toEqual([])
      expect(foreignColumn.dataset.state).toBeUndefined()
    } finally {
      restoreElementFromPoint()
    }
  })

  it('renders named Lucide icons with accessible labels', async () => {
    const icon = document.createElement('lumen-icon')

    icon.setAttribute('name', 'search')
    icon.setAttribute('label', 'Search')
    document.body.append(icon)

    expect([...icon.classList]).toEqual(['ui-icon'])
    expect(icon.getAttribute('role')).toBe('img')
    expect(icon.getAttribute('aria-label')).toBe('Search')
    await vi.waitFor(() => {
      expect(icon.querySelector('svg')?.classList.contains('lucide-search')).toBe(true)
    })

    icon.setAttribute('decorative', '')
    expect(icon.getAttribute('aria-hidden')).toBe('true')
    expect(icon.hasAttribute('role')).toBe(false)
  })

  it('renders registered filled icon packs through lumen-icon', () => {
    registerLumenIconPack('brand-test', {
      mark: {
        height: 24,
        name: 'mark',
        node: [['path', { d: 'M2 2h20v20H2z' }]],
        source: 'brand-test',
        style: 'fill',
        width: 24
      }
    })

    const icon = document.createElement('lumen-icon')

    icon.setAttribute('name', 'brand-test:mark')
    icon.setAttribute('label', 'Brand mark')
    document.body.append(icon)

    const svg = requireValue(icon.querySelector('svg'))

    expect(svg.classList.contains('brand-test-mark')).toBe(true)
    expect(svg.getAttribute('fill')).toBe('currentColor')
    expect(svg.getAttribute('stroke')).toBe('none')
    expect(icon.getAttribute('aria-label')).toBe('Brand mark')
  })

  it('applies glass attribute classes', () => {
    const card = document.createElement('lumen-card')
    const dialog = document.createElement('lumen-dialog')
    const table = document.createElement('lumen-table')

    card.setAttribute('glass', '')
    dialog.setAttribute('glass', '')
    dialog.setAttribute('layout', 'fullscreen')
    table.setAttribute('glass', '')
    document.body.append(card, dialog, table)

    expect(card.classList.contains('ui-card--glass')).toBe(true)
    expect(dialog.classList.contains('ui-dialog--glass')).toBe(true)
    expect(dialog.classList.contains('ui-dialog--fullscreen')).toBe(true)
    expect(dialog.getAttribute('layout')).toBe('fullscreen')
    expect(table.classList.contains('ui-table-wrap--glass')).toBe(true)
    expect(dialog.hasAttribute('surface')).toBe(false)
  })

  it('maps the responsive dialog layout to its drawer class', () => {
    const dialog = document.createElement('lumen-dialog')

    dialog.setAttribute('layout', 'responsive')
    document.body.append(dialog)

    expect(dialog.classList.contains('ui-dialog--responsive')).toBe(true)
    expect(dialog.classList.contains('ui-dialog--fullscreen')).toBe(false)

    dialog.setAttribute('layout', 'centered')

    expect(dialog.classList.contains('ui-dialog--responsive')).toBe(false)
  })

  it('applies code defaults and variant classes', () => {
    const inlineCode = document.createElement('lumen-code')
    const blockCode = document.createElement('lumen-code')

    blockCode.setAttribute('variant', 'block')
    blockCode.setAttribute('wrap', '')
    document.body.append(inlineCode, blockCode)

    expect([...inlineCode.classList].sort()).toEqual(['ui-code', 'ui-code--inline'].sort())
    expect(inlineCode.getAttribute('data-code-theme')).toBe('auto')
    expect(inlineCode.getAttribute('variant')).toBe('inline')
    expect(blockCode.classList.contains('ui-code--block')).toBe(true)
    expect(blockCode.classList.contains('ui-code--wrap')).toBe(true)
  })

  it('supports the flush accordion variant', () => {
    const accordion = document.createElement('lumen-accordion')

    accordion.setAttribute('variant', 'flush')
    document.body.append(accordion)

    expect(accordion.classList.contains('ui-accordion--flush')).toBe(true)
    expect(accordion.getAttribute('variant')).toBe('flush')
  })

  it('maps accordion and collapsible icon attributes and the hairline variant', () => {
    const accordion = document.createElement('lumen-accordion')
    const collapsible = document.createElement('lumen-collapsible')

    accordion.setAttribute('icon', 'plus')
    accordion.setAttribute('variant', 'hairline')
    collapsible.setAttribute('icon', 'none')
    accordion.append(collapsible)
    document.body.append(accordion)

    expect(accordion.classList.contains('ui-accordion--hairline')).toBe(true)
    expect(accordion.classList.contains('ui-accordion--icon-plus')).toBe(true)
    expect(collapsible.classList.contains('ui-collapsible--icon-none')).toBe(true)

    accordion.setAttribute('icon', 'chevron')
    collapsible.removeAttribute('icon')

    expect(accordion.classList.contains('ui-accordion--icon-plus')).toBe(false)
    expect(collapsible.classList.contains('ui-collapsible--icon-none')).toBe(false)
    expect(collapsible.classList.contains('ui-collapsible')).toBe(true)
  })

  it('dialog triggers manage focus, Escape, outside click, and return focus', () => {
    document.body.innerHTML = `
      <button id="open-dialog" data-ui-dialog-trigger="profile-dialog">Edit profile</button>
      <lumen-dialog id="profile-dialog">
        <input id="profile-name" />
        <button id="profile-save" data-ui-dialog-close>Save</button>
      </lumen-dialog>
    `

    const trigger = requireValue(document.querySelector<HTMLButtonElement>('#open-dialog'))
    const dialog = requireValue(document.querySelector<HTMLElement>('#profile-dialog'))
    const input = requireValue(document.querySelector<HTMLInputElement>('#profile-name'))
    const save = requireValue(document.querySelector<HTMLButtonElement>('#profile-save'))

    expect(dialog.hidden).toBe(true)

    trigger.click()

    expect(dialog.hidden).toBe(false)
    expect(dialog.dataset.state).toBe('open')
    expect(document.activeElement).toBe(input)

    save.focus()
    press(dialog, 'Tab')
    expect(document.activeElement).toBe(input)

    press(dialog, 'Escape')
    expect(dialog.hidden).toBe(true)
    expect(dialog.dataset.state).toBe('closed')
    expect(document.activeElement).toBe(trigger)

    trigger.click()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    expect(dialog.hidden).toBe(true)
  })

  it.each([
    '<div inert><button>Unavailable</button></div>',
    '<fieldset disabled><button tabindex="0">Unavailable</button></fieldset>',
    '<div hidden><button>Unavailable</button></div>',
    '<button disabled tabindex="0">Unavailable</button>'
  ])('disclosure navigation skips unavailable controls: %s', markup => {
    document.body.innerHTML = `
      <lumen-popover>
        <button data-ui-trigger aria-controls="focus-panel">Open</button>
        <div id="focus-panel" hidden>${markup}<button id="available-action">Available</button></div>
      </lumen-popover>
    `
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-trigger]'))
    const unavailable = requireValue(document.querySelector<HTMLButtonElement>('#focus-panel button'))
    const available = requireValue(document.querySelector<HTMLButtonElement>('#available-action'))
    const focus = vi.spyOn(unavailable, 'focus')
    press(trigger, 'ArrowDown')
    expect(focus).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(available)
    press(available, 'Home')
    expect(focus).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(available)
  })

  it('popover and dropdown disclosure listeners clean up across reconnects', () => {
    document.body.innerHTML = `
      <lumen-popover id="popover">
        <button id="popover-trigger" data-ui-trigger aria-controls="popover-panel">Open</button>
        <div id="popover-panel" hidden>
          <button id="popover-first">First</button>
          <button id="popover-second">Second</button>
        </div>
      </lumen-popover>
      <lumen-dropdown-menu>
        <button id="menu-trigger" data-ui-trigger aria-controls="menu-panel">Actions</button>
        <div id="menu-panel" hidden><button id="menu-item">Rename</button></div>
      </lumen-dropdown-menu>
    `

    const popover = requireValue(document.querySelector<HTMLElement>('#popover'))
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('#popover-trigger'))
    const panel = requireValue(document.querySelector<HTMLElement>('#popover-panel'))
    const first = requireValue(document.querySelector<HTMLButtonElement>('#popover-first'))
    const second = requireValue(document.querySelector<HTMLButtonElement>('#popover-second'))
    const menuTrigger = requireValue(document.querySelector<HTMLButtonElement>('#menu-trigger'))
    const menuPanel = requireValue(document.querySelector<HTMLElement>('#menu-panel'))

    trigger.click()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(panel.hidden).toBe(false)

    press(trigger, 'ArrowDown')
    expect(document.activeElement).toBe(first)

    press(panel, 'ArrowDown')
    expect(document.activeElement).toBe(second)

    press(panel, 'Escape')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)

    trigger.click()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(panel.hidden).toBe(true)

    popover.remove()
    document.body.append(popover)
    trigger.click()
    expect(panel.hidden).toBe(false)
    trigger.click()
    expect(panel.hidden).toBe(true)

    menuTrigger.click()
    expect(menuPanel.hidden).toBe(false)
  })

  it('tabs use roving tabindex with arrow, Home, and End navigation', () => {
    const changes: { value: string }[] = []
    document.body.innerHTML = `
      <lumen-tabs>
        <div role="tablist">
          <button id="tab-one" role="tab" aria-selected="true" aria-controls="panel-one">One</button>
          <button id="tab-two" role="tab" aria-selected="false" aria-controls="panel-two">Two</button>
          <button id="tab-three" role="tab" aria-selected="false" aria-controls="panel-three">Three</button>
        </div>
        <section id="panel-one" role="tabpanel">One panel</section>
        <section id="panel-two" role="tabpanel" hidden>Two panel</section>
        <section id="panel-three" role="tabpanel" hidden>Three panel</section>
      </lumen-tabs>
    `

    const first = requireValue(document.querySelector<HTMLButtonElement>('#tab-one'))
    const second = requireValue(document.querySelector<HTMLButtonElement>('#tab-two'))
    const third = requireValue(document.querySelector<HTMLButtonElement>('#tab-three'))
    const tabs = requireValue(document.querySelector('lumen-tabs'))
    const scrollIntoView = vi.fn()

    second.scrollIntoView = scrollIntoView
    tabs.addEventListener('ui:tabs-change', event => {
      changes.push((event as CustomEvent<{ value: string }>).detail)
    })

    press(first, 'ArrowRight')
    expect(second.getAttribute('aria-selected')).toBe('true')
    expect(second.tabIndex).toBe(0)
    expect(document.querySelector<HTMLElement>('#panel-two')?.hidden).toBe(false)
    expect(changes).toEqual([{ value: 'tab-two' }])
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })

    press(second, 'End')
    expect(third.getAttribute('aria-selected')).toBe('true')

    press(third, 'Home')
    expect(first.getAttribute('aria-selected')).toBe('true')
  })

  it('vertical tabs use Up and Down instead of Left and Right', () => {
    document.body.innerHTML = `
      <lumen-tabs>
        <div role="tablist" aria-orientation="vertical">
          <button id="vertical-one" role="tab" aria-selected="true" aria-controls="vertical-panel-one">One</button>
          <button id="vertical-two" role="tab" aria-selected="false" aria-controls="vertical-panel-two">Two</button>
        </div>
        <section id="vertical-panel-one" role="tabpanel">One panel</section>
        <section id="vertical-panel-two" role="tabpanel" hidden>Two panel</section>
      </lumen-tabs>
    `

    const first = requireValue(document.querySelector<HTMLButtonElement>('#vertical-one'))
    const second = requireValue(document.querySelector<HTMLButtonElement>('#vertical-two'))

    press(first, 'ArrowRight')
    expect(first.getAttribute('aria-selected')).toBe('true')

    press(first, 'ArrowDown')
    expect(second.getAttribute('aria-selected')).toBe('true')

    press(second, 'ArrowUp')
    expect(first.getAttribute('aria-selected')).toBe('true')
  })

  it('combobox filters, traverses, commits, and dismisses options', () => {
    document.body.innerHTML = `
      <lumen-combobox>
        <input aria-label="Framework" role="combobox" />
        <div role="listbox">
          <button data-value="astro" role="option">Astro</button>
          <button data-value="react" role="option">React</button>
          <button data-value="elements" role="option">Web Components</button>
        </div>
      </lumen-combobox>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-combobox'))

    const input = requireValue(root.querySelector<HTMLInputElement>('input'))
    const listbox = requireValue(root.querySelector<HTMLElement>('[role="listbox"]'))

    const options = [...root.querySelectorAll<HTMLButtonElement>('[role="option"]')]
    const changes: string[] = []

    input.addEventListener('change', () => changes.push(input.value))

    expect(input.getAttribute('aria-controls')).toBe(listbox.id)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(listbox.hidden).toBe(true)
    expect(options.map(option => option.tabIndex)).toEqual([-1, -1, -1])

    input.focus()

    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(listbox.hidden).toBe(false)

    input.value = 'rea'
    input.dispatchEvent(new Event('input', { bubbles: true }))

    expect(options.map(option => option.hidden)).toEqual([true, false, true])

    press(input, 'ArrowDown')

    expect(document.activeElement).toBe(input)
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1]?.id)

    press(input, 'Enter')

    expect(input.value).toBe('react')
    expect(changes).toEqual(['react'])
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(input)

    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    press(input, 'ArrowUp')

    expect(input.getAttribute('aria-activedescendant')).toBe(options[2]?.id)

    press(input, 'ArrowDown')

    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]?.id)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    expect(listbox.hidden).toBe(true)
  })

  it('select enhances native select markup with listbox keyboard interaction', () => {
    const changes: string[] = []

    document.body.innerHTML = `
      <label for="plan-select">Plan</label>
      <lumen-select>
        <select id="plan-select" name="plan" data-ui-select-native required>
          <option data-ui-select-placeholder disabled selected value="">Choose a plan</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="team" disabled>Team</option>
        </select>
        <div data-ui-select-control hidden>
          <button data-ui-select-trigger type="button"><span data-ui-select-value></span></button>
          <div data-ui-select-list hidden role="listbox"></div>
        </div>
      </lumen-select>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-select'))
    const select = requireValue(document.querySelector<HTMLSelectElement>('#plan-select'))
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-select-trigger]'))
    const listbox = requireValue(document.querySelector<HTMLElement>('[data-ui-select-list]'))

    select.addEventListener('change', () => {
      changes.push(select.value)
    })

    expect(trigger.getAttribute('aria-label')).toBe('Plan')
    expect(trigger.getAttribute('aria-required')).toBe('true')
    expect(listbox.querySelectorAll('[data-ui-select-option]')).toHaveLength(3)
    expect(root.dataset.placeholder).toBe('true')

    press(trigger, 'ArrowDown')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(listbox.hidden).toBe(false)
    expect(document.activeElement?.textContent).toBe('Pro')

    press(listbox, 'p')
    expect(document.activeElement?.textContent).toBe('Pro')

    press(document.activeElement as HTMLElement, 'Enter')
    expect(select.value).toBe('pro')
    expect(changes).toEqual(['pro'])
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(root.dataset.placeholder).toBe('false')
    expect(document.querySelector('[aria-selected="true"]')?.textContent).toBe('Pro')

    trigger.click()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(listbox.hidden).toBe(true)
  })

  it('select creates native form controls for plain option markup', () => {
    document.body.innerHTML = `
      <form id="billing">
        <lumen-select name="plan" required>
          <option value="starter">Starter</option>
          <option value="business">Business</option>
        </lumen-select>
      </form>
    `

    const select = requireValue(document.querySelector<HTMLSelectElement>('lumen-select select'))
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-select-trigger]'))
    const business = [...document.querySelectorAll<HTMLElement>('[data-ui-select-option]')].find(
      item => item.dataset.value === 'business'
    )

    business?.click()

    expect(select.name).toBe('plan')
    expect(select.required).toBe(true)
    expect(select.value).toBe('business')
    expect(new FormData(requireValue(document.querySelector<HTMLFormElement>('#billing'))).get('plan')).toBe('business')
    expect(trigger.textContent).toBe('Business')
  })

  it('password fields hide their value after reset and successful submission', async () => {
    document.body.innerHTML = `
      <form data-status="idle">
        <div data-ui-password-field>
          <input id="password" name="password" type="password" />
          <button data-ui-password-toggle type="button">
            <span aria-hidden="true" class="ui-password-field__icon" data-ui-password-icon="show"><svg></svg></span>
            <span aria-hidden="true" class="ui-password-field__icon" data-ui-password-icon="hide"><svg></svg></span>
          </button>
        </div>
      </form>
    `

    enhanceLumenPasswordFields(document)

    const form = requireValue(document.querySelector<HTMLFormElement>('form'))
    const input = requireValue(document.querySelector<HTMLInputElement>('input'))
    const toggle = requireValue(document.querySelector<HTMLButtonElement>('button'))
    const iconMarkup = toggle.innerHTML

    expect(toggle.getAttribute('aria-label')).toBe('Show password')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    toggle.click()

    expect(input.type).toBe('text')
    expect(document.activeElement).toBe(input)
    expect(toggle.getAttribute('aria-label')).toBe('Hide password')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.innerHTML).toBe(iconMarkup)

    form.reset()

    expect(input.type).toBe('password')
    expect(toggle.getAttribute('aria-label')).toBe('Show password')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    toggle.click()
    form.dataset.status = 'success'

    await Promise.resolve()

    expect(input.type).toBe('password')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(toggle.innerHTML).toBe(iconMarkup)
  })

  it('password field elements create an icon-only eye toggle with localized labels', () => {
    document.body.innerHTML = `
      <lumen-password-field
        data-hide-label="Ocultar"
        data-show-label="Mostrar"
        id="new-password"
        name="password"
      ></lumen-password-field>
    `

    enhanceLumenPasswordFields(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-password-field'))
    const input = requireValue(document.querySelector<HTMLInputElement>('input[data-ui-password-input]'))
    const toggle = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-password-toggle]'))
    const showIcon = requireValue(toggle.querySelector<HTMLElement>('[data-ui-password-icon="show"]'))
    const hideIcon = requireValue(toggle.querySelector<HTMLElement>('[data-ui-password-icon="hide"]'))

    expect(root.classList.contains('ui-password-field__control')).toBe(true)
    expect(input.parentElement).toBe(root)
    expect(toggle.parentElement).toBe(root)
    expect(toggle.type).toBe('button')
    expect(toggle.className).toBe('ui-button ui-button--ghost ui-button--icon')
    expect(toggle.textContent).toBe('')
    expect(toggle.getAttribute('aria-controls')).toBe(input.id)
    expect(toggle.getAttribute('aria-label')).toBe('Mostrar')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(toggle.querySelector('[data-ui-password-toggle-label]')).toBeNull()
    expect(showIcon.className).toBe('ui-password-field__icon')
    expect(showIcon.getAttribute('aria-hidden')).toBe('true')
    expect(showIcon.querySelector('svg.lucide-eye')).not.toBeNull()
    expect(hideIcon.className).toBe('ui-password-field__icon')
    expect(hideIcon.getAttribute('aria-hidden')).toBe('true')
    expect(hideIcon.querySelector('svg.lucide-eye-off')).not.toBeNull()

    toggle.click()

    expect(input.type).toBe('text')
    expect(toggle.getAttribute('aria-label')).toBe('Ocultar')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.textContent).toBe('')
  })

  it('password fields read localized labels from the toggle when the root has none', () => {
    document.body.innerHTML = `
      <div data-ui-password-field>
        <input id="password" type="password" />
        <button data-hide-label="Ocultar" data-show-label="Mostrar" data-ui-password-toggle type="button"></button>
      </div>
    `

    enhanceLumenPasswordFields(document)

    const toggle = requireValue(document.querySelector<HTMLButtonElement>('button'))

    expect(toggle.getAttribute('aria-label')).toBe('Mostrar')

    toggle.click()

    expect(toggle.getAttribute('aria-label')).toBe('Ocultar')
  })

  it('list boxes retain native values and support keyboard typeahead', () => {
    document.body.innerHTML = `
      <form>
        <div data-ui-list-box>
          <select data-ui-list-box-native name="member">
            <option value="amina">Amina</option>
            <option value="theo">Theo</option>
          </select>
          <div data-ui-list-box-list hidden role="listbox">
            <div data-ui-list-box-option data-value="amina" role="option">Amina</div>
            <div data-ui-list-box-option data-value="theo" role="option">Theo</div>
          </div>
        </div>
      </form>
    `

    enhanceLumenListBoxes(document)

    const form = requireValue(document.querySelector<HTMLFormElement>('form'))
    const list = requireValue(document.querySelector<HTMLElement>('[data-ui-list-box-list]'))

    press(list, 't')
    press(list, 'Enter')

    expect(new FormData(form).get('member')).toBe('theo')
    expect(list.getAttribute('aria-activedescendant')).toContain('option-1')
  })

  it('scalar custom controls participate in FormData and reset', () => {
    document.body.innerHTML = `
      <form id="profile">
        <lumen-input name="email" type="email" value="first@example.com"></lumen-input>
        <lumen-textarea name="bio" value="Initial bio"></lumen-textarea>
        <lumen-checkbox checked name="updates" value="yes"></lumen-checkbox>
        <lumen-native-select name="role" value="editor">
          <option value="viewer">Viewer</option>
          <option value="editor">Editor</option>
        </lumen-native-select>
      </form>
    `

    const form = requireValue(document.querySelector<HTMLFormElement>('#profile'))
    const email = requireValue(document.querySelector<LumenElement & { value: string }>('lumen-input'))
    const bio = requireValue(document.querySelector<LumenElement & { value: string }>('lumen-textarea'))
    const updates = requireValue(document.querySelector<LumenElement & { checked: boolean }>('lumen-checkbox'))

    expect(new FormData(form).get('email')).toBe('first@example.com')
    expect(new FormData(form).get('bio')).toBe('Initial bio')
    expect(new FormData(form).get('updates')).toBe('yes')
    expect(new FormData(form).get('role')).toBe('editor')

    email.value = 'next@example.com'
    bio.value = 'Updated bio'
    updates.checked = false

    expect(new FormData(form).get('email')).toBe('next@example.com')
    expect(new FormData(form).get('bio')).toBe('Updated bio')
    expect(new FormData(form).has('updates')).toBe(false)

    form.reset()

    expect(email.value).toBe('first@example.com')
    expect(bio.value).toBe('Initial bio')
    expect(updates.checked).toBe(true)
  })

  it('input type property can be assigned before connection and updated afterward', () => {
    const input = document.createElement('lumen-input')
    expect(Reflect.set(input, 'type', 'email')).toBe(true)
    input.setAttribute('value', 'invalid-email')
    document.body.append(input)
    const control = requireValue(input.querySelector('input'))
    expect(control.type).toBe('email')
    expect(control.validity.typeMismatch).toBe(true)
    expect(Reflect.set(input, 'type', 'text')).toBe(true)
    expect(control.type).toBe('text')
    expect(control.value).toBe('invalid-email')
    expect(control.validity.typeMismatch).toBe(false)
  })

  it('scalar custom controls expose native validity and focus', () => {
    document.body.innerHTML = `
      <form>
        <lumen-input id="email" name="email" required type="email"></lumen-input>
      </form>
    `

    const email = requireValue(
      document.querySelector<
        LumenElement & {
          checkValidity: () => boolean
          validationMessage: string
        }
      >('#email')
    )
    const nativeInput = requireValue(email.querySelector<HTMLInputElement>('[data-ui-element-control]'))

    expect(email.checkValidity()).toBe(false)
    expect(email.validationMessage).not.toBe('')
    expect(email.getAttribute('aria-invalid')).toBe('true')

    email.focus()

    expect(document.activeElement).toBe(nativeInput)
  })

  it('passes native input size through independently from visual size', () => {
    document.body.innerHTML = `
      <lumen-input name="code" size="12" visual-size="sm"></lumen-input>
      <lumen-native-select name="members" size="4" visual-size="lg">
        <option value="one">One</option>
      </lumen-native-select>
    `

    const input = requireValue(document.querySelector<HTMLElement>('lumen-input'))
    const nativeInput = requireValue(input.querySelector<HTMLInputElement>('[data-ui-element-control]'))
    const select = requireValue(document.querySelector<HTMLElement>('lumen-native-select'))
    const nativeSelect = requireValue(select.querySelector<HTMLSelectElement>('[data-ui-element-control]'))

    expect(input.classList.contains('ui-input--sm')).toBe(true)
    expect(nativeInput.size).toBe(12)
    expect(select.classList.contains('ui-select--lg')).toBe(true)
    expect(nativeSelect.size).toBe(4)
  })

  it('forms reflect validation, prevent duplicate submits, and reset status', async () => {
    const events: string[] = []

    document.body.innerHTML = `
      <form data-ui-form id="signup">
        <lumen-field>
          <label for="email">Email</label>
          <input id="email" name="email" required data-error-required="Email required" />
          <p data-ui-field-error hidden></p>
        </lumen-field>
        <button type="submit">Submit</button>
      </form>
    `

    enhanceLumenForms(document)

    const form = requireValue(document.querySelector<HTMLFormElement>('#signup'))
    const input = requireValue(document.querySelector<HTMLInputElement>('#email'))
    const error = requireValue(document.querySelector<HTMLElement>('[data-ui-field-error]'))

    form.addEventListener('ui:validate', event => {
      const detail = (event as CustomEvent<{ control: HTMLInputElement }>).detail

      events.push(`validate:${detail.control.id}`)
    })

    form.addEventListener('ui:invalid', event => {
      const detail = (event as CustomEvent<{ controls: HTMLInputElement[] }>).detail

      events.push(`invalid:${detail.controls.length}`)
    })

    form.addEventListener('ui:valid', () => {
      events.push('valid')
    })

    const submitPrevented = !form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    expect(submitPrevented).toBe(true)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toContain(error.id)
    expect(error.hidden).toBe(false)
    expect(error.textContent).toBe('Email required')
    expect(form.dataset.status).toBe('error')
    expect(events).toEqual(['validate:email', 'invalid:1'])

    input.value = 'me@example.com'
    input.dispatchEvent(new Event('focusout', { bubbles: true }))

    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(error.hidden).toBe(true)
    expect(events).toEqual(['validate:email', 'invalid:1', 'validate:email', 'valid'])

    form.addEventListener('submit', event => {
      event.preventDefault()
    })

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    expect(form.dataset.status).toBe('submitting')
    expect(form.getAttribute('aria-busy')).toBe('true')

    const duplicatePrevented = !form.dispatchEvent(
      new Event('submit', {
        bubbles: true,
        cancelable: true
      })
    )

    expect(duplicatePrevented).toBe(true)

    await Promise.resolve()

    expect(form.dataset.status).toBe('idle')
    expect(form.hasAttribute('aria-busy')).toBe(false)

    form.reset()

    expect(form.dataset.status).toBe('idle')
  })

  it('forms read data-error messages written on wrapped controls and skip the browser bubble', () => {
    document.body.innerHTML = `
      <form data-ui-form id="invite">
        <lumen-field data-error-required="Name is required.">
          <lumen-label id="name-label">Name</lumen-label>
          <lumen-input aria-labelledby="name-label" data-error-required="Enter their name." id="name" name="name" required></lumen-input>
          <lumen-field-error hidden></lumen-field-error>
        </lumen-field>
        <lumen-field>
          <lumen-label id="email-label">Email</lumen-label>
          <lumen-input
            aria-labelledby="email-label"
            data-error-type="Enter an email address like name@example.com."
            id="email"
            name="email"
            type="email"
            value="not-an-email"
          ></lumen-input>
          <lumen-field-error hidden></lumen-field-error>
        </lumen-field>
        <lumen-field>
          <lumen-label id="note-label">Note</lumen-label>
          <lumen-textarea aria-labelledby="note-label" data-error-required="Add a note." name="note" required></lumen-textarea>
          <lumen-field-error hidden></lumen-field-error>
        </lumen-field>
        <lumen-field>
          <lumen-label id="password-label">Password</lumen-label>
          <lumen-password-field
            aria-labelledby="password-label"
            data-error-required="Choose a password."
            name="password"
            required
          ></lumen-password-field>
          <lumen-field-error hidden></lumen-field-error>
        </lumen-field>
      </form>
    `

    enhanceLumenForms(document)

    const form = requireValue(document.querySelector<HTMLFormElement>('#invite'))
    const nameInput = requireValue(document.querySelector<HTMLElement>('lumen-input#name'))
    const nameControl = requireValue(nameInput.querySelector<HTMLInputElement>('[data-ui-element-control]'))
    const note = requireValue(document.querySelector<HTMLElement>('lumen-textarea'))
    const noteControl = requireValue(note.querySelector<HTMLTextAreaElement>('[data-ui-element-control]'))
    const passwordControl = requireValue(document.querySelector<HTMLInputElement>('input[data-ui-password-input]'))
    const [nameError, emailError, noteError, passwordError] = [
      ...document.querySelectorAll<HTMLElement>('lumen-field-error')
    ]
    const reportValidity = vi.spyOn(HTMLInputElement.prototype, 'reportValidity')

    const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    try {
      expect(nameControl.getAttribute('data-error-required')).toBe('Enter their name.')
      expect(noteControl.getAttribute('data-error-required')).toBe('Add a note.')
      expect(passwordControl.getAttribute('data-error-required')).toBe('Choose a password.')
      expect(submit()).toBe(false)
      expect(requireValue(nameError).textContent).toBe('Enter their name.')
      expect(requireValue(emailError).textContent).toBe('Enter an email address like name@example.com.')
      expect(requireValue(noteError).textContent).toBe('Add a note.')
      expect(requireValue(passwordError).textContent).toBe('Choose a password.')
      expect(document.activeElement).toBe(nameControl)
      expect(reportValidity).not.toHaveBeenCalled()

      nameInput.setAttribute('data-error-required', 'Add their name first.')

      expect(nameControl.getAttribute('data-error-required')).toBe('Add their name first.')

      submit()

      expect(requireValue(nameError).textContent).toBe('Add their name first.')

      // Without a message on the control, the field's own message applies again.
      nameInput.removeAttribute('data-error-required')

      expect(nameControl.hasAttribute('data-error-required')).toBe(false)

      submit()

      expect(requireValue(nameError).textContent).toBe('Name is required.')
      expect(reportValidity).not.toHaveBeenCalled()
    } finally {
      reportValidity.mockRestore()
    }
  })

  it('date range pickers keep native date inputs in range', () => {
    document.body.innerHTML = `
      <lumen-date-range-picker>
        <input id="start-date" type="date" value="2026-07-10" />
        <input id="end-date" type="date" value="2026-07-08" />
      </lumen-date-range-picker>
    `

    enhanceLumenDateRangePickers(document)

    const start = requireValue(document.querySelector<HTMLInputElement>('#start-date'))
    const end = requireValue(document.querySelector<HTMLInputElement>('#end-date'))
    const root = requireValue(document.querySelector<HTMLElement>('lumen-date-range-picker'))

    expect(end.min).toBe('2026-07-10')
    expect(end.value).toBe('2026-07-10')
    expect(root.dataset.rangeState).toBe('complete')
    expect(start.dataset.uiDateRangeInputBound).toBe('true')
    expect(end.dataset.uiDateRangeInputBound).toBe('true')

    start.value = ''
    start.dispatchEvent(new Event('change', { bubbles: true }))

    expect(end.hasAttribute('min')).toBe(false)
    expect(root.dataset.rangeState).toBe('empty')
  })

  it('date pickers install their disclosure behavior', () => {
    document.body.innerHTML = `
      <lumen-date-picker>
        <input data-ui-date-picker-native type="date" value="2026-07-23" />
        <div data-ui-date-picker-control hidden>
          <button data-ui-date-picker-trigger aria-expanded="false">Choose date</button>
          <span data-ui-date-picker-value>2026-07-23</span>
        </div>
        <div data-ui-date-picker-popover hidden></div>
      </lumen-date-picker>
    `

    enhanceLumenDatePickers(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-date-picker'))
    const native = requireValue(document.querySelector<HTMLInputElement>('[data-ui-date-picker-native]'))
    const control = requireValue(document.querySelector<HTMLElement>('[data-ui-date-picker-control]'))
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-date-picker-trigger]'))
    const popover = requireValue(document.querySelector<HTMLElement>('[data-ui-date-picker-popover]'))

    expect(root.dataset.uiBound).toBe('true')
    expect(native.dataset.uiEnhanced).toBe('true')
    expect(control.hidden).toBe(false)

    trigger.click()

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(popover.hidden).toBe(false)
    expect(popover.dataset.state).toBe('open')
  })

  it('input OTP creates native input and visual segments', () => {
    document.body.innerHTML = `
      <lumen-input-otp length="4" name="code" value="12a3"></lumen-input-otp>
    `

    enhanceLumenInputOTPs(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-input-otp'))
    const input = requireValue(document.querySelector<HTMLInputElement>('[data-ui-input-otp-native]'))
    const segmentsRoot = requireValue(document.querySelector<HTMLElement>('[data-ui-input-otp-segments]'))
    const segments = [...document.querySelectorAll<HTMLButtonElement>('[data-ui-input-otp-segment]')]

    expect(root.classList.contains('ui-input-otp-field')).toBe(true)
    expect(root.dataset.uiBound).toBe('true')
    expect(root.dataset.uiInputOtpLength).toBe('4')
    expect(input.classList.contains('ui-input-otp__native')).toBe(true)
    expect(input.dataset.uiEnhanced).toBe('true')
    expect(input.name).toBe('code')
    expect(input.value).toBe('123')
    expect(segmentsRoot.hidden).toBe(false)
    expect(segments).toHaveLength(4)
    expect(segments[0]?.textContent).toBe('1')
    expect(segments[3]?.textContent).toBe('\u00a0')

    const paste = new Event('paste', { bubbles: true, cancelable: true })

    Object.defineProperty(paste, 'clipboardData', {
      configurable: true,
      value: { getData: () => '98x7' }
    })

    input.dispatchEvent(paste)

    expect(input.value).toBe('987')
    expect(segments[0]?.textContent).toBe('9')
    expect(segments[2]?.textContent).toBe('7')
  })

  it.each([{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { isComposing: true }])(
    'input OTP ignores modified or composing keydown %o',
    options => {
      document.body.innerHTML = '<lumen-input-otp length="4" value="123"></lumen-input-otp>'
      enhanceLumenInputOTPs(document)
      const input = requireValue(document.querySelector<HTMLInputElement>('[data-ui-input-otp-native]'))
      input.focus()
      input.setSelectionRange(2, 2)

      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft', ...options })
      input.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(false)
      expect(input.selectionStart).toBe(2)
    }
  )

  it('input OTP ignores canceled keydown events', () => {
    document.body.innerHTML = '<lumen-input-otp length="4" value="123"></lumen-input-otp>'
    enhanceLumenInputOTPs(document)
    const input = requireValue(document.querySelector<HTMLInputElement>('[data-ui-input-otp-native]'))
    input.focus()
    input.setSelectionRange(2, 2)
    input.addEventListener(
      'keydown',
      event => {
        event.preventDefault()
      },
      { capture: true }
    )

    input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' }))
    expect(input.selectionStart).toBe(2)
  })

  it('resizable panes get handles and keyboard resizing', () => {
    document.body.innerHTML = `
      <lumen-resizable data-ui-resizable-default-sizes="25,75">
        <aside id="nav">Navigation</aside>
        <main id="editor">Editor</main>
      </lumen-resizable>
    `

    enhanceLumenResizable(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-resizable'))
    const nav = requireValue(document.querySelector<HTMLElement>('#nav'))
    const editor = requireValue(document.querySelector<HTMLElement>('#editor'))
    const handle = requireValue(document.querySelector<HTMLElement>('[data-ui-resizable-handle]'))

    expect(root.dataset.uiResizableEnhanced).toBe('true')
    expect(nav.dataset.uiResizablePanel).toBe('')
    expect(editor.dataset.uiResizablePanel).toBe('')
    expect(nav.style.getPropertyValue('--ui-resizable-size')).toBe('25%')
    expect(editor.style.getPropertyValue('--ui-resizable-size')).toBe('75%')
    expect(handle.getAttribute('role')).toBe('separator')
    expect(handle.getAttribute('aria-valuenow')).toBe('25')

    press(handle, 'ArrowRight')

    expect(nav.style.getPropertyValue('--ui-resizable-size')).toBe('27%')
    expect(editor.style.getPropertyValue('--ui-resizable-size')).toBe('73%')

    press(handle, 'ArrowRight', { shiftKey: true })

    expect(nav.style.getPropertyValue('--ui-resizable-size')).toBe('37%')
    expect(editor.style.getPropertyValue('--ui-resizable-size')).toBe('63%')

    for (const options of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { isComposing: true }]) {
      const ignored = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft', ...options })
      handle.dispatchEvent(ignored)
      expect(ignored.defaultPrevented).toBe(false)
      expect(nav.style.getPropertyValue('--ui-resizable-size')).toBe('37%')
    }

    handle.addEventListener(
      'keydown',
      event => {
        event.preventDefault()
      },
      { capture: true, once: true }
    )
    handle.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' }))
    expect(nav.style.getPropertyValue('--ui-resizable-size')).toBe('37%')
  })

  it('calendar creates a selectable date grid', () => {
    document.body.innerHTML = `
      <lumen-calendar month="2026-07" name="delivery" value="2026-07-10"></lumen-calendar>
    `

    enhanceLumenCalendars(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-calendar'))
    const input = requireValue(document.querySelector<HTMLInputElement>('[data-ui-calendar-input]'))
    const label = requireValue(document.querySelector<HTMLElement>('[data-ui-calendar-label]'))
    const selected = requireValue(document.querySelector<HTMLElement>('[data-ui-calendar-day][data-date="2026-07-10"]'))
    const nextDate = requireValue(document.querySelector<HTMLElement>('[data-ui-calendar-day][data-date="2026-07-15"]'))

    expect(root.dataset.uiBound).toBe('true')
    expect(root.dataset.uiCalendarMonth).toBe('2026-07')
    expect(input.name).toBe('delivery')
    expect(input.value).toBe('2026-07-10')
    expect(label.textContent).toBe('July 2026')
    expect(selected.dataset.selected).toBe('true')

    nextDate.click()

    expect(input.value).toBe('2026-07-15')
    expect(root.dataset.uiCalendarValue).toBe('2026-07-15')
  })

  it('data table selects rows, submits values, and sorts columns', () => {
    const selectionEvents: string[][] = []

    document.body.innerHTML = `
      <form id="orders-form">
        <lumen-data-table selectable name="orders">
          <table>
            <thead>
              <tr>
                <th data-ui-datatable-sortable="true">Name</th>
                <th data-ui-datatable-sortable="true" data-ui-datatable-sort-type="number">Count</th>
              </tr>
            </thead>
            <tbody>
              <tr data-value="beta"><td>Beta</td><td data-sort-value="2">2</td></tr>
              <tr data-value="alpha"><td>Alpha</td><td data-sort-value="1">1</td></tr>
            </tbody>
          </table>
        </lumen-data-table>
      </form>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-data-table'))
    const form = requireValue(document.querySelector<HTMLFormElement>('#orders-form'))
    const rowChecks = [...document.querySelectorAll<HTMLInputElement>('[data-ui-datatable-row-select]')]
    const selectAll = requireValue(document.querySelector<HTMLInputElement>('[data-ui-datatable-select-all]'))
    const sortButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-ui-datatable-sort]')]

    root.addEventListener('ui:data-table-selection-change', event => {
      selectionEvents.push((event as CustomEvent<{ values: string[] }>).detail.values)
    })

    expect(rowChecks).toHaveLength(2)
    expect(selectAll.checked).toBe(false)
    expect(root.getAttribute('data-ui-datatable')).toBe('')

    rowChecks[1]?.click()

    expect(selectionEvents).toEqual([['alpha']])
    expect(rowChecks[1]?.closest('tr')?.dataset.state).toBe('selected')
    expect(new FormData(form).getAll('orders')).toEqual(['alpha'])

    selectAll.click()

    expect(selectAll.checked).toBe(true)
    expect(new FormData(form).getAll('orders')).toEqual(['beta', 'alpha'])

    sortButtons[1]?.click()

    expect(root.dataset.uiDatatableSortDirection).toBe('ascending')
    expect(document.querySelector<HTMLTableSectionElement>('tbody')?.rows[0]?.dataset.value).toBe('alpha')

    sortButtons[1]?.click()

    expect(root.dataset.uiDatatableSortDirection).toBe('descending')
    expect(document.querySelector<HTMLTableSectionElement>('tbody')?.rows[0]?.dataset.value).toBe('beta')
  })

  it('virtual list emits visible ranges and hides offscreen items', () => {
    const ranges: { endIndex: number; startIndex: number }[] = []
    const root = document.createElement('lumen-virtual-list')

    root.setAttribute('data-ui-item-size', '44')
    root.setAttribute('data-ui-overscan', '0')

    Object.defineProperty(root, 'clientHeight', {
      configurable: true,
      value: 88
    })

    for (const label of ['One', 'Two', 'Three', 'Four', 'Five', 'Six']) {
      const item = document.createElement('div')

      item.textContent = label

      root.append(item)
    }

    root.addEventListener('ui:virtual-list-range', event => {
      ranges.push((event as CustomEvent<{ endIndex: number; startIndex: number }>).detail)
    })

    document.body.append(root)

    expect(ranges[0]).toEqual({ endIndex: 1, startIndex: 0 })
    expect(root.children[4]?.hasAttribute('hidden')).toBe(true)

    root.scrollTop = 88
    root.dispatchEvent(new Event('scroll'))

    expect(ranges.at(-1)).toEqual({ endIndex: 3, startIndex: 2 })
    expect(root.children[1]?.hasAttribute('hidden')).toBe(true)
    expect(root.children[3]?.hasAttribute('hidden')).toBe(false)
  })

  it('virtual list refreshes changed rows and restores state on reconnect', async () => {
    const root = document.createElement('lumen-virtual-list')
    const rows = Array.from({ length: 10 }, () => document.createElement('div'))

    root.setAttribute('item-size', '40')
    root.setAttribute('overscan', '0')
    Object.defineProperty(root, 'clientHeight', { configurable: true, value: 80 })
    root.append(...rows)
    document.body.append(root)
    root.scrollTop = 320
    root.dispatchEvent(new Event('scroll'))
    expect(root.dataset.uiRangeEnd).toBe('9')
    for (const row of rows.slice(2)) row.remove()
    await Promise.resolve()
    await Promise.resolve()
    expect(root.scrollTop).toBe(0)
    expect(root.dataset.uiRangeEnd).toBe('1')
    root.remove()
    expect(root.children).toHaveLength(2)
    expect(rows[0]?.hidden).toBe(false)
    document.body.append(root)
    expect(root.querySelectorAll('[data-ui-virtual-list-spacer]')).toHaveLength(2)
  })

  it('external rich-text engines own canceled command requests without browser fallback', () => {
    const fallback = vi.fn(() => true)

    Object.defineProperty(document, 'execCommand', { configurable: true, value: fallback })
    const root = document.createElement('lumen-rich-text-editor')

    root.dataset.uiEditorNativeState = 'false'
    root.innerHTML =
      '<button data-ui-editor-command="bold" aria-pressed="true">Bold</button><div contenteditable="true">Draft</div>'
    const completion = vi.fn()

    root.addEventListener('ui:editor-command-request', event => {
      const request = event as CustomEvent<{ command: string; executed: boolean }>

      request.preventDefault()
      request.detail.executed = true
    })
    root.addEventListener('ui:editor-command', completion)
    document.body.append(root)
    enhanceLumenRichTextEditors(document)
    root.querySelector('button')?.click()
    expect(fallback).not.toHaveBeenCalled()
    expect(completion).toHaveBeenCalledOnce()
    expect(root.querySelector('button')?.getAttribute('aria-pressed')).toBe('true')
    Reflect.deleteProperty(document, 'execCommand')
  })

  it('theme builder applies tokens and emits export events', () => {
    const writeText = vi.fn(() => Promise.resolve())
    const exports: { format: string; value: string }[] = []

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    })

    document.body.innerHTML = `
      <div id="theme-preview"></div>
      <lumen-theme-builder data-ui-theme-target="#theme-preview">
        <button data-ui-theme-preset="glass" type="button">Glass</button>
        <button data-ui-theme-preset="custom" type="button">Custom</button>
        <input data-ui-theme-brand-hue type="range" max="360" value="264" />
        <input data-ui-theme-accent-hue type="range" max="360" value="54" />
        <button data-ui-theme-export-format="tokens" type="button">Tokens</button>
        <button data-ui-theme-export type="button">Copy</button>
        <lumen-textarea data-ui-theme-output aria-label="Theme CSS"></lumen-textarea>
      </lumen-theme-builder>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-theme-builder'))
    const preview = requireValue(document.querySelector<HTMLElement>('#theme-preview'))
    const hue = requireValue(document.querySelector<HTMLInputElement>('[data-ui-theme-brand-hue]'))
    const format = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-theme-export-format]'))
    const exportButton = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-theme-export]'))
    const output = requireValue(document.querySelector<HTMLTextAreaElement>('[data-ui-theme-output] textarea'))

    root.addEventListener('ui:theme-export', event => {
      exports.push((event as CustomEvent<{ format: string; value: string }>).detail)
    })

    expect(preview.style.getPropertyValue('--brand')).toBe('264 85% 53%')
    expect(root.querySelector('[data-ui-theme-preset="custom"]')?.getAttribute('aria-pressed')).toBe('true')
    root.querySelector<HTMLButtonElement>('[data-ui-theme-preset="glass"]')?.click()
    expect(preview.style.getPropertyValue('--brand')).toBe('250 72% 52%')
    // Glass scales the 10px v6 medium corner by 1.4.
    expect(preview.style.getPropertyValue('--ui-radius')).toBe('0.875rem')
    expect(output.value).toContain('--ui-radius: 0.875rem;')
    expect(output.value).toContain('--ui-space-lg: 1rem;')
    root.querySelector<HTMLButtonElement>('[data-ui-theme-preset="custom"]')?.click()
    expect(preview.style.getPropertyValue('--brand')).toBe('264 85% 53%')
    expect(output.value).toContain('color-scheme: light;')

    hue.value = '260'
    hue.dispatchEvent(new Event('input'))

    expect(preview.style.getPropertyValue('--brand')).toBe('260 85% 53%')

    format.click()
    expect(output.value).toContain('"$type": "color"')

    exportButton.click()

    expect(exports).toHaveLength(1)
    expect(exports[0]?.format).toBe('tokens')
    expect(writeText).toHaveBeenCalledWith(output.value)
  })

  it('theme builder reads the brand hue only from data-ui-theme-brand-hue', () => {
    document.body.innerHTML = `
      <div id="hue-preview"></div>
      <lumen-theme-builder data-ui-theme-target="#hue-preview" data-ui-theme-brand-hue="200">
        <input data-ui-theme-hue type="range" max="360" value="40" />
      </lumen-theme-builder>
    `

    const preview = requireValue(document.querySelector<HTMLElement>('#hue-preview'))

    expect(preview.style.getPropertyValue('--brand')).toMatch(/^200 /u)
  })

  it.each(['missing', 'rejected', 'throwing'] as const)(
    'theme builder still dispatches ui:theme-export when clipboard is %s',
    mode => {
      if (mode === 'missing') {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: undefined
        })
      } else if (mode === 'rejected') {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: vi.fn(() => Promise.reject(new Error('Clipboard denied')))
          }
        })
      } else {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: vi.fn(() => {
              throw new Error('Clipboard blocked')
            })
          }
        })
      }

      document.body.innerHTML = `
        <lumen-theme-builder>
          <input data-ui-theme-brand-hue type="range" max="360" value="264" />
          <button data-ui-theme-export type="button">Copy</button>
          <textarea data-ui-theme-output></textarea>
        </lumen-theme-builder>
      `

      const root = requireValue(document.querySelector<HTMLElement>('lumen-theme-builder'))
      const exportButton = requireValue(root.querySelector<HTMLButtonElement>('[data-ui-theme-export]'))
      const exports: { format: string; value: string }[] = []

      root.addEventListener('ui:theme-export', event => {
        exports.push((event as CustomEvent<{ format: string; value: string }>).detail)
      })

      expect(() => {
        exportButton.click()
      }).not.toThrow()

      expect(exports).toHaveLength(1)
      expect(exports[0]?.format).toBe('css')
      expect(exports[0]?.value).toContain('--brand:')
    }
  )

  it('rich text editor controls execute commands and emit events', () => {
    const execCommand = vi.fn(() => true)
    const commands: string[] = []
    const changes: string[] = []

    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: execCommand
    })

    document.body.innerHTML = `
      <lumen-rich-text-editor>
        <button data-ui-editor-command="bold" type="button">Bold</button>
        <button data-ui-editor-command="formatBlock" data-ui-editor-value="h2" type="button">Heading</button>
        <div contenteditable="true"><p>Draft</p></div>
      </lumen-rich-text-editor>
    `

    enhanceLumenRichTextEditors(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-rich-text-editor'))
    const button = requireValue(document.querySelector<HTMLButtonElement>('[data-ui-editor-command]'))

    root.addEventListener('ui:editor-command', event => {
      commands.push((event as CustomEvent<{ command: string }>).detail.command)
    })
    root.addEventListener('ui:editor-change', event => {
      changes.push((event as CustomEvent<{ html: string }>).detail.html)
    })

    button.click()
    document.querySelector<HTMLButtonElement>('[data-ui-editor-value]')?.click()
    document.querySelector<HTMLElement>('[contenteditable]')?.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        ctrlKey: true,
        key: 'i'
      })
    )

    expect(execCommand).toHaveBeenCalledWith('bold')
    expect(execCommand).toHaveBeenCalledWith('formatBlock', false, 'h2')
    expect(execCommand).toHaveBeenCalledWith('italic')
    expect(commands).toEqual(['bold', 'formatBlock', 'italic'])
    expect(changes.at(-1)).toBe('<p>Draft</p>')
    expect(root.dataset.uiEditorBound).toBe('true')
    expect(button.dataset.uiEditorCommandBound).toBe('true')
  })

  it('schedule slots accept dropped events and emit changes', () => {
    const changes: unknown[] = []
    const transferData: Record<string, string> = {}
    const dataTransfer = {
      getData: vi.fn((type: string) => transferData[type] ?? ''),
      setData: vi.fn((type: string, value: string) => {
        transferData[type] = value
      })
    }

    document.body.innerHTML = `
      <lumen-schedule>
        <section data-ui-schedule-slot="monday">
          <article id="schedule-planning" data-ui-draggable="true" data-ui-schedule-event>Planning</article>
        </section>
        <section data-ui-schedule-slot="friday"></section>
      </lumen-schedule>
    `

    enhanceLumenSchedules(document)

    const root = requireValue(document.querySelector<HTMLElement>('lumen-schedule'))
    const planning = requireValue(document.querySelector<HTMLElement>('#schedule-planning'))
    const monday = requireValue(document.querySelector<HTMLElement>('[data-ui-schedule-slot="monday"]'))
    const friday = requireValue(document.querySelector<HTMLElement>('[data-ui-schedule-slot="friday"]'))

    root.addEventListener('ui:schedule-change', event => {
      changes.push((event as CustomEvent<{ eventId: string; slot: string }>).detail)
    })

    planning.dispatchEvent(createDragEvent('dragstart', dataTransfer))

    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'schedule-planning')
    expect(root.dataset.uiDragging).toBe('true')
    expect(planning.draggable).toBe(true)

    const dragOverPrevented = !friday.dispatchEvent(createDragEvent('dragover', dataTransfer))

    expect(dragOverPrevented).toBe(true)
    expect(friday.dataset.state).toBe('drag-over')

    friday.dispatchEvent(createDragEvent('drop', dataTransfer))

    expect(friday.dataset.state).toBeUndefined()
    expect(friday.contains(planning)).toBe(true)
    expect(monday.contains(planning)).toBe(false)
    expect(changes).toEqual([{ eventId: 'schedule-planning', slot: 'friday' }])

    planning.dispatchEvent(createDragEvent('dragend', dataTransfer))

    expect(root.dataset.uiDragging).toBeUndefined()
  })

  it('context menu triggers open, focus, and close menus', () => {
    document.body.innerHTML = `
      <button data-ui-context-menu-trigger="project-menu" id="project-trigger">Project</button>
      <lumen-context-menu id="project-menu">
        <button role="menuitem" type="button">Duplicate</button>
        <button role="menuitem" type="button">Delete</button>
      </lumen-context-menu>
    `

    enhanceLumenContextMenus(document)

    const trigger = requireValue(document.querySelector<HTMLButtonElement>('#project-trigger'))
    const menu = requireValue(document.querySelector<HTMLElement>('#project-menu'))
    const firstItem = requireValue(document.querySelector<HTMLButtonElement>('[role="menuitem"]'))

    expect(menu.hidden).toBe(true)
    expect(menu.dataset.state).toBe('closed')

    const contextMenuPrevented = !trigger.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 24,
        clientY: 32
      })
    )

    expect(contextMenuPrevented).toBe(true)
    expect(menu.hidden).toBe(false)
    expect(menu.dataset.state).toBe('open')
    expect(menu.style.position).toBe('fixed')

    firstItem.click()

    expect(menu.hidden).toBe(true)
    expect(menu.dataset.state).toBe('closed')

    press(trigger, 'F10', { shiftKey: true })

    expect(menu.hidden).toBe(false)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    expect(menu.hidden).toBe(true)
  })

  it.each([
    ['ArrowUp', 'Delete'],
    ['ArrowDown', 'Duplicate'],
    ['Home', 'Duplicate'],
    ['End', 'Delete']
  ])('context menu %s enters the expected item from its container', (key, label) => {
    document.body.innerHTML = `
      <button data-ui-context-menu-trigger="project-menu" id="project-trigger">Project</button>
      <lumen-context-menu id="project-menu" tabindex="-1">
        <button role="menuitem" type="button">Duplicate</button>
        <button role="menuitem" type="button">Delete</button>
      </lumen-context-menu>
    `
    enhanceLumenContextMenus(document)
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('#project-trigger'))
    const menu = requireValue(document.querySelector<HTMLElement>('#project-menu'))

    press(trigger, 'F10', { shiftKey: true })
    menu.focus()
    expect(document.activeElement).toBe(menu)
    press(menu, key)
    expect(document.activeElement?.textContent).toBe(label)
    expect(menu.hidden).toBe(false)
  })

  it('context menu tracks shared invoker for Escape, handles SVG and disabled items, and respects canceled/disabled triggers', () => {
    document.body.innerHTML = `
      <button data-ui-context-menu-trigger="shared-menu" id="first-trigger">First</button>
      <button data-ui-context-menu-trigger="shared-menu" id="second-trigger">Second</button>
      <lumen-context-menu id="shared-menu">
        <button id="svg-item" role="menuitem" type="button"><svg><path /></svg>Edit</button>
        <button id="disabled-item" role="menuitem" type="button" aria-disabled="true">Disabled</button>
      </lumen-context-menu>
      <input id="destination" />
    `

    enhanceLumenContextMenus(document)

    const first = requireValue(document.querySelector<HTMLButtonElement>('#first-trigger'))
    const second = requireValue(document.querySelector<HTMLButtonElement>('#second-trigger'))
    const menu = requireValue(document.querySelector<HTMLElement>('#shared-menu'))
    const svgItem = requireValue(document.querySelector<HTMLButtonElement>('#svg-item'))
    const disabledItem = requireValue(document.querySelector<HTMLButtonElement>('#disabled-item'))
    const destination = requireValue(document.querySelector<HTMLInputElement>('#destination'))
    const path = requireValue(svgItem.querySelector('path'))

    // Disabled and canceled triggers must not open
    first.setAttribute('aria-disabled', 'true')
    first.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    press(first, 'F10', { shiftKey: true })
    expect(menu.hidden).toBe(true)
    first.removeAttribute('aria-disabled')

    const altF10 = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'F10',
      shiftKey: true,
      altKey: true
    })
    second.dispatchEvent(altF10)
    expect(altF10.defaultPrevented).toBe(false)
    expect(menu.hidden).toBe(true)

    second.addEventListener(
      'contextmenu',
      event => {
        event.preventDefault()
      },
      { capture: true, once: true }
    )
    second.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    expect(menu.hidden).toBe(true)

    // Open from first then second; Escape returns to actual invoker (second)
    press(first, 'ContextMenu')
    press(svgItem, 'Escape')
    expect(document.activeElement).toBe(first)

    press(second, 'F10', { shiftKey: true })
    expect(menu.hidden).toBe(false)
    expect(document.activeElement).toBe(svgItem)

    // ARIA-disabled item retains keyboard discoverability and prevents default without closing
    press(svgItem, 'ArrowDown')
    expect(document.activeElement).toBe(disabledItem)
    const disabledClick = new MouseEvent('click', { bubbles: true, cancelable: true })
    disabledItem.dispatchEvent(disabledClick)
    expect(disabledClick.defaultPrevented).toBe(true)
    expect(menu.hidden).toBe(false)

    // Escape returns focus to actual invoker (second)
    press(disabledItem, 'Escape')
    expect(menu.hidden).toBe(true)
    expect(document.activeElement).toBe(second)

    // Canceled click on item stays open; SVG descendant click closes menu and restores invoker focus
    press(second, 'ContextMenu')
    const altEscape = new KeyboardEvent('keydown', { altKey: true, bubbles: true, cancelable: true, key: 'Escape' })
    svgItem.dispatchEvent(altEscape)
    expect(altEscape.defaultPrevented).toBe(false)
    expect(menu.hidden).toBe(false)

    svgItem.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    svgItem.click()
    expect(menu.hidden).toBe(false)

    path.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(menu.hidden).toBe(true)
    expect(document.activeElement).toBe(second)

    // Consumer-moved focus during item click is preserved
    press(second, 'ContextMenu')
    svgItem.addEventListener(
      'click',
      () => {
        destination.focus()
      },
      { once: true }
    )
    path.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(menu.hidden).toBe(true)
    expect(document.activeElement).toBe(destination)
  })

  it('tooltip wires aria-describedby and dismisses with Escape', () => {
    vi.useFakeTimers()

    document.body.innerHTML = `
      <lumen-tooltip>
        <button id="tip-trigger" data-ui-tooltip-trigger>Help</button>
        <span role="tooltip">Helpful text</span>
      </lumen-tooltip>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-tooltip'))
    const trigger = requireValue(document.querySelector<HTMLButtonElement>('#tip-trigger'))
    const tip = requireValue(document.querySelector<HTMLElement>('[role="tooltip"]'))

    expect(trigger.getAttribute('aria-describedby')).toBe(tip.id)

    press(root, 'Escape')
    expect(tip.style.visibility).toBe('hidden')

    root.dispatchEvent(new Event('mouseenter'))
    vi.advanceTimersByTime(250)
    expect(tip.style.visibility).toBe('')
  })

  it('file upload tracks drag state, dropped files, and its live file summary', () => {
    document.body.innerHTML = `
      <lumen-file-upload>
        <input data-ui-file-upload-input type="file">
        <span data-ui-file-upload-files></span>
      </lumen-file-upload>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-file-upload'))
    const input = requireValue(root.querySelector<HTMLInputElement>('input'))
    const summary = requireValue(root.querySelector<HTMLElement>('[data-ui-file-upload-files]'))
    const file = new File(['hello'], 'hello.txt', { type: 'text/plain' })
    let selectedFiles: File[] = []

    Object.defineProperty(input, 'files', {
      configurable: true,
      get: () => selectedFiles,
      set: value => {
        selectedFiles = [...(value as FileList)]
      }
    })

    const dragOver = new Event('dragover', { bubbles: true, cancelable: true })

    expect(root.dispatchEvent(dragOver)).toBe(false)
    expect(root.dataset.state).toBe('drag-over')

    const drop = new Event('drop', { bubbles: true, cancelable: true })

    Object.defineProperty(drop, 'dataTransfer', { value: { files: [file] } })
    root.dispatchEvent(drop)

    expect(root.dataset.state).toBe('selected')
    expect(summary.textContent).toBe('hello.txt')
  })

  it('tour supports external and programmatic opening plus step navigation', () => {
    document.body.innerHTML = `
      <button data-ui-tour-open="#welcome-tour">Open</button>
      <div id="tour-target"></div>
      <lumen-tour id="welcome-tour" hidden>
        <div data-ui-tour-backdrop></div>
        <div data-ui-tour-popover>
          <section data-target="#tour-target" data-ui-tour-step>
            <button data-ui-tour-next>Next</button>
          </section>
          <section data-target="#tour-target" data-ui-tour-step hidden>
            <button data-ui-tour-close>Done</button>
          </section>
        </div>
      </lumen-tour>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-tour'))
    const steps = root.querySelectorAll<HTMLElement>('[data-ui-tour-step]')
    const lumenWindow = window as Window & {
      LumenTours?: Record<string, () => void>
    }

    document.querySelector<HTMLButtonElement>('[data-ui-tour-open]')?.click()
    expect(root.hidden).toBe(false)

    root.querySelector<HTMLButtonElement>('[data-ui-tour-next]')?.click()
    expect(steps[0]?.hidden).toBe(true)
    expect(steps[1]?.hidden).toBe(false)

    root.querySelector<HTMLButtonElement>('[data-ui-tour-close]')?.click()
    expect(root.hidden).toBe(true)

    lumenWindow.LumenTours?.['welcome-tour']?.()
    expect(root.hidden).toBe(false)
  })

  it.each([
    { height: 800, top: 0, padding: '', expected: '#first' },
    { height: 801, top: 0, padding: '', expected: '#first' },
    { height: 2000, top: 300, padding: '20%', expected: '#100%', targetId: '100%' },
    { height: 2000, top: 300, padding: '20%', expected: '#last' },
    { height: 2000, top: 1200, padding: '', expected: '#last' }
  ])(
    'anchor selects $expected at scroll position $top with padding $padding',
    ({ height, top, padding, expected, targetId = 'last' }) => {
      vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(height)
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
      vi.spyOn(document.documentElement, 'scrollTop', 'get').mockReturnValue(top)
      document.documentElement.style.scrollPaddingTop = padding
      document.body.innerHTML = '<h2 id="first">First</h2><h2 id="last">Last</h2>'
      for (const [index, heading] of [...document.querySelectorAll('h2')].entries()) {
        heading.style.scrollMarginTop = '40px'
        vi.spyOn(heading, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, index * 200, 100, 40))
      }
      const last = document.getElementById('last')
      if (last) last.id = targetId
      document.body.insertAdjacentHTML(
        'beforeend',
        `<lumen-anchor><a href="#invalid%g">Missing</a><a href="#first">First</a><a href="#${targetId}">Last</a></lumen-anchor>`
      )
      expect(document.querySelector('lumen-anchor [aria-current="location"]')?.getAttribute('href')).toBe(expected)
      document.documentElement.style.removeProperty('scroll-padding-top')
    }
  )

  it('anchor navigation synchronizes the accessible current link', async () => {
    document.body.innerHTML = `
      <section id="intro"></section>
      <section id="api"></section>
      <lumen-anchor>
        <a data-active="true" href="#intro">Intro</a>
        <a data-active="false" href="#api">API</a>
      </lumen-anchor>
    `

    const links = document.querySelectorAll<HTMLAnchorElement>('lumen-anchor a')

    links[1]?.click()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(links[0]?.dataset.active).toBe('false')
    expect(links[0]?.hasAttribute('aria-current')).toBe(false)
    expect(links[1]?.dataset.active).toBe('true')
    expect(links[1]?.getAttribute('aria-current')).toBe('location')
  })

  it('transfer moves checked items and emits the moved values', () => {
    document.body.innerHTML = `
      <lumen-transfer>
        <ul data-side="source" data-ui-transfer-list>
          <li class="ui-transfer__item"><input checked data-ui-transfer-item value="alpha"></li>
        </ul>
        <button data-ui-transfer-move="target">Move right</button>
        <ul data-side="target" data-ui-transfer-list></ul>
      </lumen-transfer>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-transfer'))
    const events: CustomEvent<unknown>[] = []

    root.addEventListener('ui:transfer-change', event => {
      events.push(event as CustomEvent<unknown>)
    })
    root.querySelector<HTMLButtonElement>('[data-ui-transfer-move]')?.click()

    expect(root.querySelector('[data-side="source"] .ui-transfer__item')).toBeNull()
    expect(root.querySelector('[data-side="target"] .ui-transfer__item')).not.toBeNull()
    expect(events[0]?.detail).toEqual({
      from: 'source',
      to: 'target',
      values: ['alpha']
    })
  })

  it('transfer shows each authored empty message only while its list has no items', () => {
    document.body.innerHTML = `
      <lumen-transfer>
        <div class="ui-transfer__panel">
          <p class="ui-transfer__title" id="source-title">People</p>
          <ul aria-labelledby="source-title" data-side="source" data-ui-transfer-list>
            <li class="ui-transfer__item"><input data-ui-transfer-item value="alpha"></li>
          </ul>
          <p class="ui-transfer__empty" data-ui-transfer-empty="source">Nothing to show</p>
        </div>
        <button data-ui-transfer-move="target">Move right</button>
        <button data-ui-transfer-move="source">Move left</button>
        <div class="ui-transfer__panel">
          <p class="ui-transfer__title" id="target-title">Team</p>
          <ul aria-labelledby="target-title" data-side="target" data-ui-transfer-list></ul>
          <p class="ui-transfer__empty" data-ui-transfer-empty="target" hidden>Nothing to show</p>
        </div>
      </lumen-transfer>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-transfer'))
    const checkbox = requireValue(root.querySelector<HTMLInputElement>('[data-ui-transfer-item]'))
    const sourceEmpty = requireValue(root.querySelector<HTMLElement>('[data-ui-transfer-empty="source"]'))
    const targetEmpty = requireValue(root.querySelector<HTMLElement>('[data-ui-transfer-empty="target"]'))

    // Connecting corrects the authored state: the source has an item, the target has none.
    expect(sourceEmpty.hidden).toBe(true)
    expect(targetEmpty.hidden).toBe(false)

    checkbox.checked = true
    root.querySelector<HTMLButtonElement>('[data-ui-transfer-move="target"]')?.click()

    expect(sourceEmpty.hidden).toBe(false)
    expect(targetEmpty.hidden).toBe(true)

    checkbox.checked = true
    root.querySelector<HTMLButtonElement>('[data-ui-transfer-move="source"]')?.click()

    expect(sourceEmpty.hidden).toBe(true)
    expect(targetEmpty.hidden).toBe(false)
  })

  it('transfer follows items that application code adds or removes', async () => {
    document.body.innerHTML = `
      <lumen-transfer>
        <ul data-side="source" data-ui-transfer-list>
          <li class="ui-transfer__item"><input data-ui-transfer-item value="alpha"></li>
        </ul>
        <p class="ui-transfer__empty" data-ui-transfer-empty="source" hidden>Nothing to show</p>
        <ul data-side="target" data-ui-transfer-list></ul>
        <p class="ui-transfer__empty" data-ui-transfer-empty="target">Nothing to show</p>
      </lumen-transfer>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-transfer'))
    const settle = () =>
      new Promise(resolve => {
        setTimeout(resolve, 0)
      })

    root.querySelector('[data-side="source"]')?.replaceChildren()
    root
      .querySelector('[data-side="target"]')
      ?.insertAdjacentHTML('beforeend', '<li class="ui-transfer__item"><input data-ui-transfer-item value="beta"></li>')
    await settle()

    expect(root.querySelector<HTMLElement>('[data-ui-transfer-empty="source"]')?.hidden).toBe(false)
    expect(root.querySelector<HTMLElement>('[data-ui-transfer-empty="target"]')?.hidden).toBe(true)
  })

  it('mentions filters suggestions and inserts the selected value at the caret', () => {
    document.body.innerHTML = `
      <lumen-mentions data-ui-mentions-trigger="@">
        <textarea data-ui-mentions-input></textarea>
        <ul data-ui-mentions-list hidden>
          <li><button data-ui-mentions-option data-value="alice">Alice</button></li>
          <li><button data-ui-mentions-option data-value="bob">Bob</button></li>
        </ul>
      </lumen-mentions>
    `

    const input = requireValue(document.querySelector<HTMLTextAreaElement>('[data-ui-mentions-input]'))
    const list = requireValue(document.querySelector<HTMLElement>('[data-ui-mentions-list]'))
    const options = list.querySelectorAll<HTMLButtonElement>('[data-ui-mentions-option]')

    input.value = 'Hello @al'
    input.setSelectionRange(input.value.length, input.value.length)
    input.dispatchEvent(new Event('input', { bubbles: true }))

    expect(list.hidden).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.getAttribute('aria-controls')).toBe(list.id)
    expect(input.getAttribute('aria-label')).toBe('Mentions')
    expect(options[0]?.hidden).toBe(false)
    expect(options[1]?.hidden).toBe(true)
    expect(options[0]?.tabIndex).toBe(-1)
    expect(options[1]?.tabIndex).toBe(-1)

    input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }))

    expect(input.value).toBe('Hello @alice ')
    expect(list.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')
  })

  it('cascader reveals child columns and commits a leaf selection', () => {
    document.body.innerHTML = `
      <lumen-cascader>
        <button aria-expanded="false" data-ui-trigger>Choose</button>
        <div data-ui-panel hidden>
          <ol class="ui-cascader__column">
            <li>
              <button aria-selected="false" data-ui-cascader-next="#cities"
                data-ui-cascader-option data-value="country">Country</button>
            </li>
          </ol>
          <ol class="ui-cascader__column" hidden id="cities">
            <li>
              <button aria-selected="false" data-label="Bogotá"
                data-ui-cascader-option data-value="bogota">Bogotá</button>
            </li>
          </ol>
        </div>
        <span data-ui-cascader-value>Select</span>
        <input data-ui-cascader-input>
      </lumen-cascader>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-cascader'))
    const trigger = requireValue(root.querySelector<HTMLButtonElement>('[data-ui-trigger]'))
    const columns = root.querySelectorAll<HTMLElement>('.ui-cascader__column')
    const options = root.querySelectorAll<HTMLButtonElement>('[data-ui-cascader-option]')
    const events: CustomEvent<unknown>[] = []

    root.addEventListener('ui:cascader-change', event => {
      events.push(event as CustomEvent<unknown>)
    })

    trigger.click()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    options[0]?.focus()
    press(requireValue(options[0]), 'ArrowRight')
    expect(columns[1]?.hidden).toBe(false)
    expect(document.activeElement).toBe(options[1])

    options[1]?.click()
    expect(root.querySelector<HTMLInputElement>('[data-ui-cascader-input]')?.value).toBe('bogota')
    expect(root.querySelector('[data-ui-cascader-value]')?.textContent).toBe('Bogotá')
    expect(events[0]?.detail).toEqual({ value: 'bogota' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('tree select commits a value, closes its panel, and emits change', () => {
    document.body.innerHTML = `
      <lumen-tree-select>
        <button aria-expanded="false" data-ui-trigger>Choose</button>
        <div data-ui-panel hidden>
          <button data-value="docs" role="treeitem">Documentation</button>
        </div>
        <span data-ui-tree-select-value>Select</span>
        <input data-ui-tree-select-input>
      </lumen-tree-select>
    `

    const root = requireValue(document.querySelector<HTMLElement>('lumen-tree-select'))
    const trigger = requireValue(root.querySelector<HTMLButtonElement>('[data-ui-trigger]'))
    const events: CustomEvent<unknown>[] = []

    root.addEventListener('ui:tree-select-change', event => {
      events.push(event as CustomEvent<unknown>)
    })

    press(trigger, 'ArrowDown')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(root.querySelector('[data-value="docs"]'))

    root.querySelector<HTMLButtonElement>('[data-value="docs"]')?.click()

    expect(root.querySelector<HTMLInputElement>('[data-ui-tree-select-input]')?.value).toBe('docs')
    expect(root.querySelector('[data-ui-tree-select-value]')?.textContent).toBe('Documentation')
    expect(events[0]?.detail).toEqual({ value: 'docs' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('toast controller creates, updates, dismisses, limits stacks, and pauses duration', () => {
    vi.useFakeTimers()

    document.body.innerHTML =
      '<lumen-toast-viewport data-placement="top-right" data-ui-toast-max="2"></lumen-toast-viewport>'

    const actionEvents: CustomEvent<{ id: string; value?: unknown }>[] = []
    document.body.addEventListener('ui:toast-action', event => {
      actionEvents.push(event as CustomEvent<{ id: string; value?: unknown }>)
    })

    const firstId = LumenToast.create({
      duration: 1000,
      id: 'first',
      title: 'First'
    })
    const secondId = LumenToast.create({ id: 'second', title: 'Second' })
    const thirdId = LumenToast.create({
      action: { label: 'Undo', value: 'third-action' },
      id: 'third',
      title: 'Third',
      variant: 'success'
    })

    expect(firstId).toBe('first')
    expect(secondId).toBe('second')
    expect(thirdId).toBe('third')
    expect(document.querySelector<HTMLElement>('#first')?.dataset.state).toBe('closed')
    expect(document.querySelectorAll('[data-ui-toast]')).toHaveLength(3)

    vi.advanceTimersByTime(240)
    expect(document.querySelector('#first')).toBeNull()

    LumenToast.update('second', {
      description: 'Updated copy',
      duration: 500,
      variant: 'warning'
    })
    expect(document.querySelector<HTMLElement>('#second')?.dataset.description).toBe('Updated copy')
    expect(document.querySelector<HTMLElement>('#second')?.getAttribute('variant')).toBe('warning')

    document.querySelector<HTMLButtonElement>('#third .ui-toast__action')?.click()
    expect(actionEvents).toHaveLength(1)
    expect(actionEvents[0]?.detail).toEqual({
      id: 'third',
      value: 'third-action'
    })

    const second = requireValue(document.querySelector<HTMLElement>('#second'))
    second.dispatchEvent(new Event('mouseenter'))
    vi.advanceTimersByTime(500)
    expect(second.dataset.state).toBe('open')

    second.dispatchEvent(new Event('mouseleave'))
    vi.advanceTimersByTime(500)
    expect(second.dataset.state).toBe('closed')

    LumenToast.create({
      duration: Number.POSITIVE_INFINITY,
      id: 'fourth',
      title: 'Fourth'
    })
    document.dispatchEvent(new CustomEvent('ui:toast-dismiss', { detail: { id: 'fourth' } }))
    expect(document.querySelector<HTMLElement>('#fourth')?.dataset.state).toBe('closed')
  })

  it('toast viewport renders a named region landmark and keeps author label overrides', () => {
    document.body.innerHTML = `
      <lumen-toast-viewport id="default-viewport" data-placement="top-left"></lumen-toast-viewport>
      <lumen-toast-viewport id="custom-viewport" aria-label="Alerts" data-placement="top-right"></lumen-toast-viewport>
    `

    const defaultViewport = requireValue(document.querySelector<HTMLElement>('#default-viewport'))
    const customViewport = requireValue(document.querySelector<HTMLElement>('#custom-viewport'))

    expect(defaultViewport.getAttribute('role')).toBe('region')
    expect(defaultViewport.getAttribute('aria-label')).toBe('Notifications')
    expect(customViewport.getAttribute('role')).toBe('region')
    expect(customViewport.getAttribute('aria-label')).toBe('Alerts')

    document.body.innerHTML = ''
    LumenToast.create({ id: 'created', placement: 'bottom-center', title: 'Created' })

    const createdViewport = requireValue(
      document.querySelector<HTMLElement>('[data-ui-toast-viewport][data-placement="bottom-center"]')
    )

    expect(createdViewport.getAttribute('role')).toBe('region')
    expect(createdViewport.getAttribute('aria-label')).toBe('Notifications')
  })

  it('dropdown menu closes and restores trigger focus on enabled menuitem click and respects disabled triggers and items', () => {
    document.body.innerHTML = `
      <lumen-dropdown-menu>
        <button id="menu-trigger" data-ui-trigger aria-controls="menu-panel">Actions</button>
        <div id="menu-panel" role="menu" hidden>
          <button id="menu-enabled" role="menuitem">Rename</button>
          <button id="menu-disabled" role="menuitem" aria-disabled="true">Delete</button>
        </div>
      </lumen-dropdown-menu>
    `

    const trigger = requireValue(document.querySelector<HTMLButtonElement>('#menu-trigger'))
    const panel = requireValue(document.querySelector<HTMLElement>('#menu-panel'))
    const enabled = requireValue(document.querySelector<HTMLButtonElement>('#menu-enabled'))
    const disabled = requireValue(document.querySelector<HTMLButtonElement>('#menu-disabled'))

    trigger.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    trigger.click()
    expect(panel.hidden).toBe(true)

    trigger.addEventListener(
      'keydown',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    press(trigger, 'ArrowDown')
    expect(panel.hidden).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    trigger.setAttribute('aria-disabled', 'true')
    trigger.click()
    expect(panel.hidden).toBe(true)

    trigger.removeAttribute('aria-disabled')
    trigger.click()
    expect(panel.hidden).toBe(false)

    disabled.focus()
    disabled.click()
    expect(panel.hidden).toBe(false)

    enabled.focus()
    enabled.click()
    expect(panel.hidden).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })

  it('rating supports readonly attribute styling and bubbling change events, and toast supports glass variants', () => {
    const rating = document.createElement('lumen-rating')

    rating.innerHTML =
      '<button type="button" class="ui-rating__star">1</button><button type="button" class="ui-rating__star">2</button>'
    rating.setAttribute('readonly', '')
    document.body.append(rating)

    expect(rating.classList.contains('ui-rating--readonly')).toBe(true)

    const changes: { bubbles: boolean; value: number }[] = []

    document.body.addEventListener('change', event => {
      if (event instanceof CustomEvent) {
        changes.push({ bubbles: event.bubbles, value: (event.detail as { value: number }).value })
      }
    })

    rating.querySelectorAll<HTMLButtonElement>('.ui-rating__star')[1]?.click()
    expect(changes).toEqual([])

    rating.setAttribute('readonly', 'false')
    expect(rating.classList.contains('ui-rating--readonly')).toBe(false)

    rating.querySelectorAll<HTMLButtonElement>('.ui-rating__star')[1]?.click()
    expect(changes).toEqual([{ bubbles: true, value: 2 }])

    const toast = document.createElement('lumen-toast')

    toast.setAttribute('glass', 'subtle')
    document.body.append(toast)
    expect(toast.classList.contains('ui-toast--glass')).toBe(true)
    expect(toast.classList.contains('ui-glass-subtle')).toBe(true)

    toast.setAttribute('glass', 'strong')
    expect(toast.classList.contains('ui-toast--glass')).toBe(true)
    expect(toast.classList.contains('ui-glass-strong')).toBe(true)
  })
})
