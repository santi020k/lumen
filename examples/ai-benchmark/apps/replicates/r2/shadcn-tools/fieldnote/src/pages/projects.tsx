import { useRef, useState } from 'react'
import { FolderSearchIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react'

import { members, type Project, type ProjectStatus } from '@/data'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { ProjectFormDialog, type ProjectValues } from '@/components/project-form-dialog'
import { PageHeading, stackGap } from '@/components/page-heading'
import { formatDate, isStatus, statusLabels, statusOrder } from '@/lib/format'

type StatusFilter = 'all' | ProjectStatus
type SortOrder = 'asc' | 'desc'

const statusVariant: Record<ProjectStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'destructive',
  done: 'outline'
}

const filterItems = [
  { value: 'all', label: 'All statuses' },
  ...statusOrder.map(s => ({ value: s, label: statusLabels[s] }))
]

const sortItems = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

const cellPadding = 'py-3 in-data-[density=compact]:py-1'

let nextId = 100

interface Props {
  projects: Project[]
  onChange: (projects: Project[]) => void
}

export function ProjectsPage({ projects, onChange }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortOrder>('asc')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const restoreFocus = useRef<HTMLElement | null>(null)
  const newButton = useRef<HTMLButtonElement>(null)

  const ownerName = (id: string) => members.find(m => m.id === id)?.name ?? 'Unassigned'

  const needle = query.trim().toLowerCase()
  const visible = projects
    .filter(p => status === 'all' || p.status === status)
    .filter(p => !needle || p.name.toLowerCase().includes(needle) || ownerName(p.ownerId).toLowerCase().includes(needle))
    .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))

  const filtered = query !== '' || status !== 'all'

  function clearFilters() {
    setQuery('')
    setStatus('all')
  }

  function openNew() {
    restoreFocus.current = newButton.current
    setEditing(null)
    setFormOpen(true)
  }

  function handleSubmit(values: ProjectValues) {
    if (editing) {
      onChange(projects.map(p => (p.id === editing.id ? { ...p, ...values } : p)))
      toast.add({ title: 'Project updated', type: 'success' })
    } else {
      nextId += 1
      onChange([...projects, { id: `p${nextId}`, progress: 0, spent: 0, ...values }])
      toast.add({ title: 'Project created', type: 'success' })
    }
    setFormOpen(false)
  }

  function confirmDelete() {
    if (!deleting) return
    onChange(projects.filter(p => p.id !== deleting.id))
    // The row (and its menu button) is about to disappear, so hand focus to a stable control.
    restoreFocus.current = newButton.current
    toast.add({ title: 'Project deleted', type: 'success' })
    setDeleteOpen(false)
  }

  return (
    <div className={stackGap}>
      <PageHeading
        title="Projects"
        description="Search, filter and manage everything in flight."
        actions={
          <Button ref={newButton} onClick={openNew}>
            <PlusIcon data-icon="inline-start" />
            New project
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem_14rem]">
        <Field>
          <FieldLabel htmlFor="project-search">Search projects</FieldLabel>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="project-search"
              type="search"
              placeholder="Name or owner"
              className="pl-8"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="project-status-filter">Status</FieldLabel>
          <Select
            items={filterItems}
            value={status}
            onValueChange={v => {
              if (v === 'all' || isStatus(v)) setStatus(v)
            }}
          >
            <SelectTrigger id="project-status-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {filterItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="project-sort">Sort by</FieldLabel>
          <Select
            items={sortItems}
            value={sort}
            onValueChange={v => {
              if (v === 'asc' || v === 'desc') setSort(v)
            }}
          >
            <SelectTrigger id="project-sort" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {sortItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <p className="text-muted-foreground" role="status" aria-live="polite">
        Showing {visible.length} of {projects.length} projects
      </p>

      {visible.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderSearchIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No projects found</EmptyTitle>
            <EmptyDescription>
              {filtered ? 'Nothing matches your search and filters.' : 'Create your first project to get started.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {filtered ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={openNew}>New project</Button>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead className="hidden md:table-cell">Owner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>Due date</TableHead>
                <TableHead className="hidden w-40 sm:table-cell">Progress</TableHead>
                <TableHead className="w-12 pr-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(p => (
                <TableRow key={p.id}>
                  <TableCell className={`${cellPadding} pl-4 whitespace-normal`}>
                    <div className="flex flex-col">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground md:hidden">{ownerName(p.ownerId)}</span>
                      <span className="text-muted-foreground sm:hidden">{p.progress}% complete</span>
                    </div>
                  </TableCell>
                  <TableCell className={`${cellPadding} hidden md:table-cell`}>{ownerName(p.ownerId)}</TableCell>
                  <TableCell className={cellPadding}>
                    <Badge variant={statusVariant[p.status]}>{statusLabels[p.status]}</Badge>
                  </TableCell>
                  <TableCell className={`${cellPadding} whitespace-normal`}>
                    <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                  </TableCell>
                  <TableCell className={`${cellPadding} hidden sm:table-cell`}>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={p.progress}
                        aria-label={`${p.name} progress`}
                        className="flex-1 [&_[data-slot=progress-track]]:h-2"
                      />
                      <span className="w-9 text-right text-muted-foreground tabular-nums">{p.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell className={`${cellPadding} pr-4`}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${p.name}`}
                            onClick={e => {
                              restoreFocus.current = e.currentTarget
                            }}
                          />
                        }
                      >
                        <MoreHorizontalIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditing(p)
                              setFormOpen(true)
                            }}
                          >
                            <PencilIcon />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              setDeleting(p)
                              setDeleteOpen(true)
                            }}
                          >
                            <Trash2Icon />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editing}
        onSubmit={handleSubmit}
        returnFocusTo={restoreFocus}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent finalFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name ?? 'project'}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the project from Fieldnote. This action cannot be undone.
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
