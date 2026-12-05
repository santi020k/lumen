import { useMemo, useRef, useState } from 'react'
import { App, Button, Card, Dropdown, Empty, Flex, Grid, Input, Progress, Select, Table, Typography } from 'antd'
import type { InputRef, MenuProps, TableColumnsType, TableProps } from 'antd'
import type { Member, Project, ProjectStatus } from '../data'
import { MemberAvatar, PageHeader, StatusBadge } from '../components/common'
import { MoreIcon, PlusIcon, SearchIcon } from '../components/Icons'
import { ProjectFormModal } from '../components/ProjectFormModal'
import { formatDueDate, isOverdue, STATUS_OPTIONS } from '../lib/format'

type StatusFilter = ProjectStatus | 'all'
type SortOrder = 'ascend' | 'descend'

interface ProjectsPageProps {
  projects: Project[]
  members: Member[]
  onCreate: (project: Project) => void
  onUpdate: (project: Project) => void
  onDelete: (id: string) => void
}

const ACTION_ITEMS: MenuProps['items'] = [
  { key: 'edit', label: 'Edit' },
  { type: 'divider' },
  { key: 'delete', label: 'Delete', danger: true }
]

const actionButtonId = (id: string) => `project-actions-${id}`

const DueDate = ({ project }: { project: Project }) => (
  <Flex vertical>
    <time dateTime={project.dueDate}>{formatDueDate(project.dueDate)}</time>
    {isOverdue(project.dueDate, project.status) && <Typography.Text type="danger">Overdue</Typography.Text>}
  </Flex>
)

const Owner = ({ member }: { member: Member | undefined }) => (
  <Flex align="center" gap="small" className="fn-min-0">
    <MemberAvatar member={member} size="small" />
    <Typography.Text ellipsis>{member?.name ?? 'Unassigned'}</Typography.Text>
  </Flex>
)

