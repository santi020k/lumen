import { useMemo, useRef, useState } from 'react'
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
import { formatDate, memberName, statusLabels, statusOptions, statusVariant } from '../format'
import { ProjectDialog, type ProjectValues } from './ProjectDialog'

const filterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const sortOptions = [
  { value: 'asc', label: 'Earliest first' },
  { value: 'desc', label: 'Latest first' }
]

function RowActions({ project, onEdit, onDelete }: { project: Project; onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger aria-label={`Actions for ${project.name}`} data-actions-for={project.id}>
        <Icon icon={Ellipsis} />
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={`${project.name} actions`}>
        <DropdownMenuItem
          onClick={() => {
            setOpen(false)
            onEdit()
          }}
        >
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            setOpen(false)
            onDelete()
          }}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface Props {
  projects: Project[]
  setProjects: (updater: (prev: Project[]) => Project[]) => void
}

export function Projects({ projects, setProjects }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('asc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const newButton = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<string | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter(p => (status === 'all' || p.status === status) && (!q || p.name.toLowerCase().includes(q) || memberName(members, p.ownerId).toLowerCase().includes(q)))
      .sort((a, b) => (sort === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))
  }, [projects, query, status, sort])

  const filtered = query !== '' || status !== 'all'

  function restoreFocus() {
    const id = returnTo.current
    returnTo.current = null
    setTimeout(() => {
      const target = id ? document.querySelector<HTMLElement>(`[data-actions-for="${id}"]`) : null
      ;(target ?? newButton.current)?.focus()
    }, 0)
  }

  function openNew() {
    setEditing(null)
    setFormKey(k => k + 1)
    returnTo.current = null
    setDialogOpen(true)
  }

  function openEdit(p: Project) {
    setEditing(p)
    setFormKey(k => k + 1)
    returnTo.current = p.id
    setDialogOpen(true)
  }

  function onDialogChange(open: boolean) {
    setDialogOpen(open)
    if (!open) restoreFocus()
  }

  function save(values: ProjectValues) {
    if (editing) {
      const id = editing.id
      setProjects(prev => prev.map(p => (p.id === id ? { ...p, ...values } : p)))
      toast.create({ title: 'Project updated', variant: 'success' })
    } else {
      setProjects(prev => [...prev, { ...values, id: `p${Date.now()}`, progress: 0, spent: 0 }])
      toast.create({ title: 'Project created', variant: 'success' })
    }
    onDialogChange(false)
  }

  function confirmDelete() {
    if (deleting) {
      const id = deleting.id
      setProjects(prev => prev.filter(p => p.id !== id))
      toast.create({ title: 'Project deleted', variant: 'success' })
    }
    returnTo.current = null
    setDeleteOpen(false)
    restoreFocus()
  }

  function clearFilters() {
    setQuery('')
    setStatus('all')
    setSort('asc')
  }

  return (
    <>
      <div className="page-title-row">
        <h1>Projects</h1>
        <Button ref={newButton} onClick={openNew}>
          <Icon icon={Plus} /> New project
        </Button>
      </div>
      <div className="toolbar" role="search">
        <div className="toolbar-field toolbar-search">
          <Label htmlFor="proj-search">Search projects</Label>
          <SearchField id="proj-search" value={query} placeholder="Search by name or owner" onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="proj-status">Status</Label>
          <Select id="proj-status" value={status} options={filterOptions} onChange={e => setStatus(e.target.value)} />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="proj-sort">Due date</Label>
          <Select id="proj-sort" value={sort} options={sortOptions} onChange={e => setSort(e.target.value)} />
        </div>
      </div>
      {visible.length === 0 ? (
        <Empty>
          <h2>No projects found</h2>
          <p>{filtered ? 'No project matches your search or filter.' : 'Create your first project to get started.'}</p>
          {filtered ? <Button variant="outline" onClick={clearFilters}>Clear filters</Button> : <Button onClick={openNew}>New project</Button>}
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="sr-only">Projects, {sort === 'asc' ? 'earliest' : 'latest'} due date first</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Owner</th>
                <th scope="col">Status</th>
                <th scope="col">Due date</th>
                <th scope="col">Progress</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map(p => (
                <tr key={p.id}>
                  <th scope="row">{p.name}</th>
                  <td>{memberName(members, p.ownerId)}</td>
                  <td><Badge variant={statusVariant[p.status]}>{statusLabels[p.status]}</Badge></td>
                  <td><time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time></td>
                  <td>
                    <div className="cell-progress">
                      <Progress value={p.progress} max={100} aria-label={`${p.name} progress`} />
                      <span>{p.progress}%</span>
                    </div>
                  </td>
                  <td className="ui-table__cell--actions">
                    <RowActions
                      project={p}
                      onEdit={() => openEdit(p)}
                      onDelete={() => {
                        returnTo.current = p.id
                        setDeleting(p)
                        setDeleteOpen(true)
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}
      <ProjectDialog open={dialogOpen} project={editing} formKey={formKey} onOpenChange={onDialogChange} onSubmit={save} />
      <AlertDialog
        open={deleteOpen}
        onOpenChange={o => {
          setDeleteOpen(o)
          if (!o) restoreFocus()
        }}
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
      >
        <DialogHeader>
          <DialogTitle id="delete-title">Delete this project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="delete-desc">
            {deleting ? `"${deleting.name}" will be permanently removed.` : ''} This cannot be undone.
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
