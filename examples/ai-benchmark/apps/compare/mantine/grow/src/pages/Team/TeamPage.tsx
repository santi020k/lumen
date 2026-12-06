import {
  ActionIcon,
  Badge,
  Button,
  EmptyState,
  Group,
  Menu,
  Modal,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  VisuallyHidden
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { type Dispatch, type SetStateAction, useMemo, useRef, useState } from 'react'
import { type Project, members as seedMembers } from '../../data'
import {
  IconDots,
  IconFilterOff,
  IconSearch,
  IconShield,
  IconTrash,
  IconUserPlus,
  IconUsers
} from '../../components/icons'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { MemberAvatar } from '../../components/shared'
import { ACCESS_LABELS } from '../../lib/format'
import type { AccessLevel, TeamMember } from '../../types'
import { AccessForm, type InviteDraft, InviteForm } from './TeamForms'
import classes from './TeamPage.module.css'

const ALL_ROLES = 'all'

const ROLE_FILTER_OPTIONS = [
  { value: ALL_ROLES, label: 'All roles' },
  ...Array.from(new Set(seedMembers.map((member) => member.role)))
    .sort((a, b) => a.localeCompare(b))
    .map((role) => ({ value: role, label: role }))
]

/** Where focus goes after a dialog closes. */
type FocusTarget = { kind: 'invite' } | { kind: 'row'; id: string }

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** "jo.smith@example.com" → "JS"; "kim@example.com" → "KI". */
function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? email
  const parts = local.split(/[._+-]+/).filter((part) => part.length > 0)
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)
  return letters.toUpperCase() || '?'
}

function projectCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'project' : 'projects'}`
}

interface TeamPageProps {
  team: TeamMember[]
  setTeam: Dispatch<SetStateAction<TeamMember[]>>
  projects: Project[]
}

export function TeamPage({ team, setTeam, projects }: TeamPageProps) {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)

  const [inviteOpened, setInviteOpened] = useState(false)
  const [accessOpened, setAccessOpened] = useState(false)
  const [changing, setChanging] = useState<TeamMember | null>(null)
  const [removeOpened, setRemoveOpened] = useState(false)
  const [removing, setRemoving] = useState<TeamMember | null>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const focusTargetRef = useRef<FocusTarget>({ kind: 'invite' })

  const filtersActive = search.trim().length > 0 || roleFilter !== ALL_ROLES

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const existingEmails = useMemo(
    () => new Set(team.flatMap((member) => (member.email ? [member.email.toLowerCase()] : []))),
    [team]
  )

  const visibleMembers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return team
      .filter((member) => roleFilter === ALL_ROLES || member.role === roleFilter)
      .filter((member) => {
        if (!query) return true
        return [member.name, member.role, member.email ?? ''].some((text) => text.toLowerCase().includes(query))
      })
  }, [team, search, roleFilter])

  const restoreFocus = () => {
    const target = focusTargetRef.current
    requestAnimationFrame(() => {
      if (target.kind === 'row') {
        const candidates = document.querySelectorAll<HTMLElement>(`[data-member-actions="${target.id}"]`)
        const visible = Array.from(candidates).find((element) => element.offsetParent !== null)
        if (visible) {
          visible.focus()
          return
        }
      }
      inviteButtonRef.current?.focus()
    })
  }

  const openInvite = () => {
    focusTargetRef.current = { kind: 'invite' }
    setInviteOpened(true)
  }

  const openAccess = (member: TeamMember) => {
    focusTargetRef.current = { kind: 'row', id: member.id }
    setChanging(member)
    setAccessOpened(true)
  }

  const openRemove = (member: TeamMember) => {
    focusTargetRef.current = { kind: 'row', id: member.id }
    setRemoving(member)
    setRemoveOpened(true)
  }

  const handleInvite = (draft: InviteDraft) => {
    setTeam((current) => [
      ...current,
      {
        id: createId(),
        name: draft.email,
        email: draft.email,
        role: '',
        initials: initialsFromEmail(draft.email),
        access: draft.access,
        status: 'pending'
      }
    ])
    notifications.show({ title: 'Invitation sent', message: `${draft.email} was invited as ${ACCESS_LABELS[draft.access]}.` })
    setInviteOpened(false)
  }

  const handleAccessChange = (access: AccessLevel) => {
    if (!changing) return
    const id = changing.id
    setTeam((current) => current.map((member) => (member.id === id ? { ...member, access } : member)))
    notifications.show({ title: 'Access updated', message: `${changing.name} is now ${ACCESS_LABELS[access]}.` })
    setAccessOpened(false)
  }

  const handleRemove = () => {
    if (!removing) return
    const id = removing.id
    setTeam((current) => current.filter((member) => member.id !== id))
    focusTargetRef.current = { kind: 'invite' }
    notifications.show({ title: 'Member removed', message: removing.name })
    setRemoveOpened(false)
  }

  const clearFilters = () => {
    setSearch('')
    setRoleFilter(ALL_ROLES)
    searchRef.current?.focus()
  }

  const renderActions = (member: TeamMember) => (
    <Menu position="bottom-end" width={180}>
      <Menu.Target>
        <ActionIcon variant="default" aria-label={`Actions for ${member.name}`} data-member-actions={member.id}>
          <IconDots size={16} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconShield size={16} />} onClick={() => openAccess(member)}>
          Change access
        </Menu.Item>
        <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={() => openRemove(member)}>
          Remove
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )

  const renderIdentity = (member: TeamMember, nameElement: 'span' | 'h2') => (
    <Group gap="sm" wrap="nowrap" className={classes.memberCell}>
      <MemberAvatar member={member} />
      <Stack gap={4} className={classes.cardMain}>
        <Text component={nameElement} size="sm" fw={600} c="var(--mantine-color-bright)" truncate>
          {member.name}
        </Text>
        {member.status === 'pending' && (
          <Group gap="sm">
            <Badge variant="dot" color="yellow" size="sm">
              Pending
            </Badge>
          </Group>
        )}
      </Stack>
    </Group>
  )

  const roleText = (member: TeamMember) => member.role || 'Not set yet'

  const resultsSummary = filtersActive
    ? `Showing ${visibleMembers.length} of ${team.length} members`
    : `${team.length} ${team.length === 1 ? 'member' : 'members'}`

  return (
    <>
      <PageHeader
        title="Team"
        description="See who works in the workspace, invite people and manage their access."
        actions={
          <Button ref={inviteButtonRef} leftSection={<IconUserPlus size={18} />} onClick={openInvite}>
            Invite member
          </Button>
        }
      />

      <div className={classes.toolbar} role="search" aria-label="Filter members">
        <TextInput
          ref={searchRef}
          type="search"
          aria-label="Search members"
          placeholder="Search by name, role or email"
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        <Select
          aria-label="Filter by job role"
          placeholder="Job role"
          data={ROLE_FILTER_OPTIONS}
          allowDeselect={false}
          value={roleFilter}
          onChange={(value) => setRoleFilter(value ?? ALL_ROLES)}
        />
      </div>

      <Text size="sm" mb="sm" aria-live="polite" role="status">
        {resultsSummary}
      </Text>

      {visibleMembers.length === 0 ? (
        <Paper withBorder p="xl">
          {filtersActive ? (
            <EmptyState
              icon={<IconFilterOff size={24} />}
              withIndicatorBackground
              title="No members match your filters"
              description="Try another search term or job role, or clear the filters to see everyone."
            >
              <EmptyState.Actions>
                <Button variant="default" onClick={clearFilters}>
                  Clear filters
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          ) : (
            <EmptyState
              icon={<IconUsers size={24} />}
              withIndicatorBackground
              title="No members yet"
              description="Invite people to start working on projects together."
            />
          )}
        </Paper>
      ) : (
        <>
          <Paper withBorder visibleFrom="md" className={classes.tablePaper}>
            <Table.ScrollContainer minWidth={600}>
              <Table highlightOnHover aria-label="Team members">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th scope="col">Name</Table.Th>
                    <Table.Th scope="col">Job role</Table.Th>
                    <Table.Th scope="col">Access</Table.Th>
                    <Table.Th scope="col" className={classes.number}>
                      Projects owned
                    </Table.Th>
                    <Table.Th scope="col">
                      <VisuallyHidden>Actions</VisuallyHidden>
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {visibleMembers.map((member) => (
                    <Table.Tr key={member.id}>
                      <Table.Th scope="row" fw="normal">
                        {renderIdentity(member, 'span')}
                      </Table.Th>
                      <Table.Td>{roleText(member)}</Table.Td>
                      <Table.Td>{ACCESS_LABELS[member.access]}</Table.Td>
                      <Table.Td className={classes.number}>{ownedCounts.get(member.id) ?? 0}</Table.Td>
                      <Table.Td className={classes.actionsCell}>{renderActions(member)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>

          <Stack component="ul" gap="sm" hiddenFrom="md" className={classes.cardList} aria-label="Team members">
            {visibleMembers.map((member) => (
              <Paper component="li" withBorder p="md" key={member.id}>
                <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                  <div className={classes.cardMain}>{renderIdentity(member, 'h2')}</div>
                  {renderActions(member)}
                </Group>
                <dl className={classes.cardDetails}>
                  <div>
                    <Text component="dt" size="xs">
                      Job role
                    </Text>
                    <Text component="dd" size="sm">
                      {roleText(member)}
                    </Text>
                  </div>
                  <div>
                    <Text component="dt" size="xs">
                      Access
                    </Text>
                    <Text component="dd" size="sm">
                      {ACCESS_LABELS[member.access]}
                    </Text>
                  </div>
                  <div>
                    <Text component="dt" size="xs">
                      Projects owned
                    </Text>
                    <Text component="dd" size="sm">
                      {projectCountLabel(ownedCounts.get(member.id) ?? 0)}
                    </Text>
                  </div>
                </dl>
              </Paper>
            ))}
          </Stack>
        </>
      )}

      <Modal
        opened={inviteOpened}
        onClose={() => setInviteOpened(false)}
        title="Invite member"
        closeOnClickOutside={false}
        returnFocus={false}
        onExitTransitionEnd={restoreFocus}
      >
        <InviteForm
          existingEmails={existingEmails}
          onSubmit={handleInvite}
          onCancel={() => setInviteOpened(false)}
        />
      </Modal>

      <Modal
        opened={accessOpened}
        onClose={() => setAccessOpened(false)}
        title="Change access"
        closeOnClickOutside={false}
        returnFocus={false}
        onExitTransitionEnd={() => {
          setChanging(null)
          restoreFocus()
        }}
      >
        <Text size="sm" mb="md">
          Choose what <strong>{changing?.name}</strong> can do in Fieldnote.
        </Text>
        {changing && (
          <AccessForm
            key={changing.id}
            access={changing.access}
            onSubmit={handleAccessChange}
            onCancel={() => setAccessOpened(false)}
          />
        )}
      </Modal>

      <Modal
        opened={removeOpened}
        onClose={() => setRemoveOpened(false)}
        title="Remove member"
        returnFocus={false}
        onExitTransitionEnd={() => {
          setRemoving(null)
          restoreFocus()
        }}
      >
        <Text size="sm">
          Remove <strong>{removing?.name}</strong> from the workspace? They will lose access to every project. You
          can invite them again later.
        </Text>
        <Group justify="flex-end" gap="sm" mt="lg">
          <Button variant="default" onClick={() => setRemoveOpened(false)} data-autofocus>
            Cancel
          </Button>
          <Button color="red.9" onClick={handleRemove}>
            Remove member
          </Button>
        </Group>
      </Modal>
    </>
  )
}
