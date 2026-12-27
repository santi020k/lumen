import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

export const lumenVoiceRecorderElementConfig = {
  baseClassName: 'ui-voice-recorder',
  defaults: { 'data-slot': 'voice-recorder' },
  observedAttributes: ['disabled', 'fallback', 'label', 'labels', 'max-seconds', 'name'],
  role: 'group',
  tagName: 'lumen-voice-recorder'
} as const satisfies LumenElementConfig

/** A microphone field that keeps the recorded audio on this device until the form submits. */
export class LumenVoiceRecorderElement extends LumenElement {
  static override config = lumenVoiceRecorderElementConfig

  #cleanup: (() => void) | undefined
  #revision = 0

  override connectedCallback(): void {
    super.connectedCallback()

    this.#render()

    void this.#load(++this.#revision)
  }

  override disconnectedCallback(): void {
    this.#revision += 1

    this.#cleanup?.()

    this.#cleanup = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.#render()
  }

  #render(): void {
    const fallback = this.querySelector('[data-voice-fallback]') ?? this.ownerDocument.createElement('p')

    fallback.setAttribute('data-voice-fallback', '')

    fallback.textContent = this.getAttribute('fallback') ?? 'Recording unavailable. Type a message instead.'

    if (!fallback.parentNode) this.prepend(fallback)

    setAttributeIfChanged(this, 'aria-label', this.getAttribute('label') ?? 'Voice note')

    for (const key of ['labels', 'max-seconds', 'name'])
      setAttributeIfChanged(this, `data-${key}`, this.getAttribute(key))

    this.toggleAttribute('data-disabled', this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false')
  }

  async #load(revision: number): Promise<void> {
    try {
      const { bindLumenVoiceRecorder } = await import('@santi020k/lumen-core/voice-recorder')

      if (this.#revision === revision) this.#cleanup = bindLumenVoiceRecorder(this)
    } catch {
      // A missing bundle leaves the text alternative in place.
    }
  }
}
