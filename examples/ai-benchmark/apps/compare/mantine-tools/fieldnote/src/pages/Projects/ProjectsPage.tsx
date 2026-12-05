import { Box, Button, EmptyState, Modal, Paper, Stack, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import type { Member, Project } from '../../data'
import { IconFilterOff, IconFolderPlus, IconPlus } from '../../icons'
import { showToast } from '../../toast'
import { DeleteProjectDialog } from './DeleteProjectDialog'
import { ProjectCards } from './ProjectCards'
import { ProjectForm } from './ProjectForm/ProjectForm'
import type { ProjectFormValues } from './ProjectForm/validation'
import { ProjectsTable } from './ProjectsTable'
import { ProjectsToolbar, type SortDirection, type StatusFilter } from './ProjectsToolbar'

interface ProjectsPageProps {
  projects: Project[]
  members: Member[]
  onProjectsChange: Dispatch<SetStateAction<Project[]>>
}

interface EditorState {
  project: Project | null
  // A new key on every opening remounts the form, so each opening starts from fresh values.
  key: number
}

export function ProjectsPage({ projects, members, onProjectsChange }: ProjectsPageProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortDirection>('asc')

  const [editor, setEditor] = useState<EditorState | null>(null)
  const [editorOpened, setEditorOpened] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deleteOpened, setDeleteOpened] = useState(false)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const isPhone = useMediaQuery('(max-width: 48em)')

  const query = search.trim().toLowerCase()
  const visible = projects
    .filter((project) => status === 'all' || project.status === status)
    .filter((project) => {
      if (!query) return true
      const owner = members.find((member) => member.id === project.ownerId)?.name ?? ''
      return project.name.toLowerCase().includes(query) || owner.toLowerCase().includes(query)
    })
    .sort((a, b) => (sort === 'asc' ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate)))

  const hasFilters = query !== '' || status !== 'all'

  // Dialogs return focus by hand: the row menu item that opened them is gone by the time they close.
  const restoreFocus = () => {
    const target = returnFocusRef.current
    if (target?.isConnected) target.focus()
    else newButtonRef.current?.focus()
    returnFocusRef.current = null
  }

  const openEditor = (project: Project | null, trigger: HTMLElement | null) => {
    returnFocusRef.current = trigger
    setEditor({ project, key: Date.now() })
    setEditorOpened(true)
  }

  const openDelete = (project: Project, trigger: HTMLElement | null) => {
    returnFocusRef.current = trigger
    setDeleting(project)
    setDeleteOpened(true)
  }

  const handleSave = (values: ProjectFormValues) => {
    const editing = editor?.project ?? null
    const budget = typeof values.budget === 'number' ? values.budget : 0
    const ownerId = values.ownerId ?? ''
    const fields = {
      name: values.name.trim(),
      ownerId,
      status: values.status,
      dueDate: values.dueDate,
      budget,
      description: values.description.trim()
    }

    if (editing) {
      onProjectsChange((current) =>
        current.map((project) => (project.id === editing.id ? { ...project, ...fields } : project))
      )
      showToast('Project updated', fields.name)
    } else {
      onProjectsChange((current) => [
        ...current,
        { id: `p-${Date.now().toString(36)}`, progress: 0, spent: 0, ...fields }
      ])
      showToast('Project created', fields.name)
    }
    setEditorOpened(false)
  }

  const handleDelete = () => {
    if (deleting) {
      onProjectsChange((current) => current.filter((project) => project.id !== deleting.id))
      showToast('Project deleted', deleting.name)
    }
    setDeleteOpened(false)
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
    searchRef.current?.focus()
  }

  const actions = { onEdit: openEditor, onDelete: openDelete }

  return (
    <Stack gap="md">
      <PageHeader
        title="Projects"
        description="Search, filter and manage every project in the workspace."
        action={
          <Button
            ref={newButtonRef}
            leftSection={<IconPlus size={18} />}
            onClick={(event) => openEditor(null, event.currentTarget)}
          >
            New project
          </Button>
        }
      />

      <ProjectsToolbar
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
        sort={sort}
        onSortChange={setSort}
        searchRef={searchRef}
      />

      <Text size="sm" aria-live="polite">
        {hasFilters
          ? `Showing ${visible.length} of ${projects.length} projects`
          : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`}
      </Text>

      {visible.length === 0 ? (
        <Paper withBorder p="xl">
          {projects.length === 0 ? (
            <EmptyState withIndicatorBackground>
              <EmptyState.Indicator>
                <IconFolderPlus />
              </EmptyState.Indicator>
              <EmptyState.Title order={2}>No projects yet</EmptyState.Title>
              <EmptyState.Description>Create a project to start tracking its schedule and budget.</EmptyState.Description>
              <EmptyState.Actions>
                <Button variant="default" onClick={(event) => openEditor(null, event.currentTarget)}>
                  Create a project
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          ) : (
            <EmptyState withIndicatorBackground>
              <EmptyState.Indicator>
                <IconFilterOff />
              </EmptyState.Indicator>
              <EmptyState.Title order={2}>No projects match</EmptyState.Title>
              <EmptyState.Description>Try another search term or status, or clear the filters.</EmptyState.Description>
              <EmptyState.Actions>
                <Button variant="default" onClick={clearFilters}>
                  Clear filters
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          )}
        </Paper>
      ) : (
        <>
          <Box visibleFrom="lg">
            <ProjectsTable projects={visible} members={members} sort={sort} onSortChange={setSort} {...actions} />
          </Box>
          <Box hiddenFrom="lg">
            <ProjectCards projects={visible} members={members} {...actions} />
          </Box>
        </>
      )}

      <Modal
        opened={editorOpened}
        onClose={() => setEditorOpened(false)}
        onExitTransitionEnd={() => {
          setEditor(null)
          restoreFocus()
        }}
        title={editor?.project ? 'Edit project' : 'New project'}
        size="lg"
        fullScreen={isPhone}
        closeOnClickOutside={false}
        returnFocus={false}
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        {editor && (
          <ProjectForm
            key={editor.key}
            project={editor.project}
            members={members}
            onSubmit={handleSave}
            onCancel={() => setEditorOpened(false)}
          />
        )}
      </Modal>

      <DeleteProjectDialog
        project={deleting}
        opened={deleteOpened}
        onConfirm={handleDelete}
        onClose={() => setDeleteOpened(false)}
        onExitTransitionEnd={() => {
          setDeleting(null)
          restoreFocus()
        }}
      />
    </Stack>
  )
}
