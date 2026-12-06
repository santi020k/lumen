import { useId, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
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
import useMediaQuery from '@mui/material/useMediaQuery'
import Add from '@mui/icons-material/Add'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import MoreVert from '@mui/icons-material/MoreVert'
import Search from '@mui/icons-material/Search'
import SearchOff from '@mui/icons-material/SearchOff'
import type { Member, Project, ProjectStatus } from '../data'
import { MemberAvatar, PAGE_TITLE_ID, PageHeader, ProgressBar, StatusChip } from '../components/common'
import { ConfirmDeleteDialog, ProjectDialog } from '../components/ProjectDialog'
import type { ProjectDraft } from '../components/ProjectDialog'
import { useToast } from '../components/ToastProvider'
import { formatDate, isOverdue, statusLabels, statusOrder } from '../lib/format'

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  onCreate: (draft: ProjectDraft) => void
  onUpdate: (id: string, draft: ProjectDraft) => void
  onDelete: (id: string) => void
}

const MENU_ID = 'project-actions-menu'

export function Projects({ projects, members, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const isNarrow = useMediaQuery('(max-width:767.95px)')
  const showToast = useToast()
  const filterId = useId()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortDir, setSortDir] = useState<SortDirection>('asc')

  const [menu, setMenu] = useState<{ anchor: HTMLElement; project: Project } | null>(null)
  const [editor, setEditor] = useState<{ open: boolean; project: Project | null }>({ open: false, project: null })
  const [pendingDelete, setPendingDelete] = useState<{ open: boolean; project: Project | null }>({
    open: false,
    project: null
  })
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const memberById = new Map(members.map((m) => [m.id, m]))
  const normalizedQuery = query.trim().toLowerCase()

  const visible = projects
    .filter((p) => statusFilter === 'all' || p.status === statusFilter)
    .filter((p) => {
      if (!normalizedQuery) return true
      const owner = memberById.get(p.ownerId)?.name ?? ''
      return [p.name, owner, p.description].some((text) => text.toLowerCase().includes(normalizedQuery))
    })
    .sort((a, b) => (sortDir === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))

  const hasFilters = normalizedQuery !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    // The "Clear filters" button disappears once results return; keep focus on a sensible control.
    document.getElementById(`${filterId}-search`)?.focus()
  }

  const restoreFocus = () => {
    const target = returnFocusRef.current
    returnFocusRef.current = null
    if (target?.isConnected) target.focus()
    else document.getElementById(PAGE_TITLE_ID)?.focus()
  }

  const openCreate = (event: MouseEvent<HTMLElement>) => {
    returnFocusRef.current = event.currentTarget
    setEditor({ open: true, project: null })
  }

  const openMenu = (event: MouseEvent<HTMLElement>, project: Project) => {
    setMenu({ anchor: event.currentTarget, project })
  }

  const handleEdit = () => {
    if (!menu) return
    returnFocusRef.current = menu.anchor
    setEditor({ open: true, project: menu.project })
    setMenu(null)
  }

  const handleDeleteRequest = () => {
    if (!menu) return
    returnFocusRef.current = menu.anchor
    setPendingDelete({ open: true, project: menu.project })
    setMenu(null)
  }

  const handleSubmit = (draft: ProjectDraft) => {
    if (editor.project) {
      onUpdate(editor.project.id, draft)
      showToast('Project updated')
    } else {
      onCreate(draft)
      showToast('Project created')
    }
    setEditor((prev) => ({ ...prev, open: false }))
  }

  const handleConfirmDelete = () => {
    if (pendingDelete.project) {
      onDelete(pendingDelete.project.id)
      showToast('Project deleted')
    }
    setPendingDelete((prev) => ({ ...prev, open: false }))
  }

  const toggleSort = () => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))

  const actionButton = (p: Project) => {
    const expanded = menu?.project.id === p.id
    return (
      <IconButton
        id={`project-actions-${p.id}`}
        aria-label={`Actions for ${p.name}`}
        aria-haspopup="menu"
        aria-controls={expanded ? MENU_ID : undefined}
        aria-expanded={expanded ? 'true' : undefined}
        onClick={(e) => openMenu(e, p)}
      >
        <MoreVert />
      </IconButton>
    )
  }

  const dueCell = (p: Project, inline = false) => (
    <>
      <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
      {p.status !== 'done' && isOverdue(p.dueDate) && (
        <Typography
          component="span"
          variant="caption"
          color="error"
          sx={{ display: inline ? 'inline' : 'block', ml: inline ? 1 : 0, fontWeight: 600 }}
        >
          Overdue
        </Typography>
      )}
    </>
  )

  return (
    <>
      <PageHeader
        title="Projects"
        description="Search, filter and manage every project."
        actions={
          <Button variant="contained" startIcon={<Add />} onClick={openCreate} sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}>
            New project
          </Button>
        }
      />

      <Card component="section" aria-label="Filters" sx={{ mb: 2 }}>
        <CardContent>
          <div className="fn-filter-grid">
            <TextField
              id={`${filterId}-search`}
              type="search"
              label="Search projects"
              placeholder="Name, owner or description"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              fullWidth
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search aria-hidden />
                    </InputAdornment>
                  )
                }
              }}
            />
            <TextField
              id={`${filterId}-status`}
              select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                const v = e.target.value
                setStatusFilter(v === 'all' ? 'all' : (statusOrder.find((s) => s === v) ?? 'all'))
              }}
              fullWidth
            >
              <MenuItem value="all">All statuses</MenuItem>
              {statusOrder.map((s) => (
                <MenuItem key={s} value={s}>
                  {statusLabels[s]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              id={`${filterId}-sort`}
              select
              label="Sort by due date"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value === 'desc' ? 'desc' : 'asc')}
              fullWidth
            >
              <MenuItem value="asc">Soonest first</MenuItem>
              <MenuItem value="desc">Latest first</MenuItem>
            </TextField>
          </div>
        </CardContent>
      </Card>

      <Typography role="status" variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Showing {visible.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </Typography>

      {visible.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} onCreate={openCreate} />
      ) : isNarrow ? (
        <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-labelledby={PAGE_TITLE_ID}>
          {visible.map((p) => {
            const owner = memberById.get(p.ownerId)
            return (
              <li key={p.id}>
                <Card component="article" aria-labelledby={`project-name-${p.id}`}>
                  <CardContent>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography id={`project-name-${p.id}`} component="h2" variant="h3" sx={{ overflowWrap: 'anywhere' }}>
                          {p.name}
                        </Typography>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.75 }}>
                          <MemberAvatar member={owner} size={24} />
                          <Typography variant="body2" color="text.secondary">
                            {owner?.name ?? 'Unassigned'}
                          </Typography>
                        </Stack>
                      </Box>
                      <Box sx={{ mr: -1, mt: -0.5 }}>{actionButton(p)}</Box>
                    </Stack>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', my: 1.5 }} useFlexGap>
                      <StatusChip status={p.status} />
                      <Typography variant="body2" component="span" color="text.secondary">
                        Due {dueCell(p, true)}
                      </Typography>
                    </Stack>
                    <ProgressBar value={p.progress} label={`${p.name} progress`} />
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </Stack>
      ) : (
        <Card>
          <TableContainer>
            <Table aria-labelledby={PAGE_TITLE_ID}>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Owner</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sortDirection={sortDir}>
                    <TableSortLabel active direction={sortDir} onClick={toggleSort}>
                      Due date
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ width: '22%' }}>Progress</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((p) => {
                  const owner = memberById.get(p.ownerId)
                  return (
                    <TableRow key={p.id} hover>
                      <TableCell component="th" scope="row">
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {p.name}
                        </Typography>
                        {p.description && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {p.description}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <MemberAvatar member={owner} size={28} />
                          <span>{owner?.name ?? 'Unassigned'}</span>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <StatusChip status={p.status} />
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{dueCell(p)}</TableCell>
                      <TableCell>
                        <ProgressBar value={p.progress} label={`${p.name} progress`} />
                      </TableCell>
                      <TableCell align="right">{actionButton(p)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      <Menu
        id={MENU_ID}
        anchorEl={menu?.anchor ?? null}
        open={menu !== null}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          list: { 'aria-labelledby': menu ? `project-actions-${menu.project.id}` : undefined }
        }}
      >
        <MenuItem onClick={handleEdit}>
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDeleteRequest} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectDialog
        open={editor.open}
        project={editor.project}
        members={members}
        onClose={() => setEditor((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSubmit}
        onExited={() => {
          setEditor({ open: false, project: null })
          restoreFocus()
        }}
      />

      <ConfirmDeleteDialog
        open={pendingDelete.open}
        projectName={pendingDelete.project?.name ?? ''}
        onCancel={() => setPendingDelete((prev) => ({ ...prev, open: false }))}
        onConfirm={handleConfirmDelete}
        onExited={() => {
          setPendingDelete({ open: false, project: null })
          restoreFocus()
        }}
      />
    </>
  )
}

interface EmptyStateProps {
  hasFilters: boolean
  onClearFilters: () => void
  onCreate: (event: MouseEvent<HTMLElement>) => void
}

function EmptyState({ hasFilters, onClearFilters, onCreate }: EmptyStateProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center', py: 5, px: 2 }}>
          <SearchOff aria-hidden sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography component="h2" variant="h2">
            {hasFilters ? 'No projects match your filters' : 'No projects yet'}
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 420 }}>
            {hasFilters
              ? 'Try a different search term or status, or clear the filters to see every project.'
              : 'Create your first project to start tracking progress and budget.'}
          </Typography>
          {hasFilters ? (
            <Button variant="outlined" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button variant="contained" startIcon={<Add />} onClick={onCreate}>
              New project
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
