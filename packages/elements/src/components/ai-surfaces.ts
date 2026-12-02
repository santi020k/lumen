import {
  bindLumenApprovalCard,
  bindLumenMessageActions,
  bindLumenPromptSuggestions,
  bindLumenReasoning,
  createLumenPromptComposerController,
  type LumenMessageFeedback,
  type LumenPromptSuggestion,
  type LumenResolvedPromptSuggestion,
  type LumenStreamStatus,
  normalizeLumenMessageFeedback,
  normalizeLumenPromptLimit,
  normalizeLumenPromptSuggestions,
  normalizeLumenStreamStatus,
  resolveLumenCitationHref
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'
import { syncLumenCopyStateText } from '../parse-ready.js'

const node = <K extends keyof HTMLElementTagNameMap>(
  root: HTMLElement,
  tag: K,
  className = ''
): HTMLElementTagNameMap[K] => {
  const element = root.ownerDocument.createElement(tag)

  element.className = className

  return element
}

/** Writes a button label into its content span, as Astro and React Button markup does. */
const setButtonLabel = (button: HTMLButtonElement, label: string): void => {
  let content = button.querySelector<HTMLSpanElement>(':scope > .ui-button__content')

  if (!content) {
    content = node(button, 'span', 'ui-button__content')

    button.replaceChildren(content)
  }

  content.textContent = label
}

/**
 * Keeps generated controls first, in order, ahead of authored children. A control moves only when it
 * is out of place, so a focused button keeps focus across updates.
 */
const placeLeading = (root: HTMLElement, controls: readonly Element[]): void => {
  let previous: Element | undefined

  for (const control of controls) {
    const expected = previous ? previous.nextSibling : root.firstChild

    if (control !== expected) {
      if (previous) previous.after(control)
      else root.prepend(control)
    }

    previous = control
  }
}

const booleanAttribute = (root: HTMLElement, name: string): boolean =>
  root.hasAttribute(name) && root.getAttribute(name) !== 'false'
const approvalDisabled = (root: HTMLElement): boolean =>
  booleanAttribute(root, 'disabled') || root.dataset.status !== 'pending' || !root.dataset.requestId

abstract class LumenAiSurfaceElement extends LumenElement {
  protected cleanup: (() => void) | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    queueMicrotask(() => {
      if (this.isConnected) this.render()
    })
  }

  override disconnectedCallback(): void {
    this.cleanup?.()

    this.cleanup = undefined
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.render()
  }

  protected abstract render(): void
}

export const lumenPromptComposerElementConfig = {
  baseClassName: 'ui-prompt-composer',
  defaults: { 'data-ui-prompt-composer': '' },
  observedAttributes: [
    'action',
    'disabled',
    'label',
    'max-length',
    'pending',
    'send-label',
    'stop-label',
    'submit-on-enter',
    'value'
  ],
  tagName: 'lumen-prompt-composer'
} as const satisfies LumenElementConfig

export class LumenPromptComposerElement extends LumenAiSurfaceElement {
  static override config = lumenPromptComposerElementConfig
  private form: HTMLFormElement | undefined
  private input: HTMLTextAreaElement | undefined
  private label: HTMLLabelElement | undefined
  private send: HTMLButtonElement | undefined
  private stop: HTMLButtonElement | undefined

  get value(): string {
    return this.input?.value ?? this.getAttribute('value') ?? ''
  }

  set value(value: string) {
    this.setAttribute('value', value)
  }

  override attributeChangedCallback(name?: string): void {
    super.attributeChangedCallback()

    if (name === 'value' && this.input) {
      this.input.defaultValue = this.getAttribute('value') ?? ''

      this.input.value = this.input.defaultValue
    }
  }

