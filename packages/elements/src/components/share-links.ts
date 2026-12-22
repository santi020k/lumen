import {
  canLumenShareNatively,
  createLumenShareLinks,
  type LumenShareInput,
  type LumenShareLink,
  type LumenShareResultDetail,
  type LumenShareTarget,
  lumenShareResultEventName,
  lumenShareStartEventName,
  lumenShareTargets,
  requestLumenNativeShare,
  resolveLumenShareUrl,
  restoreLumenShareFocus
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'

const targetLabelAttributes = lumenShareTargets.map(target => `label-${target}`)

export const lumenShareLinksElementConfig = {
  baseClassName: 'ui-share-links',
  defaults: { 'data-slot': 'share-links', role: 'group' },
  observedAttributes: [
    'copied-label',
    'copy',
    'copy-error-label',
    'copy-label',
    'label',
    'native-share',
    'native-share-label',
    'new-tab-label',
    'recovery-label',
    'share-text',
    'share-title',
    'targets',
    'url',
    'variant',
    ...targetLabelAttributes
  ],
  tagName: 'lumen-share-links'
} as const satisfies LumenElementConfig

export type { LumenShareResultDetail } from '@santi020k/lumen-core'

const optionalAttribute = (root: HTMLElement, name: string): string | undefined => root.getAttribute(name) ?? undefined
const isEnabled = (root: HTMLElement, name: string): boolean =>
  root.hasAttribute(name) && root.getAttribute(name) !== 'false'

/**
 * Share actions for one page. The copy action renders a `lumen-copy-button`, so register CopyButton
 * alongside ShareLinks. The native share button appears only where navigator.share exists.
 */
export class LumenShareLinksElement extends LumenElement {
  static override config = lumenShareLinksElementConfig
  private abortController: AbortController | undefined
  /** The group name this element last applied, so an author `aria-label` is never overwritten. */
  private appliedLabel: string | undefined
  private busy = false

  override connectedCallback(): void {
    super.connectedCallback()

    queueMicrotask(() => {
      if (this.isConnected) this.render()
    })
  }

  override disconnectedCallback(): void {
    this.abortController?.abort()

    this.abortController = undefined
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.render()
  }

  /** Applies the `label` name unless the author set a different `aria-label` on the host. */
  private syncGroupLabel(): void {
    const authorLabel = this.getAttribute('aria-label')

    if (authorLabel !== null && authorLabel !== this.appliedLabel) {
      this.appliedLabel = undefined

      return
    }

    this.appliedLabel = this.getAttribute('label') ?? 'Share'

    this.setAttribute('aria-label', this.appliedLabel)
  }

  private render(): void {
    this.abortController?.abort()

    const controller = new AbortController()

    this.abortController = controller

    this.syncGroupLabel()

    this.dataset.variant = this.getAttribute('variant') === 'stacked' ? 'stacked' : 'inline'

    const url = resolveLumenShareUrl(this.getAttribute('url') ?? '', this.ownerDocument.baseURI)

    if (!url) {
      this.replaceChildren()

      return
    }

    const input: LumenShareInput = {
      text: optionalAttribute(this, 'share-text'),
      title: optionalAttribute(this, 'share-title'),
      url
    }
    const list = this.ownerDocument.createElement('ul')

    list.className = 'ui-share-links__list'

    list.setAttribute('role', 'list')

    if (this.getAttribute('copy') !== 'false') list.append(this.createCopyItem(url))

    if (isEnabled(this, 'native-share')) list.append(this.createNativeItem(input, controller.signal))

    const labels: Partial<Record<LumenShareTarget, string | null>> = {}

    for (const target of lumenShareTargets) labels[target] = this.getAttribute(`label-${target}`)

    for (const link of createLumenShareLinks(input, this.getAttribute('targets'), labels))
      list.append(this.createLinkItem(link))

    this.replaceKeepingFocus(list)
  }

  private replaceKeepingFocus(list: HTMLUListElement): void {
    const focused = this.focusedItem()

    this.replaceChildren(list)

    if (focused) this.restoreFocus(list, focused)
  }

  /** Identifies the item that holds focus so a rebuild can return focus to the equivalent control. */
  private focusedItem(): { slot: string; target: string | undefined } | undefined {
    const active = this.ownerDocument.activeElement

    if (!active || active === this || !this.contains(active)) return undefined

    const item = active.closest('.ui-share-links__item')

    if (!(item instanceof HTMLElement) || !item.dataset.slot) return undefined

    return { slot: item.dataset.slot, target: item.dataset.target }
  }

  private restoreFocus(list: HTMLUListElement, focused: { slot: string; target: string | undefined }): void {
    for (const item of list.children) {
      if (!(item instanceof HTMLElement)) continue

      if (item.dataset.slot !== focused.slot || item.dataset.target !== focused.target) continue

      const control = item.firstElementChild

      if (control instanceof HTMLElement && !item.hidden) control.focus()

      return
    }
  }

  private createItem(slot: string): HTMLLIElement {
    const item = this.ownerDocument.createElement('li')

    item.className = 'ui-share-links__item'

    item.dataset.slot = slot

    return item
  }

  private createCopyItem(url: string): HTMLLIElement {
    const item = this.createItem('share-links-copy')
    const copyLabel = this.getAttribute('copy-label') ?? 'Copy link'
    const copy = this.ownerDocument.createElement('lumen-copy-button')

    copy.setAttribute('aria-label', copyLabel)

    copy.setAttribute('label', copyLabel)

    copy.setAttribute('copied-label', this.getAttribute('copied-label') ?? 'Link copied')

    copy.setAttribute('error-label', this.getAttribute('copy-error-label') ?? 'Could not copy the link')

    copy.setAttribute('recovery-label', this.getAttribute('recovery-label') ?? 'Copy the link manually')

    copy.setAttribute('value', url)

    copy.textContent = copyLabel

    item.append(copy)

    return item
  }

  private createLinkItem(link: LumenShareLink): HTMLLIElement {
    const item = this.createItem('share-links-target')
    const anchor = this.ownerDocument.createElement('a')

    item.dataset.target = link.target

    anchor.className = 'ui-share-links__link'

    anchor.dataset.target = link.target

    anchor.href = link.href

    anchor.textContent = link.label

    if (link.newTab) {
      const hint = this.ownerDocument.createElement('span')

      hint.className = 'ui-sr-only'

      hint.textContent = ` ${this.getAttribute('new-tab-label') ?? '(opens in a new tab)'}`

      anchor.target = '_blank'

      anchor.rel = 'noopener noreferrer'

      anchor.append(hint)
    }

    item.append(anchor)

    return item
  }

  private createNativeItem(input: LumenShareInput, signal: AbortSignal): HTMLLIElement {
    const item = this.createItem('share-links-native')
    const button = this.ownerDocument.createElement('button')
    const supported = canLumenShareNatively(this.ownerDocument.defaultView?.navigator)

    button.type = 'button'

    button.className = 'ui-button ui-button--outline ui-button--default-size ui-share-links__native'

    button.dataset.slot = 'button'

    button.dataset.uiShareNative = ''

    const content = this.ownerDocument.createElement('span')

    content.className = 'ui-button__content'

    content.textContent = this.getAttribute('native-share-label') ?? 'Share'

    button.append(content)

    button.hidden = !supported

    item.hidden = !supported

    if (this.busy) button.setAttribute('aria-busy', 'true')

    button.addEventListener(
      'click',
      () => {
        this.share(input).catch(() => undefined)
      },
      { signal }
    )

    item.append(button)

    return item
  }

  private async share(input: LumenShareInput): Promise<void> {
    if (this.busy) return

    this.busy = true

    this.nativeButton()?.focus({ preventScroll: true })
    this.setNativeBusy(true)

    this.dispatchEvent(new CustomEvent(lumenShareStartEventName, { bubbles: true }))

    // requestLumenNativeShare resolves every outcome, so the busy state always clears.
    const result = await requestLumenNativeShare(this.ownerDocument.defaultView?.navigator, input)

    this.busy = false

    this.setNativeBusy(false)

    if (!this.isConnected) return

    // A rebuild while the share was pending may have replaced the button, so look up the current one.
    const button = this.nativeButton()

    if (button) restoreLumenShareFocus(button)

    this.dispatchEvent(
      new CustomEvent<LumenShareResultDetail>(lumenShareResultEventName, { bubbles: true, detail: { result } })
    )
  }

  private nativeButton(): HTMLButtonElement | null {
    return this.querySelector<HTMLButtonElement>('[data-ui-share-native]')
  }

  private setNativeBusy(busy: boolean): void {
    const button = this.nativeButton()

    if (busy) button?.setAttribute('aria-busy', 'true')
    else button?.removeAttribute('aria-busy')
  }
}
