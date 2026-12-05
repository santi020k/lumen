import { useState, type FormEvent } from 'react'
import { members, type Project, type ProjectStatus } from '@/data'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { statusLabels } from '@/lib/format'

export const statusOptions: { value: ProjectStatus; label: string }[] = (
  Object.keys(statusLabels) as ProjectStatus[]
).map((value) => ({ value, label: statusLabels[value] }))

export function isStatus(value: unknown): value is ProjectStatus {
  return typeof value === 'string' && value in statusLabels
}

const ownerOptions = members.map((m) => ({ value: m.id, label: m.name }))

interface FormErrors {
  name?: string
  ownerId?: string
  dueDate?: string
  budget?: string
}

interface ProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Project being edited, or null when creating. */
  project: Project | null
  onSave: (project: Project, mode: 'create' | 'edit') => void
  finalFocus: () => HTMLElement | null
}

export function ProjectDialog({ open, onOpenChange, project, onSave, finalFocus }: ProjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <ProjectForm project={project} onCancel={() => onOpenChange(false)} onSave={onSave} />
      </DialogContent>
    </Dialog>
  )
}

function ProjectForm({
  project,
  onCancel,
  onSave
}: {
  project: Project | null
  onCancel: () => void
  onSave: (project: Project, mode: 'create' | 'edit') => void
}) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState<string | null>(project?.ownerId ?? members[0]?.id ?? null)
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState(project ? String(project.budget) : '0')
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<FormErrors>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: FormErrors = {}
    const budgetValue = Number(budget)
    if (!name.trim()) next.name = 'Name is required.'
    if (!ownerId) next.ownerId = 'Choose an owner.'
    if (!dueDate) next.dueDate = 'Due date is required.'
    if (budget.trim() === '' || Number.isNaN(budgetValue)) next.budget = 'Enter a budget as a number.'
    else if (budgetValue < 0) next.budget = 'Budget must be 0 or more.'
    setErrors(next)

    const firstInvalid = (['name', 'ownerId', 'dueDate', 'budget'] as const).find((key) => next[key])
    if (firstInvalid || !ownerId) {
      if (firstInvalid) document.getElementById(`project-${firstInvalid}`)?.focus()
      return
    }

    onSave(
      {
        id: project?.id ?? `p${Date.now()}`,
        name: name.trim(),
        ownerId,
        status,
        dueDate,
        progress: project?.progress ?? 0,
        budget: budgetValue,
        spent: project?.spent ?? 0,
        description: description.trim()
      },
      project ? 'edit' : 'create'
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{project ? 'Edit project' : 'New project'}</DialogTitle>
        <DialogDescription>
          {project ? 'Update the details of this project.' : 'Add a project to track. Required fields are marked with *.'}
        </DialogDescription>
      </DialogHeader>

      <FieldGroup className="gap-4">
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor="project-name">Name *</FieldLabel>
          <Input
            id="project-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
            autoComplete="off"
          />
          <FieldError id="project-name-error">{errors.name}</FieldError>
        </Field>

        <Field data-invalid={errors.ownerId ? true : undefined}>
          <FieldLabel htmlFor="project-ownerId">Owner *</FieldLabel>
          <Select items={ownerOptions} value={ownerId} onValueChange={setOwnerId}>
            <SelectTrigger id="project-ownerId" className="w-full" aria-invalid={errors.ownerId ? true : undefined}>
              <SelectValue placeholder="Choose an owner" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ownerOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldError>{errors.ownerId}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="project-status">Status</FieldLabel>
          <Select
            items={statusOptions}
            value={status}
            onValueChange={(value) => {
              if (isStatus(value)) setStatus(value)
            }}
          >
            <SelectTrigger id="project-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor="project-dueDate">Due date *</FieldLabel>
            <Input
              id="project-dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? 'project-dueDate-error' : undefined}
            />
            <FieldError id="project-dueDate-error">{errors.dueDate}</FieldError>
          </Field>

          <Field data-invalid={errors.budget ? true : undefined}>
            <FieldLabel htmlFor="project-budget">Budget (USD)</FieldLabel>
            <Input
              id="project-budget"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={errors.budget ? 'project-budget-error' : undefined}
            />
            <FieldError id="project-budget-error">{errors.budget}</FieldError>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="project-description">Description</FieldLabel>
          <Textarea
            id="project-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FieldDescription>Optional. A sentence or two about the goal.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}
