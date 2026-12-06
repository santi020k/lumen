import { type FormEvent, type RefObject, useId, useRef, useState } from 'react'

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
import { statusLabels, statusOrder } from '@/lib/projects'

export interface ProjectInput {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface FormValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

type FieldName = 'name' | 'ownerId' | 'dueDate' | 'budget'
type FormErrors = Partial<Record<FieldName, string>>

const fieldOrder: readonly FieldName[] = ['name', 'ownerId', 'dueDate', 'budget']

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const budget = Number(values.budget)

  if (!values.name.trim()) errors.name = 'Enter a project name.'
  else if (values.name.trim().length > 80) errors.name = 'Keep the name under 80 characters.'

  if (!values.ownerId) errors.ownerId = 'Choose an owner.'

  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(Date.parse(values.dueDate))) errors.dueDate = 'Enter a valid date.'

  if (values.budget.trim() === '') errors.budget = 'Enter a budget (0 or more).'
  else if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
  else if (budget < 0) errors.budget = 'Budget must be 0 or more.'

  return errors
}

function initialValues(project: Project | null, members: readonly Member[]): FormValues {
  if (project) {
    return {
      name: project.name,
      ownerId: project.ownerId,
      status: project.status,
      dueDate: project.dueDate,
      budget: String(project.budget),
      description: project.description
    }
  }

  return {
    name: '',
    ownerId: members[0]?.id ?? '',
    status: 'planning',
    dueDate: '',
    budget: '',
    description: ''
  }
}

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  members: readonly Member[]
  onSubmit: (input: ProjectInput) => void
  /** Element that receives focus when the dialog closes. */
  finalFocus: () => HTMLElement | null
}

export function ProjectFormDialog({ open, onOpenChange, project, members, onSubmit, finalFocus }: ProjectFormDialogProps) {
  const isEdit = project !== null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update the project details and save your changes.' : 'Add a project to start tracking it.'}
          </DialogDescription>
        </DialogHeader>
        <ProjectForm key={project?.id ?? 'new'} project={project} members={members} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

function ProjectForm({
  project,
  members,
  onSubmit
}: {
  project: Project | null
  members: readonly Member[]
  onSubmit: (input: ProjectInput) => void
}) {
  const id = useId()
  const [values, setValues] = useState<FormValues>(() => initialValues(project, members))
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(values) : {}

  const nameRef = useRef<HTMLInputElement>(null)
  const ownerRef = useRef<HTMLButtonElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)
  const budgetRef = useRef<HTMLInputElement>(null)
  const refs: Record<FieldName, RefObject<HTMLElement | null>> = {
    name: nameRef,
    ownerId: ownerRef,
    dueDate: dueRef,
    budget: budgetRef
  }

  const ownerItems = members.map((member) => ({ label: member.name, value: member.id }))
  const statusItems = statusOrder.map((status) => ({ label: statusLabels[status], value: status }))

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    const nextErrors = validate(values)
    const firstInvalid = fieldOrder.find((field) => nextErrors[field])

    if (firstInvalid) {
      refs[firstInvalid].current?.focus()

      return
    }

    onSubmit({
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget: Number(values.budget),
      description: values.description.trim()
    })
  }

  const fieldIds = {
    name: `${id}-name`,
    owner: `${id}-owner`,
    ownerLabel: `${id}-owner-label`,
    status: `${id}-status`,
    statusLabel: `${id}-status-label`,
    due: `${id}-due`,
    budget: `${id}-budget`,
    description: `${id}-description`
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor={fieldIds.name}>Name</FieldLabel>
          <Input
            ref={nameRef}
            id={fieldIds.name}
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
            required
            aria-required="true"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? `${fieldIds.name}-error` : undefined}
            autoComplete="off"
          />
          {errors.name && <FieldError id={`${fieldIds.name}-error`}>{errors.name}</FieldError>}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.ownerId ? true : undefined}>
            <FieldLabel id={fieldIds.ownerLabel} htmlFor={fieldIds.owner}>
              Owner
            </FieldLabel>
            <Select
              items={ownerItems}
              value={values.ownerId}
              onValueChange={(value) => {
                if (value) update('ownerId', value)
              }}
            >
              <SelectTrigger
                ref={ownerRef}
                id={fieldIds.owner}
                aria-labelledby={fieldIds.ownerLabel}
                aria-invalid={errors.ownerId ? true : undefined}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ownerItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {errors.ownerId && <FieldError>{errors.ownerId}</FieldError>}
          </Field>

          <Field>
            <FieldLabel id={fieldIds.statusLabel} htmlFor={fieldIds.status}>
              Status
            </FieldLabel>
            <Select
              items={statusItems}
              value={values.status}
              onValueChange={(value) => {
                if (value) update('status', value)
              }}
            >
              <SelectTrigger id={fieldIds.status} aria-labelledby={fieldIds.statusLabel} className="w-full">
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
            <FieldLabel htmlFor={fieldIds.due}>Due date</FieldLabel>
            <Input
              ref={dueRef}
              id={fieldIds.due}
              type="date"
              value={values.dueDate}
              onChange={(event) => update('dueDate', event.target.value)}
              required
              aria-required="true"
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? `${fieldIds.due}-error` : undefined}
            />
            {errors.dueDate && <FieldError id={`${fieldIds.due}-error`}>{errors.dueDate}</FieldError>}
          </Field>

          <Field data-invalid={errors.budget ? true : undefined}>
            <FieldLabel htmlFor={fieldIds.budget}>Budget (USD)</FieldLabel>
            <Input
              ref={budgetRef}
              id={fieldIds.budget}
              type="number"
              inputMode="decimal"
              min={0}
              step={100}
              value={values.budget}
              onChange={(event) => update('budget', event.target.value)}
              required
              aria-required="true"
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={errors.budget ? `${fieldIds.budget}-error` : undefined}
            />
            {errors.budget && <FieldError id={`${fieldIds.budget}-error`}>{errors.budget}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor={fieldIds.description}>Description</FieldLabel>
          <Textarea
            id={fieldIds.description}
            value={values.description}
            onChange={(event) => update('description', event.target.value)}
            rows={3}
            aria-describedby={`${fieldIds.description}-hint`}
          />
          <FieldDescription id={`${fieldIds.description}-hint`}>Optional. A sentence or two about the goal.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}
