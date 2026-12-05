import type { ReactNode } from 'react'
import { useColorScheme } from '@mui/material/styles'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'

export function AppShell({ children }: { children: ReactNode }) {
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
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, flexGrow: 1 }}>
            Ledger
          </Typography>
          <IconButton
            color="inherit"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setMode(isDark ? 'light' : 'dark')}
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Toolbar>
      </AppBar>
      <Box component="main" id="main" tabIndex={-1} className="app-main" sx={{ p: { xs: 2, md: 4 }, outline: 'none' }}>
        {children}
      </Box>
    </div>
  )
}
