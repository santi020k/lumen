import { useId, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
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
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import ManageAccountsOutlined from '@mui/icons-material/ManageAccountsOutlined'
import MoreVert from '@mui/icons-material/MoreVert'
import PersonAddOutlined from '@mui/icons-material/PersonAddOutlined'
import PersonRemoveOutlined from '@mui/icons-material/PersonRemoveOutlined'
import Search from '@mui/icons-material/Search'
import SearchOff from '@mui/icons-material/SearchOff'
import type { Project } from '../data'
import { MemberAvatar, PAGE_TITLE_ID, PageHeader } from '../components/common'
import { ConfirmDeleteDialog } from '../components/ProjectDialog'
import { ChangeAccessDialog, InviteMemberDialog } from '../components/TeamDialogs'
import type { InviteDraft } from '../components/TeamDialogs'
import { useToast } from '../components/ToastProvider'
import { accessLabels, accessOrder, isAccessLevel } from '../lib/team'
import type { AccessLevel, TeamMember } from '../lib/team'

type AccessFilter = 'all' | AccessLevel

interface TeamProps {
  team: TeamMember[]
  projects: Project[]
  onInvite: (draft: InviteDraft) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

const MENU_ID = 'member-actions-menu'
const ALL_ROLES = 'all'

export function Team({ team, projects, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const isNarrow = useMediaQuery('(max-width:767.95px)')
  const showToast = useToast()
  const filterId = useId()

  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('all')

  const [menu, setMenu] = useState<{ anchor: HTMLElement; member: TeamMember } | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessEditor, setAccessEditor] = useState<{ open: boolean; member: TeamMember | null }>({
    open: false,
    member: null
  })
  const [pendingRemove, setPendingRemove] = useState<{ open: boolean; member: TeamMember | null }>({
    open: false,
    member: null
  })
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const ownedCounts = new Map<string, number>()
  for (const p of projects) ownedCounts.set(p.ownerId, (ownedCounts.get(p.ownerId) ?? 0) + 1)

  const roles = [...new Set(team.map((m) => m.role).filter((r) => r !== ''))].sort((a, b) => a.localeCompare(b))
  // If the last member with the selected role is removed, fall back to all roles.
  const activeRole = roleFilter === ALL_ROLES || roles.includes(roleFilter) ? roleFilter : ALL_ROLES
  const normalizedQuery = query.trim().toLowerCase()

  const visible = team
    .filter((m) => activeRole === ALL_ROLES || m.role === activeRole)
    .filter((m) => accessFilter === 'all' || m.access === accessFilter)
    .filter((m) => {
      if (!normalizedQuery) return true
      return [m.name, m.role, m.email ?? ''].some((text) => text.toLowerCase().includes(normalizedQuery))
    })

  const hasFilters = normalizedQuery !== '' || activeRole !== ALL_ROLES || accessFilter !== 'all'
  const existingEmails = team.flatMap((m) => (m.email ? [m.email.toLowerCase()] : []))

  const clearFilters = () => {
    setQuery('')
    setRoleFilter(ALL_ROLES)
    setAccessFilter('all')
    // The "Clear filters" button disappears once results return; keep focus on a sensible control.
    document.getElementById(`${filterId}-search`)?.focus()
  }

  const restoreFocus = () => {
    const target = returnFocusRef.current
    returnFocusRef.current = null
    if (target?.isConnected) target.focus()
    else document.getElementById(PAGE_TITLE_ID)?.focus()
  }

  const openInvite = (event: MouseEvent<HTMLElement>) => {
    returnFocusRef.current = event.currentTarget
    setInviteOpen(true)
  }

  const handleInvite = (draft: InviteDraft) => {
    onInvite(draft)
    showToast('Invitation sent')
    setInviteOpen(false)
  }

  const handleChangeAccessRequest = () => {
    if (!menu) return
    returnFocusRef.current = menu.anchor
    setAccessEditor({ open: true, member: menu.member })
    setMenu(null)
  }

  const handleChangeAccess = (access: AccessLevel) => {
    if (accessEditor.member) {
      onChangeAccess(accessEditor.member.id, access)
      showToast('Access updated')
    }
    setAccessEditor((prev) => ({ ...prev, open: false }))
  }

  const handleRemoveRequest = () => {
    if (!menu) return
    returnFocusRef.current = menu.anchor
    setPendingRemove({ open: true, member: menu.member })
    setMenu(null)
  }

  const handleConfirmRemove = () => {
    if (pendingRemove.member) {
      onRemove(pendingRemove.member.id)
      showToast('Member removed')
    }
    setPendingRemove((prev) => ({ ...prev, open: false }))
  }

  const actionButton = (m: TeamMember) => {
    const expanded = menu?.member.id === m.id
    return (
      <IconButton
        id={`member-actions-${m.id}`}
        aria-label={`Actions for ${m.name}`}
        aria-haspopup="menu"
        aria-controls={expanded ? MENU_ID : undefined}
        aria-expanded={expanded ? 'true' : undefined}
        onClick={(e) => setMenu({ anchor: e.currentTarget, member: m })}
      >
        <MoreVert />
      </IconButton>
    )
  }

  const roleText = (m: TeamMember) =>
    m.role || (
      <Typography component="span" variant="body2" color="text.secondary">
        Not set
      </Typography>
    )

  const pendingChip = (m: TeamMember) =>
    m.status === 'pending' && <Chip size="small" variant="outlined" color="warning" label="Pending" />

  const ownedText = (m: TeamMember) => {
    const count = ownedCounts.get(m.id) ?? 0
    return `${count} ${count === 1 ? 'project' : 'projects'}`
  }

  return (
    <>
      <PageHeader
        title="Team"
        description="See who’s on the team, what they own and what they can access."
        actions={
          <Button
            variant="contained"
            startIcon={<PersonAddOutlined />}
            onClick={openInvite}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}
          >
            Invite member
          </Button>
        }
      />

      <Card component="section" aria-label="Filters" sx={{ mb: 2 }}>
        <CardContent>
          <div className="fn-filter-grid">
            <TextField
              id={`${filterId}-search`}
              type="search"
              label="Search members"
              placeholder="Name, job role or email"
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
              id={`${filterId}-role`}
              select
              label="Job role"
              value={activeRole}
              onChange={(e) => setRoleFilter(e.target.value)}
              fullWidth
            >
              <MenuItem value={ALL_ROLES}>All job roles</MenuItem>
              {roles.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              id={`${filterId}-access`}
              select
              label="Access level"
              value={accessFilter}
              onChange={(e) => {
                const v = e.target.value
                setAccessFilter(isAccessLevel(v) ? v : 'all')
              }}
              fullWidth
            >
              <MenuItem value="all">All access levels</MenuItem>
              {accessOrder.map((a) => (
                <MenuItem key={a} value={a}>
                  {accessLabels[a]}
                </MenuItem>
              ))}
            </TextField>
          </div>
        </CardContent>
      </Card>

      <Typography role="status" variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Showing {visible.length} of {team.length} {team.length === 1 ? 'member' : 'members'}
      </Typography>

      {visible.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} onInvite={openInvite} />
      ) : isNarrow ? (
        <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-labelledby={PAGE_TITLE_ID}>
          {visible.map((m) => (
            <li key={m.id}>
              <Card component="article" aria-labelledby={`member-name-${m.id}`}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                    <MemberAvatar member={m} size={40} />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        id={`member-name-${m.id}`}
                        component="h2"
                        variant="h3"
                        sx={{ overflowWrap: 'anywhere' }}
                      >
                        {m.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {m.role || 'Job role not set'}
                      </Typography>
                    </Box>
                    <Box sx={{ mr: -1, mt: -0.5 }}>{actionButton(m)}</Box>
                  </Stack>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1.5 }}
                    useFlexGap
                  >
                    <Typography variant="body2" component="span">
                      {accessLabels[m.access]}
                    </Typography>
                    <Typography variant="body2" component="span" color="text.secondary">
                      Owns {ownedText(m)}
                    </Typography>
                    {pendingChip(m)}
                  </Stack>
                </CardContent>
              </Card>
            </li>
          ))}
        </Stack>
      ) : (
        <Card>
          <TableContainer>
            <Table aria-labelledby={PAGE_TITLE_ID}>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Job role</TableCell>
                  <TableCell>Access</TableCell>
                  <TableCell align="right">Projects owned</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((m) => (
                  <TableRow key={m.id} hover>
                    <TableCell component="th" scope="row">
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <MemberAvatar member={m} size={32} />
                        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                          {m.name}
                        </Typography>
                        {pendingChip(m)}
                      </Stack>
                    </TableCell>
                    <TableCell>{roleText(m)}</TableCell>
                    <TableCell>{accessLabels[m.access]}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {ownedCounts.get(m.id) ?? 0}
                    </TableCell>
                    <TableCell align="right">{actionButton(m)}</TableCell>
                  </TableRow>
                ))}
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
          list: { 'aria-labelledby': menu ? `member-actions-${menu.member.id}` : undefined }
        }}
      >
        <MenuItem onClick={handleChangeAccessRequest}>
          <ListItemIcon>
            <ManageAccountsOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Change access</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleRemoveRequest} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <PersonRemoveOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Remove</ListItemText>
        </MenuItem>
      </Menu>

      <InviteMemberDialog
        open={inviteOpen}
        existingEmails={existingEmails}
        onClose={() => setInviteOpen(false)}
        onSubmit={handleInvite}
        onExited={restoreFocus}
      />

      <ChangeAccessDialog
        open={accessEditor.open}
        member={accessEditor.member}
        onClose={() => setAccessEditor((prev) => ({ ...prev, open: false }))}
        onSubmit={handleChangeAccess}
        onExited={() => {
          setAccessEditor({ open: false, member: null })
          restoreFocus()
        }}
      />

      <ConfirmDeleteDialog
        open={pendingRemove.open}
        projectName={pendingRemove.member?.name ?? ''}
        title="Remove member?"
        message={
          <>
            {pendingRemove.member?.name ?? 'This member'} will lose access to Fieldnote. Projects they own keep
            their current owner.
          </>
        }
        confirmLabel="Remove"
        onCancel={() => setPendingRemove((prev) => ({ ...prev, open: false }))}
        onConfirm={handleConfirmRemove}
        onExited={() => {
          setPendingRemove({ open: false, member: null })
          restoreFocus()
        }}
      />
    </>
  )
}

interface EmptyStateProps {
  hasFilters: boolean
  onClearFilters: () => void
  onInvite: (event: MouseEvent<HTMLElement>) => void
}

function EmptyState({ hasFilters, onClearFilters, onInvite }: EmptyStateProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center', py: 5, px: 2 }}>
          <SearchOff aria-hidden sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography component="h2" variant="h2">
            {hasFilters ? 'No members match your filters' : 'No members yet'}
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 420 }}>
            {hasFilters
              ? 'Try a different search term, job role or access level, or clear the filters to see everyone.'
              : 'Invite teammates to start collaborating on projects.'}
          </Typography>
          {hasFilters ? (
            <Button variant="outlined" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button variant="contained" startIcon={<PersonAddOutlined />} onClick={onInvite}>
              Invite member
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
