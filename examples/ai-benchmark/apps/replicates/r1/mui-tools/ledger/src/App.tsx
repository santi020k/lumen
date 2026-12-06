import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import './styles.css'
import { useState } from 'react'
import Alert from '@mui/material/Alert'
import CssBaseline from '@mui/material/CssBaseline'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ThemeProvider } from '@mui/material/styles'
import { invoices as seedInvoices, type Invoice } from './data'
import { AppShell } from './components/AppShell'
import type { InvoiceInput } from './components/InvoiceDialog'
import { Invoices } from './components/Invoices'
import { Summary } from './components/Summary'
import { theme } from './theme'

function nextNumber(list: Invoice[]): string {
  const max = list.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, '')) || 0), 0)
  return `INV-${max + 1}`
}

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map(i => ({ ...i })))
  const [toast, setToast] = useState({ message: '', key: 0, open: false })

  const create = (input: InvoiceInput) => {
    const today = new Date().toISOString().slice(0, 10)
    setInvoices(list => [...list, { ...input, id: `i${Date.now()}`, number: nextNumber(list), issuedOn: today }])
    setToast(t => ({ message: 'Invoice created', key: t.key + 1, open: true }))
  }

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline enableColorScheme />
      <AppShell>
        <Stack spacing={3}>
          <Typography variant="h1" component="h1">
            Invoices overview
          </Typography>
          <Summary invoices={invoices} />
          <Invoices invoices={invoices} onCreate={create} />
        </Stack>
      </AppShell>
      <Snackbar
        key={toast.key}
        open={toast.open}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return
          setToast(t => ({ ...t, open: false }))
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToast(t => ({ ...t, open: false }))}>
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  )
}
