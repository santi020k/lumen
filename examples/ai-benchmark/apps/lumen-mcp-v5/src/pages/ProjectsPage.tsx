import { useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import {
  AlertDialog,
  Badge,
  Button,
  Card,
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
  VisuallyHidden,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Pencil, Plus, Trash } from '@santi020k/lumen-react/icons'
import type { Member, Project, ProjectStatus } from '../data'
import { ProjectFormDialog } from '../components/ProjectFormDialog'
import type { ProjectDraft } from '../components/ProjectFormDialog'
import { formatDate, isProjectStatus, memberName, statusLabel, statusOptions, statusTone } from '../lib/format'

type StatusFilter = ProjectStatus | 'all'
type SortOrder = 'asc' | 'desc'

type EditorState = { mode: 'create' } | { mode: 'edit', project: Project }

interface ProjectsPageProps {
  projects: Project[]
  members: Member[]
  onChange: Dispatch<SetStateAction<Project[]>>
}

const NEW_PROJECT_BUTTON_ID = 'new-project-button'

const actionsButtonId = (projectId: string) => `project-actions-${projectId}`

function focusById(id: string) {
  window.setTimeout(() => {
    document.getElementById(id)?.focus()
  }, 0)
}

export function ProjectsPage({ projects, members, onChange }: ProjectsPageProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const returnFocusId = useRef<string>(NEW_PROJECT_BUTTON_ID)

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return projects
      .filter(project => statusFilter === 'all' || project.status === statusFilter)
      .filter(project => {
        if (needle === '') return true

        const owner = memberName(members, project.ownerId)

        return [project.name, owner, project.description].some(text => text.toLocaleLowerCase().includes(needle))
      })
      .sort((a, b) => sortOrder === 'asc'
        ? a.dueDate.localeCompare(b.dueDate)
        : b.dueDate.localeCompare(a.dueDate))
  }, [projects, members, query, statusFilter, sortOrder])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    focusById('project-search')
  }

  const openCreate = () => {
    returnFocusId.current = NEW_PROJECT_BUTTON_ID
    setEditor({ mode: 'create' })
  }

  const openEdit = (project: Project) => {
    returnFocusId.current = actionsButtonId(project.id)
    setEditor({ mode: 'edit', project })
  }

  const openDelete = (project: Project) => {
    returnFocusId.current = actionsButtonId(project.id)
    setDeleteTarget(project)
  }

  const closeEditor = () => {
    setEditor(null)
    focusById(returnFocusId.current)
  }

  const handleSave = (draft: ProjectDraft) => {
    if (editor?.mode === 'edit') {
      const { id } = editor.project

      onChange(current => current.map(project => (project.id === id ? { ...project, ...draft } : project)))
      toast.create({ title: 'Project updated', description: `${draft.name} was saved.`, variant: 'success' })
    } else {
      const project: Project = {
        id: `p-${crypto.randomUUID()}`,
        progress: 0,
        spent: 0,
        ...draft
      }

      onChange(current => [...current, project])
      toast.create({ title: 'Project created', description: `${draft.name} was added.`, variant: 'success' })
    }

    closeEditor()
  }

  const cancelDelete = () => {
    setDeleteTarget(null)
    focusById(returnFocusId.current)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return

    const { id, name } = deleteTarget

    onChange(current => current.filter(project => project.id !== id))
    setDeleteTarget(null)
    toast.create({ title: 'Project deleted', description: `${name} was removed.`, variant: 'success' })
    focusById(NEW_PROJECT_BUTTON_ID)
  }

  const resultSummary = visibleProjects.length === 1
    ? '1 project'
    : `${visibleProjects.length} projects`

  return (
    <div className="page">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Search, filter and manage every project in the portfolio."
        actions={(
          <Button id={NEW_PROJECT_BUTTON_ID} onClick={openCreate}>
            <Icon icon={Plus} />
            New project
          </Button>
        )}
      />

      <Card as="section" aria-label="Project list" className="projects-card">
        <div className="toolbar" role="search" aria-label="Filter projects">
          <div className="toolbar__search">
            <Label htmlFor="project-search">Search</Label>
            <SearchField
              id="project-search"
              placeholder="Name, owner or description"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </div>
          <div className="toolbar__control">
            <Label htmlFor="project-status-filter">Status</Label>
            <Select
              id="project-status-filter"
              value={statusFilter}
              options={[{ label: 'All statuses', value: 'all' }, ...statusOptions.map(option => ({ label: option.label, value: option.value }))]}
              onValueChange={value => setStatusFilter(isProjectStatus(value) ? value : 'all')}
            />
          </div>
          <div className="toolbar__control">
            <Label htmlFor="project-sort">Sort by due date</Label>
            <Select
              id="project-sort"
              value={sortOrder}
              options={[
                { label: 'Earliest first', value: 'asc' },
                { label: 'Latest first', value: 'desc' }
              ]}
              onValueChange={value => setSortOrder(value === 'desc' ? 'desc' : 'asc')}
            />
          </div>
        </div>

        <p className="result-count" role="status" aria-live="polite">
          Showing {resultSummary}{hasFilters ? ' matching your filters' : ''}
        </p>

        {visibleProjects.length === 0
          ? (
            <Empty aria-labelledby="projects-empty-title">
              <h2 id="projects-empty-title">No projects match</h2>
              <p>Try a different search term or status, or clear the filters to see every project.</p>
              <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
            </Empty>
          )
          : (
            <Table layout="records" className="projects-table">
              <table role="table">
                <caption>
                  <VisuallyHidden>Projects, sorted by due date {sortOrder === 'asc' ? 'earliest first' : 'latest first'}</VisuallyHidden>
                </caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">Name</th>
                    <th role="columnheader" scope="col">Owner</th>
                    <th role="columnheader" scope="col">Status</th>
                    <th role="columnheader" scope="col" aria-sort={sortOrder === 'asc' ? 'ascending' : 'descending'}>Due date</th>
                    <th role="columnheader" scope="col">Progress</th>
                    <th role="columnheader" scope="col"><VisuallyHidden>Actions</VisuallyHidden></th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {visibleProjects.map(project => (
                    <tr role="row" key={project.id}>
                      <th role="rowheader" scope="row" className="projects-table__name">
                        <span className="ui-table__label" aria-hidden="true">Name</span>
                        {project.name}
                      </th>
                      <td role="cell">
                        <span className="ui-table__label" aria-hidden="true">Owner</span>
                        {memberName(members, project.ownerId)}
                      </td>
                      <td role="cell">
                        <span className="ui-table__label" aria-hidden="true">Status</span>
                        <Badge variant={statusTone(project.status)}>{statusLabel(project.status)}</Badge>
                      </td>
                      <td role="cell">
                        <span className="ui-table__label" aria-hidden="true">Due date</span>
                        <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                      </td>
                      <td role="cell">
                        <span className="ui-table__label" aria-hidden="true">Progress</span>
                        <span className="table-progress">
                          <Progress value={project.progress} aria-label={`${project.name} progress`} />
                          <span className="table-progress__value">{project.progress}%</span>
                        </span>
                      </td>
                      <td role="cell" className="projects-table__actions">
                        <span className="ui-table__label" aria-hidden="true">Actions</span>
                        <DropdownMenu placement="bottom-end">
                          <DropdownMenuTrigger id={actionsButtonId(project.id)} aria-label={`Actions for ${project.name}`}>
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
                  ))}
                </tbody>
              </table>
            </Table>
          )}
      </Card>

      {editor && (
        <ProjectFormDialog
          project={editor.mode === 'edit' ? editor.project : null}
          members={members}
          onCancel={closeEditor}
          onSave={handleSave}
        />
      )}

      {deleteTarget && (
        <AlertDialog
          open
          onOpenChange={open => {
            if (!open) cancelDelete()
          }}
          aria-labelledby="delete-project-title"
          aria-describedby="delete-project-description"
        >
          <DialogHeader>
            <DialogTitle id="delete-project-title">Delete project?</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p id="delete-project-description">
              <strong>{deleteTarget.name}</strong> and its details will be removed. This cannot be undone.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" autoFocus onClick={cancelDelete}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete project</Button>
          </DialogFooter>
        </AlertDialog>
      )}
    </div>
  )
}
