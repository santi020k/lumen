import { useMemo, useRef, useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import FilterListOffIcon from '@mui/icons-material/FilterListOff'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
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
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import { members, type Project, type ProjectStatus } from '../data'
import { formatDate, statusColors, statusLabels, statusOrder } from '../format'
import { ProjectDialog, type ProjectInput } from '../components/ProjectDialog'

interface Props {
  projects: Project[]
  onCreate: (input: ProjectInput) => void
  onUpdate: (id: string, input: ProjectInput) => void
  onDelete: (id: string) => void
}

type StatusFilter = 'all' | ProjectStatus
type SortDir = 'asc' | 'desc'

const NEW_BUTTON_ID = 'new-project-button'
const hideOnMobile = { display: { xs: 'none', md: 'table-cell' } }

function ownerName(id: string): string {
  return members.find(m => m.id === id)?.name ?? 'Unassigned'
}

function StatusChip({ status }: { status: ProjectStatus }) {
  return <Chip size="small" variant="outlined" color={statusColors[status]} label={statusLabels[status]} />
}

function ProgressBar({ project }: { project: Project }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <LinearProgress
        variant="determinate"
        value={project.progress}
        aria-label={`${project.name} progress`}
        sx={{ flex: 1, height: 8, borderRadius: 4, minWidth: 60 }}
      />
      <Typography variant="caption" sx={{ minWidth: 32, textAlign: 'right' }}>
        {project.progress}%
      </Typography>
    </Stack>
  )
}

