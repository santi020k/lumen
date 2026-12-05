import { useMemo, useRef, useState } from 'react'
import { App as AntApp, Badge, Button, Dropdown, Empty, Input, Progress, Select, Table, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { members, type Project, type ProjectStatus } from '../data'
import { formatDate, formatMoney, isStatus, statusLabels, statusOptions } from '../lib'
import { ProjectFormModal, type ProjectFormValues } from './ProjectFormModal'

const { Title, Text } = Typography

type StatusFilter = ProjectStatus | 'all'
type SortOrder = 'asc' | 'desc'

const NEW_BUTTON_ID = 'new-project-button'
const actionsId = (id: string): string => `project-actions-${id}`

const badgeStatus: Record<ProjectStatus, 'default' | 'processing' | 'error' | 'success'> = {
  planning: 'default',
  active: 'processing',
  'at-risk': 'error',
  done: 'success'
}

interface Props {
  projects: Project[]
  setProjects: (updater: (prev: Project[]) => Project[]) => void
}

export function Projects({ projects, setProjects }: Props) {
  const { message, modal } = AntApp.useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [order, setOrder] = useState<SortOrder>('asc')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const returnFocusId = useRef<string>(NEW_BUTTON_ID)

  const memberName = (id: string): string => members.find((m) => m.id === id)?.name ?? 'Unassigned'
  const filtersActive = search.trim() !== '' || status !== 'all'

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects
      .filter((p) => status === 'all' || p.status === status)
      .filter((p) => q === '' || p.name.toLowerCase().includes(q) || memberName(p.ownerId).toLowerCase().includes(q))
      .sort((a, b) => (order === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [projects, search, status, order])

  const focusById = (id: string): void => {
    const el = document.getElementById(id) ?? document.getElementById(NEW_BUTTON_ID)
    el?.focus()
  }

  const clearFilters = (): void => {
    setSearch('')
    setStatus('all')
  }

  const openCreate = (): void => {
    returnFocusId.current = NEW_BUTTON_ID
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (p: Project): void => {
    returnFocusId.current = actionsId(p.id)
    setEditing(p)
    setFormOpen(true)
  }

  const confirmDelete = (p: Project): void => {
    let deleted = false
    modal.confirm({
      title: 'Delete project?',
      content: `"${p.name}" will be permanently removed.`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        deleted = true
        setProjects((prev) => prev.filter((x) => x.id !== p.id))
        message.success('Project deleted')
      },
      afterClose: () => focusById(deleted ? NEW_BUTTON_ID : actionsId(p.id))
    })
  }

  const submit = (values: ProjectFormValues): void => {
    const budget = values.budget ?? 0
    const description = values.description ?? ''
    if (editing) {
      const id = editing.id
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...values, budget, description } : p)))
      message.success('Project updated')
    } else {
      const created: Project = {
        id: `p${Date.now()}`,
        name: values.name.trim(),
        ownerId: values.ownerId,
        status: values.status,
        dueDate: values.dueDate,
        budget,
        description,
        progress: 0,
        spent: 0
      }
      setProjects((prev) => [...prev, created])
      message.success('Project created')
    }
    setFormOpen(false)
  }

  const columns: TableColumnsType<Project> = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, p) => (
        <>
          <Text strong>{name}</Text>
          {p.spent > p.budget && <div><Text type="danger">Over budget by {formatMoney(p.spent - p.budget)}</Text></div>}
        </>
      )
    },
    {
      title: 'Owner',
      key: 'owner',
      responsive: ['md'],
      render: (_: unknown, p) => memberName(p.ownerId)
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: ProjectStatus) => <Badge status={badgeStatus[s]} text={statusLabels[s]} />
    },
    {
      title: 'Due date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (d: string) => <time dateTime={d}>{formatDate(d)}</time>
    },
    {
      title: 'Progress',
      dataIndex: 'progress',
      key: 'progress',
      responsive: ['sm'],
      width: 180,
      render: (n: number, p) => <Progress percent={n} size="small" aria-label={`${p.name} progress`} />
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'actions',
      width: 56,
      render: (_: unknown, p) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'edit', label: 'Edit' },
              { key: 'delete', label: 'Delete', danger: true }
            ],
            onClick: ({ key }) => (key === 'edit' ? openEdit(p) : confirmDelete(p))
          }}
        >
          <Button id={actionsId(p.id)} type="text" aria-label={`Actions for ${p.name}`} aria-haspopup="menu">
            •••
          </Button>
        </Dropdown>
      )
    }
  ]

  return (
    <div className="page">
      <div className="toolbar">
        <Title level={1} className="page-title">Projects</Title>
        <Button id={NEW_BUTTON_ID} type="primary" className="end" onClick={openCreate}>
          New project
        </Button>
      </div>

      <div className="toolbar" role="search" aria-label="Filter projects">
        <Input
          className="grow"
          allowClear
          placeholder="Search by name or owner"
          aria-label="Search projects"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          className="fixed"
          aria-label="Filter by status"
          value={status}
          onChange={(v: string) => setStatus(v === 'all' || isStatus(v) ? v : 'all')}
          options={[{ value: 'all', label: 'All statuses' }, ...statusOptions]}
        />
        <Select
          className="fixed"
          aria-label="Sort by due date"
          value={order}
          onChange={(v: SortOrder) => setOrder(v)}
          options={[
            { value: 'asc', label: 'Due date: earliest first' },
            { value: 'desc', label: 'Due date: latest first' }
          ]}
        />
      </div>

      <Table<Project>
        rowKey="id"
        columns={columns}
        dataSource={rows}
        pagination={false}
        locale={{
          emptyText: (
            <Empty
              description={filtersActive ? 'No projects match your filters' : 'No projects yet'}
            >
              {filtersActive && <Button onClick={clearFilters}>Clear filters</Button>}
            </Empty>
          )
        }}
      />

      <ProjectFormModal
        open={formOpen}
        editing={editing}
        onCancel={() => setFormOpen(false)}
        onSubmit={submit}
        afterClose={() => focusById(returnFocusId.current)}
      />
    </div>
  )
}
