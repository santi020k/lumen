import { useMemo, useRef, useState } from 'react'
import { MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, SearchXIcon, Trash2Icon } from 'lucide-react'
import { members, type Project, type ProjectStatus } from '@/data'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { ProjectDialog, isStatus, statusOptions } from '@/components/project-dialog'
import { formatDate, statusBadgeVariant, statusLabels } from '@/lib/format'
import { usePreferences } from '@/lib/preferences'
import { cn } from '@/lib/utils'

type StatusFilter = ProjectStatus | 'all'
type SortOrder = 'asc' | 'desc'

const filterOptions: { value: StatusFilter; label: string }[] = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const sortOptions: { value: SortOrder; label: string }[] = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

interface ProjectsProps {
  projects: Project[]
  onChange: (projects: Project[]) => void
}

export function Projects({ projects, onChange }: ProjectsProps) {
  const { density } = usePreferences()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortOrder>('asc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const newButton = useRef<HTMLButtonElement | null>(null)
  const rowButtons = useRef(new Map<string, HTMLButtonElement>())
  const lastRow = useRef<string | null>(null)

  const ownerName = (id: string) => members.find((m) => m.id === id)?.name ?? 'Unassigned'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => (status === 'all' || p.status === status))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || ownerName(p.ownerId).toLowerCase().includes(q))
      .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [projects, query, status, sort])

  const filtersActive = query !== '' || status !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const restoreFocus = (): HTMLElement | null => {
    const rowButton = lastRow.current ? rowButtons.current.get(lastRow.current) : undefined
    return rowButton ?? newButton.current
  }

  const openCreate = () => {
    lastRow.current = null
    setEditing(null)
    setDialogOpen(true)
  }

  const save = (project: Project, mode: 'create' | 'edit') => {
    onChange(mode === 'create' ? [...projects, project] : projects.map((p) => (p.id === project.id ? project : p)))
    setDialogOpen(false)
    toast.add({ title: mode === 'create' ? 'Project created' : 'Project updated', type: 'success' })
  }

  const confirmDelete = () => {
    if (!deleting) return
    onChange(projects.filter((p) => p.id !== deleting.id))
    setDeleteOpen(false)
    toast.add({ title: 'Project deleted', type: 'success' })
  }

  const cell = density === 'compact' ? 'py-1' : 'py-3'

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <Button ref={newButton} onClick={openCreate}>
          <PlusIcon data-icon="inline-start" />
          New project
        </Button>
      </div>

      <div role="search" className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search projects"
            placeholder="Search by name or owner"
            className="pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          items={filterOptions}
          value={status}
          onValueChange={(value) => {
            if (value === 'all' || isStatus(value)) setStatus(value)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {filterOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select
          items={sortOptions}
          value={sort}
          onValueChange={(value) => {
            if (value === 'asc' || value === 'desc') setSort(value)
          }}
        >
          <SelectTrigger aria-label="Sort by due date" className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {sortOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No projects found</EmptyTitle>
            <EmptyDescription>
              {filtersActive ? 'Nothing matches your search or filter.' : 'Create your first project to get started.'}
            </EmptyDescription>
          </EmptyHeader>
          {filtersActive && (
            <EmptyContent>
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Owner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead className="hidden md:table-cell">Progress</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className={cn('font-medium whitespace-normal', cell)}>
                    {p.name}
                    <span className="block text-xs font-normal text-muted-foreground sm:hidden">{ownerName(p.ownerId)}</span>
                    <Progress value={p.progress} aria-label={`${p.name} progress`} className="mt-2 gap-0 md:hidden" />
                  </TableCell>
                  <TableCell className={cn('hidden sm:table-cell', cell)}>{ownerName(p.ownerId)}</TableCell>
                  <TableCell className={cell}>
                    <Badge variant={statusBadgeVariant[p.status]}>{statusLabels[p.status]}</Badge>
                  </TableCell>
                  <TableCell className={cn('whitespace-normal', cell)}>
                    <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                  </TableCell>
                  <TableCell className={cn('hidden w-40 md:table-cell', cell)}>
                    <div className="flex items-center gap-2">
                      <Progress value={p.progress} aria-label={`${p.name} progress`} className="flex-1 gap-0" />
                      <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{p.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell className={cell}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${p.name}`}
                            ref={(el: HTMLButtonElement | null) => {
                              if (el) rowButtons.current.set(p.id, el)
                              else rowButtons.current.delete(p.id)
                            }}
                          />
                        }
                      >
                        <MoreHorizontalIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => {
                              lastRow.current = p.id
                              setEditing(p)
                              setDialogOpen(true)
                            }}
                          >
                            <PencilIcon />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              lastRow.current = p.id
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
        </div>
      )}

      <ProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        project={editing}
        onSave={save}
        finalFocus={restoreFocus}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent finalFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name ?? 'project'}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the project from Fieldnote. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete project
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
