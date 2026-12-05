import { useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { App, Avatar, Button, Dropdown, Empty, Form, Input, Modal, Radio, Select, Table, Tag, Typography, theme } from 'antd'
import type { TableColumnsType } from 'antd'
import type { Member, Project } from './data'
import { accessLabels, accessOptions } from './lib'
import type { Access } from './lib'

export interface TeamMember extends Member {
  access: Access
  pending?: boolean
}

interface InviteValues {
  email: string
  access: Access
  message?: string
}

interface AccessValues {
  access: Access
}

const actionsId = (id: string) => `team-actions-${id}`
const INVITE_TRIGGER = 'team-invite-button'

const initialsOf = (email: string): string => {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[^a-z0-9]+/i).filter(Boolean)
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)
  return (letters || '?').toUpperCase()
}

export function Team({
  team,
  setTeam,
  projects
}: {
  team: TeamMember[]
  setTeam: Dispatch<SetStateAction<TeamMember[]>>
  projects: Project[]
}) {
  const { message, modal } = App.useApp()
  const { token } = theme.useToken()
  const [inviteForm] = Form.useForm<InviteValues>()
  const [accessForm] = Form.useForm<AccessValues>()

  const [search, setSearch] = useState('')
  const [role, setRole] = useState<string | undefined>()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editing, setEditing] = useState<TeamMember | null>(null)
  const returnTo = useRef<string>(INVITE_TRIGGER)

  const filtersActive = search.trim() !== '' || role !== undefined

  const ownedCount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const roleOptions = useMemo(
    () =>
      [...new Set(team.filter(m => !m.pending).map(m => m.role))]
        .sort((a, b) => a.localeCompare(b))
        .map(r => ({ value: r, label: r })),
    [team]
  )

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return team.filter(m => {
      if (role && m.role !== role) return false
      return !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
    })
  }, [team, search, role])

  const restoreFocus = () => {
    document.getElementById(returnTo.current)?.focus()
  }

  const openInvite = () => {
    returnTo.current = INVITE_TRIGGER
    setInviteOpen(true)
  }

  const invite = (values: InviteValues) => {
    const email = values.email.trim()
    setTeam(prev => [
      ...prev,
      {
        id: `t${Date.now()}`,
        name: email,
        role: 'Pending',
        initials: initialsOf(email),
        access: values.access,
        pending: true
      }
    ])
    message.success('Invitation sent')
    setInviteOpen(false)
  }

  const openAccess = (m: TeamMember) => {
    returnTo.current = actionsId(m.id)
    setEditing(m)
  }

  const saveAccess = (values: AccessValues) => {
    if (!editing) return
    setTeam(prev => prev.map(m => (m.id === editing.id ? { ...m, access: values.access } : m)))
    message.success('Access updated')
    setEditing(null)
  }

  const confirmRemove = (m: TeamMember) => {
    returnTo.current = actionsId(m.id)
    modal.confirm({
      title: 'Remove member?',
      content: `${m.name} will lose access to Fieldnote.`,
      okText: 'Remove',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      focusable: { autoFocusButton: 'cancel' },
      onOk: () => {
        returnTo.current = INVITE_TRIGGER
        setTeam(prev => prev.filter(x => x.id !== m.id))
        message.success('Member removed')
      },
      afterClose: restoreFocus
    })
  }

  const columns: TableColumnsType<TeamMember> = [
    {
      title: 'Name',
      key: 'name',
      render: (_: unknown, m) => (
        <div className="activity-row">
          <Avatar
            aria-hidden="true"
            style={{ background: token.colorPrimary, color: token.colorTextLightSolid, flex: 'none' }}
          >
            {m.initials}
          </Avatar>
          <div className="cell-stack">
            <Typography.Text strong>{m.name}</Typography.Text>
            <Typography.Text type="secondary" className="team-narrow-only">
              {m.pending ? 'Pending' : m.role} · {accessLabels[m.access]} · {ownedCount.get(m.id) ?? 0} projects
            </Typography.Text>
          </div>
        </div>
      )
    },
    {
      title: 'Job role',
      dataIndex: 'role',
      key: 'role',
      responsive: ['md'],
      render: (r: string, m) => (m.pending ? <Tag>Pending</Tag> : r)
    },
    {
      title: 'Projects owned',
      key: 'projects',
      responsive: ['md'],
      render: (_: unknown, m) => ownedCount.get(m.id) ?? 0
    },
    {
      title: 'Access',
      dataIndex: 'access',
      key: 'access',
      responsive: ['md'],
      render: (a: Access) => accessLabels[a]
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 64,
      align: 'end',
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
        <Typography.Title level={1} style={{ flex: '1 1 auto' }}>
          Team
        </Typography.Title>
        <Button id={INVITE_TRIGGER} type="primary" onClick={openInvite}>
          Invite member
        </Button>
      </div>

      <div className="toolbar" role="search" aria-label="Filter team">
        <div className="grow">
          <Input
            allowClear
            placeholder="Search by name or role"
            aria-label="Search team"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="fixed">
          <Select<string>
            allowClear
            style={{ width: '100%' }}
            placeholder="All job roles"
            aria-label="Filter by job role"
            options={roleOptions}
            value={role}
            onChange={v => setRole(v)}
          />
        </div>
      </div>

      <Table<TeamMember>
        rowKey="id"
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 8, hideOnSinglePage: true, showSizeChanger: false }}
        locale={{
          emptyText: filtersActive ? (
            <Empty description="No members match your filters">
              <Button
                onClick={() => {
                  setSearch('')
                  setRole(undefined)
                }}
              >
                Clear filters
              </Button>
            </Empty>
          ) : (
            <Empty description="No team members yet" />
          )
        }}
      />

      <Modal
        open={inviteOpen}
        title="Invite member"
        okText="Send invitation"
        cancelText="Cancel"
        onOk={() => inviteForm.submit()}
        onCancel={() => setInviteOpen(false)}
        afterClose={restoreFocus}
        destroyOnHidden
        keyboard
        focusable={{ trap: true, focusTriggerAfterClose: false }}
        width="min(520px, calc(100vw - 32px))"
      >
        <Form<InviteValues>
          form={inviteForm}
          name="invite"
          layout="vertical"
          requiredMark="optional"
          clearOnDestroy
          initialValues={{ access: 'viewer' }}
          onFinish={invite}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, whitespace: true, message: 'Enter an email address' },
              { type: 'email', message: 'Enter a valid email address' },
              {
                validator: (_rule, value: string | undefined) =>
                  value && team.some(m => m.name.toLowerCase() === value.trim().toLowerCase())
                    ? Promise.reject(new Error('This person is already on the team'))
                    : Promise.resolve()
              }
            ]}
          >
            <Input autoFocus autoComplete="off" />
          </Form.Item>
          <Form.Item name="access" label="Access level" rules={[{ required: true, message: 'Choose an access level' }]}>
            <Radio.Group options={accessOptions} aria-label="Access level" />
          </Form.Item>
          <Form.Item name="message" label="Message (optional)">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={editing !== null}
        title="Change access"
        okText="Save"
        cancelText="Cancel"
        onOk={() => accessForm.submit()}
        onCancel={() => setEditing(null)}
        afterClose={restoreFocus}
        destroyOnHidden
        keyboard
        focusable={{ trap: true, focusTriggerAfterClose: false }}
        width="min(520px, calc(100vw - 32px))"
      >
        <Form<AccessValues>
          key={editing?.id ?? 'none'}
          form={accessForm}
          name="access"
          layout="vertical"
          clearOnDestroy
          initialValues={{ access: editing?.access ?? 'viewer' }}
          onFinish={saveAccess}
        >
          <Form.Item name="access" label={`Access level for ${editing?.name ?? 'member'}`}>
            <Radio.Group options={accessOptions} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
