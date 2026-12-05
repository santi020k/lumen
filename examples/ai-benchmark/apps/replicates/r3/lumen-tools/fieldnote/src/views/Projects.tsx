import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import {
  AlertDialog,
  Badge,
  Button,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Empty,
  Label,
  Progress,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Plus } from '@santi020k/lumen-react/icons'
import { members, type Project } from '../data'
import { formatDate, isStatus, statusLabels, statusOptions, statusVariants } from '../lib'
import { ProjectDialog, type ProjectInput } from './ProjectDialog'

type StatusFilter = 'all' | Project['status']
type SortDir = 'asc' | 'desc'

const filterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const sortOptions = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

interface Props {
  projects: Project[]
  setProjects: Dispatch<SetStateAction<Project[]>>
}

export function Projects({ projects, setProjects }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDir>('asc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<(() => HTMLElement | null) | null>(null)

  const restoreFocus = () => {
    const target = returnTo.current?.() ?? newButtonRef.current
    window.setTimeout(() => (target?.isConnected ? target : newButtonRef.current)?.focus(), 0)
  }

  const ownerName = (id: string) => members.find(m => m.id === id)?.name ?? 'Unassigned'

  const q = query.trim().toLowerCase()
  const visible = projects
    .filter(p => status === 'all' || p.status === status)
    .filter(p => !q || p.name.toLowerCase().includes(q) || ownerName(p.ownerId).toLowerCase().includes(q))
    .sort((a, b) => (sort === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const openNew = () => {
    setEditing(null)
    returnTo.current = () => newButtonRef.current
    setDialogOpen(true)
  }

  const openEdit = (p: Project) => {
    setEditing(p)
    returnTo.current = () => document.querySelector<HTMLElement>(`[data-row-actions="${p.id}"]`)
    setDialogOpen(true)
  }

  const openDelete = (p: Project) => {
    setDeleting(p)
    returnTo.current = null
    setDeleteOpen(true)
  }

  const onDialogChange = (open: boolean) => {
    setDialogOpen(open)
    if (!open) restoreFocus()
  }

  const onDeleteChange = (open: boolean) => {
    setDeleteOpen(open)
    if (!open) restoreFocus()
  }

  const save = (v: ProjectInput) => {
    if (editing) {
      setProjects(list => list.map(p => (p.id === editing.id ? { ...p, ...v } : p)))
      toast.create({ title: 'Project updated', variant: 'success' })
    } else {
      setProjects(list => [...list, { id: crypto.randomUUID(), progress: 0, spent: 0, ...v }])
      toast.create({ title: 'Project created', variant: 'success' })
    }
    onDialogChange(false)
  }

  const confirmDelete = () => {
    if (deleting) {
      const id = deleting.id
      setProjects(list => list.filter(p => p.id !== id))
      toast.create({ title: 'Project deleted', variant: 'success' })
    }
    onDeleteChange(false)
  }

  return (
    <>
      <h1>Projects</h1>

      <div className="toolbar" role="search" aria-label="Filter projects">
        <div className="filter-field grow">
          <Label htmlFor="project-search">Search projects</Label>
          <SearchField
            id="project-search"
            placeholder="Search by name or owner"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-field fixed">
          <Label htmlFor="project-status-filter">Status</Label>
          <Select
            id="project-status-filter"
            options={filterOptions}
            value={status}
            onValueChange={v => setStatus(v === 'all' ? 'all' : isStatus(v) ? v : 'all')}
          />
        </div>
        <div className="filter-field fixed">
          <Label htmlFor="project-sort">Sort by</Label>
          <Select
            id="project-sort"
            options={sortOptions}
            value={sort}
            onValueChange={v => setSort(v === 'desc' ? 'desc' : 'asc')}
          />
        </div>
        <Button ref={newButtonRef} className="toolbar-end" onClick={openNew}>
          <Icon icon={Plus} /> New project
        </Button>
      </div>

      {visible.length === 0 ? (
        <Empty>
          <h2>No projects match</h2>
          <p>Try a different search or status, or clear the filters.</p>
          <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="muted">
              Showing {visible.length} of {projects.length} projects
            </caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Owner</th>
                <th scope="col">Status</th>
                <th scope="col">Due date</th>
                <th scope="col">Progress</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(p => (
                <tr key={p.id}>
                  <th scope="row">{p.name}</th>
                  <td>{ownerName(p.ownerId)}</td>
                  <td><Badge variant={statusVariants[p.status]}>{statusLabels[p.status]}</Badge></td>
                  <td><time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time></td>
                  <td>
                    <div className="progress-cell">
                      <Progress value={p.progress} max={100} aria-label={`${p.name} progress`} />
                      <span>{p.progress}%</span>
                    </div>
                  </td>
                  <td className="ui-table__cell--actions">
                    <DropdownMenu placement="bottom-end">
                      <DropdownMenuTrigger data-row-actions={p.id} aria-label={`Actions for ${p.name}`}>
                        <Icon icon={Ellipsis} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent aria-label={`${p.name} actions`}>
                        <DropdownMenuItem onClick={() => openEdit(p)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openDelete(p)}>Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}

      <ProjectDialog open={dialogOpen} project={editing} onOpenChange={onDialogChange} onSubmit={save} />

      <AlertDialog
        open={deleteOpen}
        onOpenChange={onDeleteChange}
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
      >
        <DialogHeader>
          <DialogTitle id="delete-title">Delete this project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="delete-description">
            “{deleting?.name}” will be permanently removed. This cannot be undone.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
        </DialogFooter>
      </AlertDialog>
    </>
  )
}
