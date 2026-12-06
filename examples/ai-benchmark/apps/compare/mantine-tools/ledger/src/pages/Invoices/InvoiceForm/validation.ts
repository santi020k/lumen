import type { InvoiceStatus } from '../../../data'

export interface InvoiceFormValues {
  clientId: string | null
  amount: number | string
  dueDate: string
  status: InvoiceStatus
}

export type InvoiceFormField = keyof InvoiceFormValues

export type InvoiceFormErrors = Partial<Record<InvoiceFormField, string>>

export const EMPTY_INVOICE: InvoiceFormValues = { clientId: null, amount: '', dueDate: '', status: 'draft' }

// Rule order decides which invalid field receives focus first.
const RULES: { field: InvoiceFormField; check: (values: InvoiceFormValues) => string | null }[] = [
  { field: 'clientId', check: ({ clientId }) => (clientId ? null : 'Choose a client') },
  {
    field: 'amount',
    check: ({ amount }) => {
      if (amount === '' || typeof amount !== 'number' || Number.isNaN(amount)) return 'Enter an amount'
      if (amount <= 0) return 'Amount must be greater than $0'
      return null
    }
  },
  {
    field: 'dueDate',
    check: ({ dueDate }) => {
      if (dueDate === '') return 'Enter a due date'
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate))) return 'Enter a valid date'
      return null
    }
  }
]

export function validateInvoice(values: InvoiceFormValues): InvoiceFormErrors {
  const errors: InvoiceFormErrors = {}
  for (const rule of RULES) {
    const message = rule.check(values)
    if (message) errors[rule.field] = message
  }
  return errors
}

export function firstInvalidField(errors: InvoiceFormErrors): InvoiceFormField | undefined {
  return RULES.find((rule) => errors[rule.field])?.field
}
