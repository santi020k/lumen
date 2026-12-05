import { Box, Button, EmptyState, Modal, Paper, Stack, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import type { Project } from '../../data'
import { IconFilterOff, IconUserPlus } from '../../icons'
import { showToast } from '../../toast'
import { accessLabel, type AccessLevel, type TeamMember } from '../../types'
import { ChangeAccessDialog } from './ChangeAccessDialog'
import { InviteForm } from './InviteForm/InviteForm'
import type { InviteFormValues } from './InviteForm/validation'
import { MemberCards } from './MemberCards'
import { MembersTable } from './MembersTable'
import { RemoveMemberDialog } from './RemoveMemberDialog'
import { ALL_ROLES, TeamToolbar } from './TeamToolbar'

interface TeamPageProps {
  team: TeamMember[]
  projects: Project[]
  onTeamChange: Dispatch<SetStateAction<TeamMember[]>>
}

export function TeamPage({ team, projects, onTeamChange }: TeamPageProps) {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState(ALL_ROLES)

  // A new key on every opening remounts the form, so each opening starts from empty values.
  const [inviteKey, setInviteKey] = useState(0)
  const [inviteOpened, setInviteOpened] = useState(false)
  const [changing, setChanging] = useState<TeamMember | null>(null)
  const [changeOpened, setChangeOpened] = useState(false)
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const [removeOpened, setRemoveOpened] = useState(false)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const isPhone = useMediaQuery('(max-width: 48em)')

  const ownedCounts: Record<string, number> = {}
  for (const project of projects) ownedCounts[project.ownerId] = (ownedCounts[project.ownerId] ?? 0) + 1

  const roles = [...new Set(team.flatMap((member) => (member.role ? [member.role] : [])))].sort()
  // A filter on a role whose last member was removed falls back to every role.
  const activeRole = role === ALL_ROLES || roles.includes(role) ? role : ALL_ROLES

  const query = search.trim().toLowerCase()
  const visible = team
    .filter((member) => activeRole === ALL_ROLES || member.role === activeRole)
    .filter(
      (member) => !query || member.name.toLowerCase().includes(query) || member.email.toLowerCase().includes(query)
    )

  const hasFilters = query !== '' || activeRole !== ALL_ROLES

  // Dialogs return focus by hand: the row menu item that opened them is gone by the time they close.
  const restoreFocus = () => {
    const target = returnFocusRef.current
    if (target?.isConnected) target.focus()
    else inviteButtonRef.current?.focus()
    returnFocusRef.current = null
  }

  const openInvite = (trigger: HTMLElement) => {
    returnFocusRef.current = trigger
    setInviteKey((current) => current + 1)
    setInviteOpened(true)
  }

  const openChangeAccess = (member: TeamMember, trigger: HTMLElement | null) => {
    returnFocusRef.current = trigger
    setChanging(member)
    setChangeOpened(true)
  }

  const openRemove = (member: TeamMember, trigger: HTMLElement | null) => {
    returnFocusRef.current = trigger
    setRemoving(member)
    setRemoveOpened(true)
  }

  const handleInvite = (values: InviteFormValues) => {
    onTeamChange((current) => [
      ...current,
      {
        id: `m-${Date.now().toString(36)}`,
        name: values.email,
        role: null,
        email: values.email,
        access: values.access,
        status: 'pending'
      }
    ])
    showToast('Invitation sent', `${values.email} is invited as ${accessLabel(values.access)}.`)
    setInviteOpened(false)
  }

  const handleChangeAccess = (access: AccessLevel) => {
    if (changing) {
      onTeamChange((current) => current.map((member) => (member.id === changing.id ? { ...member, access } : member)))
      showToast('Access updated', `${changing.name} is now ${accessLabel(access)}.`)
    }
    setChangeOpened(false)
  }

  const handleRemove = () => {
    if (removing) {
      onTeamChange((current) => current.filter((member) => member.id !== removing.id))
      showToast('Member removed', `${removing.name} is no longer on the team.`)
    }
    setRemoveOpened(false)
  }

  const clearFilters = () => {
    setSearch('')
    setRole(ALL_ROLES)
    searchRef.current?.focus()
  }

  const actions = { onChangeAccess: openChangeAccess, onRemove: openRemove }

  return (
    <Stack gap="md">
      <PageHeader
        title="Team"
        description="See who works on what, invite people and manage their access."
        action={
          <Button
            ref={inviteButtonRef}
            leftSection={<IconUserPlus size={18} />}
            onClick={(event) => openInvite(event.currentTarget)}
          >
            Invite member
          </Button>
        }
      />

      <TeamToolbar
        search={search}
        onSearchChange={setSearch}
        role={activeRole}
        onRoleChange={setRole}
        roles={roles}
        searchRef={searchRef}
      />

      <Text size="sm" aria-live="polite">
        {hasFilters
          ? `Showing ${visible.length} of ${team.length} members`
          : `${team.length} ${team.length === 1 ? 'member' : 'members'}`}
      </Text>

      {visible.length === 0 ? (
        <Paper withBorder p="xl">
          {team.length === 0 ? (
            <EmptyState withIndicatorBackground>
              <EmptyState.Indicator>
                <IconUserPlus />
              </EmptyState.Indicator>
              <EmptyState.Title order={2}>No members yet</EmptyState.Title>
              <EmptyState.Description>Invite people to share projects with them.</EmptyState.Description>
              <EmptyState.Actions>
                <Button variant="default" onClick={(event) => openInvite(event.currentTarget)}>
                  Invite a member
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          ) : (
            <EmptyState withIndicatorBackground>
              <EmptyState.Indicator>
                <IconFilterOff />
              </EmptyState.Indicator>
              <EmptyState.Title order={2}>No members match</EmptyState.Title>
              <EmptyState.Description>Try another search term or job role, or clear the filters.</EmptyState.Description>
              <EmptyState.Actions>
                <Button variant="default" onClick={clearFilters}>
                  Clear filters
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          )}
        </Paper>
      ) : (
        <>
          <Box visibleFrom="md">
            <MembersTable members={visible} ownedCounts={ownedCounts} {...actions} />
          </Box>
          <Box hiddenFrom="md">
            <MemberCards members={visible} ownedCounts={ownedCounts} {...actions} />
          </Box>
        </>
      )}

      <Modal
        opened={inviteOpened}
        onClose={() => setInviteOpened(false)}
        onExitTransitionEnd={restoreFocus}
        title="Invite member"
        fullScreen={isPhone}
        closeOnClickOutside={false}
        returnFocus={false}
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <InviteForm
          key={inviteKey}
          takenEmails={team.map((member) => member.email.toLowerCase())}
          onSubmit={handleInvite}
          onCancel={() => setInviteOpened(false)}
        />
      </Modal>

      <ChangeAccessDialog
        member={changing}
        opened={changeOpened}
        onSave={handleChangeAccess}
        onClose={() => setChangeOpened(false)}
        onExitTransitionEnd={() => {
          setChanging(null)
          restoreFocus()
        }}
      />

      <RemoveMemberDialog
        member={removing}
        opened={removeOpened}
        onConfirm={handleRemove}
        onClose={() => setRemoveOpened(false)}
        onExitTransitionEnd={() => {
          setRemoving(null)
          restoreFocus()
        }}
      />
    </Stack>
  )
}