  protected override render(): void {
    if (!this.form) this.create()

    const elements = this.elements()

    if (!elements) return

    const { form, input, label, send, stop } = elements

    this.cleanup?.()

    this.dataset.pending = String(booleanAttribute(this, 'pending'))

    this.dataset.disabled = String(booleanAttribute(this, 'disabled'))

    this.dataset.submitOnEnter = String(booleanAttribute(this, 'submit-on-enter'))

    const action = this.getAttribute('action')

    if (action === null) form.removeAttribute('action')
    else form.setAttribute('action', action)

    input.maxLength = normalizeLumenPromptLimit(Number(this.getAttribute('max-length')))

    label.textContent = this.getAttribute('label') ?? 'Message'

    setButtonLabel(send, this.getAttribute('send-label') ?? 'Send')

    setButtonLabel(stop, this.getAttribute('stop-label') ?? 'Stop')

    const controller = createLumenPromptComposerController(this)

    this.cleanup = () => {
      controller.destroy()
    }
  }

  private elements() {
    if (!this.form || !this.input || !this.label || !this.send || !this.stop) return

    return { form: this.form, input: this.input, label: this.label, send: this.send, stop: this.stop }
  }

  private create(): void {
    const children = [...this.childNodes]

    this.form = node(this, 'form', 'ui-form')

    this.form.method = 'post'

    this.label = node(this, 'label', 'ui-label')

    this.input = node(this, 'textarea', 'ui-textarea')

    this.input.id = `prompt-${this.ownerDocument.defaultView?.crypto.randomUUID() ?? crypto.randomUUID()}`

    this.input.rows = 3

    this.input.defaultValue = this.getAttribute('value') ?? ''

    this.input.required = true

    this.input.name = 'prompt'

    this.input.dataset.uiPromptInput = ''

    this.label.htmlFor = this.input.id

    this.send = node(this, 'button', 'ui-button')

    this.send.type = 'submit'

    this.send.dataset.uiPromptSend = ''

    this.stop = node(this, 'button', 'ui-button ui-button--secondary')

    this.stop.type = 'button'

    this.stop.dataset.uiPromptStop = ''

    const actions = node(this, 'div', 'ui-prompt-composer__actions')

    actions.append(this.send, this.stop)

    this.form.append(this.label, this.input, actions, ...children)

    this.append(this.form)
  }
}

export const lumenStreamMessageElementConfig = {
  baseClassName: 'ui-stream-message ui-message ui-message--assistant',
  observedAttributes: ['label', 'status', 'status-label', 'text'],
  role: 'article',
  tagName: 'lumen-stream-message'
} as const satisfies LumenElementConfig

export class LumenStreamMessageElement extends LumenAiSurfaceElement {
  static override config = lumenStreamMessageElementConfig
  private content: HTMLDivElement | undefined
  private statusText: HTMLSpanElement | undefined

  get text(): string {
    return this.content?.textContent ?? this.getAttribute('text') ?? ''
  }

  set text(value: string) {
    this.setAttribute('text', value)
  }

  protected override render(): void {
    if (!this.content) {
      const children = [...this.childNodes]
      const actions = this.querySelector('[slot="actions"]')
      const sources = this.querySelector('[slot="sources"]')

      this.content = node(this, 'div', 'ui-prose')

      this.content.dataset.uiStreamContent = ''

      this.content.setAttribute('aria-live', 'off')

      this.statusText = node(this, 'span')

      this.statusText.setAttribute('role', 'status')

      this.statusText.setAttribute('aria-live', 'polite')

      const footer = node(this, 'div', 'ui-stream-message__actions')

      footer.append(this.statusText)

      if (actions) footer.append(actions)

      this.content.append(...children.filter(child => child !== actions && child !== sources))

      this.append(this.content, footer)

      if (sources) this.append(sources)
    }

    this.dataset.status = this.getAttribute('status') ?? 'idle'

    this.setAttribute('aria-label', this.getAttribute('label') ?? 'Assistant')

    this.content.setAttribute('aria-busy', String(this.dataset.status === 'streaming'))

    if (this.hasAttribute('text')) this.content.textContent = this.getAttribute('text') ?? ''

    if (this.statusText) this.statusText.textContent = this.getAttribute('status-label') ?? 'Ready'
  }
}

export const lumenSourceCitationElementConfig = {
  baseClassName: 'ui-source-citation',
  observedAttributes: ['href', 'label', 'target'],
  tagName: 'lumen-source-citation'
} as const satisfies LumenElementConfig

export class LumenSourceCitationElement extends LumenAiSurfaceElement {
  static override config = lumenSourceCitationElementConfig

