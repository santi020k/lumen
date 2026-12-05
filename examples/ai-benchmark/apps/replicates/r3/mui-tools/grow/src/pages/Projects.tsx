import { useMemo, useRef, useState, type MouseEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
import type { Project, ProjectStatus } from '../data'
import { useToast } from '../context'
import { formatDate, isStatus, ownerName, statusMeta, statusOrder, visuallyHidden } from '../format'
import { PageHeading } from './PageHeading'
import { ProjectDialog, type ProjectFormValues } from './ProjectDialog'

interface Props {
  projects: Project[]
  onCreate: (values: ProjectFormValues) => void
  onUpdate: (id: string, values: ProjectFormValues) => void
  onDelete: (id: string) => void
}

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

export function Projects({ projects, onCreate, onUpdate, onDelete }: Props) {
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [direction, setDirection] = useState<SortDirection>('asc')

  const [menu, setMenu] = useState<{ anchor: HTMLElement; project: Project } | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formProject, setFormProject] = useState<Project | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return projects
      .filter(p => statusFilter === 'all' || p.status === statusFilter)
      .filter(
        p =>
          !needle ||
          p.name.toLowerCase().includes(needle) ||
          ownerName(p.ownerId).toLowerCase().includes(needle) ||
          p.description.toLowerCase().includes(needle)
      )
      .toSorted((a, b) => a.dueDate.localeCompare(b.dueDate) * (direction === 'asc' ? 1 : -1))
  }, [projects, query, statusFilter, direction])

  const filtersActive = query !== '' || statusFilter !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
  }

  // Focus goes back to whatever opened the dialog, or the page heading if that element is gone (e.g. deleted row).
  const restoreFocus = () => {
    const target = returnFocus.current

    if (target?.isConnected) target.focus()
    else headingRef.current?.focus()
  }

  const openCreate = (event: MouseEvent<HTMLElement>) => {
    returnFocus.current = event.currentTarget
    setFormProject(null)
    setFormKey(k => k + 1)
    setFormOpen(true)
  }

  const openEdit = () => {
    if (!menu) return
    returnFocus.current = menu.anchor
    setFormProject(menu.project)
    setFormKey(k => k + 1)
    setFormOpen(true)
    setMenu(null)
  }

  const openDelete = () => {
    if (!menu) return
    returnFocus.current = menu.anchor
    setDeleteTarget(menu.project)
    setDeleteOpen(true)
    setMenu(null)
  }

  const handleSubmit = (values: ProjectFormValues) => {
    if (formProject) {
      onUpdate(formProject.id, values)
      notify('Project updated')
    } else {
      onCreate(values)
      notify('Project created')
    }

    setFormOpen(false)
  }

  const confirmDelete = () => {
    if (deleteTarget) {
      onDelete(deleteTarget.id)
      notify('Project deleted')
    }

    setDeleteOpen(false)
  }

  return (
    <Stack spacing={3}>
      <PageHeading
        title="Projects"
        subtitle="Search, filter and manage everything in flight."
        headingRef={headingRef}
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            New project
          </Button>
        }
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} component="search" aria-label="Filter projects">
        <TextField
          label="Search projects"
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          sx={{ flex: 1 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon aria-hidden="true" />
                </InputAdornment>
              )
            }
          }}
        />
        <TextField
          select
          label="Status"
          value={statusFilter}
          onChange={e => {
            const value = e.target.value

            if (value === 'all' || isStatus(value)) setStatusFilter(value)
          }}
          sx={{ minWidth: { sm: 200 } }}
        >
          <MenuItem value="all">All statuses</MenuItem>
          {statusOrder.map(status => (
            <MenuItem key={status} value={status}>
              {statusMeta[status].label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Typography variant="body2" color="text.secondary" role="status">
        Showing {visible.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 6 }, textAlign: 'center' }}>
          <SearchOffIcon aria-hidden="true" color="action" sx={{ fontSize: 48 }} />
          <Typography variant="h6" component="h2" sx={{ mt: 1 }}>
            {projects.length === 0 ? 'No projects yet' : 'No projects match your filters'}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
            {projects.length === 0
              ? 'Create your first project to get started.'
              : 'Try a different search term or status.'}
          </Typography>
          {projects.length === 0 ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              New project
            </Button>
          ) : (
            filtersActive && (
              <Button variant="outlined" onClick={clearFilters}>
                Clear filters
              </Button>
            )
          )}
        </Paper>
      ) : (
        <Paper variant="outlined">
          <TableContainer>
            <Table aria-label="Projects">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Owner</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sortDirection={direction}>
                    <TableSortLabel
                      active
                      direction={direction}
                      onClick={() => setDirection(d => (d === 'asc' ? 'desc' : 'asc'))}
                    >
                      Due date
                      <Box component="span" sx={visuallyHidden}>
                        , sorted {direction === 'asc' ? 'ascending' : 'descending'}. Activate to reverse.
                      </Box>
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, minWidth: 160 }}>Progress</TableCell>
                  <TableCell padding="checkbox">
                    <Box component="span" sx={visuallyHidden}>
                      Actions
                    </Box>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map(p => {
                  const menuOpen = menu?.project.id === p.id

                  return (
                    <TableRow key={p.id} hover>
                      <TableCell component="th" scope="row" sx={{ px: { xs: 1.5, sm: 2 } }}>
                        <Typography sx={{ fontWeight: 600 }}>{p.name}</Typography>
                        <Box sx={{ display: { xs: 'block', sm: 'none' }, mt: 0.5 }}>
                          <Typography variant="body2" color="text.secondary">
                            {ownerName(p.ownerId)} · {p.progress}%
                          </Typography>
                          <LinearProgress
                            variant="determinate"
                            value={p.progress}
                            aria-label={`${p.name} progress`}
                            sx={{ mt: 0.5, height: 6, borderRadius: 3 }}
                          />
                        </Box>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{ownerName(p.ownerId)}</TableCell>
                      <TableCell sx={{ px: { xs: 1, sm: 2 } }}>
                        <Chip
                          size="small"
                          variant="outlined"
                          color={statusMeta[p.status].color}
                          label={statusMeta[p.status].label}
                        />
                      </TableCell>
                      <TableCell sx={{ px: { xs: 1, sm: 2 } }}>
                        <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <LinearProgress
                            variant="determinate"
                            value={p.progress}
                            aria-label={`${p.name} progress`}
                            sx={{ flex: 1, height: 8, borderRadius: 4 }}
                          />
                          <Typography variant="body2" sx={{ minWidth: 36, textAlign: 'right' }}>
                            {p.progress}%
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell padding="checkbox">
                        <IconButton
                          aria-label={`Actions for ${p.name}`}
                          aria-haspopup="menu"
                          aria-controls={menuOpen ? 'project-actions-menu' : undefined}
                          aria-expanded={menuOpen ? 'true' : undefined}
                          onClick={e => setMenu({ anchor: e.currentTarget, project: p })}
                        >
                          <MoreVertIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <Menu
        id="project-actions-menu"
        anchorEl={menu?.anchor}
        open={menu !== null}
        onClose={() => setMenu(null)}
        slotProps={{ list: { 'aria-label': menu ? `Actions for ${menu.project.name}` : 'Project actions' } }}
      >
        <MenuItem onClick={openEdit}>
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={openDelete}>
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectDialog
        key={formKey}
        open={formOpen}
        project={formProject}
        onClose={() => setFormOpen(false)}
        onExited={restoreFocus}
        onSubmit={handleSubmit}
      />

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        role="alertdialog"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="delete-dialog-title">Delete this project?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            “{deleteTarget?.name}” will be removed from Fieldnote. This can’t be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteOpen(false)} autoFocus>
            Cancel
          </Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
