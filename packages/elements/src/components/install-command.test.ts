// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test } from 'vitest'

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
  if (!customElements.get(lumenInstallCommandElementConfig.tagName)) {
    customElements.define(lumenInstallCommandElementConfig.tagName, LumenInstallCommandElement)
  }
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-install-command', () => {
  test('renders a named group with a decorative prompt and a copy button for the exact command', () => {
    const element = mount({ command: 'pnpm add @santi020k/lumen' })
    const prompt = required(element.querySelector<HTMLElement>('.ui-install-command__prompt'))
    const copy = required(element.querySelector('.ui-install-command__actions > lumen-copy-button'))

    expect(element.className).toBe('ui-install-command')
    expect(element.getAttribute('role')).toBe('group')
    expect(element.getAttribute('aria-label')).toBe('Install command')
    expect(prompt.getAttribute('aria-hidden')).toBe('true')
    expect(prompt.textContent).toBe('$')
    expect(required(element.querySelector('code.ui-install-command__code')).textContent).toBe('pnpm add @santi020k/lumen')
    expect(required(element.querySelector('.ui-install-command__scroll')).getAttribute('tabindex')).toBe('0')
    expect(copy.classList.contains('ui-install-command__copy')).toBe(true)
    expect(copy.getAttribute('value')).toBe('pnpm add @santi020k/lumen')
    expect(copy.getAttribute('label')).toBe('Copy install command')
  })

  test('maps attributes and updates in place', () => {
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

  test('uses authored text as the command and keeps an author aria-label', () => {
    const element = document.createElement(lumenInstallCommandElementConfig.tagName)

    element.setAttribute('aria-label', 'Setup')

    element.textContent = '  bun add lumen  '

    document.body.append(element)

    expect(element.getAttribute('aria-label')).toBe('Setup')
    expect(required(element.querySelector('lumen-copy-button')).getAttribute('value')).toBe('bun add lumen')
  })
})
