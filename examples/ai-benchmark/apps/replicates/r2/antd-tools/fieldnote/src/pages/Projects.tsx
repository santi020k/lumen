import { useMemo, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { App as AntApp, Badge, Button, Dropdown, Empty, Flex, Input, Progress, Select, Table, Typography } from 'antd'
import type { TableProps } from 'antd'
import { members } from '../data'
import type { Project, ProjectStatus } from '../data'
import { STATUS_BADGE, STATUS_LABEL, formatDate, memberName, useMediaQuery } from '../lib'
import { ProjectModal } from '../components/ProjectModal'
import type { ProjectFormValues } from '../components/ProjectModal'

interface ProjectsProps {
  projects: Project[]
  setProjects: Dispatch<SetStateAction<Project[]>>
}

type StatusFilter = ProjectStatus | 'all'
type DueSort = 'ascend' | 'descend'

const NEW_BUTTON_ID = 'new-project-button'
const focusById = (id: string) => window.setTimeout(() => document.getElementById(id)?.focus(), 0)

const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  ...(Object.keys(STATUS_LABEL) as ProjectStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] }))
]

const sortOptions: { value: DueSort; label: string }[] = [
  { value: 'ascend', label: 'Due date: earliest first' },
  { value: 'descend', label: 'Due date: latest first' }
]

export function Projects({ projects, setProjects }: ProjectsProps) {
  const { message, modal } = AntApp.useApp()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [dueSort, setDueSort] = useState<DueSort>('ascend')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [returnFocusId, setReturnFocusId] = useState(NEW_BUTTON_ID)

  const filtersActive = query.trim() !== '' || status !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = projects.filter((p) => {
      if (status !== 'all' && p.status !== status) return false
      if (!q) return true
      return [p.name, memberName(members, p.ownerId), p.description].some((text) => text.toLowerCase().includes(q))
    })
    rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    if (dueSort === 'descend') rows.reverse()
    return rows
  }, [projects, query, status, dueSort])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const openCreate = () => {
    setEditing(null)
    setReturnFocusId(NEW_BUTTON_ID)
    setDialogOpen(true)
  }

  const openEdit = (project: Project) => {
    setEditing(project)
    setReturnFocusId(`actions-${project.id}`)
    setDialogOpen(true)
  }

  const submit = (values: ProjectFormValues) => {
    const dueDate = values.dueDate.format('YYYY-MM-DD')
    const description = values.description?.trim() ?? ''
    if (editing) {
      const id = editing.id
      setProjects((list) =>
        list.map((p) =>
          p.id === id
            ? { ...p, name: values.name.trim(), ownerId: values.ownerId, status: values.status, dueDate, budget: values.budget, description }
            : p
        )
      )
      void message.success('Project updated')
    } else {
      const created: Project = {
        id: `p${Date.now()}`,
        name: values.name.trim(),
        ownerId: values.ownerId,
        status: values.status,
        dueDate,
        progress: values.status === 'done' ? 100 : 0,
        budget: values.budget,
        spent: 0,
        description
      }
      setProjects((list) => [created, ...list])
      void message.success('Project created')
    }
    setDialogOpen(false)
  }

  const confirmDelete = (project: Project) => {
    let deleted = false
    modal.confirm({
      title: `Delete “${project.name}”?`,
      content: 'This project will be removed. This action cannot be undone.',
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      autoFocusButton: 'cancel',
      onOk: () => {
        deleted = true
        setProjects((list) => list.filter((p) => p.id !== project.id))
        void message.success('Project deleted')
      },
      afterClose: () => {
        focusById(deleted ? NEW_BUTTON_ID : `actions-${project.id}`)
      }
    })
  }

  const onTableChange: TableProps<Project>['onChange'] = (_pagination, _filters, sorter) => {
    const current = Array.isArray(sorter) ? sorter[0] : sorter
    setDueSort(current?.order === 'descend' ? 'descend' : 'ascend')
  }

  const columns: TableProps<Project>['columns'] = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (_: string, p) => (
        <Flex vertical>
          <Typography.Text strong className="break">
            {p.name}
          </Typography.Text>
          {isMobile && (
            <Typography.Text type="secondary">
              {memberName(members, p.ownerId)} · {p.progress}% complete
            </Typography.Text>
          )}
        </Flex>
      )
    },
    {
      title: 'Owner',
      key: 'owner',
      responsive: ['md'],
      render: (_: unknown, p) => memberName(members, p.ownerId)
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value: ProjectStatus) => <Badge status={STATUS_BADGE[value]} text={STATUS_LABEL[value]} />
    },
    {
      title: 'Due date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      sorter: true,
      sortOrder: dueSort,
      sortDirections: ['ascend', 'descend'],
      render: (value: string) => <time dateTime={value}>{formatDate(value)}</time>
    },
    {
      title: 'Progress',
      dataIndex: 'progress',
      key: 'progress',
      responsive: ['md'],
      width: 180,
      render: (value: number, p) => <Progress percent={value} size="small" aria-label={`${p.name} progress`} />
    },
    {
      title: <span className="visually-hidden">Actions</span>,
      key: 'actions',
      align: 'right',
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
          <Button id={`actions-${p.id}`} aria-label={`Actions for ${p.name}`} aria-haspopup="menu">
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
          Projects
        </Typography.Title>
        <Button id={NEW_BUTTON_ID} type="primary" onClick={openCreate}>
          New project
        </Button>
      </Flex>

      <div className="toolbar" role="search" aria-label="Filter projects" style={{ gap: 12 }}>
        <div className="toolbar-search">
          <label className="visually-hidden" htmlFor="project-search">
            Search projects
          </label>
          <Input
            id="project-search"
            allowClear
            placeholder="Search by name, owner or description"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="toolbar-select">
          <label className="visually-hidden" htmlFor="status-filter">
            Filter by status
          </label>
          <Select
            id="status-filter"
            style={{ width: '100%' }}
            value={status}
            options={statusFilterOptions}
            onChange={(value: StatusFilter) => setStatus(value)}
          />
        </div>
        <div className="toolbar-select">
          <label className="visually-hidden" htmlFor="due-sort">
            Sort by due date
          </label>
          <Select
            id="due-sort"
            style={{ width: '100%' }}
            value={dueSort}
            options={sortOptions}
            onChange={(value: DueSort) => setDueSort(value)}
          />
        </div>
      </div>

      <Typography.Text type="secondary" role="status">
        Showing {visible.length} of {projects.length} projects
      </Typography.Text>

      <Table<Project>
        rowKey="id"
        columns={columns}
        dataSource={visible}
        pagination={false}
        onChange={onTableChange}
        locale={{
          emptyText: (
            <Empty
              description={filtersActive ? 'No projects match your filters' : 'There are no projects yet'}
            >
              {filtersActive && <Button onClick={clearFilters}>Clear filters</Button>}
            </Empty>
          )
        }}
      />

      <ProjectModal
        open={dialogOpen}
        project={editing}
        onCancel={() => setDialogOpen(false)}
        onSubmit={submit}
        afterClose={() => focusById(returnFocusId)}
      />
    </Flex>
  )
}
