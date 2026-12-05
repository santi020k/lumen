import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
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
  NumberField,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import type { Member, Project, ProjectStatus } from '../data'
import { isProjectStatus, statusOptions } from '../lib/format'

export interface ProjectDraft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface ProjectFormDialogProps {
  project: Project | null
  members: Member[]
  onCancel: () => void
  onSave: (draft: ProjectDraft) => void
}

type FieldName = 'name' | 'dueDate' | 'budget'
type Errors = Partial<Record<FieldName, string>>

interface Values {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

function validate(values: Values): Errors {
  const errors: Errors = {}

  if (values.name.trim() === '') errors.name = 'Enter a project name.'

  if (values.dueDate === '') errors.dueDate = 'Choose a due date.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) errors.dueDate = 'Enter the due date as YYYY-MM-DD.'

  const budget = Number(values.budget)

  if (values.budget.trim() === '') errors.budget = 'Enter a budget of 0 or more.'
  else if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
  else if (budget < 0) errors.budget = 'Budget must be 0 or more.'

  return errors
}

export function ProjectFormDialog({ project, members, onCancel, onSave }: ProjectFormDialogProps) {
  const uid = useId()
  const formId = `${uid}-form`
  const titleId = `${uid}-title`
  const descriptionId = `${uid}-description`
  const ids = {
    name: `${uid}-name`,
    owner: `${uid}-owner`,
    status: `${uid}-status`,
    dueDate: `${uid}-due`,
    budget: `${uid}-budget`,
    description: `${uid}-notes`
  }
  const isEdit = project !== null
  const firstMember = members[0]

  const [values, setValues] = useState<Values>(() => ({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? firstMember?.id ?? '',
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project ? String(project.budget) : '0',
    description: project?.description ?? ''
  }))
  const [submitted, setSubmitted] = useState(false)
  const inputRefs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({})

  const errors = submitted ? validate(values) : {}

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues(current => ({ ...current, [key]: value }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    const nextErrors = validate(values)
    const firstInvalid = (['name', 'dueDate', 'budget'] as const).find(key => nextErrors[key])

    if (firstInvalid) {
      inputRefs.current[firstInvalid]?.focus()

      return
    }

    onSave({
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget: Number(values.budget),
      description: values.description.trim()
    })
  }

  const errorId = (key: FieldName) => `${ids[key]}-error`

  return (
    <Dialog
      open
      layout="responsive"
      onOpenChange={open => {
        if (!open) onCancel()
      }}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <DialogHeader>
        <DialogTitle id={titleId}>{isEdit ? 'Edit project' : 'New project'}</DialogTitle>
        <p id={descriptionId} className="dialog-description">
          {isEdit ? 'Update the details for this project.' : 'Add a project to the tracker.'} Fields marked * are required.
        </p>
      </DialogHeader>
      <DialogBody>
        <form id={formId} className="form-grid" noValidate onSubmit={handleSubmit}>
          <Field className="form-grid__full" invalid={Boolean(errors.name)}>
            <Label htmlFor={ids.name}>Name *</Label>
            <Input
              id={ids.name}
              ref={element => { inputRefs.current.name = element }}
              name="name"
              autoComplete="off"
              required
              autoFocus
              value={values.name}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? errorId('name') : undefined}
              onChange={event => update('name', event.target.value)}
            />
            {errors.name && <FieldError id={errorId('name')} message={errors.name} />}
          </Field>

          <Field>
            <Label htmlFor={ids.owner}>Owner</Label>
            <Select
              id={ids.owner}
              name="owner"
              value={values.ownerId}
              options={members.map(member => ({ label: member.name, value: member.id }))}
              onValueChange={value => update('ownerId', value)}
            />
          </Field>

          <Field>
            <Label htmlFor={ids.status}>Status</Label>
            <Select
              id={ids.status}
              name="status"
              value={values.status}
              options={statusOptions.map(option => ({ label: option.label, value: option.value }))}
              onValueChange={value => {
                if (isProjectStatus(value)) update('status', value)
              }}
            />
          </Field>

          <Field invalid={Boolean(errors.dueDate)}>
            <Label htmlFor={ids.dueDate}>Due date *</Label>
            <Input
              id={ids.dueDate}
              ref={element => { inputRefs.current.dueDate = element }}
              name="dueDate"
              type="date"
              required
              value={values.dueDate}
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? errorId('dueDate') : undefined}
              onChange={event => update('dueDate', event.target.value)}
            />
            {errors.dueDate && <FieldError id={errorId('dueDate')} message={errors.dueDate} />}
          </Field>

          <Field invalid={Boolean(errors.budget)}>
            <Label htmlFor={ids.budget}>Budget (USD)</Label>
            <NumberField
              id={ids.budget}
              ref={element => { inputRefs.current.budget = element }}
              name="budget"
              min={0}
              step={100}
              inputMode="numeric"
              value={values.budget}
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={errors.budget ? errorId('budget') : undefined}
              onChange={event => update('budget', event.target.value)}
            />
            {errors.budget && <FieldError id={errorId('budget')} message={errors.budget} />}
          </Field>

          <Field className="form-grid__full">
            <Label htmlFor={ids.description}>Description (optional)</Label>
            <Textarea
              id={ids.description}
              name="description"
              rows={3}
              value={values.description}
              onChange={event => update('description', event.target.value)}
            />
          </Field>
        </form>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" form={formId}>{isEdit ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </Dialog>
  )
}
