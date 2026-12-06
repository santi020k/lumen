import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Group, NumberInput, Select, Stack, Textarea, TextInput } from '@mantine/core'
import { members, type Project, type ProjectStatus } from './data'
import { isStatus, statusOptions } from './utils'

export interface ProjectValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

interface Draft {
  name: string
  ownerId: string | null
  status: ProjectStatus
  dueDate: string
  budget: number | string
  description: string
}

type Errors = Partial<Record<'name' | 'ownerId' | 'dueDate' | 'budget', string>>

interface Props {
  project: Project | null
  onCancel: () => void
  onSubmit: (values: ProjectValues) => void
}

const ownerOptions = members.map((m) => ({ value: m.id, label: m.name }))

function validate(d: Draft): Errors {
  const errors: Errors = {}
  if (!d.name.trim()) errors.name = 'Name is required'
  if (!d.ownerId) errors.ownerId = 'Choose an owner'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dueDate)) errors.dueDate = 'Due date is required'
  if (typeof d.budget !== 'number' || Number.isNaN(d.budget) || d.budget < 0) {
    errors.budget = 'Enter a budget of 0 or more'
  }
  return errors
}

export function ProjectForm({ project, onCancel, onSubmit }: Props) {
  const [draft, setDraft] = useState<Draft>({
    name: project?.name ?? '',
    ownerId: project?.ownerId ?? null,
    status: project?.status ?? 'planning',
    dueDate: project?.dueDate ?? '',
    budget: project?.budget ?? 0,
    description: project?.description ?? ''
  })
  const [errors, setErrors] = useState<Errors>({})
  const [attempts, setAttempts] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (attempts === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempts])

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validate(draft)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setAttempts((n) => n + 1)
      return
    }
    if (!draft.ownerId || typeof draft.budget !== 'number') return
    onSubmit({
      name: draft.name.trim(),
      ownerId: draft.ownerId,
      status: draft.status,
      dueDate: draft.dueDate,
      budget: draft.budget,
      description: draft.description.trim()
    })
  }

  return (
    <form onSubmit={handleSubmit} ref={formRef} noValidate aria-label={project ? 'Edit project' : 'New project'}>
      <Stack gap="sm">
        <TextInput
          label="Name"
          placeholder="e.g. Website relaunch"
          withAsterisk
          data-autofocus
          value={draft.name}
          onChange={(e) => update('name', e.currentTarget.value)}
          error={errors.name}
        />
        <Select
          label="Owner"
          placeholder="Choose a member"
          withAsterisk
          data={ownerOptions}
          value={draft.ownerId}
          onChange={(v) => update('ownerId', v)}
          allowDeselect={false}
          error={errors.ownerId}
        />
        <Select
          label="Status"
          placeholder="Choose a status"
          data={statusOptions}
          value={draft.status}
          onChange={(v) => {
            if (isStatus(v)) update('status', v)
          }}
          allowDeselect={false}
        />
        <TextInput
          label="Due date"
          type="date"
          placeholder="YYYY-MM-DD"
          withAsterisk
          value={draft.dueDate}
          onChange={(e) => update('dueDate', e.currentTarget.value)}
          error={errors.dueDate}
        />
        <NumberInput
          label="Budget"
          placeholder="0"
          prefix="$"
          thousandSeparator=","
          min={0}
          allowNegative={false}
          hideControls
          value={draft.budget}
          onChange={(v) => update('budget', v)}
          error={errors.budget}
        />
        <Textarea
          label="Description"
          placeholder="What is this project about?"
          autosize
          minRows={3}
          maxRows={6}
          value={draft.description}
          onChange={(e) => update('description', e.currentTarget.value)}
        />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">{project ? 'Save changes' : 'Create project'}</Button>
        </Group>
      </Stack>
    </form>
  )
}
