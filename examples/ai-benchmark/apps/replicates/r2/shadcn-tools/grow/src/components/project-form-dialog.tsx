import { useRef, useState, type FormEvent, type RefObject } from 'react'

import { members, type Project, type ProjectStatus } from '@/data'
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
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { isStatus, statusLabels, statusOrder } from '@/lib/format'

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
  dueDate?: string
  budget?: string
}

const ownerItems = members.map(m => ({ value: m.id, label: m.name }))
const statusItems = statusOrder.map(s => ({ value: s, label: statusLabels[s] }))

function ProjectForm({
  project,
  onSubmit
}: {
  project: Project | null
  onSubmit: (values: ProjectValues) => void
}) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? members[0]?.id ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState(project ? String(project.budget) : '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)
  const budgetRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const budgetValue = Number(budget)

    if (!name.trim()) next.name = 'Enter a project name.'
    if (!dueDate) next.dueDate = 'Choose a due date.'
    if (budget.trim() === '' || !Number.isFinite(budgetValue) || budgetValue < 0) {
      next.budget = 'Enter a budget of 0 or more.'
    }

    setErrors(next)
    if (next.name) return nameRef.current?.focus()
    if (next.dueDate) return dueRef.current?.focus()
    if (next.budget) return budgetRef.current?.focus()

    onSubmit({ name: name.trim(), ownerId, status, dueDate, budget: budgetValue, description: description.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <Input
            id="project-name"
            ref={nameRef}
            value={name}
            onChange={e => setName(e.target.value)}
            required
            aria-required="true"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
          />
          {errors.name && <FieldError id="project-name-error">{errors.name}</FieldError>}
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="project-owner">Owner</FieldLabel>
            <Select items={ownerItems} value={ownerId} onValueChange={v => v && setOwnerId(v)}>
              <SelectTrigger id="project-owner" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ownerItems.map(item => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="project-status">Status</FieldLabel>
            <Select
              items={statusItems}
              value={status}
              onValueChange={v => {
                if (isStatus(v)) setStatus(v)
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
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor="project-due">Due date</FieldLabel>
            <Input
              id="project-due"
              ref={dueRef}
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              required
              aria-required="true"
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? 'project-due-error' : undefined}
            />
            {errors.dueDate && <FieldError id="project-due-error">{errors.dueDate}</FieldError>}
          </Field>

          <Field data-invalid={errors.budget ? true : undefined}>
            <FieldLabel htmlFor="project-budget">Budget (USD)</FieldLabel>
            <Input
              id="project-budget"
              ref={budgetRef}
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
        </div>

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
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  onSubmit,
  returnFocusTo
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  onSubmit: (values: ProjectValues) => void
  returnFocusTo: RefObject<HTMLElement | null>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={returnFocusTo} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{project ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {project ? 'Update the details of this project.' : 'Add a project to track. Required fields are marked.'}
          </DialogDescription>
        </DialogHeader>
        <ProjectForm key={project?.id ?? 'new'} project={project} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}
