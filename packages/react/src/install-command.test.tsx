// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, describe, expect, test as it, test, vi } from 'vitest'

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
  it('names the scrollable command region from label', () => {
    const named = parse(renderToStaticMarkup(<InstallCommand command="pnpm add lumen" label="Install Lumen" />))
    const fallback = parse(renderToStaticMarkup(<InstallCommand command="pnpm add lumen" label="  " />))

    for (const [root, name] of [
      [named, 'Install Lumen'],
      [fallback, 'Install command']
    ] as const) {
      const scroll = root.querySelector('[data-slot="install-command-scroll"]')

      expect(scroll?.getAttribute('role')).toBe('region')
      expect(scroll?.getAttribute('aria-label')).toBe(name)
      expect(scroll?.getAttribute('tabindex')).toBe('0')
      expect(root.getAttribute('aria-label')).toBe(name)
    }

    expect(fallback.querySelector('.ui-install-command__copy')?.getAttribute('aria-label')).toBe('Copy install command')
  })

  it('treats empty copy labels as missing and skips the copy button for an empty command', () => {
    const root = parse(
      renderToStaticMarkup(<InstallCommand command="pnpm add lumen" copiedLabel="" copyLabel=" " errorLabel="" />)
    )

    expect(root.querySelector('.ui-install-command__copy')?.getAttribute('aria-label')).toBe('Copy install command')
    expect(root.querySelector('[data-slot="copy-copied"]')?.textContent).toBe('Command copied to clipboard')

    const empty = parse(renderToStaticMarkup(<InstallCommand command="  " />))

    expect(empty.querySelector('[data-slot="install-command-actions"]')).toBeNull()
    expect(empty.querySelector('.ui-install-command__copy')).toBeNull()
  })

  it('renders a named group with a decorative prompt, code, and copy button', () => {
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

  it('derives the copy label from label and omits an empty prompt', () => {
    const root = parse(renderToStaticMarkup(<InstallCommand command="npm i x" label="Install X" prompt="" />))

    expect(root.getAttribute('aria-label')).toBe('Install X')
    expect(root.querySelector('.ui-install-command__copy')?.getAttribute('aria-label')).toBe('Copy Install X')
    expect(root.querySelector('.ui-install-command__prompt')).toBeNull()
    expect(
      parse(renderToStaticMarkup(<InstallCommand command="x" copyLabel="Copy the command" label="Setup" />))
        .querySelector('.ui-install-command__copy')
        ?.getAttribute('aria-label')
    ).toBe('Copy the command')
  })

  it('copies exactly the command, without the prompt', async () => {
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

test('updates all managers and copies the command for the selected runner', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  await act(async () => {
    root.render(
      <>
        <InstallCommand command="ui" managers />
        <InstallCommand command="ui init" managers operation="exec" />
      </>
    )
  })
  await act(async () => {
    container.querySelectorAll<HTMLButtonElement>('.ui-install-command__managers button')[1]?.click()
  })
  expect(Array.from(container.querySelectorAll('code'), code => code.textContent)).toEqual([
    'npm install ui',
    'npx ui init'
  ])
  await act(async () => {
    container.querySelectorAll<HTMLButtonElement>('.ui-install-command__copy')[1]?.click()
  })
  expect(writeText).toHaveBeenCalledWith('npx ui init')
  act(() => {
    root.unmount()
  })
})
