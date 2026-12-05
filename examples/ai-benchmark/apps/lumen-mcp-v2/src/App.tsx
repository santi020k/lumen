import {
  AppHeader,
  Button,
  Drawer,
  DialogBody,
  DialogHeader,
  DialogTitle,
  SkipLink,
  ThemeToggle,
  ToastProvider,
  useDialog
} from '@santi020k/lumen-react'
import { Icon, LayoutDashboard, FolderKanban, Menu, Settings, X } from '@santi020k/lumen-react/icons'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { activity as seedActivity, projects as seedProjects, type Project } from './data'
import { isView, views, type Density, type ResolvedTheme, type ThemePreference, type View } from './model'
import { DashboardView } from './views/DashboardView'
import { ProjectsView } from './views/ProjectsView'
import { SettingsView } from './views/SettingsView'

const viewIcons = { dashboard: LayoutDashboard, projects: FolderKanban, settings: Settings } as const

const readHashView = (): View => {
  const value = window.location.hash.replace(/^#\/?/, '')
  return isView(value) ? value : 'dashboard'
}

const darkQuery = '(prefers-color-scheme: dark)'

const subscribeToScheme = (onChange: () => void): (() => void) => {
  const media = window.matchMedia(darkQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const readSystemDark = (): boolean => window.matchMedia(darkQuery).matches

function PrimaryNav({
  current,
  label,
  onNavigate
}: {
  current: View
  label: string
  onNavigate?: () => void
}) {
  return (
    <nav aria-label={label} className="primary-nav">
      <ul>
        {views.map(view => (
          <li key={view.id}>
            <Button
              asChild
              variant={current === view.id ? 'secondary' : 'ghost'}
              className="primary-nav__link"
            >
              <a
                href={`#/${view.id}`}
                aria-current={current === view.id ? 'page' : undefined}
                onClick={onNavigate}
              >
                <Icon icon={viewIcons[view.id]} />
                {view.label}
              </a>
            </Button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function App() {
  const [view, setView] = useState<View>(readHashView)
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const systemDark = useSyncExternalStore(subscribeToScheme, readSystemDark, () => false)
  const resolvedTheme: ResolvedTheme =
    themePreference === 'system' ? (systemDark ? 'dark' : 'light') : themePreference

  const drawer = useDialog()
  const closeDrawer = drawer.close

  useEffect(() => {
    const onHashChange = () => setView(readHashView())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    const title = views.find(item => item.id === view)?.label ?? 'Dashboard'
    document.title = `${title} · Fieldnote`
  }, [view])

  // Close the drawer if the viewport grows past the compact breakpoint.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 48rem)')
    const onChange = () => {
      if (media.matches) closeDrawer()
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [closeDrawer])

  const toggleTheme = useCallback(() => {
    setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')
  }, [resolvedTheme])

  return (
    <ToastProvider placement="bottom-right" maxCount={4}>
      <div className="app" data-ui-density={density} data-density={density}>
        <SkipLink href="#main">Skip to content</SkipLink>
        <AppHeader
          className="app-header"
          leading={
            <Button
              {...drawer.triggerProps}
              variant="ghost"
              size="icon"
              className="menu-button"
              aria-label="Open navigation menu"
              aria-expanded={drawer.open}
            >
              <Icon icon={Menu} />
            </Button>
          }
          actions={
            <ThemeToggle
              aria-label="Dark theme"
              aria-pressed={resolvedTheme === 'dark'}
              title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggleTheme}
            />
          }
        >
          <div className="app-header__title">
            <a className="brand" href="#/dashboard">
              <span className="brand__mark" aria-hidden="true">
                F
              </span>
              <span className="brand__name">Fieldnote</span>
            </a>
            <PrimaryNav current={view} label="Primary" />
          </div>
        </AppHeader>

        <Drawer {...drawer.dialogProps} aria-labelledby="nav-drawer-title" className="nav-drawer">
          <DialogHeader className="nav-drawer__header">
            <DialogTitle id="nav-drawer-title">Fieldnote</DialogTitle>
            <Button {...drawer.closeProps} variant="ghost" size="icon" aria-label="Close navigation menu">
              <Icon icon={X} />
            </Button>
          </DialogHeader>
          <DialogBody>
            <PrimaryNav current={view} label="Primary (menu)" onNavigate={closeDrawer} />
          </DialogBody>
        </Drawer>

        <main id="main" className="main" tabIndex={-1}>
          {view === 'dashboard' && <DashboardView projects={projects} activity={seedActivity} />}
          {view === 'projects' && <ProjectsView projects={projects} onProjectsChange={setProjects} />}
          {view === 'settings' && (
            <SettingsView
              themePreference={themePreference}
              onThemePreferenceChange={setThemePreference}
              density={density}
              onDensityChange={setDensity}
            />
          )}
        </main>
      </div>
    </ToastProvider>
  )
}
