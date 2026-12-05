import { useId, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  AlertDialog,
  Badge,
  Button,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Dialog,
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
  useDialog,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Plus } from '@santi020k/lumen-react/icons'
import type { Member, Project, ProjectStatus } from '../data'
import { ProjectForm, type ProjectDraft } from '../components/ProjectForm'
import { formatDate, isProjectStatus, memberById, statusBadge, statusLabel, statusOptions } from '../lib'

type StatusFilter = ProjectStatus | 'all'
type SortOrder = 'asc' | 'desc'

interface ProjectsProps {
  projects: readonly Project[]
  members: readonly Member[]
  onChange: (update: (previous: Project[]) => Project[]) => void
}

const actionsTriggerId = (id: string) => `project-actions-${id}`

export function Projects({ projects, members, onChange }: ProjectsProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  const [editing, setEditing] = useState<Project | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)
  const [formKey, setFormKey] = useState(0)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const formDialog = useDialog()
  const deleteDialog = useDialog({ alert: true })
  const toast = useToast()
  const formTitleId = useId()
  const deleteTitleId = useId()
  const deleteDescriptionId = useId()

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return projects
      .filter(project => statusFilter === 'all' || project.status === statusFilter)
      .filter(project => {
        if (!needle) return true
        const owner = memberById(members, project.ownerId)?.name ?? ''
        return [project.name, owner, project.description].some(text => text.toLowerCase().includes(needle))
      })
      .sort((a, b) => (sortOrder === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))
  }, [projects, members, query, statusFilter, sortOrder])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const openCreate = (event: MouseEvent<HTMLButtonElement>) => {
    formDialog.triggerRef.current = event.currentTarget
    setEditing(null)
    setFormKey(key => key + 1)
    formDialog.setOpen(true)
  }

  const openEdit = (project: Project) => {
    formDialog.triggerRef.current = document.getElementById(actionsTriggerId(project.id))
    setEditing(project)
    setFormKey(key => key + 1)
    formDialog.setOpen(true)
  }

  const openDelete = (project: Project) => {
    deleteDialog.triggerRef.current = document.getElementById(actionsTriggerId(project.id))
    setPendingDelete(project)
    deleteDialog.setOpen(true)
  }

  const saveProject = (draft: ProjectDraft) => {
    if (editing) {
      const id = editing.id
      onChange(previous => previous.map(project => (project.id === id ? { ...project, ...draft } : project)))
      toast.create({ title: 'Project updated', variant: 'success' })
    } else {
      const created: Project = { id: `p${Date.now().toString(36)}`, progress: 0, spent: 0, ...draft }
      onChange(previous => [...previous, created])
      toast.create({ title: 'Project created', variant: 'success' })
    }
    formDialog.close()
  }

  const confirmDelete = () => {
    if (!pendingDelete) return
    const id = pendingDelete.id
    onChange(previous => previous.filter(project => project.id !== id))
    deleteDialog.close()
    toast.create({ title: 'Project deleted', description: pendingDelete.name, variant: 'default' })
    // The row's actions button is gone, so move focus to a stable control instead.
    window.setTimeout(() => newButtonRef.current?.focus(), 0)
  }

  return (
    <div className="page">
      <header className="page-header page-header--split">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-lede">
            {projects.length} projects · {visible.length} shown
          </p>
        </div>
        <Button ref={newButtonRef} aria-haspopup="dialog" onClick={openCreate}>
          <Icon icon={Plus} />
          New project
        </Button>
      </header>

      <search className="filters" aria-label="Filter projects">
        <Field className="filters__search">
          <Label htmlFor="project-search">Search</Label>
          <SearchField
            ref={searchRef}
            id="project-search"
            placeholder="Name, owner or description"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Field>
        <Field>
          <Label htmlFor="status-filter">Status</Label>
          <Select
            id="status-filter"
            value={statusFilter}
            onValueChange={value => setStatusFilter(isProjectStatus(value) ? value : 'all')}
            options={[{ value: 'all', label: 'All statuses' }, ...statusOptions.map(o => ({ value: o.value, label: o.label }))]}
          />
        </Field>
        <Field>
          <Label htmlFor="sort-order">Sort by due date</Label>
          <Select
            id="sort-order"
            value={sortOrder}
            onValueChange={value => setSortOrder(value === 'desc' ? 'desc' : 'asc')}
            options={[
              { value: 'asc', label: 'Soonest first' },
              { value: 'desc', label: 'Latest first' }
            ]}
          />
        </Field>
      </search>

      <p className="visually-hidden" role="status" aria-live="polite">
        {visible.length === 1 ? '1 project shown' : `${visible.length} projects shown`}
      </p>

      {visible.length === 0 ? (
        <Empty className="projects-empty">
          <h2>No projects match</h2>
          <p>
            {filtersActive ? 'Try a different search term or status.' : 'Create a project to start tracking it here.'}
          </p>
          {filtersActive && (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </Empty>
      ) : (
        <Table layout="records" className="projects-table">
          <table role="table">
            <caption className="visually-hidden">
              Projects sorted by due date, {sortOrder === 'asc' ? 'soonest first' : 'latest first'}
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">Name</th>
                <th role="columnheader" scope="col">Owner</th>
                <th role="columnheader" scope="col">Status</th>
                <th role="columnheader" scope="col" aria-sort={sortOrder === 'asc' ? 'ascending' : 'descending'}>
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
                const owner = memberById(members, project.ownerId)
                return (
                  <tr role="row" key={project.id}>
                    <th role="rowheader" scope="row" className="cell-name">
                      <span className="ui-table__label" aria-hidden="true">Name</span>
                      {project.name}
                    </th>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Owner</span>
                      {owner?.name ?? 'Unassigned'}
                    </td>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Status</span>
                      <Badge variant={statusBadge[project.status]}>{statusLabel(project.status)}</Badge>
                    </td>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Due date</span>
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </td>
                    <td role="cell">
                      <span className="ui-table__label" aria-hidden="true">Progress</span>
                      <span className="cell-progress">
                        <Progress value={project.progress} aria-label={`${project.name} progress`} />
                        <span className="cell-progress__value">{project.progress}%</span>
                      </span>
                    </td>
                    <td role="cell" className="cell-actions">
                      <span className="ui-table__label" aria-hidden="true">Actions</span>
                      <DropdownMenu placement="bottom-end">
                        <DropdownMenuTrigger id={actionsTriggerId(project.id)} aria-label={`Actions for ${project.name}`}>
                          <Icon icon={Ellipsis} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => openEdit(project)}>Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="menu-item--danger" onClick={() => openDelete(project)}>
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

      <Dialog {...formDialog.dialogProps} aria-labelledby={formTitleId} layout="responsive" className="project-dialog">
        {formDialog.open && (
          <ProjectForm
            key={formKey}
            titleId={formTitleId}
            project={editing}
            members={members}
            onCancel={formDialog.close}
            onSave={saveProject}
          />
        )}
      </Dialog>

      <AlertDialog {...deleteDialog.dialogProps} aria-labelledby={deleteTitleId} aria-describedby={deleteDescriptionId}>
        <DialogHeader>
          <DialogTitle id={deleteTitleId}>Delete project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id={deleteDescriptionId}>
            {pendingDelete ? (
              <>
                <strong>{pendingDelete.name}</strong> will be removed permanently. This can’t be undone.
              </>
            ) : null}
          </p>
        </DialogBody>
        <DialogFooter>
          <Button {...deleteDialog.closeProps} variant="outline" autoFocus>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirmDelete}>
            Delete project
          </Button>
        </DialogFooter>
      </AlertDialog>
    </div>
  )
}
