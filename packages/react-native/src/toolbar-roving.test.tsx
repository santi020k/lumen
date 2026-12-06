// @vitest-environment jsdom
import { act, createElement, type ReactElement, type ReactNode, type Ref, StrictMode, useImperativeHandle } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LumenToolbar } from './utility-action-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface HostProps {
  [key: string]: unknown
  children?: ReactNode
  ref?: Ref<unknown>
}

interface DomState {
  root: HTMLElement | null
}

const native = vi.hoisted(() => {
  // React Native Web renders the toolbar's children as DOM nodes; the test builds that DOM itself.
  const dom: DomState = { root: null }

  return { dom, rtl: { value: false } }
})

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: HostProps): ReactElement => {
      useImperativeHandle(ref, () => (props.role === 'toolbar' ? native.dom.root : null))

      return createElement(name, props, children)
    }

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      isReduceMotionEnabled: () => Promise.resolve(false)
    },
    Animated: {
      Value: class {
        setValue(): void {
          // The toolbar tests never advance animation values.
        }
      },
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (value: number) => value },
    I18nManager: {
      get isRTL() {
        return native.rtl.value
      }
    },
    Platform: { OS: 'web', select: (spec: Record<string, unknown>) => spec.web ?? spec.default },
    Pressable: host('Pressable'),
    Text: host('Text'),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => ({}))

const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.dom.root = null
  native.rtl.value = false
  document.body.replaceChildren()
})

type ToolbarControls = Record<'bold' | 'clear' | 'italic' | 'link' | 'search' | 'underline', HTMLElement>

type KeyModifiers = Partial<Record<'altKey' | 'ctrlKey' | 'metaKey', boolean>>

const control = (
  tag: 'button' | 'input' | 'span',
  label: string,
  attributes: Readonly<Record<string, string>> = {}
): HTMLElement => {
  const element = document.createElement(tag)

  element.setAttribute('aria-label', label)

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  return element
}

/** Bold, a disabled Italic, a span button, an aria-disabled Underline, a search field and Clear. */
const mount = (direction?: 'rtl'): { controls: ToolbarControls; toolbar: () => TestInstance } => {
  const controls: ToolbarControls = {
    bold: control('button', 'Bold'),
    clear: control('button', 'Clear'),
    italic: control('button', 'Italic', { disabled: '' }),
    link: control('span', 'Link', { role: 'button' }),
    search: control('input', 'Search', { type: 'search' }),
    underline: control('button', 'Underline', { 'aria-disabled': 'true' })
  }

  const element = document.createElement('div')

  element.append(controls.bold, controls.italic, controls.link, controls.underline, controls.search, controls.clear)

  const host = document.createElement('div')

  if (direction) host.setAttribute('dir', direction)

  host.append(element)
  document.body.append(host)
  native.dom.root = element

  const root = createRoot()

  roots.push(root)

  act(() => {
    root.render(
      <StrictMode>
        <LumenToolbar label="Formatting" />
      </StrictMode>
    )
  })

  const toolbar = (): TestInstance => {
    const [match] = root.container.queryAll(node => node.type === 'View' && node.props.role === 'toolbar')

    if (!match) throw new Error('Missing toolbar')

    return match
  }

  return { controls, toolbar }
}

interface KeyResult {
  prevented: boolean
}

const press = (toolbar: TestInstance, target: HTMLElement, key: string, modifiers: KeyModifiers = {}): KeyResult => {
  const result: KeyResult = { prevented: false }
  const handler: unknown = toolbar.props.onKeyDown

  if (typeof handler !== 'function') throw new Error('Missing onKeyDown')

  const event = {
    defaultPrevented: false,
    nativeEvent: { altKey: false, code: '', ctrlKey: false, key, metaKey: false, ...modifiers },
    preventDefault: () => {
      result.prevented = true
    },
    target
  }

  act(() => {
    Reflect.apply(handler, undefined, [event])
  })

  return result
}

const tabStops = (controls: ToolbarControls): string[] =>
  Object.values(controls)
    .filter(element => element.getAttribute('tabindex') === '0')
    .map(element => element.getAttribute('aria-label') ?? '')

describe('LumenToolbar on the web', () => {
  it('keeps one tab stop on the first enabled control and moves it with focus', () => {
    const { controls } = mount()

    expect(tabStops(controls)).toEqual(['Bold'])
    expect(controls.clear.getAttribute('tabindex')).toBe('-1')
    // A text field isn't a toolbar control, so its tab order is left alone.
    expect(controls.search.hasAttribute('tabindex')).toBe(false)

    act(() => {
      controls.link.focus()
    })

    expect(tabStops(controls)).toEqual(['Link'])
  })

  it('moves with the arrow keys, Home and End, wrapping and skipping disabled controls', () => {
    const { controls, toolbar } = mount()

    expect(press(toolbar(), controls.bold, 'ArrowRight').prevented).toBe(true)
    expect(document.activeElement).toBe(controls.link)

    press(toolbar(), controls.link, 'ArrowDown')

    expect(document.activeElement).toBe(controls.clear)

    press(toolbar(), controls.clear, 'ArrowRight')

    expect(document.activeElement).toBe(controls.bold)

    press(toolbar(), controls.bold, 'ArrowLeft')

    expect(document.activeElement).toBe(controls.clear)

    press(toolbar(), controls.clear, 'ArrowUp')

    expect(document.activeElement).toBe(controls.link)

    press(toolbar(), controls.link, 'Home')

    expect(document.activeElement).toBe(controls.bold)

    press(toolbar(), controls.bold, 'End')

    expect(document.activeElement).toBe(controls.clear)
    expect(tabStops(controls)).toEqual(['Clear'])
  })

  it('ignores modified and unrelated keys', () => {
    const { controls, toolbar } = mount()

    act(() => {
      controls.bold.focus()
    })

    expect(press(toolbar(), controls.bold, 'ArrowRight', { ctrlKey: true }).prevented).toBe(false)
    expect(press(toolbar(), controls.bold, 'a').prevented).toBe(false)
    expect(document.activeElement).toBe(controls.bold)
  })

  it('swaps Left and Right in a right-to-left layout', () => {
    native.rtl.value = true

    const { controls, toolbar } = mount()

    press(toolbar(), controls.link, 'ArrowRight')

    expect(document.activeElement).toBe(controls.bold)

    press(toolbar(), controls.bold, 'ArrowLeft')

    expect(document.activeElement).toBe(controls.link)
  })

  it('reads a right-to-left direction from the page when the platform reports none', () => {
    const { controls, toolbar } = mount('rtl')

    press(toolbar(), controls.bold, 'ArrowLeft')

    expect(document.activeElement).toBe(controls.link)
  })

  it('leaves the arrow keys to a text field inside the toolbar', () => {
    const { controls, toolbar } = mount()

    act(() => {
      controls.search.focus()
    })

    expect(press(toolbar(), controls.search, 'ArrowLeft').prevented).toBe(false)
    expect(press(toolbar(), controls.search, 'Home').prevented).toBe(false)
    expect(document.activeElement).toBe(controls.search)
  })

  it('moves the tab stop off a control that becomes disabled', async () => {
    const { controls } = mount()

    act(() => {
      controls.link.focus()
    })

    expect(tabStops(controls)).toEqual(['Link'])

    await act(async () => {
      controls.link.setAttribute('aria-disabled', 'true')

      await Promise.resolve()
    })

    expect(tabStops(controls)).toEqual(['Bold'])
  })
})
