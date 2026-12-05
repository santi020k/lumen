import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import {
  AlertDialog,
  Avatar,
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
  VisuallyHidden,
  useDialog,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Pencil, Plus, Trash } from '@santi020k/lumen-react/icons'
import type { Member, Project, ProjectStatus } from '../data'
import { formatDueDate, isProjectStatus, statusBadgeVariant, statusLabel, statusOptions } from '../lib/format'
import { ProjectDialog, type ProjectInput } from './ProjectDialog'

type StatusFilter = 'all' | ProjectStatus
type SortOrder = 'asc' | 'desc'

const statusFilterOptions = [{ label: 'All statuses', value: 'all' }, ...statusOptions]

const sortOptions = [
  { label: 'Due date, soonest first', value: 'asc' },
  { label: 'Due date, latest first', value: 'desc' }
]

const isSortOrder = (value: string): value is SortOrder => value === 'asc' || value === 'desc'

interface ProjectsProps {
  members: Member[]
  projects: Project[]
  onChange: Dispatch<SetStateAction<Project[]>>
}

export function Projects({ members, projects, onChange }: ProjectsProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const returnFocusRef = useRef<HTMLElement | null>(null)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const memberById = useMemo(() => new Map(members.map(member => [member.id, member])), [members])

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return projects
      .filter(project => statusFilter === 'all' || project.status === statusFilter)
      .filter(project => {
        if (!needle) return true

        const owner = memberById.get(project.ownerId)?.name ?? ''

        return [project.name, owner, project.description].some(text => text.toLocaleLowerCase().includes(needle))
      })
      .toSorted((a, b) => (sortOrder === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [memberById, projects, query, sortOrder, statusFilter])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all'

  const restoreFocus = (): void => {
    const target = returnFocusRef.current

    window.setTimeout(() => {
      if (target?.isConnected) target.focus()
      else newButtonRef.current?.focus()
    }, 0)
  }

  const actionsTriggerFor = (projectId: string): HTMLElement | null => {
    const element = document.querySelector(`[data-project-actions="${projectId}"]`)

    return element instanceof HTMLElement ? element : null
  }

  const openCreate = (trigger: HTMLElement): void => {
    returnFocusRef.current = trigger

    setEditing(null)

    setFormKey(key => key + 1)

    setFormOpen(true)
  }

  const openEdit = (project: Project): void => {
    returnFocusRef.current = actionsTriggerFor(project.id)

    setEditing(project)

    setFormKey(key => key + 1)

    setFormOpen(true)
  }

  const openDelete = (project: Project): void => {
    returnFocusRef.current = actionsTriggerFor(project.id)

    setDeleting(project)

    setDeleteOpen(true)
  }

  const handleFormOpenChange = (next: boolean): void => {
    setFormOpen(next)

    if (!next) restoreFocus()
  }

  const handleDeleteOpenChange = (next: boolean): void => {
    setDeleteOpen(next)

    if (!next) restoreFocus()
  }

  const handleSave = (input: ProjectInput): void => {
    if (editing) {
      onChange(current => current.map(project => (project.id === editing.id ? { ...project, ...input } : project)))

      toast.create({ title: 'Project updated', variant: 'success' })
    } else {
      const created: Project = {
        ...input,
        id: `p-${Date.now().toString(36)}`,
        progress: 0,
        spent: 0
      }

      onChange(current => [...current, created])

      toast.create({ title: 'Project created', variant: 'success' })
    }

    setFormOpen(false)

    restoreFocus()
  }

  const confirmDelete = (): void => {
    if (!deleting) return

    onChange(current => current.filter(project => project.id !== deleting.id))

    toast.create({ title: 'Project deleted', variant: 'success' })

    returnFocusRef.current = newButtonRef.current

    setDeleteOpen(false)

    restoreFocus()
  }

  const clearFilters = (): void => {
    setQuery('')

    setStatusFilter('all')

    searchRef.current?.focus()
  }

  const deleteDialog = useDialog({ alert: true, onOpenChange: handleDeleteOpenChange, open: deleteOpen })

  return (
    <div className="fn-page">
      <header className="fn-page-header fn-page-header--split">
        <div>
          <h1 className="fn-page-title">Projects</h1>
          <p className="fn-page-lede">Search, filter and manage every project.</p>
        </div>
        <Button ref={newButtonRef} onClick={event => openCreate(event.currentTarget)}>
          <Icon icon={Plus} />
          New project
        </Button>
      </header>

      <search className="fn-toolbar">
        <Field className="fn-toolbar__search">
          <Label htmlFor="project-search">Search projects</Label>
          <SearchField
            id="project-search"
            placeholder="Name, owner or description"
            ref={searchRef}
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Field>
        <Field>
          <Label htmlFor="status-filter">Status</Label>
          <Select
            id="status-filter"
            options={statusFilterOptions}
            value={statusFilter}
            onValueChange={value => {
              if (value === 'all' || isProjectStatus(value)) setStatusFilter(value)
            }}
          />
        </Field>
        <Field>
          <Label htmlFor="sort-order">Sort</Label>
          <Select
            id="sort-order"
            options={sortOptions}
            value={sortOrder}
            onValueChange={value => {
              if (isSortOrder(value)) setSortOrder(value)
            }}
          />
        </Field>
      </search>

      <p aria-live="polite" className="fn-result-count" role="status">
        Showing {visibleProjects.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </p>

      {visibleProjects.length === 0 ? (
        <Empty>
          <h2>{hasFilters ? 'No projects match your filters' : 'No projects yet'}</h2>
          <p>
            {hasFilters
              ? 'Try a different search term or status, or clear the filters to see every project.'
              : 'Create a project to start tracking progress and budget.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button onClick={event => openCreate(event.currentTarget)}>
              <Icon icon={Plus} />
              New project
            </Button>
          )}
        </Empty>
      ) : (
        <Table layout="records">
          <table aria-label="Projects" role="table">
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
                <th aria-sort={sortOrder === 'asc' ? 'ascending' : 'descending'} role="columnheader" scope="col">
                  Due date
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
              {visibleProjects.map(project => {
                const owner = memberById.get(project.ownerId)

                return (
                  <tr key={project.id} role="row">
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Name
                      </span>
                      <span className="fn-project-name">{project.name}</span>
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Owner
                      </span>
                      <span className="fn-owner">
                        <Avatar aria-hidden="true" fallback={owner?.initials ?? '?'} />
                        <span>{owner?.name ?? 'Unassigned'}</span>
                      </span>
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
                      <time dateTime={project.dueDate}>{formatDueDate(project.dueDate)}</time>
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Progress
                      </span>
                      <span className="fn-table-progress">
                        <Progress aria-label={`${project.name} progress`} value={project.progress} />
                        <span className="fn-tabular">{project.progress}%</span>
                      </span>
                    </td>
                    <td className="fn-actions-cell" role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Actions
                      </span>
                      <DropdownMenu placement="bottom-end">
                        <DropdownMenuTrigger aria-label={`Actions for ${project.name}`} data-project-actions={project.id}>
                          <Icon icon={Ellipsis} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => openEdit(project)}>
                            <Icon icon={Pencil} />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => openDelete(project)}>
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

      <ProjectDialog
        formKey={formKey}
        members={members}
        open={formOpen}
        project={editing}
        onOpenChange={handleFormOpenChange}
        onSave={handleSave}
      />

      <AlertDialog
        {...deleteDialog.dialogProps}
        aria-describedby="delete-dialog-description"
        aria-labelledby="delete-dialog-title"
      >
        <DialogHeader>
          <DialogTitle id="delete-dialog-title">Delete project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="delete-dialog-description">
            {deleting ? (
              <>
                <strong>{deleting.name}</strong> and its budget history will be removed. This can’t be undone.
              </>
            ) : (
              'This project will be removed.'
            )}
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose autoFocus variant="outline">
            Cancel
          </DialogClose>
          <Button tone="danger" onClick={confirmDelete}>
            Delete project
          </Button>
        </DialogFooter>
      </AlertDialog>
    </div>
  )
}
