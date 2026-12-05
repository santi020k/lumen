import { useMemo, useRef, useState, type FormEvent } from 'react'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import FilterListOffIcon from '@mui/icons-material/FilterListOff'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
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
import type { Member, Project } from '../data'

export type AccessLevel = 'Admin' | 'Editor' | 'Viewer'
export interface TeamMember extends Member {
  access: AccessLevel
  pending: boolean
}

const accessLevels: AccessLevel[] = ['Admin', 'Editor', 'Viewer']

function toAccess(value: string): AccessLevel {
  return accessLevels.find(a => a === value) ?? 'Viewer'
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const INVITE_BUTTON_ID = 'invite-member-button'
const hideOnMobile = { display: { xs: 'none', md: 'table-cell' } }
const srOnly = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } as const

interface AccessFieldProps {
  idPrefix: string
  value: AccessLevel
  onChange: (value: AccessLevel) => void
}

function AccessField({ idPrefix, value, onChange }: AccessFieldProps) {
  return (
    <FormControl component="fieldset">
      <FormLabel component="legend" id={`${idPrefix}-label`}>
        Access level
      </FormLabel>
      <RadioGroup
        aria-labelledby={`${idPrefix}-label`}
        name={`${idPrefix}-access`}
        value={value}
        onChange={e => onChange(toAccess(e.target.value))}
      >
        {accessLevels.map(level => (
          <FormControlLabel key={level} value={level} control={<Radio />} label={level} />
        ))}
      </RadioGroup>
    </FormControl>
  )
}

interface InviteFormProps {
  onCancel: () => void
  onSubmit: (email: string, access: AccessLevel) => void
}

function InviteForm({ onCancel, onSubmit }: InviteFormProps) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('Viewer')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const check = (value: string): string | undefined => {
    if (!value.trim()) return 'Email is required'
    if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address'
    return undefined
  }
  const error = submitted ? check(email) : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (check(email)) return
    onSubmit(email.trim(), access)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <DialogTitle id="invite-dialog-title">Invite member</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Email"
            type="email"
            required
            autoFocus
            value={email}
            onChange={e => setEmail(e.target.value)}
            error={Boolean(error)}
            helperText={error}
            fullWidth
          />
          <AccessField idPrefix="invite" value={access} onChange={setAccess} />
          <TextField
            label="Message"
            multiline
            minRows={3}
            value={message}
            onChange={e => setMessage(e.target.value)}
            helperText="Optional"
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="contained">
          Send invitation
        </Button>
      </DialogActions>
    </form>
  )
}

interface Props {
  team: TeamMember[]
  projects: Project[]
  onInvite: (email: string, access: AccessLevel) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

export function Team({ team, projects, onInvite, onChangeAccess, onRemove }: Props) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')

  const [invite, setInvite] = useState({ open: false, key: 0 })
  const [menu, setMenu] = useState<{ anchor: HTMLElement | null; member: TeamMember | null }>({
    anchor: null,
    member: null
  })
  const [accessDialog, setAccessDialog] = useState<{ open: boolean; member: TeamMember | null; value: AccessLevel }>({
    open: false,
    member: null,
    value: 'Viewer'
  })
  const [removing, setRemoving] = useState<{ open: boolean; member: TeamMember | null }>({
    open: false,
    member: null
  })

  const returnFocusId = useRef(INVITE_BUTTON_ID)
  const pendingAction = useRef<(() => void) | null>(null)

