import { useEffect, useState } from 'react'
import {
  ActionIcon,
  AppShell,
  Burger,
  Button,
  Drawer,
  Group,
  NavLink,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineColorScheme
} from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { members as seedMembers, projects as seedProjects, type Project } from './data'
import { DensityContext, densityValues, type Density } from './density'
import { Dashboard } from './Dashboard'
import { ProjectsPage } from './ProjectsPage'
import { SettingsPage } from './Settings'
import { TeamPage, type TeamMember } from './TeamPage'
import classes from './App.module.css'

type Route = 'dashboard' | 'projects' | 'team' | 'settings'

const routes: { id: Route; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' }
]

function readRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return routes.find((r) => r.id === hash)?.id ?? 'dashboard'
}

export function App() {
  const [route, setRoute] = useState<Route>(readRoute)
  const [projects, setProjects] = useState<Project[]>(seedProjects)
  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map((m) => ({ ...m, access: 'editor', pending: false }))
  )
  const [density, setDensity] = useState<Density>('comfortable')
  const [drawerOpened, drawer] = useDisclosure(false)
  const isWide = useMediaQuery('(min-width: 48em)')
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light')

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const closeDrawer = drawer.close
  useEffect(() => {
    if (isWide) closeDrawer()
  }, [isWide, closeDrawer])

  const dark = computed === 'dark'

  return (
    <DensityContext.Provider value={densityValues(density)}>
      <AppShell header={{ height: 60 }} padding="md">
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger
                opened={drawerOpened}
                onClick={drawer.toggle}
                hiddenFrom="sm"
                size="sm"
                aria-label="Open navigation menu"
              />
              <Text fw={700} size="lg" className={classes.brand} c="var(--mantine-color-bright)">
                Fieldnote
              </Text>
            </Group>
            <Group component="nav" aria-label="Primary" gap="xs" visibleFrom="sm">
              {routes.map((r) => (
                <Button
                  key={r.id}
                  component="a"
                  href={`#/${r.id}`}
                  variant={route === r.id ? 'filled' : 'default'}
                  aria-current={route === r.id ? 'page' : undefined}
                >
                  {r.label}
                </Button>
              ))}
            </Group>
            <ActionIcon
              variant="default"
              size="lg"
              onClick={() => setColorScheme(dark ? 'light' : 'dark')}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
            </ActionIcon>
          </Group>
        </AppShell.Header>

        <Drawer
          opened={drawerOpened}
          onClose={drawer.close}
          title="Navigation"
          size="xs"
          returnFocus
          closeButtonProps={{ 'aria-label': 'Close navigation menu' }}
        >
          <Stack component="nav" aria-label="Primary mobile" gap="xs">
            {routes.map((r) => (
              <NavLink
                key={r.id}
                href={`#/${r.id}`}
                label={r.label}
                active={route === r.id}
                variant="filled"
                aria-current={route === r.id ? 'page' : undefined}
                onClick={drawer.close}
              />
            ))}
          </Stack>
        </Drawer>

        <AppShell.Main>
          <div className={classes.page}>
            {route === 'dashboard' && <Dashboard projects={projects} />}
            {route === 'projects' && <ProjectsPage projects={projects} setProjects={setProjects} />}
            {route === 'team' && <TeamPage team={team} setTeam={setTeam} projects={projects} />}
            {route === 'settings' && <SettingsPage density={density} onDensityChange={setDensity} />}
          </div>
        </AppShell.Main>
      </AppShell>
    </DensityContext.Provider>
  )
}
