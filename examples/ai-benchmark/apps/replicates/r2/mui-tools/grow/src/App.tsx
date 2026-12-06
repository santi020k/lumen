import { useEffect, useMemo, useRef, useState } from 'react'
import { ThemeProvider, useColorScheme } from '@mui/material/styles'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import CssBaseline from '@mui/material/CssBaseline'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import MenuIcon from '@mui/icons-material/Menu'
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined'
import FolderIcon from '@mui/icons-material/FolderOpenOutlined'
import PeopleIcon from '@mui/icons-material/PeopleOutlined'
import SettingsIcon from '@mui/icons-material/SettingsOutlined'
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeIcon from '@mui/icons-material/LightModeOutlined'
import NotesIcon from '@mui/icons-material/EditNote'
import type { ReactElement } from 'react'
import { buildTheme } from './theme'
import type { Density } from './theme'
import { StoreProvider } from './store'
import { Dashboard } from './Dashboard'
import { Projects } from './Projects'
import { Settings } from './Settings'
import { Team } from './Team'

type Route = 'dashboard' | 'projects' | 'team' | 'settings'

const routes: { key: Route; label: string; icon: ReactElement }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { key: 'projects', label: 'Projects', icon: <FolderIcon /> },
  { key: 'team', label: 'Team', icon: <PeopleIcon /> },
  { key: 'settings', label: 'Settings', icon: <SettingsIcon /> }
]

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  return routes.find((r) => r.key === h)?.key ?? 'dashboard'
}

function useRoute(): Route {
  const [route, setRoute] = useState<Route>(routeFromHash)
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

function Shell() {
  const route = useRoute()
  const narrow = useMediaQuery('(max-width:767.95px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { mode, systemMode, setMode } = useColorScheme()

  useEffect(() => {
    if (!narrow) setDrawerOpen(false)
  }, [narrow])

  useEffect(() => {
    const label = routes.find((r) => r.key === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
  }, [route])

  const resolved = mode === 'system' ? systemMode : mode
  const isDark = resolved === 'dark'

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="a"
        href="#main"
        sx={{
          position: 'absolute',
          left: 8,
          top: -60,
          zIndex: 2000,
          bgcolor: 'background.paper',
          color: 'text.primary',
          p: 1,
          borderRadius: 1,
          '&:focus': { top: 8 }
        }}
      >
        Skip to content
      </Box>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Toolbar>
          {narrow && (
            <IconButton
              ref={menuButtonRef}
              edge="start"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              sx={{ mr: 1 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <NotesIcon aria-hidden color="primary" sx={{ mr: 1 }} />
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, mr: 3 }}>
            Fieldnote
          </Typography>
          {!narrow && (
            <Box component="nav" aria-label="Primary" sx={{ flexGrow: 1 }}>
              <Stack component="ul" direction="row" spacing={0.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {routes.map((r) => (
                  <li key={r.key}>
                    <Button
                      href={`#/${r.key}`}
                      color={route === r.key ? 'primary' : 'inherit'}
                      aria-current={route === r.key ? 'page' : undefined}
                      startIcon={r.icon}
                      sx={{ fontWeight: route === r.key ? 700 : 500, borderBottom: 2, borderRadius: 0, borderColor: route === r.key ? 'primary.main' : 'transparent' }}
                    >
                      {r.label}
                    </Button>
                  </li>
                ))}
              </Stack>
            </Box>
          )}
          <Box sx={{ flexGrow: narrow ? 1 : 0 }} />
          <IconButton
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setMode(isDark ? 'light' : 'dark')}
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={narrow && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          transition: { onExited: () => menuButtonRef.current?.focus() },
          paper: { 'aria-label': 'Navigation menu' }
        }}
      >
        <Box component="nav" aria-label="Primary" sx={{ width: 260 }}>
          <Typography variant="h6" component="p" sx={{ p: 2, fontWeight: 700 }}>
            Fieldnote
          </Typography>
          <Divider />
          <List>
            {routes.map((r) => (
              <ListItemButton
                key={r.key}
                component="a"
                href={`#/${r.key}`}
                selected={route === r.key}
                aria-current={route === r.key ? 'page' : undefined}
                onClick={() => setDrawerOpen(false)}
              >
                <ListItemIcon>{r.icon}</ListItemIcon>
                <ListItemText primary={r.label} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

      <Container component="main" id="main" maxWidth="lg" sx={{ py: { xs: 2, sm: 4 }, flexGrow: 1, minWidth: 0 }}>
        {route === 'dashboard' && <Dashboard />}
        {route === 'projects' && <Projects />}
        {route === 'team' && <Team />}
        {route === 'settings' && <Settings />}
      </Container>
    </Box>
  )
}

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => buildTheme(density), [density])

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      <StoreProvider density={density} setDensity={setDensity}>
        <Shell />
      </StoreProvider>
    </ThemeProvider>
  )
}
