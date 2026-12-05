import {
  AlertDialog,
  Badge,
  Button,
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
  Label,
  PageHeader,
  Progress,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Pencil, Plus, SearchX, Trash } from '@santi020k/lumen-react/icons'
import { useMemo, useRef, useState } from 'react'
import type { Project, ProjectStatus } from '../data'
import { formatDueDate, isProjectStatus, memberName, statusLabel, statusOptions, statusTone } from '../lib'
import { ProjectDialog } from './ProjectDialog'

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

interface ProjectsProps {
  projects: Project[]
  onSave: (project: Project) => void
  onDelete: (id: string) => void
  onActivity: (message: string) => void
}

const statusFilterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const sortOptions = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

const triggerSelector = (id: string) => `[data-fn-actions="${CSS.escape(id)}"]`

const focusRowTrigger = (id: string) => {
  document.querySelector<HTMLElement>(triggerSelector(id))?.focus()
}

interface RowActionsProps {
  project: Project
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
}

function RowActions({ project, onEdit, onDelete }: RowActionsProps) {
  const [open, setOpen] = useState(false)

  // Close the menu and put focus on its trigger first, so the dialog returns focus there.
  const run = (action: (project: Project) => void) => {
    setOpen(false)
    focusRowTrigger(project.id)
    action(project)
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} placement="bottom-end" className="fn-row-menu">
      <DropdownMenuTrigger
        data-fn-actions={project.id}
        aria-label={`Actions for ${project.name}`}
        className="fn-row-menu__trigger"
      >
        <Icon icon={Ellipsis} />
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={`Actions for ${project.name}`}>
        <DropdownMenuItem onClick={() => run(onEdit)}>
          <Icon icon={Pencil} />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => run(onDelete)} className="fn-danger-item">
          <Icon icon={Trash} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Projects({ projects, onSave, onDelete, onActivity }: ProjectsProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')

  const [editorOpen, setEditorOpen] = useState(false)
  const [editorKey, setEditorKey] = useState(0)
  const [editing, setEditing] = useState<Project | undefined>(undefined)
  const [pendingDelete, setPendingDelete] = useState<Project | undefined>(undefined)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    const filtered = projects.filter(project => {
      if (statusFilter !== 'all' && project.status !== statusFilter) return false
      if (!needle) return true

      return [project.name, project.description, memberName(project.ownerId)].some(text =>
        text.toLocaleLowerCase().includes(needle)
      )
    })

    return filtered.sort((a, b) =>
      sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)
    )
  }, [projects, query, sort, statusFilter])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const openEditor = (project: Project | undefined) => {
    setEditing(project)
    setEditorKey(key => key + 1)
    setEditorOpen(true)
  }

  const handleSave = (project: Project, mode: 'create' | 'edit') => {
    onSave(project)

    if (mode === 'create') {
      onActivity(`created ${project.name}`)
      toast.create({ title: 'Project created', description: `${project.name} was added.`, variant: 'success' })
    } else {
      onActivity(`updated ${project.name}`)
      toast.create({ title: 'Project updated', description: `${project.name} was saved.`, variant: 'success' })
    }
  }

  const confirmDelete = () => {
    if (!pendingDelete) return

    const removed = pendingDelete

    onDelete(removed.id)
    onActivity(`deleted ${removed.name}`)
    setPendingDelete(undefined)
    toast.create({ title: 'Project deleted', description: `${removed.name} was removed.` })
    // The row and its menu are gone; hand focus to a stable control after the dialog closes.
    window.setTimeout(() => newButtonRef.current?.focus(), 0)
  }

  const resultSummary = hasFilters
    ? `Showing ${visible.length} of ${projects.length} projects`
    : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`

  return (
    <div className="fn-page">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Search, filter and manage every project in the portfolio."
        actions={
          <Button ref={newButtonRef} onClick={() => openEditor(undefined)}>
            <Icon icon={Plus} />
            New project
          </Button>
        }
      />

      <search className="fn-filters" aria-label="Filter projects">
        <div className="fn-filters__field fn-filters__field--search">
          <Label htmlFor="fn-project-search">Search</Label>
          <SearchField
            id="fn-project-search"
            ref={searchRef}
            placeholder="Name, owner or description"
            value={query}
            onChange={event => setQuery(event.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="fn-filters__field">
          <Label id="fn-status-filter-label">Status</Label>
          <Select
            id="fn-status-filter"
            options={statusFilterOptions}
            value={statusFilter}
            onValueChange={value => {
              if (value === 'all' || isProjectStatus(value)) setStatusFilter(value)
            }}
            aria-labelledby="fn-status-filter-label"
          />
        </div>
        <div className="fn-filters__field">
          <Label id="fn-sort-label">Sort</Label>
          <Select
            id="fn-sort"
            options={sortOptions}
            value={sort}
            onValueChange={value => {
              if (value === 'asc' || value === 'desc') setSort(value)
            }}
            aria-labelledby="fn-sort-label"
          />
        </div>
      </search>

      <p role="status" className="fn-result-count fn-muted">
        {resultSummary}
      </p>

      {visible.length === 0 ? (
        hasFilters ? (
          <Empty className="fn-empty">
            <Icon icon={SearchX} size="xl" />
            <h2>No projects match</h2>
            <p>Try a different search term or status, or clear the filters to see every project.</p>
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </Empty>
        ) : (
          <Empty className="fn-empty">
            <h2>No projects yet</h2>
            <p>Create your first project to start tracking progress and budget.</p>
            <Button onClick={() => openEditor(undefined)}>
              <Icon icon={Plus} />
              New project
            </Button>
          </Empty>
        )
      ) : (
        <Table layout="records" className="fn-table">
          <table role="table">
            <caption className="fn-visually-hidden">
              Projects, sorted by due date, {sort === 'asc' ? 'earliest first' : 'latest first'}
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
                <th role="columnheader" scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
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
              {visible.map(project => (
                <tr role="row" key={project.id}>
                  <td role="cell" className="ui-table__cell--wide">
                    <span className="ui-table__label" aria-hidden="true">
                      Name
                    </span>
                    <span className="fn-strong">{project.name}</span>
                    {project.description && <span className="fn-cell-sub">{project.description}</span>}
                  </td>
                  <td role="cell">
                    <span className="ui-table__label" aria-hidden="true">
                      Owner
                    </span>
                    {memberName(project.ownerId)}
                  </td>
                  <td role="cell">
                    <span className="ui-table__label" aria-hidden="true">
                      Status
                    </span>
                    <Badge variant={statusTone[project.status]}>{statusLabel(project.status)}</Badge>
                  </td>
                  <td role="cell">
                    <span className="ui-table__label" aria-hidden="true">
                      Due date
                    </span>
                    <time dateTime={project.dueDate}>{formatDueDate(project.dueDate)}</time>
                  </td>
                  <td role="cell">
                    <span className="ui-table__label" aria-hidden="true">
                      Progress
                    </span>
                    <div className="fn-table-progress">
                      <Progress value={project.progress} max={100} aria-label={`${project.name} progress`} />
                      <span className="fn-table-progress__value">{project.progress}%</span>
                    </div>
                  </td>
                  <td role="cell" className="fn-table__actions">
                    <RowActions project={project} onEdit={openEditor} onDelete={setPendingDelete} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}

      <ProjectDialog
        key={editorKey}
        open={editorOpen}
        project={editing}
        onOpenChange={setEditorOpen}
        onSave={handleSave}
      />

      <AlertDialog
        open={pendingDelete !== undefined}
        onOpenChange={open => {
          if (!open) setPendingDelete(undefined)
        }}
        aria-labelledby="fn-delete-title"
        aria-describedby="fn-delete-description"
      >
        <DialogHeader>
          <DialogTitle id="fn-delete-title">Delete project?</DialogTitle>
          <p id="fn-delete-description" className="fn-muted">
            {pendingDelete
              ? `“${pendingDelete.name}” and its history will be removed. This can’t be undone.`
              : 'This project will be removed.'}
          </p>
        </DialogHeader>
        <DialogFooter className="fn-dialog-actions">
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button variant="destructive" onClick={confirmDelete}>
            Delete project
          </Button>
        </DialogFooter>
      </AlertDialog>
    </div>
  )
}
