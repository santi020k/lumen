import { useRef, useState, type FormEvent } from 'react'
import {
  Button,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import type { Member, Project, ProjectStatus } from '../data'
import { isProjectStatus, statusOptions } from '../lib'

export interface ProjectDraft {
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

type FieldName = 'name' | 'dueDate' | 'budget'
type Errors = Partial<Record<FieldName, string>>

const validate = (values: FormValues): Errors => {
  const errors: Errors = {}
  if (!values.name.trim()) errors.name = 'Enter a project name.'
  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(`${values.dueDate}T00:00:00Z`).getTime())) errors.dueDate = 'Enter a valid date.'
  const budget = values.budget.trim()
  if (!budget) errors.budget = 'Enter a budget, or 0.'
  else if (!Number.isFinite(Number(budget))) errors.budget = 'Budget must be a number.'
  else if (Number(budget) < 0) errors.budget = 'Budget must be 0 or more.'
  return errors
}

interface ProjectFormProps {
  titleId: string
  project: Project | null
  members: readonly Member[]
  onCancel: () => void
  onSave: (draft: ProjectDraft) => void
}

export function ProjectForm({ titleId, project, members, onCancel, onSave }: ProjectFormProps) {
  const [values, setValues] = useState<FormValues>(() => ({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? members[0]?.id ?? '',
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project ? String(project.budget) : '',
    description: project?.description ?? ''
  }))
  const [submitted, setSubmitted] = useState(false)
  const fieldRefs = {
    name: useRef<HTMLInputElement>(null),
    dueDate: useRef<HTMLInputElement>(null),
    budget: useRef<HTMLInputElement>(null)
  }

  const errors = submitted ? validate(values) : {}
  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues(previous => ({ ...previous, [key]: value }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const found = validate(values)
    const order: FieldName[] = ['name', 'dueDate', 'budget']
    const first = order.find(key => found[key])
    if (first) {
      fieldRefs[first].current?.focus()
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

  const describedBy = (key: FieldName, hint?: string) =>
    [hint, errors[key] ? `${key}-error` : undefined].filter(Boolean).join(' ') || undefined

  return (
    <form noValidate onSubmit={handleSubmit} className="project-form">
      <DialogHeader>
        <DialogTitle id={titleId}>{project ? 'Edit project' : 'New project'}</DialogTitle>
        <p className="dialog-lede">Fields marked with * are required.</p>
      </DialogHeader>
      <DialogBody className="form-grid">
        <Field invalid={Boolean(errors.name)} className="form-grid__full">
          <Label htmlFor="project-name">Name *</Label>
          <Input
            ref={fieldRefs.name}
            id="project-name"
            name="name"
            autoComplete="off"
            required
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy('name')}
            value={values.name}
            onChange={event => update('name', event.target.value)}
          />
          {errors.name && <FieldError id="name-error" message={errors.name} />}
        </Field>

        <Field>
          <Label htmlFor="project-owner">Owner</Label>
          <Select
            id="project-owner"
            name="ownerId"
            value={values.ownerId}
            onValueChange={value => update('ownerId', value)}
            options={members.map(member => ({ value: member.id, label: member.name }))}
          />
        </Field>

        <Field>
          <Label htmlFor="project-status">Status</Label>
          <Select
            id="project-status"
            name="status"
            value={values.status}
            onValueChange={value => {
              if (isProjectStatus(value)) update('status', value)
            }}
            options={statusOptions.map(option => ({ value: option.value, label: option.label }))}
          />
        </Field>

        <Field invalid={Boolean(errors.dueDate)}>
          <Label htmlFor="project-due">Due date *</Label>
          <Input
            ref={fieldRefs.dueDate}
            id="project-due"
            name="dueDate"
            type="date"
            required
            aria-invalid={errors.dueDate ? true : undefined}
            aria-describedby={describedBy('dueDate')}
            value={values.dueDate}
            onChange={event => update('dueDate', event.target.value)}
          />
          {errors.dueDate && <FieldError id="dueDate-error" message={errors.dueDate} />}
        </Field>

        <Field invalid={Boolean(errors.budget)}>
          <Label htmlFor="project-budget">Budget (USD) *</Label>
          <Input
            ref={fieldRefs.budget}
            id="project-budget"
            name="budget"
            type="number"
            inputMode="decimal"
            min={0}
            step={100}
            required
            aria-invalid={errors.budget ? true : undefined}
            aria-describedby={describedBy('budget', 'budget-hint')}
            value={values.budget}
            onChange={event => update('budget', event.target.value)}
          />
          <p id="budget-hint" className="field-hint">
            Whole dollars, 0 or more.
          </p>
          {errors.budget && <FieldError id="budget-error" message={errors.budget} />}
        </Field>

        <Field className="form-grid__full">
          <Label htmlFor="project-description">Description (optional)</Label>
          <Textarea
            id="project-description"
            name="description"
            rows={3}
            value={values.description}
            onChange={event => update('description', event.target.value)}
          />
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}
