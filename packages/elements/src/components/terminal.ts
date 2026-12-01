import {
  getLumenTerminalCopyValue,
  getLumenTerminalLineClassName,
  type LumenTerminalLine,
  lumenTerminalDefaultPrompt,
  parseLumenTerminalLines,
  resolveLumenTerminalLineKind
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'
import { readLumenTextAttribute, syncLumenCopyStateText, whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenTerminalElementConfig = {
  baseClassName: 'ui-terminal',
  defaults: { 'data-slot': 'terminal', role: 'figure' },
  observedAttributes: [
    'copied-label',
    'copy',
    'copy-label',
    'copy-value',
    'error-label',
    'label',
    'lines',
    'prompt',
    'terminal-title'
  ],
  tagName: 'lumen-terminal'
} as const satisfies LumenElementConfig

let nextTerminalId = 0
const isEnabled = (root: HTMLElement, name: string): boolean =>
  root.hasAttribute(name) && root.getAttribute(name) !== 'false'

/**
 * A terminal window. Pass `lines` as a JSON array of `{ kind, text, tone }` objects, or author
 * custom content as children. `copy` renders a `lumen-copy-button`, so register CopyButton too.
 * The title attribute is `terminal-title` because the global `title` attribute adds a tooltip.
 * Authored children are read once they are parsed. Empty or whitespace-only labels and titles fall
 * back to their defaults.
 */
export class LumenTerminalElement extends LumenElement {
  static override config: LumenElementConfig = lumenTerminalElementConfig
  /** Author-supplied children, kept so they return when `lines` is removed. */
  #authored: Node[] = []
  #body: HTMLPreElement | undefined
  #actions: HTMLSpanElement | undefined
  #parseWait: AbortController | undefined
  #title: HTMLDivElement | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    if (this.#body) {
      this.#sync()

      return
    }

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (!this.isConnected) return

      if (!this.#body) this.#render()

      this.#sync()
    })
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && this.#body && previousValue !== value) this.#sync()
  }

  #create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, slot?: string): HTMLElementTagNameMap[K] {
    const element = this.ownerDocument.createElement(tag)

    element.className = className

    if (slot) element.dataset.slot = slot

    return element
  }

  #render(): void {
    nextTerminalId += 1

    this.#authored = [...this.childNodes]

    const title = this.#create('div', 'ui-terminal__title', 'terminal-title')
    const chrome = this.#create('div', 'ui-terminal__chrome', 'terminal-chrome')
    const dots = this.#create('span', 'ui-terminal__dots')
    const actions = this.#create('span', 'ui-terminal__actions', 'terminal-actions')
    const body = this.#create('pre', 'ui-terminal__body', 'terminal-body')

    title.id = `${this.id || `lumen-terminal-${nextTerminalId}`}-title`

    dots.setAttribute('aria-hidden', 'true')

    for (let index = 0; index < 3; index += 1) dots.append(this.#create('span', 'ui-terminal__dot'))

    chrome.append(dots, actions)

    body.tabIndex = 0

    body.setAttribute('role', 'region')

    this.replaceChildren(title, chrome, body)

    this.#title = title

    this.#actions = actions

    this.#body = body
  }

  #lines(): LumenTerminalLine[] {
    return parseLumenTerminalLines(this.getAttribute('lines'))
  }

  #renderLine(line: LumenTerminalLine, prompt: string): HTMLSpanElement {
    const element = this.ownerDocument.createElement('span')
    const kind = resolveLumenTerminalLineKind(line)

    element.className = getLumenTerminalLineClassName(line)

    element.dataset.kind = kind

    if (kind === 'command' && prompt !== '') {
      const promptElement = this.#create('span', 'ui-terminal__prompt')

      promptElement.setAttribute('aria-hidden', 'true')

      promptElement.textContent = prompt

      element.append(promptElement)
    }

    element.append(this.ownerDocument.createTextNode(line.text))

    return element
  }

  #syncTitle(): string {
    const title = this.#title
    const titleText = readLumenTextAttribute(this, 'terminal-title') ?? ''

    if (!title) return titleText

    title.textContent = titleText

    title.hidden = titleText === ''

    if (titleText) this.setAttribute('aria-labelledby', title.id)
    else if (this.getAttribute('aria-labelledby') === title.id) this.removeAttribute('aria-labelledby')

    return titleText
  }

  #sync(): void {
    const body = this.#body

    if (!body) return

    const titleText = this.#syncTitle()
    const lines = this.#lines()
    const prompt = this.getAttribute('prompt') ?? lumenTerminalDefaultPrompt

    body.setAttribute('aria-label', readLumenTextAttribute(this, 'label') ?? (titleText || 'Terminal'))

    body.replaceChildren(...(lines.length > 0 ? lines.map(line => this.#renderLine(line, prompt)) : this.#authored))

    const copyValue = this.getAttribute('copy-value') ?? getLumenTerminalCopyValue(lines)

    this.#syncCopy(isEnabled(this, 'copy') && copyValue !== '' ? copyValue : undefined)
  }

  /** Keeps one copy button, configured before it connects, and updates it in place so focus survives. */
  #syncCopy(value: string | undefined): void {
    const actions = this.#actions

    if (!actions) return

    let copy = actions.querySelector('lumen-copy-button')

    if (value === undefined) {
      copy?.remove()

      return
    }

    const copyLabel = readLumenTextAttribute(this, 'copy-label') ?? 'Copy commands'
    const copiedLabel = readLumenTextAttribute(this, 'copied-label') ?? 'Commands copied to clipboard'
    const errorLabel =
      readLumenTextAttribute(this, 'error-label') ?? 'Could not copy commands. Select and copy them manually.'
    const isNew = !copy

    if (!copy) {
      copy = this.ownerDocument.createElement('lumen-copy-button')

      copy.classList.add('ui-terminal__copy')

      copy.setAttribute('size', 'sm')

      copy.setAttribute('variant', 'ghost')

      copy.textContent = 'Copy'
    }

    copy.setAttribute('aria-label', copyLabel)

    copy.setAttribute('label', copyLabel)

    copy.setAttribute('copied-label', copiedLabel)

    copy.setAttribute('error-label', errorLabel)

    copy.setAttribute('value', value)

    syncLumenCopyStateText(copy, copiedLabel, errorLabel)

    if (isNew) actions.append(copy)
  }
}
