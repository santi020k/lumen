import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import DarkModeRounded from '@mui/icons-material/DarkModeRounded'
import LightModeRounded from '@mui/icons-material/LightModeRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'

export function AppHeader() {
  const { mode, systemMode, setMode } = useColorScheme()
  const resolvedMode = (mode === 'system' ? systemMode : mode) ?? 'light'
  const nextMode = resolvedMode === 'dark' ? 'light' : 'dark'
  const toggleLabel = `Switch to ${nextMode} theme`

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Toolbar component="div" className="app-toolbar">
        <Box className="app-brand">
          <ReceiptLongRounded color="primary" aria-hidden="true" />
          <Typography component="p" variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
            Ledger
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title={toggleLabel}>
          <IconButton aria-label={toggleLabel} onClick={() => setMode(nextMode)}>
            {resolvedMode === 'dark' ? <LightModeRounded /> : <DarkModeRounded />}
          </IconButton>
        </Tooltip>
      </Toolbar>
    </AppBar>
  )
}
