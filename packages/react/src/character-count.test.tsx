// @vitest-environment jsdom
// cspell:words Queda Quedan carácter caracteres
import { act, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { CharacterCount, Field, Textarea } from './index.js'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot> | undefined

const query = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const queryOf = <Element extends HTMLElement>(selector: string, type: new () => Element): Element => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const render = (element: ReactElement): void => {
  root ??= createRoot(container)

  act(() => {
    root?.render(element)
  })
}

const type = (control: HTMLTextAreaElement, value: string): void => {
  act(() => {
    control.value = value

    control.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  container = document.createElement('div')

  document.body.append(container)
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined

  container.remove()

  vi.unstubAllGlobals()
})

describe('CharacterCount', () => {
  test('server-renders the remaining count from a controlled value', () => {
    const markup = renderToStaticMarkup(<CharacterCount controlId="bio" max={10} value="hello" />)

    expect(markup).toContain('class="ui-character-count"')
    expect(markup).toContain('data-state="within"')
    expect(markup).toContain('5 characters left')
    expect(markup).toContain('aria-live="polite"')
  })

  test('counts grapheme clusters, links its description, and never truncates', () => {
    render(
      <Field>
        <Textarea id="bio" aria-describedby="bio-hint" />
        <p id="bio-hint">Shown on your profile.</p>
        <CharacterCount controlId="bio" max={3} />
      </Field>
    )

    const control = queryOf('#bio', HTMLTextAreaElement)
    const value = query('[data-slot="character-count-value"]')

    expect(control.getAttribute('aria-describedby')).toBe(`bio-hint ${value.id}`)

    type(control, '👍🏽é👨‍👩‍👧')

    expect(value.textContent).toBe('0 characters left')

    type(control, '👍🏽é👨‍👩‍👧!')

    expect(value.textContent).toBe('1 character over the limit')
    expect(query('[data-slot="character-count"]').dataset.state).toBe('over')
    expect(control.value).toBe('👍🏽é👨‍👩‍👧!')
    expect(control.dataset.uiCharacterCountOver).toBe('true')
  })

  test('announces at thresholds and when crossing the limit, not on every keystroke', () => {
    render(
      <>
        <textarea id="note" />
        <CharacterCount controlId="note" max={12} announceAt={[10, 0]} />
      </>
    )

    const control = queryOf('#note', HTMLTextAreaElement)
    const announcer = query('[data-slot="character-count-announcer"]')

    type(control, 'a')

    expect(announcer.textContent).toBe('')

    type(control, 'ab')

    expect(announcer.textContent).toBe('10 characters left')

    type(control, 'abc')

    expect(announcer.textContent).toBe('10 characters left')

    type(control, 'a'.repeat(13))

    expect(announcer.textContent).toBe('1 character over the limit')
  })

  test('localizes numbers and plural templates', () => {
    const markup = renderToStaticMarkup(
      <CharacterCount
        max={2000}
        value="a"
        locale="es"
        remainingLabel={{ one: 'Queda {count} carácter', other: 'Quedan {count} caracteres' }}
      />
    )

    expect(markup).toContain('Quedan 1999 caracteres')
  })

  test('unlinks the control on unmount', () => {
    render(
      <>
        <input id="title" />
        <CharacterCount controlId="title" max={20} />
      </>
    )

    const control = queryOf('#title', HTMLInputElement)

    expect(control.hasAttribute('aria-describedby')).toBe(true)

    render(<input id="title" />)

    expect(queryOf('#title', HTMLInputElement).hasAttribute('aria-describedby')).toBe(false)
  })
})
