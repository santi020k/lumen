// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, test, vi } from 'vitest'

import { runtimeFeatures } from './runtime/features.js'
import { cleanupCharacterCounts, initCharacterCounts } from './runtime/features/character-count.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the CharacterCount.astro output so the runtime is exercised against the real contract.
const renderedCount = (attributes: string, text = '10 characters left'): string => `
<p class="ui-character-count" data-slot="character-count" data-state="within" data-ui-character-count ${attributes}>
  <span class="ui-character-count__value" data-slot="character-count-value">${text}</span>
  <span class="ui-sr-only" data-slot="character-count-announcer" aria-live="polite" aria-atomic="true"></span>
</p>`

const queryRequired = (selector: string): HTMLElement => {
  const element = document.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const queryRequiredOf = <Element extends HTMLElement>(selector: string, type: new () => Element): Element => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const type = (control: HTMLTextAreaElement, value: string): void => {
  control.value = value

  control.dispatchEvent(new Event('input', { bubbles: true }))
}

afterEach(() => {
  cleanupCharacterCounts()

  vi.useRealTimers()

  document.body.replaceChildren()
})

describe('CharacterCount', () => {
  test('server-renders the count, a separate polite announcer, and serialized options', async () => {
    const source = await read('./components/CharacterCount.astro')

    expect(source).toContain('data-ui-character-count\n')
    expect(source).toContain('data-state={snapshot.state}')
    expect(source).toContain('data-slot="character-count-value">{snapshot.text}</span>')
    expect(source).toContain('aria-live="polite" aria-atomic="true"')
    expect(source).toContain('data-ui-character-count-control={controlId}')
    expect(source).toContain('data-ui-character-count-max={config.max}')
    expect(source).toContain('import \'../styles/components/character-count.css\'')
    expect(source).not.toContain('maxlength')
  })

  test('registers a runtime feature with cleanup', () => {
    const feature = runtimeFeatures.find(candidate => candidate.name === 'character-count')

    expect(feature?.selector).toBe('[data-ui-character-count]')
  })

  test('counts, links the description, and announces only at thresholds', () => {
    document.body.innerHTML = `<textarea id="bio" aria-describedby="bio-hint"></textarea><p id="bio-hint">Shown on your profile.</p>${
      renderedCount('data-ui-character-count-control="bio" data-ui-character-count-max="25" data-ui-character-count-announce-at="20 10 0"')
    }`

    const control = queryRequiredOf('#bio', HTMLTextAreaElement)
    const root = queryRequired('[data-ui-character-count]')
    const value = queryRequired('[data-slot="character-count-value"]')
    const announcer = queryRequired('[data-slot="character-count-announcer"]')

    initCharacterCounts(document)

    expect(value.textContent).toBe('25 characters left')
    expect(control.getAttribute('aria-describedby')).toBe(`bio-hint ${value.id}`)

    type(control, 'abcd')

    expect(value.textContent).toBe('21 characters left')
    expect(announcer.textContent).toBe('')

    type(control, 'abcde')

    expect(announcer.textContent).toBe('20 characters left')
    expect(root.dataset.state).toBe('near')

    type(control, 'abcdef')

    expect(value.textContent).toBe('19 characters left')
    expect(announcer.textContent).toBe('20 characters left')

    type(control, 'a'.repeat(26))

    expect(value.textContent).toBe('1 character over the limit')
    expect(announcer.textContent).toBe('1 character over the limit')
    expect(root.dataset.state).toBe('over')
    expect(control.value).toHaveLength(26)
    expect(control.dataset.uiCharacterCountOver).toBe('true')

    type(control, 'a'.repeat(24))

    expect(announcer.textContent).toBe('1 character left')
    expect(control.dataset.uiCharacterCountOver).toBeUndefined()
  })

  test('pairs with the enclosing Field control when no control ID is given', () => {
    document.body.innerHTML = `<div class="ui-field" data-ui-field><textarea id="note">Hello</textarea>${
      renderedCount('data-ui-character-count-max="10"')
    }</div>`

    initCharacterCounts(document)

    expect(queryRequired('[data-slot="character-count-value"]').textContent).toBe('5 characters left')
  })

  test('holds announcements during IME composition', () => {
    document.body.innerHTML = `<textarea id="msg"></textarea>${
      renderedCount('data-ui-character-count-control="msg" data-ui-character-count-max="12" data-ui-character-count-announce-at="10"')
    }`

    const control = queryRequiredOf('#msg', HTMLTextAreaElement)
    const announcer = queryRequired('[data-slot="character-count-announcer"]')

    initCharacterCounts(document)

    control.dispatchEvent(new Event('compositionstart'))

    type(control, 'にほんご')

    expect(queryRequired('[data-slot="character-count-value"]').textContent).toBe('8 characters left')
    expect(announcer.textContent).toBe('')

    control.dispatchEvent(new Event('compositionend'))

    expect(announcer.textContent).toBe('8 characters left')
  })

  test('recounts after a form reset and unlinks on cleanup', () => {
    vi.useFakeTimers()

    document.body.innerHTML = `<form><textarea id="summary">Draft</textarea>${
      renderedCount('data-ui-character-count-control="summary" data-ui-character-count-max="40"')
    }</form>`

    const form = queryRequiredOf('form', HTMLFormElement)
    const control = queryRequiredOf('#summary', HTMLTextAreaElement)
    const value = queryRequired('[data-slot="character-count-value"]')

    initCharacterCounts(document)

    type(control, 'A much longer draft')

    form.reset()

    vi.runAllTimers()

    expect(value.textContent).toBe('35 characters left')

    cleanupCharacterCounts()

    expect(control.hasAttribute('aria-describedby')).toBe(false)
  })
})
