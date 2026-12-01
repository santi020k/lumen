// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { type LumenTerminalLine, Terminal } from './index.js'

const lines: readonly LumenTerminalLine[] = [
  { kind: 'comment', text: '# install' },
  { text: 'pnpm add @santi020k/lumen' },
  { kind: 'output', text: 'Done', tone: 'success' },
  { kind: 'command', text: 'pnpm dev' }
]

const parse = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup

  const root = host.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('Expected a rendered terminal')

  return root
}

afterEach(() => {
  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

describe('Terminal', () => {
  it('renders a figure with a decorative chrome, caption, and labelled body region', () => {
    const root = parse(renderToStaticMarkup(<Terminal lines={lines} title="Setup" />))

    expect(root.tagName).toBe('FIGURE')
    expect(root.className).toBe('ui-terminal')
    expect(root.querySelector('figcaption.ui-terminal__title')?.textContent).toBe('Setup')
    expect(root.querySelector('.ui-terminal__dots')?.getAttribute('aria-hidden')).toBe('true')
    expect(root.querySelectorAll('.ui-terminal__dot')).toHaveLength(3)

    const body = root.querySelector('pre.ui-terminal__body')

    expect(body?.getAttribute('role')).toBe('region')
    expect(body?.getAttribute('aria-label')).toBe('Setup')
    expect(body?.getAttribute('tabindex')).toBe('0')
  })

  it('treats empty or whitespace title and labels as missing', () => {
    const root = parse(
      renderToStaticMarkup(<Terminal copy copiedLabel=" " copyLabel="" label="  " lines={lines} title=" " />)
    )

    expect(root.querySelector('figcaption')).toBeNull()
    expect(root.querySelector('pre.ui-terminal__body')?.getAttribute('aria-label')).toBe('Terminal')
    expect(root.querySelector('.ui-terminal__copy')?.getAttribute('aria-label')).toBe('Copy commands')
    expect(root.querySelector('[data-slot="copy-copied"]')?.textContent).toBe('Commands copied to clipboard')
  })

  it('maps line kinds and tones to shared classes and prompts only command lines', () => {
    const root = parse(renderToStaticMarkup(<Terminal lines={lines} prompt=">" />))
    const rendered = [...root.querySelectorAll('.ui-terminal__line')]

    expect(rendered.map(line => line.className)).toEqual([
      'ui-terminal__line ui-terminal__line--comment',
      'ui-terminal__line ui-terminal__line--command',
      'ui-terminal__line ui-terminal__line--output ui-terminal__line--success',
      'ui-terminal__line ui-terminal__line--command'
    ])

    const prompts = [...root.querySelectorAll('.ui-terminal__prompt')]

    expect(prompts).toHaveLength(2)
    expect(prompts.every(prompt => prompt.getAttribute('aria-hidden') === 'true' && prompt.textContent === '>')).toBe(
      true
    )
  })

  it('omits the copy button unless copy is set and there is something to copy', () => {
    expect(renderToStaticMarkup(<Terminal lines={lines} />)).not.toContain('ui-copy-button')
    expect(renderToStaticMarkup(<Terminal copy lines={[{ kind: 'output', text: 'only output' }]} />)).not.toContain(
      'ui-copy-button'
    )
    expect(renderToStaticMarkup(<Terminal copy />)).not.toContain('ui-copy-button')
  })

  it('handles empty lines and renders children in custom content mode', () => {
    const empty = parse(renderToStaticMarkup(<Terminal lines={[]} />))

    expect(empty.querySelector('.ui-terminal__body')?.childNodes).toHaveLength(0)
    expect(empty.querySelector('figcaption')).toBeNull()

    const custom = parse(
      renderToStaticMarkup(
        <Terminal copy copyValue="make build">
          <span className="custom">make build</span>
        </Terminal>
      )
    )

    expect(custom.querySelector('.ui-terminal__body .custom')?.textContent).toBe('make build')
    expect(custom.querySelector('.ui-terminal__copy')).not.toBeNull()
  })

  it('copies only the command lines, without prompts', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

    const writeText = vi.fn(() => Promise.resolve())

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    const container = document.createElement('div')

    document.body.append(container)

    const root = createRoot(container)

    act(() => {
      root.render(<Terminal copy copyLabel="Copy setup commands" lines={lines} />)
    })

    const button = container.querySelector<HTMLButtonElement>('button.ui-terminal__copy')

    if (!button) throw new Error('Expected a copy button')

    expect(button.classList.contains('ui-copy-button')).toBe(true)
    expect(button.getAttribute('aria-label')).toBe('Copy setup commands')

    await act(async () => {
      button.click()

      await Promise.resolve()
    })

    expect(writeText).toHaveBeenCalledWith('pnpm add @santi020k/lumen\npnpm dev')

    act(() => {
      root.unmount()
    })
  })
})
