import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, NumberInput, Select, Stack, TextInput, Textarea } from '@mantine/core'
import { members } from '../data'
import type { Project, ProjectStatus } from '../data'
import { isStatus, statusOptions } from '../format'

export interface ProjectValues {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

type Errors = Partial<Record<'name' | 'dueDate' | 'budget', string>>

const ownerOptions = members.map((m) => ({ value: m.id, label: m.name }))
const FIELD_IDS = { name: 'project-name', dueDate: 'project-due', budget: 'project-budget' } as const

interface ProjectFormProps {
  project: Project | null
  onSubmit: (values: ProjectValues) => void
  onCancel: () => void
}

function ProjectForm({ project, onSubmit, onCancel }: ProjectFormProps) {
  const [name, setName] = useState(project?.name ?? '')
  const [ownerId, setOwnerId] = useState<string>(project?.ownerId ?? members[0]?.id ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planning')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [budget, setBudget] = useState<number | string>(project?.budget ?? 0)
  const [description, setDescription] = useState(project?.description ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    if (name.trim() === '') next.name = 'Enter a project name'
    if (dueDate === '') next.dueDate = 'Choose a due date'
    if (typeof budget !== 'number' || Number.isNaN(budget) || budget < 0) {
      next.budget = 'Enter a budget of 0 or more'
    }
    setErrors(next)

    const firstInvalid = (['name', 'dueDate', 'budget'] as const).find((key) => next[key])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    if (typeof budget !== 'number') return
    onSubmit({ name: name.trim(), ownerId, status, dueDate, budget, description: description.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <TextInput
          id={FIELD_IDS.name}
          label="Name"
          placeholder="e.g. Customer portal"
          withAsterisk
          data-autofocus
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          error={errors.name}
        />
        <Select
          label="Owner"
          placeholder="Choose a member"
          data={ownerOptions}
          allowDeselect={false}
          value={ownerId}
          onChange={(v) => v && setOwnerId(v)}
        />
        <Select
          label="Status"
          placeholder="Choose a status"
          data={statusOptions}
          allowDeselect={false}
          value={status}
          onChange={(v) => isStatus(v) && setStatus(v)}
        />
        <TextInput
          id={FIELD_IDS.dueDate}
          type="date"
          label="Due date"
          placeholder="YYYY-MM-DD"
          withAsterisk
          value={dueDate}
          onChange={(e) => setDueDate(e.currentTarget.value)}
          error={errors.dueDate}
        />
        <NumberInput
          id={FIELD_IDS.budget}
          label="Budget (USD)"
          placeholder="0"
          min={0}
          allowNegative={false}
          thousandSeparator=","
          prefix="$"
          withAsterisk
          value={budget}
          onChange={setBudget}
          error={errors.budget}
        />
        <Textarea
          label="Description"
          placeholder="What is this project about?"
          autosize
          minRows={3}
          maxRows={6}
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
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
  onExitTransitionEnd: () => void
  onSubmit: (values: ProjectValues) => void
}

export function ProjectFormModal({ opened, project, onClose, onExitTransitionEnd, onSubmit }: ProjectFormModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title={project ? 'Edit project' : 'New project'}
      returnFocus={false}
      closeOnClickOutside={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      <ProjectForm project={project} onSubmit={onSubmit} onCancel={onClose} />
    </Modal>
  )
}
