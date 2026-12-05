import { useId, useMemo, useRef, useState } from 'react'
import { ActionsMenu } from '../components/ActionsMenu'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { ProgressBar } from '../components/ProgressBar'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/Toast'
import type { Member, Project } from '../data'
import { formatDate, isOverdue, STATUS_LABELS, STATUS_ORDER } from '../lib/format'
import type { ProjectInput, SortDirection, StatusFilter } from '../types'
import { DeleteProjectDialog, ProjectDialog } from './ProjectDialog'
import './Projects.css'

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  onCreate: (input: ProjectInput) => void
  onUpdate: (id: string, input: ProjectInput) => void
  onDelete: (id: string) => void
}

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; project: Project }
  | { kind: 'delete'; project: Project }
  | null

function isStatusFilter(value: string): value is StatusFilter {
  return value === 'all' || STATUS_ORDER.some((status) => status === value)
}

export function Projects({ projects, members, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [dialog, setDialog] = useState<DialogState>(null)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = projects.filter((project) => {
      if (statusFilter !== 'all' && project.status !== statusFilter) return false
      if (needle === '') return true
      const owner = memberById.get(project.ownerId)?.name ?? ''
      return [project.name, owner, project.description].some((text) => text.toLowerCase().includes(needle))
    })
    return filtered.sort((a, b) =>
      sortDirection === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)
    )
  }, [projects, query, statusFilter, sortDirection, memberById])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all'
  const closeDialog = () => setDialog(null)

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const toggleSort = () => setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))

  const resultsSummary =
    visibleProjects.length === projects.length
      ? `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`
      : `Showing ${visibleProjects.length} of ${projects.length} projects`

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Track owners, deadlines and progress for every project.</p>
        </div>
        <button
          ref={newButtonRef}
          type="button"
          className="btn btn--primary"
          onClick={() => setDialog({ kind: 'create' })}
        >
          <Icon name="plus" size={16} />
          New project
        </button>
      </div>

      <section className="card projects-card" aria-labelledby={`${ids}-table-title`}>
        <h2 id={`${ids}-table-title`} className="sr-only">
          Project list
        </h2>
        <div className="toolbar" role="search" aria-label="Filter projects">
          <div className="field toolbar__search">
            <label className="sr-only" htmlFor={`${ids}-search`}>
              Search projects
            </label>
            <span className="input-icon">
              <Icon name="search" size={16} />
              <input
                ref={searchRef}
                id={`${ids}-search`}
                className="input"
                type="search"
                placeholder="Search by name, owner or description"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </span>
          </div>
          <div className="field toolbar__filter">
            <label className="field__label toolbar__label" htmlFor={`${ids}-status`}>
              Status
            </label>
            <span className="select-wrap">
              <select
                id={`${ids}-status`}
                className="select"
                value={statusFilter}
                onChange={(event) => {
                  const next = event.target.value
                  if (isStatusFilter(next)) setStatusFilter(next)
                }}
              >
                <option value="all">All statuses</option>
                {STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} />
            </span>
          </div>
          <div className="field toolbar__filter">
            <label className="field__label toolbar__label" htmlFor={`${ids}-sort`}>
              Sort
            </label>
            <span className="select-wrap">
              <select
                id={`${ids}-sort`}
                className="select"
                value={sortDirection}
                onChange={(event) => setSortDirection(event.target.value === 'desc' ? 'desc' : 'asc')}
              >
                <option value="asc">Due date: soonest first</option>
                <option value="desc">Due date: latest first</option>
              </select>
              <Icon name="chevron-down" size={16} />
            </span>
          </div>
        </div>

        <p className="results-summary" role="status">
          {resultsSummary}
        </p>

        {visibleProjects.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon">
              <Icon name={hasFilters ? 'search' : 'folder'} size={22} />
            </span>
            <h3 className="empty-state__title">{hasFilters ? 'No projects match your filters' : 'No projects yet'}</h3>
            <p className="empty-state__text">
              {hasFilters
                ? 'Try a different search term or status, or clear the filters to see every project.'
                : 'Create your first project to start tracking progress and budget.'}
            </p>
            {hasFilters ? (
              <button type="button" className="btn btn--secondary" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => setDialog({ kind: 'create' })}>
                <Icon name="plus" size={16} />
                New project
              </button>
            )}
          </div>
        ) : (
          <table className="project-table" role="table">
            <caption className="sr-only">
              Projects, sorted by due date, {sortDirection === 'asc' ? 'soonest first' : 'latest first'}
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  Project
                </th>
                <th scope="col" role="columnheader">
                  Owner
                </th>
                <th scope="col" role="columnheader">
                  Status
                </th>
                <th
                  scope="col"
                  role="columnheader"
                  aria-sort={sortDirection === 'asc' ? 'ascending' : 'descending'}
                >
                  <button type="button" className="sort-button" onClick={toggleSort}>
                    Due date
                    <Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} size={14} />
                  </button>
                </th>
                <th scope="col" role="columnheader">
                  Progress
                </th>
                <th scope="col" role="columnheader">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visibleProjects.map((project) => {
                const owner = memberById.get(project.ownerId)
                const overdue = isOverdue(project.dueDate, project.status)
                return (
                  <tr key={project.id} role="row">
                    <th scope="row" role="rowheader" className="cell-name">
                      <span className="project-name">{project.name}</span>
                      {project.description ? <span className="project-desc">{project.description}</span> : null}
                    </th>
                    <td role="cell" className="cell-owner">
                      <span className="owner">
                        <Avatar member={owner} size="sm" />
                        <span className="owner__name">{owner?.name ?? 'Unassigned'}</span>
                      </span>
                    </td>
                    <td role="cell" className="cell-status">
                      <StatusBadge status={project.status} />
                    </td>
                    <td role="cell" className="cell-due">
                      <span className="cell-due__label" aria-hidden="true">
                        Due{' '}
                      </span>
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                      {overdue ? <span className="overdue">Overdue</span> : null}
                    </td>
                    <td role="cell" className="cell-progress">
                      <ProgressBar
                        value={project.progress}
                        label={`${project.name} progress`}
                        tone={
                          project.status === 'done' ? 'success' : project.status === 'at-risk' ? 'danger' : 'default'
                        }
                      />
                    </td>
                    <td role="cell" className="cell-actions">
                      <ActionsMenu
                        label={`Actions for ${project.name}`}
                        actions={[
                          {
                            id: 'edit',
                            label: 'Edit',
                            icon: <Icon name="edit" size={16} />,
                            onSelect: () => setDialog({ kind: 'edit', project })
                          },
                          {
                            id: 'delete',
                            label: 'Delete',
                            tone: 'danger',
                            icon: <Icon name="trash" size={16} />,
                            onSelect: () => setDialog({ kind: 'delete', project })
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

      {dialog?.kind === 'create' ? (
        <ProjectDialog
          members={members}
          returnFocusRef={newButtonRef}
          fallbackFocusRef={newButtonRef}
          onClose={closeDialog}
          onSubmit={(input) => {
            onCreate(input)
            setDialog(null)
            toast('Project created')
          }}
        />
      ) : null}

      {dialog?.kind === 'edit' ? (
        <ProjectDialog
          project={dialog.project}
          members={members}
          fallbackFocusRef={newButtonRef}
          onClose={closeDialog}
          onSubmit={(input) => {
            onUpdate(dialog.project.id, input)
            setDialog(null)
            toast('Project updated')
          }}
        />
      ) : null}

      {dialog?.kind === 'delete' ? (
        <DeleteProjectDialog
          project={dialog.project}
          fallbackFocusRef={newButtonRef}
          onClose={closeDialog}
          onConfirm={() => {
            onDelete(dialog.project.id)
            setDialog(null)
            toast('Project deleted')
          }}
        />
      ) : null}
    </div>
  )
}
