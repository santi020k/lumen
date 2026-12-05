import { useMemo, useRef, useState } from 'react'
import {
  Avatar,
  Badge,
  Box,
  Button,
  EmptyState,
  Flex,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import type { Project } from '../data'
import { AccessModal } from '../components/AccessModal'
import { InviteModal } from '../components/InviteModal'
import type { InviteValues } from '../components/InviteModal'
import { MemberMenu } from '../components/MemberMenu'
import { PageHeader } from '../components/PageHeader'
import { useSpacing } from '../density'
import { PlusIcon, SearchIcon, UsersIcon } from '../icons'
import { initialsFromEmail } from '../team'
import type { Access, TeamMember } from '../team'

interface TeamProps {
  team: TeamMember[]
  projects: Project[]
  focusHeading: boolean
  onInvite: (member: TeamMember) => void
  onChangeAccess: (id: string, access: Access) => void
  onRemove: (id: string) => void
}

function MemberName({ member }: { member: TeamMember }) {
  return (
    <Group gap="sm" wrap="nowrap">
      <Avatar color="indigo.8" variant="filled" autoContrast aria-hidden="true">
        {member.initials}
      </Avatar>
      <Box className="shrinkable">
        <Text fw={500} c="var(--mantine-color-bright)" truncate>
          {member.name}
        </Text>
        {member.pending && (
          <Badge variant="default" size="sm">
            Pending
          </Badge>
        )}
      </Box>
    </Group>
  )
}

export function Team({ team, projects, focusHeading, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const space = useSpacing()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<string | null>(null)

  const [inviteOpened, setInviteOpened] = useState(false)
  const [accessOpened, setAccessOpened] = useState(false)
  const [changing, setChanging] = useState<TeamMember | null>(null)
  const [removeOpened, setRemoveOpened] = useState(false)
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const returnFocusTo = useRef<HTMLElement | null>(null)

  const roleOptions = useMemo(() => [...new Set(team.filter((m) => !m.pending).map((m) => m.role))].sort(), [team])
  const countFor = (id: string): number => projects.filter((p) => p.ownerId === id).length

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return team
      .filter((m) => (role ? m.role === role : true))
      .filter((m) => (needle ? `${m.name} ${m.email ?? ''}`.toLowerCase().includes(needle) : true))
  }, [team, query, role])

  const clearFilters = () => {
    setQuery('')
    setRole(null)
  }

  const restoreFocus = () => {
    const target = returnFocusTo.current
    if (target?.isConnected) target.focus()
    else document.querySelector<HTMLElement>('[data-page-title]')?.focus()
  }

  const openInvite = (trigger: HTMLElement | null) => {
    returnFocusTo.current = trigger
    setInviteOpened(true)
  }
  const openAccess = (member: TeamMember, trigger: HTMLElement | null) => {
    returnFocusTo.current = trigger
    setChanging(member)
    setAccessOpened(true)
  }
  const openRemove = (member: TeamMember, trigger: HTMLElement | null) => {
    returnFocusTo.current = trigger
    setRemoving(member)
    setRemoveOpened(true)
  }

  const handleInvite = (values: InviteValues) => {
    onInvite({
      id: crypto.randomUUID(),
      name: values.email,
      email: values.email.toLowerCase(),
      role: '—',
      initials: initialsFromEmail(values.email),
      access: values.access,
      pending: true
    })
    notifications.show({ title: 'Invitation sent', message: values.email })
    setInviteOpened(false)
  }

  const handleAccess = (access: Access) => {
    if (changing) {
      onChangeAccess(changing.id, access)
      notifications.show({ title: 'Access updated', message: `${changing.name}: ${access}` })
    }
    setAccessOpened(false)
  }

  const confirmRemove = () => {
    if (removing) {
      onRemove(removing.id)
      notifications.show({ title: 'Member removed', message: removing.name })
    }
    setRemoveOpened(false)
  }

  return (
    <Stack gap={space.section}>
      <Group justify="space-between" align="flex-end" gap="md">
        <PageHeader title="Team" description="See who is on the team and manage their access." focusOnMount={focusHeading} />
        <Button leftSection={<PlusIcon size={16} />} onClick={(e) => openInvite(e.currentTarget)}>
          Invite member
        </Button>
      </Group>

      <Flex gap="sm" wrap="wrap" role="search" aria-label="Filter team members">
        <TextInput
          className="toolbar-search"
          aria-label="Search team members"
          placeholder="Search by name or email"
          leftSection={<SearchIcon size={16} />}
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <Select
          className="toolbar-select"
          aria-label="Filter by job role"
          placeholder="All job roles"
          data={roleOptions}
          clearable
          value={role}
          onChange={setRole}
        />
      </Flex>

      {visible.length === 0 ? (
        <Paper withBorder p="xl">
          <EmptyState icon={<UsersIcon size={28} />} title="No members match" description="Try a different search or job role.">
            <EmptyState.Actions>
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Paper>
      ) : (
        <>
          <Paper withBorder visibleFrom="sm">
            <Table verticalSpacing={space.row} highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Name</Table.Th>
                  <Table.Th scope="col">Job role</Table.Th>
                  <Table.Th scope="col">Access</Table.Th>
                  <Table.Th scope="col">Projects owned</Table.Th>
                  <Table.Th scope="col">
                    <Text component="span" size="sm" fw={700} style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>
                      Actions
                    </Text>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map((m) => (
                  <Table.Tr key={m.id}>
                    <Table.Th scope="row" fw={500}>
                      <MemberName member={m} />
                    </Table.Th>
                    <Table.Td>{m.role}</Table.Td>
                    <Table.Td>{m.access}</Table.Td>
                    <Table.Td>{countFor(m.id)}</Table.Td>
                    <Table.Td>
                      <MemberMenu member={m} onChangeAccess={openAccess} onRemove={openRemove} />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <Stack component="ul" className="plain-list" gap="sm" hiddenFrom="sm">
            {visible.map((m) => (
              <li key={m.id}>
                <Paper withBorder p="md">
                  <Group justify="space-between" wrap="nowrap" align="flex-start" gap="xs">
                    <Box className="shrinkable">
                      <MemberName member={m} />
                    </Box>
                    <MemberMenu member={m} onChangeAccess={openAccess} onRemove={openRemove} />
                  </Group>
                  <Text size="sm" mt="sm">
                    {m.role} · {m.access} · {countFor(m.id)} {countFor(m.id) === 1 ? 'project' : 'projects'}
                  </Text>
                </Paper>
              </li>
            ))}
          </Stack>
        </>
      )}

      <InviteModal
        opened={inviteOpened}
        existingEmails={team.map((m) => m.email).filter((e): e is string => e !== undefined)}
        onClose={() => setInviteOpened(false)}
        onExitTransitionEnd={restoreFocus}
        onSubmit={handleInvite}
      />

      <AccessModal
        opened={accessOpened}
        member={changing}
        onClose={() => setAccessOpened(false)}
        onExitTransitionEnd={() => {
          setChanging(null)
          restoreFocus()
        }}
        onSubmit={handleAccess}
      />

      <Modal
        opened={removeOpened}
        onClose={() => setRemoveOpened(false)}
        onExitTransitionEnd={() => {
          setRemoving(null)
          restoreFocus()
        }}
        title="Remove member?"
        returnFocus={false}
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
        centered
      >
        <Text size="sm">“{removing?.name}” will lose access to Fieldnote. This cannot be undone.</Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setRemoveOpened(false)} data-autofocus>
            Cancel
          </Button>
          <Button color="red.8" onClick={confirmRemove}>
            Remove member
          </Button>
        </Group>
      </Modal>
    </Stack>
  )
}
