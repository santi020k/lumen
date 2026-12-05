import { useState, type FormEvent } from 'react'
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
  NumberField,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { members, type Project, type ProjectStatus } from './data'
import { isStatus, statusOptions } from './util'

export type ProjectInput = Omit<Project, 'id' | 'progress' | 'spent'>

interface Props {
  open: boolean
  project: Project | null
  onOpenChange: (open: boolean) => void
  onSave: (input: ProjectInput) => void
}

interface Errors {
  name?: string
  dueDate?: string
  budget?: string
}

const ownerOptions = members.map(m => ({ value: m.id, label: m.name }))

function ProjectForm({ project, onSave }: Pick<Props, 'project' | 'onSave'>) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? members[0]?.id ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState(String(project?.budget ?? 0))
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    const amount = Number(budget)

    if (!name.trim()) next.name = 'Enter a project name.'
    if (!dueDate) next.dueDate = 'Choose a due date.'
    if (budget.trim() === '' || Number.isNaN(amount) || amount < 0) next.budget = 'Enter a budget of 0 or more.'
    setErrors(next)

    if (Object.keys(next).length > 0) return

    onSave({ name: name.trim(), ownerId, status, dueDate, budget: amount, description: description.trim() })
  }

  return (
    <form id="project-form" noValidate onSubmit={submit} className="form-stack">
      <Field invalid={Boolean(errors.name)}>
        <Label htmlFor="pf-name">Name</Label>
        <Input
          id="pf-name"
          value={name}
          required
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'pf-name-error' : undefined}
          onChange={e => setName(e.currentTarget.value)}
        />
        {errors.name && <FieldError id="pf-name-error" message={errors.name} />}
      </Field>
      <div className="form-row">
        <Field>
          <Label htmlFor="pf-owner">Owner</Label>
          <Select id="pf-owner" value={ownerId} options={ownerOptions} onChange={e => setOwnerId(e.currentTarget.value)} />
        </Field>
        <Field>
          <Label htmlFor="pf-status">Status</Label>
          <Select
            id="pf-status"
            value={status}
            options={statusOptions}
            onChange={e => {
              const v = e.currentTarget.value

              if (isStatus(v)) setStatus(v)
            }}
          />
        </Field>
      </div>
      <div className="form-row">
        <Field invalid={Boolean(errors.dueDate)}>
          <Label htmlFor="pf-due">Due date</Label>
          <Input
            id="pf-due"
            type="date"
            value={dueDate}
            required
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? 'pf-due-error' : undefined}
            onChange={e => setDueDate(e.currentTarget.value)}
          />
          {errors.dueDate && <FieldError id="pf-due-error" message={errors.dueDate} />}
        </Field>
        <Field invalid={Boolean(errors.budget)}>
          <Label htmlFor="pf-budget">Budget (USD)</Label>
          <NumberField
            id="pf-budget"
            min="0"
            step="1"
            value={budget}
            aria-invalid={Boolean(errors.budget)}
            aria-describedby={errors.budget ? 'pf-budget-error' : undefined}
            onChange={e => setBudget(e.currentTarget.value)}
          />
          {errors.budget && <FieldError id="pf-budget-error" message={errors.budget} />}
        </Field>
      </div>
      <Field>
        <Label htmlFor="pf-desc">Description (optional)</Label>
        <Textarea id="pf-desc" rows={4} value={description} onChange={e => setDescription(e.currentTarget.value)} />
      </Field>
    </form>
  )
}

export function ProjectDialog({ open, project, onOpenChange, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="project-dialog-title">
      <DialogHeader>
        <DialogTitle id="project-dialog-title">{project ? 'Edit project' : 'New project'}</DialogTitle>
      </DialogHeader>
      <DialogBody>
        {open && <ProjectForm key={project?.id ?? 'new'} project={project} onSave={onSave} />}
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit" form="project-form">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </Dialog>
  )
}
