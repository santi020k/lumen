import { useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import type { Member, Project, ProjectStatus } from '../data'
import { isValidISODate, STATUS_LABELS, STATUS_ORDER } from '../lib/format'
import type { ProjectInput } from '../types'

interface FormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

type ValidatedField = 'name' | 'dueDate' | 'budget'
type FormErrors = Partial<Record<ValidatedField, string>>

const FIELD_ORDER: ValidatedField[] = ['name', 'dueDate', 'budget']

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const name = values.name.trim()
  if (name === '') errors.name = 'Enter a project name.'
  else if (name.length > 80) errors.name = 'Keep the name to 80 characters or fewer.'

  if (values.dueDate === '') errors.dueDate = 'Choose a due date.'
  else if (!isValidISODate(values.dueDate)) errors.dueDate = 'Enter a valid date.'

  const budget = values.budget.trim()
  if (budget === '') errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(Number(budget))) errors.budget = 'Budget must be a number.'
  else if (Number(budget) < 0) errors.budget = 'Budget can’t be negative.'

  return errors
}

function initialValues(project: Project | undefined, members: Member[]): FormValues {
  if (project) {
    return {
      name: project.name,
      ownerId: project.ownerId,
      status: project.status,
      dueDate: project.dueDate,
      budget: String(project.budget),
      description: project.description
    }
  }
  return {
    name: '',
    ownerId: members[0]?.id ?? '',
    status: 'planning',
    dueDate: '',
    budget: '',
    description: ''
  }
}

