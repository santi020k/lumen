import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { useRef, useState, type FormEvent } from 'react'
import { members, type Project } from '../data'
import {
  draftFromProject,
  emptyDraft,
  isProjectStatus,
  statusOptions,
  validateDraft,
  type DraftErrors,
  type ProjectDraft
} from '../model'

interface ProjectFormDialogProps {
  open: boolean
  /** The project being edited, or null to create a new one. */
  project: Project | null
  onOpenChange: (open: boolean) => void
  onSave: (draft: ProjectDraft) => void
}

const ownerOptions = members.map(member => ({ label: `${member.name} · ${member.role}`, value: member.id }))
const statusSelectOptions = statusOptions.map(option => ({ label: option.label, value: option.value }))

const fieldOrder: ReadonlyArray<keyof DraftErrors> = ['name', 'dueDate', 'budget']
const fieldIds: Record<keyof DraftErrors, string> = {
  name: 'project-name',
  dueDate: 'project-due',
  budget: 'project-budget'
}

function ProjectForm({
  project,
  onCancel,
  onSave
}: {
  project: Project | null
  onCancel: () => void
  onSave: (draft: ProjectDraft) => void
}) {
  const [draft, setDraft] = useState<ProjectDraft>(() => (project ? draftFromProject(project) : emptyDraft()))
  const [submitted, setSubmitted] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const errors: DraftErrors = submitted ? validateDraft(draft) : {}

  const update = <K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) =>
    setDraft(current => ({ ...current, [key]: value }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateDraft(draft)
    setSubmitted(true)
    const firstInvalid = fieldOrder.find(key => nextErrors[key] !== undefined)
    if (firstInvalid) {
      const control = formRef.current?.querySelector<HTMLElement>(`#${fieldIds[firstInvalid]}`)
      control?.focus()
      return
    }
    onSave({ ...draft, name: draft.name.trim(), description: draft.description.trim() })
  }

  const describedBy = (key: keyof DraftErrors, hint?: string) =>
    [hint, errors[key] ? `${fieldIds[key]}-error` : undefined].filter(Boolean).join(' ') || undefined

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="dialog-form">
      <DialogHeader>
        <DialogTitle id="project-dialog-title">{project ? 'Edit project' : 'New project'}</DialogTitle>
        <p className="muted" id="project-dialog-description">
          Fields marked with * are required.
        </p>
      </DialogHeader>
      <DialogBody className="form-grid">
        <Field invalid={Boolean(errors.name)} className="form-grid__full">
          <Label htmlFor={fieldIds.name}>Name *</Label>
          <Input
            id={fieldIds.name}
            name="name"
            autoComplete="off"
            required
            value={draft.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy('name')}
            onChange={event => update('name', event.target.value)}
          />
          <FieldError id={`${fieldIds.name}-error`} message={errors.name} />
        </Field>

        <Field>
          <Label id="project-owner-label">Owner</Label>
          <Select
            aria-labelledby="project-owner-label"
            name="ownerId"
            options={ownerOptions}
            value={draft.ownerId}
            onValueChange={value => update('ownerId', value)}
          />
        </Field>

        <Field>
          <Label id="project-status-label">Status</Label>
          <Select
            aria-labelledby="project-status-label"
            name="status"
            options={statusSelectOptions}
            value={draft.status}
            onValueChange={value => {
              if (isProjectStatus(value)) update('status', value)
            }}
          />
        </Field>

        <Field invalid={Boolean(errors.dueDate)}>
          <Label htmlFor={fieldIds.dueDate}>Due date *</Label>
          <Input
            id={fieldIds.dueDate}
            name="dueDate"
            type="date"
            required
            value={draft.dueDate}
            aria-invalid={errors.dueDate ? true : undefined}
            aria-describedby={describedBy('dueDate')}
            onChange={event => update('dueDate', event.target.value)}
          />
          <FieldError id={`${fieldIds.dueDate}-error`} message={errors.dueDate} />
        </Field>

        <Field invalid={Boolean(errors.budget)}>
          <Label htmlFor={fieldIds.budget}>Budget (USD) *</Label>
          <Input
            id={fieldIds.budget}
            name="budget"
            type="number"
            inputMode="decimal"
            min={0}
            step={100}
            required
            value={draft.budget}
            aria-invalid={errors.budget ? true : undefined}
            aria-describedby={describedBy('budget', 'project-budget-hint')}
            onChange={event => update('budget', event.target.value)}
          />
          <p className="field-hint muted" id="project-budget-hint">
            0 or more.
          </p>
          <FieldError id={`${fieldIds.budget}-error`} message={errors.budget} />
        </Field>

        <Field className="form-grid__full">
          <Label htmlFor="project-description">Description (optional)</Label>
          <Textarea
            id="project-description"
            name="description"
            rows={3}
            value={draft.description}
            onChange={event => update('description', event.target.value)}
          />
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}

export function ProjectFormDialog({ open, project, onOpenChange, onSave }: ProjectFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="responsive"
      aria-labelledby="project-dialog-title"
      aria-describedby="project-dialog-description"
      className="project-dialog"
    >
      {open && (
        <ProjectForm
          key={project?.id ?? 'new'}
          project={project}
          onCancel={() => onOpenChange(false)}
          onSave={onSave}
        />
      )}
    </Dialog>
  )
}
