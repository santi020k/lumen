import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  ErrorSummary,
  Field,
  FieldError,
  Input,
  Label,
  NumberField,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { useId } from 'react'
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

interface ProjectDialogProps {
  /** Changes on every opening so the form starts from fresh values. */
  formKey: string
  members: readonly Member[]
  onOpenChange: (open: boolean) => void
  onSave: (draft: ProjectDraft) => void
  open: boolean
  project: Project | null
}

interface FieldErrorLike {
  message: string
  name: string
}

const errorFor = (fields: readonly FieldErrorLike[], name: string): string | undefined =>
  fields.find(field => field.name === name)?.message

const readString = (values: FormData, key: string): string => {
  const value = values.get(key)

  return typeof value === 'string' ? value : ''
}

export const ProjectDialog = ({ formKey, members, onOpenChange, onSave, open, project }: ProjectDialogProps) => {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`
  const editing = project !== null
  const firstMember = members[0]

  const submit = async (values: FormData): Promise<Record<string, string> | undefined> => {
    const errors: Record<string, string> = {}
    const name = readString(values, 'name').trim()
    const ownerId = readString(values, 'ownerId')
    const status = readString(values, 'status')
    const dueDate = readString(values, 'dueDate')
    const budgetText = readString(values, 'budget').trim()
    const budget = Number(budgetText)

    if (!name) errors.name = 'Enter a project name.'
    if (!members.some(member => member.id === ownerId)) errors.ownerId = 'Choose an owner.'
    if (!isProjectStatus(status)) errors.status = 'Choose a status.'
    if (!dueDate) errors.dueDate = 'Enter a due date.'
    if (budgetText === '' || !Number.isFinite(budget)) errors.budget = 'Enter a budget as a number.'
    else if (budget < 0) errors.budget = 'Budget must be 0 or more.'

    if (Object.keys(errors).length > 0 || !isProjectStatus(status)) return errors

    onSave({
      name,
      ownerId,
      status,
      dueDate,
      budget,
      description: readString(values, 'description').trim()
    })

    return undefined
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="responsive"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="fn-project-dialog"
    >
      <DialogForm key={formKey} submit={submit} failureMessage="The project was not saved. Try again.">
        {({ errors, pending }) => {
          const nameError = errorFor(errors.fields, 'name')
          const ownerError = errorFor(errors.fields, 'ownerId')
          const statusError = errorFor(errors.fields, 'status')
          const dueError = errorFor(errors.fields, 'dueDate')
          const budgetError = errorFor(errors.fields, 'budget')

          return (
            <>
              <DialogHeader>
                <DialogTitle id={titleId}>{editing ? 'Edit project' : 'New project'}</DialogTitle>
                <p id={descriptionId} className="fn-muted">
                  {editing ? `Update the details of ${project.name}.` : 'Add a project to the tracker.'} Fields marked
                  with * are required.
                </p>
              </DialogHeader>
              <DialogBody>
                <div className="fn-form-stack">
                  <ErrorSummary id={`${id}-errors`} heading="Check these fields" errors={errors} />

                  <Field invalid={nameError !== undefined}>
                    <Label htmlFor={`${id}-name`}>Name *</Label>
                    <Input
                      id={`${id}-name`}
                      name="name"
                      required
                      autoComplete="off"
                      defaultValue={project?.name ?? ''}
                      aria-invalid={nameError ? true : undefined}
                      aria-describedby={nameError ? `${id}-name-error` : undefined}
                      data-error-required="Enter a project name."
                    />
                    <FieldError id={`${id}-name-error`} message={nameError} />
                  </Field>

                  <div className="fn-form-row">
                    <Field invalid={ownerError !== undefined}>
                      <Label htmlFor={`${id}-owner`}>Owner</Label>
                      <Select
                        id={`${id}-owner`}
                        name="ownerId"
                        required
                        defaultValue={project?.ownerId ?? firstMember?.id ?? ''}
                        options={members.map(member => ({ value: member.id, label: member.name }))}
                        aria-describedby={ownerError ? `${id}-owner-error` : undefined}
                      />
                      <FieldError id={`${id}-owner-error`} message={ownerError} />
                    </Field>

                    <Field invalid={statusError !== undefined}>
                      <Label htmlFor={`${id}-status`}>Status</Label>
                      <Select
                        id={`${id}-status`}
                        name="status"
                        required
                        defaultValue={project?.status ?? 'planning'}
                        options={statusOptions.map(option => ({ value: option.value, label: option.label }))}
                        aria-describedby={statusError ? `${id}-status-error` : undefined}
                      />
                      <FieldError id={`${id}-status-error`} message={statusError} />
                    </Field>
                  </div>

                  <div className="fn-form-row">
                    <Field invalid={dueError !== undefined}>
                      <Label htmlFor={`${id}-due`}>Due date *</Label>
                      <Input
                        id={`${id}-due`}
                        name="dueDate"
                        type="date"
                        required
                        defaultValue={project?.dueDate ?? ''}
                        aria-invalid={dueError ? true : undefined}
                        aria-describedby={dueError ? `${id}-due-error` : undefined}
                        data-error-required="Enter a due date."
                      />
                      <FieldError id={`${id}-due-error`} message={dueError} />
                    </Field>

                    <Field invalid={budgetError !== undefined}>
                      <Label htmlFor={`${id}-budget`}>Budget (USD) *</Label>
                      <NumberField
                        id={`${id}-budget`}
                        name="budget"
                        min={0}
                        step={1}
                        required
                        inputMode="numeric"
                        defaultValue={project?.budget ?? 0}
                        aria-invalid={budgetError ? true : undefined}
                        aria-describedby={budgetError ? `${id}-budget-error` : undefined}
                        data-error-required="Enter a budget."
                        data-error-min="Budget must be 0 or more."
                      />
                      <FieldError id={`${id}-budget-error`} message={budgetError} />
                    </Field>
                  </div>

                  <Field>
                    <Label htmlFor={`${id}-description`}>Description (optional)</Label>
                    <Textarea
                      id={`${id}-description`}
                      name="description"
                      rows={3}
                      defaultValue={project?.description ?? ''}
                    />
                  </Field>
                </div>
              </DialogBody>
              <DialogFooter>
                <DialogClose variant="outline">Cancel</DialogClose>
                <Button type="submit" loading={pending}>
                  {editing ? 'Save changes' : 'Create project'}
                </Button>
              </DialogFooter>
            </>
          )
        }}
      </DialogForm>
    </Dialog>
  )
}
