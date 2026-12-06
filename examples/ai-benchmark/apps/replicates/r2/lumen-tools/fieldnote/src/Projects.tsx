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
  FormattedDate,
  Label,
  Progress,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Plus } from '@santi020k/lumen-react/icons'
import { members, type Project, type ProjectStatus } from './data'
import { ProjectDialog, type ProjectInput } from './ProjectDialog'
import { formatDate, isStatus, statusLabels, statusOptions, statusTones } from './util'

interface Props {
  projects: Project[]
  setProjects: (updater: (prev: Project[]) => Project[]) => void
}

type Sort = 'asc' | 'desc'

const filterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const sortOptions = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

export function Projects({ projects, setProjects }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ProjectStatus | 'all'>('all')
  const [sort, setSort] = useState<Sort>('asc')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const newButton = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<string | null>(null)

  const restoreFocus = () => {
    const id = returnTo.current

    window.setTimeout(() => {
      const target = id ? document.getElementById(id) : null

      ;(target ?? newButton.current)?.focus()
    }, 50)
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = projects.filter(p => {
      const owner = members.find(m => m.id === p.ownerId)?.name ?? ''

      return (status === 'all' || p.status === status) && (!q || `${p.name} ${owner}`.toLowerCase().includes(q))
    })

    return list.sort((a, b) => (sort === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))
  }, [projects, query, status, sort])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const openNew = () => {
    returnTo.current = null
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (p: Project) => {
    returnTo.current = `actions-${p.id}`
    setEditing(p)
    setFormOpen(true)
  }

  const save = (input: ProjectInput) => {
    if (editing) {
      const id = editing.id

      setProjects(prev => prev.map(p => (p.id === id ? { ...p, ...input } : p)))
      toast.create({ title: 'Project updated', variant: 'success' })
    } else {
      setProjects(prev => [...prev, { ...input, id: `p${Date.now()}`, progress: 0, spent: 0 }])
      toast.create({ title: 'Project created', variant: 'success' })
    }

    setFormOpen(false)
    restoreFocus()
  }

  const confirmDelete = () => {
    if (!deleting) return
    const id = deleting.id

    setProjects(prev => prev.filter(p => p.id !== id))
    toast.create({ title: 'Project deleted', variant: 'success' })
    setDeleting(null)
    returnTo.current = null
    restoreFocus()
  }

  return (
    <>
      <div className="page-head">
        <h2 className="page-title">Projects</h2>
        <Button ref={newButton} onClick={openNew}>
          <Icon icon={Plus} /> New project
        </Button>
      </div>

      <div className="toolbar" role="search">
        <div className="toolbar-field">
          <Label htmlFor="project-search">Search projects</Label>
          <SearchField
            id="project-search"
            placeholder="Search by name or owner"
            value={query}
            onChange={e => setQuery(e.currentTarget.value)}
          />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="project-status">Status</Label>
          <Select
            id="project-status"
            value={status}
            options={filterOptions}
            onChange={e => {
              const v = e.currentTarget.value

              if (v === 'all' || isStatus(v)) setStatus(v)
            }}
          />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="project-sort">Sort by</Label>
          <Select
            id="project-sort"
            value={sort}
            options={sortOptions}
            onChange={e => setSort(e.currentTarget.value === 'desc' ? 'desc' : 'asc')}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <Empty>
          <h3>No projects match</h3>
          <p>Try a different search term or status filter.</p>
          <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="muted">
              {visible.length} {visible.length === 1 ? 'project' : 'projects'}, sorted by due date{' '}
              {sort === 'asc' ? 'ascending' : 'descending'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Owner</th>
                <th scope="col">Status</th>
                <th scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>Due date</th>
                <th scope="col">Progress</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map(p => (
                <tr key={p.id}>
                  <th scope="row">{p.name}</th>
                  <td>{members.find(m => m.id === p.ownerId)?.name ?? 'Unassigned'}</td>
                  <td><Badge variant={statusTones[p.status]}>{statusLabels[p.status]}</Badge></td>
                  <td><FormattedDate dateTime={p.dueDate}>{formatDate(p.dueDate)}</FormattedDate></td>
                  <td>
                    <div className="cell-progress">
                      <Progress value={p.progress} max={100} aria-label={`${p.name} progress`} />
                      <span>{p.progress}%</span>
                    </div>
                  </td>
                  <td className="ui-table__cell--actions">
                    <DropdownMenu placement="bottom-end">
                      <DropdownMenuTrigger id={`actions-${p.id}`} aria-label={`Actions for ${p.name}`}>
                        <Icon icon={Ellipsis} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => openEdit(p)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            returnTo.current = `actions-${p.id}`
                            setDeleting(p)
                          }}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}

      <ProjectDialog
        open={formOpen}
        project={editing}
        onOpenChange={o => {
          setFormOpen(o)
          if (!o) restoreFocus()
        }}
        onSave={save}
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={o => {
          if (!o) {
            setDeleting(null)
            restoreFocus()
          }
        }}
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
      >
        <DialogHeader>
          <DialogTitle id="delete-title">Delete this project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="delete-description">
            {deleting ? `“${deleting.name}” will be permanently removed.` : ''} This can’t be undone.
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
