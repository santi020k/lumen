import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  ActionIcon,
  AppShell,
  Burger,
  Container,
  Drawer,
  Group,
  MantineProvider,
  NavLink,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineColorScheme
} from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { Notifications } from '@mantine/notifications'
import { members as seedMembers, projects as seedProjects } from './data'
import type { Project } from './data'
import { Dashboard } from './Dashboard'
import { Projects } from './Projects'
import { Settings } from './Settings'
import { Team } from './Team'
import type { TeamMember } from './teamTypes'
import { MoonIcon, SunIcon } from './icons'
import { DensityContext } from './density'
import { createFieldnoteTheme, cssVariablesResolver } from './theme'
import type { Density } from './theme'

type Route = 'dashboard' | 'projects' | 'team' | 'settings'

const ROUTES: { route: Route; label: string }[] = [
  { route: 'dashboard', label: 'Dashboard' },
  { route: 'projects', label: 'Projects' },
  { route: 'team', label: 'Team' },
  { route: 'settings', label: 'Settings' }
]

function readRoute(): Route {
  const name = window.location.hash.replace(/^#\/?/, '')
  return ROUTES.find(item => item.route === name)?.route ?? 'dashboard'
}

function subscribeHash(callback: () => void): () => void {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light', { getInitialValueInEffect: true })
  const next = computed === 'dark' ? 'light' : 'dark'

  return (
    <ActionIcon
      variant="default"
      size="lg"
      aria-label={`Switch to ${next} theme`}
      onClick={() => setColorScheme(next)}
    >
      {computed === 'dark' ? <SunIcon /> : <MoonIcon />}
    </ActionIcon>
  )
}

function Shell() {
  const route = useSyncExternalStore(subscribeHash, readRoute)
  const [drawerOpened, drawer] = useDisclosure(false)
  const isWide = useMediaQuery('(min-width: 48em)')
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))

  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map((member, index) => ({
      ...member,
      access: index === 0 ? 'Admin' : index === seedMembers.length - 1 ? 'Viewer' : 'Editor',
      pending: false
    }))
  )

  useEffect(() => {
    if (isWide) drawer.close()
  }, [isWide, drawer])

  useEffect(() => {
    const label = ROUTES.find(item => item.route === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
  }, [route])

  const links = (onSelect?: () => void) =>
    ROUTES.map(item => (
      <NavLink
        key={item.route}
        component="a"
        href={`#/${item.route}`}
        label={item.label}
        variant="filled"
        active={route === item.route}
        aria-current={route === item.route ? 'page' : undefined}
        onClick={onSelect}
      />
    ))

  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Group gap="lg" wrap="nowrap">
              <Text component="span" fw={700} fz="xl" c="var(--mantine-color-bright)">
                Fieldnote
              </Text>
              <Group component="nav" aria-label="Primary" gap="xs" visibleFrom="sm" wrap="nowrap">
                {links()}
              </Group>
            </Group>
            <Group gap="xs" wrap="nowrap">
              <ThemeToggle />
              <Burger
                hiddenFrom="sm"
                opened={drawerOpened}
                onClick={drawer.toggle}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpened}
                aria-controls="mobile-nav"
              />
            </Group>
          </Group>
        </Container>
      </AppShell.Header>

      <Drawer
        id="mobile-nav"
        opened={drawerOpened}
        onClose={drawer.close}
        title="Navigation"
        size="xs"
        returnFocus
        closeButtonProps={{ 'aria-label': 'Close navigation menu' }}
      >
        <Stack component="nav" aria-label="Mobile" gap="xs">
          {links(drawer.close)}
        </Stack>
      </Drawer>

      <AppShell.Main>
        <Container size="lg" px={0}>
          {route === 'dashboard' && <Dashboard projects={projects} />}
          {route === 'projects' && <Projects projects={projects} onChange={setProjects} />}
          {route === 'team' && <Team team={team} projects={projects} onChange={setTeam} />}
          {route === 'settings' && <Settings />}
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => createFieldnoteTheme(density), [density])
  const densityValue = useMemo(() => ({ density, setDensity }), [density])

  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      <DensityContext value={densityValue}>
        <Notifications position="bottom-right" />
        <Shell />
      </DensityContext>
    </MantineProvider>
  )
}
