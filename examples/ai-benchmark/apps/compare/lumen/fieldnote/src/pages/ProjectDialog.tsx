import { useState, type FormEvent } from 'react'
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
  Textarea,
  useDialog
} from '@santi020k/lumen-react'
import type { Member, Project, ProjectStatus } from '../data'
import { isProjectStatus, statusOptions } from '../lib/format'

export interface ProjectInput {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface Draft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

type DraftErrors = Partial<Record<'name' | 'dueDate' | 'budget', string>>

const fieldIds = {
  budget: 'project-budget',
  description: 'project-description',
  dueDate: 'project-due-date',
  name: 'project-name',
  ownerId: 'project-owner',
  status: 'project-status'
} as const

const validate = (draft: Draft): DraftErrors => {
  const errors: DraftErrors = {}
  const budget = draft.budget.trim()

  if (!draft.name.trim()) errors.name = 'Enter a project name.'
  else if (draft.name.trim().length > 80) errors.name = 'Use 80 characters or fewer.'

  if (!draft.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(draft.dueDate).getTime())) errors.dueDate = 'Enter a valid date.'

  if (!budget) errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(Number(budget))) errors.budget = 'Budget must be a number.'
  else if (Number(budget) < 0) errors.budget = 'Budget must be 0 or more.'

  return errors
}

const toDraft = (project: Project | null, members: Member[]): Draft =>
  project
    ? {
        budget: String(project.budget),
        description: project.description,
        dueDate: project.dueDate,
        name: project.name,
        ownerId: project.ownerId,
        status: project.status
      }
    : {
        budget: '',
        description: '',
        dueDate: '',
        name: '',
        ownerId: members[0]?.id ?? '',
        status: 'planning'
      }

interface ProjectFormProps {
  members: Member[]
  project: Project | null
  onSave: (input: ProjectInput) => void
}

function ProjectForm({ members, project, onSave }: ProjectFormProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(project, members))
  const [touched, setTouched] = useState<Partial<Record<keyof DraftErrors, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const errors = validate(draft)

  const visibleError = (key: keyof DraftErrors): string | undefined =>
    submitted || touched[key] ? errors[key] : undefined

  const update = <K extends keyof Draft>(key: K, value: Draft[K]): void => {
    setDraft(current => ({ ...current, [key]: value }))
  }

  const touch = (key: keyof DraftErrors) => (): void => {
    setTouched(current => ({ ...current, [key]: true }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    // The app owns validation and saving; DialogForm keeps its dialog layout.
    event.preventDefault()

    setSubmitted(true)

    const order: (keyof DraftErrors)[] = ['name', 'dueDate', 'budget']
    const firstInvalid = order.find(key => errors[key])

    if (firstInvalid) {
      document.getElementById(fieldIds[firstInvalid])?.focus()

      return
    }

    onSave({
      budget: Number(draft.budget.trim()),
      description: draft.description.trim(),
      dueDate: draft.dueDate,
      name: draft.name.trim(),
      ownerId: draft.ownerId,
      status: draft.status
    })
  }

  const nameError = visibleError('name')
  const dueDateError = visibleError('dueDate')
  const budgetError = visibleError('budget')
  const errorCount = submitted ? Object.keys(errors).length : 0

  return (
    <DialogForm aria-labelledby="project-dialog-title" onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle id="project-dialog-title">{project ? 'Edit project' : 'New project'}</DialogTitle>
        <p className="fn-dialog-lede">
          {project ? `Update the details for ${project.name}.` : 'Add a project to the portfolio.'} Fields marked
          required must be filled in.
        </p>
      </DialogHeader>
      <DialogBody>
        <div className="fn-form-grid">
          <p aria-live="polite" className="fn-form-status" role="status">
            {errorCount > 0 ? `${errorCount} ${errorCount === 1 ? 'field needs' : 'fields need'} attention.` : ''}
          </p>

          <Field className="fn-span-2" invalid={Boolean(nameError)}>
            <Label htmlFor={fieldIds.name}>Name (required)</Label>
            <Input
              aria-describedby={nameError ? `${fieldIds.name}-error` : undefined}
              aria-invalid={nameError ? true : undefined}
              autoComplete="off"
              autoFocus
              id={fieldIds.name}
              name="name"
              required
              value={draft.name}
              onBlur={touch('name')}
              onChange={event => update('name', event.target.value)}
            />
            <FieldError id={`${fieldIds.name}-error`} message={nameError} />
          </Field>

          <Field>
            <Label htmlFor={fieldIds.ownerId}>Owner</Label>
            <Select
              id={fieldIds.ownerId}
              name="ownerId"
              options={members.map(member => ({ label: member.name, value: member.id }))}
              value={draft.ownerId}
              onValueChange={value => update('ownerId', value)}
            />
          </Field>

          <Field>
            <Label htmlFor={fieldIds.status}>Status</Label>
            <Select
              id={fieldIds.status}
              name="status"
              options={statusOptions}
              value={draft.status}
              onValueChange={value => {
                if (isProjectStatus(value)) update('status', value)
              }}
            />
          </Field>

          <Field invalid={Boolean(dueDateError)}>
            <Label htmlFor={fieldIds.dueDate}>Due date (required)</Label>
            <Input
              aria-describedby={dueDateError ? `${fieldIds.dueDate}-error` : undefined}
              aria-invalid={dueDateError ? true : undefined}
              id={fieldIds.dueDate}
              name="dueDate"
              required
              type="date"
              value={draft.dueDate}
              onBlur={touch('dueDate')}
              onChange={event => update('dueDate', event.target.value)}
            />
            <FieldError id={`${fieldIds.dueDate}-error`} message={dueDateError} />
          </Field>

          <Field invalid={Boolean(budgetError)}>
            <Label htmlFor={fieldIds.budget}>Budget in USD (required)</Label>
            <NumberField
              aria-describedby={budgetError ? `${fieldIds.budget}-error` : undefined}
              aria-invalid={budgetError ? true : undefined}
              id={fieldIds.budget}
              inputMode="decimal"
              min={0}
              name="budget"
              required
              step={1}
              value={draft.budget}
              onBlur={touch('budget')}
              onChange={event => update('budget', event.target.value)}
            />
            <FieldError id={`${fieldIds.budget}-error`} message={budgetError} />
          </Field>

          <Field className="fn-span-2">
            <Label htmlFor={fieldIds.description}>Description (optional)</Label>
            <Textarea
              id={fieldIds.description}
              name="description"
              rows={3}
              value={draft.description}
              onChange={event => update('description', event.target.value)}
            />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </DialogForm>
  )
}

interface ProjectDialogProps {
  formKey: number
  members: Member[]
  open: boolean
  project: Project | null
  onOpenChange: (open: boolean) => void
  onSave: (input: ProjectInput) => void
}

export function ProjectDialog({ formKey, members, open, project, onOpenChange, onSave }: ProjectDialogProps) {
  const dialog = useDialog({ onOpenChange, open })

  return (
    <Dialog {...dialog.dialogProps} aria-labelledby="project-dialog-title" layout="responsive">
      {open && <ProjectForm key={formKey} members={members} project={project} onSave={onSave} />}
    </Dialog>
  )
}
