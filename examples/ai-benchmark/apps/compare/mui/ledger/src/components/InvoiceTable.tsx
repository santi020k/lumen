import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import SearchOffRounded from '@mui/icons-material/SearchOffRounded'
import SearchRounded from '@mui/icons-material/SearchRounded'
import { useMemo, useRef, useState } from 'react'
import type { Client, Invoice, InvoiceStatus } from '../data'
import { findClient, formatCurrency, formatDate, isInvoiceStatus, statusLabels, statusOrder } from '../utils'
import { StatusChip } from './StatusChip'

type StatusFilter = InvoiceStatus | 'all'

interface InvoiceTableProps {
  invoices: Invoice[]
  clients: Client[]
}

const amountSx = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const

export function InvoiceTable({ invoices, clients }: InvoiceTableProps) {
  const isNarrow = useMediaQuery('(max-width: 767.95px)', { noSsr: true })
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const searchRef = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter((invoice) => statusFilter === 'all' || invoice.status === statusFilter)
      .filter((invoice) => {
        if (!q) return true
        const client = findClient(clients, invoice.clientId)
        return [invoice.number, client?.name ?? '', client?.email ?? ''].some((text) =>
          text.toLowerCase().includes(q)
        )
      })
  }, [invoices, clients, query, statusFilter])

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    // The button disappears once results return, so keep focus somewhere useful.
    searchRef.current?.focus()
  }

  const columnCount = isNarrow ? 2 : 5

  return (
    <Paper variant="outlined" component="section" aria-labelledby="invoices-heading">
      <Typography id="invoices-heading" component="h2" className="visually-hidden">
        Invoice list
      </Typography>
      <Box className="filter-bar" role="search" aria-label="Filter invoices">
        <TextField
          className="filter-bar__search"
          type="search"
          label="Search invoices"
          placeholder="Number or client"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          inputRef={searchRef}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              )
            }
          }}
        />
        <TextField
          select
          className="filter-bar__select"
          label="Status"
          value={statusFilter}
          onChange={(e) => {
            const value = e.target.value
            setStatusFilter(isInvoiceStatus(value) ? value : 'all')
          }}
        >
          <MenuItem value="all">All statuses</MenuItem>
          {statusOrder.map((s) => (
            <MenuItem key={s} value={s}>
              {statusLabels[s]}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Typography variant="body2" color="text.secondary" role="status" sx={{ px: 2, pb: 1 }}>
        Showing {visible.length} of {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}
      </Typography>

      <Table aria-label="Invoices">
        <TableHead>
          <TableRow>
            {isNarrow ? (
              <>
                <TableCell>Invoice</TableCell>
                <TableCell align="right">Amount and status</TableCell>
              </>
            ) : (
              <>
                <TableCell>Number</TableCell>
                <TableCell>Client</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Due date</TableCell>
                <TableCell>Status</TableCell>
              </>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columnCount} sx={{ borderBottom: 0 }}>
                <Box className="empty-state">
                  <SearchOffRounded sx={{ fontSize: 48, color: 'text.secondary' }} aria-hidden="true" />
                  <Typography component="h3" variant="h3">
                    No invoices match your filters
                  </Typography>
                  <Typography color="text.secondary">Try a different search term or status.</Typography>
                  <Button variant="outlined" startIcon={<FilterAltOffRounded />} onClick={clearFilters}>
                    Clear filters
                  </Button>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            visible.map((invoice) => {
              const clientName = findClient(clients, invoice.clientId)?.name ?? 'Unknown client'
              const due = <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
              return isNarrow ? (
                <TableRow key={invoice.id} hover>
                  <TableCell component="th" scope="row">
                    <Box className="invoice-stack">
                      <Typography sx={{ fontWeight: 600 }}>{invoice.number}</Typography>
                      <Typography variant="body2">{clientName}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Due {due}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                    <Box className="invoice-stack invoice-stack--end">
                      <Typography sx={{ ...amountSx, fontWeight: 600 }}>{formatCurrency(invoice.amount)}</Typography>
                      <StatusChip status={invoice.status} />
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow key={invoice.id} hover>
                  <TableCell component="th" scope="row" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {invoice.number}
                  </TableCell>
                  <TableCell>{clientName}</TableCell>
                  <TableCell align="right" sx={amountSx}>
                    {formatCurrency(invoice.amount)}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{due}</TableCell>
                  <TableCell>
                    <StatusChip status={invoice.status} />
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </Paper>
  )
}
