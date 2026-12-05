import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  NativeSelect,
  Textarea
} from '@santi020k/lumen-react'
import { type ChangeEvent, type FormEvent, useEffect, useId, useRef, useState } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import { trapTabKey } from '../lib/focus'
import { isProjectStatus, statusLabels, statusOrder } from '../lib/format'

export type ProjectDraft = Pick<Project, 'budget' | 'description' | 'dueDate' | 'name' | 'ownerId' | 'status'>

interface FormValues {
  budget: string
  description: string
  dueDate: string
  name: string
  ownerId: string
  status: ProjectStatus
}

type FieldName = 'budget' | 'dueDate' | 'name' | 'ownerId'
type FormErrors = Partial<Record<FieldName, string>>

const fieldOrder: readonly FieldName[] = ['name', 'ownerId', 'dueDate', 'budget']

const toFormValues = (project: Project | undefined, members: readonly Member[]): FormValues => ({
  budget: project ? String(project.budget) : '',
  description: project?.description ?? '',
  dueDate: project?.dueDate ?? '',
  name: project?.name ?? '',
  ownerId: project?.ownerId ?? members[0]?.id ?? '',
  status: project?.status ?? 'planning'
})

const validate = (values: FormValues, members: readonly Member[]): FormErrors => {
  const errors: FormErrors = {}
  const name = values.name.trim()

  if (!name) errors.name = 'Enter a project name.'
  else if (name.length > 80) errors.name = 'Keep the name to 80 characters or fewer.'

  if (!members.some(member => member.id === values.ownerId)) errors.ownerId = 'Choose an owner.'

  if (!values.dueDate) errors.dueDate = 'Enter a due date.'
  else if (Number.isNaN(new Date(`${values.dueDate}T00:00:00Z`).getTime())) errors.dueDate = 'Enter a valid date.'

  const budgetText = values.budget.trim()
  const budget = Number(budgetText)

  if (!budgetText) errors.budget = 'Enter a budget. Use 0 if there is none.'
  else if (!Number.isFinite(budget)) errors.budget = 'Enter the budget as a number.'
  else if (budget < 0) errors.budget = 'Budget must be 0 or more.'

  return errors
}

interface ProjectDialogProps {
  members: readonly Member[]
  onOpenChange: (open: boolean) => void
  onSubmit: (draft: ProjectDraft) => void
  open: boolean
  /** The project being edited; omit to create a new one. */
  project?: Project | undefined
}

/**
 * Create and edit form. Mount it with a `key` per project so each opening starts from fresh values.
 */
export function ProjectDialog({ members, onOpenChange, onSubmit, open, project }: ProjectDialogProps) {
  const id = useId()
  const [values, setValues] = useState<FormValues>(() => toFormValues(project, members))
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const nameRef = useRef<HTMLInputElement>(null)

  // The Dialog opens itself in a child effect, so by now it is modal and the field can take focus.
  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  const errors = validate(values, members)
  const isEditing = project !== undefined
  const titleId = `${id}-title`
  const formId = `${id}-form`
  const fieldId = (name: keyof FormValues) => `${id}-${name}`
  const errorId = (name: FieldName) => `${id}-${name}-error`
  const visibleError = (name: FieldName) => (submitted || touched[name] ? errors[name] : undefined)

  const update =
    (name: keyof FormValues) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { value } = event.target

      setValues(current => {
        if (name === 'status') return isProjectStatus(value) ? { ...current, status: value } : current

        return { ...current, [name]: value }
      })
    }

  const markTouched = (name: FieldName) => () => setTouched(current => ({ ...current, [name]: true }))

  const controlProps = (name: FieldName) => {
    const message = visibleError(name)

    return {
      'aria-describedby': message ? errorId(name) : undefined,
      'aria-invalid': message ? true : undefined,
      id: fieldId(name),
      name,
      onBlur: markTouched(name)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    const firstInvalid = fieldOrder.find(name => errors[name])

    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus()

      return
    }

    onSubmit({
      budget: Number(values.budget.trim()),
      description: values.description.trim(),
      dueDate: values.dueDate,
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status
    })
  }

  const errorCount = fieldOrder.filter(name => errors[name]).length

  return (
    <Dialog
      aria-labelledby={titleId}
      className="project-dialog"
      onKeyDown={trapTabKey}
      onOpenChange={onOpenChange}
      open={open}
    >
      <DialogHeader>
        <DialogTitle id={titleId}>{isEditing ? 'Edit project' : 'New project'}</DialogTitle>
        <p className="dialog-subtitle">
          {isEditing ? `Update the details for ${project.name}.` : 'Add a project to the tracker.'} Fields marked
          with * are required.
        </p>
      </DialogHeader>

      <DialogBody>
        <form className="form-grid" id={formId} noValidate onSubmit={handleSubmit}>
          {submitted && errorCount > 0 && (
            <p className="form-summary" role="alert">
              {errorCount === 1 ? 'Fix 1 field to continue.' : `Fix ${errorCount} fields to continue.`}
            </p>
          )}

          <Field className="form-grid__wide" invalid={Boolean(visibleError('name'))}>
            <Label htmlFor={fieldId('name')}>Name *</Label>
            <Input
              {...controlProps('name')}
              autoComplete="off"
              maxLength={120}
              ref={nameRef}
              onChange={update('name')}
              required
              value={values.name}
            />
            <FieldError id={errorId('name')} message={visibleError('name')} />
          </Field>

          <Field invalid={Boolean(visibleError('ownerId'))}>
            <Label htmlFor={fieldId('ownerId')}>Owner *</Label>
            <NativeSelect {...controlProps('ownerId')} onChange={update('ownerId')} required value={values.ownerId}>
              {members.map(member => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.role})
                </option>
              ))}
            </NativeSelect>
            <FieldError id={errorId('ownerId')} message={visibleError('ownerId')} />
          </Field>

          <Field>
            <Label htmlFor={fieldId('status')}>Status</Label>
            <NativeSelect id={fieldId('status')} name="status" onChange={update('status')} value={values.status}>
              {statusOrder.map(status => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field invalid={Boolean(visibleError('dueDate'))}>
            <Label htmlFor={fieldId('dueDate')}>Due date *</Label>
            <Input {...controlProps('dueDate')} onChange={update('dueDate')} required type="date" value={values.dueDate} />
            <FieldError id={errorId('dueDate')} message={visibleError('dueDate')} />
          </Field>

          <Field invalid={Boolean(visibleError('budget'))}>
            <Label htmlFor={fieldId('budget')}>Budget (USD) *</Label>
            <Input
              {...controlProps('budget')}
              inputMode="decimal"
              min={0}
              onChange={update('budget')}
              required
              step="any"
              type="number"
              value={values.budget}
            />
            <FieldError id={errorId('budget')} message={visibleError('budget')} />
          </Field>

          <Field className="form-grid__wide">
            <Label htmlFor={fieldId('description')}>Description (optional)</Label>
            <Textarea
              id={fieldId('description')}
              maxLength={500}
              name="description"
              onChange={update('description')}
              rows={4}
              value={values.description}
            />
          </Field>
        </form>
      </DialogBody>

      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button form={formId} type="submit">
          {isEditing ? 'Save changes' : 'Create project'}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
