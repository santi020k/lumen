import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Paper,
  Progress,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { members, type Project } from './data'
import { useDensity } from './density'
import { ProjectForm, type ProjectValues } from './ProjectForm'
import { formatDate, isStatus, statusMeta, statusOptions } from './utils'
import classes from './App.module.css'

interface Props {
  projects: Project[]
  setProjects: Dispatch<SetStateAction<Project[]>>
}

type SortDir = 'asc' | 'desc'

const statusFilterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const sortOptions = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

function ownerName(id: string): string {
  return members.find((m) => m.id === id)?.name ?? 'Unassigned'
}

export function ProjectsPage({ projects, setProjects }: Props) {
  const { gap, rowSpacing } = useDensity()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string>('all')
  const [sort, setSort] = useState<SortDir>('asc')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const returnRef = useRef<HTMLElement | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => (status === 'all' ? true : p.status === status))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || ownerName(p.ownerId).toLowerCase().includes(q))
      .sort((a, b) => (sort === 'asc' ? 1 : -1) * a.dueDate.localeCompare(b.dueDate))
  }, [projects, query, status, sort])

  const filtersActive = query !== '' || status !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const restoreFocus = () => {
    const el = returnRef.current
    if (el && el.isConnected) el.focus()
    else newButtonRef.current?.focus()
  }

  const openNew = () => {
    returnRef.current = newButtonRef.current
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (p: Project, trigger: HTMLElement | null) => {
    returnRef.current = trigger
    setEditing(p)
    setFormOpen(true)
  }
  const openDelete = (p: Project, trigger: HTMLElement | null) => {
    returnRef.current = trigger
    setDeleting(p)
    setDeleteOpen(true)
  }

  const save = (values: ProjectValues) => {
    if (editing) {
      setProjects((list) => list.map((p) => (p.id === editing.id ? { ...p, ...values } : p)))
      notifications.show({ title: 'Project updated', message: values.name })
    } else {
      const created: Project = {
        id: crypto.randomUUID(),
        progress: 0,
        spent: 0,
        ...values
      }
      setProjects((list) => [...list, created])
      notifications.show({ title: 'Project created', message: values.name })
    }
    setFormOpen(false)
  }

  const confirmDelete = () => {
    if (!deleting) return
    const id = deleting.id
    setProjects((list) => list.filter((p) => p.id !== id))
    setDeleteOpen(false)
    notifications.show({ title: 'Project deleted', message: deleting.name })
  }

  return (
    <Stack gap={gap}>
      <Group justify="space-between" align="flex-end">
        <Title order={1} size="h2">
          Projects
        </Title>
        <Button ref={newButtonRef} onClick={openNew}>
          New project
        </Button>
      </Group>

      <div className={classes.filters} role="search" aria-label="Filter projects">
        <TextInput
          aria-label="Search projects"
          placeholder="Search by name or owner"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <Select
          aria-label="Filter by status"
          data={statusFilterOptions}
          value={status}
          onChange={(v) => setStatus(v ?? 'all')}
          allowDeselect={false}
        />
        <Select
          aria-label="Sort by due date"
          data={sortOptions}
          value={sort}
          onChange={(v) => setSort(v === 'desc' ? 'desc' : 'asc')}
          allowDeselect={false}
        />
      </div>

      {visible.length === 0 ? (
        <Paper withBorder p="xl" component="section" aria-label="No results">
          <Stack align="center" gap="sm">
            <Title order={2} size="h4">
              No projects found
            </Title>
            <Text size="sm" ta="center">
              {filtersActive
                ? 'No projects match your search or filters.'
                : 'There are no projects yet. Create the first one.'}
            </Text>
            {filtersActive && (
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </Stack>
        </Paper>
      ) : (
        <Paper withBorder>
          <Table verticalSpacing={rowSpacing} horizontalSpacing="sm" highlightOnHover layout="fixed">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Name</Table.Th>
                <Table.Th visibleFrom="sm">Owner</Table.Th>
                <Table.Th w={110}>Status</Table.Th>
                <Table.Th visibleFrom="sm" w={130}>
                  Due date
                </Table.Th>
                <Table.Th visibleFrom="sm" w={160}>
                  Progress
                </Table.Th>
                <Table.Th w={52}>
                  <span className="mantine-visually-hidden">Actions</span>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((p) => (
                <ProjectRow key={p.id} project={p} onEdit={openEdit} onDelete={openDelete} />
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      <Modal
        opened={formOpen}
        onClose={() => setFormOpen(false)}
        onExitTransitionEnd={restoreFocus}
        returnFocus={false}
        title={editing ? 'Edit project' : 'New project'}
        centered
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <ProjectForm project={editing} onCancel={() => setFormOpen(false)} onSubmit={save} />
      </Modal>

      <Modal
        opened={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onExitTransitionEnd={restoreFocus}
        returnFocus={false}
        title="Delete project"
        centered
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <Text size="sm">
          Delete <strong>{deleting?.name}</strong>? This cannot be undone.
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setDeleteOpen(false)} data-autofocus>
            Cancel
          </Button>
          <Button color="red.9" onClick={confirmDelete}>
            Delete
          </Button>
        </Group>
      </Modal>
    </Stack>
  )
}

interface RowProps {
  project: Project
  onEdit: (p: Project, trigger: HTMLElement | null) => void
  onDelete: (p: Project, trigger: HTMLElement | null) => void
}

function ProjectRow({ project: p, onEdit, onDelete }: RowProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const meta = statusMeta[p.status]
  return (
    <Table.Tr>
      <Table.Td>
        <Text size="sm" fw={500} c="var(--mantine-color-bright)">
          {p.name}
        </Text>
        <Text size="xs" hiddenFrom="sm">
          {ownerName(p.ownerId)} · <span className={classes.nowrap}>{formatDate(p.dueDate)}</span>
        </Text>
      </Table.Td>
      <Table.Td visibleFrom="sm">
        <Text size="sm">{ownerName(p.ownerId)}</Text>
      </Table.Td>
      <Table.Td>
        <Badge color={meta.color} variant="filled" autoContrast={false}>
          {isStatus(p.status) ? meta.label : p.status}
        </Badge>
      </Table.Td>
      <Table.Td visibleFrom="sm" className={classes.nowrap}>
        <Text size="sm">{formatDate(p.dueDate)}</Text>
      </Table.Td>
      <Table.Td visibleFrom="sm">
        <Group gap="xs" wrap="nowrap">
          <Progress value={p.progress} color="#1864ab" aria-label={`${p.name} progress`} flex={1} />
          <Text size="xs" className={classes.nowrap}>
            {p.progress}%
          </Text>
        </Group>
      </Table.Td>
      <Table.Td>
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <ActionIcon ref={triggerRef} variant="default" aria-label={`Actions for ${p.name}`}>
              <span aria-hidden="true">⋯</span>
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item onClick={() => onEdit(p, triggerRef.current)}>Edit</Menu.Item>
            <Menu.Item className={classes.danger} onClick={() => onDelete(p, triggerRef.current)}>
              Delete
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Table.Td>
    </Table.Tr>
  )
}
