import type { Project, ProjectStatus } from '../../../data'

export interface ProjectFormValues {
  name: string
  ownerId: string | null
  status: ProjectStatus
  dueDate: string
  budget: number | string
  description: string
}

export type ProjectFormField = keyof ProjectFormValues

export type ProjectFormErrors = Partial<Record<ProjectFormField, string>>

export const NAME_MAX_LENGTH = 80
export const DESCRIPTION_MAX_LENGTH = 500

// Rule order decides which invalid field receives focus first.
const RULES: { field: ProjectFormField; check: (values: ProjectFormValues) => string | null }[] = [
  {
    field: 'name',
    check: ({ name }) => {
      if (name.trim().length === 0) return 'Enter a project name'
      if (name.trim().length > NAME_MAX_LENGTH) return `Keep the name under ${NAME_MAX_LENGTH} characters`
      return null
    }
  },
  { field: 'ownerId', check: ({ ownerId }) => (ownerId ? null : 'Choose an owner') },
  {
    field: 'dueDate',
    check: ({ dueDate }) => {
      if (dueDate === '') return 'Enter a due date'
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate))) return 'Enter a valid date'
      return null
    }
  },
  {
    field: 'budget',
    check: ({ budget }) => {
      if (budget === '' || typeof budget !== 'number' || Number.isNaN(budget)) return 'Enter a budget of 0 or more'
      if (budget < 0) return 'Budget must be 0 or more'
      return null
    }
  },
  {
    field: 'description',
    check: ({ description }) =>
      description.length > DESCRIPTION_MAX_LENGTH ? `Keep the description under ${DESCRIPTION_MAX_LENGTH} characters` : null
  }
]

export function validateProject(values: ProjectFormValues): ProjectFormErrors {
  const errors: ProjectFormErrors = {}
  for (const rule of RULES) {
    const message = rule.check(values)
    if (message) errors[rule.field] = message
  }
  return errors
}

export function firstInvalidField(errors: ProjectFormErrors): ProjectFormField | undefined {
  return RULES.find((rule) => errors[rule.field])?.field
}

export function valuesFromProject(project: Project | null): ProjectFormValues {
  if (!project) {
    return { name: '', ownerId: null, status: 'planning', dueDate: '', budget: '', description: '' }
  }
  return {
    name: project.name,
    ownerId: project.ownerId,
    status: project.status,
    dueDate: project.dueDate,
    budget: project.budget,
    description: project.description
  }
}
