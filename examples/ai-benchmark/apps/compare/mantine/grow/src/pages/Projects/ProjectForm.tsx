import { Button, Group, NumberInput, Select, SimpleGrid, Stack, TextInput, Textarea } from '@mantine/core'
import { type FormEvent, useRef, useState } from 'react'
import { type Project, type ProjectStatus, members } from '../../data'
import { STATUS_OPTIONS, isProjectStatus } from '../../lib/format'

export type ProjectDraft = Pick<Project, 'name' | 'ownerId' | 'status' | 'dueDate' | 'budget' | 'description'>

interface FormValues {
  name: string
  ownerId: string | null
  status: ProjectStatus
  dueDate: string
  budget: number | string
  description: string
}

type FormErrors = Partial<Record<'name' | 'ownerId' | 'dueDate' | 'budget', string>>

const MEMBER_OPTIONS = members.map((member) => ({ value: member.id, label: member.name }))

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}

  if (values.name.trim().length === 0) errors.name = 'Enter a project name'
  else if (values.name.trim().length > 80) errors.name = 'Use 80 characters or fewer'

  if (!values.ownerId) errors.ownerId = 'Choose an owner'

  if (values.dueDate.length === 0) errors.dueDate = 'Enter a due date'
  else if (Number.isNaN(Date.parse(values.dueDate))) errors.dueDate = 'Enter a valid date'

  if (values.budget === '') errors.budget = 'Enter a budget of 0 or more'
  else if (typeof values.budget !== 'number' || values.budget < 0) errors.budget = 'Budget must be 0 or more'

  return errors
}

interface ProjectFormProps {
  project: Project | null
  onSubmit: (draft: ProjectDraft) => void
  onCancel: () => void
}

export function ProjectForm({ project, onSubmit, onCancel }: ProjectFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<FormValues>(() => ({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? null,
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project?.budget ?? '',
    description: project?.description ?? ''
  }))
  const [errors, setErrors] = useState<FormErrors>({})

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    if (key in errors) {
      setErrors((current) => {
        const next = { ...current }
        delete next[key as keyof FormErrors]
        return next
      })
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0 || !values.ownerId || typeof values.budget !== 'number') {
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }

    onSubmit({
      name: values.name.trim(),
      ownerId: values.ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget: values.budget,
      description: values.description.trim()
    })
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <TextInput
          label="Name"
          placeholder="Project name"
          required
          data-autofocus
          value={values.name}
          onChange={(event) => setField('name', event.currentTarget.value)}
          error={errors.name}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" verticalSpacing="md">
          <Select
            label="Owner"
            placeholder="Pick an owner"
            required
            data={MEMBER_OPTIONS}
            allowDeselect={false}
            value={values.ownerId}
            onChange={(value) => setField('ownerId', value)}
            error={errors.ownerId}
          />
          <Select
            label="Status"
            placeholder="Status"
            data={STATUS_OPTIONS}
            allowDeselect={false}
            value={values.status}
            onChange={(value) => {
              if (isProjectStatus(value)) setField('status', value)
            }}
          />
          <TextInput
            type="date"
            label="Due date"
            placeholder="YYYY-MM-DD"
            required
            value={values.dueDate}
            onChange={(event) => setField('dueDate', event.currentTarget.value)}
            error={errors.dueDate}
          />
          <NumberInput
            label="Budget"
            placeholder="0"
            required
            prefix="$"
            thousandSeparator=","
            allowNegative={false}
            allowDecimal={false}
            hideControls
            min={0}
            value={values.budget}
            onChange={(value) => setField('budget', value)}
            error={errors.budget}
          />
        </SimpleGrid>
        <Textarea
          label="Description"
          placeholder="What is this project about?"
          autosize
          minRows={3}
          maxRows={6}
          value={values.description}
          onChange={(event) => setField('description', event.currentTarget.value)}
        />
        <Group justify="flex-end" gap="sm" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
        </Group>
      </Stack>
    </form>
  )
}
