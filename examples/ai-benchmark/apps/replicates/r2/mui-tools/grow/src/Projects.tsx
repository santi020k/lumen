import { useMemo, useRef, useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import SearchIcon from '@mui/icons-material/Search'
import FolderOffIcon from '@mui/icons-material/FolderOff'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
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
import { members } from './data'
import type { Project, ProjectStatus } from './data'
import { useStore } from './store'
import { ProjectDialog, StatusChip } from './components'
import type { ProjectInput } from './components'
import { formatDate, memberName, statusLabels, statusOrder } from './utils'

type StatusFilter = 'all' | ProjectStatus
type SortDir = 'asc' | 'desc'

export function Projects() {
  const { projects, addProject, updateProject, deleteProject, notify } = useStore()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [confirming, setConfirming] = useState<Project | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuProject, setMenuProject] = useState<Project | null>(null)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || memberName(members, p.ownerId).toLowerCase().includes(q))
      .sort((a, b) => (sortDir === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))
  }, [projects, query, statusFilter, sortDir])

  const filtersActive = query !== '' || statusFilter !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
  }

  const openNew = () => {
    returnFocusRef.current = newButtonRef.current
    setEditing(null)
    setDialogOpen(true)
  }

  const closeMenu = () => setMenuAnchor(null)

  const openEdit = () => {
    returnFocusRef.current = menuAnchor
    setEditing(menuProject)
    setDialogOpen(true)
    closeMenu()
  }

  const openDelete = () => {
    returnFocusRef.current = menuAnchor
    setConfirming(menuProject)
    setConfirmOpen(true)
    closeMenu()
  }

  const restoreFocus = () => returnFocusRef.current?.focus()

  const save = (input: ProjectInput) => {
    if (editing) {
      updateProject(editing.id, input)
      notify('Project updated')
    } else {
      addProject(input)
      notify('Project created')
    }
    setDialogOpen(false)
  }

  const confirmDelete = () => {
    if (confirming) {
      deleteProject(confirming.id)
      notify('Project deleted')
    }
    setConfirmOpen(false)
    returnFocusRef.current = newButtonRef.current
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h1" component="h1">
          Projects
        </Typography>
        <Button ref={newButtonRef} variant="contained" startIcon={<AddIcon />} onClick={openNew}>
          New project
        </Button>
      </Stack>

      <Stack component="form" role="search" aria-label="Filter projects" direction={{ xs: 'column', sm: 'row' }} spacing={2} onSubmit={(e) => e.preventDefault()}>
        <TextField
          label="Search projects"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ flex: 1 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon aria-hidden />
                </InputAdornment>
              )
            }
          }}
        />
        <TextField
          select
          label="Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          sx={{ minWidth: { sm: 200 } }}
        >
          <MenuItem value="all">All statuses</MenuItem>
          {statusOrder.map((s) => (
            <MenuItem key={s} value={s}>
              {statusLabels[s]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Typography role="status" variant="body2" color="text.secondary">
        {visible.length} of {projects.length} projects
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}>
          <FolderOffIcon aria-hidden sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography variant="h2" component="h2" sx={{ mt: 1 }}>
            No projects found
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            Nothing matches your current search and filters.
          </Typography>
          {filtersActive && (
            <Button variant="outlined" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Projects">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Owner</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Status</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }} sortDirection={sortDir}>
                  <TableSortLabel active direction={sortDir} onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}>
                    Due date
                    <Box component="span" sx={visuallyHidden}>
                      {sortDir === 'asc' ? 'sorted ascending, activate to sort descending' : 'sorted descending, activate to sort ascending'}
                    </Box>
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, width: 180 }}>Progress</TableCell>
                <TableCell align="right" sx={{ width: 56 }}>
                  <Box component="span" sx={visuallyHidden}>
                    Actions
                  </Box>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell component="th" scope="row" sx={{ overflowWrap: 'anywhere' }}>
                    <Typography sx={{ fontWeight: 500 }}>{p.name}</Typography>
                    <Stack spacing={0.75} sx={{ display: { xs: 'flex', sm: 'none' }, mt: 0.5 }}>
                      <Typography variant="body2" color="text.secondary">
                        {memberName(members, p.ownerId)} · due <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                      </Typography>
                      <Box>
                        <StatusChip status={p.status} />
                      </Box>
                      <ProgressBar project={p} />
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{memberName(members, p.ownerId)}</TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    <StatusChip status={p.status} />
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, whiteSpace: 'nowrap' }}>
                    <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                    <ProgressBar project={p} />
                  </TableCell>
                  <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                    <IconButton
                      aria-label={`Actions for ${p.name}`}
                      aria-haspopup="menu"
                      aria-controls={menuAnchor && menuProject?.id === p.id ? 'row-actions-menu' : undefined}
                      aria-expanded={menuAnchor !== null && menuProject?.id === p.id ? 'true' : undefined}
                      onClick={(e) => {
                        setMenuProject(p)
                        setMenuAnchor(e.currentTarget)
                      }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Menu
        id="row-actions-menu"
        anchorEl={menuAnchor}
        open={menuAnchor !== null}
        onClose={closeMenu}
        slotProps={{ list: { 'aria-label': menuProject ? `Actions for ${menuProject.name}` : 'Actions' } }}
      >
        <MenuItem onClick={openEdit}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={openDelete}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectDialog
        open={dialogOpen}
        project={editing}
        onClose={() => setDialogOpen(false)}
        onExited={restoreFocus}
        onSave={save}
      />

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="delete-title">Delete project?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-desc">
            “{confirming?.name}” will be permanently removed. This can’t be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={() => setConfirmOpen(false)} autoFocus>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

function ProgressBar({ project }: { project: Project }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <LinearProgress
        variant="determinate"
        value={project.progress}
        aria-label={`${project.name} progress`}
        sx={{ flex: 1, height: 8, borderRadius: 4 }}
      />
      <Typography variant="body2" sx={{ minWidth: '4ch', textAlign: 'right' }}>
        {project.progress}%
      </Typography>
    </Stack>
  )
}

const visuallyHidden = {
  border: 0,
  clip: 'rect(0 0 0 0)',
  height: '1px',
  margin: '-1px',
  overflow: 'hidden',
  padding: 0,
  position: 'absolute',
  whiteSpace: 'nowrap',
  width: '1px'
} as const
