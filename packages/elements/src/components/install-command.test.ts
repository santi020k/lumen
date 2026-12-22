// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, test, vi } from 'vitest'

import { defineLumenElements } from '../define.js'

import { LumenInstallCommandElement, lumenInstallCommandElementConfig } from './install-command.js'

const mount = (attributes: Readonly<Record<string, string>> = {}, text = ''): HTMLElement => {
  const element = document.createElement(lumenInstallCommandElementConfig.tagName)

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.textContent = text

  document.body.append(element)

  return element
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

beforeAll(() => {
  defineLumenElements(['CopyButton'])

  if (!customElements.get(lumenInstallCommandElementConfig.tagName)) {
    customElements.define(lumenInstallCommandElementConfig.tagName, LumenInstallCommandElement)
  }
})

afterEach(() => {
  vi.restoreAllMocks()

  document.body.replaceChildren()
})

describe('lumen-install-command', () => {
  it('renders a named group with a decorative prompt and a copy button for the exact command', () => {
    const element = mount({ command: 'pnpm add @santi020k/lumen' })
    const prompt = required(element.querySelector<HTMLElement>('.ui-install-command__prompt'))
    const copy = required(element.querySelector('.ui-install-command__actions > lumen-copy-button'))

    expect(element.className).toBe('ui-install-command')
    expect(element.getAttribute('role')).toBe('group')
    expect(element.getAttribute('aria-label')).toBe('Install command')
    expect(prompt.getAttribute('aria-hidden')).toBe('true')
    expect(prompt.textContent).toBe('$')
    expect(required(element.querySelector('code.ui-install-command__code')).textContent).toBe(
      'pnpm add @santi020k/lumen'
    )
    expect(required(element.querySelector('.ui-install-command__scroll')).getAttribute('tabindex')).toBe('0')
    expect(copy.classList.contains('ui-install-command__copy')).toBe(true)
    expect(copy.getAttribute('value')).toBe('pnpm add @santi020k/lumen')
    expect(copy.getAttribute('label')).toBe('Copy install command')
  })

  it('maps attributes and updates in place', () => {
    const element = mount({ command: 'npm i a', label: 'Install A', prompt: '>' })
    const copy = required(element.querySelector('lumen-copy-button'))

    expect(element.getAttribute('aria-label')).toBe('Install A')
    expect(copy.getAttribute('label')).toBe('Copy Install A')

    element.setAttribute('command', 'npm i b')

    element.setAttribute('prompt', '')

    element.setAttribute('copy-label', 'Copy the command')

    expect(element.querySelector('lumen-copy-button')).toBe(copy)
    expect(copy.getAttribute('value')).toBe('npm i b')
    expect(copy.getAttribute('label')).toBe('Copy the command')
    expect(required(element.querySelector<HTMLElement>('.ui-install-command__prompt')).hidden).toBe(true)
  })

  it('uses authored text as the command and keeps an author aria-label', () => {
    const element = document.createElement(lumenInstallCommandElementConfig.tagName)

    element.setAttribute('aria-label', 'Setup')

    element.textContent = '  bun add lumen  '

    document.body.append(element)

    expect(element.getAttribute('aria-label')).toBe('Setup')
    expect(required(element.querySelector('lumen-copy-button')).getAttribute('value')).toBe('bun add lumen')
  })

  it('configures the copy button before it upgrades so its feedback text uses the labels', () => {
    const custom = mount({ command: 'pnpm add a', 'copied-label': 'Install copied', 'error-label': 'Copy failed' })
    const fallback = mount({ command: 'pnpm add b' })

    expect(required(custom.querySelector('[data-slot="copy-copied"]')).textContent).toBe('Install copied')
    expect(required(custom.querySelector('[data-slot="copy-error"]')).textContent).toBe('Copy failed')
    expect(required(fallback.querySelector('[data-slot="copy-copied"]')).textContent).toBe(
      'Command copied to clipboard'
    )

    custom.setAttribute('copied-label', 'Done')

    expect(required(custom.querySelector('[data-slot="copy-copied"]')).textContent).toBe('Done')
  })

  it('names the scroll container as a region from the label', () => {
    const element = mount({ command: 'pnpm add a', label: 'Install A' })
    const scroll = required(element.querySelector('.ui-install-command__scroll'))

    expect(scroll.getAttribute('role')).toBe('region')
    expect(scroll.getAttribute('aria-label')).toBe('Install A')

    element.setAttribute('label', '  ')

    expect(scroll.getAttribute('aria-label')).toBe('Install command')
    expect(element.getAttribute('aria-label')).toBe('Install command')
  })

  it('treats empty or whitespace labels as missing', () => {
    const element = mount({ command: 'pnpm add a', 'copied-label': ' ', 'copy-label': '', label: '   ' })
    const copy = required(element.querySelector('lumen-copy-button'))

    expect(element.getAttribute('aria-label')).toBe('Install command')
    expect(copy.getAttribute('label')).toBe('Copy install command')
    expect(copy.getAttribute('copied-label')).toBe('Command copied to clipboard')
  })

  it('omits the copy button while the command is empty', () => {
    const element = mount({ command: '   ' })

    expect(element.querySelector('lumen-copy-button')).toBeNull()
    expect(required(element.querySelector<HTMLElement>('.ui-install-command__actions')).hidden).toBe(true)

    element.setAttribute('command', 'pnpm add a')

    expect(required(element.querySelector('lumen-copy-button')).getAttribute('value')).toBe('pnpm add a')

    element.setAttribute('command', '')

    expect(element.querySelector('lumen-copy-button')).toBeNull()
  })

  it('waits for parsed children when defined before the document finishes loading', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')

    const element = document.createElement(lumenInstallCommandElementConfig.tagName)

    document.body.append(element)

    expect(element.querySelector('code')).toBeNull()

    element.textContent = 'pnpm add late'

    vi.restoreAllMocks()

    document.dispatchEvent(new Event('DOMContentLoaded'))

    expect(required(element.querySelector('code')).textContent).toBe('pnpm add late')
    expect(required(element.querySelector('lumen-copy-button')).getAttribute('value')).toBe('pnpm add late')
  })
})

test('keeps display and copy synchronized through changes and reconnects', () => {
  const host = mount({ command: 'ui', managers: '', operation: 'dev' })

  required(host.querySelectorAll('button').item(3)).click()
  expect(host.querySelector('code')?.textContent).toBe('bun add -D ui')
  expect(host.querySelector('lumen-copy-button')?.getAttribute('value')).toBe('bun add -D ui')
  host.remove()
  host.setAttribute('operation', 'exec')
  document.body.append(host)
  expect(host.querySelector('code')?.textContent).toBe('bunx ui')
  expect(host.querySelectorAll('[aria-pressed]')).toHaveLength(4)
  host.removeAttribute('managers')
  expect(host.querySelectorAll('[aria-pressed]')).toHaveLength(0)
  expect(host.querySelector('code')?.textContent).toBe('ui')
})
