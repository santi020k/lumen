// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, describe, expect, test, vi } from 'vitest'

import { InstallCommand } from './index.js'

const parse = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup

  const root = host.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('Expected a rendered install command')

  return root
}

afterEach(() => {
  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

describe('InstallCommand', () => {
  test('renders a named group with a decorative prompt, code, and copy button', () => {
    const root = parse(renderToStaticMarkup(<InstallCommand command="pnpm add @santi020k/lumen" />))

    expect(root.className).toBe('ui-install-command')
    expect(root.getAttribute('role')).toBe('group')
    expect(root.getAttribute('aria-label')).toBe('Install command')
    expect(root.querySelector('.ui-install-command__prompt')?.getAttribute('aria-hidden')).toBe('true')
    expect(root.querySelector('.ui-install-command__prompt')?.textContent).toBe('$')
    expect(root.querySelector('code.ui-install-command__code')?.textContent).toBe('pnpm add @santi020k/lumen')
    expect(root.querySelector('.ui-install-command__scroll')?.getAttribute('tabindex')).toBe('0')

    const copy = root.querySelector('.ui-install-command__actions > .ui-install-command__copy')

    expect(copy?.classList.contains('ui-copy-button')).toBe(true)
    expect(copy?.getAttribute('aria-label')).toBe('Copy install command')
  })

  test('derives the copy label from label and omits an empty prompt', () => {
    const root = parse(renderToStaticMarkup(<InstallCommand command="npm i x" label="Install X" prompt="" />))

    expect(root.getAttribute('aria-label')).toBe('Install X')
    expect(root.querySelector('.ui-install-command__copy')?.getAttribute('aria-label')).toBe('Copy Install X')
    expect(root.querySelector('.ui-install-command__prompt')).toBeNull()
    expect(parse(renderToStaticMarkup(<InstallCommand command="x" copyLabel="Copy the command" label="Setup" />))
      .querySelector('.ui-install-command__copy')?.getAttribute('aria-label')).toBe('Copy the command')
  })

  test('copies exactly the command, without the prompt', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

    const writeText = vi.fn(() => Promise.resolve())

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    const command = `pnpm add ${'@santi020k/lumen-astro '.repeat(40).trim()}`
    const container = document.createElement('div')

    document.body.append(container)

    const root = createRoot(container)

    act(() => {
      root.render(<InstallCommand command={command} prompt="%" />)
    })

    const button = container.querySelector<HTMLButtonElement>('button.ui-install-command__copy')

    if (!button) throw new Error('Expected a copy button')

    await act(async () => {
      button.click()

      await Promise.resolve()
    })

    expect(writeText).toHaveBeenCalledWith(command)

    act(() => {
      root.unmount()
    })
  })
})