export function ProjectsPage({ projects, members, onCreate, onUpdate, onDelete }: ProjectsPageProps) {
  const { message, modal } = App.useApp()
  const screens = Grid.useBreakpoint()
  // Below 992px the six-column table gets cramped, so rows switch to a stacked summary.
  const isNarrow = screens.lg === false

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortOrder, setSortOrder] = useState<SortOrder>('ascend')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Project | undefined>(undefined)
  // Bumped on every open so the dialog's form remounts with fresh initial values.
  const [formSession, setFormSession] = useState(0)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<InputRef>(null)
  const returnFocusId = useRef<string | null>(null)

  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = projects.filter((project) => {
      if (statusFilter !== 'all' && project.status !== statusFilter) return false
      if (!query) return true
      const owner = memberById.get(project.ownerId)?.name ?? ''
      return `${project.name} ${owner} ${project.description}`.toLowerCase().includes(query)
    })
    const direction = sortOrder === 'ascend' ? 1 : -1
    return [...filtered].sort((a, b) => a.dueDate.localeCompare(b.dueDate) * direction)
  }, [projects, search, statusFilter, sortOrder, memberById])

  const hasFilters = search.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const focusById = (id: string | null) => {
    const target = id ? document.getElementById(id) : null
    ;(target ?? newButtonRef.current)?.focus()
  }

  const openCreate = () => {
    setEditing(undefined)
    returnFocusId.current = null
    setFormSession((value) => value + 1)
    setModalOpen(true)
  }

  const openEdit = (project: Project) => {
    setEditing(project)
    returnFocusId.current = actionButtonId(project.id)
    setFormSession((value) => value + 1)
    setModalOpen(true)
  }

  const confirmDelete = (project: Project) => {
    let deleted = false
    modal.confirm({
      title: `Delete “${project.name}”?`,
      content: 'The project and its details will be removed from Fieldnote. This cannot be undone.',
      okText: 'Delete project',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      focusable: { autoFocusButton: 'cancel' },
      onOk: () => {
        deleted = true
        onDelete(project.id)
        message.success('Project deleted')
      },
      afterClose: () => focusById(deleted ? null : actionButtonId(project.id))
    })
  }

  const handleSubmit = (project: Project) => {
    if (editing) {
      onUpdate(project)
      message.success('Project updated')
    } else {
      onCreate(project)
      message.success('Project created')
    }
    setModalOpen(false)
  }

  const handleTableChange: TableProps<Project>['onChange'] = (_pagination, _filters, sorter, extra) => {
    if (extra.action !== 'sort' || Array.isArray(sorter)) return
    setSortOrder(sorter.order ?? (sortOrder === 'ascend' ? 'descend' : 'ascend'))
  }

  const renderActions = (project: Project) => (
    <Dropdown
      trigger={['click']}
      autoFocus
      placement="bottomRight"
      menu={{
        items: ACTION_ITEMS,
        onClick: ({ key }) => {
          if (key === 'edit') openEdit(project)
          if (key === 'delete') confirmDelete(project)
        }
      }}
    >
      <Button
        id={actionButtonId(project.id)}
        type="text"
        icon={<MoreIcon />}
        aria-label={`Actions for ${project.name}`}
        aria-haspopup="menu"
      />
    </Dropdown>
  )

  const actionsColumn: TableColumnsType<Project>[number] = {
    key: 'actions',
    title: <span className="fn-visually-hidden">Actions</span>,
    width: 56,
    align: 'right',
    render: (_value, project) => renderActions(project)
  }

  const wideColumns: TableColumnsType<Project> = [
    {
      key: 'name',
      title: 'Project',
      dataIndex: 'name',
      render: (_value, project) => (
        <Flex vertical className="fn-min-0">
          <Typography.Text strong>{project.name}</Typography.Text>
          {project.description && (
            <Typography.Text type="secondary" ellipsis={{ tooltip: project.description }} className="fn-cell-desc">
              {project.description}
            </Typography.Text>
          )}
        </Flex>
      )
    },
    {
      key: 'owner',
      title: 'Owner',
      dataIndex: 'ownerId',
      width: 190,
      render: (_value, project) => <Owner member={memberById.get(project.ownerId)} />
    },
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      width: 120,
      render: (_value, project) => <StatusBadge status={project.status} />
    },
    {
      key: 'dueDate',
      title: 'Due date',
      dataIndex: 'dueDate',
      width: 140,
      sorter: true,
      sortOrder,
      sortDirections: ['ascend', 'descend'],
      showSorterTooltip: false,
      render: (_value, project) => <DueDate project={project} />
    },
    {
      key: 'progress',
      title: 'Progress',
      dataIndex: 'progress',
      width: 170,
      render: (_value, project) => (
        <Progress percent={project.progress} size="small" aria-label={`${project.name} progress`} />
      )
    },
    actionsColumn
  ]

  const narrowColumns: TableColumnsType<Project> = [
    {
      key: 'name',
      title: 'Project',
      render: (_value, project) => (
        <Flex vertical gap={4} className="fn-min-0">
          <Typography.Text strong>{project.name}</Typography.Text>
          <Owner member={memberById.get(project.ownerId)} />
          <Flex gap="small" wrap align="center">
            <StatusBadge status={project.status} />
            <Typography.Text type="secondary" aria-hidden="true">
              ·
            </Typography.Text>
            <Typography.Text type="secondary">
              Due <DueDate project={project} />
            </Typography.Text>
          </Flex>
          <Progress percent={project.progress} size="small" aria-label={`${project.name} progress`} />
        </Flex>
      )
    },
    actionsColumn
  ]

  const emptyState = hasFilters ? (
    <Empty description="No projects match your search or status filter.">
      <Button onClick={clearFilters}>Clear filters</Button>
    </Empty>
  ) : (
    <Empty description="No projects yet.">
      <Button type="primary" onClick={openCreate}>
        Create a project
      </Button>
    </Empty>
  )

  return (
    <>
      <PageHeader
        title="Projects"
        description="Search, filter and manage every project your team is tracking."
        extra={
          <Button ref={newButtonRef} type="primary" icon={<PlusIcon />} onClick={openCreate}>
            New project
          </Button>
        }
      />

      <Card className="fn-section">
        <search className="fn-toolbar" aria-label="Filter projects">
          <Input
            ref={searchRef}
            className="fn-toolbar-search"
            aria-label="Search projects"
            placeholder="Search by name, owner or description"
            prefix={<SearchIcon />}
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select<StatusFilter>
            className="fn-toolbar-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]}
          />
          <Select<SortOrder>
            className="fn-toolbar-select"
            aria-label="Sort by due date"
            value={sortOrder}
            onChange={setSortOrder}
            options={[
              { value: 'ascend', label: 'Due date: soonest first' },
              { value: 'descend', label: 'Due date: latest first' }
            ]}
          />
        </search>

        <Typography.Paragraph type="secondary" className="fn-result-count" role="status">
          Showing {visibleProjects.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
        </Typography.Paragraph>

        <Table<Project>
          rowKey="id"
          tableLayout="fixed"
          columns={isNarrow ? narrowColumns : wideColumns}
          dataSource={visibleProjects}
          onChange={handleTableChange}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: emptyState }}
          caption={<span className="fn-visually-hidden">Projects, sorted by due date</span>}
        />
      </Card>

      <ProjectFormModal
        key={formSession}
        open={modalOpen}
        project={editing}
        members={members}
        onCancel={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        afterClose={() => focusById(returnFocusId.current)}
      />
    </>
  )
}