export function Projects({ projects, onCreate, onUpdate, onDelete }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const [dialog, setDialog] = useState<{ open: boolean; project: Project | null; key: number }>({
    open: false,
    project: null,
    key: 0
  })
  const [menu, setMenu] = useState<{ anchor: HTMLElement | null; project: Project | null }>({
    anchor: null,
    project: null
  })
  const [deleting, setDeleting] = useState<{ open: boolean; project: Project | null }>({
    open: false,
    project: null
  })

  const returnFocusId = useRef(NEW_BUTTON_ID)
  const pendingAction = useRef<(() => void) | null>(null)

  const filtersActive = query.trim() !== '' || status !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = projects.filter(p => {
      if (status !== 'all' && p.status !== status) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        ownerName(p.ownerId).toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      )
    })
    return list.sort((a, b) => (sortDir === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))
  }, [projects, query, status, sortDir])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const restoreFocus = () => {
    document.getElementById(returnFocusId.current)?.focus()
  }

  const openCreate = () => {
    returnFocusId.current = NEW_BUTTON_ID
    setDialog(d => ({ open: true, project: null, key: d.key + 1 }))
  }

  const closeMenu = () => setMenu(m => ({ ...m, anchor: null }))

  const chooseFromMenu = (action: (project: Project) => void) => {
    const project = menu.project
    if (!project) return
    pendingAction.current = () => action(project)
    closeMenu()
  }

  const handleSubmit = (input: ProjectInput) => {
    if (dialog.project) onUpdate(dialog.project.id, input)
    else onCreate(input)
    setDialog(d => ({ ...d, open: false }))
  }

  const confirmDelete = () => {
    if (deleting.project) onDelete(deleting.project.id)
    returnFocusId.current = NEW_BUTTON_ID
    setDeleting(d => ({ ...d, open: false }))
  }

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}
      >
        <Typography variant="h1" component="h1">
          Projects
        </Typography>
        <Button id={NEW_BUTTON_ID} variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          New project
        </Button>
      </Stack>

      <Box component="form" role="search" aria-label="Filter projects" onSubmit={e => e.preventDefault()}>
        <div className="toolbar-row" style={{ gap: 12 }}>
          <div className="grow">
            <TextField
              label="Search projects"
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              fullWidth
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
          </div>
          <TextField
            select
            label="Status"
            value={status}
            onChange={e => {
              const v = e.target.value
              setStatus(v === 'all' ? 'all' : (statusOrder.find(s => s === v) ?? 'all'))
            }}
            sx={{ minWidth: 160, flex: { xs: '1 1 100%', sm: '0 0 auto' } }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            {statusOrder.map(s => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
        </div>
      </Box>

      <Typography variant="body2" color="text.secondary" role="status">
        Showing {visible.length} of {projects.length} projects
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <SearchOffIcon aria-hidden="true" color="disabled" sx={{ fontSize: 48 }} />
          <Typography variant="h2" component="h2" sx={{ mt: 1 }}>
            No projects found
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2 }}>
            {filtersActive
              ? 'No projects match your search or status filter.'
              : 'There are no projects yet. Create one to get started.'}
          </Typography>
          {filtersActive ? (
            <Button variant="outlined" startIcon={<FilterListOffIcon />} onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              New project
            </Button>
          )}
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Projects" sx={{ tableLayout: 'auto' }}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={hideOnMobile}>Owner</TableCell>
                <TableCell sx={hideOnMobile}>Status</TableCell>
                <TableCell aria-sort={sortDir === 'asc' ? 'ascending' : 'descending'}>
                  <TableSortLabel
                    active
                    direction={sortDir}
                    onClick={() => setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))}
                  >
                    Due date
                    <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                      {sortDir === 'asc' ? ', sorted ascending, activate to sort descending' : ', sorted descending, activate to sort ascending'}
                    </Box>
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ ...hideOnMobile, minWidth: 160 }}>Progress</TableCell>
                <TableCell align="right" sx={{ width: 56, px: { xs: 0.5, md: 2 } }}>
                  <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                    Actions
                  </Box>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map(p => (
                <TableRow key={p.id} hover>
                  <TableCell component="th" scope="row" sx={{ overflowWrap: 'anywhere' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {p.name}
                    </Typography>
                    <Stack spacing={0.75} sx={{ display: { xs: 'flex', md: 'none' }, mt: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        {ownerName(p.ownerId)}
                      </Typography>
                      <Box>
                        <StatusChip status={p.status} />
                      </Box>
                      <ProgressBar project={p} />
                    </Stack>
                  </TableCell>
                  <TableCell sx={hideOnMobile}>{ownerName(p.ownerId)}</TableCell>
                  <TableCell sx={hideOnMobile}>
                    <StatusChip status={p.status} />
                  </TableCell>
                  <TableCell>
                    <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
                  </TableCell>
                  <TableCell sx={hideOnMobile}>
                    <ProgressBar project={p} />
                  </TableCell>
                  <TableCell align="right" sx={{ px: { xs: 0.5, md: 2 } }}>
                    <IconButton
                      id={`actions-${p.id}`}
                      aria-label={`Actions for ${p.name}`}
                      aria-haspopup="menu"
                      aria-controls={menu.anchor && menu.project?.id === p.id ? 'project-actions-menu' : undefined}
                      aria-expanded={menu.anchor && menu.project?.id === p.id ? 'true' : undefined}
                      onClick={e => setMenu({ anchor: e.currentTarget, project: p })}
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
        id="project-actions-menu"
        anchorEl={menu.anchor}
        open={Boolean(menu.anchor)}
        onClose={closeMenu}
        slotProps={{
          transition: {
            onExited: () => {
              const run = pendingAction.current
              pendingAction.current = null
              run?.()
            }
          }
        }}
      >
        <MenuItem
          onClick={() =>
            chooseFromMenu(project => {
              returnFocusId.current = `actions-${project.id}`
              setDialog(d => ({ open: true, project, key: d.key + 1 }))
            })
          }
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() =>
            chooseFromMenu(project => {
              returnFocusId.current = `actions-${project.id}`
              setDeleting({ open: true, project })
            })
          }
        >
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectDialog
        open={dialog.open}
        project={dialog.project}
        formKey={dialog.key}
        onClose={() => setDialog(d => ({ ...d, open: false }))}
        onExited={restoreFocus}
        onSubmit={handleSubmit}
      />

      <Dialog
        open={deleting.open}
        onClose={() => setDeleting(d => ({ ...d, open: false }))}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        disableRestoreFocus
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="delete-dialog-title">Delete project?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            “{deleting.project?.name}” will be permanently removed. This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button autoFocus onClick={() => setDeleting(d => ({ ...d, open: false }))}>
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
