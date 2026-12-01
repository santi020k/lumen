import { lumenTerminalDefaultPrompt } from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'

export const lumenInstallCommandElementConfig = {
  baseClassName: 'ui-install-command',
  defaults: { 'data-slot': 'install-command', role: 'group' },
  observedAttributes: ['command', 'copied-label', 'copy-label', 'error-label', 'label', 'prompt'],
  tagName: 'lumen-install-command'
} as const satisfies LumenElementConfig

/**
 * A one-line command with a copy action. Without the `command` attribute, the authored text is the
 * command, so the markup stays readable before the element upgrades. The copy action renders a
 * `lumen-copy-button`, so register CopyButton too.
 */
export class LumenInstallCommandElement extends LumenElement {
  static override config: LumenElementConfig = lumenInstallCommandElementConfig
  /** The group name this element last applied, so an author `aria-label` is never overwritten. */
  #appliedLabel: string | undefined
  #authoredCommand = ''
  #code: HTMLElement | undefined
  #copy: HTMLElement | undefined
  #prompt: HTMLSpanElement | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    if (!this.#code) this.#render()

    this.#sync()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && this.#code && previousValue !== value) this.#sync()
  }

  #render(): void {
    this.#authoredCommand = this.textContent.trim()

    const scroll = this.ownerDocument.createElement('span')
    const prompt = this.ownerDocument.createElement('span')
    const code = this.ownerDocument.createElement('code')
    const actions = this.ownerDocument.createElement('span')
    const copy = this.ownerDocument.createElement('lumen-copy-button')

    scroll.className = 'ui-install-command__scroll'

    scroll.dataset.slot = 'install-command-scroll'

    scroll.tabIndex = 0

    prompt.className = 'ui-install-command__prompt'

    prompt.setAttribute('aria-hidden', 'true')

    code.className = 'ui-install-command__code'

    scroll.append(prompt, code)

    actions.className = 'ui-install-command__actions'

    actions.dataset.slot = 'install-command-actions'

    copy.classList.add('ui-install-command__copy')

    copy.setAttribute('size', 'sm')

    copy.setAttribute('variant', 'ghost')

    copy.textContent = 'Copy'

    actions.append(copy)

    this.replaceChildren(scroll, actions)

    this.#code = code

    this.#copy = copy

    this.#prompt = prompt
  }

  /** Applies the `label` name unless the author set a different `aria-label` on the host. */
  #syncGroupLabel(label: string | null): void {
    const authorLabel = this.getAttribute('aria-label')

    if (authorLabel !== null && authorLabel !== this.#appliedLabel) return

    this.#appliedLabel = label ?? 'Install command'

    this.setAttribute('aria-label', this.#appliedLabel)
  }

  #sync(): void {
    const code = this.#code
    const copy = this.#copy
    const prompt = this.#prompt

    if (!code || !copy || !prompt) return

    const command = this.getAttribute('command') ?? this.#authoredCommand
    const promptText = this.getAttribute('prompt') ?? lumenTerminalDefaultPrompt
    const label = this.getAttribute('label')
    const copyLabel = this.getAttribute('copy-label') ?? (label === null ? 'Copy install command' : `Copy ${label}`)

    this.#syncGroupLabel(label)

    code.textContent = command

    prompt.textContent = promptText

    prompt.hidden = promptText === ''

    copy.setAttribute('aria-label', copyLabel)

    copy.setAttribute('label', copyLabel)

    copy.setAttribute('copied-label', this.getAttribute('copied-label') ?? 'Command copied to clipboard')

    copy.setAttribute('error-label', this.getAttribute('error-label') ?? 'Could not copy the command. Select and copy it manually.')

    copy.setAttribute('value', command)
  }
}
