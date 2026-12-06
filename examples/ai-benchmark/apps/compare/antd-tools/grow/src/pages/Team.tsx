import { useMemo, useRef, useState } from 'react'
import { App, Badge, Button, Dropdown, Empty, Flex, Form, Grid, Input, Select, Table, Typography } from 'antd'
import type { MenuProps, TableColumnsType } from 'antd'
import type { Project } from '../data'
import type { Density } from '../theme'
import { MemberAvatar } from '../components/MemberAvatar'
import { PageHeader } from '../components/PageHeader'
import { ChangeAccessModal, InviteMemberModal, type InviteFormValues } from '../components/MemberModals'
import { ACCESS_META, MEMBER_STATUS_META, initialsFromEmail, type AccessLevel, type TeamMember } from '../team'
import { makeId } from '../utils'

interface TeamProps {
  team: TeamMember[]
  projects: Project[]
  currentUserId: string
  density: Density
  onInvite: (member: TeamMember) => void
  onChangeAccess: (member: TeamMember, access: AccessLevel) => void
  onRemove: (member: TeamMember) => void
}

type OpenModal = 'invite' | 'access' | null

function projectCountLabel(count: number): string {
  return count === 1 ? '1 project' : `${count} projects`
}

export function Team({ team, projects, currentUserId, density, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const { message, modal } = App.useApp()
  const screens = Grid.useBreakpoint()
  const isNarrow = screens.md !== true

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [openModal, setOpenModal] = useState<OpenModal>(null)
  // Keep the last member while the access dialog animates closed.
  const [accessMember, setAccessMember] = useState<TeamMember | null>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const actionButtons = useRef(new Map<string, HTMLButtonElement>())
  const returnFocusTo = useRef<string | null>(null)

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const roleOptions = useMemo(() => {
    const roles = Array.from(new Set(team.filter((m) => m.status === 'active').map((m) => m.role))).sort((a, b) =>
      a.localeCompare(b)
    )
    return [{ value: 'all', label: 'All roles' }, ...roles.map((role) => ({ value: role, label: role }))]
  }, [team])

  const existingEmails = useMemo(
    () => team.flatMap((m) => (m.email ? [m.email.toLowerCase()] : [])),
    [team]
  )

  const filtersActive = search.trim() !== '' || roleFilter !== 'all'

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return team.filter((m) => {
      if (roleFilter !== 'all' && m.role !== roleFilter) return false
      if (!query) return true
      return [m.name, m.role, m.email ?? ''].some((text) => text.toLowerCase().includes(query))
    })
  }, [team, search, roleFilter])

  const clearFilters = () => {
    setSearch('')
    setRoleFilter('all')
  }

  const focusReturnTarget = () => {
    const id = returnFocusTo.current
    returnFocusTo.current = null
    const target = id ? actionButtons.current.get(id) : undefined
    if (target?.isConnected) target.focus()
    else inviteButtonRef.current?.focus()
  }

  const openInvite = () => {
    returnFocusTo.current = null
    setOpenModal('invite')
  }

  const openChangeAccess = (member: TeamMember) => {
    returnFocusTo.current = member.id
    setAccessMember(member)
    setOpenModal('access')
  }

  const confirmRemove = (member: TeamMember) => {
    returnFocusTo.current = member.id
    modal.confirm({
      title: `Remove ${member.name}?`,
      content:
        member.status === 'pending'
          ? 'This cancels the invitation. You can invite them again later.'
          : 'They will lose access to Fieldnote. Projects they own keep their current owner.',
      okText: 'Remove member',
      cancelText: 'Cancel',
      okButtonProps: { danger: true },
      focusable: { autoFocusButton: 'cancel' },
      onOk: () => {
        onRemove(member)
        message.success('Member removed')
      },
      afterClose: () => {
        // Defer so the removed row has gone before choosing a focus target.
        window.setTimeout(focusReturnTarget, 0)
      }
    })
  }

  const handleInvite = (values: InviteFormValues) => {
    onInvite({
      id: makeId('m'),
      name: values.email,
      email: values.email,
      role: 'Invited',
      initials: initialsFromEmail(values.email),
      access: values.access,
      status: 'pending'
    })
    message.success('Invitation sent')
    setOpenModal(null)
  }

  const handleChangeAccess = (access: AccessLevel) => {
    if (accessMember) onChangeAccess(accessMember, access)
    message.success('Access updated')
    setOpenModal(null)
  }

  const renderActions = (member: TeamMember) => {
    const isSelf = member.id === currentUserId
    const items: MenuProps['items'] = [
      { key: 'access', label: 'Change access' },
      { type: 'divider' },
      { key: 'remove', label: 'Remove', danger: true, disabled: isSelf }
    ]
    return (
      <Dropdown
        trigger={['click']}
        autoFocus
        placement="bottomRight"
        menu={{
          items,
          onClick: ({ key }) => {
            if (key === 'access') openChangeAccess(member)
            if (key === 'remove') confirmRemove(member)
          }
        }}
      >
        <Button
          size="small"
          aria-haspopup="menu"
          aria-label={`Actions for ${member.name}`}
          ref={(el) => {
            if (el instanceof HTMLButtonElement) actionButtons.current.set(member.id, el)
            else actionButtons.current.delete(member.id)
          }}
        >
          Actions <span aria-hidden="true">▾</span>
        </Button>
      </Dropdown>
    )
  }

  const columns: TableColumnsType<TeamMember> = [
    {
      title: 'Member',
      dataIndex: 'name',
      key: 'name',
      render: (_value, m) => {
        const count = ownedCounts.get(m.id) ?? 0
        return (
          <Flex align="center" gap="small" style={{ minWidth: 0 }}>
            <MemberAvatar member={m} size="small" />
            <Flex vertical gap={4} style={{ minWidth: 0 }}>
              <Typography.Text strong style={{ overflowWrap: 'anywhere' }}>
                {m.name}
                {m.id === currentUserId && <Typography.Text type="secondary"> (you)</Typography.Text>}
              </Typography.Text>
              {isNarrow && (
                <Typography.Text type="secondary">
                  {m.status === 'pending' ? 'Invitation pending' : m.role} · {ACCESS_META[m.access].label} ·{' '}
                  {projectCountLabel(count)}
                </Typography.Text>
              )}
            </Flex>
          </Flex>
        )
      }
    },
    {
      title: 'Job role',
      dataIndex: 'role',
      key: 'role',
      responsive: ['md'],
      render: (_value, m) =>
        m.status === 'pending' ? <Typography.Text type="secondary">Not set yet</Typography.Text> : m.role
    },
    {
      title: 'Access',
      dataIndex: 'access',
      key: 'access',
      responsive: ['md'],
      render: (_value, m) => ACCESS_META[m.access].label
    },
    {
      title: 'Projects owned',
      key: 'projects',
      responsive: ['md'],
      render: (_value, m) => ownedCounts.get(m.id) ?? 0
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (_value, m) => (
        <Badge status={MEMBER_STATUS_META[m.status].badge} text={MEMBER_STATUS_META[m.status].label} />
      )
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'actions',
      align: 'right',
      width: 110,
      render: (_value, m) => renderActions(m)
    }
  ]

  const emptyState = (
    <Empty description={filtersActive ? 'No members match your search or filter.' : 'No members yet.'}>
      {filtersActive ? (
        <Button onClick={clearFilters}>Clear filters</Button>
      ) : (
        <Button type="primary" onClick={openInvite}>
          Invite member
        </Button>
      )}
    </Empty>
  )

  return (
    <div className="page">
      <PageHeader
        title="Team"
        description="See who works on what, invite people and manage access."
        extra={
          <Button type="primary" ref={inviteButtonRef} aria-haspopup="dialog" onClick={openInvite}>
            Invite member
          </Button>
        }
      />

      <section aria-label="Filters" className="toolbar">
        <Form layout="vertical" component="div" className="toolbar-form">
          <Form.Item label="Search" htmlFor="team-search" className="toolbar-item toolbar-search">
            <Input
              id="team-search"
              type="search"
              placeholder="Name, job role or email"
              value={search}
              allowClear
              onChange={(e) => setSearch(e.target.value)}
            />
          </Form.Item>
          <Form.Item label="Job role" htmlFor="team-role" className="toolbar-item">
            <Select<string> id="team-role" value={roleFilter} onChange={setRoleFilter} options={roleOptions} />
          </Form.Item>
        </Form>
      </section>

      <p className="sr-only" aria-live="polite">
        {filtered.length === 1 ? '1 member shown' : `${filtered.length} members shown`}
      </p>

      <Table<TeamMember>
        rowKey="id"
        columns={columns}
        dataSource={filtered}
        size={density === 'compact' || isNarrow ? 'small' : 'large'}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        locale={{ emptyText: emptyState }}
      />

      <InviteMemberModal
        open={openModal === 'invite'}
        existingEmails={existingEmails}
        onCancel={() => setOpenModal(null)}
        onSubmit={handleInvite}
        afterClose={focusReturnTarget}
      />

      <ChangeAccessModal
        open={openModal === 'access'}
        member={accessMember}
        onCancel={() => setOpenModal(null)}
        onSubmit={handleChangeAccess}
        afterClose={() => {
          setAccessMember(null)
          focusReturnTarget()
        }}
      />
    </div>
  )
}