interface ProjectDialogProps {
  project?: Project
  members: Member[]
  onSubmit: (input: ProjectInput) => void
  onClose: () => void
  returnFocusRef?: RefObject<HTMLElement | null>
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

export function ProjectDialog({
  project,
  members,
  onSubmit,
  onClose,
  returnFocusRef,
  fallbackFocusRef
}: ProjectDialogProps) {
  const [values, setValues] = useState<FormValues>(() => initialValues(project, members))
  const [touched, setTouched] = useState<Partial<Record<ValidatedField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const id = useId()

  const nameRef = useRef<HTMLInputElement>(null)
  const dueDateRef = useRef<HTMLInputElement>(null)
  const budgetRef = useRef<HTMLInputElement>(null)
  const fieldRefs: Record<ValidatedField, RefObject<HTMLInputElement | null>> = {
    name: nameRef,
    dueDate: dueDateRef,
    budget: budgetRef
  }

  const errors = validate(values)
  const visibleError = (field: ValidatedField): string | undefined =>
    submitted || touched[field] ? errors[field] : undefined

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const markTouched = (field: ValidatedField) => {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const firstInvalid = FIELD_ORDER.find((field) => errors[field])
    if (firstInvalid) {
      fieldRefs[firstInvalid].current?.focus()
      return
    }
    onSubmit({
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget: Number(values.budget.trim()),
      description: values.description.trim()
    })
  }

  const fieldId = (name: string) => `${id}-${name}`
  const errorId = (name: string) => `${id}-${name}-error`
  const describedBy = (field: ValidatedField, hintId?: string) =>
    [hintId, visibleError(field) ? errorId(field) : undefined].filter(Boolean).join(' ') || undefined

  const renderError = (field: ValidatedField) => {
    const message = visibleError(field)
    if (!message) return null
    return (
      <p id={errorId(field)} className="field__error">
        <Icon name="alert" size={14} />
        {message}
      </p>
    )
  }

  const isEdit = project !== undefined

  return (
    <Dialog
      title={isEdit ? 'Edit project' : 'New project'}
      description={isEdit ? `Update the details for ${project.name}.` : 'Add a project to track its progress and budget.'}
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      fallbackFocusRef={fallbackFocusRef}
    >
      <form className="dialog__form" noValidate onSubmit={handleSubmit}>
        <div className="dialog__body">
          <p className="field__hint">
            Fields marked with <span aria-hidden="true">*</span>
            <span className="sr-only">an asterisk</span> are required.
          </p>

          <div className="field">
            <label className="field__label" htmlFor={fieldId('name')}>
              Name<span className="field__required" aria-hidden="true">*</span>
            </label>
            <input
              ref={nameRef}
              id={fieldId('name')}
              className="input"
              type="text"
              autoComplete="off"
              required
              value={values.name}
              aria-invalid={visibleError('name') ? true : undefined}
              aria-describedby={describedBy('name')}
              onChange={(event) => update('name', event.target.value)}
              onBlur={() => markTouched('name')}
            />
            {renderError('name')}
          </div>

          <div className="form-grid">
            <div className="field">
              <label className="field__label" htmlFor={fieldId('owner')}>
                Owner
              </label>
              <span className="select-wrap">
                <select
                  id={fieldId('owner')}
                  className="select"
                  value={values.ownerId}
                  onChange={(event) => update('ownerId', event.target.value)}
                >
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} · {member.role}
                    </option>
                  ))}
                </select>
                <Icon name="chevron-down" size={16} />
              </span>
            </div>

            <div className="field">
              <label className="field__label" htmlFor={fieldId('status')}>
                Status
              </label>
              <span className="select-wrap">
                <select
                  id={fieldId('status')}
                  className="select"
                  value={values.status}
                  onChange={(event) => {
                    const next = STATUS_ORDER.find((status) => status === event.target.value)
                    if (next) update('status', next)
                  }}
                >
                  {STATUS_ORDER.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <Icon name="chevron-down" size={16} />
              </span>
            </div>

            <div className="field">
              <label className="field__label" htmlFor={fieldId('dueDate')}>
                Due date<span className="field__required" aria-hidden="true">*</span>
              </label>
              <input
                ref={dueDateRef}
                id={fieldId('dueDate')}
                className="input"
                type="date"
                required
                value={values.dueDate}
                aria-invalid={visibleError('dueDate') ? true : undefined}
                aria-describedby={describedBy('dueDate')}
                onChange={(event) => update('dueDate', event.target.value)}
                onBlur={() => markTouched('dueDate')}
              />
              {renderError('dueDate')}
            </div>

            <div className="field">
              <label className="field__label" htmlFor={fieldId('budget')}>
                Budget (USD)<span className="field__required" aria-hidden="true">*</span>
              </label>
              <input
                ref={budgetRef}
                id={fieldId('budget')}
                className="input"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                required
                placeholder="0"
                value={values.budget}
                aria-invalid={visibleError('budget') ? true : undefined}
                aria-describedby={describedBy('budget', fieldId('budget-hint'))}
                onChange={(event) => update('budget', event.target.value)}
                onBlur={() => markTouched('budget')}
              />
              <p id={fieldId('budget-hint')} className="field__hint">
                0 or more.
              </p>
              {renderError('budget')}
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor={fieldId('description')}>
              Description<span className="field__optional">(optional)</span>
            </label>
            <textarea
              id={fieldId('description')}
              className="textarea"
              rows={4}
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
            />
          </div>
        </div>

        <div className="dialog__footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            {isEdit ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

interface DeleteProjectDialogProps {
  project: Project
  onConfirm: () => void
  onClose: () => void
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

export function DeleteProjectDialog({ project, onConfirm, onClose, fallbackFocusRef }: DeleteProjectDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog
      role="alertdialog"
      size="sm"
      title="Delete project?"
      description={
        <>
          <strong>{project.name}</strong> will be permanently removed. This can’t be undone.
        </>
      }
      onClose={onClose}
      initialFocusRef={cancelRef}
      fallbackFocusRef={fallbackFocusRef}
    >
      <div className="dialog__footer dialog__footer--plain">
        <button ref={cancelRef} type="button" className="btn btn--secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm}>
          <Icon name="trash" size={16} />
          Delete project
        </button>
      </div>
    </Dialog>
  )
}
