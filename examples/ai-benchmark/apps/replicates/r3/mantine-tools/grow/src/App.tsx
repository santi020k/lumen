import { useEffect, useRef, useState } from 'react'
import {
  ActionIcon,
  AppShell,
  Burger,
  Button,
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
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './styles.css'
import { members as seedMembers, projects as seedProjects } from './data'
import type { Project } from './data'
import { seedTeam } from './team'
import type { TeamMember } from './team'
import { Team } from './pages/Team'
import { DensityProvider } from './density'
import type { Density } from './density'
import { MoonIcon, SunIcon } from './icons'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import type { NotificationPrefs, Profile } from './pages/Settings'
import type { ProjectValues } from './components/ProjectFormModal'
import { theme } from './theme'

type Page = 'dashboard' | 'projects' | 'team' | 'settings'

const pages: { key: Page; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'projects', label: 'Projects' },
  { key: 'team', label: 'Team' },
  { key: 'settings', label: 'Settings' }
]

function readPage(): Page {
  const key = window.location.hash.replace(/^#\/?/, '')
  return pages.find((p) => p.key === key)?.key ?? 'dashboard'
}

function usePage(): Page {
  const [page, setPage] = useState<Page>(readPage)
  useEffect(() => {
    const update = () => setPage(readPage())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return page
}

function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light')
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
  const page = usePage()
  const [drawerOpened, drawer] = useDisclosure(false)
  const isWide = useMediaQuery('(min-width: 48em)')
  const firstPage = useRef(page)
  const navigated = page !== firstPage.current

  const [projects, setProjects] = useState<Project[]>(seedProjects)
  const [team, setTeam] = useState<TeamMember[]>(() => seedTeam(seedMembers))
  const [density, setDensity] = useState<Density>('comfortable')
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@example.com' })
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    email: true,
    mentions: true,
    overBudget: true,
    dueSoon: false,
    weekly: false
  })

  useEffect(() => {
    if (isWide) drawer.close()
  }, [isWide, drawer])

  const create = (values: ProjectValues) =>
    setProjects((current) => [...current, { ...values, id: crypto.randomUUID(), progress: 0, spent: 0 }])
  const update = (id: string, values: ProjectValues) =>
    setProjects((current) => current.map((p) => (p.id === id ? { ...p, ...values } : p)))
  const remove = (id: string) => setProjects((current) => current.filter((p) => p.id !== id))

  return (
    <DensityProvider value={density}>
      <AppShell header={{ height: 64 }} padding={density === 'compact' ? 'sm' : 'md'}>
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger
                hiddenFrom="sm"
                opened={drawerOpened}
                onClick={drawer.toggle}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpened}
                aria-controls="nav-drawer"
              />
              <Text component="a" href="#/dashboard" fw={800} size="xl" c="var(--mantine-color-bright)" td="none">
                Fieldnote
              </Text>
            </Group>

            <Group component="nav" aria-label="Primary" gap="xs" visibleFrom="sm">
              {pages.map((p) => (
                <Button
                  key={p.key}
                  component="a"
                  href={`#/${p.key}`}
                  variant={page === p.key ? 'filled' : 'default'}
                  aria-current={page === p.key ? 'page' : undefined}
                >
                  {p.label}
                </Button>
              ))}
            </Group>

            <ThemeToggle />
          </Group>
        </AppShell.Header>

        <Drawer
          id="nav-drawer"
          opened={drawerOpened}
          onClose={drawer.close}
          title="Navigation"
          size="xs"
          closeButtonProps={{ 'aria-label': 'Close navigation menu' }}
        >
          <Stack component="nav" aria-label="Primary" gap="xs">
            {pages.map((p) => (
              <NavLink
                key={p.key}
                href={`#/${p.key}`}
                label={p.label}
                variant="filled"
                autoContrast
                active={page === p.key}
                aria-current={page === p.key ? 'page' : undefined}
                onClick={drawer.close}
              />
            ))}
          </Stack>
        </Drawer>

        <AppShell.Main>
          <Container size="lg" px={0} py="md">
            {page === 'dashboard' && <Dashboard projects={projects} focusHeading={navigated} />}
            {page === 'projects' && (
              <Projects
                projects={projects}
                focusHeading={navigated}
                onCreate={create}
                onUpdate={update}
                onDelete={remove}
              />
            )}
            {page === 'team' && (
              <Team
                team={team}
                projects={projects}
                focusHeading={navigated}
                onInvite={(member) => setTeam((current) => [...current, member])}
                onChangeAccess={(id, access) =>
                  setTeam((current) => current.map((m) => (m.id === id ? { ...m, access } : m)))
                }
                onRemove={(id) => setTeam((current) => current.filter((m) => m.id !== id))}
              />
            )}
            {page === 'settings' && (
              <Settings
                focusHeading={navigated}
                profile={profile}
                onProfileChange={setProfile}
                prefs={prefs}
                onPrefsChange={setPrefs}
                density={density}
                onDensityChange={setDensity}
              />
            )}
          </Container>
        </AppShell.Main>
      </AppShell>
    </DensityProvider>
  )
}

export function App() {
  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <Notifications position="bottom-right" />
      <Shell />
    </MantineProvider>
  )
}
