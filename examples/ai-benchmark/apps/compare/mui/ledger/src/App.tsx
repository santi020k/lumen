import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CssBaseline from '@mui/material/CssBaseline'
import Link from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { ThemeProvider } from '@mui/material/styles'
import type { SnackbarCloseReason } from '@mui/material/Snackbar'
import AddRounded from '@mui/icons-material/AddRounded'
import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { clients, invoices as seedInvoices } from './data'
import type { Invoice } from './data'
import { AppHeader } from './components/AppHeader'
import { InvoiceDialog } from './components/InvoiceDialog'
import type { InvoiceFormValues } from './components/InvoiceDialog'
import { InvoiceTable } from './components/InvoiceTable'
import { SummaryTiles } from './components/SummaryTiles'
import { theme } from './theme'
import { nextInvoiceNumber, todayIso } from './utils'

interface Toast {
  key: number
  message: string
}

export function App() {
  return (
    <ThemeProvider theme={theme} defaultMode="system" noSsr disableTransitionOnChange>
      <CssBaseline enableColorScheme />
      <Shell />
    </ThemeProvider>
  )
}

function Shell() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((i) => ({ ...i })))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogSession, setDialogSession] = useState(0)
  const [toast, setToast] = useState<Toast | null>(null)
  const [toastOpen, setToastOpen] = useState(false)

  const nextNumber = nextInvoiceNumber(invoices)

  const openDialog = () => {
    setDialogSession((n) => n + 1)
    setDialogOpen(true)
  }

  const createInvoice = (values: InvoiceFormValues) => {
    const invoice: Invoice = {
      id: `i${Date.now()}`,
      number: nextNumber,
      issuedOn: todayIso(),
      ...values
    }
    setInvoices((prev) => [...prev, invoice])
    setDialogOpen(false)
    setToast({ key: Date.now(), message: 'Invoice created' })
    setToastOpen(true)
  }

  const handleToastClose = (_event: SyntheticEvent | Event, reason?: SnackbarCloseReason) => {
    if (reason === 'clickaway') return
    setToastOpen(false)
  }

  return (
    <div className="app">
      <Link
        href="#main"
        className="skip-link"
        underline="always"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to main content
      </Link>
      <AppHeader />
      <main id="main" tabIndex={-1} className="app-main">
        <header className="page-header page-header--with-action">
          <div>
            <Typography component="h1" variant="h1">
              Invoices
            </Typography>
            <Typography color="text.secondary">Track what’s billed, due and paid.</Typography>
          </div>
          <Button variant="contained" startIcon={<AddRounded />} onClick={openDialog}>
            New invoice
          </Button>
        </header>

        <SummaryTiles invoices={invoices} />
        <InvoiceTable invoices={invoices} clients={clients} />
      </main>

      <InvoiceDialog
        open={dialogOpen}
        sessionKey={dialogSession}
        clients={clients}
        nextNumber={nextNumber}
        onClose={() => setDialogOpen(false)}
        onSubmit={createInvoice}
      />

      <Snackbar
        key={toast?.key}
        open={toastOpen}
        autoHideDuration={4000}
        onClose={handleToastClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setToastOpen(false)} severity="success" variant="filled" sx={{ width: '100%' }}>
          {toast?.message}
        </Alert>
      </Snackbar>
    </div>
  )
}
