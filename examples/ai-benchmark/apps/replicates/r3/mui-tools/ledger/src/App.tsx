import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import AppBar from '@mui/material/AppBar'
import Avatar from '@mui/material/Avatar'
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
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { ThemeProvider, useColorScheme } from '@mui/material/styles'
import AddIcon from '@mui/icons-material/Add'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
import { invoices as seedInvoices, type Invoice, type InvoiceStatus } from './data'
import { ToastProvider, useToast } from './context'
import { clientName, formatCurrency, formatDate, isStatus, statusMeta, statusOrder } from './format'
import { InvoiceDialog, type InvoiceFormValues } from './InvoiceDialog'
import { theme } from './theme'

type StatusFilter = 'all' | InvoiceStatus

function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark'
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <Tooltip title={label}>
      <IconButton color="inherit" aria-label={label} onClick={() => setMode(isDark ? 'light' : 'dark')}>
        {isDark ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
      </IconButton>
    </Tooltip>
  )
}

function StatTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }} aria-hidden="true">
            {icon}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
              {value}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}

function Shell() {
  const notify = useToast()
  const [items, setItems] = useState<Invoice[]>(() => [...seedInvoices])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const returnFocus = useRef<HTMLElement | null>(null)
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  const totals = useMemo(() => {
    const sum = (statuses: InvoiceStatus[]) =>
      items.filter(i => statuses.includes(i.status)).reduce((total, i) => total + i.amount, 0)

    return { outstanding: sum(['sent', 'overdue']), overdue: sum(['overdue']), paid: sum(['paid']) }
  }, [items])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return items
      .filter(i => statusFilter === 'all' || i.status === statusFilter)
      .filter(
        i => !needle || i.number.toLowerCase().includes(needle) || clientName(i.clientId).toLowerCase().includes(needle)
      )
      .toSorted((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [items, query, statusFilter])

  const filtersActive = query !== '' || statusFilter !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
  }

  const openCreate = (event: MouseEvent<HTMLElement>) => {
    returnFocus.current = event.currentTarget
    setFormKey(k => k + 1)
    setFormOpen(true)
  }

  const restoreFocus = () => {
    const target = returnFocus.current

    if (target?.isConnected) target.focus()
  }

  const handleSubmit = (values: InvoiceFormValues) => {
    setItems(prev => {
      const next = prev.reduce((max, i) => Math.max(max, Number(i.number.replace(/\D/g, '')) || 0), 1000) + 1

      return [
        ...prev,
        {
          id: `i${Date.now()}`,
          number: `INV-${next}`,
          issuedOn: new Date().toISOString().slice(0, 10),
          ...values
        }
      ]
    })
    setFormOpen(false)
    notify('Invoice created')
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Button
        onClick={() => mainRef.current?.focus()}
        sx={{
          position: 'absolute',
          left: 8,
          top: -64,
          zIndex: 'tooltip',
          bgcolor: 'background.paper',
          '&:focus-visible': { top: 8 }
        }}
      >
        Skip to content
      </Button>

      <AppBar
        position="sticky"
        color="inherit"
        component="header"
        sx={{ bgcolor: 'background.paper', color: 'text.primary', borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <ReceiptLongOutlinedIcon aria-hidden="true" color="primary" />
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, flexGrow: 1 }}>
            Ledger
          </Typography>
          <ThemeToggle />
        </Toolbar>
      </AppBar>

      <Container
        component="main"
        ref={mainRef}
        tabIndex={-1}
        maxWidth="lg"
        sx={{ flexGrow: 1, py: { xs: 2.5, md: 4 }, px: { xs: 2, sm: 3 }, outline: 'none' }}
      >
        <Stack spacing={3}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2 }}
          >
            <Box>
              <Typography variant="h4" component="h1">
                Invoices
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Track what’s owed, overdue and paid.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              New invoice
            </Button>
          </Stack>

          <Grid container spacing={2} component="section" aria-label="Summary">
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile icon={<HourglassEmptyIcon />} label="Outstanding" value={formatCurrency(totals.outstanding)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile icon={<ReportProblemOutlinedIcon />} label="Overdue" value={formatCurrency(totals.overdue)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile icon={<CheckCircleOutlineIcon />} label="Paid" value={formatCurrency(totals.paid)} />
            </Grid>
          </Grid>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} component="search" aria-label="Filter invoices">
            <TextField
              label="Search invoices"
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              sx={{ flex: 1 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon aria-hidden="true" />
                    </InputAdornment>
                  )
                }
              }}
            />
            <TextField
              select
              label="Status"
              value={statusFilter}
              onChange={e => {
                const value = e.target.value

                if (value === 'all' || isStatus(value)) setStatusFilter(value)
              }}
              sx={{ minWidth: { sm: 200 } }}
            >
              <MenuItem value="all">All statuses</MenuItem>
              {statusOrder.map(status => (
                <MenuItem key={status} value={status}>
                  {statusMeta[status].label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <Typography variant="body2" color="text.secondary" role="status">
            Showing {visible.length} of {items.length} {items.length === 1 ? 'invoice' : 'invoices'}
          </Typography>

          {visible.length === 0 ? (
            <Paper variant="outlined" sx={{ p: { xs: 3, sm: 6 }, textAlign: 'center' }}>
              <SearchOffIcon aria-hidden="true" color="action" sx={{ fontSize: 48 }} />
              <Typography variant="h6" component="h2" sx={{ mt: 1 }}>
                No invoices match your filters
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                Try a different search term or status.
              </Typography>
              {filtersActive && (
                <Button variant="outlined" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </Paper>
          ) : (
            <Paper variant="outlined">
              <TableContainer>
                <Table aria-label="Invoices">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ px: { xs: 1.5, sm: 2 } }}>Number</TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Client</TableCell>
                      <TableCell align="right" sx={{ px: { xs: 1, sm: 2 } }}>
                        Amount
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Due date</TableCell>
                      <TableCell sx={{ px: { xs: 1, sm: 2 } }}>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visible.map(i => (
                      <TableRow key={i.id} hover>
                        <TableCell component="th" scope="row" sx={{ px: { xs: 1.5, sm: 2 } }}>
                          <Typography sx={{ fontWeight: 600 }}>{i.number}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ display: { sm: 'none' } }}>
                            {clientName(i.clientId)}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ display: { sm: 'none' } }}>
                            Due <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{clientName(i.clientId)}</TableCell>
                        <TableCell align="right" sx={{ px: { xs: 1, sm: 2 } }}>
                          {formatCurrency(i.amount)}
                        </TableCell>
                        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                          <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                        </TableCell>
                        <TableCell sx={{ px: { xs: 1, sm: 2 } }}>
                          <Chip
                            size="small"
                            variant="outlined"
                            color={statusMeta[i.status].color}
                            label={statusMeta[i.status].label}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </Stack>
      </Container>

      <InvoiceDialog
        key={formKey}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onExited={restoreFocus}
        onSubmit={handleSubmit}
      />
    </Box>
  )
}

export function App() {
  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </ThemeProvider>
  )
}
