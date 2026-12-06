import { useMemo, useState } from 'react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { AppShell } from './AppShell'
import { ToastProvider } from './components/ToastProvider'
import { createAppTheme } from './theme'
import type { Density } from './theme'
import './layout.css'

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => createAppTheme(density), [density])

  return (
    // storageManager={null}: all state, including the color mode, stays in memory.
    <ThemeProvider theme={theme} storageManager={null} defaultMode="system" disableTransitionOnChange noSsr>
      <CssBaseline enableColorScheme />
      <ToastProvider>
        <AppShell density={density} onDensityChange={setDensity} />
      </ToastProvider>
    </ThemeProvider>
  )
}
