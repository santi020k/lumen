import { useMemo, useState } from 'react'
import {
  Button,
  Card,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Empty,
  Field,
  Icon,
  Label,
  PageHeader,
  Progress,
  SearchField,
  Select,
  Table,
  useToast,
  VisuallyHidden
} from '@santi020k/lumen-react'
import type { Member, Project, ProjectStatus } from '../data'
import { formatDate, isProjectStatus, statusLabels, statusOrder } from '../lib/format'
import type { Density } from '../App'
import { StatusBadge } from '../components/StatusBadge'
import { type ProjectDraft, ProjectFormDialog } from '../components/ProjectFormDialog'
import { DeleteProjectDialog } from '../components/DeleteProjectDialog'

type StatusFilter = ProjectStatus | 'all'
type SortDirection = 'asc' | 'desc'

interface ProjectsPageProps {
  density: Density
  members: Member[]
  onCreate: (draft: ProjectDraft) => void
  onDelete: (id: string) => void
  onUpdate: (id: string, draft: ProjectDraft) => void
  projects: Project[]
}

const NEW_PROJECT_BUTTON_ID = 'new-project-button'
const actionsTriggerId = (projectId: string) => `project-actions-${projectId}`

/** Moves focus once the closing dialog has released it. */
const focusLater = (id: string) => {
  window.requestAnimationFrame(() => {
    window.setTimeout(() => document.getElementById(id)?.focus(), 0)
  })
}

