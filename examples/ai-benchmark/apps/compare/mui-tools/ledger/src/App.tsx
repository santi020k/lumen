import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { AppShell } from './AppShell'
import { ToastProvider } from './components/ToastProvider'
import { theme } from './theme'
import './layout.css'

export function App() {
  return (
    // storageManager={null}: all state, including the color mode, stays in memory.
    <ThemeProvider theme={theme} storageManager={null} defaultMode="system" disableTransitionOnChange noSsr>
      <CssBaseline enableColorScheme />
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </ThemeProvider>
  )
}
