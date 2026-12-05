import { useState, type FormEvent } from 'react'

import type { Member, Project, ProjectStatus } from '@/data'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { isProjectStatus, statusLabels, statusOrder } from '@/lib/format'

export interface ProjectInput {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface ProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  members: Member[]
  onSubmit: (input: ProjectInput) => void
}

interface Errors {
  name?: string
  ownerId?: string
  dueDate?: string
  budget?: string
}

const statusItems = statusOrder.map(s => ({ value: s, label: statusLabels[s] }))

function ProjectForm({ project, members, onSubmit }: Omit<ProjectDialogProps, 'open' | 'onOpenChange'>) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState(project ? String(project.budget) : '0')
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const memberItems = members.map(m => ({ value: m.id, label: m.name }))

  function validate(): Errors {
    const next: Errors = {}
    if (!name.trim()) next.name = 'Name is required.'
    if (!ownerId) next.ownerId = 'Choose an owner.'
    if (!dueDate) next.dueDate = 'Due date is required.'
    const amount = Number(budget)
    if (budget.trim() === '' || Number.isNaN(amount)) next.budget = 'Enter a budget amount.'
    else if (amount < 0) next.budget = 'Budget must be 0 or more.'
    return next
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) {
      requestAnimationFrame(() => {
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    onSubmit({ name: name.trim(), ownerId, status, dueDate, budget: Number(budget), description: description.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <Input
            id="project-name"
            value={name}
            onChange={e => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
            required
            autoComplete="off"
          />
          {errors.name && <FieldError id="project-name-error">{errors.name}</FieldError>}
        </Field>

        <Field data-invalid={errors.ownerId ? true : undefined}>
          <FieldLabel htmlFor="project-owner">Owner</FieldLabel>
          <Select
            items={memberItems}
            value={ownerId || null}
            onValueChange={value => setOwnerId(typeof value === 'string' ? value : '')}
          >
            <SelectTrigger
              id="project-owner"
              className="w-full"
              aria-invalid={errors.ownerId ? true : undefined}
              aria-describedby={errors.ownerId ? 'project-owner-error' : undefined}
            >
              <SelectValue placeholder="Choose a member" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {memberItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {errors.ownerId && <FieldError id="project-owner-error">{errors.ownerId}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="project-status">Status</FieldLabel>
          <Select
            items={statusItems}
            value={status}
            onValueChange={value => {
              if (isProjectStatus(value)) setStatus(value)
            }}
          >
            <SelectTrigger id="project-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field data-invalid={errors.dueDate ? true : undefined}>
          <FieldLabel htmlFor="project-due">Due date</FieldLabel>
          <Input
            id="project-due"
            type="date"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            aria-invalid={errors.dueDate ? true : undefined}
            aria-describedby={errors.dueDate ? 'project-due-error' : undefined}
            required
          />
          {errors.dueDate && <FieldError id="project-due-error">{errors.dueDate}</FieldError>}
        </Field>

        <Field data-invalid={errors.budget ? true : undefined}>
          <FieldLabel htmlFor="project-budget">Budget (USD)</FieldLabel>
          <Input
            id="project-budget"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            aria-invalid={errors.budget ? true : undefined}
            aria-describedby={errors.budget ? 'project-budget-error' : undefined}
          />
          {errors.budget && <FieldError id="project-budget-error">{errors.budget}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="project-description">Description (optional)</FieldLabel>
          <Textarea
            id="project-description"
            rows={3}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}

export function ProjectDialog({ open, onOpenChange, project, members, onSubmit }: ProjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{project ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {project ? 'Update the details of this project.' : 'Add a project to track.'}
          </DialogDescription>
        </DialogHeader>
        <ProjectForm project={project} members={members} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}
