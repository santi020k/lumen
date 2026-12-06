import { useState, type FormEvent, type RefObject } from 'react'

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
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Member, Project, ProjectStatus } from '@/data'
import { isProjectStatus, statusLabels, statusOrder } from '@/lib/format'

export interface ProjectFormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Project being edited, or null to create a new one. */
  project: Project | null
  members: Member[]
  onSubmit: (values: ProjectFormValues) => void
  /** Element that receives focus when the dialog closes. */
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
  const editing = project !== null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
        finalFocus={() => {
          const target = returnFocusRef.current
          return target && target.isConnected ? target : true
        }}
      >
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {editing ? 'Update the project details and save your changes.' : 'Add a project to start tracking it.'}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so the form state resets each time the dialog opens for a different project. */}
        <ProjectForm
          key={project ? project.id : 'new'}
          project={project}
          members={members}
          onSubmit={onSubmit}
        />
      </DialogContent>
    </Dialog>
  )
}

type Errors = Partial<Record<'name' | 'dueDate' | 'budget' | 'ownerId', string>>

interface FormState {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

function validate(state: FormState, members: Member[]): Errors {
  const errors: Errors = {}
  if (state.name.trim() === '') errors.name = 'Enter a project name.'
  if (!members.some((m) => m.id === state.ownerId)) errors.ownerId = 'Choose an owner.'
  if (state.dueDate === '') errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(`${state.dueDate}T00:00:00Z`).getTime())) errors.dueDate = 'Enter a valid date.'
  const budget = Number(state.budget)
  if (state.budget.trim() === '') errors.budget = 'Enter a budget (0 or more).'
  else if (!Number.isFinite(budget) || budget < 0) errors.budget = 'Budget must be a number, 0 or more.'
  return errors
}

const fieldOrder: Array<keyof Errors> = ['name', 'ownerId', 'dueDate', 'budget']

function ProjectForm({
  project,
  members,
  onSubmit
}: {
  project: Project | null
  members: Member[]
  onSubmit: (values: ProjectFormValues) => void
}) {
  const firstMember = members[0]
  const [state, setState] = useState<FormState>(() => ({
    name: project ? project.name : '',
    ownerId: project ? project.ownerId : firstMember ? firstMember.id : '',
    status: project ? project.status : 'planning',
    dueDate: project ? project.dueDate : '',
    budget: project ? String(project.budget) : '',
    description: project ? project.description : ''
  }))
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(state, members) : {}

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setState((prev) => ({ ...prev, [key]: value }))

  const memberItems = members.map((m) => ({ label: m.name, value: m.id }))
  const statusItems = statusOrder.map((s) => ({ label: statusLabels[s], value: s }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validate(state, members)
    const firstInvalid = fieldOrder.find((key) => nextErrors[key])
    if (firstInvalid) {
      document.getElementById(`project-${firstInvalid}`)?.focus()
      return
    }
    onSubmit({
      name: state.name.trim(),
      ownerId: state.ownerId,
      status: state.status,
      dueDate: state.dueDate,
      budget: Number(state.budget),
      description: state.description.trim()
    })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <Input
            id="project-name"
            value={state.name}
            onChange={(e) => update('name', e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
            aria-required="true"
            autoComplete="off"
          />
          {errors.name && <FieldError id="project-name-error">{errors.name}</FieldError>}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.ownerId ? true : undefined}>
            <FieldLabel htmlFor="project-ownerId">Owner</FieldLabel>
            <Select
              items={memberItems}
              value={state.ownerId}
              onValueChange={(value) => {
                if (typeof value === 'string') update('ownerId', value)
              }}
            >
              <SelectTrigger
                id="project-ownerId"
                className="w-full"
                aria-invalid={errors.ownerId ? true : undefined}
                aria-describedby={errors.ownerId ? 'project-ownerId-error' : undefined}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {memberItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {errors.ownerId && <FieldError id="project-ownerId-error">{errors.ownerId}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="project-status">Status</FieldLabel>
            <Select
              items={statusItems}
              value={state.status}
              onValueChange={(value) => {
                if (isProjectStatus(value)) update('status', value)
              }}
            >
              <SelectTrigger id="project-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {statusItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor="project-dueDate">Due date</FieldLabel>
            <Input
              id="project-dueDate"
              type="date"
              value={state.dueDate}
              onChange={(e) => update('dueDate', e.target.value)}
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? 'project-dueDate-error' : undefined}
              aria-required="true"
            />
            {errors.dueDate && <FieldError id="project-dueDate-error">{errors.dueDate}</FieldError>}
          </Field>

          <Field data-invalid={errors.budget ? true : undefined}>
            <FieldLabel htmlFor="project-budget">Budget (USD)</FieldLabel>
            <Input
              id="project-budget"
              type="number"
              inputMode="decimal"
              min={0}
              step={100}
              value={state.budget}
              onChange={(e) => update('budget', e.target.value)}
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={errors.budget ? 'project-budget-error' : undefined}
              aria-required="true"
            />
            {errors.budget && <FieldError id="project-budget-error">{errors.budget}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="project-description">Description</FieldLabel>
          <Textarea
            id="project-description"
            value={state.description}
            onChange={(e) => update('description', e.target.value)}
            aria-describedby="project-description-hint"
            rows={3}
          />
          <FieldDescription id="project-description-hint">Optional. A sentence or two about the goal.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}
