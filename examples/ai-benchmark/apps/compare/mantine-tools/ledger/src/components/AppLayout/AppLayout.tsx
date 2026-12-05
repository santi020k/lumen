import { AppShell, Group, Text, ThemeIcon } from '@mantine/core'
import type { ReactNode } from 'react'
import { IconReceipt } from '../../icons'
import { ThemeToggle } from './ThemeToggle'
import classes from './AppLayout.module.css'

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell header={{ height: 60 }} padding="lg">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <div className={classes.brand}>
            <ThemeIcon size="md" aria-hidden="true">
              <IconReceipt size={16} />
            </ThemeIcon>
            <Text span className={classes.brandName}>
              Ledger
            </Text>
          </div>
          <ThemeToggle />
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <div className={classes.content}>{children}</div>
      </AppShell.Main>
    </AppShell>
  )
}
