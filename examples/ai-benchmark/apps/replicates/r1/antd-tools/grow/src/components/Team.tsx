import { useMemo, useRef, useState } from 'react'
import { App as AntApp, Avatar, Badge, Button, Dropdown, Empty, Input, Select, Table, Typography, theme } from 'antd'
import type { TableColumnsType } from 'antd'
import { members, type Member, type Project } from '../data'
import { accessLabels, type AccessLevel } from '../lib'
import { AccessModal, InviteModal, type InviteValues } from './TeamModals'

const { Title, Text } = Typography

export interface TeamMember extends Member {
  email?: string
  access: AccessLevel
  pending: boolean
}

const seedAccess: AccessLevel[] = ['admin', 'editor', 'editor', 'editor', 'viewer', 'viewer']

export const seedTeam: TeamMember[] = members.map((m, i) => ({
  ...m,
  access: seedAccess[i] ?? 'viewer',
  pending: false
}))

const INVITE_BUTTON_ID = 'invite-member-button'
const actionsId = (id: string): string => `team-actions-${id}`
const ALL = 'all'
const NO_ROLE = 'Not assigned'

interface Props {
  projects: Project[]
  team: TeamMember[]
  setTeam: (updater: (prev: TeamMember[]) => TeamMember[]) => void
}

export function Team({ projects, team, setTeam }: Props) {
  const { message, modal } = AntApp.useApp()
  const { token } = theme.useToken()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<string>(ALL)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editing, setEditing] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const returnFocusId = useRef<string>(INVITE_BUTTON_ID)

  const filtersActive = search.trim() !== '' || role !== ALL
  const roleOptions = useMemo(
    () => [
      { value: ALL, label: 'All job roles' },
      ...Array.from(new Set(team.filter((m) => m.role !== '').map((m) => m.role)))
        .sort()
        .map((r) => ({ value: r, label: r }))
    ],
    [team]
  )
  const ownedCount = (id: string): number => projects.filter((p) => p.ownerId === id).length

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return team
      .filter((m) => role === ALL || m.role === role)
      .filter(
        (m) =>
          q === '' ||
          m.name.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          (m.email ?? '').toLowerCase().includes(q)
      )
  }, [team, search, role])

  const focusById = (id: string): void => {
    const el = document.getElementById(id) ?? document.getElementById(INVITE_BUTTON_ID)
    el?.focus()
  }

  const clearFilters = (): void => {
    setSearch('')
    setRole(ALL)
  }

  const openInvite = (): void => {
    returnFocusId.current = INVITE_BUTTON_ID
    setInviteOpen(true)
  }

  const invite = (values: InviteValues): void => {
    const email = values.email.trim()
    const created: TeamMember = {
      id: `m${Date.now()}`,
      name: email,
      email,
      role: '',
      initials: email.slice(0, 2).toUpperCase(),
      access: values.access,
      pending: true
    }
    setTeam((prev) => [...prev, created])
    setInviteOpen(false)
    message.success('Invitation sent')
  }

  const openAccess = (m: TeamMember): void => {
    returnFocusId.current = actionsId(m.id)
    setEditing(m)
    setAccessOpen(true)
  }

  const changeAccess = (access: AccessLevel): void => {
    if (editing) {
      const id = editing.id
      setTeam((prev) => prev.map((m) => (m.id === id ? { ...m, access } : m)))
      message.success('Access updated')
    }
    setAccessOpen(false)
  }

  const confirmRemove = (m: TeamMember): void => {
    let removed = false
    modal.confirm({
      title: 'Remove member?',
      content: `${m.name} will be removed from the team.`,
      okText: 'Remove',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        removed = true
        setTeam((prev) => prev.filter((x) => x.id !== m.id))
        message.success('Member removed')
      },
      afterClose: () => focusById(removed ? INVITE_BUTTON_ID : actionsId(m.id))
    })
  }

  const columns: TableColumnsType<TeamMember> = [
    {
      title: 'Member',
      key: 'member',
      render: (_: unknown, m) => (
        <div className="member-cell">
          <Avatar
            aria-hidden="true"
            style={{ background: token.colorPrimaryBg, color: token.colorPrimaryText, flex: 'none' }}
          >
            {m.initials}
          </Avatar>
          <div className="member-text">
            <Text strong>{m.name}</Text>
            {m.pending && (
              <div>
                <Badge status="warning" text="Pending" />
              </div>
            )}
          </div>
        </div>
      )
    },
    {
      title: 'Job role',
      dataIndex: 'role',
      key: 'role',
      responsive: ['md'],
      render: (r: string) => (r === '' ? <Text type="secondary">{NO_ROLE}</Text> : r)
    },
    {
      title: 'Access',
      dataIndex: 'access',
      key: 'access',
      responsive: ['sm'],
      render: (a: AccessLevel) => accessLabels[a]
    },
    {
      title: 'Projects owned',
      key: 'projects',
      align: 'end',
      render: (_: unknown, m) => ownedCount(m.id)
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'actions',
      width: 56,
      render: (_: unknown, m) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'access', label: 'Change access' },
              { key: 'remove', label: 'Remove', danger: true }
            ],
            onClick: ({ key }) => (key === 'access' ? openAccess(m) : confirmRemove(m))
          }}
        >
          <Button id={actionsId(m.id)} type="text" aria-label={`Actions for ${m.name}`} aria-haspopup="menu">
            •••
          </Button>
        </Dropdown>
      )
    }
  ]

  return (
    <div className="page">
      <div className="toolbar">
        <Title level={1} className="page-title">Team</Title>
        <Button id={INVITE_BUTTON_ID} type="primary" className="end" onClick={openInvite}>
          Invite member
        </Button>
      </div>

      <div className="toolbar" role="search" aria-label="Filter team members">
        <Input
          className="grow"
          allowClear
          placeholder="Search by name or job role"
          aria-label="Search team members"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          className="fixed"
          aria-label="Filter by job role"
          value={role}
          onChange={(v: string) => setRole(v)}
          options={roleOptions}
        />
      </div>

      <Table<TeamMember>
        rowKey="id"
        columns={columns}
        dataSource={rows}
        pagination={false}
        locale={{
          emptyText: (
            <Empty description={filtersActive ? 'No members match your filters' : 'No team members yet'}>
              {filtersActive && <Button onClick={clearFilters}>Clear filters</Button>}
            </Empty>
          )
        }}
      />

      <InviteModal
        open={inviteOpen}
        existingEmails={team.flatMap((m) => (m.email ? [m.email.toLowerCase()] : []))}
        onCancel={() => setInviteOpen(false)}
        onSubmit={invite}
        afterClose={() => focusById(returnFocusId.current)}
      />
      <AccessModal
        open={accessOpen}
        name={editing?.name ?? ''}
        current={editing?.access ?? 'viewer'}
        onCancel={() => setAccessOpen(false)}
        onSubmit={changeAccess}
        afterClose={() => focusById(returnFocusId.current)}
      />
    </div>
  )
}
