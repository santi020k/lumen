import { useId, useState, type FormEvent, type RefObject } from 'react'
import type { Member, Project, ProjectStatus } from '@/data'
import { parseIsoDate } from '@/lib/format'
import { isProjectStatus, statusOptions } from '@/lib/project-meta'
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

export interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

type FieldName = 'name' | 'dueDate' | 'budget'
type FormErrors = Partial<Record<FieldName, string>>

interface Draft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

function validate(draft: Draft): FormErrors {
  const errors: FormErrors = {}
  if (!draft.name.trim()) errors.name = 'Enter a project name.'
  if (!draft.dueDate) errors.dueDate = 'Choose a due date.'
  else if (!parseIsoDate(draft.dueDate)) errors.dueDate = 'Enter a valid date.'
  const budget = draft.budget.trim()
  if (!budget) errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(Number(budget))) errors.budget = 'Budget must be a number.'
  else if (Number(budget) < 0) errors.budget = 'Budget can’t be negative.'
  return errors
}

const fieldOrder: FieldName[] = ['name', 'dueDate', 'budget']

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  members: Member[]
  onSubmit: (values: ProjectFormValues) => void
  returnFocusRef: RefObject<HTMLElement | null>
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  members,
  onSubmit,
  returnFocusRef
}: ProjectFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={returnFocusRef}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{project ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {project ? 'Update the details for this project.' : 'Add a project to the tracker.'} Fields marked
            with * are required.
          </DialogDescription>
        </DialogHeader>
        <ProjectForm key={project?.id ?? 'new'} project={project} members={members} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

interface ProjectFormProps {
  project: Project | null
  members: Member[]
  onSubmit: (values: ProjectFormValues) => void
}

function ProjectForm({ project, members, onSubmit }: ProjectFormProps) {
  const id = useId()
  const ids = {
    name: `${id}-name`,
    owner: `${id}-owner`,
    ownerLabel: `${id}-owner-label`,
    status: `${id}-status`,
    statusLabel: `${id}-status-label`,
    dueDate: `${id}-due`,
    budget: `${id}-budget`,
    description: `${id}-description`
  }
  const errorId = (field: FieldName) => `${id}-${field}-error`

  const [draft, setDraft] = useState<Draft>(() => ({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? members[0]?.id ?? '',
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project ? String(project.budget) : '',
    description: project?.description ?? ''
  }))
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(draft) : {}

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validate(draft)
    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid) {
      const target = { name: ids.name, dueDate: ids.dueDate, budget: ids.budget }[firstInvalid]
      document.getElementById(target)?.focus()
      return
    }
    onSubmit({
      name: draft.name.trim(),
      ownerId: draft.ownerId,
      status: draft.status,
      dueDate: draft.dueDate,
      budget: Number(draft.budget),
      description: draft.description.trim()
    })
  }

  const memberItems = members.map((m) => ({ value: m.id, label: m.name }))
  const statusItems = statusOptions.map((s) => ({ value: s.value, label: s.label }))

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor={ids.name}>Name *</FieldLabel>
          <Input
            id={ids.name}
            value={draft.name}
            onChange={(e) => update('name', e.target.value)}
            required
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? errorId('name') : undefined}
          />
          {errors.name && <FieldError id={errorId('name')}>{errors.name}</FieldError>}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel id={ids.ownerLabel} htmlFor={ids.owner}>
              Owner
            </FieldLabel>
            <Select
              items={memberItems}
              value={draft.ownerId}
              onValueChange={(value) => {
                if (typeof value === 'string') update('ownerId', value)
              }}
            >
              <SelectTrigger id={ids.owner} aria-labelledby={ids.ownerLabel} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {memberItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel id={ids.statusLabel} htmlFor={ids.status}>
              Status
            </FieldLabel>
            <Select
              items={statusItems}
              value={draft.status}
              onValueChange={(value) => {
                if (isProjectStatus(value)) update('status', value)
              }}
            >
              <SelectTrigger id={ids.status} aria-labelledby={ids.statusLabel} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor={ids.dueDate}>Due date *</FieldLabel>
            <Input
              id={ids.dueDate}
              type="date"
              value={draft.dueDate}
              onChange={(e) => update('dueDate', e.target.value)}
              required
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? errorId('dueDate') : undefined}
            />
            {errors.dueDate && <FieldError id={errorId('dueDate')}>{errors.dueDate}</FieldError>}
          </Field>

          <Field data-invalid={errors.budget ? true : undefined}>
            <FieldLabel htmlFor={ids.budget}>Budget (USD) *</FieldLabel>
            <Input
              id={ids.budget}
              type="number"
              inputMode="decimal"
              min={0}
              step={100}
              value={draft.budget}
              onChange={(e) => update('budget', e.target.value)}
              required
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={errors.budget ? errorId('budget') : undefined}
            />
            {errors.budget && <FieldError id={errorId('budget')}>{errors.budget}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor={ids.description}>Description</FieldLabel>
          <Textarea
            id={ids.description}
            rows={3}
            value={draft.description}
            onChange={(e) => update('description', e.target.value)}
            aria-describedby={`${ids.description}-hint`}
          />
          <FieldDescription id={`${ids.description}-hint`}>Optional. A sentence or two about the goal.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}
