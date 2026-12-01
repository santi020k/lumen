// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements } from '../define.js'

import { LumenTerminalElement, lumenTerminalElementConfig } from './terminal.js'

const lines = JSON.stringify([
  { kind: 'comment', text: '# install' },
  { text: 'pnpm add @santi020k/lumen' },
  { kind: 'output', text: 'Done', tone: 'success' },
  { kind: 'command', text: 'pnpm dev' }
])

const mount = (attributes: Readonly<Record<string, string>> = {}, html = ''): HTMLElement => {
  const element = document.createElement(lumenTerminalElementConfig.tagName)

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.innerHTML = html

  document.body.append(element)

  return element
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

beforeAll(() => {
  defineLumenElements(['CopyButton'])

  if (!customElements.get(lumenTerminalElementConfig.tagName)) {
    customElements.define(lumenTerminalElementConfig.tagName, LumenTerminalElement)
  }
})

afterEach(() => {
  vi.restoreAllMocks()

  document.body.replaceChildren()
})

describe('lumen-terminal', () => {
  it('renders the shared figure structure with a labelled body region', () => {
    const element = mount({ lines, 'terminal-title': 'Setup' })
    const title = required(element.querySelector<HTMLElement>('.ui-terminal__title'))
    const body = required(element.querySelector('pre.ui-terminal__body'))

    expect(element.className).toBe('ui-terminal')
    expect(element.getAttribute('role')).toBe('figure')
    expect(element.getAttribute('aria-labelledby')).toBe(title.id)
    expect(title.textContent).toBe('Setup')
    expect(element.hasAttribute('title')).toBe(false)
    expect(required(element.querySelector('.ui-terminal__dots')).getAttribute('aria-hidden')).toBe('true')
    expect(body.getAttribute('role')).toBe('region')
    expect(body.getAttribute('aria-label')).toBe('Setup')
    expect(body.getAttribute('tabindex')).toBe('0')
  })

  it('maps kinds and tones to classes and hides prompts from assistive technology', () => {
    const element = mount({ lines, prompt: '>' })

    expect([...element.querySelectorAll('.ui-terminal__line')].map(line => line.className)).toEqual([
      'ui-terminal__line ui-terminal__line--comment',
      'ui-terminal__line ui-terminal__line--command',
      'ui-terminal__line ui-terminal__line--output ui-terminal__line--success',
      'ui-terminal__line ui-terminal__line--command'
    ])

    const prompts = [...element.querySelectorAll('.ui-terminal__prompt')]

    expect(prompts).toHaveLength(2)
    expect(prompts.every(prompt => prompt.getAttribute('aria-hidden') === 'true' && prompt.textContent === '>')).toBe(
      true
    )
    expect(required(element.querySelector<HTMLElement>('.ui-terminal__title')).hidden).toBe(true)
    expect(element.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('composes a copy button whose value is only the command lines', () => {
    const element = mount({ copy: '', 'copy-label': 'Copy setup', lines })
    const copy = required(element.querySelector('.ui-terminal__actions > lumen-copy-button'))

    expect(copy.classList.contains('ui-terminal__copy')).toBe(true)
    expect(copy.getAttribute('value')).toBe('pnpm add @santi020k/lumen\npnpm dev')
    expect(copy.getAttribute('label')).toBe('Copy setup')
    expect(copy.getAttribute('size')).toBe('sm')

    element.setAttribute('copy', 'false')

    expect(element.querySelector('lumen-copy-button')).toBeNull()
  })

  it('keeps authored children in custom content mode and restores them when lines are removed', () => {
    const element = mount({ copy: '', 'copy-value': 'make build' }, '<span class="custom">make build</span>')
    const body = required(element.querySelector('.ui-terminal__body'))

    expect(required(body.querySelector('.custom')).textContent).toBe('make build')
    expect(required(element.querySelector('lumen-copy-button')).getAttribute('value')).toBe('make build')

    element.setAttribute('lines', JSON.stringify(['ls']))

    expect(body.querySelector('.custom')).toBeNull()
    expect(body.textContent).toBe('$ls')

    element.removeAttribute('lines')

    expect(required(body.querySelector('.custom')).textContent).toBe('make build')
  })

  it('handles empty and invalid lines without a copy button', () => {
    const empty = mount({ copy: '', lines: '[]' })

    expect(required(empty.querySelector('.ui-terminal__body')).childNodes).toHaveLength(0)
    expect(empty.querySelector('lumen-copy-button')).toBeNull()

    const invalid = mount({ copy: '', lines: '{not json' })

    expect(required(invalid.querySelector('.ui-terminal__body')).childNodes).toHaveLength(0)
    expect(invalid.querySelector('lumen-copy-button')).toBeNull()
  })

  it('configures the copy button before it upgrades so its feedback text uses the labels', () => {
    const custom = mount({ copy: '', 'copied-label': 'Setup copied', 'error-label': 'Copy failed', lines })
    const fallback = mount({ copy: '', lines })

    expect(required(custom.querySelector('[data-slot="copy-copied"]')).textContent).toBe('Setup copied')
    expect(required(custom.querySelector('[data-slot="copy-error"]')).textContent).toBe('Copy failed')
    expect(required(fallback.querySelector('[data-slot="copy-copied"]')).textContent).toBe(
      'Commands copied to clipboard'
    )
  })

  it('treats empty or whitespace title and labels as missing', () => {
    const element = mount({ copy: '', 'copy-label': ' ', label: '  ', lines, 'terminal-title': '   ' })
    const body = required(element.querySelector('.ui-terminal__body'))

    expect(required(element.querySelector<HTMLElement>('.ui-terminal__title')).hidden).toBe(true)
    expect(element.hasAttribute('aria-labelledby')).toBe(false)
    expect(body.getAttribute('aria-label')).toBe('Terminal')
    expect(required(element.querySelector('lumen-copy-button')).getAttribute('label')).toBe('Copy commands')

    element.setAttribute('terminal-title', 'Setup')

    expect(body.getAttribute('aria-label')).toBe('Setup')
  })

  it('waits for parsed children when defined before the document finishes loading', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')

    const element = document.createElement(lumenTerminalElementConfig.tagName)

    document.body.append(element)

    expect(element.querySelector('.ui-terminal__body')).toBeNull()

    const custom = document.createElement('span')

    custom.className = 'custom'

    custom.textContent = 'make build'

    element.append(custom)

    vi.restoreAllMocks()

    document.dispatchEvent(new Event('DOMContentLoaded'))

    expect(required(element.querySelector('.ui-terminal__body .custom')).textContent).toBe('make build')
  })
})
