import { useRef, useState } from 'react'
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
  VisuallyHidden
} from '@mantine/core'
import type { Project } from './data'
import { toast } from './format'
import { DotsIcon, PlusIcon } from './icons'
import { AccessField } from './AccessField'
import { InviteMemberModal } from './InviteMemberModal'
import type { InviteInput } from './InviteMemberModal'
import { PENDING_ROLE } from './teamTypes'
import type { AccessLevel, TeamMember } from './teamTypes'

interface TeamProps {
  team: TeamMember[]
  projects: Project[]
  onChange: (team: TeamMember[]) => void
}

const ALL_ROLES = 'all'

function initialsFor(email: string): string {
  return (email.split('@')[0] ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?'
}

export function Team({ team, projects, onChange }: TeamProps) {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<string>(ALL_ROLES)

  const [inviteOpened, setInviteOpened] = useState(false)
  const [accessOpened, setAccessOpened] = useState(false)
  const [removeOpened, setRemoveOpened] = useState(false)
  const [target, setTarget] = useState<TeamMember | null>(null)
  const [access, setAccess] = useState<AccessLevel>('Viewer')
  const triggerRef = useRef<HTMLElement | null>(null)
  const inviteButtonRef = useRef<HTMLButtonElement | null>(null)

  const roleOptions = [
    { value: ALL_ROLES, label: 'All job roles' },
    ...Array.from(new Set(team.filter(member => !member.pending).map(member => member.role)))
      .sort()
      .map(value => ({ value, label: value }))
  ]

  const query = search.trim().toLowerCase()
  const visible = team.filter(member => {
    const matches =
      !query ||
      member.name.toLowerCase().includes(query) ||
      member.role.toLowerCase().includes(query) ||
      (member.email ?? '').toLowerCase().includes(query)
    return matches && (role === ALL_ROLES || member.role === role)
  })
  const filtersActive = query !== '' || role !== ALL_ROLES

  const clearFilters = () => {
    setSearch('')
    setRole(ALL_ROLES)
  }

  // The trigger may be unmounted (a removed row), so focus is restored by hand once the dialog is gone.
  const restoreFocus = () => {
    const trigger = triggerRef.current
    const focusTarget = trigger && trigger.isConnected ? trigger : inviteButtonRef.current
    focusTarget?.focus()
  }

  const openInvite = (trigger: HTMLElement) => {
    triggerRef.current = trigger
    setInviteOpened(true)
  }

  const openAccess = (member: TeamMember) => {
    triggerRef.current = document.getElementById(`actions-${member.id}`)
    setTarget(member)
    setAccess(member.access)
    setAccessOpened(true)
  }

  const openRemove = (member: TeamMember) => {
    triggerRef.current = document.getElementById(`actions-${member.id}`)
    setTarget(member)
    setRemoveOpened(true)
  }

  const send = (input: InviteInput) => {
    const invited: TeamMember = {
      id: `m${Date.now()}`,
      name: input.email,
      email: input.email,
      role: PENDING_ROLE,
      initials: initialsFor(input.email),
      access: input.access,
      pending: true
    }
    onChange([...team, invited])
    toast('Invitation sent')
    setInviteOpened(false)
  }

  const saveAccess = () => {
    if (target) {
      onChange(team.map(member => (member.id === target.id ? { ...member, access } : member)))
      toast('Access updated')
    }
    setAccessOpened(false)
  }

  const confirmRemove = () => {
    if (target) {
      onChange(team.filter(member => member.id !== target.id))
      toast('Member removed')
    }
    setRemoveOpened(false)
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1} size="h2">
            Team
          </Title>
          <Text size="sm">See who is on the team and manage their access.</Text>
        </div>
        <Button ref={inviteButtonRef} leftSection={<PlusIcon />} onClick={event => openInvite(event.currentTarget)}>
          Invite member
        </Button>
      </Group>

      <Group align="flex-end" gap="md" role="search" aria-label="Filter team members">
        <TextInput
          label="Search"
          placeholder="Search by name or job role"
          value={search}
          onChange={event => setSearch(event.currentTarget.value)}
          style={{ flex: '1 1 14rem' }}
        />
        <Select
          label="Job role"
          placeholder="Filter by job role"
          allowDeselect={false}
          data={roleOptions}
          value={role}
          onChange={value => setRole(value ?? ALL_ROLES)}
          style={{ flex: '1 1 10rem' }}
        />
      </Group>

      {visible.length === 0 ? (
        <Paper withBorder p="xl" radius="md">
          <Stack align="center" gap="sm">
            <Title order={2} size="h4">
              {filtersActive ? 'No members match your filters' : 'No team members yet'}
            </Title>
            <Text size="sm" ta="center">
              {filtersActive ? 'Try a different search term or job role.' : 'Invite your first member to get started.'}
            </Text>
            {filtersActive ? (
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={event => openInvite(event.currentTarget)}>Invite member</Button>
            )}
          </Stack>
        </Paper>
      ) : (
        <Paper withBorder radius="md">
          <Table.ScrollContainer minWidth={640} type="native" tabIndex={0} role="region" aria-label="Team members table">
            <Table verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Name</Table.Th>
                  <Table.Th scope="col">Job role</Table.Th>
                  <Table.Th scope="col">Access</Table.Th>
                  <Table.Th scope="col">Projects owned</Table.Th>
                  <Table.Th scope="col" w={1}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map(member => {
                  const owned = projects.filter(project => project.ownerId === member.id).length
                  return (
                    <Table.Tr key={member.id}>
                      <Table.Th scope="row" fw={600}>
                        <Group gap="sm" wrap="nowrap">
                          <Avatar variant="filled" color="blue.9" radius="xl" size="md" aria-hidden="true">
                            {member.initials}
                          </Avatar>
                          <span>{member.name}</span>
                          {member.pending && (
                            <Badge color="yellow.5" autoContrast>
                              Pending
                            </Badge>
                          )}
                        </Group>
                      </Table.Th>
                      <Table.Td>{member.role}</Table.Td>
                      <Table.Td>
                        <Badge color="gray.8" autoContrast>
                          {member.access}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{owned}</Table.Td>
                      <Table.Td>
                        <Menu position="bottom-end" shadow="md" width={160} withinPortal>
                          <Menu.Target>
                            <ActionIcon
                              id={`actions-${member.id}`}
                              variant="default"
                              aria-label={`Actions for ${member.name}`}
                            >
                              <DotsIcon />
                            </ActionIcon>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item onClick={() => openAccess(member)}>Change access</Menu.Item>
                            <Menu.Item c="var(--mantine-color-red-text)" onClick={() => openRemove(member)}>
                              Remove
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      </Table.Td>
                    </Table.Tr>
                  )
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}

      <InviteMemberModal
        opened={inviteOpened}
        existingEmails={team.flatMap(member => (member.email ? [member.email.toLowerCase()] : []))}
        onClose={() => setInviteOpened(false)}
        onExited={restoreFocus}
        onSend={send}
      />

      <Modal
        opened={accessOpened}
        onClose={() => setAccessOpened(false)}
        onExitTransitionEnd={restoreFocus}
        title="Change access"
        centered
        returnFocus
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <Stack gap="md">
          <Text size="sm">Choose what {target?.name} can do in Fieldnote.</Text>
          <AccessField name="change-access" value={access} onChange={setAccess} autoFocus />
          <Group justify="flex-end" mt="xs">
            <Button variant="default" onClick={() => setAccessOpened(false)}>
              Cancel
            </Button>
            <Button onClick={saveAccess}>Save access</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={removeOpened}
        onClose={() => setRemoveOpened(false)}
        onExitTransitionEnd={restoreFocus}
        title="Remove member?"
        centered
        returnFocus
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <Text size="sm">{target?.name} will lose access to Fieldnote. This cannot be undone.</Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" data-autofocus onClick={() => setRemoveOpened(false)}>
            Cancel
          </Button>
          <Button color="red.9" onClick={confirmRemove}>
            Remove member
          </Button>
        </Group>
      </Modal>
    </Stack>
  )
}
