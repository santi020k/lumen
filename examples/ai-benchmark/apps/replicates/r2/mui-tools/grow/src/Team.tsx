import { useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import SearchIcon from '@mui/icons-material/Search'
import PersonOffIcon from '@mui/icons-material/PersonOff'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useStore, accessLevels } from './store'
import type { Access, TeamMember } from './store'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

function isAccess(v: string): v is Access {
  return accessLevels.some((a) => a === v)
}

const roleLabel = (m: TeamMember) => (m.pending ? 'Pending' : m.role)

export function Team() {
  const { team, projects, inviteMember, setMemberAccess, removeMember, notify } = useStore()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [target, setTarget] = useState<TeamMember | null>(null)

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuMember, setMenuMember] = useState<TeamMember | null>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const restoreFocus = () => returnFocusRef.current?.focus()

  const roles = useMemo(() => [...new Set(team.filter((m) => !m.pending).map((m) => m.role))].sort(), [team])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team
      .filter((m) => roleFilter === 'all' || m.role === roleFilter)
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q))
  }, [team, query, roleFilter])

  const ownedCount = (id: string) => projects.filter((p) => p.ownerId === id).length

  const filtersActive = query !== '' || roleFilter !== 'all'
  const clearFilters = () => {
    setQuery('')
    setRoleFilter('all')
  }

  const closeMenu = () => setMenuAnchor(null)

  const openInvite = () => {
    returnFocusRef.current = inviteButtonRef.current
    setInviteOpen(true)
  }
  const openAccess = () => {
    returnFocusRef.current = menuAnchor
    setTarget(menuMember)
    setAccessOpen(true)
    closeMenu()
  }
  const openRemove = () => {
    returnFocusRef.current = menuAnchor
    setTarget(menuMember)
    setRemoveOpen(true)
    closeMenu()
  }

  const confirmRemove = () => {
    if (target) {
      removeMember(target.id)
      notify('Member removed')
    }
    setRemoveOpen(false)
    returnFocusRef.current = inviteButtonRef.current
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h1" component="h1">
          Team
        </Typography>
        <Button ref={inviteButtonRef} variant="contained" startIcon={<AddIcon />} onClick={openInvite}>
          Invite member
        </Button>
      </Stack>

      <Stack component="form" role="search" aria-label="Filter team" direction={{ xs: 'column', sm: 'row' }} spacing={2} onSubmit={(e) => e.preventDefault()}>
        <TextField
          label="Search team"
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
        <TextField select label="Job role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} sx={{ minWidth: { sm: 200 } }}>
          <MenuItem value="all">All roles</MenuItem>
          {roles.map((r) => (
            <MenuItem key={r} value={r}>
              {r}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Typography role="status" variant="body2" color="text.secondary">
        {visible.length} of {team.length} members
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}>
          <PersonOffIcon aria-hidden sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography variant="h2" component="h2" sx={{ mt: 1 }}>
            No members found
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
          <Table aria-label="Team members">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Job role</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Access</TableCell>
                <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  Projects owned
                </TableCell>
                <TableCell align="right" sx={{ width: 56 }}>
                  <Box component="span" sx={visuallyHidden}>
                    Actions
                  </Box>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((m) => (
                <TableRow key={m.id} hover>
                  <TableCell component="th" scope="row" sx={{ overflowWrap: 'anywhere' }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Avatar aria-hidden>{m.initials}</Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 500 }}>{m.name}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'block', sm: 'none' } }}>
                          {roleLabel(m)} · {m.access} · {ownedCount(m.id)} {ownedCount(m.id) === 1 ? 'project' : 'projects'}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    {m.pending ? <Chip size="small" variant="outlined" color="warning" label="Pending" /> : m.role}
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{m.access}</TableCell>
                  <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    {ownedCount(m.id)}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      aria-label={`Actions for ${m.name}`}
                      aria-haspopup="menu"
                      aria-controls={menuAnchor && menuMember?.id === m.id ? 'member-actions-menu' : undefined}
                      aria-expanded={menuAnchor !== null && menuMember?.id === m.id ? 'true' : undefined}
                      onClick={(e) => {
                        setMenuMember(m)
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
        id="member-actions-menu"
        anchorEl={menuAnchor}
        open={menuAnchor !== null}
        onClose={closeMenu}
        slotProps={{ list: { 'aria-label': menuMember ? `Actions for ${menuMember.name}` : 'Actions' } }}
      >
        <MenuItem onClick={openAccess}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Change access</ListItemText>
        </MenuItem>
        <MenuItem onClick={openRemove}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Remove</ListItemText>
        </MenuItem>
      </Menu>

      <InviteDialog
        open={inviteOpen}
        existing={team.map((m) => (m.email ?? '').toLowerCase())}
        onClose={() => setInviteOpen(false)}
        onExited={restoreFocus}
        onSend={(email, access) => {
          inviteMember(email, access)
          notify('Invitation sent')
          setInviteOpen(false)
        }}
      />

      <AccessDialog
        open={accessOpen}
        member={target}
        onClose={() => setAccessOpen(false)}
        onExited={restoreFocus}
        onSave={(access) => {
          if (target) {
            setMemberAccess(target.id, access)
            notify('Access updated')
          }
          setAccessOpen(false)
        }}
      />

      <Dialog
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        aria-labelledby="remove-title"
        aria-describedby="remove-desc"
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="remove-title">Remove member?</DialogTitle>
        <DialogContent>
          <DialogContentText id="remove-desc">
            “{target?.name}” will lose access to Fieldnote. This can’t be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={() => setRemoveOpen(false)} autoFocus>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={confirmRemove}>
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

function AccessChoice({ id, value, onChange }: { id: string; value: Access; onChange: (a: Access) => void }) {
  return (
    <FormControl component="fieldset">
      <FormLabel component="legend" id={id}>
        Access level
      </FormLabel>
      <RadioGroup
        aria-labelledby={id}
        name={id}
        value={value}
        onChange={(e) => {
          if (isAccess(e.target.value)) onChange(e.target.value)
        }}
      >
        {accessLevels.map((a) => (
          <FormControlLabel key={a} value={a} control={<Radio />} label={a} />
        ))}
      </RadioGroup>
    </FormControl>
  )
}

interface InviteDialogProps {
  open: boolean
  existing: string[]
  onClose: () => void
  onExited: () => void
  onSend: (email: string, access: Access) => void
}

function InviteDialog({ open, existing, onClose, onExited, onSend }: InviteDialogProps) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('Viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()
  const emailRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    setEmail('')
    setAccess('Viewer')
    setMessage('')
    setError(undefined)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = email.trim()
    let found: string | undefined
    if (!value) found = 'Email is required'
    else if (!emailPattern.test(value)) found = 'Enter a valid email address, like name@example.com'
    else if (existing.includes(value.toLowerCase())) found = 'This person has already been invited'
    setError(found)
    if (found) {
      emailRef.current?.focus()
      return
    }
    onSend(value, access)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="invite-dialog-title"
      slotProps={{
        transition: {
          onExited: () => {
            reset()
            onExited()
          }
        }
      }}
    >
      <Box component="form" onSubmit={submit} noValidate>
        <DialogTitle id="invite-dialog-title">Invite member</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="Email"
              type="email"
              required
              autoFocus
              fullWidth
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError(undefined)
              }}
              error={Boolean(error)}
              helperText={error}
              inputRef={emailRef}
              slotProps={{ htmlInput: { autoComplete: 'off' } }}
            />
            <AccessChoice id="invite-access" value={access} onChange={setAccess} />
            <TextField
              label="Message (optional)"
              multiline
              minRows={3}
              fullWidth
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Send invitation
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

interface AccessDialogProps {
  open: boolean
  member: TeamMember | null
  onClose: () => void
  onExited: () => void
  onSave: (access: Access) => void
}

function AccessDialog({ open, member, onClose, onExited, onSave }: AccessDialogProps) {
  const [access, setAccess] = useState<Access>(member?.access ?? 'Viewer')
  const [seen, setSeen] = useState<TeamMember | null>(null)
  if (open && member !== seen) {
    setSeen(member)
    setAccess(member?.access ?? 'Viewer')
  }
  if (!open && seen !== null) setSeen(null)

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="access-dialog-title" slotProps={{ transition: { onExited } }}>
      <Box
        component="form"
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          onSave(access)
        }}
      >
        <DialogTitle id="access-dialog-title">Change access{member ? ` for ${member.name}` : ''}</DialogTitle>
        <DialogContent dividers>
          <AccessChoice id="change-access" value={access} onChange={setAccess} />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Save
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
