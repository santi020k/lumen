import { useMemo, useRef, useState } from 'react'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  FolderPlusIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SearchXIcon,
  Trash2Icon
} from 'lucide-react'
import { toast } from 'sonner'
import type { Member, Project, ProjectStatus } from '@/data'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import { isProjectStatus, statusBadgeClasses, statusLabels, statusOptions } from '@/lib/project-meta'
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { ProjectFormDialog, type ProjectFormValues } from '@/components/project-form-dialog'

type StatusFilter = ProjectStatus | 'all'
type SortDirection = 'asc' | 'desc'

const statusFilterItems: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  ...statusOptions
]

const sortItems: ReadonlyArray<{ value: SortDirection; label: string }> = [
  { value: 'asc', label: 'Due date: soonest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

interface ProjectsPageProps {
  projects: Project[]
  members: Member[]
  onCreate: (values: ProjectFormValues) => void
  onUpdate: (id: string, values: ProjectFormValues) => void
  onDelete: (id: string) => void
}

type PendingAction = { type: 'edit' | 'delete'; project: Project }

export function ProjectsPage({ projects, members, onCreate, onUpdate, onDelete }: ProjectsPageProps) {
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
  const deleteTriggerRef = useRef<HTMLElement | null>(null)

  // After a delete the row's menu button is gone, so fall back to "New project".
  const deleteFinalFocus = () => {
    const trigger = deleteTriggerRef.current
    return trigger?.isConnected ? trigger : newButtonRef.current
  }

  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .filter((p) => {
        if (!q) return true
        const owner = memberById.get(p.ownerId)?.name ?? ''
        return p.name.toLowerCase().includes(q) || owner.toLowerCase().includes(q)
      })
      .sort((a, b) => {
        const order = a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name)
        return sort === 'asc' ? order : -order
      })
  }, [projects, query, statusFilter, sort, memberById])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const openCreate = () => {
    returnFocusRef.current = newButtonRef.current
    setEditing(null)
    setFormOpen(true)
  }

  const runRowAction = (action: PendingAction, trigger: HTMLElement | null) => {
    if (action.type === 'edit') {
      returnFocusRef.current = trigger
      setEditing(action.project)
      setFormOpen(true)
    } else {
      deleteTriggerRef.current = trigger
      setDeleting(action.project)
      setDeleteOpen(true)
    }
  }

  const handleSubmit = (values: ProjectFormValues) => {
    if (editing) {
      onUpdate(editing.id, values)
      toast.success('Project updated')
    } else {
      onCreate(values)
      toast.success('Project created')
    }
    setFormOpen(false)
  }

  const confirmDelete = () => {
    if (!deleting) return
    onDelete(deleting.id)
    setDeleteOpen(false)
    toast.success('Project deleted')
  }

  const ariaSort = sort === 'asc' ? 'ascending' : 'descending'

  return (
    <div className="page-stack">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">Search, filter and manage every project in the portfolio.</p>
        </div>
        <Button ref={newButtonRef} onClick={openCreate} size="lg" className="self-start sm:self-auto">
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          New project
        </Button>
      </div>

      <search aria-label="Filter projects" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
        <div className="flex flex-col gap-2">
          <Label htmlFor="project-search">Search</Label>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchRef}
              id="project-search"
              type="search"
              placeholder="Project or owner name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 pl-8"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label id="status-filter-label" htmlFor="status-filter">
            Status
          </Label>
          <Select
            items={statusFilterItems}
            value={statusFilter}
            onValueChange={(value) => {
              if (value === 'all' || isProjectStatus(value)) setStatusFilter(value)
            }}
          >
            <SelectTrigger id="status-filter" aria-labelledby="status-filter-label" className="h-9! w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusFilterItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label id="sort-label" htmlFor="sort-select">
            Sort
          </Label>
          <Select
            items={sortItems}
            value={sort}
            onValueChange={(value) => {
              if (value === 'asc' || value === 'desc') setSort(value)
            }}
          >
            <SelectTrigger id="sort-select" aria-labelledby="sort-label" className="h-9! w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </search>

      <p className="text-sm text-muted-foreground" aria-live="polite" aria-atomic="true">
        Showing {visible.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </p>

      <Card className="py-0">
        {visible.length === 0 ? (
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {filtersActive ? <SearchXIcon aria-hidden="true" /> : <FolderPlusIcon aria-hidden="true" />}
              </EmptyMedia>
              <EmptyTitle>
                <h2>{filtersActive ? 'No projects match your filters' : 'No projects yet'}</h2>
              </EmptyTitle>
              <EmptyDescription>
                {filtersActive
                  ? 'Try a different search term or status, or clear the filters to see everything.'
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
                  <PlusIcon aria-hidden="true" data-icon="inline-start" />
                  New project
                </Button>
              )}
            </EmptyContent>
          </Empty>
        ) : (
          <Table className="table-fixed md:table-auto">
            <TableCaption className="sr-only">
              Projects, sorted by due date {sort === 'asc' ? 'soonest first' : 'latest first'}
            </TableCaption>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="pl-4">
                  Project
                </TableHead>
                <TableHead scope="col" className="hidden md:table-cell">
                  Owner
                </TableHead>
                <TableHead scope="col" className="w-24 md:w-auto">
                  Status
                </TableHead>
                <TableHead scope="col" aria-sort={ariaSort} className="hidden md:table-cell">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-2.5"
                    onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')}
                  >
                    Due date
                    {sort === 'asc' ? (
                      <ArrowUpIcon aria-hidden="true" data-icon="inline-end" />
                    ) : (
                      <ArrowDownIcon aria-hidden="true" data-icon="inline-end" />
                    )}
                    <span className="sr-only">
                      , sorted {ariaSort}. Activate to sort {sort === 'asc' ? 'descending' : 'ascending'}.
                    </span>
                  </Button>
                </TableHead>
                <TableHead scope="col" className="hidden md:table-cell">
                  Progress
                </TableHead>
                <TableHead scope="col" className="w-12 pr-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((project) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  owner={memberById.get(project.ownerId)}
                  onAction={runRowAction}
                />
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editing}
        members={members}
        onSubmit={handleSubmit}
        returnFocusRef={returnFocusRef}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent finalFocus={deleteFinalFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the project and its budget data. This can’t be undone.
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

interface ProjectRowProps {
  project: Project
  owner: Member | undefined
  onAction: (action: PendingAction, trigger: HTMLElement | null) => void
}

function ProjectRow({ project, owner, onAction }: ProjectRowProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pendingRef = useRef<PendingAction | null>(null)
  const ownerName = owner?.name ?? 'Unassigned'

  return (
    <TableRow>
      <TableCell className="py-3 pl-4 whitespace-normal">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-medium break-words">{project.name}</span>
          <span className="text-xs text-muted-foreground md:hidden">
            {ownerName} · Due <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
          </span>
          <Progress
            value={project.progress}
            aria-label={`${project.name} progress`}
            className="mt-1 flex-nowrap items-center gap-2 md:hidden"
          >
            <span className="order-last text-xs text-muted-foreground tabular-nums" aria-hidden="true">
              {project.progress}%
            </span>
          </Progress>
        </div>
      </TableCell>
      <TableCell className="hidden py-3 md:table-cell">
        <div className="flex items-center gap-2">
          <Avatar size="sm" aria-hidden="true">
            <AvatarFallback className="bg-secondary font-medium text-secondary-foreground">
              {owner?.initials ?? '?'}
            </AvatarFallback>
          </Avatar>
          {ownerName}
        </div>
      </TableCell>
      <TableCell className="py-3">
        <Badge className={cn('border-transparent', statusBadgeClasses[project.status])}>
          {statusLabels[project.status]}
        </Badge>
      </TableCell>
      <TableCell className="hidden py-3 tabular-nums md:table-cell">
        <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
      </TableCell>
      <TableCell className="hidden py-3 md:table-cell">
        <Progress
          value={project.progress}
          aria-label={`${project.name} progress`}
          className="w-36 flex-nowrap items-center gap-2"
        >
          <span className="order-last w-9 text-right text-xs text-muted-foreground tabular-nums" aria-hidden="true">
            {project.progress}%
          </span>
        </Progress>
      </TableCell>
      <TableCell className="py-3 pr-4 text-right">
        <DropdownMenu
          onOpenChangeComplete={(open) => {
            const pending = pendingRef.current
            if (!open && pending) {
              pendingRef.current = null
              onAction(pending, triggerRef.current)
            }
          }}
        >
          <DropdownMenuTrigger
            render={
              <Button
                ref={triggerRef}
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${project.name}`}
              />
            }
          >
            <MoreHorizontalIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={() => (pendingRef.current = { type: 'edit', project })}>
              <PencilIcon aria-hidden="true" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => (pendingRef.current = { type: 'delete', project })}
            >
              <Trash2Icon aria-hidden="true" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  )
}
