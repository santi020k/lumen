import { Text, Title } from '@mantine/core'
import type { ReactNode } from 'react'
import classes from './PageHeader.module.css'

interface PageHeaderProps {
  title: string
  description: string
  action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <header className={classes.root}>
      <div className={classes.texts}>
        <Title order={1} size="h2" c="var(--mantine-color-bright)">
          {title}
        </Title>
        <Text size="sm">{description}</Text>
      </div>
      {action && <div className={classes.action}>{action}</div>}
    </header>
  )
}
