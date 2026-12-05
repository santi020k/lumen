import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import CloseRounded from '@mui/icons-material/CloseRounded'
import DarkModeRounded from '@mui/icons-material/DarkModeRounded'
import DashboardRounded from '@mui/icons-material/DashboardRounded'
import FolderRounded from '@mui/icons-material/FolderRounded'
import GroupRounded from '@mui/icons-material/GroupRounded'
import LightModeRounded from '@mui/icons-material/LightModeRounded'
import MenuRounded from '@mui/icons-material/MenuRounded'
import SettingsRounded from '@mui/icons-material/SettingsRounded'
import StickyNote2Rounded from '@mui/icons-material/StickyNote2Rounded'
import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import type { Page } from '../routing'
import { pageHref } from '../routing'

const navItems: { page: Page; label: string; icon: ReactElement }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: <DashboardRounded /> },
  { page: 'projects', label: 'Projects', icon: <FolderRounded /> },
  { page: 'team', label: 'Team', icon: <GroupRounded /> },
  { page: 'settings', label: 'Settings', icon: <SettingsRounded /> }
]

interface AppHeaderProps {
  page: Page
}

export function AppHeader({ page }: AppHeaderProps) {
  const isNarrow = useMediaQuery('(max-width: 767.95px)', { noSsr: true })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { mode, systemMode, setMode } = useColorScheme()
  const resolvedMode = (mode === 'system' ? systemMode : mode) ?? 'light'
  const nextMode = resolvedMode === 'dark' ? 'light' : 'dark'
  const toggleLabel = `Switch to ${nextMode} theme`

  useEffect(() => {
    if (!isNarrow) setDrawerOpen(false)
  }, [isNarrow])

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Toolbar component="div" className="app-toolbar">
        {isNarrow && (
          <IconButton
            edge="start"
            aria-label="Open navigation menu"
            aria-controls={drawerOpen ? 'nav-drawer' : undefined}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuRounded />
          </IconButton>
        )}
        <Box className="app-brand">
          <StickyNote2Rounded color="primary" aria-hidden="true" />
          <Typography component="p" variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
            Fieldnote
          </Typography>
        </Box>

        {!isNarrow && (
          <Box component="nav" aria-label="Primary" className="app-nav">
            {navItems.map((item) => {
              const current = item.page === page
              return (
                <Button
                  key={item.page}
                  href={pageHref(item.page)}
                  startIcon={item.icon}
                  color={current ? 'primary' : 'inherit'}
                  variant={current ? 'contained' : 'text'}
                  aria-current={current ? 'page' : undefined}
                  sx={current ? undefined : { color: 'text.secondary' }}
                >
                  {item.label}
                </Button>
              )
            })}
          </Box>
        )}

        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title={toggleLabel}>
          <IconButton aria-label={toggleLabel} onClick={() => setMode(nextMode)}>
            {resolvedMode === 'dark' ? <LightModeRounded /> : <DarkModeRounded />}
          </IconButton>
        </Tooltip>
      </Toolbar>

      <Drawer
        id="nav-drawer"
        anchor="left"
        open={isNarrow && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: { sx: { width: 280, maxWidth: '85vw' }, 'aria-label': 'Navigation' }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.5 }}>
          <StickyNote2Rounded color="primary" aria-hidden="true" />
          <Typography component="p" variant="h6" sx={{ fontWeight: 700, flexGrow: 1 }}>
            Fieldnote
          </Typography>
          <IconButton aria-label="Close navigation menu" onClick={() => setDrawerOpen(false)}>
            <CloseRounded />
          </IconButton>
        </Box>
        <Divider />
        <nav aria-label="Primary">
          <List>
            {navItems.map((item) => {
              const current = item.page === page
              return (
                <ListItem key={item.page} disablePadding>
                  <ListItemButton
                    component="a"
                    href={pageHref(item.page)}
                    selected={current}
                    aria-current={current ? 'page' : undefined}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} />
                  </ListItemButton>
                </ListItem>
              )
            })}
          </List>
        </nav>
      </Drawer>
    </AppBar>
  )
}
