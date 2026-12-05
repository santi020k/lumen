import { Button, Group, NumberInput, Select, SimpleGrid, Stack, Text, TextInput, Textarea } from '@mantine/core'
import { useRef, useState, type FormEvent } from 'react'
import type { Member, Project } from '../../../data'
import { STATUS_OPTIONS, isProjectStatus } from '../../../types'
import {
  DESCRIPTION_MAX_LENGTH,
  firstInvalidField,
  validateProject,
  valuesFromProject,
  type ProjectFormErrors,
  type ProjectFormField,
  type ProjectFormValues
} from './validation'
import classes from './ProjectForm.module.css'

interface ProjectFormProps {
  project: Project | null
  members: Member[]
  onSubmit: (values: ProjectFormValues) => void
  onCancel: () => void
}

export function ProjectForm({ project, members, onSubmit, onCancel }: ProjectFormProps) {
  const [values, setValues] = useState<ProjectFormValues>(() => valuesFromProject(project))
  const [errors, setErrors] = useState<ProjectFormErrors>({})
  const fieldRefs = {
    name: useRef<HTMLInputElement>(null),
    ownerId: useRef<HTMLInputElement>(null),
    dueDate: useRef<HTMLInputElement>(null),
    budget: useRef<HTMLInputElement>(null),
    description: useRef<HTMLTextAreaElement>(null)
  }

  const setField = <K extends ProjectFormField>(field: K, value: ProjectFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateProject(values)
    setErrors(nextErrors)
    const firstInvalid = firstInvalidField(nextErrors)
    if (firstInvalid) {
      if (firstInvalid !== 'status') fieldRefs[firstInvalid].current?.focus()
      return
    }
    onSubmit(values)
  }

  const memberOptions = members.map((member) => ({ value: member.id, label: member.name }))
  const statusOptions = STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={project ? 'Edit project' : 'New project'}>
      <Stack gap="md">
        <TextInput
          ref={fieldRefs.name}
          label="Name"
          placeholder="Project name"
          withAsterisk
          data-autofocus
          value={values.name}
          onChange={(event) => setField('name', event.currentTarget.value)}
          error={errors.name}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.row}>
          <Select
            ref={fieldRefs.ownerId}
            label="Owner"
            placeholder="Choose a member"
            withAsterisk
            data={memberOptions}
            allowDeselect={false}
            value={values.ownerId}
            onChange={(value) => setField('ownerId', value)}
            error={errors.ownerId}
          />
          <Select
            label="Status"
            placeholder="Status"
            data={statusOptions}
            allowDeselect={false}
            value={values.status}
            onChange={(value) => {
              if (value && isProjectStatus(value)) setField('status', value)
            }}
          />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.row}>
          <TextInput
            ref={fieldRefs.dueDate}
            type="date"
            label="Due date"
            placeholder="YYYY-MM-DD"
            withAsterisk
            value={values.dueDate}
            onChange={(event) => setField('dueDate', event.currentTarget.value)}
            error={errors.dueDate}
          />
          <NumberInput
            ref={fieldRefs.budget}
            label="Budget"
            placeholder="$0"
            withAsterisk
            prefix="$"
            thousandSeparator=","
            min={0}
            allowNegative={false}
            allowDecimal={false}
            hideControls
            value={values.budget}
            onChange={(value) => setField('budget', value)}
            error={errors.budget}
          />
        </SimpleGrid>
        <Textarea
          ref={fieldRefs.description}
          label="Description"
          placeholder="What is this project about?"
          autosize
          minRows={3}
          maxRows={6}
          maxLength={DESCRIPTION_MAX_LENGTH}
          value={values.description}
          onChange={(event) => setField('description', event.currentTarget.value)}
          error={errors.description}
          bottomSection={
            <Text size="xs" className={classes.counter} aria-hidden="true">
              {values.description.length}/{DESCRIPTION_MAX_LENGTH}
            </Text>
          }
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
