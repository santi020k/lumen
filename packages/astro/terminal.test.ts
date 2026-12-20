// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { getLumenTerminalCopyValue, getLumenTerminalLineClassName } from '@santi020k/lumen-core'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { initCopyButtons } from './runtime/features/code.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const reactSource = (name: string): Promise<string> => read(`../react/src/${name}.tsx`)

const elementsSource = (name: string): Promise<string> => read(`../elements/src/components/${name}.ts`)

/** Classes and data hooks every adapter must render for the shared CSS to apply. */
const terminalContract = [
  'ui-terminal__title',
  'ui-terminal__chrome',
  'ui-terminal__dots',
  'ui-terminal__dot',
  'ui-terminal__actions',
  'ui-terminal__copy',
  'ui-terminal__body',
  'ui-terminal__prompt',
  'terminal-title',
  'terminal-chrome',
  'terminal-actions',
  'terminal-body'
]

const installCommandContract = [
  'ui-install-command',
  'ui-install-command__scroll',
  'ui-install-command__prompt',
  'ui-install-command__code',
  'ui-install-command__actions',
  'ui-install-command__copy',
  'install-command-scroll',
  'install-command-actions'
]

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

describe('Terminal', () => {
  it('is exported, imports its stylesheet, and composes CopyButton', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/Terminal.astro')])

    expect(index).toContain("export { default as Terminal } from './components/Terminal.astro'")
    expect(source).toContain("import '../styles/components/terminal.css'")
    expect(source).toContain("import CopyButton from './CopyButton.astro'")
    expect(source).toContain('value={resolvedCopyValue}')
    expect(source).toContain('getLumenTerminalCopyValue(renderedLines)')
  })

  it('hides the prompt and chrome from assistive technology and names the body region', async () => {
    const source = await read('./components/Terminal.astro')

    expect(source).toMatch(/<span\s+aria-hidden="true"\s+class="ui-terminal__prompt"\s*>\{prompt\}<\/span>/)
    expect(source).toContain('<span class="ui-terminal__dots" aria-hidden="true">')
    expect(source).toContain(
      '<figcaption class="ui-terminal__title" data-slot="terminal-title">{resolvedTitle}</figcaption>'
    )
    expect(source).toContain("const bodyLabel = resolveLumenOptionalText(label) ?? resolvedTitle ?? 'Terminal'")
    expect(source).toContain('role="region" tabindex="0"')
    expect(source).toMatch(/:\s*<slot \/>\}<\/pre>/)
  })

  it('keeps class and data hooks identical across adapters', async () => {
    const sources = await Promise.all([
      read('./components/Terminal.astro'),
      reactSource('terminal'),
      elementsSource('terminal')
    ])

    for (const source of sources) {
      for (const hook of terminalContract) expect(source).toContain(hook)
    }
  })

  it('excludes the prompt from selection and keeps a dark, forced-colors-aware surface', async () => {
    const css = await read('../core/styles/parts/terminal.css')

    expect(css).toMatch(/\.ui-terminal__prompt\s*{[^}]*user-select: none;/)
    expect(css).toMatch(/\.ui-terminal\s*{[^}]*color-scheme: dark;/)
    expect(css).toMatch(/\.ui-terminal__body\s*{[^}]*overflow-x: auto;[^}]*white-space: pre;/)
    expect(css).toMatch(/@media \(forced-colors: active\)\s*{\s*\.ui-terminal__dot\s*{[^}]*background: CanvasText;/)
    expect(css).not.toMatch(/animation:/)
  })

  it('the runtime copies only the command lines that the component passes as the value', async () => {
    const lines = [
      { text: 'pnpm add @santi020k/lumen' },
      { kind: 'output' as const, text: 'Done', tone: 'success' as const },
      { text: 'pnpm dev' }
    ]
    const writeText = vi.fn(() => Promise.resolve())

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    document.body.innerHTML = `<figure class="ui-terminal" data-slot="terminal">
      <div class="ui-terminal__chrome"><span class="ui-terminal__actions">
        <button type="button" class="ui-button ui-copy-button ui-terminal__copy" aria-label="Copy commands" data-copy-label="Copy commands" data-copy-value="${getLumenTerminalCopyValue(lines)}" data-copy-reset-after="0" data-state="idle" data-ui-copy-button><span data-slot="copy-idle">Copy</span></button>
      </span></div>
      <pre class="ui-terminal__body">${lines.map(line => `<span class="${getLumenTerminalLineClassName(line)}"><span aria-hidden="true" class="ui-terminal__prompt">$</span>${line.text}</span>`).join('')}</pre>
    </figure>`

    initCopyButtons(document)

    document.querySelector<HTMLButtonElement>('.ui-terminal__copy')?.click()

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('pnpm add @santi020k/lumen\npnpm dev')
    })
  })
})

describe('InstallCommand', () => {
  it('is exported, imports its stylesheet, and copies exactly the command', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/InstallCommand.astro')])

    expect(index).toContain("export { default as InstallCommand } from './components/InstallCommand.astro'")
    expect(source).toContain("import '../styles/components/install-command.css'")
    expect(source).toContain('value={command}')
    expect(source).toMatch(/<span\s+aria-hidden="true"\s+class="ui-install-command__prompt"\s*>\{prompt\}<\/span>/)
    expect(source).toContain('role="group"')
  })

  it('names the scrollable command region and treats empty labels as missing', async () => {
    const source = await read('./components/InstallCommand.astro')

    expect(source).toContain(
      '<span aria-label={groupLabel} class="ui-install-command__scroll" data-slot="install-command-scroll" role="region" tabindex="0">'
    )
    expect(source).toContain('const authoredLabel = resolveLumenOptionalText(label)')
    expect(source).toContain("const groupLabel = authoredLabel ?? 'Install command'")
  })

  it('skips the copy button when the command is empty', async () => {
    const source = await read('./components/InstallCommand.astro')

    expect(source).toContain('const showCopy = resolveLumenOptionalText(command) !== undefined')
    expect(source).toMatch(/\{showCopy && \(\s*<span class="ui-install-command__actions"/u)
  })

  it('keeps class and data hooks identical across adapters', async () => {
    const sources = await Promise.all([
      read('./components/InstallCommand.astro'),
      reactSource('install-command-line'),
      elementsSource('install-command')
    ])

    for (const source of sources) {
      for (const hook of installCommandContract) expect(source).toContain(hook)
    }
  })

  it('scrolls long commands inside the code area while the copy action stays visible', async () => {
    const css = await read('../core/styles/parts/install-command.css')

    expect(css).toMatch(/\.ui-install-command\s*{[^}]*max-inline-size: 100%;[^}]*min-inline-size: 0;/)
    const scroll = new RegExp(
      String.raw`\.ui-install-command__scroll\s*{[^}]*min-inline-size: 0;[^}]*overflow-x: auto;` +
        String.raw`[^}]*white-space: nowrap;`
    )

    expect(css).toMatch(scroll)
    expect(css).toMatch(/\.ui-install-command__actions\s*{[^}]*flex: none;/)
    expect(css).toMatch(/\.ui-install-command__prompt\s*{[^}]*user-select: none;/)
  })
})
