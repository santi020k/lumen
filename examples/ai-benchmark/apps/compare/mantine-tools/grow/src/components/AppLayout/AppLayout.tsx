import { AppShell, Burger, Drawer, Group, NavLink, Stack, Text, ThemeIcon, UnstyledButton } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { useEffect, type ReactNode } from 'react'
import { IconDashboard, IconFolder, IconSettings, IconUsers } from '../../icons'
import type { Page } from '../../types'
import { ThemeToggle } from './ThemeToggle'
import classes from './AppLayout.module.css'

const NAV_ITEMS: { page: Page; label: string; icon: typeof IconDashboard }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: IconDashboard },
  { page: 'projects', label: 'Projects', icon: IconFolder },
  { page: 'team', label: 'Team', icon: IconUsers },
  { page: 'settings', label: 'Settings', icon: IconSettings }
]

interface AppLayoutProps {
  page: Page
  children: ReactNode
}

export function AppLayout({ page, children }: AppLayoutProps) {
  const [drawerOpened, drawer] = useDisclosure(false)
  const isDesktop = useMediaQuery('(min-width: 48em)')

  useEffect(() => {
    if (isDesktop) drawer.close()
  }, [isDesktop, drawer])

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 240, breakpoint: 'sm', collapsed: { mobile: true } }}
      padding="lg"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              hiddenFrom="sm"
              size="sm"
              opened={drawerOpened}
              onClick={drawer.open}
              aria-label="Open navigation"
              aria-expanded={drawerOpened}
              aria-haspopup="dialog"
            />
            <UnstyledButton component="a" href="#/dashboard" className={classes.brand}>
              <ThemeIcon size="md" aria-hidden="true">
                <IconFolder size={16} />
              </ThemeIcon>
              <Text span className={classes.brandName}>
                Fieldnote
              </Text>
            </UnstyledButton>
          </Group>
          <ThemeToggle />
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md" visibleFrom="sm" aria-label="Primary">
        <NavItems page={page} />
      </AppShell.Navbar>

      <Drawer
        opened={drawerOpened}
        onClose={drawer.close}
        title="Navigation"
        size={280}
        padding="md"
        closeButtonProps={{ 'aria-label': 'Close navigation' }}
      >
        <nav aria-label="Primary">
          <NavItems page={page} onNavigate={drawer.close} />
        </nav>
      </Drawer>

      <AppShell.Main>
        <div className={classes.content}>{children}</div>
      </AppShell.Main>
    </AppShell>
  )
}

interface NavItemsProps {
  page: Page
  onNavigate?: () => void
}

function NavItems({ page, onNavigate }: NavItemsProps) {
  return (
    <Stack gap={4}>
      {NAV_ITEMS.map((item) => {
        const active = item.page === page
        return (
          <NavLink
            key={item.page}
            component="a"
            href={`#/${item.page}`}
            label={item.label}
            leftSection={<item.icon size={20} />}
            variant="filled"
            active={active}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
          />
        )
      })}
    </Stack>
  )
}
