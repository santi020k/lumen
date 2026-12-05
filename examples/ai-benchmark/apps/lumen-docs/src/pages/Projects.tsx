import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Empty,
  Field,
  Label,
  NativeSelect,
  PageHeader,
  Progress,
  SearchField,
  Table,
  useToast,
  VisuallyHidden
} from '@santi020k/lumen-react'
import { ArrowDownUp, Ellipsis, Icon, Pencil, Plus, Trash } from '@santi020k/lumen-react/icons'
import { type MouseEvent, useMemo, useRef, useState } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import { DeleteProjectDialog } from '../components/DeleteProjectDialog'
import { MemberAvatar } from '../components/MemberAvatar'
import { ProjectDialog, type ProjectDraft } from '../components/ProjectDialog'
import { StatusBadge } from '../components/StatusBadge'
import { focusLater } from '../lib/focus'
import { formatDate, isProjectStatus, statusLabels, statusOrder } from '../lib/format'

type StatusFilter = ProjectStatus | 'all'
type SortDirection = 'ascending' | 'descending'

type DialogState =
  | { kind: 'create' }
  | { kind: 'delete'; projectId: string }
  | { kind: 'edit'; projectId: string }
  | null

interface ProjectsProps {
  members: readonly Member[]
  onCreate: (draft: ProjectDraft) => void
  onDelete: (projectId: string) => void
  onUpdate: (projectId: string, draft: ProjectDraft) => void
  projects: readonly Project[]
}

/** Finds the actions-menu trigger for the menu item that was activated. */
const menuTriggerFor = (event: MouseEvent<HTMLElement>): HTMLElement | null =>
  event.currentTarget.closest('[data-ui-dropdown-menu]')?.querySelector<HTMLElement>('[data-ui-trigger]') ?? null

