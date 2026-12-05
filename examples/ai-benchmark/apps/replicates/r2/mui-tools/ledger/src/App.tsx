import { useMemo, useRef, useState } from 'react'
import { ThemeProvider, useColorScheme } from '@mui/material/styles'
import AddIcon from '@mui/icons-material/Add'
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeIcon from '@mui/icons-material/LightModeOutlined'
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
import Alert from '@mui/material/Alert'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Container from '@mui/material/Container'
import CssBaseline from '@mui/material/CssBaseline'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { clients, invoices as seed } from './data'
import type { Invoice, InvoiceStatus } from './data'
import { theme } from './theme'
import { InvoiceDialog } from './InvoiceDialog'
import type { InvoiceInput } from './InvoiceDialog'
import { formatDate, formatMoney, statusColors, statusLabels, statusOrder, todayIso } from './utils'

type StatusFilter = 'all' | InvoiceStatus

const clientName = (id: string): string => clients.find((c) => c.id === id)?.name ?? 'Unknown'

function StatTile({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }} component="section" aria-label={label}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 700, mt: 0.5, overflowWrap: 'anywhere' }}>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <Chip size="small" variant="outlined" color={statusColors[status]} label={statusLabels[status]} />
}

function Shell() {
  const { mode, systemMode, setMode } = useColorScheme()
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark'

  const [items, setItems] = useState<Invoice[]>(seed)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toastOpen, setToastOpen] = useState(false)
  const newButtonRef = useRef<HTMLButtonElement>(null)

  const sum = (statuses: InvoiceStatus[]) =>
    items.filter((i) => statuses.includes(i.status)).reduce((s, i) => s + i.amount, 0)
  const count = (statuses: InvoiceStatus[]) => items.filter((i) => statuses.includes(i.status)).length

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items
      .filter((i) => statusFilter === 'all' || i.status === statusFilter)
      .filter((i) => !q || i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q))
  }, [items, query, statusFilter])

  const filtersActive = query !== '' || statusFilter !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
  }

  const save = (input: InvoiceInput) => {
    const next = items.reduce((max, i) => Math.max(max, Number(i.number.replace(/\D/g, '')) || 0), 1000) + 1
    const invoice: Invoice = {
      id: `i${Date.now()}`,
      number: `INV-${next}`,
      clientId: input.clientId,
      amount: input.amount,
      issuedOn: todayIso(),
      dueDate: input.dueDate,
      status: input.status
    }
    setItems((prev) => [invoice, ...prev])
    setDialogOpen(false)
    setToastOpen(true)
  }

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
        <Toolbar component="header">
          <ReceiptIcon aria-hidden color="primary" sx={{ mr: 1 }} />
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, flexGrow: 1 }}>
            Ledger
          </Typography>
          <IconButton
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setMode(isDark ? 'light' : 'dark')}
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container component="main" id="main" maxWidth="lg" sx={{ py: { xs: 2, sm: 4 }, flexGrow: 1, minWidth: 0 }}>
        <Stack spacing={3}>
          <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h1" component="h1">
              Invoices
            </Typography>
            <Button ref={newButtonRef} variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
              New invoice
            </Button>
          </Stack>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile label="Outstanding" value={formatMoney(sum(['sent', 'overdue']))} hint={`${count(['sent', 'overdue'])} sent or overdue`} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile label="Overdue" value={formatMoney(sum(['overdue']))} hint={`${count(['overdue'])} overdue`} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile label="Paid" value={formatMoney(sum(['paid']))} hint={`${count(['paid'])} paid`} />
            </Grid>
          </Grid>

          <Stack component="form" role="search" aria-label="Filter invoices" direction={{ xs: 'column', sm: 'row' }} spacing={2} onSubmit={(e) => e.preventDefault()}>
            <TextField
              label="Search invoices"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              sx={{ flex: 1 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon aria-hidden />
                    </InputAdornment>
                  )
                }
              }}
            />
            <TextField
              select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              sx={{ minWidth: { sm: 200 } }}
            >
              <MenuItem value="all">All statuses</MenuItem>
              {statusOrder.map((s) => (
                <MenuItem key={s} value={s}>
                  {statusLabels[s]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <Typography role="status" variant="body2" color="text.secondary">
            {visible.length} of {items.length} invoices
          </Typography>

          {visible.length === 0 ? (
            <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}>
              <SearchOffIcon aria-hidden sx={{ fontSize: 48, color: 'text.secondary' }} />
              <Typography variant="h2" component="h2" sx={{ mt: 1 }}>
                No invoices found
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Nothing matches your current search and filters.
              </Typography>
              {filtersActive && (
                <Button variant="outlined" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </Paper>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table aria-label="Invoices">
                <TableHead>
                  <TableRow>
                    <TableCell>Number</TableCell>
                    <TableCell>Client</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Due date</TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visible.map((i) => (
                    <TableRow key={i.id} hover>
                      <TableCell component="th" scope="row" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {i.number}
                      </TableCell>
                      <TableCell sx={{ overflowWrap: 'anywhere' }}>
                        {clientName(i.clientId)}
                        <Stack spacing={0.75} sx={{ display: { xs: 'flex', sm: 'none' }, mt: 0.5, alignItems: 'flex-start' }}>
                          <Typography variant="body2" color="text.secondary">
                            Due <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                          </Typography>
                          <StatusBadge status={i.status} />
                        </Stack>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                        {formatMoney(i.amount)}
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, whiteSpace: 'nowrap' }}>
                        <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                        <StatusBadge status={i.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Stack>
      </Container>

      <InvoiceDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onExited={() => newButtonRef.current?.focus()}
        onSave={save}
      />

      <Snackbar
        open={toastOpen}
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') setToastOpen(false)
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToastOpen(false)}>
          Invoice created
        </Alert>
      </Snackbar>
    </Box>
  )
}

export function App() {
  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      <Shell />
    </ThemeProvider>
  )
}
