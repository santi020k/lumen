import { useState, type FormEvent } from 'react'
import {
  Button,
  DatePicker,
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
  NumberField,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { members, type Project, type ProjectStatus } from '../data'
import { isStatus, statusOptions } from '../lib'

export interface ProjectInput {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface Errors {
  name?: string
  dueDate?: string
  budget?: string
}

const ownerOptions = members.map(m => ({ value: m.id, label: m.name }))

function ProjectForm({ project, onSubmit }: { project: Project | null; onSubmit: (v: ProjectInput) => void }) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? members[0]?.id ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState(project ? String(project.budget) : '0')
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    const budgetNumber = Number(budget)
    if (!name.trim()) next.name = 'Enter a project name.'
    if (!dueDate) next.dueDate = 'Choose a due date.'
    if (budget.trim() === '' || !Number.isFinite(budgetNumber) || budgetNumber < 0) {
      next.budget = 'Enter a budget of 0 or more.'
    }
    setErrors(next)
    if (next.name) return document.getElementById('project-name')?.focus()
    if (next.dueDate) return document.querySelector<HTMLElement>('#project-due-field button')?.focus()
    if (next.budget) return document.getElementById('project-budget')?.focus()
    onSubmit({ name: name.trim(), ownerId, status, dueDate, budget: budgetNumber, description: description.trim() })
  }

  return (
    <DialogBody>
      <form id="project-form" className="form-stack" onSubmit={submit} noValidate>
        <Field invalid={Boolean(errors.name)}>
          <Label htmlFor="project-name">Name</Label>
          <Input
            id="project-name"
            name="name"
            value={name}
            required
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
            onChange={e => setName(e.target.value)}
          />
          {errors.name && <FieldError id="project-name-error" message={errors.name} />}
        </Field>

        <Field>
          <Label htmlFor="project-owner">Owner</Label>
          <Select id="project-owner" name="owner" options={ownerOptions} value={ownerId} onValueChange={setOwnerId} />
        </Field>

        <Field>
          <Label htmlFor="project-status">Status</Label>
          <Select
            id="project-status"
            name="status"
            options={statusOptions}
            value={status}
            onValueChange={v => {
              if (isStatus(v)) setStatus(v)
            }}
          />
        </Field>

        <Field invalid={Boolean(errors.dueDate)} id="project-due-field">
          <Label htmlFor="project-due">Due date</Label>
          <DatePicker
            id="project-due"
            name="dueDate"
            value={dueDate}
            onValueChange={setDueDate}
            aria-required="true"
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? 'project-due-error' : undefined}
          />
          {errors.dueDate && <FieldError id="project-due-error" message={errors.dueDate} />}
        </Field>

        <Field invalid={Boolean(errors.budget)}>
          <Label htmlFor="project-budget">Budget (USD)</Label>
          <NumberField
            id="project-budget"
            name="budget"
            min="0"
            step="1"
            value={budget}
            aria-invalid={Boolean(errors.budget)}
            aria-describedby={errors.budget ? 'project-budget-error' : undefined}
            onChange={e => setBudget(e.target.value)}
          />
          {errors.budget && <FieldError id="project-budget-error" message={errors.budget} />}
        </Field>

        <Field>
          <Label htmlFor="project-description">Description (optional)</Label>
          <Textarea
            id="project-description"
            name="description"
            rows={4}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </Field>
      </form>
    </DialogBody>
  )
}

interface ProjectDialogProps {
  open: boolean
  project: Project | null
  onOpenChange: (open: boolean) => void
  onSubmit: (v: ProjectInput) => void
}

export function ProjectDialog({ open, project, onOpenChange, onSubmit }: ProjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="project-dialog-title">
      <DialogHeader>
        <DialogTitle id="project-dialog-title">{project ? 'Edit project' : 'New project'}</DialogTitle>
      </DialogHeader>
      {open && <ProjectForm key={project?.id ?? 'new'} project={project} onSubmit={onSubmit} />}
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit" form="project-form">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </Dialog>
  )
}
