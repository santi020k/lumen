import { useMemo, useRef, useState } from 'react'
import { FolderSearchIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react'

import type { Member, Project, ProjectStatus } from '@/data'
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { ProjectDialog, type ProjectInput } from '@/components/project-dialog'
import { formatDate, isProjectStatus, statusLabels, statusOrder } from '@/lib/format'

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  onCreate: (input: ProjectInput) => void
  onUpdate: (id: string, input: ProjectInput) => void
  onDelete: (id: string) => void
}

type StatusFilter = ProjectStatus | 'all'
type SortDir = 'asc' | 'desc'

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

function StatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant={statusVariant[status]}>{statusLabels[status]}</Badge>
}

export function Projects({ projects, members, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDir>('asc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const newButtonRef = useRef<HTMLButtonElement>(null)

  const memberById = useMemo(() => new Map(members.map(m => [m.id, m])), [members])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter(p => status === 'all' || p.status === status)
      .filter(p => {
        if (!q) return true
        const owner = memberById.get(p.ownerId)?.name ?? ''
        return p.name.toLowerCase().includes(q) || owner.toLowerCase().includes(q)
      })
      .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [projects, status, query, sort, memberById])

  const filtered = query.trim() !== '' || status !== 'all'

  function clearFilters() {
    setQuery('')
    setStatus('all')
  }

  function openNew() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(project: Project) {
    setEditing(project)
    setDialogOpen(true)
  }

  function openDelete(project: Project) {
    setDeleting(project)
    setDeleteOpen(true)
  }

  function handleSubmit(input: ProjectInput) {
    if (editing) {
      onUpdate(editing.id, input)
      toast.add({ title: 'Project updated', type: 'success' })
    } else {
      onCreate(input)
      toast.add({ title: 'Project created', type: 'success' })
    }
    setDialogOpen(false)
  }

  function confirmDelete() {
    if (deleting) {
      onDelete(deleting.id)
      toast.add({ title: 'Project deleted', type: 'success' })
    }
    setDeleteOpen(false)
  }

  return (
    <div className="flex flex-col gap-(--density-gap)">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <Button ref={newButtonRef} onClick={openNew}>
          <PlusIcon data-icon="inline-start" />
          New project
        </Button>
      </div>

      <form
        role="search"
        aria-label="Filter projects"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={e => e.preventDefault()}
      >
        <Field className="sm:max-w-xs">
          <FieldLabel htmlFor="project-search">Search</FieldLabel>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="project-search"
              type="search"
              className="pl-8"
              placeholder="Name or owner"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field className="sm:w-44">
          <FieldLabel htmlFor="project-status-filter">Status</FieldLabel>
          <Select
            items={filterItems}
            value={status}
            onValueChange={value => {
              if (value === 'all' || isProjectStatus(value)) setStatus(value)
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
        <Field className="sm:w-56">
          <FieldLabel htmlFor="project-sort">Sort by</FieldLabel>
          <Select
            items={sortItems}
            value={sort}
            onValueChange={value => {
              if (value === 'asc' || value === 'desc') setSort(value)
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
      </form>

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderSearchIcon />
            </EmptyMedia>
            <EmptyTitle>No projects found</EmptyTitle>
            <EmptyDescription>
              {filtered ? 'Nothing matches your search and filters.' : 'There are no projects yet.'}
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
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Owner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Due date</TableHead>
                <TableHead className="hidden w-48 md:table-cell">Progress</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(p => {
                const owner = memberById.get(p.ownerId)?.name ?? 'Unassigned'
                return (
                  <TableRow key={p.id} className="*:py-(--cell-py)">
                    <TableCell className="max-w-0 min-w-32 whitespace-normal sm:max-w-none">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground sm:hidden">
                        {owner} · Due {formatDate(p.dueDate)}
                      </div>
                      <Progress value={p.progress} aria-label={`${p.name} progress`} className="mt-1.5 md:hidden" />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{owner}</TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{formatDate(p.dueDate)}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <Progress value={p.progress} aria-label={`${p.name} progress`} className="flex-1" />
                        <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">
                          {p.progress}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.name}`} />}
                        >
                          <MoreHorizontalIcon />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => openEdit(p)}>
                              <PencilIcon />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onClick={() => openDelete(p)}>
                              <Trash2Icon />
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
        </div>
      )}

      <ProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        project={editing}
        members={members}
        onSubmit={handleSubmit}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent finalFocus={newButtonRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `“${deleting.name}” will be permanently removed.` : 'This project will be removed.'} This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
