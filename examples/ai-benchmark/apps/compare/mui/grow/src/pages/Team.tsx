import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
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
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import GroupOffRounded from '@mui/icons-material/GroupOffRounded'
import ManageAccountsRounded from '@mui/icons-material/ManageAccountsRounded'
import MoreVertRounded from '@mui/icons-material/MoreVertRounded'
import PersonAddAlt1Rounded from '@mui/icons-material/PersonAddAlt1Rounded'
import PersonRemoveRounded from '@mui/icons-material/PersonRemoveRounded'
import ScheduleRounded from '@mui/icons-material/ScheduleRounded'
import SearchRounded from '@mui/icons-material/SearchRounded'
import { useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { Project } from '../data'
import { AccessDialog } from '../components/AccessDialog'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { InviteMemberDialog } from '../components/InviteMemberDialog'
import type { InviteFormValues } from '../components/InviteMemberDialog'
import { MemberAvatar } from '../components/MemberAvatar'
import type { AccessLevel, TeamMember } from '../team'
import { accessLabels } from '../team'

const ALL_ROLES = 'all'

interface TeamProps {
  team: TeamMember[]
  projects: Project[]
  currentUserId: string
  onInvite: (values: InviteFormValues) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

function PendingChip() {
  return <Chip size="small" variant="outlined" icon={<ScheduleRounded />} label="Invite pending" />
}

function MemberCell({ member, isYou }: { member: TeamMember; isYou: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
      <MemberAvatar member={member} size={36} />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
          {member.name}
          {isYou && (
            <Typography component="span" variant="body2" color="text.secondary">
              {' '}
              (you)
            </Typography>
          )}
        </Typography>
        {member.pending ? (
          <Box sx={{ mt: 0.5 }}>
            <PendingChip />
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
            {member.email}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

function RoleText({ member }: { member: TeamMember }) {
  return member.role ? (
    <>{member.role}</>
  ) : (
    <Typography component="span" variant="body2" color="text.secondary">
      Not set
    </Typography>
  )
}

function ownedLabel(count: number): string {
  return `${count} ${count === 1 ? 'project' : 'projects'}`
}

export function Team({ team, projects, currentUserId, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const isNarrow = useMediaQuery('(max-width: 767.95px)', { noSsr: true })
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuMember, setMenuMember] = useState<TeamMember | null>(null)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteSession, setInviteSession] = useState(0)
  const [accessOpen, setAccessOpen] = useState(false)
  const [accessSession, setAccessSession] = useState(0)
  const [accessMember, setAccessMember] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [removing, setRemoving] = useState<TeamMember | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  const returnFocus = () => {
    const trigger = triggerRef.current
    return trigger && trigger.isConnected ? trigger : headingRef.current
  }

  const roles = useMemo(
    () => [...new Set(team.map((m) => m.role).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [team]
  )
  // If the last member with the chosen role is removed, fall back to all roles.
  const activeRole = roles.includes(roleFilter) ? roleFilter : ALL_ROLES

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const hasFilters = query.trim() !== '' || activeRole !== ALL_ROLES

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team
      .filter((m) => activeRole === ALL_ROLES || m.role === activeRole)
      .filter((m) => !q || [m.name, m.email, m.role].some((text) => text.toLowerCase().includes(q)))
  }, [team, query, activeRole])

  const clearFilters = () => {
    setQuery('')
    setRoleFilter(ALL_ROLES)
  }

  const openInvite = (event: MouseEvent<HTMLElement>) => {
    triggerRef.current = event.currentTarget
    setInviteSession((n) => n + 1)
    setInviteOpen(true)
  }

  const closeMenu = () => {
    setMenuAnchor(null)
  }

  const openAccess = () => {
    if (!menuMember) return
    triggerRef.current = menuAnchor
    setAccessMember(menuMember)
    setAccessSession((n) => n + 1)
    closeMenu()
    setAccessOpen(true)
  }

  const openRemove = () => {
    if (!menuMember) return
    triggerRef.current = menuAnchor
    setRemoving(menuMember)
    closeMenu()
    setRemoveOpen(true)
  }

  const handleInvite = (values: InviteFormValues) => {
    onInvite(values)
    setInviteOpen(false)
  }

  const handleAccess = (access: AccessLevel) => {
    if (accessMember) onChangeAccess(accessMember.id, access)
    setAccessOpen(false)
  }

  const confirmRemove = () => {
    if (removing) onRemove(removing.id)
    setRemoveOpen(false)
  }

  const columnCount = isNarrow ? 2 : 5
  const removingOwned = removing ? (ownedCounts.get(removing.id) ?? 0) : 0

  return (
    <>
      <header className="page-header page-header--with-action">
        <div>
          <Typography component="h1" variant="h1" ref={headingRef} tabIndex={-1} sx={{ outline: 'none' }}>
            Team
          </Typography>
          <Typography color="text.secondary">See who’s on the team and manage their access.</Typography>
        </div>
        <Button variant="contained" startIcon={<PersonAddAlt1Rounded />} onClick={openInvite}>
          Invite member
        </Button>
      </header>

      <Paper variant="outlined" component="section" aria-label="Member list">
        <Box className="filter-bar" role="search" aria-label="Filter members">
          <TextField
            className="filter-bar__search"
            type="search"
            label="Search members"
            placeholder="Name, email or job role"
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
            label="Job role"
            value={activeRole}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <MenuItem value={ALL_ROLES}>All job roles</MenuItem>
            {roles.map((role) => (
              <MenuItem key={role} value={role}>
                {role}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <Typography variant="body2" color="text.secondary" role="status" sx={{ px: 2, pb: 1 }}>
          Showing {visible.length} of {team.length} {team.length === 1 ? 'member' : 'members'}
        </Typography>

        <Table aria-label="Team members">
          <TableHead>
            <TableRow>
              {isNarrow ? (
                <TableCell>Member</TableCell>
              ) : (
                <>
                  <TableCell>Member</TableCell>
                  <TableCell>Job role</TableCell>
                  <TableCell>Access</TableCell>
                  <TableCell align="right">Projects owned</TableCell>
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
                    <GroupOffRounded sx={{ fontSize: 48, color: 'text.secondary' }} aria-hidden="true" />
                    {hasFilters ? (
                      <>
                        <Typography component="h2" variant="h3">
                          No members match your filters
                        </Typography>
                        <Typography color="text.secondary">Try a different search term or job role.</Typography>
                        <Button variant="outlined" startIcon={<FilterAltOffRounded />} onClick={clearFilters}>
                          Clear filters
                        </Button>
                      </>
                    ) : (
                      <>
                        <Typography component="h2" variant="h3">
                          No members yet
                        </Typography>
                        <Typography color="text.secondary">Invite teammates to start collaborating.</Typography>
                        <Button variant="outlined" startIcon={<PersonAddAlt1Rounded />} onClick={openInvite}>
                          Invite member
                        </Button>
                      </>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              visible.map((m) => {
                const owned = ownedCounts.get(m.id) ?? 0
                const isYou = m.id === currentUserId
                const menuOpen = menuMember?.id === m.id && Boolean(menuAnchor)
                return (
                  <TableRow key={m.id} hover>
                    {isNarrow ? (
                      <TableCell component="th" scope="row">
                        <Box className="project-stack">
                          <MemberCell member={m} isYou={isYou} />
                          <Typography variant="body2" color="text.secondary" component="div">
                            <RoleText member={m} /> · {accessLabels[m.access]} · Owns {ownedLabel(owned)}
                          </Typography>
                        </Box>
                      </TableCell>
                    ) : (
                      <>
                        <TableCell component="th" scope="row">
                          <MemberCell member={m} isYou={isYou} />
                        </TableCell>
                        <TableCell>
                          <RoleText member={m} />
                        </TableCell>
                        <TableCell>{accessLabels[m.access]}</TableCell>
                        <TableCell align="right">
                          {owned}
                          <span className="visually-hidden"> {owned === 1 ? 'project' : 'projects'}</span>
                        </TableCell>
                      </>
                    )}
                    <TableCell align="right" sx={{ verticalAlign: isNarrow ? 'top' : 'middle' }}>
                      <IconButton
                        aria-label={`Actions for ${m.name}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        aria-controls={menuOpen ? 'member-actions-menu' : undefined}
                        onClick={(e) => {
                          setMenuMember(m)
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
        id="member-actions-menu"
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-label': menuMember ? `Actions for ${menuMember.name}` : 'Member actions' } }}
      >
        <MenuItem onClick={openAccess}>
          <ListItemIcon>
            <ManageAccountsRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText>Change access</ListItemText>
        </MenuItem>
        <MenuItem onClick={openRemove} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <PersonRemoveRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText>Remove</ListItemText>
        </MenuItem>
      </Menu>

      <InviteMemberDialog
        open={inviteOpen}
        sessionKey={inviteSession}
        existingEmails={team.map((m) => m.email)}
        onClose={() => setInviteOpen(false)}
        onSubmit={handleInvite}
        returnFocusTo={returnFocus}
      />

      <AccessDialog
        open={accessOpen}
        sessionKey={accessSession}
        member={accessMember}
        onClose={() => setAccessOpen(false)}
        onSubmit={handleAccess}
        returnFocusTo={returnFocus}
      />

      <ConfirmDialog
        open={removeOpen}
        title="Remove member?"
        confirmLabel="Remove member"
        onConfirm={confirmRemove}
        onClose={() => setRemoveOpen(false)}
        returnFocusTo={returnFocus}
      >
        {removing ? (
          <>
            <strong>{removing.name}</strong> will lose access to Fieldnote.
            {removingOwned > 0 && ` They own ${ownedLabel(removingOwned)}, which will keep their current owner.`}
          </>
        ) : null}
      </ConfirmDialog>
    </>
  )
}
