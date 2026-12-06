import { useRef, useState } from 'react'
import { FolderSearchIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react'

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
import { Card, CardContent } from '@/components/ui/card'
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
import { Progress, ProgressValue } from '@/components/ui/progress'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { StatusBadge } from '@/components/status-badge'
import type { Member, Project, ProjectStatus } from '@/data'
import { cn } from '@/lib/utils'
import { formatDate, isProjectStatus, statusLabels, statusOrder } from '@/lib/format'
import { ProjectFormDialog, type ProjectFormValues } from '@/pages/project-form-dialog'

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  compact: boolean
  onCreate: (values: ProjectFormValues) => void
  onUpdate: (id: string, values: ProjectFormValues) => void
  onDelete: (id: string) => void
}

const statusFilterItems: Array<{ label: string; value: StatusFilter }> = [
  { label: 'All statuses', value: 'all' },
  ...statusOrder.map((s) => ({ label: statusLabels[s], value: s }))
]

const sortItems: Array<{ label: string; value: SortDirection }> = [
  { label: 'Due date: soonest first', value: 'asc' },
  { label: 'Due date: latest first', value: 'desc' }
]

function actionsTriggerId(projectId: string) {
  return `project-actions-${projectId}`
}

export function Projects({ projects, members, compact, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteReturnIdRef = useRef<string | null>(null)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const memberById = new Map(members.map((m) => [m.id, m]))
  const normalizedQuery = query.trim().toLowerCase()
  const filtersActive = normalizedQuery !== '' || statusFilter !== 'all'

  const visible = projects
    .filter((p) => statusFilter === 'all' || p.status === statusFilter)
    .filter((p) => {
      if (normalizedQuery === '') return true
      const owner = memberById.get(p.ownerId)
      return (
        p.name.toLowerCase().includes(normalizedQuery) ||
        (owner ? owner.name.toLowerCase().includes(normalizedQuery) : false)
      )
    })
    .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))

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

  const openEdit = (project: Project) => {
    returnFocusRef.current = document.getElementById(actionsTriggerId(project.id))
    setEditing(project)
    setFormOpen(true)
  }

  const handleSubmit = (values: ProjectFormValues) => {
    if (editing) {
      onUpdate(editing.id, values)
      toast.add({ title: 'Project updated', description: values.name, type: 'success' })
    } else {
      onCreate(values)
      toast.add({ title: 'Project created', description: values.name, type: 'success' })
    }
    setFormOpen(false)
  }

  const openDelete = (project: Project) => {
    deleteReturnIdRef.current = actionsTriggerId(project.id)
    setDeleting(project)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    if (!deleting) return
    onDelete(deleting.id)
    toast.add({ title: 'Project deleted', description: deleting.name, type: 'success' })
    // The row (and its menu button) is gone, so focus falls back to "New project".
    deleteReturnIdRef.current = null
    setDeleteOpen(false)
  }

  const cellPadding = compact ? 'py-1.5' : 'py-3'

  return (
    <div className="page-section">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'} tracked.
          </p>
        </div>
        <Button ref={newButtonRef} onClick={openCreate}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          New project
        </Button>
      </div>

      <search className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupInput
            ref={searchRef}
            type="search"
            placeholder="Search by name or owner"
            aria-label="Search projects"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
        </InputGroup>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            items={statusFilterItems}
            value={statusFilter}
            onValueChange={(value) => {
              if (value === 'all' || isProjectStatus(value)) setStatusFilter(value)
            }}
          >
            <SelectTrigger aria-label="Filter by status" className="w-full sm:w-40">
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
              if (value === 'asc' || value === 'desc') setSort(value)
            }}
          >
            <SelectTrigger aria-label="Sort by due date" className="w-full sm:w-52">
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
        </div>
      </search>

      <p className="sr-only" role="status">
        {visible.length} of {projects.length} projects shown
      </p>

      <Card size={compact ? 'sm' : 'default'} className="py-0">
        <CardContent className="px-0">
          {visible.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderSearchIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{filtersActive ? 'No matching projects' : 'No projects yet'}</EmptyTitle>
                <EmptyDescription>
                  {filtersActive
                    ? 'Nothing matches your search and status filter. Try different terms or clear the filters.'
                    : 'Create your first project to start tracking progress.'}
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
          ) : (
            <Table>
              <TableCaption className="sr-only">
                Projects, sorted by due date {sort === 'asc' ? 'soonest first' : 'latest first'}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Project</TableHead>
                  <TableHead className="hidden md:table-cell">Owner</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                    Due date
                  </TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((p) => {
                  const owner = memberById.get(p.ownerId)
                  const ownerName = owner ? owner.name : 'Unassigned'
                  return (
                    <TableRow key={p.id}>
                      <TableCell className={cn('pl-4 whitespace-normal', cellPadding)}>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="font-medium">{p.name}</span>
                          <span className="text-xs text-muted-foreground md:hidden">{ownerName}</span>
                          <span className="text-xs text-muted-foreground sm:hidden">
                            Due <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className={cn('hidden md:table-cell', cellPadding)}>{ownerName}</TableCell>
                      <TableCell className={cellPadding}>
                        <StatusBadge status={p.status} />
                      </TableCell>
                      <TableCell className={cn('hidden sm:table-cell', cellPadding)}>
                        <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                      </TableCell>
                      <TableCell className={cellPadding}>
                        <Progress
                          value={p.progress}
                          aria-label={`${p.name} progress`}
                          className="w-16 gap-1 sm:w-28"
                        >
                          <ProgressValue className="ml-0 text-xs" />
                        </Progress>
                      </TableCell>
                      <TableCell className={cn('pr-4 text-right', cellPadding)}>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            id={actionsTriggerId(p.id)}
                            render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.name}`} />}
                          >
                            <MoreHorizontalIcon aria-hidden="true" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-36">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onClick={() => openEdit(p)}>
                                <PencilIcon aria-hidden="true" />
                                Edit
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem variant="destructive" onClick={() => openDelete(p)}>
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
          )}
        </CardContent>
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
        <AlertDialogContent
          finalFocus={() => {
            const id = deleteReturnIdRef.current
            const trigger = id ? document.getElementById(id) : null
            return trigger ?? newButtonRef.current
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `"${deleting.name}" will be permanently removed. This can't be undone.` : ''}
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
