import { Alert, List, Text, ThemeIcon } from '@mantine/core'
import type { Project } from '../../data'
import { formatCurrency } from '../../format'
import { IconAlertTriangle } from '../../icons'
import classes from './Dashboard.module.css'

export function OverBudgetAlert({ projects }: { projects: Project[] }) {
  const title =
    projects.length === 1 ? '1 project is over budget' : `${projects.length} projects are over budget`

  return (
    <Alert
      variant="default"
      color="yellow"
      title={title}
      icon={
        <ThemeIcon color="yellow" radius="xl" size="md">
          <IconAlertTriangle size={16} />
        </ThemeIcon>
      }
      classNames={{ title: classes.alertTitle }}
    >
      <List size="sm" spacing={4}>
        {projects.map((project) => (
          <List.Item key={project.id}>
            <Text span size="sm" className={classes.strong}>
              {project.name}
            </Text>
            {': '}
            <span className={classes.nowrap}>{formatCurrency(project.spent)}</span> spent of{' '}
            <span className={classes.nowrap}>{formatCurrency(project.budget)}</span> (
            <span className={classes.nowrap}>{formatCurrency(project.spent - project.budget)} over</span>)
          </List.Item>
        ))}
      </List>
    </Alert>
  )
}
