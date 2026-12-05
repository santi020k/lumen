import { useMemo, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { App as AntApp, Avatar, Badge, Button, Dropdown, Empty, Flex, Input, Select, Table, Typography, theme } from 'antd'
import type { TableProps } from 'antd'
import type { Member, Project } from '../data'
import { useMediaQuery } from '../lib'
import { InviteModal } from '../components/InviteModal'
import type { InviteFormValues } from '../components/InviteModal'
import { AccessModal } from '../components/AccessModal'

export type AccessLevel = 'Admin' | 'Editor' | 'Viewer'

export interface TeamMember {
  id: string
  name: string
  /** Job role; empty for invited people who have not joined yet. */
  role: string
  initials: string
  access: AccessLevel
  pending: boolean
  email?: string
}

export const seedTeam = (list: Member[]): TeamMember[] =>
  list.map((m, i) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    initials: m.initials,
    access: i === 0 ? 'Admin' : i < 4 ? 'Editor' : 'Viewer',
    pending: false
  }))

interface TeamProps {
  team: TeamMember[]
  setTeam: Dispatch<SetStateAction<TeamMember[]>>
  projects: Project[]
}

const INVITE_BUTTON_ID = 'invite-member-button'
const focusById = (id: string) => window.setTimeout(() => document.getElementById(id)?.focus(), 0)

const nameFromEmail = (email: string): string =>
  (email.split('@')[0] ?? '')
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

export function Team({ team, setTeam, projects }: TeamProps) {
  const { message, modal } = AntApp.useApp()
  const { token } = theme.useToken()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')

  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)

  const roleOptions = useMemo(() => {
    const roles = Array.from(new Set(team.map((m) => m.role).filter((r) => r !== ''))).sort()
    return [{ value: 'all', label: 'All job roles' }, ...roles.map((r) => ({ value: r, label: r }))]
  }, [team])

  const ownedCount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const filtersActive = query.trim() !== '' || role !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team.filter((m) => {
      if (role !== 'all' && m.role !== role) return false
      if (!q) return true
      return [m.name, m.role, m.email ?? ''].some((text) => text.toLowerCase().includes(q))
    })
  }, [team, query, role])

  const clearFilters = () => {
    setQuery('')
    setRole('all')
  }

  const invite = (values: InviteFormValues) => {
    const email = values.email.trim()
    const name = nameFromEmail(email) || email
    setTeam((list) => [
      ...list,
      { id: `t${Date.now()}`, name, role: '', initials: initialsOf(name) || '?', access: values.access, pending: true, email }
    ])
    void message.success('Invitation sent')
    setInviteOpen(false)
  }

  const openAccess = (member: TeamMember) => {
    setAccessTarget(member)
    setAccessOpen(true)
  }

  const changeAccess = (access: AccessLevel) => {
    const id = accessTarget?.id
    setTeam((list) => list.map((m) => (m.id === id ? { ...m, access } : m)))
    void message.success('Access updated')
    setAccessOpen(false)
  }

  const confirmRemove = (member: TeamMember) => {
    let removed = false
    modal.confirm({
      title: `Remove “${member.name}”?`,
      content: 'This person will lose access to the workspace.',
      okText: 'Remove',
      okType: 'danger',
      cancelText: 'Cancel',
      autoFocusButton: 'cancel',
      onOk: () => {
        removed = true
        setTeam((list) => list.filter((m) => m.id !== member.id))
        void message.success('Member removed')
      },
      afterClose: () => {
        focusById(removed ? INVITE_BUTTON_ID : `actions-${member.id}`)
      }
    })
  }

  const columns: TableProps<TeamMember>['columns'] = [
    {
      title: 'Member',
      key: 'member',
      render: (_: unknown, m) => (
        <Flex align="center" gap="small">
          <Avatar aria-hidden="true" style={{ background: token.colorPrimaryBg, color: token.colorPrimaryText, flex: 'none' }}>
            {m.initials}
          </Avatar>
          <Flex vertical style={{ minWidth: 0 }}>
            <Typography.Text strong className="break">
              {m.name}
            </Typography.Text>
            {m.email && (
              <Typography.Text type="secondary" className="break">
                {m.email}
              </Typography.Text>
            )}
            {isMobile && (
              <Typography.Text type="secondary">
                {m.role || 'Pending'} · {m.access}
              </Typography.Text>
            )}
          </Flex>
        </Flex>
      )
    },
    {
      title: 'Job role',
      dataIndex: 'role',
      key: 'role',
      responsive: ['md'],
      render: (value: string) => value || '—'
    },
    {
      title: 'Access',
      dataIndex: 'access',
      key: 'access',
      responsive: ['md'],
      render: (value: AccessLevel, m) => (m.pending ? <Badge status="warning" text={`${value} · Pending`} /> : value)
    },
    {
      title: 'Projects owned',
      key: 'projects',
      align: 'right',
      render: (_: unknown, m) => ownedCount.get(m.id) ?? 0
    },
    {
      title: <span className="visually-hidden">Actions</span>,
      key: 'actions',
      align: 'right',
      render: (_: unknown, m) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'access', label: 'Change access' },
              { key: 'remove', label: 'Remove', danger: true }
            ],
            onClick: ({ key }) => {
              if (key === 'access') openAccess(m)
              if (key === 'remove') confirmRemove(m)
            }
          }}
        >
          <Button id={`actions-${m.id}`} aria-label={`Actions for ${m.name}`} aria-haspopup="menu">
            Actions
          </Button>
        </Dropdown>
      )
    }
  ]

  return (
    <Flex vertical gap="large">
      <Flex justify="space-between" align="center" gap="middle" wrap>
        <Typography.Title level={1} style={{ margin: 0 }}>
          Team
        </Typography.Title>
        <Button id={INVITE_BUTTON_ID} type="primary" aria-haspopup="dialog" onClick={() => setInviteOpen(true)}>
          Invite member
        </Button>
      </Flex>

      <div className="toolbar" role="search" aria-label="Filter team members" style={{ gap: 12 }}>
        <div className="toolbar-search">
          <label className="visually-hidden" htmlFor="team-search">
            Search team members
          </label>
          <Input
            id="team-search"
            allowClear
            placeholder="Search by name, job role or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="toolbar-select">
          <label className="visually-hidden" htmlFor="team-role-filter">
            Filter by job role
          </label>
          <Select
            id="team-role-filter"
            style={{ width: '100%' }}
            value={role}
            options={roleOptions}
            onChange={(value: string) => setRole(value)}
          />
        </div>
      </div>

      <Typography.Text type="secondary" role="status">
        Showing {visible.length} of {team.length} members
      </Typography.Text>

      <Table<TeamMember>
        rowKey="id"
        columns={columns}
        dataSource={visible}
        pagination={false}
        locale={{
          emptyText: (
            <Empty description={filtersActive ? 'No members match your filters' : 'There are no team members yet'}>
              {filtersActive && <Button onClick={clearFilters}>Clear filters</Button>}
            </Empty>
          )
        }}
      />

      <InviteModal
        open={inviteOpen}
        onCancel={() => setInviteOpen(false)}
        onSubmit={invite}
        afterClose={() => focusById(INVITE_BUTTON_ID)}
      />
      <AccessModal
        open={accessOpen}
        member={accessTarget}
        onCancel={() => setAccessOpen(false)}
        onSubmit={changeAccess}
        afterClose={() => focusById(accessTarget ? `actions-${accessTarget.id}` : INVITE_BUTTON_ID)}
      />
    </Flex>
  )
}
