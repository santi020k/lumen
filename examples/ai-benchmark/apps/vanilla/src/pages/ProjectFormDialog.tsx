import { useId, useRef, useState, type FormEvent } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import { Dialog } from '../components/Dialog'
import { Field, Select, describedBy } from '../components/Field'
import { STATUS_LABELS, STATUS_OPTIONS, isProjectStatus } from '../lib/status'
import type { ProjectDraft } from '../types'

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
const NAME_MAX = 80

function validate(values: FormValues, takenNames: Set<string>): FormErrors {
  const errors: FormErrors = {}
  const name = values.name.trim()
  if (!name) errors.name = 'Enter a project name.'
  else if (name.length > NAME_MAX) errors.name = `Keep the name to ${NAME_MAX} characters or fewer.`
  else if (takenNames.has(name.toLowerCase())) errors.name = 'Another project already uses this name.'

  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) errors.dueDate = 'Enter a valid date.'

  const budgetText = values.budget.trim()
  const budget = Number(budgetText)
  if (!budgetText) errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
  else if (budget < 0) errors.budget = 'Budget can’t be negative.'

  return errors
}

interface ProjectFormDialogProps {
  project: Project | null
  members: Member[]
  existingProjects: Project[]
  onCancel: () => void
  onSubmit: (draft: ProjectDraft) => void
}

export function ProjectFormDialog({ project, members, existingProjects, onCancel, onSubmit }: ProjectFormDialogProps) {
  const isEdit = project !== null
  const idBase = useId()
  const ids = {
    name: `${idBase}-name`,
    owner: `${idBase}-owner`,
    status: `${idBase}-status`,
    dueDate: `${idBase}-due`,
    budget: `${idBase}-budget`,
    description: `${idBase}-description`
  }

  const [values, setValues] = useState<FormValues>(() => ({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? members[0]?.id ?? '',
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project ? String(project.budget) : '',
    description: project?.description ?? ''
  }))
  const [touched, setTouched] = useState<Partial<Record<ValidatedField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)

  const nameRef = useRef<HTMLInputElement>(null)
  const dueDateRef = useRef<HTMLInputElement>(null)
  const budgetRef = useRef<HTMLInputElement>(null)
  const fieldRefs = { name: nameRef, dueDate: dueDateRef, budget: budgetRef }

  const takenNames = new Set(
    existingProjects.filter((item) => item.id !== project?.id).map((item) => item.name.trim().toLowerCase())
  )
  const errors = validate(values, takenNames)
  const visibleError = (field: ValidatedField) => (submitted || touched[field] ? errors[field] : undefined)

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function markTouched(field: ValidatedField) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
      budget: Number(values.budget),
      description: values.description.trim()
    })
  }

  const nameError = visibleError('name')
  const dueDateError = visibleError('dueDate')
  const budgetError = visibleError('budget')
  const errorCount = FIELD_ORDER.filter((field) => errors[field]).length

  return (
    <Dialog
      open
      onClose={onCancel}
      initialFocusRef={nameRef}
      title={isEdit ? 'Edit project' : 'New project'}
      description={isEdit ? 'Update the details for this project.' : 'Add a project to track with your team.'}
    >
      <form className="dialog-form" noValidate onSubmit={handleSubmit}>
        <div className="dialog-body">
          <p className="form-note">
            Fields marked with <span aria-hidden="true">*</span>
            <span className="visually-hidden">an asterisk</span> are required.
          </p>
          {submitted && errorCount > 0 ? (
            <p className="form-alert" role="alert">
              {errorCount === 1 ? 'Fix 1 field to continue.' : `Fix ${errorCount} fields to continue.`}
            </p>
          ) : null}

          <Field id={ids.name} label="Name" required error={nameError}>
            <input
              ref={nameRef}
              id={ids.name}
              className="control"
              type="text"
              autoComplete="off"
              required
              aria-invalid={nameError ? true : undefined}
              aria-describedby={describedBy(ids.name, { error: nameError })}
              value={values.name}
              onChange={(event) => update('name', event.target.value)}
              onBlur={() => markTouched('name')}
            />
          </Field>

          <div className="form-row">
            <Field id={ids.owner} label="Owner">
              <Select id={ids.owner} value={values.ownerId} onChange={(event) => update('ownerId', event.target.value)}>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id={ids.status} label="Status">
              <Select
                id={ids.status}
                value={values.status}
                onChange={(event) => {
                  if (isProjectStatus(event.target.value)) update('status', event.target.value)
                }}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="form-row">
            <Field id={ids.dueDate} label="Due date" required error={dueDateError}>
              <input
                ref={dueDateRef}
                id={ids.dueDate}
                className="control"
                type="date"
                required
                aria-invalid={dueDateError ? true : undefined}
                aria-describedby={describedBy(ids.dueDate, { error: dueDateError })}
                value={values.dueDate}
                onChange={(event) => update('dueDate', event.target.value)}
                onBlur={() => markTouched('dueDate')}
              />
            </Field>
            <Field id={ids.budget} label="Budget (USD)" required hint="In US dollars, 0 or more." error={budgetError}>
              <input
                ref={budgetRef}
                id={ids.budget}
                className="control"
                type="number"
                inputMode="decimal"
                min={0}
                step={100}
                required
                aria-invalid={budgetError ? true : undefined}
                aria-describedby={describedBy(ids.budget, { hint: 'In US dollars, 0 or more.', error: budgetError })}
                value={values.budget}
                onChange={(event) => update('budget', event.target.value)}
                onBlur={() => markTouched('budget')}
              />
            </Field>
          </div>

          <Field id={ids.description} label="Description" optional>
            <textarea
              id={ids.description}
              className="control textarea"
              rows={4}
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
            />
          </Field>
        </div>
        <div className="dialog-footer">
          <button type="button" className="button button--secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="button button--primary">
            {isEdit ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