export function ProjectsPage({ density, members, onCreate, onDelete, onUpdate, projects }: ProjectsPageProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [formSession, setFormSession] = useState(0)
  const [editingId, setEditingId] = useState<string | undefined>(undefined)
  const [returnFocusId, setReturnFocusId] = useState(NEW_PROJECT_BUTTON_ID)

  const [deleteId, setDeleteId] = useState<string | undefined>(undefined)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])
  const editingProject = projects.find((project) => project.id === editingId)
  const deletingProject = projects.find((project) => project.id === deleteId)

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const direction = sortDirection === 'asc' ? 1 : -1
    return projects
      .filter((project) => statusFilter === 'all' || project.status === statusFilter)
      .filter((project) => {
        if (!needle) return true
        const owner = memberById.get(project.ownerId)?.name ?? ''
        return [project.name, owner, project.description].some((text) => text.toLowerCase().includes(needle))
      })
      .toSorted((a, b) => a.dueDate.localeCompare(b.dueDate) * direction || a.name.localeCompare(b.name))
  }, [memberById, projects, query, sortDirection, statusFilter])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    focusLater('project-search')
  }

  const openCreate = () => {
    setEditingId(undefined)
    setReturnFocusId(NEW_PROJECT_BUTTON_ID)
    setFormSession((session) => session + 1)
    setFormOpen(true)
  }

  const openEdit = (projectId: string) => {
    setEditingId(projectId)
    setReturnFocusId(actionsTriggerId(projectId))
    setFormSession((session) => session + 1)
    setFormOpen(true)
  }

  const handleFormOpenChange = (open: boolean) => {
    setFormOpen(open)
    if (!open) focusLater(returnFocusId)
  }

  const handleSubmit = (draft: ProjectDraft) => {
    if (editingId) {
      onUpdate(editingId, draft)
      toast.create({ title: 'Project updated', description: draft.name, variant: 'success' })
    } else {
      onCreate(draft)
      toast.create({ title: 'Project created', description: draft.name, variant: 'success' })
    }
    handleFormOpenChange(false)
  }

  const openDelete = (projectId: string) => {
    setDeleteId(projectId)
    setDeleteOpen(true)
  }

  const handleDeleteOpenChange = (open: boolean) => {
    setDeleteOpen(open)
    if (!open && deleteId) focusLater(actionsTriggerId(deleteId))
  }

  const confirmDelete = () => {
    if (!deletingProject) return
    onDelete(deletingProject.id)
    setDeleteOpen(false)
    toast.create({ title: 'Project deleted', description: deletingProject.name, variant: 'success' })
    focusLater(NEW_PROJECT_BUTTON_ID)
  }

  const resultSummary =
    visibleProjects.length === projects.length
      ? `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`
      : `Showing ${visibleProjects.length} of ${projects.length} projects`

  return (
    <div className="page">
      <PageHeader
        actions={
          <Button id={NEW_PROJECT_BUTTON_ID} onClick={openCreate}>
            <Icon aria-hidden="true" name="plus" />
            New project
          </Button>
        }
        description="Track owners, deadlines and delivery progress."
        headingLevel={1}
        title="Projects"
      />

      <Card as="section" aria-label="Project filters" className="filters" density={density}>
        <div className="toolbar">
          <Field className="toolbar__search">
            <Label htmlFor="project-search">Search</Label>
            <SearchField
              id="project-search"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, owner or description"
              value={query}
            />
          </Field>
          <Field>
            <Label htmlFor="project-status-filter">Status</Label>
            <Select
              id="project-status-filter"
              onValueChange={(value) => {
                if (value === 'all' || isProjectStatus(value)) setStatusFilter(value)
              }}
              options={[
                { label: 'All statuses', value: 'all' },
                ...statusOrder.map((status) => ({ label: statusLabels[status], value: status }))
              ]}
              value={statusFilter}
            />
          </Field>
          <Field>
            <Label htmlFor="project-sort">Sort by due date</Label>
            <Select
              id="project-sort"
              onValueChange={(value) => {
                if (value === 'asc' || value === 'desc') setSortDirection(value)
              }}
              options={[
                { label: 'Soonest first', value: 'asc' },
                { label: 'Latest first', value: 'desc' }
              ]}
              value={sortDirection}
            />
          </Field>
        </div>
        <p aria-live="polite" className="muted-text result-summary" role="status">
          {resultSummary}
        </p>
      </Card>

      {visibleProjects.length === 0 ? (
        <Empty aria-labelledby="empty-title">
          <Icon aria-hidden="true" name="search-x" size="lg" />
          <h2 id="empty-title">{projects.length === 0 ? 'No projects yet' : 'No projects match'}</h2>
          <p>
            {projects.length === 0
              ? 'Create a project to start tracking its progress.'
              : 'Try a different search term or status.'}
          </p>
          {filtersActive ? (
            <Button onClick={clearFilters} variant="outline">
              Clear filters
            </Button>
          ) : (
            <Button onClick={openCreate}>New project</Button>
          )}
        </Empty>
      ) : (
        <Table className="projects-table" layout="records">
          <table role="table">
            <caption>
              <VisuallyHidden>
                Projects, sorted by due date ({sortDirection === 'asc' ? 'soonest first' : 'latest first'})
              </VisuallyHidden>
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">
                  Name
                </th>
                <th role="columnheader" scope="col">
                  Owner
                </th>
                <th role="columnheader" scope="col">
                  Status
                </th>
                <th aria-sort={sortDirection === 'asc' ? 'ascending' : 'descending'} role="columnheader" scope="col">
                  <Button
                    aria-label={`Due date, sorted ${sortDirection === 'asc' ? 'soonest first' : 'latest first'}. Reverse order`}
                    className="sort-button"
                    onClick={() => setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))}
                    size="sm"
                    variant="ghost"
                  >
                    Due date
                    <Icon aria-hidden="true" name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
                  </Button>
                </th>
                <th role="columnheader" scope="col">
                  Progress
                </th>
                <th role="columnheader" scope="col">
                  <VisuallyHidden>Actions</VisuallyHidden>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visibleProjects.map((project) => {
                const owner = memberById.get(project.ownerId)
                return (
                  <tr key={project.id} role="row">
                    <th className="cell-name" role="rowheader" scope="row">
                      <span aria-hidden="true" className="ui-table__label">
                        Name
                      </span>
                      {project.name}
                    </th>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Owner
                      </span>
                      {owner?.name ?? 'Unassigned'}
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Status
                      </span>
                      <StatusBadge status={project.status} />
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Due date
                      </span>
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Progress
                      </span>
                      <div className="cell-progress">
                        <Progress aria-label={`${project.name} progress`} max={100} value={project.progress} />
                        <span className="cell-progress__value">{project.progress}%</span>
                      </div>
                    </td>
                    <td className="cell-actions" role="cell">
                      <DropdownMenu placement="bottom-end">
                        <DropdownMenuTrigger
                          aria-label={`Actions for ${project.name}`}
                          className="actions-trigger"
                          id={actionsTriggerId(project.id)}
                        >
                          <Icon aria-hidden="true" name="ellipsis" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent aria-label={`Actions for ${project.name}`}>
                          <DropdownMenuItem onClick={() => openEdit(project.id)}>
                            <Icon aria-hidden="true" name="pencil" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => openDelete(project.id)}>
                            <Icon aria-hidden="true" name="trash" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Table>
      )}

      <ProjectFormDialog
        members={members}
        onOpenChange={handleFormOpenChange}
        onSubmit={handleSubmit}
        open={formOpen}
        project={editingProject}
        sessionKey={formSession}
      />
      <DeleteProjectDialog
        onConfirm={confirmDelete}
        onOpenChange={handleDeleteOpenChange}
        open={deleteOpen}
        project={deletingProject}
      />
    </div>
  )
}
