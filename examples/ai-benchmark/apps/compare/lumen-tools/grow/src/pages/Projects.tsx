import {
  AlertDialog,
  Badge,
  Button,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Empty,
  Field,
  Label,
  Progress,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Pencil, Plus, SearchX, Trash } from '@santi020k/lumen-react/icons'
import { type Dispatch, type SetStateAction, useId, useMemo, useState } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import {
  createId,
  findMember,
  formatCurrency,
  formatDate,
  isOverBudget,
  isProjectStatus,
  statusBadgeVariant,
  statusLabel,
  statusOptions
} from '../lib'
import { ProjectDialog, type ProjectDraft } from './ProjectDialog'

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

const NEW_PROJECT_BUTTON_ID = 'new-project-button'

const actionsTriggerId = (projectId: string): string => `project-actions-${projectId}`

/** Returns focus after a dialog closes, once the native dialog has finished its own focus restoration. */
const focusById = (id: string): void => {
  window.setTimeout(() => {
    document.getElementById(id)?.focus()
  }, 0)
}

interface ProjectsProps {
  members: readonly Member[]
  onChange: Dispatch<SetStateAction<Project[]>>
  projects: readonly Project[]
}

interface RowActionsProps {
  onDelete: (project: Project) => void
  onEdit: (project: Project) => void
  project: Project
}

