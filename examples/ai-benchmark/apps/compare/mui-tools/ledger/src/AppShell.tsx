import { useEffect, useState } from 'react'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import { clients, invoices as seedInvoices } from './data'
import type { Invoice } from './data'
import type { InvoiceDraft } from './components/InvoiceDialog'
import { todayIso } from './lib/format'
import { Invoices } from './pages/Invoices'

function nextInvoiceNumber(invoices: Invoice[]): string {
  const highest = invoices.reduce((max, inv) => {
    const n = Number(inv.number.replace(/\D/g, ''))
    return Number.isFinite(n) && n > max ? n : max
  }, 1000)
  return `INV-${highest + 1}`
}

export function AppShell() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((inv) => ({ ...inv })))

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  const createInvoice = (draft: InvoiceDraft) => {
    setInvoices((prev) => [
      ...prev,
      { id: `i-${Date.now()}`, number: nextInvoiceNumber(prev), issuedOn: todayIso(), ...draft }
    ])
  }

  return (
    <div className="lg-app">
      <Button
        className="lg-skip-link"
        variant="contained"
        onClick={() => document.getElementById('main')?.focus()}
      >
        Skip to main content
      </Button>

      <AppBar
        component="header"
        position="sticky"
        color="inherit"
        sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <Brand />
          <Box sx={{ flexGrow: 1 }} />
          <ThemeToggle />
        </Toolbar>
      </AppBar>

      <Box component="main" id="main" tabIndex={-1} className="lg-main" sx={{ '&:focus': { outline: 'none' } }}>
        <Invoices invoices={invoices} clients={clients} onCreate={createInvoice} />
      </Box>
    </div>
  )
}

function Brand() {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 32,
          height: 32,
          borderRadius: 2,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          fontWeight: 700,
          fontSize: 16
        }}
      >
        L
      </Box>
      <Typography component="p" variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }} noWrap>
        Ledger
      </Typography>
    </Stack>
  )
}

function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const resolved = (mode === 'system' ? systemMode : mode) ?? 'light'
  const next = resolved === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={() => setMode(next)}>
        {resolved === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  )
}
