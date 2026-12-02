// @vitest-environment jsdom
import { act, type ReactNode, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Toggle, ToggleGroup } from './components.js'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const render = (node: ReactNode) => {
  act(() => {
    root.render(node)
  })
}

const getToggle = (): HTMLButtonElement => {
  const button = container.querySelector<HTMLButtonElement>('[data-ui-toggle]')

  if (!button) throw new Error('Missing toggle button')

  return button
}

const click = (target: HTMLButtonElement) => {
  act(() => {
    target.click()
  })
}

const ControlledToggle = ({ onChange }: { onChange: (pressed: boolean) => void }) => {
  const [pressed, setPressed] = useState(false)

  return (
    <Toggle
      onPressedChange={next => {
        onChange(next)
        setPressed(next)
      }}
      pressed={pressed}
    >
      Bold
    </Toggle>
  )
}

test('toggles uncontrolled pressed state on click and respects defaultPressed', () => {
  render(<Toggle>Bold</Toggle>)

  const button = getToggle()

  expect(button.getAttribute('aria-pressed')).toBe('false')
  expect(button.hasAttribute('data-ui-controlled')).toBe(false)

  click(button)
  expect(button.getAttribute('aria-pressed')).toBe('true')

  click(button)
  expect(button.getAttribute('aria-pressed')).toBe('false')

  render(
    <Toggle defaultPressed key="preset">
      Italic
    </Toggle>
  )

  const presetButton = getToggle()

  expect(presetButton.getAttribute('aria-pressed')).toBe('true')

  click(presetButton)
  expect(presetButton.getAttribute('aria-pressed')).toBe('false')
})

test('supports controlled pressed state without mutating until the parent updates', () => {
  const onPressedChange = vi.fn()

  render(
    <Toggle onPressedChange={onPressedChange} pressed={false}>
      Bold
    </Toggle>
  )

  const lockedButton = getToggle()

  expect(lockedButton.getAttribute('aria-pressed')).toBe('false')

  click(lockedButton)
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(lockedButton.getAttribute('aria-pressed')).toBe('false')

  const changes: boolean[] = []

  render(
    <ControlledToggle
      onChange={next => {
        changes.push(next)
      }}
    />
  )

  const controlledButton = getToggle()

  expect(controlledButton.getAttribute('aria-pressed')).toBe('false')

  click(controlledButton)
  expect(controlledButton.getAttribute('aria-pressed')).toBe('true')

  click(controlledButton)
  expect(controlledButton.getAttribute('aria-pressed')).toBe('false')
  expect(changes).toEqual([true, false])
})

test('keeps aria-pressed unchanged in controlled mode while emitting intent and callback', () => {
  const onPressedChange = vi.fn()
  const intent = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)
  render(
    <Toggle controlled onPressedChange={onPressedChange}>
      Bold
    </Toggle>
  )

  const button = getToggle()

  expect(button.getAttribute('data-ui-controlled')).toBe('true')
  expect(button.getAttribute('aria-pressed')).toBe('false')

  click(button)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: true } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(button.getAttribute('aria-pressed')).toBe('false')

  onPressedChange.mockClear()
  intent.mockClear()

  render(
    <Toggle controlled defaultPressed key="preset-controlled" onPressedChange={onPressedChange}>
      Italic
    </Toggle>
  )

  const presetButton = getToggle()

  expect(presetButton.getAttribute('aria-pressed')).toBe('true')

  click(presetButton)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: false } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(presetButton.getAttribute('aria-pressed')).toBe('true')
})

