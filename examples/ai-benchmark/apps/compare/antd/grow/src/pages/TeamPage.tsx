import { useMemo, useRef, useState } from 'react'
import { App, Button, Card, Dropdown, Empty, Flex, Grid, Input, Select, Table, Tag, Typography } from 'antd'
import type { InputRef, MenuProps, TableColumnsType } from 'antd'
import type { Project } from '../data'
import { ChangeAccessModal } from '../components/ChangeAccessModal'
import { MemberAvatar, PageHeader } from '../components/common'
import { MoreIcon, PlusIcon, SearchIcon } from '../components/Icons'
import { InviteMemberModal } from '../components/InviteMemberModal'
import type { InviteValues } from '../components/InviteMemberModal'
import { ACCESS_META, createPendingMember } from '../lib/team'
import type { AccessLevel, TeamMember } from '../lib/team'

const ALL_ROLES = 'all'

interface TeamPageProps {
  team: TeamMember[]
  projects: Project[]
  onInvite: (member: TeamMember) => void
  onUpdate: (member: TeamMember) => void
  onRemove: (id: string) => void
}

const ACTION_ITEMS: MenuProps['items'] = [
  { key: 'access', label: 'Change access' },
  { type: 'divider' },
  { key: 'remove', label: 'Remove', danger: true }
]

const actionButtonId = (id: string) => `member-actions-${id}`

const pluralProjects = (count: number) => `${count} ${count === 1 ? 'project' : 'projects'}`

const JobRole = ({ member }: { member: TeamMember }) =>
  member.role ? (
    <Typography.Text>{member.role}</Typography.Text>
  ) : (
    <Typography.Text type="secondary">Not set yet</Typography.Text>
  )

const MemberIdentity = ({ member }: { member: TeamMember }) => (
  <Flex align="center" gap="small" className="fn-min-0">
    <MemberAvatar member={member} />
    <Flex vertical className="fn-min-0">
      <Flex align="center" gap="small" wrap className="fn-min-0">
        <Typography.Text strong ellipsis>
          {member.name}
        </Typography.Text>
        {member.status === 'pending' && <Tag>Pending</Tag>}
      </Flex>
      {member.status === 'active' && (
        <Typography.Text type="secondary" ellipsis className="fn-cell-desc">
          {member.email}
        </Typography.Text>
      )}
    </Flex>
  </Flex>
)