export function Projects({ members, onCreate, onDelete, onUpdate, projects }: ProjectsProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('ascending')
  const [dialog, setDialog] = useState<DialogState>(null)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const memberById = useMemo(() => new Map(members.map(member => [member.id, member])), [members])

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    const direction = sort === 'ascending' ? 1 : -1

    return projects
      .filter(project => status === 'all' || project.status === status)
      .filter(project => {
        if (!needle) return true

        const owner = memberById.get(project.ownerId)?.name ?? ''

        return [project.name, project.description, owner].some(text => text.toLocaleLowerCase().includes(needle))
      })
      .toSorted((a, b) => direction * a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name))
  }, [memberById, projects, query, sort, status])

  const hasFilters = query.trim() !== '' || status !== 'all'
  const activeProject =
    dialog && dialog.kind !== 'create' ? projects.find(project => project.id === dialog.projectId) : undefined

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
    focusLater(() => searchRef.current)
  }

  const openCreate = () => {
    returnFocusRef.current = newButtonRef.current
    setDialog({ kind: 'create' })
  }

  const closeDialog = (fallback?: HTMLElement | null) => {
    const target = returnFocusRef.current

    setDialog(null)
    focusLater(() => (target?.isConnected ? target : (fallback ?? newButtonRef.current)))
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) closeDialog()
  }

  const handleSave = (draft: ProjectDraft) => {
    if (dialog?.kind === 'edit') {
      onUpdate(dialog.projectId, draft)
      toast.create({ description: draft.name, title: 'Project updated', variant: 'success' })
    } else {
      onCreate(draft)
      toast.create({ description: draft.name, title: 'Project created', variant: 'success' })
    }

    closeDialog()
  }

  const handleDelete = () => {
    if (dialog?.kind !== 'delete') return

    const name = activeProject?.name

    onDelete(dialog.projectId)
    returnFocusRef.current = null
    toast.create({ description: name, title: 'Project deleted' })
    closeDialog(newButtonRef.current)
  }

  const resultsLabel = hasFilters
    ? `Showing ${visibleProjects.length} of ${projects.length} projects`
    : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`

  return (
    <div className="page">
      <PageHeader
        actions={
          <Button onClick={openCreate} ref={newButtonRef}>
            <Icon decorative icon={Plus} />
            New project
          </Button>
        }
        description="Track owners, deadlines and delivery progress for every project."
        headingLevel={1}
        title="Projects"
      />

      <search className="filter-bar" aria-label="Filter projects">
        <Field className="filter-bar__search">
          <Label htmlFor="project-search">Search</Label>
          <SearchField
            id="project-search"
            onChange={event => setQuery(event.target.value)}
            placeholder="Name, owner or description"
            ref={searchRef}
            value={query}
          />
        </Field>
        <Field>
          <Label htmlFor="project-status">Status</Label>
          <NativeSelect
            id="project-status"
            onChange={event => {
              const { value } = event.target

              setStatus(value === 'all' || !isProjectStatus(value) ? 'all' : value)
            }}
            value={status}
          >
            <option value="all">All statuses</option>
            {statusOrder.map(item => (
              <option key={item} value={item}>
                {statusLabels[item]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <Label htmlFor="project-sort">Sort by due date</Label>
          <NativeSelect
            id="project-sort"
            onChange={event => setSort(event.target.value === 'descending' ? 'descending' : 'ascending')}
            value={sort}
          >
            <option value="ascending">Earliest first</option>
            <option value="descending">Latest first</option>
          </NativeSelect>
        </Field>
      </search>

      <p aria-live="polite" className="results-count" role="status">
        {resultsLabel}
      </p>

      {visibleProjects.length > 0 ? (
        <Table className="projects-table" layout="records">
          <table aria-label="Projects">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Owner</th>
                <th scope="col">Status</th>
                <th aria-sort={sort} scope="col">
                  <Button
                    className="sort-button"
                    onClick={() => setSort(current => (current === 'ascending' ? 'descending' : 'ascending'))}
                    size="sm"
                    variant="ghost"
                  >
                    Due date
                    <Icon decorative icon={ArrowDownUp} size="sm" />
                    <VisuallyHidden>
                      , sorted {sort === 'ascending' ? 'earliest first' : 'latest first'}. Activate to reverse.
                    </VisuallyHidden>
                  </Button>
                </th>
                <th scope="col">Progress</th>
                <th scope="col">
                  <VisuallyHidden>Actions</VisuallyHidden>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleProjects.map(project => {
                const owner = memberById.get(project.ownerId)

                return (
                  <tr key={project.id}>
                    <th className="ui-table__cell--wide project-name" scope="row">
                      <span className="project-name__title">{project.name}</span>
                      {project.description && <span className="project-name__description">{project.description}</span>}
                    </th>
                    <td>
                      <span className="ui-table__label">Owner</span>
                      <span className="owner-cell">
                        <MemberAvatar member={owner} />
                        <span>{owner?.name ?? 'Unassigned'}</span>
                      </span>
                    </td>
                    <td>
                      <span className="ui-table__label">Status</span>
                      <StatusBadge status={project.status} />
                    </td>
                    <td>
                      <span className="ui-table__label">Due date</span>
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </td>
                    <td className="progress-cell">
                      <span className="ui-table__label">Progress</span>
                      <span className="progress-cell__bar">
                        <Progress aria-label={`${project.name} progress`} value={project.progress} />
                        <span aria-hidden="true" className="progress-cell__value">
                          {project.progress}%
                        </span>
                      </span>
                    </td>
                    <td className="actions-cell">
                      <DropdownMenu placement="bottom-end">
                        <DropdownMenuTrigger
                          aria-label={`Actions for ${project.name}`}
                          className="ui-button ui-button--ghost ui-button--icon ui-menu__trigger"
                        >
                          <Icon decorative icon={Ellipsis} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent aria-label={`Actions for ${project.name}`}>
                          <DropdownMenuItem
                            onClick={event => {
                              returnFocusRef.current = menuTriggerFor(event)
                              setDialog({ kind: 'edit', projectId: project.id })
                            }}
                          >
                            <Icon decorative icon={Pencil} size="sm" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={event => {
                              returnFocusRef.current = menuTriggerFor(event)
                              setDialog({ kind: 'delete', projectId: project.id })
                            }}
                          >
                            <Icon decorative icon={Trash} size="sm" />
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
      ) : (
        <Empty aria-labelledby="projects-empty-title" className="projects-empty">
          <h2 id="projects-empty-title">{projects.length === 0 ? 'No projects yet' : 'No projects match'}</h2>
          <p>
            {projects.length === 0
              ? 'Create a project to start tracking its progress and budget.'
              : 'Try a different search term or status, or clear the filters to see every project.'}
          </p>
          {hasFilters ? (
            <Button onClick={clearFilters} variant="outline">
              Clear filters
            </Button>
          ) : (
            <Button onClick={openCreate}>
              <Icon decorative icon={Plus} />
              New project
            </Button>
          )}
        </Empty>
      )}

      {(dialog?.kind === 'create' || (dialog?.kind === 'edit' && activeProject)) && (
        <ProjectDialog
          key={activeProject?.id ?? 'new'}
          members={members}
          onOpenChange={handleOpenChange}
          onSubmit={handleSave}
          open
          project={dialog.kind === 'edit' ? activeProject : undefined}
        />
      )}

      {dialog?.kind === 'delete' && activeProject && (
        <DeleteProjectDialog
          onConfirm={handleDelete}
          onOpenChange={handleOpenChange}
          open
          project={activeProject}
        />
      )}
    </div>
  )
}
