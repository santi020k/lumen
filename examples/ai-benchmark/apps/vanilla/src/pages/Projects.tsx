import { useId, useRef, useState } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import { ActionsMenu } from '../components/ActionsMenu'
import { Dialog } from '../components/Dialog'
import { Avatar, ProgressBar, StatusBadge } from '../components/Display'
import { Select } from '../components/Field'
import { ArrowDownIcon, ArrowUpIcon, EditIcon, InboxIcon, PlusIcon, SearchIcon, TrashIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { formatDate, isOverdue } from '../lib/format'
import { STATUS_LABELS, STATUS_OPTIONS, isProjectStatus } from '../lib/status'
import type { ProjectDraft } from '../types'
import { ProjectFormDialog } from './ProjectFormDialog'

type StatusFilter = ProjectStatus | 'all'
type SortDirection = 'asc' | 'desc'

type FormState = { mode: 'create' } | { mode: 'edit'; project: Project }

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  onCreate: (draft: ProjectDraft) => void
  onUpdate: (id: string, draft: ProjectDraft) => void
  onDelete: (id: string) => void
}

export function Projects({ projects, members, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')
  const [formState, setFormState] = useState<FormState | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  const idBase = useId()
  const memberById = new Map(members.map((member) => [member.id, member]))

  const normalizedQuery = query.trim().toLowerCase()
  const visible = projects
    .filter((project) => statusFilter === 'all' || project.status === statusFilter)
    .filter((project) => {
      if (!normalizedQuery) return true
      const owner = memberById.get(project.ownerId)?.name ?? ''
      return [project.name, project.description, owner].some((text) => text.toLowerCase().includes(normalizedQuery))
    })
    .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))

  const filtersActive = normalizedQuery !== '' || statusFilter !== 'all'

  function clearFilters() {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  function handleSubmit(draft: ProjectDraft) {
    if (!formState) return
    if (formState.mode === 'create') {
      onCreate(draft)
      notify('Project created')
    } else {
      onUpdate(formState.project.id, draft)
      notify('Project updated')
    }
    setFormState(null)
  }

  function confirmDelete() {
    if (!pendingDelete) return
    onDelete(pendingDelete.id)
    setPendingDelete(null)
    notify('Project deleted')
  }

  const resultSummary = filtersActive
    ? `Showing ${visible.length} of ${projects.length} projects`
    : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`

  return (
    <>
      <PageHeader
        title="Projects"
        description="Track ownership, status and delivery dates for every project."
        headingRef={headingRef}
        actions={
          <button type="button" className="button button--primary" onClick={() => setFormState({ mode: 'create' })}>
            <PlusIcon width={18} height={18} />
            New project
          </button>
        }
      />

      <section className="card" aria-labelledby={`${idBase}-list-heading`}>
        <h2 id={`${idBase}-list-heading`} className="visually-hidden">
          Project list
        </h2>
        <div className="toolbar" role="search" aria-label="Filter projects">
          <div className="toolbar-field toolbar-field--search">
            <label htmlFor={`${idBase}-search`} className="toolbar-label">
              Search
            </label>
            <div className="input-with-icon">
              <SearchIcon width={16} height={16} className="input-icon" />
              <input
                ref={searchRef}
                id={`${idBase}-search`}
                className="control"
                type="search"
                placeholder="Name, owner or description"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>
          <div className="toolbar-field">
            <label htmlFor={`${idBase}-status`} className="toolbar-label">
              Status
            </label>
            <Select
              id={`${idBase}-status`}
              value={statusFilter}
              onChange={(event) => {
                const value = event.target.value
                setStatusFilter(isProjectStatus(value) ? value : 'all')
              }}
            >
              <option value="all">All statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </Select>
          </div>
          <div className="toolbar-field">
            <label htmlFor={`${idBase}-sort`} className="toolbar-label">
              Sort by due date
            </label>
            <Select
              id={`${idBase}-sort`}
              value={sort}
              onChange={(event) => setSort(event.target.value === 'desc' ? 'desc' : 'asc')}
            >
              <option value="asc">Earliest first</option>
              <option value="desc">Latest first</option>
            </Select>
          </div>
        </div>

        <p className="result-summary" aria-live="polite">
          {resultSummary}
        </p>

        {visible.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">
              <InboxIcon width={28} height={28} />
            </span>
            {filtersActive ? (
              <>
                <h3 className="empty-title">No projects match your filters</h3>
                <p className="empty-text">Try a different search term or status.</p>
                <button type="button" className="button button--secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <h3 className="empty-title">No projects yet</h3>
                <p className="empty-text">Create your first project to start tracking progress.</p>
              </>
            )}
          </div>
        ) : (
          <table className="project-table">
            <caption className="visually-hidden">
              Projects, sorted by due date, {sort === 'asc' ? 'earliest first' : 'latest first'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Owner</th>
                <th scope="col">Status</th>
                <th scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                  <button
                    type="button"
                    className="sort-button"
                    onClick={() => setSort((current) => (current === 'asc' ? 'desc' : 'asc'))}
                  >
                    Due date
                    {sort === 'asc' ? <ArrowUpIcon width={14} height={14} /> : <ArrowDownIcon width={14} height={14} />}
                    <span className="visually-hidden">
                      , sorted {sort === 'asc' ? 'earliest first' : 'latest first'}. Activate to reverse.
                    </span>
                  </button>
                </th>
                <th scope="col">Progress</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((project) => {
                const owner = memberById.get(project.ownerId)
                const overdue = project.status !== 'done' && isOverdue(project.dueDate)
                return (
                  <tr key={project.id}>
                    <th scope="row" className="cell-name">
                      <span className="project-name">{project.name}</span>
                      {project.description ? <span className="project-description">{project.description}</span> : null}
                    </th>
                    <td className="cell-owner" data-label="Owner">
                      <span className="owner">
                        <Avatar initials={owner?.initials ?? '?'} seed={project.ownerId} size="sm" />
                        <span>{owner?.name ?? 'Unassigned'}</span>
                      </span>
                    </td>
                    <td className="cell-status" data-label="Status">
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="cell-due" data-label="Due date">
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                      {overdue ? <span className="overdue">Overdue</span> : null}
                    </td>
                    <td className="cell-progress" data-label="Progress">
                      <span className="progress-inline">
                        <ProgressBar
                          value={project.progress}
                          label={`${project.name} progress`}
                          tone={project.status === 'done' ? 'success' : project.status === 'at-risk' ? 'danger' : 'default'}
                        />
                        <span className="progress-value">{project.progress}%</span>
                      </span>
                    </td>
                    <td className="cell-actions">
                      <ActionsMenu
                        label={`Actions for ${project.name}`}
                        actions={[
                          {
                            id: 'edit',
                            label: 'Edit',
                            icon: <EditIcon width={16} height={16} />,
                            onSelect: () => setFormState({ mode: 'edit', project })
                          },
                          {
                            id: 'delete',
                            label: 'Delete',
                            tone: 'danger',
                            icon: <TrashIcon width={16} height={16} />,
                            onSelect: () => setPendingDelete(project)
                          }
                        ]}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {formState ? (
        <ProjectFormDialog
          key={formState.mode === 'edit' ? formState.project.id : 'new'}
          project={formState.mode === 'edit' ? formState.project : null}
          members={members}
          existingProjects={projects}
          onCancel={() => setFormState(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <Dialog
        open={pendingDelete !== null}
        role="alertdialog"
        size="sm"
        title="Delete project?"
        description={
          <>
            <strong>{pendingDelete?.name}</strong> will be permanently removed. This can’t be undone.
          </>
        }
        onClose={() => setPendingDelete(null)}
        initialFocusRef={cancelDeleteRef}
        finalFocusRef={headingRef}
      >
        <div className="dialog-footer">
          <button ref={cancelDeleteRef} type="button" className="button button--secondary" onClick={() => setPendingDelete(null)}>
            Cancel
          </button>
          <button type="button" className="button button--danger" onClick={confirmDelete}>
            Delete project
          </button>
        </div>
      </Dialog>
    </>
  )
}
