import { useMemo, useRef, useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, FolderSearchIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react'

import { ProjectFormDialog, type ProjectInput } from '@/components/project-form-dialog'
import { StatusBadge } from '@/components/status-badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Member, Project, ProjectStatus } from '@/data'
import { useDensity } from '@/hooks/use-density'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { memberById, statusLabels, statusOrder } from '@/lib/projects'

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

const statusFilterItems: { label: string; value: StatusFilter }[] = [
  { label: 'All statuses', value: 'all' },
  ...statusOrder.map((status) => ({ label: statusLabels[status], value: status }))
]

const sortItems: { label: string; value: SortDirection }[] = [
  { label: 'Due date: earliest first', value: 'asc' },
  { label: 'Due date: latest first', value: 'desc' }
]

interface ProjectsPageProps {
  projects: readonly Project[]
  members: readonly Member[]
  onCreate: (input: ProjectInput) => void
  onUpdate: (id: string, input: ProjectInput) => void
  onDelete: (id: string) => void
}

export function ProjectsPage({ projects, members, onCreate, onUpdate, onDelete }: ProjectsPageProps) {
  const density = useDensity()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const actionTriggers = useRef(new Map<string, HTMLButtonElement>())

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return projects
      .filter((project) => statusFilter === 'all' || project.status === statusFilter)
      .filter((project) => {
        if (!needle) return true
        const owner = memberById(members, project.ownerId)?.name ?? ''

        return project.name.toLowerCase().includes(needle) || owner.toLowerCase().includes(needle)
      })
      .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [projects, members, query, statusFilter, sort])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'
  const cellPadding = density === 'compact' ? 'py-1.5' : 'py-3'

  // The row (and its actions button) may be gone after an edit or delete, so fall back to "New project".
  function resolveReturnFocus(): HTMLElement | null {
    const element = returnFocusRef.current

    return element?.isConnected ? element : newButtonRef.current
  }

  function openCreate() {
    returnFocusRef.current = newButtonRef.current
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(project: Project) {
    returnFocusRef.current = actionTriggers.current.get(project.id) ?? newButtonRef.current
    setEditing(project)
    setFormOpen(true)
  }

  function openDelete(project: Project) {
    returnFocusRef.current = actionTriggers.current.get(project.id) ?? newButtonRef.current
    setDeleting(project)
    setDeleteOpen(true)
  }

  function handleSubmit(input: ProjectInput) {
    if (editing) onUpdate(editing.id, input)
    else onCreate(input)
    setFormOpen(false)
  }

  function confirmDelete() {
    if (!deleting) return
    onDelete(deleting.id)
    setDeleteOpen(false)
  }

  function clearFilters() {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">Search, filter and manage every project.</p>
        </div>
        <Button ref={newButtonRef} onClick={openCreate}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          New project
        </Button>
      </div>

      <search className="toolbar" aria-label="Filter projects">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            ref={searchRef}
            type="search"
            aria-label="Search projects"
            placeholder="Search by name or owner"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>

        <Select
          items={statusFilterItems}
          value={statusFilter}
          onValueChange={(value) => {
            if (value) setStatusFilter(value)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {statusFilterItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          items={sortItems}
          value={sort}
          onValueChange={(value) => {
            if (value) setSort(value)
          }}
        >
          <SelectTrigger aria-label="Sort by due date" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {sortItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </search>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {visible.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </p>

      {visible.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderSearchIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{filtersActive ? 'No matching projects' : 'No projects yet'}</EmptyTitle>
              <EmptyDescription>
                {filtersActive
                  ? 'Nothing matches your search and status filter. Try different terms or clear the filters.'
                  : 'Create your first project to start tracking progress and budget.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {filtersActive ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openCreate}>
                  <PlusIcon data-icon="inline-start" aria-hidden="true" />
                  New project
                </Button>
              )}
            </EmptyContent>
          </Empty>
        </Card>
      ) : (
        <Card className="py-0">
          <Table>
            <caption className="sr-only">Projects, sorted by due date {sort === 'asc' ? 'earliest first' : 'latest first'}</caption>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead className="hidden sm:table-cell">Owner</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="hidden md:table-cell" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-2.5"
                    onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')}
                    aria-label={`Due date, sorted ${sort === 'asc' ? 'earliest first' : 'latest first'}. Change sort order`}
                  >
                    Due date
                    {sort === 'asc' ? (
                      <ArrowUpIcon data-icon="inline-end" aria-hidden="true" />
                    ) : (
                      <ArrowDownIcon data-icon="inline-end" aria-hidden="true" />
                    )}
                  </Button>
                </TableHead>
                <TableHead>Progress</TableHead>
                <TableHead className="pr-4 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((project) => {
                const owner = memberById(members, project.ownerId)

                return (
                  <TableRow key={project.id}>
                    <TableCell className={cn('pl-4 whitespace-normal', cellPadding)}>
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-medium break-words">{project.name}</span>
                        <span className="text-xs text-muted-foreground sm:hidden">{owner?.name ?? 'Unassigned'}</span>
                        <span className="text-xs text-muted-foreground md:hidden">Due {formatDate(project.dueDate)}</span>
                        <span className="sm:hidden">
                          <StatusBadge status={project.status} />
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className={cn('hidden sm:table-cell', cellPadding)}>{owner?.name ?? 'Unassigned'}</TableCell>
                    <TableCell className={cn('hidden sm:table-cell', cellPadding)}>
                      <StatusBadge status={project.status} />
                    </TableCell>
                    <TableCell className={cn('hidden md:table-cell', cellPadding)}>
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </TableCell>
                    <TableCell className={cellPadding}>
                      <div className="flex items-center gap-2">
                        <Progress
                          value={project.progress}
                          aria-label={`${project.name} progress`}
                          className="w-14 sm:w-24"
                        />
                        <span className="text-xs text-muted-foreground tabular-nums" aria-hidden="true">
                          {project.progress}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className={cn('pr-4 text-right', cellPadding)}>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          ref={(element: HTMLButtonElement | null) => {
                            if (element) actionTriggers.current.set(project.id, element)
                            else actionTriggers.current.delete(project.id)
                          }}
                          render={<Button variant="ghost" size="icon-sm" />}
                          aria-label={`Actions for ${project.name}`}
                        >
                          <MoreHorizontalIcon aria-hidden="true" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => openEdit(project)}>
                              <PencilIcon aria-hidden="true" />
                              Edit
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuItem variant="destructive" onClick={() => openDelete(project)}>
                              <Trash2Icon aria-hidden="true" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editing}
        members={members}
        onSubmit={handleSubmit}
        finalFocus={resolveReturnFocus}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent finalFocus={resolveReturnFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name ?? 'project'}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the project and its budget history from Fieldnote. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
