import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import CssBaseline from '@mui/material/CssBaseline'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { ThemeProvider, useColorScheme, useTheme } from '@mui/material/styles'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import MenuIcon from '@mui/icons-material/Menu'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import StickyNote2OutlinedIcon from '@mui/icons-material/StickyNote2Outlined'
import { projects as seedProjects, type Project } from './data'
import { DensityContext, ToastProvider } from './context'
import { buildTheme, type Density } from './theme'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import type { ProjectFormValues } from './pages/ProjectDialog'
import { Settings } from './pages/Settings'

type RouteId = 'dashboard' | 'projects' | 'settings'

const routes: { id: RouteId; label: string; icon: ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon /> },
  { id: 'projects', label: 'Projects', icon: <FolderOutlinedIcon /> },
  { id: 'settings', label: 'Settings', icon: <SettingsOutlinedIcon /> }
]

function parseHash(hash: string): RouteId {
  const id = hash.replace(/^#\/?/, '')

  return routes.find(route => route.id === id)?.id ?? 'dashboard'
}

function useHashRoute(): RouteId {
  const [route, setRoute] = useState<RouteId>(() => parseHash(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))

    window.addEventListener('hashchange', onChange)

    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}

function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const resolved = mode === 'system' ? systemMode : mode
  const isDark = resolved === 'dark'

  return (
    <Tooltip title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
      <IconButton
        color="inherit"
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        onClick={() => setMode(isDark ? 'light' : 'dark')}
      >
        {isDark ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
      </IconButton>
    </Tooltip>
  )
}

function Shell() {
  const route = useHashRoute()
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [items, setItems] = useState<Project[]>(() => [...seedProjects])
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const label = routes.find(r => r.id === route)?.label ?? 'Dashboard'

    document.title = `${label} · Fieldnote`
  }, [route])

  const create = useCallback((values: ProjectFormValues) => {
    setItems(prev => [
      ...prev,
      {
        id: `p${Date.now()}`,
        ...values,
        progress: values.status === 'done' ? 100 : 0,
        spent: 0
      }
    ])
  }, [])

  const update = useCallback((id: string, values: ProjectFormValues) => {
    setItems(prev => prev.map(p => (p.id === id ? { ...p, ...values } : p)))
  }, [])

  const remove = useCallback((id: string) => {
    setItems(prev => prev.filter(p => p.id !== id))
  }, [])

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Button
        onClick={() => mainRef.current?.focus()}
        sx={{
          position: 'absolute',
          left: 8,
          top: -64,
          zIndex: 'tooltip',
          bgcolor: 'background.paper',
          '&:focus-visible': { top: 8 }
        }}
      >
        Skip to content
      </Button>

      <AppBar
        position="sticky"
        color="inherit"
        sx={{ bgcolor: 'background.paper', color: 'text.primary', borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <IconButton
            ref={menuButtonRef}
            color="inherit"
            edge="start"
            aria-label="Open navigation menu"
            aria-controls="mobile-navigation"
            aria-expanded={drawerOpen && !isDesktop}
            onClick={() => setDrawerOpen(true)}
            sx={{ display: { xs: 'inline-flex', md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <StickyNote2OutlinedIcon aria-hidden="true" color="primary" />
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, mr: 2 }}>
            Fieldnote
          </Typography>

          <Box component="nav" aria-label="Primary" sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5, flexGrow: 1 }}>
            {routes.map(r => (
              <Button
                key={r.id}
                component="a"
                href={`#/${r.id}`}
                color={route === r.id ? 'primary' : 'inherit'}
                variant={route === r.id ? 'contained' : 'text'}
                aria-current={route === r.id ? 'page' : undefined}
                startIcon={r.icon}
              >
                {r.label}
              </Button>
            ))}
          </Box>
          <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />
          <ThemeToggle />
        </Toolbar>
      </AppBar>

      <Drawer
        id="mobile-navigation"
        open={drawerOpen && !isDesktop}
        onClose={() => setDrawerOpen(false)}
        slotProps={{ transition: { onExited: () => menuButtonRef.current?.focus() } }}
      >
        <Box component="nav" aria-label="Primary mobile" sx={{ width: 260, pt: 1 }}>
          <Typography variant="overline" component="p" color="text.secondary" sx={{ px: 2 }}>
            Navigate
          </Typography>
          <List>
            {routes.map(r => (
              <ListItemButton
                key={r.id}
                component="a"
                href={`#/${r.id}`}
                selected={route === r.id}
                aria-current={route === r.id ? 'page' : undefined}
                onClick={() => setDrawerOpen(false)}
              >
                <ListItemIcon>{r.icon}</ListItemIcon>
                <ListItemText primary={r.label} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

      <Container
        component="main"
        ref={mainRef}
        tabIndex={-1}
        maxWidth="lg"
        sx={{ flexGrow: 1, py: { xs: 2.5, md: 4 }, px: { xs: 2, sm: 3 }, outline: 'none' }}
      >
        {route === 'dashboard' && <Dashboard projects={items} />}
        {route === 'projects' && <Projects projects={items} onCreate={create} onUpdate={update} onDelete={remove} />}
        {route === 'settings' && <Settings />}
      </Container>
    </Box>
  )
}

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => buildTheme(density), [density])
  const densityValue = useMemo(() => ({ density, setDensity }), [density])

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      <DensityContext value={densityValue}>
        <ToastProvider>
          <Shell />
        </ToastProvider>
      </DensityContext>
    </ThemeProvider>
  )
}
