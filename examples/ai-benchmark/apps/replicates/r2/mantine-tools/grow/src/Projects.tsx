import { useRef, useState } from 'react'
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
  Title,
  VisuallyHidden
} from '@mantine/core'
import { members } from './data'
import type { Project, ProjectStatus } from './data'
import { formatDate, STATUS_META, STATUS_OPTIONS, toast } from './format'
import { DotsIcon, PlusIcon } from './icons'
import { ProjectFormModal } from './ProjectFormModal'
import type { ProjectInput } from './ProjectFormModal'

interface ProjectsProps {
  projects: Project[]
  onChange: (projects: Project[]) => void
}

type StatusFilter = 'all' | ProjectStatus
type SortOrder = 'asc' | 'desc'

const FILTER_OPTIONS = [{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]
const SORT_OPTIONS = [
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

function isStatusFilter(value: string | null): value is StatusFilter {
  return FILTER_OPTIONS.some(option => option.value === value)
}

function isSortOrder(value: string | null): value is SortOrder {
  return value === 'asc' || value === 'desc'
}

export function Projects({ projects, onChange }: ProjectsProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortOrder>('asc')

  const [formOpened, setFormOpened] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteOpened, setDeleteOpened] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const newButtonRef = useRef<HTMLButtonElement | null>(null)

  const query = search.trim().toLowerCase()
  const visible = projects
    .filter(project => {
      const owner = members.find(member => member.id === project.ownerId)?.name ?? ''
      const matches = !query || project.name.toLowerCase().includes(query) || owner.toLowerCase().includes(query)
      return matches && (status === 'all' || project.status === status)
    })
    .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))

  const filtersActive = query !== '' || status !== 'all'

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
  }

  // The trigger may be unmounted (a deleted row) or replaced, so focus is restored by hand once the dialog is gone.
  const restoreFocus = () => {
    const trigger = triggerRef.current
    const target = trigger && trigger.isConnected ? trigger : newButtonRef.current
    target?.focus()
  }

  const openCreate = (trigger: HTMLElement) => {
    triggerRef.current = trigger
    setEditing(null)
    setFormOpened(true)
  }

  const openEdit = (project: Project) => {
    triggerRef.current = document.getElementById(`actions-${project.id}`)
    setEditing(project)
    setFormOpened(true)
  }

  const openDelete = (project: Project) => {
    triggerRef.current = document.getElementById(`actions-${project.id}`)
    setDeleting(project)
    setDeleteOpened(true)
  }

  const save = (input: ProjectInput) => {
    if (editing) {
      onChange(projects.map(project => (project.id === editing.id ? { ...project, ...input } : project)))
      toast('Project updated')
    } else {
      const created: Project = { id: `p${Date.now()}`, progress: 0, spent: 0, ...input }
      onChange([...projects, created])
      toast('Project created')
    }
    setFormOpened(false)
  }

  const confirmDelete = () => {
    if (deleting) {
      onChange(projects.filter(project => project.id !== deleting.id))
      toast('Project deleted')
    }
    setDeleteOpened(false)
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1} size="h2">
            Projects
          </Title>
          <Text size="sm">Search, filter and manage every project.</Text>
        </div>
        <Button ref={newButtonRef} leftSection={<PlusIcon />} onClick={event => openCreate(event.currentTarget)}>
          New project
        </Button>
      </Group>

      <Group align="flex-end" gap="md" role="search" aria-label="Filter projects">
        <TextInput
          label="Search"
          placeholder="Search by project or owner"
          value={search}
          onChange={event => setSearch(event.currentTarget.value)}
          style={{ flex: '1 1 14rem' }}
        />
        <Select
          label="Status"
          placeholder="Filter by status"
          allowDeselect={false}
          data={FILTER_OPTIONS}
          value={status}
          onChange={value => {
            if (isStatusFilter(value)) setStatus(value)
          }}
          style={{ flex: '1 1 10rem' }}
        />
        <Select
          label="Sort"
          placeholder="Sort projects"
          allowDeselect={false}
          data={SORT_OPTIONS}
          value={sort}
          onChange={value => {
            if (isSortOrder(value)) setSort(value)
          }}
          style={{ flex: '1 1 14rem' }}
        />
      </Group>

      {visible.length === 0 ? (
        <Paper withBorder p="xl" radius="md">
          <Stack align="center" gap="sm">
            <Title order={2} size="h4">
              {filtersActive ? 'No projects match your filters' : 'No projects yet'}
            </Title>
            <Text size="sm" ta="center">
              {filtersActive ? 'Try a different search term or status.' : 'Create your first project to get started.'}
            </Text>
            {filtersActive ? (
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={event => openCreate(event.currentTarget)}>New project</Button>
            )}
          </Stack>
        </Paper>
      ) : (
        <Paper withBorder radius="md">
          <Table.ScrollContainer minWidth={640} type="native" tabIndex={0} role="region" aria-label="Projects table">
            <Table verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Name</Table.Th>
                  <Table.Th scope="col">Owner</Table.Th>
                  <Table.Th scope="col">Status</Table.Th>
                  <Table.Th scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                    Due date
                  </Table.Th>
                  <Table.Th scope="col">Progress</Table.Th>
                  <Table.Th scope="col" w={1}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map(project => {
                  const owner = members.find(member => member.id === project.ownerId)
                  const meta = STATUS_META[project.status]
                  return (
                    <Table.Tr key={project.id}>
                      <Table.Th scope="row" fw={600}>
                        {project.name}
                      </Table.Th>
                      <Table.Td>{owner?.name ?? 'Unassigned'}</Table.Td>
                      <Table.Td>
                        <Badge color={meta.color} autoContrast>
                          {meta.label}
                        </Badge>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                      </Table.Td>
                      <Table.Td>
                        <Group gap="xs" wrap="nowrap">
                          <Progress
                            value={project.progress}
                            aria-label={`${project.name} progress`}
                            style={{ flex: 1, minWidth: 72 }}
                          />
                          <Text size="sm" w={36} ta="end">
                            {project.progress}%
                          </Text>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Menu position="bottom-end" shadow="md" width={160} withinPortal>
                          <Menu.Target>
                            <ActionIcon
                              id={`actions-${project.id}`}
                              variant="default"
                              aria-label={`Actions for ${project.name}`}
                            >
                              <DotsIcon />
                            </ActionIcon>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item onClick={() => openEdit(project)}>Edit</Menu.Item>
                            <Menu.Item c="var(--mantine-color-red-text)" onClick={() => openDelete(project)}>
                              Delete
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      </Table.Td>
                    </Table.Tr>
                  )
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}

      <ProjectFormModal
        opened={formOpened}
        project={editing}
        onClose={() => setFormOpened(false)}
        onExited={restoreFocus}
        onSave={save}
      />

      <Modal
        opened={deleteOpened}
        onClose={() => setDeleteOpened(false)}
        onExitTransitionEnd={restoreFocus}
        title="Delete project?"
        centered
        returnFocus
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <Text size="sm">
          “{deleting?.name}” will be permanently removed from Fieldnote. This cannot be undone.
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" data-autofocus onClick={() => setDeleteOpened(false)}>
            Cancel
          </Button>
          <Button color="red.9" onClick={confirmDelete}>
            Delete project
          </Button>
        </Group>
      </Modal>
    </Stack>
  )
}
