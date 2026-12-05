import { bindLumenRecordTable } from '@santi020k/lumen-core'

import { LumenElement } from './element-base.js'

/** `layout="records"` applies table roles and column labels to the authored table it wraps. */
export class LumenTableBehaviorElement extends LumenElement {
  #releaseRecords: (() => void) | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.#syncRecords()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()

    this.#stopRecords()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (name === 'layout' && this.isConnected) this.#syncRecords()
  }

  #syncRecords(): void {
    if (this.getAttribute('layout') !== 'records') {
      this.#stopRecords()

      return
    }

    this.#releaseRecords ??= bindLumenRecordTable(this)
  }

  #stopRecords(): void {
    this.#releaseRecords?.()

    this.#releaseRecords = undefined
  }
}
