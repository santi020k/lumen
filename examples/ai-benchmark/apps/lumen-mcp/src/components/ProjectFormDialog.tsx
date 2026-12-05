import { type FormEvent, useState } from 'react'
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
  Stack,
  Textarea
} from '@santi020k/lumen-react'
import type { Member, Project, ProjectStatus } from '../data'
import { isProjectStatus, statusLabels, statusOrder } from '../lib/format'

export interface ProjectDraft {
  budget: number
  description: string
  dueDate: string
  name: string
  ownerId: string
  status: ProjectStatus
}

interface FormValues {
  budget: string
  description: string
  dueDate: string
  name: string
  ownerId: string
  status: ProjectStatus
}

type FieldName = 'name' | 'dueDate' | 'budget'
type Errors = Partial<Record<FieldName, string>>

const fieldIds: Record<FieldName, string> = {
  name: 'project-name',
  dueDate: 'project-due',
  budget: 'project-budget'
}

const validate = (values: FormValues): Errors => {
  const errors: Errors = {}
  if (!values.name.trim()) errors.name = 'Enter a project name.'
  else if (values.name.trim().length > 80) errors.name = 'Keep the name under 80 characters.'
  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) errors.dueDate = 'Use the format YYYY-MM-DD.'
  if (values.budget.trim() === '') errors.budget = 'Enter a budget (0 or more).'
  else {
    const budget = Number(values.budget)
    if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
    else if (budget < 0) errors.budget = 'Budget must be 0 or more.'
  }
  return errors
}

const toValues = (project: Project | undefined, members: Member[]): FormValues => ({
  budget: project ? String(project.budget) : '',
  description: project?.description ?? '',
  dueDate: project?.dueDate ?? '',
  name: project?.name ?? '',
  ownerId: project?.ownerId ?? members[0]?.id ?? '',
  status: project?.status ?? 'planning'
})

interface ProjectFormDialogProps {
  members: Member[]
  onOpenChange: (open: boolean) => void
  onSubmit: (draft: ProjectDraft) => void
  open: boolean
  /** The project being edited; omit to create a new one. */
  project?: Project | undefined
  /** Changes on every opening so the form starts from fresh values. */
  sessionKey: number
}

export function ProjectFormDialog({ members, onOpenChange, onSubmit, open, project, sessionKey }: ProjectFormDialogProps) {
  return (
    <Dialog
      aria-labelledby="project-dialog-title"
      className="project-dialog"
      layout="responsive"
      onOpenChange={onOpenChange}
      open={open}
    >
      <ProjectForm
        key={sessionKey}
        members={members}
        onCancel={() => onOpenChange(false)}
        onSubmit={onSubmit}
        project={project}
      />
    </Dialog>
  )
}

interface ProjectFormProps {
  members: Member[]
  onCancel: () => void
  onSubmit: (draft: ProjectDraft) => void
  project: Project | undefined
}

function ProjectForm({ members, onCancel, onSubmit, project }: ProjectFormProps) {
  const [values, setValues] = useState<FormValues>(() => toValues(project, members))
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)
  const editing = project !== undefined

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    const next = { ...values, [key]: value }
    setValues(next)
    if (submitted) setErrors(validate(next))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setSubmitted(true)
    const firstInvalid = (Object.keys(fieldIds) as FieldName[]).find((key) => nextErrors[key])
    if (firstInvalid) {
      document.getElementById(fieldIds[firstInvalid])?.focus()
      return
    }
    onSubmit({
      budget: Number(values.budget),
      description: values.description.trim(),
      dueDate: values.dueDate,
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status
    })
  }

  const errorProps = (key: FieldName) =>
    errors[key]
      ? { 'aria-invalid': true as const, 'aria-describedby': `${fieldIds[key]}-error` }
      : { 'aria-invalid': false as const }

  return (
    <form className="dialog-form" noValidate onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle id="project-dialog-title">{editing ? 'Edit project' : 'New project'}</DialogTitle>
        <p className="muted-text">Fields marked with an asterisk (*) are required.</p>
      </DialogHeader>
      <DialogBody>
        <Stack gap="group">
          <Field invalid={Boolean(errors.name)}>
            <Label htmlFor={fieldIds.name}>
              Name <span aria-hidden="true">*</span>
            </Label>
            <Input
              {...errorProps('name')}
              autoComplete="off"
              id={fieldIds.name}
              name="name"
              onChange={(event) => update('name', event.target.value)}
              required
              value={values.name}
            />
            {errors.name && <FieldError id={`${fieldIds.name}-error`} message={errors.name} />}
          </Field>

          <div className="form-row">
            <Field>
              <Label htmlFor="project-owner">Owner</Label>
              <Select
                id="project-owner"
                name="ownerId"
                onValueChange={(value) => update('ownerId', value)}
                options={members.map((member) => ({ label: `${member.name} (${member.role})`, value: member.id }))}
                value={values.ownerId}
              />
            </Field>
            <Field>
              <Label htmlFor="project-status">Status</Label>
              <Select
                id="project-status"
                name="status"
                onValueChange={(value) => {
                  if (isProjectStatus(value)) update('status', value)
                }}
                options={statusOrder.map((status) => ({ label: statusLabels[status], value: status }))}
                value={values.status}
              />
            </Field>
          </div>

          <div className="form-row">
            <Field invalid={Boolean(errors.dueDate)}>
              <Label htmlFor={fieldIds.dueDate}>
                Due date <span aria-hidden="true">*</span>
              </Label>
              <Input
                {...errorProps('dueDate')}
                id={fieldIds.dueDate}
                name="dueDate"
                onChange={(event) => update('dueDate', event.target.value)}
                required
                type="date"
                value={values.dueDate}
              />
              {errors.dueDate && <FieldError id={`${fieldIds.dueDate}-error`} message={errors.dueDate} />}
            </Field>
            <Field invalid={Boolean(errors.budget)}>
              <Label htmlFor={fieldIds.budget}>
                Budget (USD) <span aria-hidden="true">*</span>
              </Label>
              <NumberField
                {...errorProps('budget')}
                id={fieldIds.budget}
                inputMode="decimal"
                min={0}
                name="budget"
                onChange={(event) => update('budget', event.target.value)}
                required
                step="any"
                value={values.budget}
              />
              {errors.budget && <FieldError id={`${fieldIds.budget}-error`} message={errors.budget} />}
            </Field>
          </div>

          <Field>
            <Label htmlFor="project-description">Description (optional)</Label>
            <Textarea
              id="project-description"
              name="description"
              onChange={(event) => update('description', event.target.value)}
              rows={3}
              value={values.description}
            />
          </Field>
        </Stack>
      </DialogBody>
      <DialogFooter>
        <Button onClick={onCancel} type="button" variant="outline">
          Cancel
        </Button>
        <Button type="submit">{editing ? 'Save changes' : 'Create project'}</Button>
      </DialogFooter>
    </form>
  )
}
