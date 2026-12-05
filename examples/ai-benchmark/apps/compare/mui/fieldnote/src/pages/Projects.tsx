import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import AddRounded from '@mui/icons-material/AddRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import EditRounded from '@mui/icons-material/EditRounded'
import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import FolderOpenRounded from '@mui/icons-material/FolderOpenRounded'
import MoreVertRounded from '@mui/icons-material/MoreVertRounded'
import SearchRounded from '@mui/icons-material/SearchRounded'
import { useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { Member, Project, ProjectStatus } from '../data'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ProjectDialog } from '../components/ProjectDialog'
import type { ProjectFormValues } from '../components/ProjectDialog'
import { StatusChip } from '../components/StatusChip'
import { avatarColor, findMember, formatDate, isProjectStatus, statusLabels, statusOrder } from '../utils'

type SortDirection = 'asc' | 'desc'
type StatusFilter = ProjectStatus | 'all'

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  onCreate: (values: ProjectFormValues) => void
  onUpdate: (id: string, values: ProjectFormValues) => void
  onDelete: (id: string) => void
}

function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function OwnerCell({ member }: { member: Member | undefined }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
      <Avatar
        aria-hidden="true"
        sx={{
          width: 28,
          height: 28,
          fontSize: '0.75rem',
          fontWeight: 600,
          bgcolor: avatarColor(member?.id ?? ''),
          color: '#fff'
        }}
      >
        {member?.initials ?? '?'}
      </Avatar>
      <Typography variant="body2" noWrap>
        {member?.name ?? 'Unassigned'}
      </Typography>
    </Box>
  )
}

function ProgressCell({ project }: { project: Project }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 120 }}>
      <LinearProgress
        variant="determinate"
        value={project.progress}
        aria-label={`${project.name} progress`}
        color={project.status === 'at-risk' ? 'warning' : project.status === 'done' ? 'success' : 'primary'}
        sx={{ flexGrow: 1 }}
      />
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: '4ch', textAlign: 'right' }}>
        {project.progress}%
      </Typography>
    </Box>
  )
}

function DueDate({ project, today }: { project: Project; today: string }) {
  const overdue = project.status !== 'done' && project.dueDate < today
  return (
    <Box component="span" sx={{ display: 'inline-flex', flexDirection: 'column' }}>
      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
      {overdue && (
        <Typography component="span" variant="caption" color="error" sx={{ fontWeight: 600 }}>
          Overdue
        </Typography>
      )}
    </Box>
  )
}

