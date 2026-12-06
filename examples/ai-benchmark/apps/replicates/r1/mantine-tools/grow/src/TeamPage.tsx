import { useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Paper,
  Radio,
  Select,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import type { Member, Project } from './data'
import { useDensity } from './density'
import classes from './App.module.css'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export interface TeamMember extends Member {
  access: AccessLevel
  pending: boolean
}

interface Props {
  team: TeamMember[]
  setTeam: Dispatch<SetStateAction<TeamMember[]>>
  projects: Project[]
}

const accessOptions: { value: AccessLevel; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' }
]

function isAccess(value: string): value is AccessLevel {
  return value === 'admin' || value === 'editor' || value === 'viewer'
}

const accessLabel = (a: AccessLevel): string => accessOptions.find((o) => o.value === a)?.label ?? a

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Dialog = { kind: 'access' | 'remove'; member: TeamMember } | null

export function TeamPage({ team, setTeam, projects }: Props) {
  const { gap, rowSpacing } = useDensity()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<string>('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialog, setDialog] = useState<Dialog>(null)
  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const returnRef = useRef<HTMLElement | null>(null)

  const roleOptions = useMemo(() => {
    const roles = Array.from(new Set(team.filter((m) => !m.pending).map((m) => m.role))).sort()
    return [{ value: 'all', label: 'All roles' }, ...roles.map((r) => ({ value: r, label: r }))]
  }, [team])

  const ownedCount = (id: string) => projects.filter((p) => p.ownerId === id).length

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team
      .filter((m) => (role === 'all' ? true : m.role === role))
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q))
  }, [team, query, role])

  const filtersActive = query !== '' || role !== 'all'
  const clearFilters = () => {
    setQuery('')
    setRole('all')
  }

  const restoreFocus = () => {
    const el = returnRef.current
    if (el && el.isConnected) el.focus()
    else inviteButtonRef.current?.focus()
  }

  const openInvite = () => {
    returnRef.current = inviteButtonRef.current
    setInviteOpen(true)
  }
  const openDialog = (kind: 'access' | 'remove', member: TeamMember, trigger: HTMLElement | null) => {
    returnRef.current = trigger
    setDialog({ kind, member })
    setDialogOpen(true)
  }

  const invite = (email: string, access: AccessLevel) => {
    const local = email.split('@')[0] ?? email
    const added: TeamMember = {
      id: crypto.randomUUID(),
      name: email,
      role: 'Pending invite',
      initials: local.slice(0, 2).toUpperCase(),
      access,
      pending: true
    }
    setTeam((list) => [...list, added])
    setInviteOpen(false)
    notifications.show({ title: 'Invitation sent', message: email })
  }

  const changeAccess = (id: string, access: AccessLevel) => {
    setTeam((list) => list.map((m) => (m.id === id ? { ...m, access } : m)))
    setDialogOpen(false)
    notifications.show({ title: 'Access updated', message: accessLabel(access) })
  }

  const remove = (member: TeamMember) => {
    setTeam((list) => list.filter((m) => m.id !== member.id))
    setDialogOpen(false)
    notifications.show({ title: 'Member removed', message: member.name })
  }

  return (
    <Stack gap={gap}>
      <Group justify="space-between" align="flex-end">
        <Title order={1} size="h2">
          Team
        </Title>
        <Button ref={inviteButtonRef} onClick={openInvite}>
          Invite member
        </Button>
      </Group>

      <div className={classes.filtersTwo} role="search" aria-label="Filter team members">
        <TextInput
          aria-label="Search team members"
          placeholder="Search by name or role"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <Select
          aria-label="Filter by job role"
          data={roleOptions}
          value={role}
          onChange={(v) => setRole(v ?? 'all')}
          allowDeselect={false}
        />
      </div>

      {visible.length === 0 ? (
        <Paper withBorder p="xl" component="section" aria-label="No results">
          <Stack align="center" gap="sm">
            <Title order={2} size="h4">
              No members found
            </Title>
            <Text size="sm" ta="center">
              {filtersActive ? 'No members match your search or filter.' : 'There are no team members yet.'}
            </Text>
            {filtersActive && (
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </Stack>
        </Paper>
      ) : (
        <Paper withBorder>
          <Table verticalSpacing={rowSpacing} horizontalSpacing="sm" highlightOnHover layout="fixed">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Member</Table.Th>
                <Table.Th visibleFrom="sm">Job role</Table.Th>
                <Table.Th visibleFrom="sm" w={110}>
                  Access
                </Table.Th>
                <Table.Th w={90}>Projects</Table.Th>
                <Table.Th w={52}>
                  <span className="mantine-visually-hidden">Actions</span>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((m) => (
                <MemberRow key={m.id} member={m} owned={ownedCount(m.id)} onAction={openDialog} />
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      <Modal
        opened={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onExitTransitionEnd={restoreFocus}
        returnFocus={false}
        title="Invite member"
        centered
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <InviteForm onCancel={() => setInviteOpen(false)} onSubmit={invite} />
      </Modal>

      <Modal
        opened={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onExitTransitionEnd={restoreFocus}
        returnFocus={false}
        title={dialog?.kind === 'remove' ? 'Remove member' : 'Change access'}
        centered
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        {dialog?.kind === 'access' && (
          <AccessForm
            key={dialog.member.id}
            member={dialog.member}
            onCancel={() => setDialogOpen(false)}
            onSubmit={(a) => changeAccess(dialog.member.id, a)}
          />
        )}
        {dialog?.kind === 'remove' && (
          <>
            <Text size="sm">
              Remove <strong>{dialog.member.name}</strong> from the team? They will lose access.
            </Text>
            <Group justify="flex-end" mt="lg">
              <Button variant="default" onClick={() => setDialogOpen(false)} data-autofocus>
                Cancel
              </Button>
              <Button color="red.9" onClick={() => remove(dialog.member)}>
                Remove
              </Button>
            </Group>
          </>
        )}
      </Modal>
    </Stack>
  )
}

interface RowProps {
  member: TeamMember
  owned: number
  onAction: (kind: 'access' | 'remove', m: TeamMember, trigger: HTMLElement | null) => void
}

function MemberRow({ member: m, owned, onAction }: RowProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  return (
    <Table.Tr>
      <Table.Td>
        <Group gap="sm" wrap="nowrap">
          <Avatar color="#1864ab" variant="filled" autoContrast={false} aria-hidden="true">
            {m.initials}
          </Avatar>
          <div className={classes.minw}>
            <Group gap="xs" wrap="wrap">
              <Text size="sm" fw={500} c="var(--mantine-color-bright)" className={classes.wrapAnywhere}>
                {m.name}
              </Text>
              {m.pending && (
                <Badge color="#495057" variant="filled" autoContrast={false}>
                  Pending
                </Badge>
              )}
            </Group>
            <Text size="xs" hiddenFrom="sm">
              {m.role} · {accessLabel(m.access)}
            </Text>
          </div>
        </Group>
      </Table.Td>
      <Table.Td visibleFrom="sm">
        <Text size="sm">{m.role}</Text>
      </Table.Td>
      <Table.Td visibleFrom="sm">
        <Text size="sm">{accessLabel(m.access)}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm">{owned}</Text>
      </Table.Td>
      <Table.Td>
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <ActionIcon ref={triggerRef} variant="default" aria-label={`Actions for ${m.name}`}>
              <span aria-hidden="true">⋯</span>
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item onClick={() => onAction('access', m, triggerRef.current)}>Change access</Menu.Item>
            <Menu.Item className={classes.danger} onClick={() => onAction('remove', m, triggerRef.current)}>
              Remove
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Table.Td>
    </Table.Tr>
  )
}

function AccessRadios({ value, onChange }: { value: AccessLevel; onChange: (a: AccessLevel) => void }) {
  return (
    <Radio.Group
      label="Access level"
      value={value}
      onChange={(v) => {
        if (isAccess(v)) onChange(v)
      }}
    >
      <Group mt="xs">
        {accessOptions.map((o) => (
          <Radio key={o.value} value={o.value} label={o.label} />
        ))}
      </Group>
    </Radio.Group>
  )
}

function AccessForm({
  member,
  onCancel,
  onSubmit
}: {
  member: TeamMember
  onCancel: () => void
  onSubmit: (a: AccessLevel) => void
}) {
  const [access, setAccess] = useState<AccessLevel>(member.access)
  const handle = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onSubmit(access)
  }
  return (
    <form onSubmit={handle} aria-label="Change access">
      <Stack gap="sm">
        <Text size="sm">
          Choose what <strong>{member.name}</strong> can do.
        </Text>
        <AccessRadios value={access} onChange={setAccess} />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save access</Button>
        </Group>
      </Stack>
    </form>
  )
}

function InviteForm({
  onCancel,
  onSubmit
}: {
  onCancel: () => void
  onSubmit: (email: string, access: AccessLevel, message: string) => void
}) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  const handle = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = email.trim()
    if (!value) return setError('Email is required')
    if (!emailPattern.test(value)) return setError('Enter a valid email address')
    setError(undefined)
    onSubmit(value, access, message.trim())
  }

  return (
    <form onSubmit={handle} noValidate aria-label="Invite member">
      <Stack gap="sm">
        <TextInput
          label="Email"
          type="email"
          placeholder="name@example.com"
          withAsterisk
          data-autofocus
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          error={error}
        />
        <AccessRadios value={access} onChange={setAccess} />
        <Textarea
          label="Message"
          placeholder="Add a personal note"
          autosize
          minRows={3}
          maxRows={6}
          value={message}
          onChange={(e) => setMessage(e.currentTarget.value)}
        />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Send invitation</Button>
        </Group>
      </Stack>
    </form>
  )
}
