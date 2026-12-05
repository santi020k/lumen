import { useId, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined'
import Add from '@mui/icons-material/Add'
import PaidOutlined from '@mui/icons-material/PaidOutlined'
import ReportProblemOutlined from '@mui/icons-material/ReportProblemOutlined'
import Search from '@mui/icons-material/Search'
import SearchOff from '@mui/icons-material/SearchOff'
import type { Client, Invoice, InvoiceStatus } from '../data'
import { PAGE_TITLE_ID, PageHeader, SectionHeading, StatusChip } from '../components/common'
import { InvoiceDialog } from '../components/InvoiceDialog'
import type { InvoiceDraft } from '../components/InvoiceDialog'
import { useToast } from '../components/ToastProvider'
import { formatCurrency, formatDate, parseStatus, statusLabels, statusOrder } from '../lib/format'

type StatusFilter = 'all' | InvoiceStatus

const INVOICES_HEADING_ID = 'invoices-heading'

interface InvoicesProps {
  invoices: Invoice[]
  clients: Client[]
  onCreate: (draft: InvoiceDraft) => void
}

export function Invoices({ invoices, clients, onCreate }: InvoicesProps) {
  const isNarrow = useMediaQuery('(max-width:767.95px)')
  const showToast = useToast()
  const filterId = useId()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const clientById = new Map(clients.map((c) => [c.id, c]))
  const normalizedQuery = query.trim().toLowerCase()

  const visible = invoices
    .filter((inv) => statusFilter === 'all' || inv.status === statusFilter)
    .filter((inv) => {
      if (!normalizedQuery) return true
      const client = clientById.get(inv.clientId)?.name ?? ''
      return [inv.number, client].some((text) => text.toLowerCase().includes(normalizedQuery))
    })
    .sort((a, b) => b.number.localeCompare(a.number, 'en', { numeric: true }))

  const hasFilters = normalizedQuery !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    // The "Clear filters" button disappears once results return; keep focus on a sensible control.
    document.getElementById(`${filterId}-search`)?.focus()
  }

  const openCreate = (event: MouseEvent<HTMLElement>) => {
    returnFocusRef.current = event.currentTarget
    setDialogOpen(true)
  }

  const restoreFocus = () => {
    const target = returnFocusRef.current
    returnFocusRef.current = null
    if (target?.isConnected) target.focus()
    else document.getElementById(PAGE_TITLE_ID)?.focus()
  }

  const handleSubmit = (draft: InvoiceDraft) => {
    onCreate(draft)
    setDialogOpen(false)
    showToast('Invoice created')
  }

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Track what's been billed, what's due and what's been paid."
        actions={
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={openCreate}
            aria-haspopup="dialog"
            sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}
          >
            New invoice
          </Button>
        }
      />

      <section aria-labelledby="summary-heading" className="lg-section">
        <SectionHeading id="summary-heading">Summary</SectionHeading>
        <SummaryTiles invoices={invoices} />
      </section>

      <section aria-labelledby={INVOICES_HEADING_ID}>
        <SectionHeading id={INVOICES_HEADING_ID}>All invoices</SectionHeading>

        <Card role="search" aria-label="Filter invoices" sx={{ mb: 2 }}>
          <CardContent>
            <div className="lg-filter-grid">
              <TextField
                id={`${filterId}-search`}
                type="search"
                label="Search invoices"
                placeholder="Invoice number or client"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search aria-hidden />
                      </InputAdornment>
                    )
                  }
                }}
              />
              <TextField
                id={`${filterId}-status`}
                select
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(parseStatus(e.target.value) ?? 'all')}
                fullWidth
              >
                <MenuItem value="all">All statuses</MenuItem>
                {statusOrder.map((s) => (
                  <MenuItem key={s} value={s}>
                    {statusLabels[s]}
                  </MenuItem>
                ))}
              </TextField>
            </div>
          </CardContent>
        </Card>

        <Typography role="status" variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Showing {visible.length} of {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}
        </Typography>

        {visible.length === 0 ? (
          <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} onCreate={openCreate} />
        ) : isNarrow ? (
          <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-labelledby={INVOICES_HEADING_ID}>
            {visible.map((inv) => {
              const client = clientById.get(inv.clientId)
              return (
                <li key={inv.id}>
                  <Card component="article" aria-labelledby={`invoice-number-${inv.id}`}>
                    <CardContent>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography id={`invoice-number-${inv.id}`} component="h3" variant="h3">
                            {inv.number}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                            {client?.name ?? 'Unknown client'}
                          </Typography>
                        </Box>
                        <StatusChip status={inv.status} />
                      </Stack>
                      <Stack
                        direction="row"
                        spacing={2}
                        useFlexGap
                        sx={{ alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', mt: 1.5 }}
                      >
                        <Typography variant="body2" component="p" color="text.secondary">
                          Due <time dateTime={inv.dueDate}>{formatDate(inv.dueDate)}</time>
                        </Typography>
                        <Typography component="p" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(inv.amount)}
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </Stack>
        ) : (
          <Card>
            <TableContainer>
              <Table aria-labelledby={INVOICES_HEADING_ID}>
                <TableHead>
                  <TableRow>
                    <TableCell>Number</TableCell>
                    <TableCell>Client</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    <TableCell>Due date</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visible.map((inv) => {
                    const client = clientById.get(inv.clientId)
                    return (
                      <TableRow key={inv.id} hover>
                        <TableCell component="th" scope="row" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {inv.number}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{client?.name ?? 'Unknown client'}</Typography>
                          {client && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {client.email}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                          {formatCurrency(inv.amount)}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <time dateTime={inv.dueDate}>{formatDate(inv.dueDate)}</time>
                        </TableCell>
                        <TableCell>
                          <StatusChip status={inv.status} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
      </section>

      <InvoiceDialog
        open={dialogOpen}
        clients={clients}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
        onExited={restoreFocus}
      />
    </>
  )
}

type TileTone = 'primary' | 'error' | 'success'

interface StatTileProps {
  label: string
  value: string
  detail: ReactNode
  icon: ReactNode
  tone: TileTone
}

function StatTile({ label, value, detail, icon, tone }: StatTileProps) {
  return (
    <Card component="article" sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h3" variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {label}
            </Typography>
            <Typography
              component="p"
              variant="h4"
              sx={{ fontWeight: 600, mt: 0.5, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}
            >
              {value}
            </Typography>
          </Box>
          <Box
            aria-hidden
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 2,
              bgcolor: `${tone}.main`,
              color: `${tone}.contrastText`
            }}
          >
            {icon}
          </Box>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {detail}
        </Typography>
      </CardContent>
    </Card>
  )
}

function countLabel(count: number): string {
  return `${count} ${count === 1 ? 'invoice' : 'invoices'}`
}

function SummaryTiles({ invoices }: { invoices: Invoice[] }) {
  const sum = (list: Invoice[]) => list.reduce((total, inv) => total + inv.amount, 0)
  const outstanding = invoices.filter((inv) => inv.status === 'sent' || inv.status === 'overdue')
  const overdue = invoices.filter((inv) => inv.status === 'overdue')
  const paid = invoices.filter((inv) => inv.status === 'paid')

  return (
    <div className="lg-stat-grid">
      <StatTile
        label="Outstanding"
        value={formatCurrency(sum(outstanding))}
        detail={`${countLabel(outstanding.length)} sent or overdue`}
        icon={<AccountBalanceWalletOutlined />}
        tone="primary"
      />
      <StatTile
        label="Overdue"
        value={formatCurrency(sum(overdue))}
        detail={overdue.length === 0 ? 'Nothing past due' : `${countLabel(overdue.length)} past due`}
        icon={<ReportProblemOutlined />}
        tone="error"
      />
      <StatTile
        label="Paid"
        value={formatCurrency(sum(paid))}
        detail={`${countLabel(paid.length)} settled`}
        icon={<PaidOutlined />}
        tone="success"
      />
    </div>
  )
}

interface EmptyStateProps {
  hasFilters: boolean
  onClearFilters: () => void
  onCreate: (event: MouseEvent<HTMLElement>) => void
}

function EmptyState({ hasFilters, onClearFilters, onCreate }: EmptyStateProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center', py: 5, px: 2 }}>
          <SearchOff aria-hidden sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography component="h3" variant="h2">
            {hasFilters ? 'No invoices match your filters' : 'No invoices yet'}
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 420 }}>
            {hasFilters
              ? 'Try a different search term or status, or clear the filters to see every invoice.'
              : 'Create your first invoice to start tracking what clients owe.'}
          </Typography>
          {hasFilters ? (
            <Button variant="outlined" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button variant="contained" startIcon={<Add />} onClick={onCreate} aria-haspopup="dialog">
              New invoice
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