const RowActions = ({ onDelete, onEdit, project }: RowActionsProps) => {
  const [open, setOpen] = useState(false)

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} placement="bottom-end" aria-label={`Actions for ${project.name}`}>
      <DropdownMenuTrigger id={actionsTriggerId(project.id)} aria-label={`Actions for ${project.name}`} className="fn-actions-trigger">
        <Icon icon={Ellipsis} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          onClick={() => {
            setOpen(false)
            onEdit(project)
          }}
        >
          <Icon icon={Pencil} />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="fn-danger-item"
          onClick={() => {
            setOpen(false)
            onDelete(project)
          }}
        >
          <Icon icon={Trash} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const Projects = ({ members, onChange, projects }: ProjectsProps) => {
  const id = useId()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorProject, setEditorProject] = useState<Project | null>(null)
  const [editorKey, setEditorKey] = useState(0)
  const [returnFocusId, setReturnFocusId] = useState(NEW_PROJECT_BUTTON_ID)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const deleteTitleId = `${id}-delete-title`
  const deleteDescriptionId = `${id}-delete-description`

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return projects
      .filter(project => statusFilter === 'all' || project.status === statusFilter)
      .filter(project => {
        if (!needle) return true

        const owner = findMember(members, project.ownerId)?.name ?? ''

        return [project.name, owner, project.description].some(text => text.toLocaleLowerCase().includes(needle))
      })
      .sort((a, b) =>
        sortDirection === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)
      )
  }, [members, projects, query, sortDirection, statusFilter])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = (): void => {
    setQuery('')
    setStatusFilter('all')
    focusById(`${id}-search`)
  }

  const openEditor = (project: Project | null, focusId: string): void => {
    setEditorProject(project)
    setReturnFocusId(focusId)
    setEditorKey(key => key + 1)
    setEditorOpen(true)
  }

  const handleEditorOpenChange = (open: boolean): void => {
    setEditorOpen(open)

    if (!open) focusById(returnFocusId)
  }

  const saveProject = (draft: ProjectDraft): void => {
    if (editorProject) {
      const editedId = editorProject.id

      onChange(current => current.map(project => (project.id === editedId ? { ...project, ...draft } : project)))
      toast.create({ title: 'Project updated', description: `${draft.name} was saved.`, variant: 'success' })
    } else {
      onChange(current => [...current, { id: createId(), progress: 0, spent: 0, ...draft }])
      toast.create({ title: 'Project created', description: `${draft.name} was added.`, variant: 'success' })
    }
  }

  const handleDeleteOpenChange = (open: boolean): void => {
    if (open) return

    const target = deleteTarget

    setDeleteTarget(null)

    if (target) focusById(actionsTriggerId(target.id))
  }

  const confirmDelete = (): void => {
    if (!deleteTarget) return

    const removed = deleteTarget

    onChange(current => current.filter(project => project.id !== removed.id))
    setDeleteTarget(null)
    toast.create({ title: 'Project deleted', description: `${removed.name} was removed.`, variant: 'success' })
    focusById(NEW_PROJECT_BUTTON_ID)
  }

  return (
    <div className="fn-page">
      <header className="fn-page-header">
        <div>
          <h1 className="fn-page-title">Projects</h1>
          <p className="fn-page-subtitle">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'} tracked
          </p>
        </div>
        <Button id={NEW_PROJECT_BUTTON_ID} onClick={() => openEditor(null, NEW_PROJECT_BUTTON_ID)}>
          <Icon icon={Plus} />
          New project
        </Button>
      </header>

      <search className="fn-toolbar" aria-label="Filter projects">
        <Field className="fn-toolbar-search">
          <Label htmlFor={`${id}-search`}>Search</Label>
          <SearchField
            id={`${id}-search`}
            placeholder="Name, owner or description"
            value={query}
            onChange={event => setQuery(event.currentTarget.value)}
          />
        </Field>
        <Field>
          <Label htmlFor={`${id}-status`}>Status</Label>
          <Select
            id={`${id}-status`}
            value={statusFilter}
            onValueChange={value => setStatusFilter(isProjectStatus(value) ? value : 'all')}
            options={[{ value: 'all', label: 'All statuses' }, ...statusOptions.map(o => ({ value: o.value, label: o.label }))]}
          />
        </Field>
        <Field>
          <Label htmlFor={`${id}-sort`}>Sort by due date</Label>
          <Select
            id={`${id}-sort`}
            value={sortDirection}
            onValueChange={value => setSortDirection(value === 'desc' ? 'desc' : 'asc')}
            options={[
              { value: 'asc', label: 'Soonest first' },
              { value: 'desc', label: 'Latest first' }
            ]}
          />
        </Field>
      </search>

      <p className="fn-visually-hidden" role="status" aria-live="polite">
        {visibleProjects.length === 1 ? '1 project shown' : `${visibleProjects.length} projects shown`}
      </p>

      {visibleProjects.length === 0 ? (
        <Empty className="fn-empty">
          <Icon icon={SearchX} size="xl" />
          <h2>No projects match</h2>
          <p>
            {filtersActive
              ? 'Try a different search or status, or clear the filters to see every project.'
              : 'There are no projects yet. Create one to get started.'}
          </p>
          {filtersActive ? (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </Empty>
      ) : (
        <Table layout="records" className="fn-table">
          <table role="table" aria-labelledby={`${id}-caption`}>
            <caption id={`${id}-caption`} className="fn-visually-hidden">
              Projects, sorted by due date, {sortDirection === 'asc' ? 'soonest first' : 'latest first'}
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">
                  Project
                </th>
                <th role="columnheader" scope="col">
                  Owner
                </th>
                <th role="columnheader" scope="col">
                  Status
                </th>
                <th role="columnheader" scope="col" aria-sort={sortDirection === 'asc' ? 'ascending' : 'descending'}>
                  Due date
                </th>
                <th role="columnheader" scope="col">
                  Progress
                </th>
                <th role="columnheader" scope="col">
                  <span className="fn-visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visibleProjects.map(project => {
                const owner = findMember(members, project.ownerId)
                const over = isOverBudget(project)

                return (
                  <tr role="row" key={project.id}>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Project
                      </span>
                      <span className="fn-cell-stack">
                        <strong>{project.name}</strong>
                        <span className={over ? 'fn-over-budget fn-small' : 'fn-muted fn-small'}>
                          {formatCurrency(project.spent)} of {formatCurrency(project.budget)}
                          {over ? ' (over budget)' : ''}
                        </span>
                      </span>
                    </td>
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
                      <Badge variant={statusBadgeVariant(project.status)}>{statusLabel(project.status)}</Badge>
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
                      <span className="fn-table-progress">
                        <Progress value={project.progress} max={100} aria-label={`${project.name} progress`} />
                        <span className="fn-progress-value">{project.progress}%</span>
                      </span>
                    </td>
                    <td role="cell" className="fn-actions-cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Actions
                      </span>
                      <RowActions
                        project={project}
                        onEdit={target => openEditor(target, actionsTriggerId(target.id))}
                        onDelete={setDeleteTarget}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Table>
      )}

      <ProjectDialog
        formKey={`${editorProject?.id ?? 'new'}-${editorKey}`}
        open={editorOpen}
        project={editorProject}
        members={members}
        onOpenChange={handleEditorOpenChange}
        onSave={saveProject}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={handleDeleteOpenChange}
        aria-labelledby={deleteTitleId}
        aria-describedby={deleteDescriptionId}
      >
        <DialogHeader>
          <DialogTitle id={deleteTitleId}>Delete project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id={deleteDescriptionId}>
            {deleteTarget ? <strong>{deleteTarget.name}</strong> : 'This project'} and its budget history will be removed.
            This can’t be undone.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline" autoFocus>
            Cancel
          </DialogClose>
          <Button variant="destructive" tone="danger" onClick={confirmDelete}>
            <Icon icon={Trash} />
            Delete project
          </Button>
        </DialogFooter>
      </AlertDialog>
    </div>
  )
}
