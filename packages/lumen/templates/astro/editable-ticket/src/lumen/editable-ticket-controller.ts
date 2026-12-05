import {
  createLumenInlineEditController,
  type LumenInlineEditController,
  type LumenInlineEditState
} from '@santi020k/lumen-core'

type Value = Readonly<{ name: string; venue: string }>

type Field = keyof Value

type Editors = Readonly<Record<Field, LumenInlineEditController>>

const fields = ['name', 'venue'] as const satisfies readonly Field[]

const isField = (value: string | undefined): value is Field => value === 'name' || value === 'venue'

/**
 * Owns the ticket's two InlineEdit fields: it mirrors drafts into the listing, keeps one draft open at
 * a time, and remembers the previous event for Undo. InlineEdit handles each field's keyboard,
 * validation, focus, and saved announcement.
 */
export class LumenEditableTicket extends HTMLElement {
  private value: Value | undefined
  private previous: Value | undefined
  private editors: Editors | undefined
  private controller: AbortController | undefined

  private get<T extends Element>(selector: string, type: new () => T): T {
    const result = this.querySelector<T>(selector)

    if (!(result instanceof type)) throw new Error(`Missing ticket element: ${selector}`)

    return result
  }

  connectedCallback(): void {
    if (this.controller) return

    this.controller = new AbortController()

    const options = { signal: this.controller.signal }

    const create = (field: Field): LumenInlineEditController =>
      createLumenInlineEditController(this.get(`[data-ui-inline-edit][data-field="${field}"]`, HTMLElement), {
        onStateChange: state => {
          this.stateChanged(field, state)
        }
      })

    this.editors = { name: create('name'), venue: create('venue') }

    // Each editor reads its committed value from the rendered field.
    this.value ??= { name: this.editors.name.value, venue: this.editors.venue.value }

    this.addEventListener(
      'input',
      event => {
        const { target } = event

        if (!(target instanceof HTMLInputElement) || !this.value) return

        const field = target.closest<HTMLElement>('[data-field]')?.dataset.field

        // Drafts preview in the listing; only a saved value changes the event.
        if (isField(field)) this.render({ ...this.value, [field]: target.value })
      },
      options
    )

    const undo = this.get('[data-undo]', HTMLButtonElement)

    undo.hidden = false

    undo.addEventListener(
      'click',
      () => {
        this.undo()
      },
      options
    )

    this.render()
  }

  disconnectedCallback(): void {
    this.controller?.abort()

    this.controller = undefined

    // Destroying an editor drops its draft and restores the committed field.
    this.editors?.name.destroy()

    this.editors?.venue.destroy()

    this.editors = undefined

    this.render()
  }

  private editing(): boolean {
    return this.editors?.name.state === 'editing' || this.editors?.venue.state === 'editing'
  }

  private render(value = this.value): void {
    if (!value) return

    const listing = this.get('.ticket-listing', HTMLElement)

    for (const field of fields) {
      for (const node of listing.querySelectorAll(`[data-${field}]`)) node.textContent = value[field]
    }

    this.get('[data-undo]', HTMLButtonElement).disabled = !this.previous || this.editing()
  }

  private stateChanged(field: Field, state: LumenInlineEditState): void {
    if (!this.editors || !this.value) return

    if (state === 'editing') {
      // One draft at a time: opening a field cancels the other draft.
      for (const other of fields) {
        if (other !== field) this.editors[other].cancel()
      }

      this.get('[data-status]', HTMLElement).textContent = ''

      this.render()

      return
    }

    // The editor closed. A new committed value means Save accepted a change; otherwise the draft was
    // cancelled, or saved unchanged, and the listing returns to the committed event.
    const next = this.editors[field].value

    if (next !== this.value[field]) {
      this.previous = this.value

      this.value = { ...this.value, [field]: next }

      this.changed('save')
    }

    this.render()
  }

  private undo(): void {
    if (!this.previous || !this.editors || this.editing()) return

    this.value = this.previous

    this.previous = undefined

    for (const field of fields) this.editors[field].setValue(this.value[field])

    this.render()

    this.get('[data-status]', HTMLElement).textContent = 'Edit undone.'

    this.changed('undo')

    this.get('[data-field="name"] [data-slot="inline-edit-trigger"]', HTMLButtonElement).focus()
  }

  private changed(reason: 'save' | 'undo'): void {
    this.dispatchEvent(
      new CustomEvent('ui:event-change', { bubbles: true, detail: { value: { ...this.value }, reason } })
    )
  }
}

export const registerEditableTickets = (): void => {
  if (!customElements.get('lumen-editable-ticket')) customElements.define('lumen-editable-ticket', LumenEditableTicket)
}
