import { useMemo, useRef, useState } from 'react'
import { App, Badge, Button, Dropdown, Empty, Flex, Form, Grid, Input, Progress, Select, Table, Typography } from 'antd'
import type { MenuProps, TableColumnsType, TableProps } from 'antd'
import type { Member, Project, ProjectStatus } from '../data'
import type { Density } from '../theme'
import { MemberAvatar } from '../components/MemberAvatar'
import { PageHeader } from '../components/PageHeader'
import { ProjectFormModal, type ProjectFormValues } from '../components/ProjectFormModal'
import { STATUS_META, STATUS_OPTIONS, formatDate, makeId } from '../utils'

type DueSort = 'ascend' | 'descend' | null
type StatusFilter = ProjectStatus | 'all'

interface ProjectsProps {
  projects: Project[]
  members: Member[]
  density: Density
  onCreate: (project: Project) => void
  onUpdate: (project: Project) => void
  onDelete: (project: Project) => void
}

const SORT_OPTIONS = [
  { value: 'none', label: 'Default order' },
  { value: 'ascend', label: 'Due date: earliest first' },
  { value: 'descend', label: 'Due date: latest first' }
]

export function Projects({ projects, members, density, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const { message, modal } = App.useApp()
  const screens = Grid.useBreakpoint()
  const isNarrow = screens.md !== true

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dueSort, setDueSort] = useState<DueSort>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const actionButtons = useRef(new Map<string, HTMLButtonElement>())
  const returnFocusTo = useRef<string | null>(null)

  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const filtersActive = search.trim() !== '' || statusFilter !== 'all'

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (!query) return true
      const owner = memberById.get(p.ownerId)?.name ?? ''
      return [p.name, owner, p.description].some((text) => text.toLowerCase().includes(query))
    })
  }, [projects, search, statusFilter, memberById])

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
  }

  const focusReturnTarget = () => {
    const id = returnFocusTo.current
    returnFocusTo.current = null
    const target = id ? actionButtons.current.get(id) : undefined
    if (target?.isConnected) target.focus()
    else newButtonRef.current?.focus()
  }

  const openCreate = () => {
    returnFocusTo.current = null
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (project: Project) => {
    returnFocusTo.current = project.id
    setEditing(project)
    setModalOpen(true)
  }

  const confirmDelete = (project: Project) => {
    returnFocusTo.current = project.id
    modal.confirm({
      title: `Delete “${project.name}”?`,
      content: 'This permanently removes the project and its details. This cannot be undone.',
      okText: 'Delete project',
      cancelText: 'Cancel',
      okButtonProps: { danger: true },
      focusable: { autoFocusButton: 'cancel' },
      onOk: () => {
        onDelete(project)
        message.success('Project deleted')
      },
      afterClose: () => {
        // Defer so the deleted row has been removed before choosing a focus target.
        window.setTimeout(focusReturnTarget, 0)
      }
    })
  }

  const handleSubmit = (values: ProjectFormValues) => {
    const description = values.description?.trim() ?? ''
    if (editing) {
      onUpdate({ ...editing, ...values, description })
      message.success('Project updated')
    } else {
      onCreate({
        id: makeId('p'),
        name: values.name,
        ownerId: values.ownerId,
        status: values.status,
        dueDate: values.dueDate,
        budget: values.budget,
        description,
        progress: 0,
        spent: 0
      })
      message.success('Project created')
    }
    setModalOpen(false)
  }

  const onTableChange: TableProps<Project>['onChange'] = (_pagination, _filters, sorter) => {
    const current = Array.isArray(sorter) ? sorter[0] : sorter
    if (current && current.columnKey === 'dueDate') setDueSort(current.order ?? null)
    else if (current && !current.order) setDueSort(null)
  }

  const renderActions = (project: Project) => {
    const items: MenuProps['items'] = [
      { key: 'edit', label: 'Edit' },
      { type: 'divider' },
      { key: 'delete', label: 'Delete', danger: true }
    ]
    return (
      <Dropdown
        trigger={['click']}
        autoFocus
        placement="bottomRight"
        menu={{
          items,
          onClick: ({ key }) => {
            if (key === 'edit') openEdit(project)
            if (key === 'delete') confirmDelete(project)
          }
        }}
      >
        <Button
          size="small"
          aria-haspopup="menu"
          aria-label={`Actions for ${project.name}`}
          ref={(el) => {
            if (el instanceof HTMLButtonElement) actionButtons.current.set(project.id, el)
            else actionButtons.current.delete(project.id)
          }}
        >
          Actions <span aria-hidden="true">▾</span>
        </Button>
      </Dropdown>
    )
  }

  const columns: TableColumnsType<Project> = [
    {
      title: 'Project',
      dataIndex: 'name',
      key: 'name',
      render: (_value, p) => {
        const owner = memberById.get(p.ownerId)
        return (
          <Flex vertical gap={4} style={{ minWidth: 0 }}>
            <Typography.Text strong>{p.name}</Typography.Text>
            {isNarrow && (
              <>
                <Typography.Text type="secondary">
                  {owner?.name ?? 'Unassigned'} · Due {formatDate(p.dueDate)}
                </Typography.Text>
                <Progress percent={p.progress} size="small" aria-label={`${p.name} progress`} />
              </>
            )}
          </Flex>
        )
      }
    },
    {
      title: 'Owner',
      dataIndex: 'ownerId',
      key: 'owner',
      responsive: ['md'],
      render: (_value, p) => {
        const owner = memberById.get(p.ownerId)
        return (
          <Flex align="center" gap="small">
            <MemberAvatar member={owner} size="small" />
            <Typography.Text>{owner?.name ?? 'Unassigned'}</Typography.Text>
          </Flex>
        )
      }
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (_value, p) => <Badge status={STATUS_META[p.status].badge} text={STATUS_META[p.status].label} />
    },
    {
      title: 'Due date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      responsive: ['md'],
      sorter: (a, b) => a.dueDate.localeCompare(b.dueDate),
      sortOrder: dueSort,
      sortDirections: ['ascend', 'descend'],
      render: (_value, p) => <time dateTime={p.dueDate}>{formatDate(p.dueDate)}</time>
    },
    {
      title: 'Progress',
      dataIndex: 'progress',
      key: 'progress',
      responsive: ['md'],
      width: 180,
      render: (_value, p) => <Progress percent={p.progress} size="small" aria-label={`${p.name} progress`} />
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'actions',
      align: 'right',
      width: 110,
      render: (_value, p) => renderActions(p)
    }
  ]

  // When the due-date column is hidden on narrow screens, sort the data ourselves.
  const dataSource = useMemo(() => {
    if (!isNarrow || dueSort === null) return filtered
    const sorted = [...filtered].sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    return dueSort === 'descend' ? sorted.reverse() : sorted
  }, [filtered, isNarrow, dueSort])

  const emptyState = (
    <Empty
      description={filtersActive ? 'No projects match your search or filter.' : 'No projects yet.'}
    >
      {filtersActive ? (
        <Button onClick={clearFilters}>Clear filters</Button>
      ) : (
        <Button type="primary" onClick={openCreate}>
          New project
        </Button>
      )}
    </Empty>
  )

  return (
    <div className="page">
      <PageHeader
        title="Projects"
        description="Search, filter and manage every project."
        extra={
          <Button type="primary" ref={newButtonRef} onClick={openCreate}>
            New project
          </Button>
        }
      />

      <section aria-label="Filters" className="toolbar">
        <Form layout="vertical" component="div" className="toolbar-form">
          <Form.Item label="Search" htmlFor="project-search" className="toolbar-item toolbar-search">
            <Input
              id="project-search"
              type="search"
              placeholder="Name, owner or description"
              value={search}
              allowClear
              onChange={(e) => setSearch(e.target.value)}
            />
          </Form.Item>
          <Form.Item label="Status" htmlFor="project-status" className="toolbar-item">
            <Select<StatusFilter>
              id="project-status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]}
            />
          </Form.Item>
          <Form.Item label="Sort" htmlFor="project-sort" className="toolbar-item">
            <Select<string>
              id="project-sort"
              value={dueSort ?? 'none'}
              onChange={(value) => setDueSort(value === 'ascend' || value === 'descend' ? value : null)}
              options={SORT_OPTIONS}
            />
          </Form.Item>
        </Form>
      </section>

      <p className="sr-only" aria-live="polite">
        {filtered.length === 1 ? '1 project shown' : `${filtered.length} projects shown`}
      </p>

      <Table<Project>
        rowKey="id"
        columns={columns}
        dataSource={dataSource}
        onChange={onTableChange}
        size={density === 'compact' || isNarrow ? 'small' : 'large'}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        locale={{ emptyText: emptyState }}
        showSorterTooltip={false}
      />

      <ProjectFormModal
        open={modalOpen}
        project={editing}
        members={members}
        onCancel={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        afterClose={focusReturnTarget}
      />
    </div>
  )
}
