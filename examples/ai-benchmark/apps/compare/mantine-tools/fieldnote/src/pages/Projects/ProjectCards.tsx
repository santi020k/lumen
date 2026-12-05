import { Group, Paper, Progress, Stack, Text } from '@mantine/core'
import { MemberAvatar } from '../../components/MemberAvatar'
import { StatusBadge } from '../../components/StatusBadge'
import type { Member, Project } from '../../data'
import { formatDate } from '../../format'
import { ProjectActionsMenu, type ProjectActions } from './ProjectActionsMenu'
import classes from './Projects.module.css'

interface ProjectCardsProps extends ProjectActions {
  projects: Project[]
  members: Member[]
}

/** The project list on narrow screens, where the six table columns do not fit. */
export function ProjectCards({ projects, members, onEdit, onDelete }: ProjectCardsProps) {
  return (
    <ul className={classes.cardList} aria-label="Projects">
      {projects.map((project) => {
        const owner = members.find((member) => member.id === project.ownerId)
        return (
          <li key={project.id}>
            <Paper withBorder p="md">
              <Stack gap="sm">
                <Group justify="space-between" wrap="nowrap" align="flex-start" gap="sm">
                  <div className={classes.cardTitle}>
                    <Text component="h2" size="sm" className={classes.projectName}>
                      {project.name}
                    </Text>
                    <Text size="xs">
                      Due{' '}
                      <time dateTime={project.dueDate} className={classes.nowrap}>
                        {formatDate(project.dueDate)}
                      </time>
                    </Text>
                  </div>
                  <ProjectActionsMenu project={project} onEdit={onEdit} onDelete={onDelete} />
                </Group>
                <Group justify="space-between" gap="xs">
                  <Group gap="xs" wrap="nowrap">
                    <MemberAvatar name={owner?.name ?? 'Unassigned'} size="sm" />
                    <Text size="sm">{owner?.name ?? 'Unassigned'}</Text>
                  </Group>
                  <StatusBadge status={project.status} />
                </Group>
                <Group gap="xs" wrap="nowrap">
                  <Progress
                    value={project.progress}
                    size="sm"
                    className={classes.cardProgress}
                    aria-label={`${project.name} progress`}
                  />
                  <Text size="sm" className={classes.percent}>
                    {project.progress}%
                  </Text>
                </Group>
              </Stack>
            </Paper>
          </li>
        )
      })}
    </ul>
  )
}
