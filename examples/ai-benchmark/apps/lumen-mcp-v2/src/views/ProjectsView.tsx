import {
  AlertDialog,
  Avatar,
  Badge,
  Button,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Empty,
  Label,
  PageHeader,
  Progress,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Pencil, Plus, SearchX, Trash } from '@santi020k/lumen-react/icons'
import { useMemo, useState } from 'react'
import type { Project, ProjectStatus } from '../data'
import {
  findMember,
  formatCurrency,
  formatDate,
  isProjectStatus,
  statusBadgeVariant,
  statusLabel,
  statusOptions,
  type ProjectDraft
} from '../model'
import { ProjectFormDialog } from './ProjectFormDialog'

interface ProjectsViewProps {
  projects: Project[]
  onProjectsChange: (update: (projects: Project[]) => Project[]) => void
}

type SortDirection = 'asc' | 'desc'
type StatusFilter = ProjectStatus | 'all'

const NEW_BUTTON_ID = 'new-project-button'

const filterOptions = [{ label: 'All statuses', value: 'all' }, ...statusOptions.map(o => ({ label: o.label, value: o.value }))]
const sortOptions = [
  { label: 'Due date: soonest first', value: 'asc' },
  { label: 'Due date: latest first', value: 'desc' }
]

const actionsTriggerId = (projectId: string) => `project-actions-${projectId}`

/** Move focus after the dialog's own focus restoration has run. */
const focusLater = (id: string) => {
  window.setTimeout(() => {
    document.getElementById(id)?.focus()
  }, 0)
}

