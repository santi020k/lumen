/** The host maps a name to a focus target. A label adds context to the summary only. */
export interface LumenFieldError {
  name: string
  message: string
  label?: string
  focusable?: boolean
}

export interface LumenFormErrors {
  fields: LumenFieldError[]
  form: string[]
}

export enum LumenSubmitStatus {
  Idle,
  Submitting,
  Invalid,
  Failed,
  Succeeded
}

export interface LumenFormSubmission {
  validate?: () => LumenFormErrors
  submit: () => Promise<LumenFormErrors>
  failureMessage: string
}

export const normalizeLumenFormErrors = (errors: LumenFormErrors): LumenFormErrors => {
  const fields: LumenFieldError[] = []
  for (const field of errors.fields) {
    const name = field.name.trim()
    const message = field.message.trim()
    if (name && message) {
      fields.push({ name, message, label: field.label?.trim() ?? '', focusable: field.focusable !== false })
    }
  }
  return { fields, form: errors.form.map(message => message.trim()).filter(message => message.length > 0) }
}

export interface LumenSummaryRow {
  message: string
  name: string
}

export const lumenSummaryRows = (errors: LumenFormErrors): LumenSummaryRow[] => {
  const normalized = normalizeLumenFormErrors(errors)
  const rows: LumenSummaryRow[] = []
  for (const message of normalized.form) rows.push({ message, name: '' })
  for (const field of normalized.fields) {
    const message = field.label ? `${field.label}: ${field.message}` : field.message
    rows.push({ message, name: field.focusable ? field.name : '' })
  }
  return rows
}

const hasErrors = (errors: LumenFormErrors): boolean => errors.fields.length > 0 || errors.form.length > 0

/** Keep in @State. The app owns the draft, validation rules and network request. */
export class LumenFormState {
  errors: LumenFormErrors = { fields: [], form: [] }
  status: LumenSubmitStatus = LumenSubmitStatus.Idle
  private generation = 0

  get pending(): boolean {
    return this.status === LumenSubmitStatus.Submitting
  }

  message(name: string): string {
    const key = name.trim()
    return this.errors.fields.find(field => field.name === key)?.message ?? ''
  }

  /** A late response describes an old draft. Keep unrelated errors visible. */
  edit(name: string): void {
    this.generation += 1
    const key = name.trim()
    this.errors = { fields: this.errors.fields.filter(field => field.name !== key), form: this.errors.form }
    this.status = hasErrors(this.errors) ? LumenSubmitStatus.Invalid : LumenSubmitStatus.Idle
  }

  reset(): void {
    this.generation += 1
    this.errors = { fields: [], form: [] }
    this.status = LumenSubmitStatus.Idle
  }

  async submit(options: LumenFormSubmission): Promise<boolean> {
    if (this.pending) return false
    this.generation += 1
    const attempt = this.generation
    this.status = LumenSubmitStatus.Submitting
    this.errors = { fields: [], form: [] }
    try {
      if (options.validate) {
        const local = normalizeLumenFormErrors(options.validate())
        if (this.generation !== attempt) return false
        if (hasErrors(local)) {
          this.errors = local
          this.status = LumenSubmitStatus.Invalid
          return false
        }
      }
      const result = await options.submit()
      if (this.generation !== attempt) return false
      this.errors = normalizeLumenFormErrors(result)
      const valid = !hasErrors(this.errors)
      this.status = valid ? LumenSubmitStatus.Succeeded : LumenSubmitStatus.Invalid
      return valid
    } catch {
      if (this.generation === attempt) {
        this.errors = normalizeLumenFormErrors({ fields: [], form: [options.failureMessage] })
        this.status = LumenSubmitStatus.Failed
      }
      return false
    }
  }
}