export function TeamPage({ team, projects, onInvite, onUpdate, onRemove }: TeamPageProps) {
  const { message, modal } = App.useApp()
  const screens = Grid.useBreakpoint()
  // Matches the Projects page: below 992px rows switch to a stacked summary.
  const isNarrow = screens.lg === false

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | undefined>(undefined)
  const [accessOpen, setAccessOpen] = useState(false)
  // Bumped on every open so each dialog's form remounts with fresh initial values.
  const [formSession, setFormSession] = useState(0)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<InputRef>(null)

  const ownedCount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const roleOptions = useMemo(() => {
    const roles = [...new Set(team.map((member) => member.role).filter((role) => role !== ''))].sort((a, b) =>
      a.localeCompare(b)
    )
    return [{ value: ALL_ROLES, label: 'All job roles' }, ...roles.map((role) => ({ value: role, label: role }))]
  }, [team])

  // If the last member with the selected role is removed, fall back to showing everyone.
  const activeRole = roleOptions.some((option) => option.value === roleFilter) ? roleFilter : ALL_ROLES

  const visibleMembers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return team.filter((member) => {
      if (activeRole !== ALL_ROLES && member.role !== activeRole) return false
      if (!query) return true
      return `${member.name} ${member.email} ${member.role}`.toLowerCase().includes(query)
    })
  }, [team, search, activeRole])

  const existingEmails = useMemo(() => new Set(team.map((member) => member.email.toLowerCase())), [team])

  const hasFilters = search.trim() !== '' || activeRole !== ALL_ROLES

  const clearFilters = () => {
    setSearch('')
    setRoleFilter(ALL_ROLES)
    searchRef.current?.focus()
  }

  const focusById = (id: string | null) => {
    const target = id ? document.getElementById(id) : null
    ;(target ?? inviteButtonRef.current)?.focus()
  }

  const openInvite = () => {
    setFormSession((value) => value + 1)
    setInviteOpen(true)
  }

  const handleInvite = ({ email, access }: InviteValues) => {
    onInvite(createPendingMember(email, access))
    setInviteOpen(false)
    message.success('Invitation sent')
  }

  const openChangeAccess = (member: TeamMember) => {
    setAccessTarget(member)
    setFormSession((value) => value + 1)
    setAccessOpen(true)
  }

  const handleAccessChange = (access: AccessLevel) => {
    if (accessTarget) onUpdate({ ...accessTarget, access })
    setAccessOpen(false)
    message.success('Access updated')
  }

  const confirmRemove = (member: TeamMember) => {
    let removed = false
    const pending = member.status === 'pending'
    modal.confirm({
      title: pending ? `Cancel the invitation for ${member.name}?` : `Remove ${member.name} from the team?`,
      content: pending
        ? 'The invitation link will stop working. You can invite them again later.'
        : 'They will lose access to Fieldnote. Projects they own keep their current owner.',
      okText: 'Remove member',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      focusable: { autoFocusButton: 'cancel' },
      onOk: () => {
        removed = true
        onRemove(member.id)
        message.success('Member removed')
      },
      afterClose: () => focusById(removed ? null : actionButtonId(member.id))
    })
  }

  const renderActions = (member: TeamMember) => (
    <Dropdown
      trigger={['click']}
      autoFocus
      placement="bottomRight"
      menu={{
        items: ACTION_ITEMS,
        onClick: ({ key }) => {
          if (key === 'access') openChangeAccess(member)
          if (key === 'remove') confirmRemove(member)
        }
      }}
    >
      <Button
        id={actionButtonId(member.id)}
        type="text"
        icon={<MoreIcon />}
        aria-label={`Actions for ${member.name}`}
        aria-haspopup="menu"
      />
    </Dropdown>
  )

  const actionsColumn: TableColumnsType<TeamMember>[number] = {
    key: 'actions',
    title: <span className="fn-visually-hidden">Actions</span>,
    width: 56,
    align: 'right',
    render: (_value, member) => renderActions(member)
  }

  const wideColumns: TableColumnsType<TeamMember> = [
    {
      key: 'name',
      title: 'Member',
      dataIndex: 'name',
      render: (_value, member) => <MemberIdentity member={member} />
    },
    {
      key: 'role',
      title: 'Job role',
      dataIndex: 'role',
      width: 170,
      render: (_value, member) => <JobRole member={member} />
    },
    {
      key: 'access',
      title: 'Access',
      dataIndex: 'access',
      width: 120,
      render: (_value, member) => ACCESS_META[member.access].label
    },
    {
      key: 'projects',
      title: 'Projects owned',
      width: 140,
      align: 'right',
      render: (_value, member) => ownedCount.get(member.id) ?? 0
    },
    actionsColumn
  ]

  const narrowColumns: TableColumnsType<TeamMember> = [
    {
      key: 'name',
      title: 'Member',
      render: (_value, member) => (
        <Flex vertical gap={4} className="fn-min-0">
          <MemberIdentity member={member} />
          <Flex gap="small" wrap align="center">
            <JobRole member={member} />
            <Typography.Text type="secondary" aria-hidden="true">
              ·
            </Typography.Text>
            <Typography.Text type="secondary">{ACCESS_META[member.access].label}</Typography.Text>
            <Typography.Text type="secondary" aria-hidden="true">
              ·
            </Typography.Text>
            <Typography.Text type="secondary">Owns {pluralProjects(ownedCount.get(member.id) ?? 0)}</Typography.Text>
          </Flex>
        </Flex>
      )
    },
    actionsColumn
  ]

  const emptyState = hasFilters ? (
    <Empty description="No members match your search or job role filter.">
      <Button onClick={clearFilters}>Clear filters</Button>
    </Empty>
  ) : (
    <Empty description="No one is on the team yet.">
      <Button type="primary" onClick={openInvite}>
        Invite a member
      </Button>
    </Empty>
  )

  return (
    <>
      <PageHeader
        title="Team"
        description="See who is on the team, what they own and what they can access."
        extra={
          <Button ref={inviteButtonRef} type="primary" icon={<PlusIcon />} onClick={openInvite} aria-haspopup="dialog">
            Invite member
          </Button>
        }
      />

      <Card className="fn-section">
        <search className="fn-toolbar" aria-label="Filter members">
          <Input
            ref={searchRef}
            className="fn-toolbar-search"
            aria-label="Search members"
            placeholder="Search by name, email or job role"
            prefix={<SearchIcon />}
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select<string>
            className="fn-toolbar-select"
            aria-label="Filter by job role"
            value={activeRole}
            onChange={setRoleFilter}
            options={roleOptions}
          />
        </search>

        <Typography.Paragraph type="secondary" className="fn-result-count" role="status">
          Showing {visibleMembers.length} of {team.length} {team.length === 1 ? 'member' : 'members'}
        </Typography.Paragraph>

        <Table<TeamMember>
          rowKey="id"
          tableLayout="fixed"
          columns={isNarrow ? narrowColumns : wideColumns}
          dataSource={visibleMembers}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: emptyState }}
          caption={<span className="fn-visually-hidden">Team members</span>}
        />
      </Card>

      <InviteMemberModal
        key={`invite-${formSession}`}
        open={inviteOpen}
        existingEmails={existingEmails}
        onCancel={() => setInviteOpen(false)}
        onSubmit={handleInvite}
        afterClose={() => focusById(null)}
      />

      <ChangeAccessModal
        key={`access-${formSession}`}
        open={accessOpen}
        member={accessTarget}
        onCancel={() => setAccessOpen(false)}
        onSubmit={handleAccessChange}
        afterClose={() => focusById(accessTarget ? actionButtonId(accessTarget.id) : null)}
      />
    </>
  )
}
