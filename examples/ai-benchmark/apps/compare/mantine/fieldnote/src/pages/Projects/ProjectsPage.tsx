import {
  ActionIcon,
  Button,
  EmptyState,
  Group,
  Menu,
  Modal,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  UnstyledButton,
  VisuallyHidden
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { type Dispatch, type SetStateAction, useMemo, useRef, useState } from 'react'
import { type Project, type ProjectStatus, members } from '../../data'
import {
  IconArrowDown,
  IconArrowUp,
  IconDots,
  IconFilterOff,
  IconFolders,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash
} from '../../components/icons'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { MemberAvatar, ProjectProgress, StatusBadge } from '../../components/shared'
import { STATUS_OPTIONS, formatDate, isProjectStatus } from '../../lib/format'
import { type ProjectDraft, ProjectForm } from './ProjectForm'
import classes from './ProjectsPage.module.css'

type StatusFilter = 'all' | ProjectStatus
type SortDirection = 'asc' | 'desc'

const memberById = new Map(members.map((member) => [member.id, member]))

const STATUS_FILTER_OPTIONS = [{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]

const SORT_OPTIONS = [
  { value: 'asc', label: 'Due date: soonest first' },
  { value: 'desc', label: 'Due date: latest first' }
]

/** Where focus goes after a dialog closes. */
type FocusTarget = { kind: 'new' } | { kind: 'row'; id: string }

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

interface ProjectsPageProps {
  projects: Project[]
  setProjects: Dispatch<SetStateAction<Project[]>>
}

export function ProjectsPage({ projects, setProjects }: ProjectsPageProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')

  const [editorOpened, setEditorOpened] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteOpened, setDeleteOpened] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const focusTargetRef = useRef<FocusTarget>({ kind: 'new' })

  const filtersActive = search.trim().length > 0 || statusFilter !== 'all'

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase()
    return projects
      .filter((project) => statusFilter === 'all' || project.status === statusFilter)
      .filter((project) => {
        if (!query) return true
        const owner = memberById.get(project.ownerId)?.name ?? ''
        return [project.name, owner, project.description].some((text) => text.toLowerCase().includes(query))
      })
      .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))
  }, [projects, search, statusFilter, sort])

  const restoreFocus = () => {
    const target = focusTargetRef.current
    requestAnimationFrame(() => {
      if (target.kind === 'row') {
        const candidates = document.querySelectorAll<HTMLElement>(`[data-project-actions="${target.id}"]`)
        const visible = Array.from(candidates).find((element) => element.offsetParent !== null)
        if (visible) {
          visible.focus()
          return
        }
      }
      newButtonRef.current?.focus()
    })
  }

  const openCreate = () => {
    focusTargetRef.current = { kind: 'new' }
    setEditing(null)
    setEditorOpened(true)
  }

  const openEdit = (project: Project) => {
    focusTargetRef.current = { kind: 'row', id: project.id }
    setEditing(project)
    setEditorOpened(true)
  }

  const openDelete = (project: Project) => {
    focusTargetRef.current = { kind: 'row', id: project.id }
    setDeleting(project)
    setDeleteOpened(true)
  }

  const handleSave = (draft: ProjectDraft) => {
    if (editing) {
      const id = editing.id
      setProjects((current) => current.map((project) => (project.id === id ? { ...project, ...draft } : project)))
      notifications.show({ title: 'Project updated', message: draft.name })
    } else {
      setProjects((current) => [...current, { ...draft, id: createId(), progress: 0, spent: 0 }])
      notifications.show({ title: 'Project created', message: draft.name })
    }
    setEditorOpened(false)
  }

  const handleDelete = () => {
    if (!deleting) return
    const id = deleting.id
    setProjects((current) => current.filter((project) => project.id !== id))
    focusTargetRef.current = { kind: 'new' }
    notifications.show({ title: 'Project deleted', message: deleting.name })
    setDeleteOpened(false)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const toggleSort = () => setSort((current) => (current === 'asc' ? 'desc' : 'asc'))

  const renderActions = (project: Project) => (
    <Menu position="bottom-end" width={160}>
      <Menu.Target>
        <ActionIcon variant="default" aria-label={`Actions for ${project.name}`} data-project-actions={project.id}>
          <IconDots size={16} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconPencil size={16} />} onClick={() => openEdit(project)}>
          Edit
        </Menu.Item>
        <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={() => openDelete(project)}>
          Delete
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )

  const renderOwner = (project: Project) => {
    const owner = memberById.get(project.ownerId)
    return (
      <Group gap="xs" wrap="nowrap">
        <MemberAvatar member={owner} size="sm" />
        <Text size="sm" truncate>
          {owner?.name ?? 'Unassigned'}
        </Text>
      </Group>
    )
  }

  const renderProgress = (project: Project) => (
    <div className={classes.progressCell}>
      <div className={classes.progressBar}>
        <ProjectProgress value={project.progress} label={`${project.name} progress`} />
      </div>
      <Text size="sm" className={classes.number}>
        {project.progress}%
      </Text>
    </div>
  )

  const resultsSummary = filtersActive
    ? `Showing ${visibleProjects.length} of ${projects.length} projects`
    : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`

  return (
    <>
      <PageHeader
        title="Projects"
        description="Search, filter and manage every project in the workspace."
        actions={
          <Button ref={newButtonRef} leftSection={<IconPlus size={18} />} onClick={openCreate}>
            New project
          </Button>
        }
      />

      <div className={classes.toolbar} role="search" aria-label="Filter projects">
        <TextInput
          ref={searchRef}
          type="search"
          aria-label="Search projects"
          placeholder="Search by name, owner or description"
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        <Select
          aria-label="Filter by status"
          placeholder="Status"
          data={STATUS_FILTER_OPTIONS}
          allowDeselect={false}
          value={statusFilter}
          onChange={(value) => setStatusFilter(isProjectStatus(value) ? value : 'all')}
        />
        <Select
          aria-label="Sort by due date"
          placeholder="Sort"
          data={SORT_OPTIONS}
          allowDeselect={false}
          value={sort}
          onChange={(value) => setSort(value === 'desc' ? 'desc' : 'asc')}
        />
      </div>

      <Text size="sm" mb="sm" aria-live="polite" role="status">
        {resultsSummary}
      </Text>

      {visibleProjects.length === 0 ? (
        <Paper withBorder p="xl">
          {filtersActive ? (
            <EmptyState
              icon={<IconFilterOff size={24} />}
              withIndicatorBackground
              title="No projects match your filters"
              description="Try another search term or status, or clear the filters to see every project."
            >
              <EmptyState.Actions>
                <Button variant="default" onClick={clearFilters}>
                  Clear filters
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          ) : (
            <EmptyState
              icon={<IconFolders size={24} />}
              withIndicatorBackground
              title="No projects yet"
              description="Create a project to start tracking its progress and budget."
            />
          )}
        </Paper>
      ) : (
        <>
          <Paper withBorder visibleFrom="md" className={classes.tablePaper}>
            <Table.ScrollContainer minWidth={760}>
              <Table highlightOnHover aria-label="Projects">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th scope="col">Name</Table.Th>
                    <Table.Th scope="col">Owner</Table.Th>
                    <Table.Th scope="col">Status</Table.Th>
                    <Table.Th scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                      <UnstyledButton onClick={toggleSort} fz="sm" fw={700}>
                        <Group gap={4} wrap="nowrap">
                          Due date
                          {sort === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />}
                          <VisuallyHidden>
                            {sort === 'asc' ? ', sorted soonest first' : ', sorted latest first'}
                          </VisuallyHidden>
                        </Group>
                      </UnstyledButton>
                    </Table.Th>
                    <Table.Th scope="col">Progress</Table.Th>
                    <Table.Th scope="col">
                      <VisuallyHidden>Actions</VisuallyHidden>
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {visibleProjects.map((project) => (
                    <Table.Tr key={project.id}>
                      <Table.Th scope="row">
                        <Text size="sm" fw={600} c="var(--mantine-color-bright)">
                          {project.name}
                        </Text>
                      </Table.Th>
                      <Table.Td>{renderOwner(project)}</Table.Td>
                      <Table.Td>
                        <StatusBadge status={project.status} />
                      </Table.Td>
                      <Table.Td className={classes.nowrap}>{formatDate(project.dueDate)}</Table.Td>
                      <Table.Td>{renderProgress(project)}</Table.Td>
                      <Table.Td className={classes.actionsCell}>{renderActions(project)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>

          <Stack component="ul" gap="sm" hiddenFrom="md" className={classes.cardList} aria-label="Projects">
            {visibleProjects.map((project) => (
              <Paper component="li" withBorder p="md" key={project.id}>
                <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                  <Stack gap={6} className={classes.cardMain}>
                    <Text component="h2" size="sm" fw={600} c="var(--mantine-color-bright)">
                      {project.name}
                    </Text>
                    <Group gap="sm">
                      <StatusBadge status={project.status} />
                      <Text size="xs" className={classes.nowrap}>
                        Due {formatDate(project.dueDate)}
                      </Text>
                    </Group>
                  </Stack>
                  {renderActions(project)}
                </Group>
                <div className={classes.cardDetails}>
                  {renderOwner(project)}
                  {renderProgress(project)}
                </div>
              </Paper>
            ))}
          </Stack>
        </>
      )}

      <Modal
        opened={editorOpened}
        onClose={() => setEditorOpened(false)}
        title={editing ? 'Edit project' : 'New project'}
        size="lg"
        closeOnClickOutside={false}
        returnFocus={false}
        onExitTransitionEnd={() => {
          setEditing(null)
          restoreFocus()
        }}
      >
        <ProjectForm project={editing} onSubmit={handleSave} onCancel={() => setEditorOpened(false)} />
      </Modal>

      <Modal
        opened={deleteOpened}
        onClose={() => setDeleteOpened(false)}
        title="Delete project"
        returnFocus={false}
        onExitTransitionEnd={() => {
          setDeleting(null)
          restoreFocus()
        }}
      >
        <Text size="sm">
          Delete <strong>{deleting?.name}</strong>? Its progress, budget and description will be removed. This
          cannot be undone.
        </Text>
        <Group justify="flex-end" gap="sm" mt="lg">
          <Button variant="default" onClick={() => setDeleteOpened(false)} data-autofocus>
            Cancel
          </Button>
          <Button color="red.9" onClick={handleDelete}>
            Delete project
          </Button>
        </Group>
      </Modal>
    </>
  )
}