  protected override render(): void {
    const href = resolveLumenCitationHref(this.getAttribute('href') ?? '')
    const label = this.getAttribute('label') ?? 'Source'

    if (href) {
      const anchor = node(this, 'a', 'ui-link')

      anchor.href = href

      anchor.rel = 'noopener noreferrer'

      anchor.target = this.getAttribute('target') === '_blank' ? '_blank' : '_self'

      anchor.textContent = label

      this.replaceChildren(anchor)
    } else this.textContent = label
  }
}

export const lumenToolActivityElementConfig = {
  baseClassName: 'ui-tool-activity',
  observedAttributes: ['label', 'open', 'status', 'status-label'],
  tagName: 'lumen-tool-activity'
} as const satisfies LumenElementConfig

export class LumenToolActivityElement extends LumenAiSurfaceElement {
  static override config = lumenToolActivityElementConfig
  private details: HTMLDetailsElement | undefined
  private summary: HTMLElement | undefined
  private statusText: HTMLSpanElement | undefined

  protected override render(): void {
    if (!this.details) this.create()

    if (!this.details || !this.summary || !this.statusText) return

    this.details.open = booleanAttribute(this, 'open')

    this.summary.textContent = this.getAttribute('label') ?? 'Tool activity'

    this.statusText.textContent = this.getAttribute('status-label') ?? 'Queued'

    this.dataset.status = this.getAttribute('status') ?? 'queued'

    this.cleanup?.()

    const toggle = (): void => {
      this.toggleAttribute('open', this.details?.open ?? false)
    }

    this.details.addEventListener('toggle', toggle)

    this.cleanup = () => {
      this.details?.removeEventListener('toggle', toggle)
    }
  }

  private create(): void {
    const children = [...this.childNodes]

    this.details = node(this, 'details', 'ui-collapsible')

    this.summary = node(this, 'summary')

    this.statusText = node(this, 'span')

    this.statusText.setAttribute('role', 'status')

    this.details.append(this.summary, this.statusText, ...children)

    this.append(this.details)
  }
}

const approvalStatusLabel = (root: HTMLElement): string =>
  root.getAttribute('status-label') ?? `Decision: ${root.getAttribute('status') ?? 'pending'}`

export const lumenApprovalCardElementConfig = {
  baseClassName: 'ui-approval-card ui-card',
  defaults: { 'data-ui-approval-card': '' },
  observedAttributes: ['approve-label', 'disabled', 'label', 'reject-label', 'request-id', 'status', 'status-label'],
  role: 'group',
  tagName: 'lumen-approval-card'
} as const satisfies LumenElementConfig

export class LumenApprovalCardElement extends LumenAiSurfaceElement {
  static override config = lumenApprovalCardElementConfig
  private titleElement: HTMLElement | undefined
  private statusText: HTMLSpanElement | undefined
  private approve: HTMLButtonElement | undefined
  private reject: HTMLButtonElement | undefined

  protected override render(): void {
    if (!this.titleElement) this.create()

    const elements = this.elements()

    if (!elements) return

    const { title, statusText, approve, reject } = elements

    title.textContent = this.getAttribute('label') ?? 'Review action'

    this.setAttribute('aria-label', title.textContent)

    statusText.textContent = approvalStatusLabel(this)

    this.dataset.requestId = this.getAttribute('request-id') ?? ''

    this.dataset.status = this.getAttribute('status') ?? 'pending'

    this.dataset.disabled = String(booleanAttribute(this, 'disabled'))

    const disabled = approvalDisabled(this)

    approve.disabled = disabled

    reject.disabled = disabled

    approve.textContent = this.getAttribute('approve-label') ?? 'Approve'

    reject.textContent = this.getAttribute('reject-label') ?? 'Reject'

    this.cleanup?.()

    this.cleanup = bindLumenApprovalCard(this)
  }

  private elements() {
    if (!this.titleElement || !this.statusText || !this.approve || !this.reject) return

    return { title: this.titleElement, statusText: this.statusText, approve: this.approve, reject: this.reject }
  }

