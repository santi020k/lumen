import { useRef, useState, type ReactNode } from 'react'
import { useColorScheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import MenuIcon from '@mui/icons-material/Menu'
import DashboardIcon from '@mui/icons-material/Dashboard'
import FolderIcon from '@mui/icons-material/Folder'
import GroupIcon from '@mui/icons-material/Group'
import SettingsIcon from '@mui/icons-material/Settings'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'

const navItems: { page: Page; label: string; icon: ReactNode }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { page: 'projects', label: 'Projects', icon: <FolderIcon /> },
  { page: 'team', label: 'Team', icon: <GroupIcon /> },
  { page: 'settings', label: 'Settings', icon: <SettingsIcon /> }
]

interface Props {
  page: Page
  children: ReactNode
}

export function AppShell({ page, children }: Props) {
  const isMobile = useMediaQuery('(max-width:767.95px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { mode, systemMode, setMode } = useColorScheme()

  const resolved = mode === 'system' ? systemMode : mode
  const isDark = resolved === 'dark'

  return (
    <div className="app-layout">
      <Link
        href="#main"
        onClick={e => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        sx={{
          position: 'absolute',
          left: 8,
          top: -64,
          zIndex: 'tooltip',
          bgcolor: 'background.paper',
          px: 2,
          py: 1,
          borderRadius: 1,
          '&:focus': { top: 8 }
        }}
      >
        Skip to content
      </Link>
      <AppBar position="sticky" component="header">
        <Toolbar sx={{ gap: 1 }}>
          {isMobile ? (
            <IconButton
              ref={menuButtonRef}
              color="inherit"
              edge="start"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          ) : null}
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, mr: 2, flexGrow: isMobile ? 1 : 0 }}>
            Fieldnote
          </Typography>
          {!isMobile ? (
            <Box component="nav" aria-label="Primary" sx={{ flexGrow: 1, display: 'flex', gap: 0.5 }}>
              {navItems.map(item => (
                <Button
                  key={item.page}
                  color="inherit"
                  href={`#/${item.page}`}
                  startIcon={item.icon}
                  aria-current={page === item.page ? 'page' : undefined}
                  sx={{
                    borderBottom: 2,
                    borderColor: page === item.page ? 'currentColor' : 'transparent',
                    borderRadius: 0
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Box>
          ) : null}
          <IconButton
            color="inherit"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setMode(isDark ? 'light' : 'dark')}
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        open={isMobile && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        disableRestoreFocus
        slotProps={{
          transition: { onExited: () => menuButtonRef.current?.focus() },
          paper: { sx: { width: 260 } }
        }}
      >
        <Box component="nav" aria-label="Primary">
          <Typography variant="h6" component="p" sx={{ p: 2, fontWeight: 700 }}>
            Fieldnote
          </Typography>
          <List>
            {navItems.map(item => (
              <ListItemButton
                key={item.page}
                component="a"
                href={`#/${item.page}`}
                selected={page === item.page}
                aria-current={page === item.page ? 'page' : undefined}
                onClick={() => setDrawerOpen(false)}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

      <Box
        component="main"
        id="main"
        tabIndex={-1}
        className="app-main"
        sx={{ p: { xs: 2, md: 4 }, outline: 'none' }}
      >
        {children}
      </Box>
    </div>
  )
}
