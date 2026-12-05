import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  ErrorSummary,
  Field,
  FieldError,
  Input,
  Label,
  NumberField,
  Select
} from '@santi020k/lumen-react'
import { useId } from 'react'
import type { Client, InvoiceStatus } from './data'
import { isInvoiceStatus, statusOptions } from './lib'

export interface InvoiceDraft {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface InvoiceDialogProps {
  clients: readonly Client[]
  /** Changes on every opening so the form starts from fresh values. */
  formKey: string
  onOpenChange: (open: boolean) => void
  onSave: (draft: InvoiceDraft) => void
  open: boolean
}

interface FieldErrorLike {
  message: string
  name: string
}

const errorFor = (fields: readonly FieldErrorLike[], name: string): string | undefined =>
  fields.find(field => field.name === name)?.message

const readString = (values: FormData, key: string): string => {
  const value = values.get(key)

  return typeof value === 'string' ? value : ''
}

const MESSAGES = {
  client: 'Choose a client.',
  amountRequired: 'Enter an amount.',
  amountMin: 'Amount must be greater than 0.',
  dueDate: 'Enter a due date.',
  status: 'Choose a status.'
} as const

export const InvoiceDialog = ({ clients, formKey, onOpenChange, onSave, open }: InvoiceDialogProps) => {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  const submit = async (values: FormData): Promise<Record<string, string> | undefined> => {
    const errors: Record<string, string> = {}
    const clientId = readString(values, 'clientId')
    const amountText = readString(values, 'amount').trim()
    const amount = Number(amountText)
    const dueDate = readString(values, 'dueDate')
    const status = readString(values, 'status')

    if (!clients.some(client => client.id === clientId)) errors.clientId = MESSAGES.client
    if (amountText === '' || !Number.isFinite(amount)) errors.amount = MESSAGES.amountRequired
    else if (amount <= 0) errors.amount = MESSAGES.amountMin
    if (!dueDate) errors.dueDate = MESSAGES.dueDate
    if (!isInvoiceStatus(status)) errors.status = MESSAGES.status

    if (Object.keys(errors).length > 0 || !isInvoiceStatus(status)) return errors

    onSave({ clientId, amount: Math.round(amount * 100) / 100, dueDate, status })

    return undefined
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="responsive"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <DialogForm key={formKey} submit={submit} failureMessage="The invoice was not saved. Try again.">
        {({ errors, pending }) => {
          const clientError = errorFor(errors.fields, 'clientId')
          const amountError = errorFor(errors.fields, 'amount')
          const dueError = errorFor(errors.fields, 'dueDate')
          const statusError = errorFor(errors.fields, 'status')

          return (
            <>
              <DialogHeader>
                <DialogTitle id={titleId}>New invoice</DialogTitle>
                <p id={descriptionId} className="lg-muted">
                  Bill a client for completed work. Fields marked with * are required.
                </p>
              </DialogHeader>
              <DialogBody>
                <div className="lg-form-stack">
                  <ErrorSummary id={`${id}-errors`} heading="Check these fields" errors={errors} />

                  <Field invalid={clientError !== undefined}>
                    <Label htmlFor={`${id}-client`}>Client *</Label>
                    <Select
                      id={`${id}-client`}
                      name="clientId"
                      required
                      placeholder="Choose a client"
                      defaultValue=""
                      options={clients.map(client => ({ value: client.id, label: client.name }))}
                      aria-describedby={clientError ? `${id}-client-error` : undefined}
                      data-error-required={MESSAGES.client}
                    />
                    <FieldError id={`${id}-client-error`} message={clientError} />
                  </Field>

                  <div className="lg-form-row">
                    <Field invalid={amountError !== undefined}>
                      <Label htmlFor={`${id}-amount`}>Amount (USD) *</Label>
                      <NumberField
                        id={`${id}-amount`}
                        name="amount"
                        min={0.01}
                        step={0.01}
                        required
                        inputMode="decimal"
                        autoComplete="off"
                        aria-invalid={amountError ? true : undefined}
                        aria-describedby={amountError ? `${id}-amount-error` : undefined}
                        data-error-required={MESSAGES.amountRequired}
                        data-error-min={MESSAGES.amountMin}
                      />
                      <FieldError id={`${id}-amount-error`} message={amountError} />
                    </Field>

                    <Field invalid={dueError !== undefined}>
                      <Label htmlFor={`${id}-due`}>Due date *</Label>
                      <Input
                        id={`${id}-due`}
                        name="dueDate"
                        type="date"
                        required
                        aria-invalid={dueError ? true : undefined}
                        aria-describedby={dueError ? `${id}-due-error` : undefined}
                        data-error-required={MESSAGES.dueDate}
                      />
                      <FieldError id={`${id}-due-error`} message={dueError} />
                    </Field>
                  </div>

                  <Field invalid={statusError !== undefined}>
                    <Label htmlFor={`${id}-status`}>Status</Label>
                    <Select
                      id={`${id}-status`}
                      name="status"
                      required
                      defaultValue="draft"
                      options={statusOptions.map(option => ({ value: option.value, label: option.label }))}
                      aria-describedby={statusError ? `${id}-status-error` : undefined}
                    />
                    <FieldError id={`${id}-status-error`} message={statusError} />
                  </Field>
                </div>
              </DialogBody>
              <DialogFooter>
                <DialogClose variant="outline">Cancel</DialogClose>
                <Button type="submit" loading={pending}>
                  Create invoice
                </Button>
              </DialogFooter>
            </>
          )
        }}
      </DialogForm>
    </Dialog>
  )
}