export function ProjectsView({ projects, onProjectsChange }: ProjectsViewProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [returnFocusId, setReturnFocusId] = useState(NEW_BUTTON_ID)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return projects
      .filter(project => statusFilter === 'all' || project.status === statusFilter)
      .filter(project => {
        if (needle === '') return true
        const owner = findMember(project.ownerId).name
        return [project.name, owner, project.description].some(text => text.toLowerCase().includes(needle))
      })
      .sort((a, b) => {
        const diff = Date.parse(a.dueDate) - Date.parse(b.dueDate)
        return sort === 'asc' ? diff : -diff
      })
  }, [projects, query, statusFilter, sort])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    focusLater('project-search')
  }

  const openCreate = () => {
    setEditing(null)
    setReturnFocusId(NEW_BUTTON_ID)
    setFormOpen(true)
  }

  const openEdit = (project: Project) => {
    setEditing(project)
    setReturnFocusId(actionsTriggerId(project.id))
    setFormOpen(true)
  }

  const handleFormOpenChange = (open: boolean) => {
    setFormOpen(open)
    if (!open) focusLater(returnFocusId)
  }

  const saveProject = (draft: ProjectDraft) => {
    const budget = Number(draft.budget)
    if (editing) {
      const id = editing.id
      onProjectsChange(current =>
        current.map(project =>
          project.id === id
            ? {
                ...project,
                name: draft.name,
                ownerId: draft.ownerId,
                status: draft.status,
                dueDate: draft.dueDate,
                budget,
                description: draft.description
              }
            : project
        )
      )
      toast.create({ title: 'Project updated', description: draft.name, variant: 'success' })
    } else {
      const project: Project = {
        id: `p-${crypto.randomUUID()}`,
        name: draft.name,
        ownerId: draft.ownerId,
        status: draft.status,
        dueDate: draft.dueDate,
        progress: draft.status === 'done' ? 100 : 0,
        budget,
        spent: 0,
        description: draft.description
      }
      onProjectsChange(current => [...current, project])
      toast.create({ title: 'Project created', description: draft.name, variant: 'success' })
    }
    handleFormOpenChange(false)
  }

  const requestDelete = (project: Project) => {
    setPendingDelete(project)
  }

  const cancelDelete = () => {
    const project = pendingDelete
    setPendingDelete(null)
    if (project) focusLater(actionsTriggerId(project.id))
  }

  const confirmDelete = () => {
    const project = pendingDelete
    if (!project) return
    onProjectsChange(current => current.filter(item => item.id !== project.id))
    setPendingDelete(null)
    toast.create({ title: 'Project deleted', description: project.name })
    focusLater(NEW_BUTTON_ID)
  }

  return (
    <div className="page">
      <PageHeader
        title="Projects"
        description={`${projects.length} ${projects.length === 1 ? 'project' : 'projects'} in this workspace.`}
        actions={
          <Button id={NEW_BUTTON_ID} onClick={openCreate}>
            <Icon icon={Plus} />
            New project
          </Button>
        }
      />

      <search className="toolbar" aria-label="Filter projects">
        <div className="toolbar__field toolbar__field--grow">
          <Label htmlFor="project-search">Search</Label>
          <SearchField
            id="project-search"
            placeholder="Name, owner or description"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </div>
        <div className="toolbar__field">
          <Label id="status-filter-label">Status</Label>
          <Select
            aria-labelledby="status-filter-label"
            options={filterOptions}
            value={statusFilter}
            onValueChange={value => {
              if (value === 'all' || isProjectStatus(value)) setStatusFilter(value)
            }}
          />
        </div>
        <div className="toolbar__field">
          <Label id="sort-label">Sort</Label>
          <Select
            aria-labelledby="sort-label"
            options={sortOptions}
            value={sort}
            onValueChange={value => setSort(value === 'desc' ? 'desc' : 'asc')}
          />
        </div>
      </search>

      <p className="visually-hidden" role="status" aria-live="polite">
        {visible.length} of {projects.length} projects shown
      </p>

      {visible.length === 0 ? (
        <Empty>
          <Icon icon={SearchX} size="lg" />
          <h2 className="empty-title">{projects.length === 0 ? 'No projects yet' : 'No projects match'}</h2>
          <p className="muted">
            {projects.length === 0
              ? 'Create a project to start tracking progress and budget.'
              : 'Try a different search or status, or clear the filters to see every project.'}
          </p>
          {filtersActive ? (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button onClick={openCreate}>New project</Button>
          )}
        </Empty>
      ) : (
        <Table layout="records" className="projects-table">
          <table role="table">
            <caption className="visually-hidden">
              Projects, sorted by due date {sort === 'asc' ? 'soonest first' : 'latest first'}
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">Name</th>
                <th role="columnheader" scope="col">Owner</th>
                <th role="columnheader" scope="col">Status</th>
                <th role="columnheader" scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                  Due date
                </th>
                <th role="columnheader" scope="col">Progress</th>
                <th role="columnheader" scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visible.map(project => {
                const owner = findMember(project.ownerId)
                const progressLabelId = `row-progress-${project.id}`
                return (
                  <tr role="row" key={project.id}>
                    <th role="rowheader" scope="row" className="projects-table__name">
                      <span className="ui-table__label" aria-hidden="true">Name</span>
                      <span className="cell-stack">
                        <span>{project.name}</span>
                        <span className="muted cell-sub">Budget {formatCurrency(project.budget)}</span>
                      </span>
                    </th>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Owner</span>
                      <span className="owner">
                        <Avatar fallback={owner.initials} aria-hidden="true" className="owner__avatar" />
                        {owner.name}
                      </span>
                    </td>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Status</span>
                      <Badge variant={statusBadgeVariant(project.status)}>{statusLabel(project.status)}</Badge>
                    </td>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Due date</span>
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </td>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Progress</span>
                      <span className="progress-cell">
                        <Progress
                          value={project.progress}
                          aria-label={`${project.name} progress`}
                          aria-describedby={progressLabelId}
                        />
                        <span id={progressLabelId} className="progress-cell__value">
                          {project.progress}%
                        </span>
                      </span>
                    </td>
                    <td role="cell" className="projects-table__actions">
                      <span className="ui-table__label" aria-hidden="true">Actions</span>
                      <DropdownMenu placement="bottom-end">
                        <DropdownMenuTrigger
                          id={actionsTriggerId(project.id)}
                          className="ui-button ui-button--ghost ui-button--icon"
                          aria-label={`Actions for ${project.name}`}
                        >
                          <Icon icon={Ellipsis} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => openEdit(project)}>
                            <Icon icon={Pencil} />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => requestDelete(project)}>
                            <Icon icon={Trash} />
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
        open={formOpen}
        project={editing}
        onOpenChange={handleFormOpenChange}
        onSave={saveProject}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={open => {
          if (!open) cancelDelete()
        }}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        {pendingDelete && (
          <>
            <DialogHeader>
              <DialogTitle id="delete-dialog-title">Delete project?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <p id="delete-dialog-description">
                <strong>{pendingDelete.name}</strong> and its budget history will be removed. This can’t be undone.
              </p>
            </DialogBody>
            <DialogFooter>
              <Button variant="outline" onClick={cancelDelete}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete}>
                Delete project
              </Button>
            </DialogFooter>
          </>
        )}
      </AlertDialog>
    </div>
  )
}