  private create(): void {
    const children = [...this.childNodes]

    this.titleElement = node(this, 'strong')

    this.statusText = node(this, 'span')

    this.statusText.setAttribute('role', 'status')

    this.approve = node(this, 'button', 'ui-button')

    this.approve.type = 'button'

    this.approve.dataset.uiApprovalResponse = 'approve'

    this.reject = node(this, 'button', 'ui-button ui-button--secondary')

    this.reject.type = 'button'

    this.reject.dataset.uiApprovalResponse = 'reject'

    const actions = node(this, 'div', 'ui-approval-card__actions')

    actions.append(this.approve, this.reject)

    this.append(this.titleElement, ...children, this.statusText, actions)
  }
}

export const lumenReasoningElementConfig = {
  baseClassName: '',
  observedAttributes: ['collapse-on-complete', 'label', 'open', 'status'],
  tagName: 'lumen-reasoning'
} as const satisfies LumenElementConfig

interface ReasoningParts {
  details: HTMLDetailsElement
  label: HTMLSpanElement
}

/**
 * Collapsible model reasoning in a native `<details class="ui-reasoning">`. It opens while
 * `status="streaming"` and closes once when streaming ends, unless `collapse-on-complete="false"`;
 * the person's own toggle always wins. Children become the reasoning content, and the host's `open`
 * attribute follows the disclosure.
 */
export class LumenReasoningElement extends LumenAiSurfaceElement {
  static override config = lumenReasoningElementConfig
  private parts: ReasoningParts | undefined

  override attributeChangedCallback(name?: string): void {
    super.attributeChangedCallback()

    // Only an `open` change moves the disclosure; status changes go through the core transition.
    if (name === 'open' && this.parts) this.parts.details.open = booleanAttribute(this, 'open')
  }

  protected override render(): void {
    const status = normalizeLumenStreamStatus(this.getAttribute('status'), 'complete')
    const { details, label } = this.parts ?? this.create(status)

    // Bind once per connection and before syncing, so a status changed while disconnected still
    // runs its transition.
    if (!this.cleanup) this.bind(details)

    label.textContent = this.getAttribute('label') ?? 'Reasoning'

    details.dataset.collapseOnComplete = String(this.getAttribute('collapse-on-complete') !== 'false')

    // The core binding watches data-status, so updates keep the open state and the person's choice.
    details.dataset.status = status
  }

  private bind(details: HTMLDetailsElement): void {
    const release = bindLumenReasoning(details)
    const reflect = (): void => {
      if (details.open === booleanAttribute(this, 'open')) return

      if (details.open) this.setAttribute('open', '')
      else this.removeAttribute('open')
    }

    details.addEventListener('toggle', reflect)

    this.cleanup = () => {
      release()

      details.removeEventListener('toggle', reflect)
    }
  }

  private create(status: LumenStreamStatus): ReasoningParts {
    const children = [...this.childNodes]
    const details = node(this, 'details', 'ui-reasoning')
    const summary = this.ownerDocument.createElement('summary')
    const label = node(this, 'span', 'ui-reasoning__label')
    const content = node(this, 'div', 'ui-reasoning__content')

    details.dataset.uiReasoning = ''

    details.dataset.status = status

    details.open = this.hasAttribute('open') ? booleanAttribute(this, 'open') : status === 'streaming'

    content.dataset.uiReasoningContent = ''

    content.setAttribute('aria-busy', String(status === 'streaming'))

    content.setAttribute('aria-live', 'off')

    content.append(...children)

    summary.append(label)

    details.append(summary, content)

    this.append(details)

    this.parts = { details, label }

    return this.parts
  }
}

export const lumenMessageActionsElementConfig = {
  baseClassName: 'ui-message-actions',
  defaults: { 'data-ui-message-actions': '' },
  observedAttributes: [
    'copied-label',
    'copy-error-label',
    'copy-label',
    'copy-value',
    'disabled',
    'feedback',
    'label',
    'message-id',
    'negative-label',
    'positive-label',
    'retry',
    'retry-label',
    'show-feedback'
  ],
  role: 'group',
  tagName: 'lumen-message-actions'
} as const satisfies LumenElementConfig

interface MessageActionControls {
  copy: HTMLElement
  negative: HTMLButtonElement
  positive: HTMLButtonElement
  retry: HTMLButtonElement
}

