import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, NumberInput, Select, Stack, Textarea, TextInput } from '@mantine/core'
import { members } from './data'
import type { Project, ProjectStatus } from './data'
import { STATUS_OPTIONS } from './format'

export interface ProjectInput {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface Values {
  name: string
  ownerId: string | null
  status: ProjectStatus
  dueDate: string
  budget: number | string
  description: string
}

type Field = 'name' | 'ownerId' | 'dueDate' | 'budget'
type Errors = Partial<Record<Field, string>>

const FIELD_IDS: Record<Field, string> = {
  name: 'project-name',
  ownerId: 'project-owner',
  dueDate: 'project-due',
  budget: 'project-budget'
}

const OWNER_OPTIONS = members.map(member => ({ value: member.id, label: member.name }))

function isStatus(value: string | null): value is ProjectStatus {
  return STATUS_OPTIONS.some(option => option.value === value)
}

function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.name.trim()) errors.name = 'Enter a project name'
  if (!values.ownerId) errors.ownerId = 'Choose an owner'
  if (!values.dueDate) errors.dueDate = 'Choose a due date'
  if (typeof values.budget !== 'number' || Number.isNaN(values.budget) || values.budget < 0) {
    errors.budget = 'Enter a budget of 0 or more'
  }
  return errors
}

interface ProjectFormProps {
  project: Project | null
  onCancel: () => void
  onSave: (input: ProjectInput) => void
}

function ProjectForm({ project, onCancel, onSave }: ProjectFormProps) {
  const [values, setValues] = useState<Values>({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? null,
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project?.budget ?? '',
    description: project?.description ?? ''
  })
  const [errors, setErrors] = useState<Errors>({})

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues(current => ({ ...current, [key]: value }))
    if (key in errors) setErrors(current => ({ ...current, [key]: undefined }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    const first = (Object.keys(FIELD_IDS) as Field[]).find(field => found[field])
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus()
      return
    }
    if (values.ownerId && typeof values.budget === 'number') {
      onSave({
        name: values.name.trim(),
        ownerId: values.ownerId,
        status: values.status,
        dueDate: values.dueDate,
        budget: values.budget,
        description: values.description.trim()
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <TextInput
          id={FIELD_IDS.name}
          data-autofocus
          label="Name"
          placeholder="e.g. Customer portal"
          withAsterisk
          value={values.name}
          onChange={event => update('name', event.currentTarget.value)}
          error={errors.name}
        />
        <Select
          id={FIELD_IDS.ownerId}
          label="Owner"
          placeholder="Select an owner"
          withAsterisk
          allowDeselect={false}
          data={OWNER_OPTIONS}
          value={values.ownerId}
          onChange={value => update('ownerId', value)}
          error={errors.ownerId}
        />
        <Group grow align="flex-start" wrap="wrap">
          <Select
            label="Status"
            placeholder="Select a status"
            allowDeselect={false}
            data={STATUS_OPTIONS}
            value={values.status}
            onChange={value => {
              if (isStatus(value)) update('status', value)
            }}
          />
          <TextInput
            id={FIELD_IDS.dueDate}
            type="date"
            label="Due date"
            withAsterisk
            value={values.dueDate}
            onChange={event => update('dueDate', event.currentTarget.value)}
            error={errors.dueDate}
          />
        </Group>
        <NumberInput
          id={FIELD_IDS.budget}
          label="Budget"
          placeholder="0"
          withAsterisk
          min={0}
          allowNegative={false}
          thousandSeparator=","
          prefix="$"
          value={values.budget}
          onChange={value => update('budget', value)}
          error={errors.budget}
        />
        <Textarea
          label="Description"
          placeholder="What is this project about?"
          autosize
          minRows={3}
          maxRows={8}
          value={values.description}
          onChange={event => update('description', event.currentTarget.value)}
        />
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
        </Group>
      </Stack>
    </form>
  )
}

interface ProjectFormModalProps {
  opened: boolean
  project: Project | null
  onClose: () => void
  onExited: () => void
  onSave: (input: ProjectInput) => void
}

export function ProjectFormModal({ opened, project, onClose, onExited, onSave }: ProjectFormModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExited}
      title={project ? 'Edit project' : 'New project'}
      centered
      trapFocus
      closeOnEscape
      returnFocus
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
    >
      <ProjectForm project={project} onCancel={onClose} onSave={onSave} />
    </Modal>
  )
}
