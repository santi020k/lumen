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
import { members, type Project, type ProjectStatus } from '../data'
import { isStatus, statusOptions } from '../format'

export interface ProjectValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface Errors {
  name?: string
  ownerId?: string
  dueDate?: string
  budget?: string
}

const ownerOptions = members.map(m => ({ value: m.id, label: m.name }))

function ProjectForm({
  project,
  onSubmit
}: {
  project: Project | null
  onSubmit: (values: ProjectValues) => void
}) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState(String(project?.budget ?? 0))
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  function validate(): Errors {
    const e: Errors = {}
    if (!name.trim()) e.name = 'Enter a project name.'
    if (!ownerId) e.ownerId = 'Choose an owner.'
    if (!dueDate) e.dueDate = 'Choose a due date.'
    const n = Number(budget)
    if (budget.trim() === '' || Number.isNaN(n) || n < 0) e.budget = 'Enter a budget of 0 or more.'
    return e
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const e = validate()
    setErrors(e)
    setSubmitted(true)
    const first = (['name', 'ownerId', 'dueDate', 'budget'] as const).find(k => e[k])
    if (first) {
      const ids = { name: 'pf-name', ownerId: 'pf-owner', dueDate: 'pf-due', budget: 'pf-budget' }
      document.getElementById(ids[first])?.focus()
      return
    }
    onSubmit({ name: name.trim(), ownerId, status, dueDate, budget: Number(budget), description: description.trim() })
  }

  function live<T>(set: (v: T) => void, key: keyof Errors) {
    return (v: T) => {
      set(v)
      if (submitted) setErrors(prev => ({ ...prev, [key]: undefined }))
    }
  }

  const setNameV = live(setName, 'name')
  const setOwnerV = live(setOwnerId, 'ownerId')
  const setDueV = live(setDueDate, 'dueDate')
  const setBudgetV = live(setBudget, 'budget')

  return (
    <form noValidate onSubmit={submit}>
      <DialogBody>
        <div className="form-grid">
          <Field invalid={Boolean(errors.name)}>
            <Label htmlFor="pf-name">Name</Label>
            <Input
              id="pf-name"
              value={name}
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'pf-name-err' : undefined}
              onChange={e => setNameV(e.target.value)}
            />
            {errors.name && <FieldError id="pf-name-err" message={errors.name} />}
          </Field>
          <div className="form-row">
            <Field invalid={Boolean(errors.ownerId)}>
              <Label htmlFor="pf-owner">Owner</Label>
              <Select
                id="pf-owner"
                value={ownerId}
                options={ownerOptions}
                placeholder="Choose an owner"
                required
                aria-invalid={Boolean(errors.ownerId)}
                aria-describedby={errors.ownerId ? 'pf-owner-err' : undefined}
                onChange={e => setOwnerV(e.target.value)}
              />
              {errors.ownerId && <FieldError id="pf-owner-err" message={errors.ownerId} />}
            </Field>
            <Field>
              <Label htmlFor="pf-status">Status</Label>
              <Select
                id="pf-status"
                value={status}
                options={statusOptions}
                onChange={e => {
                  if (isStatus(e.target.value)) setStatus(e.target.value)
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
                aria-describedby={errors.dueDate ? 'pf-due-err' : undefined}
                onChange={e => setDueV(e.target.value)}
              />
              {errors.dueDate && <FieldError id="pf-due-err" message={errors.dueDate} />}
            </Field>
            <Field invalid={Boolean(errors.budget)}>
              <Label htmlFor="pf-budget">Budget (USD)</Label>
              <NumberField
                id="pf-budget"
                min="0"
                step="any"
                value={budget}
                aria-invalid={Boolean(errors.budget)}
                aria-describedby={errors.budget ? 'pf-budget-err' : undefined}
                onChange={e => setBudgetV(e.target.value)}
              />
              {errors.budget && <FieldError id="pf-budget-err" message={errors.budget} />}
            </Field>
          </div>
          <Field>
            <Label htmlFor="pf-desc">Description (optional)</Label>
            <Textarea id="pf-desc" rows={4} value={description} onChange={e => setDescription(e.target.value)} />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}

export function ProjectDialog({
  open,
  project,
  formKey,
  onOpenChange,
  onSubmit
}: {
  open: boolean
  project: Project | null
  formKey: number
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ProjectValues) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="project-dialog-title">
      <DialogHeader>
        <DialogTitle id="project-dialog-title">{project ? 'Edit project' : 'New project'}</DialogTitle>
      </DialogHeader>
      <ProjectForm key={formKey} project={project} onSubmit={onSubmit} />
    </Dialog>
  )
}