const messageAction = (root: HTMLElement, action: 'negative' | 'positive' | 'retry'): HTMLButtonElement => {
  const button = node(root, 'button', 'ui-button ui-button--ghost ui-button--icon')

  button.type = 'button'

  button.dataset.slot = 'button'

  button.dataset.uiMessageAction = action

  return button
}

/**
 * Copy, retry, and rating actions for one message. The copy action renders a `lumen-copy-button`, so
 * registering MessageActions also registers CopyButton. Retry dispatches `ui:message-retry` and a
 * rating dispatches the cancelable `ui:message-feedback` from the host; an uncanceled rating updates
 * `data-feedback` and the `feedback` property. Authored children follow the built-in actions.
 */
export class LumenMessageActionsElement extends LumenAiSurfaceElement {
  static override config = lumenMessageActionsElementConfig
  private controls: MessageActionControls | undefined

  /** The current rating, including one the person chose; null when the message is unrated. */
  get feedback(): LumenMessageFeedback | null {
    return normalizeLumenMessageFeedback(this.dataset.feedback ?? this.getAttribute('feedback'))
  }

  /** Replaces the rating, as an application does after canceling `ui:message-feedback`. */
  set feedback(value: LumenMessageFeedback | null) {
    this.setAttribute('feedback', normalizeLumenMessageFeedback(value) ?? '')
  }

  override attributeChangedCallback(name?: string): void {
    // Only a `feedback` change replaces the rating, so other updates keep the person's choice.
    if (name === 'feedback' && this.controls) this.applyFeedback()

    super.attributeChangedCallback()
  }

  protected override render(): void {
    const { copy, negative, positive, retry } = this.controls ?? this.create()
    const copyValue = this.getAttribute('copy-value')
    const shown: Element[] = []

    this.setAttribute('aria-label', this.getAttribute('label') ?? 'Message actions')

    this.dataset.messageId = this.getAttribute('message-id') ?? ''

    this.dataset.disabled = String(booleanAttribute(this, 'disabled'))

    if (copyValue !== null) {
      this.configureCopy(copy, copyValue)

      shown.push(copy)
    }

    if (booleanAttribute(this, 'retry')) shown.push(retry)

    if (this.getAttribute('show-feedback') !== 'false') shown.push(positive, negative)

    setButtonLabel(retry, this.getAttribute('retry-label') ?? 'Retry')

    setButtonLabel(positive, this.getAttribute('positive-label') ?? 'Good response')

    setButtonLabel(negative, this.getAttribute('negative-label') ?? 'Bad response')

    for (const control of [copy, retry, positive, negative]) {
      if (!shown.includes(control)) control.remove()
    }

    placeLeading(this, shown)

    // Binding syncs the disabled and pressed states of the controls just placed.
    this.cleanup?.()

    this.cleanup = bindLumenMessageActions(this)
  }

  private applyFeedback(): void {
    this.dataset.feedback = normalizeLumenMessageFeedback(this.getAttribute('feedback')) ?? ''
  }

  /** Updates the copy action in place, before and after CopyButton moves its text into slots. */
  private configureCopy(copy: HTMLElement, value: string): void {
    const label = this.getAttribute('copy-label') ?? 'Copy'
    const copiedLabel = this.getAttribute('copied-label') ?? 'Copied'
    const errorLabel = this.getAttribute('copy-error-label') ?? 'Could not copy'
    const idle = copy.querySelector('[data-slot="copy-idle"]')

    copy.setAttribute('aria-label', label)

    copy.setAttribute('label', label)

    copy.setAttribute('copied-label', copiedLabel)

    copy.setAttribute('error-label', errorLabel)

    copy.setAttribute('value', value)

    if (idle) idle.textContent = label
    else copy.textContent = label

    syncLumenCopyStateText(copy, copiedLabel, errorLabel)
  }

  private create(): MessageActionControls {
    const copy = this.ownerDocument.createElement('lumen-copy-button')

    copy.setAttribute('size', 'icon')

    copy.setAttribute('variant', 'ghost')

    this.controls = {
      copy,
      negative: messageAction(this, 'negative'),
      positive: messageAction(this, 'positive'),
      retry: messageAction(this, 'retry')
    }

    this.applyFeedback()

    return this.controls
  }
}