  const roles = useMemo(() => [...new Set(team.map(m => m.role).filter(r => r !== ''))].sort(), [team])
  const filtersActive = query.trim() !== '' || role !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team.filter(m => {
      if (role !== 'all' && m.role !== role) return false
      if (!q) return true
      return m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
    })
  }, [team, query, role])

  const ownedCount = (id: string) => projects.filter(p => p.ownerId === id).length

  const restoreFocus = () => {
    const target = document.getElementById(returnFocusId.current) ?? document.getElementById(INVITE_BUTTON_ID)
    target?.focus()
  }
  const clearFilters = () => {
    setQuery('')
    setRole('all')
  }
  const openInvite = () => {
    returnFocusId.current = INVITE_BUTTON_ID
    setInvite(d => ({ open: true, key: d.key + 1 }))
  }
  const closeMenu = () => setMenu(m => ({ ...m, anchor: null }))
  const chooseFromMenu = (action: (member: TeamMember) => void) => {
    const member = menu.member
    if (!member) return
    pendingAction.current = () => action(member)
    closeMenu()
  }

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}
      >
        <Typography variant="h1" component="h1">
          Team
        </Typography>
        <Button id={INVITE_BUTTON_ID} variant="contained" startIcon={<AddIcon />} onClick={openInvite}>
          Invite member
        </Button>
      </Stack>

      <Box component="form" role="search" aria-label="Filter team members" onSubmit={e => e.preventDefault()}>
        <div className="toolbar-row" style={{ gap: 12 }}>
          <div className="grow">
            <TextField
              label="Search team"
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
            label="Job role"
            value={role}
            onChange={e => setRole(e.target.value)}
            sx={{ minWidth: 160, flex: { xs: '1 1 100%', sm: '0 0 auto' } }}
          >
            <MenuItem value="all">All roles</MenuItem>
            {roles.map(r => (
              <MenuItem key={r} value={r}>
                {r}
              </MenuItem>
            ))}
          </TextField>
        </div>
      </Box>

      <Typography variant="body2" color="text.secondary" role="status">
        Showing {visible.length} of {team.length} members
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <SearchOffIcon aria-hidden="true" color="disabled" sx={{ fontSize: 48 }} />
          <Typography variant="h2" component="h2" sx={{ mt: 1 }}>
            No members found
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2 }}>
            {filtersActive
              ? 'No members match your search or job role filter.'
              : 'There are no team members yet. Invite someone to get started.'}
          </Typography>
          {filtersActive ? (
            <Button variant="outlined" startIcon={<FilterListOffIcon />} onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openInvite}>
              Invite member
            </Button>
          )}
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Team members" sx={{ tableLayout: 'auto' }}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={hideOnMobile}>Job role</TableCell>
                <TableCell sx={hideOnMobile}>Access</TableCell>
                <TableCell align="right" sx={hideOnMobile}>
                  Projects owned
                </TableCell>
                <TableCell align="right" sx={{ width: 56, px: { xs: 0.5, md: 2 } }}>
                  <Box component="span" sx={srOnly}>
                    Actions
                  </Box>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map(m => (
                <TableRow key={m.id} hover>
                  <TableCell component="th" scope="row" sx={{ overflowWrap: 'anywhere' }}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Avatar
                        aria-hidden="true"
                        sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', width: 36, height: 36, fontSize: '0.85rem' }}
                      >
                        {m.initials}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {m.name}
                          {m.pending ? (
                            <Chip size="small" variant="outlined" label="Pending" sx={{ ml: 1 }} />
                          ) : null}
                        </Typography>
                        <Stack spacing={0.25} sx={{ display: { xs: 'flex', md: 'none' }, mt: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">
                            {m.role || 'No job role yet'} · {m.access}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {ownedCount(m.id)} projects owned
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell sx={hideOnMobile}>{m.role || '—'}</TableCell>
                  <TableCell sx={hideOnMobile}>{m.access}</TableCell>
                  <TableCell align="right" sx={hideOnMobile}>
                    {ownedCount(m.id)}
                  </TableCell>
                  <TableCell align="right" sx={{ px: { xs: 0.5, md: 2 } }}>
                    <IconButton
                      id={`actions-${m.id}`}
                      aria-label={`Actions for ${m.name}`}
                      aria-haspopup="menu"
                      aria-controls={menu.anchor && menu.member?.id === m.id ? 'team-actions-menu' : undefined}
                      aria-expanded={menu.anchor && menu.member?.id === m.id ? 'true' : undefined}
                      onClick={e => setMenu({ anchor: e.currentTarget, member: m })}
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
        id="team-actions-menu"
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
            chooseFromMenu(member => {
              returnFocusId.current = `actions-${member.id}`
              setAccessDialog({ open: true, member, value: member.access })
            })
          }
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Change access</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() =>
            chooseFromMenu(member => {
              returnFocusId.current = `actions-${member.id}`
              setRemoving({ open: true, member })
            })
          }
        >
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Remove</ListItemText>
        </MenuItem>
      </Menu>

      <Dialog
        open={invite.open}
        onClose={() => setInvite(d => ({ ...d, open: false }))}
        fullWidth
        maxWidth="sm"
        aria-labelledby="invite-dialog-title"
        disableRestoreFocus
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <InviteForm
          key={invite.key}
          onCancel={() => setInvite(d => ({ ...d, open: false }))}
          onSubmit={(email, access) => {
            onInvite(email, access)
            setInvite(d => ({ ...d, open: false }))
          }}
        />
      </Dialog>

      <Dialog
        open={accessDialog.open}
        onClose={() => setAccessDialog(d => ({ ...d, open: false }))}
        fullWidth
        maxWidth="xs"
        aria-labelledby="access-dialog-title"
        disableRestoreFocus
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <form
          onSubmit={e => {
            e.preventDefault()
            if (accessDialog.member) onChangeAccess(accessDialog.member.id, accessDialog.value)
            setAccessDialog(d => ({ ...d, open: false }))
          }}
        >
          <DialogTitle id="access-dialog-title">Change access</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>Choose an access level for {accessDialog.member?.name}.</DialogContentText>
            <AccessField
              idPrefix="change"
              value={accessDialog.value}
              onChange={value => setAccessDialog(d => ({ ...d, value }))}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setAccessDialog(d => ({ ...d, open: false }))}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={removing.open}
        onClose={() => setRemoving(d => ({ ...d, open: false }))}
        aria-labelledby="remove-dialog-title"
        aria-describedby="remove-dialog-description"
        disableRestoreFocus
        slotProps={{ transition: { onExited: restoreFocus } }}
      >
        <DialogTitle id="remove-dialog-title">Remove member?</DialogTitle>
        <DialogContent>
          <DialogContentText id="remove-dialog-description">
            “{removing.member?.name}” will lose access to Fieldnote. This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button autoFocus onClick={() => setRemoving(d => ({ ...d, open: false }))}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (removing.member) onRemove(removing.member.id)
              returnFocusId.current = INVITE_BUTTON_ID
              setRemoving(d => ({ ...d, open: false }))
            }}
          >
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
