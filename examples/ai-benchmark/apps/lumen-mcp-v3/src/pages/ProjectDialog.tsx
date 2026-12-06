import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  NumberField,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { type FormEvent, useId, useState } from 'react'
import { members, type Project, type ProjectStatus } from '../data'
import { createId, isProjectStatus, statusOptions } from '../lib'

type FieldName = 'name' | 'dueDate' | 'budget'
type Errors = Partial<Record<FieldName, string>>

interface Draft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

interface ProjectDialogProps {
  open: boolean
  /** The project to edit, or undefined to create a new one. */
  project: Project | undefined
  onOpenChange: (open: boolean) => void
  onSave: (project: Project, mode: 'create' | 'edit') => void
}

const memberOptions = members.map(member => ({ value: member.id, label: `${member.name} · ${member.role}` }))
const fieldOrder: FieldName[] = ['name', 'dueDate', 'budget']

const toDraft = (project: Project | undefined): Draft => ({
  name: project?.name ?? '',
  ownerId: project?.ownerId ?? members[0]?.id ?? '',
  status: project?.status ?? 'planning',
  dueDate: project?.dueDate ?? '',
  budget: project ? String(project.budget) : '',
  description: project?.description ?? ''
})

const validate = (draft: Draft): Errors => {
  const errors: Errors = {}
  const name = draft.name.trim()

  if (!name) errors.name = 'Enter a project name.'
  else if (name.length > 80) errors.name = 'Keep the name to 80 characters or fewer.'

  if (!draft.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(Date.parse(`${draft.dueDate}T00:00:00Z`))) errors.dueDate = 'Enter a valid date.'

  const budgetText = draft.budget.trim()
  const budget = Number(budgetText)

  if (!budgetText) errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
  else if (budget < 0) errors.budget = 'Budget can’t be negative.'

  return errors
}

export function ProjectDialog({ open, project, onOpenChange, onSave }: ProjectDialogProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(project))
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)
  const uid = useId()
  const ids = {
    title: `${uid}-title`,
    description: `${uid}-description`,
    name: `${uid}-name`,
    owner: `${uid}-owner`,
    status: `${uid}-status`,
    dueDate: `${uid}-due`,
    budget: `${uid}-budget`,
    budgetHint: `${uid}-budget-hint`,
    notes: `${uid}-notes`,
    notesHint: `${uid}-notes-hint`
  }
  const mode = project ? 'edit' : 'create'

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    const next = { ...draft, [key]: value }

    setDraft(next)
    if (submitted) setErrors(validate(next))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validate(draft)

    setSubmitted(true)
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find(field => nextErrors[field])

    if (firstInvalid) {
      const form = event.currentTarget

      requestAnimationFrame(() => form.querySelector<HTMLElement>(`#${CSS.escape(ids[firstInvalid])}`)?.focus())

      return
    }

    onSave(
      {
        id: project?.id ?? createId('p'),
        name: draft.name.trim(),
        ownerId: draft.ownerId,
        status: draft.status,
        dueDate: draft.dueDate,
        progress: project?.progress ?? 0,
        budget: Number(draft.budget),
        spent: project?.spent ?? 0,
        description: draft.description.trim()
      },
      mode
    )
    onOpenChange(false)
  }

  const describedBy = (field: FieldName, hint?: string) =>
    [hint, errors[field] ? `${ids[field]}-error` : undefined].filter(Boolean).join(' ') || undefined

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="responsive"
      aria-labelledby={ids.title}
      aria-describedby={ids.description}
      className="fn-project-dialog"
    >
      <DialogForm onSubmit={handleSubmit} noValidate>
        <DialogHeader>
          <DialogTitle id={ids.title}>{mode === 'edit' ? 'Edit project' : 'New project'}</DialogTitle>
          <p id={ids.description} className="fn-muted">
            {mode === 'edit'
              ? 'Update the details for this project.'
              : 'Add a project to the tracker. Fields marked required must be filled in.'}
          </p>
        </DialogHeader>

        <DialogBody className="fn-form-grid">
          <Field invalid={Boolean(errors.name)} className="fn-form-grid__full">
            <Label htmlFor={ids.name}>
              Name <span className="fn-required">(required)</span>
            </Label>
            <Input
              id={ids.name}
              name="name"
              autoComplete="off"
              required
              value={draft.name}
              onChange={event => update('name', event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy('name')}
            />
            <FieldError id={`${ids.name}-error`} message={errors.name} />
          </Field>

          <Field>
            <Label id={`${ids.owner}-label`}>Owner</Label>
            <Select
              id={ids.owner}
              name="owner"
              options={memberOptions}
              value={draft.ownerId}
              onValueChange={value => update('ownerId', value)}
              aria-labelledby={`${ids.owner}-label`}
            />
          </Field>

          <Field>
            <Label id={`${ids.status}-label`}>Status</Label>
            <Select
              id={ids.status}
              name="status"
              options={statusOptions}
              value={draft.status}
              onValueChange={value => {
                if (isProjectStatus(value)) update('status', value)
              }}
              aria-labelledby={`${ids.status}-label`}
            />
          </Field>

          <Field invalid={Boolean(errors.dueDate)}>
            <Label htmlFor={ids.dueDate}>
              Due date <span className="fn-required">(required)</span>
            </Label>
            <Input
              id={ids.dueDate}
              name="dueDate"
              type="date"
              required
              value={draft.dueDate}
              onChange={event => update('dueDate', event.target.value)}
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={describedBy('dueDate')}
            />
            <FieldError id={`${ids.dueDate}-error`} message={errors.dueDate} />
          </Field>

          <Field invalid={Boolean(errors.budget)}>
            <Label htmlFor={ids.budget}>Budget (USD)</Label>
            <NumberField
              id={ids.budget}
              name="budget"
              min={0}
              step={100}
              inputMode="decimal"
              value={draft.budget}
              onChange={event => update('budget', event.target.value)}
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={describedBy('budget', ids.budgetHint)}
            />
            <p id={ids.budgetHint} className="fn-hint">
              Whole dollars, 0 or more.
            </p>
            <FieldError id={`${ids.budget}-error`} message={errors.budget} />
          </Field>

          <Field className="fn-form-grid__full">
            <Label htmlFor={ids.notes}>
              Description <span className="fn-optional">(optional)</span>
            </Label>
            <Textarea
              id={ids.notes}
              name="description"
              rows={3}
              value={draft.description}
              onChange={event => update('description', event.target.value)}
              aria-describedby={ids.notesHint}
            />
            <p id={ids.notesHint} className="fn-hint">
              A sentence or two about the goal.
            </p>
          </Field>
        </DialogBody>

        <DialogFooter className="fn-dialog-actions">
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button type="submit">{mode === 'edit' ? 'Save changes' : 'Create project'}</Button>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}