export function Projects({ projects, members, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const isNarrow = useMediaQuery('(max-width: 767.95px)', { noSsr: true })
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuProject, setMenuProject] = useState<Project | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogSession, setDialogSession] = useState(0)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  const returnFocus = () => {
    const trigger = triggerRef.current
    return trigger && trigger.isConnected ? trigger : headingRef.current
  }

  const today = todayIso()
  const hasFilters = query.trim() !== '' || statusFilter !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .filter((p) => {
        if (!q) return true
        const owner = findMember(members, p.ownerId)?.name ?? ''
        return [p.name, owner, p.description].some((text) => text.toLowerCase().includes(q))
      })
      .sort((a, b) =>
        sortDirection === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)
      )
  }, [projects, members, query, statusFilter, sortDirection])

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
  }

  const openCreate = (event: MouseEvent<HTMLElement>) => {
    triggerRef.current = event.currentTarget
    setEditing(null)
    setDialogSession((n) => n + 1)
    setDialogOpen(true)
  }

  const closeMenu = () => {
    setMenuAnchor(null)
  }

  const openEdit = () => {
    if (!menuProject) return
    triggerRef.current = menuAnchor
    setEditing(menuProject)
    setDialogSession((n) => n + 1)
    closeMenu()
    setDialogOpen(true)
  }

  const openDelete = () => {
    if (!menuProject) return
    triggerRef.current = menuAnchor
    setDeleting(menuProject)
    closeMenu()
    setDeleteOpen(true)
  }

  const handleSubmit = (values: ProjectFormValues) => {
    if (editing) onUpdate(editing.id, values)
    else onCreate(values)
    setDialogOpen(false)
  }

  const confirmDelete = () => {
    if (deleting) onDelete(deleting.id)
    setDeleteOpen(false)
  }

  const columnCount = isNarrow ? 2 : 6

  return (
    <>
      <header className="page-header page-header--with-action">
        <div>
          <Typography component="h1" variant="h1" ref={headingRef} tabIndex={-1} sx={{ outline: 'none' }}>
            Projects
          </Typography>
          <Typography color="text.secondary">Track owners, deadlines and progress.</Typography>
        </div>
        <Button variant="contained" startIcon={<AddRounded />} onClick={openCreate}>
          New project
        </Button>
      </header>

      <Paper variant="outlined" component="section" aria-label="Project list">
        <Box className="filter-bar" role="search" aria-label="Filter projects">
          <TextField
            className="filter-bar__search"
            type="search"
            label="Search projects"
            placeholder="Name, owner or description"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded fontSize="small" />
                  </InputAdornment>
                )
              }
            }}
          />
          <TextField
            select
            className="filter-bar__select"
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              const value = e.target.value
              setStatusFilter(isProjectStatus(value) ? value : 'all')
            }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            {statusOrder.map((s) => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            className="filter-bar__select"
            label="Sort by"
            value={sortDirection}
            onChange={(e) => setSortDirection(e.target.value === 'desc' ? 'desc' : 'asc')}
          >
            <MenuItem value="asc">Due date: soonest first</MenuItem>
            <MenuItem value="desc">Due date: latest first</MenuItem>
          </TextField>
        </Box>

        <Typography variant="body2" color="text.secondary" role="status" sx={{ px: 2, pb: 1 }}>
          Showing {visible.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
        </Typography>

        <Table aria-label="Projects">
          <TableHead>
            <TableRow>
              {isNarrow ? (
                <TableCell>Project</TableCell>
              ) : (
                <>
                  <TableCell>Name</TableCell>
                  <TableCell>Owner</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sortDirection={sortDirection}>
                    <TableSortLabel
                      active
                      direction={sortDirection}
                      onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                    >
                      Due date
                      <Box component="span" className="visually-hidden">
                        {sortDirection === 'asc' ? ', sorted soonest first' : ', sorted latest first'}
                      </Box>
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ width: '22%' }}>Progress</TableCell>
                </>
              )}
              <TableCell align="right" sx={{ width: 64 }}>
                <span className="visually-hidden">Actions</span>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount} sx={{ borderBottom: 0 }}>
                  <Box className="empty-state">
                    <FolderOpenRounded sx={{ fontSize: 48, color: 'text.secondary' }} aria-hidden="true" />
                    {hasFilters ? (
                      <>
                        <Typography component="h2" variant="h3">
                          No projects match your filters
                        </Typography>
                        <Typography color="text.secondary">
                          Try a different search term or status.
                        </Typography>
                        <Button variant="outlined" startIcon={<FilterAltOffRounded />} onClick={clearFilters}>
                          Clear filters
                        </Button>
                      </>
                    ) : (
                      <>
                        <Typography component="h2" variant="h3">
                          No projects yet
                        </Typography>
                        <Typography color="text.secondary">Create your first project to get started.</Typography>
                        <Button variant="outlined" startIcon={<AddRounded />} onClick={openCreate}>
                          New project
                        </Button>
                      </>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              visible.map((p) => {
                const owner = findMember(members, p.ownerId)
                const menuOpen = menuProject?.id === p.id && Boolean(menuAnchor)
                return (
                  <TableRow key={p.id} hover>
                    {isNarrow ? (
                      <TableCell>
                        <Box className="project-stack">
                          <Box className="project-stack__head">
                            <Typography sx={{ fontWeight: 600 }}>{p.name}</Typography>
                            <StatusChip status={p.status} />
                          </Box>
                          <OwnerCell member={owner} />
                          <Typography variant="body2" color="text.secondary" component="div">
                            Due <DueDate project={p} today={today} />
                          </Typography>
                          <ProgressCell project={p} />
                        </Box>
                      </TableCell>
                    ) : (
                      <>
                        <TableCell component="th" scope="row">
                          <Typography sx={{ fontWeight: 600 }}>{p.name}</Typography>
                          {p.description && (
                            <Typography variant="body2" color="text.secondary" className="line-clamp">
                              {p.description}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <OwnerCell member={owner} />
                        </TableCell>
                        <TableCell>
                          <StatusChip status={p.status} />
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <DueDate project={p} today={today} />
                        </TableCell>
                        <TableCell>
                          <ProgressCell project={p} />
                        </TableCell>
                      </>
                    )}
                    <TableCell align="right" sx={{ verticalAlign: isNarrow ? 'top' : 'middle' }}>
                      <IconButton
                        aria-label={`Actions for ${p.name}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        aria-controls={menuOpen ? 'project-actions-menu' : undefined}
                        onClick={(e) => {
                          setMenuProject(p)
                          setMenuAnchor(e.currentTarget)
                        }}
                      >
                        <MoreVertRounded />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Paper>

      <Menu
        id="project-actions-menu"
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-label': menuProject ? `Actions for ${menuProject.name}` : 'Project actions' } }}
      >
        <MenuItem onClick={openEdit}>
          <ListItemIcon>
            <EditRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={openDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlineRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectDialog
        open={dialogOpen}
        sessionKey={dialogSession}
        project={editing}
        members={members}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
        returnFocusTo={returnFocus}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete project?"
        confirmLabel="Delete project"
        onConfirm={confirmDelete}
        onClose={() => setDeleteOpen(false)}
        returnFocusTo={returnFocus}
      >
        {deleting ? (
          <>
            <strong>{deleting.name}</strong> will be permanently removed. This can’t be undone.
          </>
        ) : null}
      </ConfirmDialog>
    </>
  )
}
