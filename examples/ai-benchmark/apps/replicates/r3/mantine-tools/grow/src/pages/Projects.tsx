import { useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  EmptyState,
  Flex,
  Group,
  Modal,
  Paper,
  Progress,
  Select,
  Stack,
  Table,
  Text,
  TextInput
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { members } from '../data'
import type { Project, ProjectStatus } from '../data'
import { PageHeader } from '../components/PageHeader'
import { ProjectFormModal } from '../components/ProjectFormModal'
import type { ProjectValues } from '../components/ProjectFormModal'
import { ProjectMenu } from '../components/ProjectMenu'
import { StatusBadge } from '../components/StatusBadge'
import { useSpacing } from '../density'
import { formatDate, isStatus, statusOptions } from '../format'
import { FolderIcon, PlusIcon, SearchIcon } from '../icons'

type SortOrder = 'asc' | 'desc'

interface ProjectsProps {
  projects: Project[]
  focusHeading: boolean
  onCreate: (values: ProjectValues) => void
  onUpdate: (id: string, values: ProjectValues) => void
  onDelete: (id: string) => void
}

const ownerName = (id: string): string => members.find((m) => m.id === id)?.name ?? 'Unassigned'

function progressColor(project: Project): string {
  if (project.status === 'at-risk') return 'red.8'
  if (project.status === 'done') return 'green.9'
  return 'indigo.7'
}

export function Projects({ projects, focusHeading, onCreate, onUpdate, onDelete }: ProjectsProps) {
  const space = useSpacing()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ProjectStatus | null>(null)
  const [order, setOrder] = useState<SortOrder>('asc')

  const [formOpened, setFormOpened] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteOpened, setDeleteOpened] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const returnFocusTo = useRef<HTMLElement | null>(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return projects
      .filter((p) => (status ? p.status === status : true))
      .filter((p) => (needle ? `${p.name} ${ownerName(p.ownerId)}`.toLowerCase().includes(needle) : true))
      .sort((a, b) => (order === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [projects, query, status, order])

  const clearFilters = () => {
    setQuery('')
    setStatus(null)
  }

  const restoreFocus = () => {
    const target = returnFocusTo.current
    if (target?.isConnected) target.focus()
    else document.querySelector<HTMLElement>('[data-page-title]')?.focus()
  }

  const openNew = (trigger: HTMLElement | null) => {
    returnFocusTo.current = trigger
    setEditing(null)
    setFormOpened(true)
  }

  const openEdit = (project: Project, trigger: HTMLElement | null) => {
    returnFocusTo.current = trigger
    setEditing(project)
    setFormOpened(true)
  }

  const openDelete = (project: Project, trigger: HTMLElement | null) => {
    returnFocusTo.current = trigger
    setDeleting(project)
    setDeleteOpened(true)
  }

  const handleSubmit = (values: ProjectValues) => {
    if (editing) {
      onUpdate(editing.id, values)
      notifications.show({ title: 'Project updated', message: values.name })
    } else {
      onCreate(values)
      notifications.show({ title: 'Project created', message: values.name })
    }
    setFormOpened(false)
  }

  const confirmDelete = () => {
    if (deleting) {
      onDelete(deleting.id)
      notifications.show({ title: 'Project deleted', message: deleting.name })
    }
    setDeleteOpened(false)
  }

  return (
    <Stack gap={space.section}>
      <Group justify="space-between" align="flex-end" gap="md">
        <PageHeader title="Projects" description="Search, filter and manage every project." focusOnMount={focusHeading} />
        <Button leftSection={<PlusIcon size={16} />} onClick={(e) => openNew(e.currentTarget)}>
          New project
        </Button>
      </Group>

      <Flex gap="sm" wrap="wrap" role="search" aria-label="Filter projects">
        <TextInput
          className="toolbar-search"
          aria-label="Search projects"
          placeholder="Search by name or owner"
          leftSection={<SearchIcon size={16} />}
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <Select
          className="toolbar-select"
          aria-label="Filter by status"
          placeholder="All statuses"
          data={statusOptions}
          clearable
          value={status}
          onChange={(v) => setStatus(isStatus(v) ? v : null)}
        />
        <Select
          className="toolbar-select"
          aria-label="Sort by due date"
          data={[
            { value: 'asc', label: 'Due date: earliest first' },
            { value: 'desc', label: 'Due date: latest first' }
          ]}
          allowDeselect={false}
          value={order}
          onChange={(v) => setOrder(v === 'desc' ? 'desc' : 'asc')}
        />
      </Flex>

      {visible.length === 0 ? (
        <Paper withBorder p="xl">
          <EmptyState icon={<FolderIcon size={28} />} title="No projects match" description="Try a different search or status filter.">
            <EmptyState.Actions>
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Paper>
      ) : (
        <>
          <Paper withBorder visibleFrom="sm">
            <Table verticalSpacing={space.row} highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Name</Table.Th>
                  <Table.Th scope="col">Owner</Table.Th>
                  <Table.Th scope="col">Status</Table.Th>
                  <Table.Th scope="col">Due date</Table.Th>
                  <Table.Th scope="col">Progress</Table.Th>
                  <Table.Th scope="col">
                    <Text component="span" size="sm" fw={700} style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>
                      Actions
                    </Text>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map((p) => (
                  <Table.Tr key={p.id}>
                    <Table.Th scope="row" fw={500}>
                      {p.name}
                    </Table.Th>
                    <Table.Td>{ownerName(p.ownerId)}</Table.Td>
                    <Table.Td>
                      <StatusBadge status={p.status} />
                    </Table.Td>
                    <Table.Td className="nowrap">{formatDate(p.dueDate)}</Table.Td>
                    <Table.Td miw={160}>
                      <Group gap="xs" wrap="nowrap">
                        <Progress className="shrinkable" value={p.progress} color={progressColor(p)} aria-label={`${p.name} progress`} />
                        <Text size="sm" className="nowrap">
                          {p.progress}%
                        </Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <ProjectMenu project={p} onEdit={openEdit} onDelete={openDelete} />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <Stack component="ul" className="plain-list" gap="sm" hiddenFrom="sm">
            {visible.map((p) => (
              <li key={p.id}>
                <Paper withBorder p="md">
                  <Group justify="space-between" wrap="nowrap" align="flex-start" gap="xs">
                    <Box className="shrinkable">
                      <Text fw={600} c="var(--mantine-color-bright)">
                        {p.name}
                      </Text>
                      <Text size="sm">
                        {ownerName(p.ownerId)} · Due <span className="nowrap">{formatDate(p.dueDate)}</span>
                      </Text>
                    </Box>
                    <ProjectMenu project={p} onEdit={openEdit} onDelete={openDelete} />
                  </Group>
                  <Group justify="space-between" mt="sm" mb={4}>
                    <StatusBadge status={p.status} />
                    <Text size="sm">{p.progress}%</Text>
                  </Group>
                  <Progress value={p.progress} color={progressColor(p)} aria-label={`${p.name} progress`} />
                </Paper>
              </li>
            ))}
          </Stack>
        </>
      )}

      <ProjectFormModal
        opened={formOpened}
        project={editing}
        onClose={() => setFormOpened(false)}
        onExitTransitionEnd={() => {
          setEditing(null)
          restoreFocus()
        }}
        onSubmit={handleSubmit}
      />

      <Modal
        opened={deleteOpened}
        onClose={() => setDeleteOpened(false)}
        onExitTransitionEnd={() => {
          setDeleting(null)
          restoreFocus()
        }}
        title="Delete project?"
        returnFocus={false}
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
        centered
      >
        <Text size="sm">
          “{deleting?.name}” will be removed from Fieldnote. This cannot be undone.
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setDeleteOpened(false)} data-autofocus>
            Cancel
          </Button>
          <Button color="red.8" onClick={confirmDelete}>
            Delete project
          </Button>
        </Group>
      </Modal>
    </Stack>
  )
}