export const lumenPromptSuggestionsElementConfig = {
  baseClassName: 'ui-prompt-suggestions',
  defaults: { 'data-ui-prompt-suggestions': '' },
  observedAttributes: ['disabled', 'label', 'submit-on-select', 'suggestions', 'target'],
  role: 'group',
  tagName: 'lumen-prompt-suggestions'
} as const satisfies LumenElementConfig

/** Reads the `suggestions` JSON attribute; invalid JSON and entries without a label are dropped. */
const parseSuggestionsAttribute = (value: string | null): LumenResolvedPromptSuggestion[] => {
  if (value === null) return []

  try {
    const parsed: unknown = JSON.parse(value)

    return normalizeLumenPromptSuggestions(parsed)
  } catch {
    return []
  }
}

const suggestionButton = (root: HTMLElement): HTMLButtonElement => {
  const button = node(root, 'button', 'ui-button ui-button--outline ui-button--sm')

  button.type = 'button'

  button.dataset.slot = 'button'

  button.dataset.uiPromptSuggestion = ''

  return button
}

const isVisibleChild = (child: ChildNode): boolean =>
  child.nodeType === child.ELEMENT_NODE || (child.nodeType === child.TEXT_NODE && Boolean(child.textContent?.trim()))

/**
 * Starter prompts. Pass `suggestions` as a JSON array of `{ label, value? }` objects or through the
 * `suggestions` property. Choosing one dispatches the cancelable `ui:prompt-suggestion` from the host;
 * unless it is canceled, a `target` naming a PromptComposer (its host, form, or textarea id) is filled,
 * and `submit-on-select` sends it. The host is hidden while it has no suggestions and no children.
 */
export class LumenPromptSuggestionsElement extends LumenAiSurfaceElement {
  static override config = lumenPromptSuggestionsElementConfig
  private readonly buttons: HTMLButtonElement[] = []
  /** True while this element, not the author, set `hidden` for an empty group. */
  private hiddenWhileEmpty = false
  private suggestionData: readonly LumenResolvedPromptSuggestion[] | undefined

  get suggestions(): readonly LumenResolvedPromptSuggestion[] {
    const items = this.suggestionData ?? parseSuggestionsAttribute(this.getAttribute('suggestions'))

    return items.map(item => ({ ...item }))
  }

  /** Takes precedence over the `suggestions` attribute; `undefined` returns to it. */
  set suggestions(value: readonly LumenPromptSuggestion[] | undefined) {
    this.suggestionData = value === undefined ? undefined : normalizeLumenPromptSuggestions(value)

    if (this.isConnected) this.render()
  }

  protected override render(): void {
    const items = this.suggestions
    const target = this.getAttribute('target')

    for (const button of this.buttons.splice(items.length)) button.remove()

    for (const [index, item] of items.entries()) {
      const button = this.buttons[index] ?? suggestionButton(this)

      button.dataset.value = item.value

      setButtonLabel(button, item.label)

      this.buttons[index] = button
    }

    placeLeading(this, this.buttons)

    this.setAttribute('aria-label', this.getAttribute('label') ?? 'Suggested prompts')

    this.dataset.disabled = String(booleanAttribute(this, 'disabled'))

    this.dataset.submitOnSelect = String(booleanAttribute(this, 'submit-on-select'))

    if (target === null) this.removeAttribute('data-target')
    else this.dataset.target = target

    this.syncHidden()

    // Binding syncs the disabled state of the buttons just placed.
    this.cleanup?.()

    this.cleanup = bindLumenPromptSuggestions(this)
  }

  /** Hides an empty group, as Astro and React render nothing, without overriding an author's `hidden`. */
  private syncHidden(): void {
    const empty = this.buttons.length === 0 && ![...this.childNodes].some(isVisibleChild)

    if (empty && !this.hidden) {
      this.hidden = true

      this.hiddenWhileEmpty = true
    } else if (!empty && this.hiddenWhileEmpty) {
      this.hidden = false

      this.hiddenWhileEmpty = false
    }
  }
}
