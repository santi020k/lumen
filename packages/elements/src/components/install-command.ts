import {
  bindLumenInstallManagers,
  formatLumenInstallCommand,
  type LumenPackageManager,
  lumenTerminalDefaultPrompt
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'
import { readLumenTextAttribute, syncLumenCopyStateText, whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenInstallCommandElementConfig = {
  baseClassName: 'ui-install-command',
  defaults: { 'data-slot': 'install-command', role: 'group' },
  observedAttributes: [
    'command',
    'copied-label',
    'copy-label',
    'error-label',
    'label',
    'managers',
    'operation',
    'prompt'
  ],
  tagName: 'lumen-install-command'
} as const satisfies LumenElementConfig

const defaultLabel = 'Install command'
const defaultCopiedLabel = 'Command copied to clipboard'
const defaultErrorLabel = 'Could not copy the command. Select and copy it manually.'

/**
 * A one-line command with a copy action. Without the `command` attribute, the authored text is the
 * command, read once the children are parsed so the markup stays readable before the element
 * upgrades. The scrollable command is a region named by `label`. The copy action renders a
 * `lumen-copy-button`, so register CopyButton too; it is left out while the command is empty.
 * Empty or whitespace-only labels fall back to their defaults.
 */
export class LumenInstallCommandElement extends LumenElement {
  static override config: LumenElementConfig = lumenInstallCommandElementConfig
  /** The group name this element last applied, so an author `aria-label` is never overwritten. */
  #appliedLabel: string | undefined
  #actions: HTMLSpanElement | undefined
  #authoredCommand = ''
  #code: HTMLElement | undefined
  #parseWait: AbortController | undefined
  #prompt: HTMLSpanElement | undefined
  #scroll: HTMLSpanElement | undefined
  #managers: HTMLSpanElement | undefined
  #selected: LumenPackageManager = 'pnpm'
  #stop: (() => void) | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    if (this.#code) {
      this.#sync()

      return
    }

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (!this.isConnected) return

      if (!this.#code) this.#render()

      this.#sync()
    })
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#stop?.()
    this.#stop = undefined
    this.#managers?.remove()
    this.#managers = undefined
    super.disconnectedCallback()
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

    scroll.className = 'ui-install-command__scroll'

    scroll.dataset.slot = 'install-command-scroll'

    scroll.tabIndex = 0

    scroll.setAttribute('role', 'region')

    prompt.className = 'ui-install-command__prompt'

    prompt.setAttribute('aria-hidden', 'true')

    code.className = 'ui-install-command__code'

    scroll.append(prompt, code)

    actions.className = 'ui-install-command__actions'

    actions.dataset.slot = 'install-command-actions'

    this.replaceChildren(scroll, actions)

    this.#actions = actions

    this.#code = code

    this.#prompt = prompt

    this.#scroll = scroll
  }

  /** Applies the group name unless the author set a different `aria-label` on the host. */
  #syncGroupLabel(label: string): void {
    const authorLabel = this.getAttribute('aria-label')

    if (authorLabel !== null && authorLabel !== this.#appliedLabel) return

    this.#appliedLabel = label

    this.setAttribute('aria-label', label)
  }

  #sync(): void {
    const code = this.#code
    const prompt = this.#prompt
    const scroll = this.#scroll

    if (!code || !prompt || !scroll) return

    const input = (this.getAttribute('command') ?? this.#authoredCommand).trim()
    const managers = input !== '' && this.hasAttribute('managers') && this.getAttribute('managers') !== 'false'
    if (managers && !this.#managers) {
      this.#managers = this.ownerDocument.createElement('span')
      this.#managers.className = 'ui-install-command__managers'
      this.prepend(this.#managers)
      this.#stop = bindLumenInstallManagers(this.#managers, manager => {
        this.#selected = manager
        this.#sync()
      })
      return
    }
    if (!managers && this.#managers) {
      this.#stop?.()
      this.#stop = undefined
      this.#managers.remove()
      this.#managers = undefined
    }

    const operation = this.getAttribute('operation')
    const command = managers
      ? formatLumenInstallCommand(
          input,
          this.#selected,
          operation === 'exec' || operation === 'dev' ? operation : 'add'
        )
      : input
    const promptText = this.getAttribute('prompt') ?? lumenTerminalDefaultPrompt
    const label = readLumenTextAttribute(this, 'label')
    const groupLabel = label ?? defaultLabel

    this.#syncGroupLabel(groupLabel)

    scroll.setAttribute('aria-label', groupLabel)

    code.textContent = command

    prompt.textContent = promptText

    prompt.hidden = promptText === ''

    this.#syncCopy(command, label)
  }

  /** Keeps one copy button, configured before it connects, and updates it in place afterwards. */
  #syncCopy(command: string, label: string | undefined): void {
    const actions = this.#actions

    if (!actions) return

    let copy = actions.querySelector('lumen-copy-button')

    if (command === '') {
      copy?.remove()

      actions.hidden = true

      return
    }

    actions.hidden = false

    const copyLabel = readLumenTextAttribute(this, 'copy-label') ?? (label ? `Copy ${label}` : 'Copy install command')
    const copiedLabel = readLumenTextAttribute(this, 'copied-label') ?? defaultCopiedLabel
    const errorLabel = readLumenTextAttribute(this, 'error-label') ?? defaultErrorLabel
    const isNew = !copy

    if (!copy) {
      copy = this.ownerDocument.createElement('lumen-copy-button')

      copy.classList.add('ui-install-command__copy')

      copy.setAttribute('size', 'sm')

      copy.setAttribute('variant', 'ghost')

      copy.textContent = 'Copy'
    }

    copy.setAttribute('aria-label', copyLabel)

    copy.setAttribute('label', copyLabel)

    copy.setAttribute('copied-label', copiedLabel)

    copy.setAttribute('error-label', errorLabel)

    copy.setAttribute('value', command)

    syncLumenCopyStateText(copy, copiedLabel, errorLabel)

    if (isNew) actions.append(copy)
  }
}
