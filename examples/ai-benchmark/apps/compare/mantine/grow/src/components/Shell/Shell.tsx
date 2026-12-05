import {
  ActionIcon,
  AppShell,
  Burger,
  Drawer,
  Group,
  NavLink,
  Stack,
  Text,
  ThemeIcon,
  useComputedColorScheme,
  useMantineColorScheme
} from '@mantine/core'
import { useDisclosure, useHash, useMediaQuery } from '@mantine/hooks'
import { type ComponentType, type Dispatch, type SetStateAction, useEffect } from 'react'
import type { Project } from '../../data'
import { DashboardPage } from '../../pages/Dashboard/DashboardPage'
import { ProjectsPage } from '../../pages/Projects/ProjectsPage'
import { SettingsPage } from '../../pages/Settings/SettingsPage'
import { TeamPage } from '../../pages/Team/TeamPage'
import type { Density } from '../../theme/theme'
import type { NotificationPreferences, PageId, Profile, TeamMember } from '../../types'
import { IconDashboard, IconFolders, IconMoon, IconNotebook, IconSettings, IconSun, IconUsers } from '../icons'
import classes from './Shell.module.css'

interface NavItem {
  id: PageId
  label: string
  icon: ComponentType<{ size?: number }>
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: IconDashboard },
  { id: 'projects', label: 'Projects', icon: IconFolders },
  { id: 'team', label: 'Team', icon: IconUsers },
  { id: 'settings', label: 'Settings', icon: IconSettings }
]

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  team: 'Team',
  settings: 'Settings'
}

function pageFromHash(hash: string): PageId {
  const id = hash.replace(/^#\/?/, '')
  return id === 'projects' || id === 'team' || id === 'settings' ? id : 'dashboard'
}

function NavLinks({ page, onNavigate }: { page: PageId; onNavigate?: () => void }) {
  return (
    <Stack gap={4}>
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = page === id
        return (
          <NavLink
            key={id}
            component="a"
            href={`#/${id}`}
            label={label}
            leftSection={<Icon size={20} />}
            active={active}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
          />
        )
      })}
    </Stack>
  )
}

function ColorSchemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light', { getInitialValueInEffect: false })
  const next = computed === 'dark' ? 'light' : 'dark'

  return (
    <ActionIcon
      variant="default"
      size="lg"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => setColorScheme(next)}
    >
      {computed === 'dark' ? <IconSun /> : <IconMoon />}
    </ActionIcon>
  )
}

function Brand() {
  return (
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon aria-hidden="true">
        <IconNotebook size={16} />
      </ThemeIcon>
      <Text component="span" fw={700} size="lg" c="var(--mantine-color-bright)">
        Fieldnote
      </Text>
    </Group>
  )
}

interface ShellProps {
  projects: Project[]
  setProjects: Dispatch<SetStateAction<Project[]>>
  team: TeamMember[]
  setTeam: Dispatch<SetStateAction<TeamMember[]>>
  profile: Profile
  onProfileChange: (profile: Profile) => void
  notificationPreferences: NotificationPreferences
  onNotificationPreferencesChange: Dispatch<SetStateAction<NotificationPreferences>>
  density: Density
  onDensityChange: (density: Density) => void
}

export function Shell(props: ShellProps) {
  const [hash] = useHash()
  const page = pageFromHash(hash)
  const [drawerOpened, drawer] = useDisclosure(false)
  const isDesktop = useMediaQuery('(min-width: 48em)')
  const closeDrawer = drawer.close

  useEffect(() => {
    if (isDesktop) closeDrawer()
  }, [isDesktop, closeDrawer])

  useEffect(() => {
    document.title = `${PAGE_TITLES[page]} · Fieldnote`
    window.scrollTo({ top: 0 })
  }, [page])

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 240, breakpoint: 'sm', collapsed: { mobile: true } }}
      padding={{ base: 'md', sm: 'xl' }}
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
            <Brand />
          </Group>
          <ColorSchemeToggle />
        </Group>
      </AppShell.Header>

      {/* Hidden (not just translated off-screen) below sm so its links leave the tab order. */}
      <AppShell.Navbar p="md" visibleFrom="sm">
        <nav aria-label="Primary">
          <NavLinks page={page} />
        </nav>
      </AppShell.Navbar>

      <AppShell.Main>
        <div className={classes.content}>
          {page === 'dashboard' && <DashboardPage projects={props.projects} />}
          {page === 'projects' && <ProjectsPage projects={props.projects} setProjects={props.setProjects} />}
          {page === 'team' && <TeamPage team={props.team} setTeam={props.setTeam} projects={props.projects} />}
          {page === 'settings' && (
            <SettingsPage
              profile={props.profile}
              onProfileChange={props.onProfileChange}
              notificationPreferences={props.notificationPreferences}
              onNotificationPreferencesChange={props.onNotificationPreferencesChange}
              density={props.density}
              onDensityChange={props.onDensityChange}
            />
          )}
        </div>
      </AppShell.Main>

      <Drawer
        opened={drawerOpened}
        onClose={drawer.close}
        title="Fieldnote"
        size="xs"
        closeButtonProps={{ 'aria-label': 'Close navigation' }}
      >
        <nav aria-label="Primary">
          <NavLinks page={page} onNavigate={drawer.close} />
        </nav>
      </Drawer>
    </AppShell>
  )
}
