import { useMemo, useRef, useState, type MouseEvent } from 'react'
import Avatar from '@mui/material/Avatar'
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
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
import type { Project } from '../data'
import { useToast } from '../context'
import { visuallyHidden } from '../format'
import { PageHeading } from './PageHeading'
import { InviteDialog, accessLevels, isAccessLevel, type AccessLevel, type InviteValues } from './InviteDialog'

export interface TeamMember {
  id: string
  name: string
  role: string
  initials: string
  access: AccessLevel
  pending: boolean
}

export function inviteToMember(values: InviteValues): TeamMember {
  const local = values.email.split('@')[0] ?? values.email

  return {
    id: `t${Date.now()}`,
    name: values.email,
    role: '',
    initials: local.slice(0, 2).toUpperCase(),
    access: values.access,
    pending: true
  }
}

interface Props {
  members: TeamMember[]
  projects: Project[]
  onInvite: (values: InviteValues) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

export function Team({ members, projects, onInvite, onChangeAccess, onRemove }: Props) {
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const [menu, setMenu] = useState<{ anchor: HTMLElement; member: TeamMember } | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteKey, setInviteKey] = useState(0)
  const [accessOpen, setAccessOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessValue, setAccessValue] = useState<AccessLevel>('Viewer')
  const [removeOpen, setRemoveOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  const roles = useMemo(() => [...new Set(members.map(m => m.role).filter(Boolean))].toSorted(), [members])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return members
      .filter(m => roleFilter === 'all' || m.role === roleFilter)
      .filter(m => !needle || m.name.toLowerCase().includes(needle) || m.role.toLowerCase().includes(needle))
  }, [members, query, roleFilter])

  const ownedCount = (id: string) => projects.filter(p => p.ownerId === id).length

  const filtersActive = query !== '' || roleFilter !== 'all'
  const clearFilters = () => {
    setQuery('')
    setRoleFilter('all')
  }

  // Focus goes back to whatever opened the dialog, or the page heading if that element is gone (e.g. removed row).
  const restoreFocus = () => {
    const target = returnFocus.current

    if (target?.isConnected) target.focus()
    else headingRef.current?.focus()
  }

  const openInvite = (event: MouseEvent<HTMLElement>) => {
    returnFocus.current = event.currentTarget
    setInviteKey(k => k + 1)
    setInviteOpen(true)
  }

  const openAccess = () => {
    if (!menu) return
    returnFocus.current = menu.anchor
    setAccessTarget(menu.member)
    setAccessValue(menu.member.access)
    setAccessOpen(true)
    setMenu(null)
  }

  const openRemove = () => {
    if (!menu) return
    returnFocus.current = menu.anchor
    setRemoveTarget(menu.member)
    setRemoveOpen(true)
    setMenu(null)
  }

  const handleInvite = (values: InviteValues) => {
    onInvite(values)
    notify('Invitation sent')
    setInviteOpen(false)
  }

  const confirmAccess = () => {
    if (accessTarget) {
      onChangeAccess(accessTarget.id, accessValue)
      notify('Access updated')
    }

    setAccessOpen(false)
  }

  const confirmRemove = () => {
    if (removeTarget) {
      onRemove(removeTarget.id)
      notify('Member removed')
    }

    setRemoveOpen(false)
  }

  return (
    <Stack spacing={3}>
      <PageHeading
        title="Team"
        subtitle="See who is on the team and manage their access."
        headingRef={headingRef}
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openInvite}>
            Invite member
          </Button>
        }
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} component="search" aria-label="Filter team members">
        <TextField
          label="Search members"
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
          label="Job role"
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          sx={{ minWidth: { sm: 200 } }}
        >
          <MenuItem value="all">All roles</MenuItem>
          {roles.map(role => (
            <MenuItem key={role} value={role}>
              {role}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Typography variant="body2" color="text.secondary" role="status">
        Showing {visible.length} of {members.length} {members.length === 1 ? 'member' : 'members'}
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 6 }, textAlign: 'center' }}>
          <SearchOffIcon aria-hidden="true" color="action" sx={{ fontSize: 48 }} />
          <Typography variant="h6" component="h2" sx={{ mt: 1 }}>
            {members.length === 0 ? 'No team members yet' : 'No members match your filters'}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
            {members.length === 0 ? 'Invite your first teammate to get started.' : 'Try a different search term or role.'}
          </Typography>
          {members.length === 0 ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openInvite}>
              Invite member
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
            <Table aria-label="Team members">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Job role</TableCell>
                  <TableCell sx={{ px: { xs: 1, sm: 2 } }}>Access</TableCell>
                  <TableCell align="right" sx={{ px: { xs: 1, sm: 2 } }}>
                    Projects
                  </TableCell>
                  <TableCell padding="checkbox">
                    <Box component="span" sx={visuallyHidden}>
                      Actions
                    </Box>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map(m => {
                  const menuOpen = menu?.member.id === m.id

                  return (
                    <TableRow key={m.id} hover>
                      <TableCell component="th" scope="row" sx={{ px: { xs: 1.5, sm: 2 } }}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Avatar aria-hidden="true" sx={{ width: 36, height: 36, fontSize: '0.875rem' }}>
                            {m.initials}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{m.name}</Typography>
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ display: { xs: 'block', sm: 'none' } }}
                            >
                              {m.role || 'Role not set'}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{m.role || '—'}</TableCell>
                      <TableCell sx={{ px: { xs: 1, sm: 2 } }}>
                        <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                          <Chip size="small" variant="outlined" label={m.access} />
                          {m.pending && <Chip size="small" variant="outlined" color="warning" label="Pending" />}
                        </Stack>
                      </TableCell>
                      <TableCell align="right" sx={{ px: { xs: 1, sm: 2 } }}>
                        {ownedCount(m.id)}
                      </TableCell>
                      <TableCell padding="checkbox">
                        <IconButton
                          aria-label={`Actions for ${m.name}`}
                          aria-haspopup="menu"
                          aria-controls={menuOpen ? 'team-actions-menu' : undefined}
                          aria-expanded={menuOpen ? 'true' : undefined}
                          onClick={e => setMenu({ anchor: e.currentTarget, member: m })}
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
        id="team-actions-menu"
        anchorEl={menu?.anchor}
        open={menu !== null}
        onClose={() => setMenu(null)}
        slotProps={{ list: { 'aria-label': menu ? `Actions for ${menu.member.name}` : 'Member actions' } }}
      >
        <MenuItem onClick={openAccess}>
          <ListItemIcon>
            <ManageAccountsOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Change access</ListItemText>
        </MenuItem>
        <MenuItem onClick={openRemove}>
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Remove</ListItemText>
        </MenuItem>
      </Menu>

      <InviteDialog
        key={inviteKey}
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onExited={restoreFocus}
        onSubmit={handleInvite}
      />

      <Dialog
        open={accessOpen}
        onClose={() => setAccessOpen(false)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="access-dialog-title"
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="access-dialog-title">Change access</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <DialogContentText>Choose the access level for {accessTarget?.name}.</DialogContentText>
            <TextField
              select
              autoFocus
              fullWidth
              label="Access level"
              value={accessValue}
              onChange={e => {
                if (isAccessLevel(e.target.value)) setAccessValue(e.target.value)
              }}
            >
              {accessLevels.map(level => (
                <MenuItem key={level} value={level}>
                  {level}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAccessOpen(false)}>Cancel</Button>
          <Button onClick={confirmAccess} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        role="alertdialog"
        aria-labelledby="remove-dialog-title"
        aria-describedby="remove-dialog-description"
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="remove-dialog-title">Remove this member?</DialogTitle>
        <DialogContent>
          <DialogContentText id="remove-dialog-description">
            “{removeTarget?.name}” will lose access to Fieldnote. This can’t be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRemoveOpen(false)} autoFocus>
            Cancel
          </Button>
          <Button onClick={confirmRemove} color="error" variant="contained">
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
