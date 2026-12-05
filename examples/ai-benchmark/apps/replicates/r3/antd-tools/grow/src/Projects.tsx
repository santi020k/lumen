import { useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { App, Badge, Button, Dropdown, Empty, Grid, Input, Progress, Select, Table, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { members } from './data'
import type { Project, ProjectStatus } from './data'
import { formatDate, statusLabels, statusOptions } from './lib'
import { ProjectModal } from './ProjectModal'
import type { ProjectValues } from './ProjectModal'

type SortOrder = 'ascend' | 'descend'

const memberById = new Map(members.map(m => [m.id, m]))

const badgeStatus: Record<ProjectStatus, 'default' | 'processing' | 'error' | 'success'> = {
  planning: 'default',
  active: 'processing',
  'at-risk': 'error',
  done: 'success'
}

const actionsId = (id: string) => `actions-${id}`

export function Projects({
  projects,
  setProjects
}: {
  projects: Project[]
  setProjects: Dispatch<SetStateAction<Project[]>>
}) {
  const { message, modal } = App.useApp()
  const screens = Grid.useBreakpoint()
  const wide = Boolean(screens.md)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ProjectStatus | undefined>()
  const [order, setOrder] = useState<SortOrder>('ascend')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const newButton = useRef<HTMLButtonElement | HTMLAnchorElement>(null)
  const returnTo = useRef<string | null>(null)

  const filtersActive = search.trim() !== '' || status !== undefined

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = projects.filter(p => {
      if (status && p.status !== status) return false
      if (!q) return true
      const owner = memberById.get(p.ownerId)?.name ?? ''
      return p.name.toLowerCase().includes(q) || owner.toLowerCase().includes(q)
    })
    const dir = order === 'ascend' ? 1 : -1
    return [...filtered].sort((a, b) => a.dueDate.localeCompare(b.dueDate) * dir)
  }, [projects, search, status, order])

  const clearFilters = () => {
    setSearch('')
    setStatus(undefined)
  }

  const restoreFocus = () => {
    const id = returnTo.current
    const target = id ? document.getElementById(id) : null
    ;(target ?? newButton.current)?.focus()
  }

  const openNew = () => {
    setEditing(null)
    returnTo.current = null
    setModalOpen(true)
  }

  const openEdit = (p: Project) => {
    setEditing(p)
    returnTo.current = actionsId(p.id)
    setModalOpen(true)
  }

  const confirmDelete = (p: Project) => {
    modal.confirm({
      title: 'Delete project?',
      content: `“${p.name}” will be permanently removed. This cannot be undone.`,
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      focusable: { autoFocusButton: 'cancel' },
      onOk: () => {
        returnTo.current = null
        setProjects(prev => prev.filter(x => x.id !== p.id))
        message.success('Project deleted')
      },
      onCancel: () => {
        returnTo.current = actionsId(p.id)
      },
      afterClose: restoreFocus
    })
  }

  const save = (values: ProjectValues) => {
    if (editing) {
      setProjects(prev =>
        prev.map(p =>
          p.id === editing.id ? { ...p, ...values, description: values.description ?? '' } : p
        )
      )
      message.success('Project updated')
    } else {
      const created: Project = {
        id: `p${Date.now()}`,
        progress: 0,
        spent: 0,
        ...values,
        description: values.description ?? ''
      }
      setProjects(prev => [...prev, created])
      message.success('Project created')
    }
    setModalOpen(false)
  }

  const nameColumn: TableColumnsType<Project>[number] = {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
    render: (_: unknown, p) => (
      <div className="cell-stack">
        <Typography.Text strong>{p.name}</Typography.Text>
        {!wide && (
          <>
            <Typography.Text type="secondary">
              {memberById.get(p.ownerId)?.name ?? 'Unassigned'} · Due {formatDate(p.dueDate)}
            </Typography.Text>
            <Progress percent={p.progress} size="small" aria-label={`${p.name} progress`} />
          </>
        )}
      </div>
    )
  }

  const statusColumn: TableColumnsType<Project>[number] = {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (s: ProjectStatus) => <Badge status={badgeStatus[s]} text={statusLabels[s]} />
  }

  const actionsColumn: TableColumnsType<Project>[number] = {
    title: 'Actions',
    key: 'actions',
    width: 64,
    align: 'end',
    render: (_: unknown, p) => (
      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            { key: 'edit', label: 'Edit' },
            { key: 'delete', label: 'Delete', danger: true }
          ],
          onClick: ({ key }) => {
            if (key === 'edit') openEdit(p)
            if (key === 'delete') confirmDelete(p)
          }
        }}
      >
        <Button id={actionsId(p.id)} type="text" aria-label={`Actions for ${p.name}`} aria-haspopup="menu">
          •••
        </Button>
      </Dropdown>
    )
  }

  const columns: TableColumnsType<Project> = wide
    ? [
        nameColumn,
        {
          title: 'Owner',
          dataIndex: 'ownerId',
          key: 'owner',
          render: (id: string) => memberById.get(id)?.name ?? 'Unassigned'
        },
        statusColumn,
        {
          title: 'Due date',
          dataIndex: 'dueDate',
          key: 'dueDate',
          sorter: true,
          sortOrder: order,
          sortDirections: ['ascend', 'descend'],
          render: (d: string) => <time dateTime={d}>{formatDate(d)}</time>
        },
        {
          title: 'Progress',
          dataIndex: 'progress',
          key: 'progress',
          width: 180,
          render: (v: number, p) => <Progress percent={v} size="small" aria-label={`${p.name} progress`} />
        },
        actionsColumn
      ]
    : [nameColumn, statusColumn, actionsColumn]

  return (
    <div className="page">
      <div className="toolbar">
        <Typography.Title level={1} style={{ flex: '1 1 auto' }}>
          Projects
        </Typography.Title>
        <Button ref={newButton} type="primary" onClick={openNew}>
          New project
        </Button>
      </div>

      <div className="toolbar" role="search" aria-label="Filter projects">
        <div className="grow">
          <Input
            allowClear
            placeholder="Search by project or owner"
            aria-label="Search projects"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="fixed">
          <Select<ProjectStatus>
            allowClear
            style={{ width: '100%' }}
            placeholder="All statuses"
            aria-label="Filter by status"
            options={statusOptions}
            value={status}
            onChange={v => setStatus(v)}
          />
        </div>
        <div className="fixed">
          <Select<SortOrder>
            style={{ width: '100%' }}
            aria-label="Sort by due date"
            value={order}
            onChange={setOrder}
            options={[
              { value: 'ascend', label: 'Due date: earliest first' },
              { value: 'descend', label: 'Due date: latest first' }
            ]}
          />
        </div>
      </div>

      <Table<Project>
        rowKey="id"
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 8, hideOnSinglePage: true, showSizeChanger: false }}
        showSorterTooltip={false}
        onChange={(_p, _f, sorter) => {
          const s = Array.isArray(sorter) ? sorter[0] : sorter
          setOrder(s?.order === 'descend' ? 'descend' : 'ascend')
        }}
        locale={{
          emptyText: filtersActive ? (
            <Empty description="No projects match your filters">
              <Button onClick={clearFilters}>Clear filters</Button>
            </Empty>
          ) : (
            <Empty description="No projects yet">
              <Button type="primary" onClick={openNew}>
                New project
              </Button>
            </Empty>
          )
        }}
      />

      <ProjectModal
        open={modalOpen}
        project={editing}
        onCancel={() => setModalOpen(false)}
        onSave={save}
        afterClose={restoreFocus}
      />
    </div>
  )
}