test('respects direct data-ui-controlled attributes without self-mutating pressed state', () => {
  const onPressedChange = vi.fn()
  const intent = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)
  render(
    <Toggle data-ui-controlled onPressedChange={onPressedChange}>
      Bold
    </Toggle>
  )

  const booleanAttrButton = getToggle()

  expect(booleanAttrButton.hasAttribute('data-ui-controlled')).toBe(true)
  expect(booleanAttrButton.getAttribute('aria-pressed')).toBe('false')

  click(booleanAttrButton)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: true } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(booleanAttrButton.getAttribute('aria-pressed')).toBe('false')

  onPressedChange.mockClear()
  intent.mockClear()

  render(
    <Toggle data-ui-controlled="" key="empty-controlled" onPressedChange={onPressedChange}>
      Italic
    </Toggle>
  )

  const emptyAttrButton = getToggle()

  expect(emptyAttrButton.hasAttribute('data-ui-controlled')).toBe(true)
  expect(emptyAttrButton.getAttribute('data-ui-controlled')).toBe('')
  expect(emptyAttrButton.getAttribute('aria-pressed')).toBe('false')

  click(emptyAttrButton)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: true } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(emptyAttrButton.getAttribute('aria-pressed')).toBe('false')
})

test('honors pressed over inherited aria-pressed and keeps inherited aria-pressed external', () => {
  const onPressedChange = vi.fn()
  const intent = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)
  render(
    <Toggle aria-pressed="true" onPressedChange={onPressedChange}>
      Bold
    </Toggle>
  )

  const trueButton = getToggle()

  expect(trueButton.getAttribute('aria-pressed')).toBe('true')

  click(trueButton)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: false } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(trueButton.getAttribute('aria-pressed')).toBe('true')

  onPressedChange.mockClear()
  intent.mockClear()

  render(
    <Toggle aria-pressed="mixed" key="mixed" onPressedChange={onPressedChange}>
      Select all
    </Toggle>
  )

  const mixedButton = getToggle()

  expect(mixedButton.getAttribute('aria-pressed')).toBe('mixed')

  click(mixedButton)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: true } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(mixedButton.getAttribute('aria-pressed')).toBe('mixed')

  onPressedChange.mockClear()
  intent.mockClear()

  render(
    <Toggle aria-pressed="true" key="precedence" onPressedChange={onPressedChange} pressed={false}>
      Precedence
    </Toggle>
  )

  const precedenceButton = getToggle()

  expect(precedenceButton.getAttribute('aria-pressed')).toBe('false')

  click(precedenceButton)
  expect(intent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: true } })
  )
  expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(precedenceButton.getAttribute('aria-pressed')).toBe('false')
})

test('dispatches bubbling cancelable ui:toggle-intent and honors preventDefault', () => {
  const onPressedChange = vi.fn()
  const intent = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)
  render(<Toggle onPressedChange={onPressedChange}>Bold</Toggle>)

  const button = getToggle()

  click(button)
  expect(intent).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: true } })
  )
  expect(onPressedChange).toHaveBeenNthCalledWith(1, true)
  expect(button.getAttribute('aria-pressed')).toBe('true')

  click(button)
  expect(intent).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ bubbles: true, cancelable: true, detail: { pressed: false } })
  )
  expect(onPressedChange).toHaveBeenNthCalledWith(2, false)
  expect(button.getAttribute('aria-pressed')).toBe('false')

  onPressedChange.mockClear()

  const cancelIntent = vi.fn((event: Event) => {
    event.preventDefault()
  })

  container.addEventListener('ui:toggle-intent', cancelIntent)

  click(button)
  expect(cancelIntent).toHaveBeenCalledOnce()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(button.getAttribute('aria-pressed')).toBe('false')
})

test('runs consumer onClick first and cancels activation when onClick calls preventDefault', () => {
  const order: string[] = []
  const recordIntent = () => {
    order.push('intent')
  }

  container.addEventListener('ui:toggle-intent', recordIntent)
  render(
    <Toggle
      onClick={() => {
        order.push('onClick')
      }}
      onPressedChange={() => {
        order.push('onPressedChange')
      }}
    >
      Bold
    </Toggle>
  )

  click(getToggle())
  expect(order).toEqual(['onClick', 'intent', 'onPressedChange'])
  expect(getToggle().getAttribute('aria-pressed')).toBe('true')

  container.removeEventListener('ui:toggle-intent', recordIntent)

  const intent = vi.fn()
  const onPressedChange = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)
  render(
    <Toggle
      key="canceled"
      onClick={event => {
        event.preventDefault()
      }}
      onPressedChange={onPressedChange}
    >
      Bold
    </Toggle>
  )

  click(getToggle())
  expect(intent).not.toHaveBeenCalled()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(getToggle().getAttribute('aria-pressed')).toBe('false')
})

