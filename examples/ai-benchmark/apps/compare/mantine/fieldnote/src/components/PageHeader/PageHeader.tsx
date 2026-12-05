import { Text, Title } from '@mantine/core'
import type { ReactNode } from 'react'
import classes from './PageHeader.module.css'

interface PageHeaderProps {
  title: string
  description: string
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className={classes.root}>
      <div className={classes.texts}>
        <Title order={1} size="h2">
          {title}
        </Title>
        <Text size="sm" mt={4}>
          {description}
        </Text>
      </div>
      {actions && <div className={classes.actions}>{actions}</div>}
    </header>
  )
}
