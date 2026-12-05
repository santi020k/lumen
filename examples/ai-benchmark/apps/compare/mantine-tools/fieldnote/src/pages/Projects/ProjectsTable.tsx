import { Group, Paper, Progress, Table, Text, UnstyledButton, VisuallyHidden } from '@mantine/core'
import { MemberAvatar } from '../../components/MemberAvatar'
import { StatusBadge } from '../../components/StatusBadge'
import type { Member, Project } from '../../data'
import { formatDate } from '../../format'
import { IconArrowDown, IconArrowUp } from '../../icons'
import { ProjectActionsMenu, type ProjectActions } from './ProjectActionsMenu'
import type { SortDirection } from './ProjectsToolbar'
import classes from './Projects.module.css'

interface ProjectsTableProps extends ProjectActions {
  projects: Project[]
  members: Member[]
  sort: SortDirection
  onSortChange: (sort: SortDirection) => void
}

export function ProjectsTable({ projects, members, sort, onSortChange, onEdit, onDelete }: ProjectsTableProps) {
  const rows = projects.map((project) => {
    const ownerName = members.find((member) => member.id === project.ownerId)?.name ?? 'Unassigned'
    return (
      <Table.Tr key={project.id}>
        <Table.Th scope="row" className={classes.nameCell}>
          <Text size="sm" className={classes.projectName}>
            {project.name}
          </Text>
        </Table.Th>
        <Table.Td>
          <Group gap="xs" wrap="nowrap">
            <MemberAvatar name={ownerName} size="sm" />
            <Text size="sm" className={classes.nowrap}>
              {ownerName}
            </Text>
          </Group>
        </Table.Td>
        <Table.Td>
          <StatusBadge status={project.status} />
        </Table.Td>
        <Table.Td>
          <Text size="sm" component="time" dateTime={project.dueDate} className={classes.nowrap}>
            {formatDate(project.dueDate)}
          </Text>
        </Table.Td>
        <Table.Td>
          <Group gap="xs" wrap="nowrap">
            <Progress
              value={project.progress}
              size="sm"
              className={classes.tableProgress}
              aria-label={`${project.name} progress`}
            />
            <Text size="sm" className={classes.percent}>
              {project.progress}%
            </Text>
          </Group>
        </Table.Td>
        <Table.Td className={classes.actionsCell}>
          <ProjectActionsMenu project={project} onEdit={onEdit} onDelete={onDelete} />
        </Table.Td>
      </Table.Tr>
    )
  })

  return (
    <Paper withBorder className={classes.tablePaper}>
      <Table.ScrollContainer minWidth={760}>
        <Table highlightOnHover aria-label="Projects">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Name</Table.Th>
              <Table.Th scope="col">Owner</Table.Th>
              <Table.Th scope="col">Status</Table.Th>
              <Table.Th scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>
                <UnstyledButton
                  className={classes.sortButton}
                  onClick={() => onSortChange(sort === 'asc' ? 'desc' : 'asc')}
                >
                  Due date
                  {sort === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />}
                  <VisuallyHidden>
                    {sort === 'asc' ? ', soonest first. Sort latest first' : ', latest first. Sort soonest first'}
                  </VisuallyHidden>
                </UnstyledButton>
              </Table.Th>
              <Table.Th scope="col">Progress</Table.Th>
              <Table.Th scope="col">
                <VisuallyHidden>Actions</VisuallyHidden>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  )
}