test('blocks activation, intent events, and callbacks when disabled or aria-disabled', () => {
  const intent = vi.fn()
  const onPressedChange = vi.fn()

  container.addEventListener('ui:toggle-intent', intent)
  render(
    <Toggle disabled onPressedChange={onPressedChange}>
      Bold
    </Toggle>
  )

  const disabledButton = getToggle()

  click(disabledButton)
  act(() => {
    disabledButton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
  expect(intent).not.toHaveBeenCalled()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(disabledButton.getAttribute('aria-pressed')).toBe('false')

  render(
    <Toggle aria-disabled="true" key="aria-string" onPressedChange={onPressedChange}>
      Italic
    </Toggle>
  )

  click(getToggle())
  expect(intent).not.toHaveBeenCalled()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(getToggle().getAttribute('aria-pressed')).toBe('false')

  render(
    <Toggle aria-disabled={true} key="aria-boolean" onPressedChange={onPressedChange}>
      Underline
    </Toggle>
  )

  click(getToggle())
  expect(intent).not.toHaveBeenCalled()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(getToggle().getAttribute('aria-pressed')).toBe('false')

  render(
    <fieldset disabled>
      <Toggle key="fieldset-disabled" onPressedChange={onPressedChange}>
        Strikethrough
      </Toggle>
    </fieldset>
  )

  const fieldsetButton = getToggle()

  expect(fieldsetButton.matches(':disabled')).toBe(true)

  click(fieldsetButton)
  act(() => {
    fieldsetButton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
  expect(intent).not.toHaveBeenCalled()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(fieldsetButton.getAttribute('aria-pressed')).toBe('false')

  const onClick = vi.fn()

  render(
    <Toggle aria-disabled="true" key="aria-onclick" onClick={onClick} onPressedChange={onPressedChange}>
      Code
    </Toggle>
  )

  click(getToggle())
  expect(onClick).toHaveBeenCalledOnce()
  expect(intent).not.toHaveBeenCalled()
  expect(onPressedChange).not.toHaveBeenCalled()
  expect(getToggle().getAttribute('aria-pressed')).toBe('false')
})

test('keeps static SSR markup byte-for-byte identical to the Dioxus toggle fixtures', () => {
  expect(renderToStaticMarkup(<Toggle>Bold</Toggle>)).toBe(
    '<button aria-pressed="false" class="ui-toggle" data-ui-toggle="true" type="button">Bold</button>'
  )
  expect(
    renderToStaticMarkup(
      <Toggle aria-label="Bold" controlled pressed>
        B
      </Toggle>
    )
  ).toBe(
    [
      '<button aria-pressed="true" class="ui-toggle" data-ui-controlled="true"',
      ' data-ui-toggle="true" type="button" aria-label="Bold">B</button>'
    ].join('')
  )
  expect(
    renderToStaticMarkup(
      <Toggle className="extra" disabled>
        Italic
      </Toggle>
    )
  ).toBe(
    [
      '<button aria-pressed="false" class="ui-toggle extra" data-ui-toggle="true"',
      ' type="button" disabled="">Italic</button>'
    ].join('')
  )
  expect(
    renderToStaticMarkup(
      <ToggleGroup aria-label="Text style" role="group">
        <Toggle>Bold</Toggle>
        <Toggle pressed>Italic</Toggle>
      </ToggleGroup>
    )
  ).toBe(
    [
      '<div class="ui-toggle-group" data-ui-toggle-group="true" aria-label="Text style" role="group">',
      '<button aria-pressed="false" class="ui-toggle" data-ui-toggle="true" type="button">Bold</button>',
      '<button aria-pressed="true" class="ui-toggle" data-ui-toggle="true" type="button">Italic</button>',
      '</div>'
    ].join('')
  )
})
