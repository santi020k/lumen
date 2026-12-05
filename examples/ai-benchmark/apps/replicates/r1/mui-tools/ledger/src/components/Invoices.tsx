import { useMemo, useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import FilterListOffIcon from '@mui/icons-material/FilterListOff'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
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
import Typography from '@mui/material/Typography'
import { clients, type Invoice, type InvoiceStatus } from '../data'
import { formatDate, formatMoney, isStatus, statusColors, statusLabels, statusOrder } from '../format'
import { InvoiceDialog, type InvoiceInput } from './InvoiceDialog'

interface Props {
  invoices: Invoice[]
  onCreate: (input: InvoiceInput) => void
}

type StatusFilter = 'all' | InvoiceStatus

const NEW_BUTTON_ID = 'new-invoice-button'
const hideOnMobile = { display: { xs: 'none', md: 'table-cell' } }

function clientName(id: string): string {
  return clients.find(c => c.id === id)?.name ?? 'Unknown client'
}

function StatusChip({ status }: { status: InvoiceStatus }) {
  return <Chip size="small" variant="outlined" color={statusColors[status]} label={statusLabels[status]} />
}

export function Invoices({ invoices, onCreate }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [dialog, setDialog] = useState({ open: false, key: 0 })

  const filtersActive = query.trim() !== '' || status !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter(i => {
        if (status !== 'all' && i.status !== status) return false
        if (!q) return true
        return i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q)
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [invoices, query, status])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const openCreate = () => setDialog(d => ({ open: true, key: d.key + 1 }))
  const closeDialog = () => setDialog(d => ({ ...d, open: false }))

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h2" component="h2">
          Invoices
        </Typography>
        <Button id={NEW_BUTTON_ID} variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          New invoice
        </Button>
      </Stack>

      <Box component="form" role="search" aria-label="Filter invoices" onSubmit={e => e.preventDefault()}>
        <div className="toolbar-row" style={{ gap: 12 }}>
          <div className="grow">
            <TextField
              label="Search invoices"
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              fullWidth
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
          </div>
          <TextField
            select
            label="Status"
            value={status}
            onChange={e => {
              const v = e.target.value
              setStatus(isStatus(v) ? v : 'all')
            }}
            sx={{ minWidth: 160, flex: { xs: '1 1 100%', sm: '0 0 auto' } }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            {statusOrder.map(s => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
        </div>
      </Box>

      <Typography variant="body2" color="text.secondary" role="status">
        Showing {visible.length} of {invoices.length} invoices
      </Typography>

      {visible.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <SearchOffIcon aria-hidden="true" color="disabled" sx={{ fontSize: 48 }} />
          <Typography variant="h3" component="h3" sx={{ mt: 1 }}>
            No invoices found
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2 }}>
            {filtersActive
              ? 'No invoices match your search or status filter.'
              : 'There are no invoices yet. Create one to get started.'}
          </Typography>
          {filtersActive ? (
            <Button variant="outlined" startIcon={<FilterListOffIcon />} onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              New invoice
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
                <TableCell sx={hideOnMobile}>Due date</TableCell>
                <TableCell sx={hideOnMobile}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map(i => (
                <TableRow key={i.id} hover>
                  <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
                    {i.number}
                  </TableCell>
                  <TableCell sx={{ overflowWrap: 'anywhere' }}>
                    {clientName(i.clientId)}
                    <Stack spacing={0.75} sx={{ display: { xs: 'flex', md: 'none' }, mt: 0.5, alignItems: 'flex-start' }}>
                      <Typography variant="caption" color="text.secondary">
                        Due <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                      </Typography>
                      <StatusChip status={i.status} />
                    </Stack>
                  </TableCell>
                  <TableCell align="right">{formatMoney(i.amount)}</TableCell>
                  <TableCell sx={hideOnMobile}>
                    <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                  </TableCell>
                  <TableCell sx={hideOnMobile}>
                    <StatusChip status={i.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <InvoiceDialog
        open={dialog.open}
        formKey={dialog.key}
        onClose={closeDialog}
        onExited={() => document.getElementById(NEW_BUTTON_ID)?.focus()}
        onSubmit={input => {
          onCreate(input)
          closeDialog()
        }}
      />
    </Stack>
  )
}
