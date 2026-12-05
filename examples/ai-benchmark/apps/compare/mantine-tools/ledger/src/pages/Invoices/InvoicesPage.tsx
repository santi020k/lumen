import { Box, Button, EmptyState, Modal, Paper, Stack, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { useRef, useState } from 'react'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { clients, invoices as seedInvoices, type Invoice } from '../../data'
import { todayIso } from '../../format'
import { IconFilterOff, IconPlus } from '../../icons'
import { showToast } from '../../toast'
import { InvoiceCards } from './InvoiceCards'
import { InvoiceForm } from './InvoiceForm/InvoiceForm'
import type { InvoiceFormValues } from './InvoiceForm/validation'
import { InvoicesTable } from './InvoicesTable'
import { InvoicesToolbar, type StatusFilter } from './InvoicesToolbar'
import { SummaryTiles } from './SummaryTiles'

function clientName(clientId: string): string {
  return clients.find((client) => client.id === clientId)?.name ?? 'Unknown client'
}

function invoiceNumberValue(invoice: Invoice): number {
  return Number(invoice.number.replace(/\D/g, '')) || 0
}

function nextInvoiceNumber(invoices: Invoice[]): string {
  const highest = invoices.reduce((max, invoice) => Math.max(max, invoiceNumberValue(invoice)), 1000)
  return `INV-${highest + 1}`
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((invoice) => ({ ...invoice })))
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [formOpened, setFormOpened] = useState(false)
  // A new key on every opening remounts the form, so each opening starts from empty values.
  const [formKey, setFormKey] = useState(0)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const isPhone = useMediaQuery('(max-width: 48em)')

  const query = search.trim().toLowerCase()
  const visible = invoices
    .filter((invoice) => status === 'all' || invoice.status === status)
    .filter(
      (invoice) =>
        query === '' ||
        invoice.number.toLowerCase().includes(query) ||
        clientName(invoice.clientId).toLowerCase().includes(query)
    )
    .sort((a, b) => invoiceNumberValue(b) - invoiceNumberValue(a))

  const hasFilters = query !== '' || status !== 'all'

  const openForm = () => {
    setFormKey((key) => key + 1)
    setFormOpened(true)
  }

  const handleCreate = (values: InvoiceFormValues) => {
    const amount = typeof values.amount === 'number' ? values.amount : 0
    const clientId = values.clientId ?? ''
    const number = nextInvoiceNumber(invoices)
    setInvoices((current) => [
      ...current,
      {
        id: `i-${Date.now().toString(36)}`,
        number,
        clientId,
        amount,
        issuedOn: todayIso(),
        dueDate: values.dueDate,
        status: values.status
      }
    ])
    setFormOpened(false)
    showToast('Invoice created', `${number} for ${clientName(clientId)}`)
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
    searchRef.current?.focus()
  }

  return (
    <Stack gap="md">
      <PageHeader
        title="Invoices"
        description="Track what clients owe, what is overdue and what has been paid."
        action={
          <Button ref={newButtonRef} leftSection={<IconPlus size={18} />} onClick={openForm}>
            New invoice
          </Button>
        }
      />

      <SummaryTiles invoices={invoices} />

      <Stack gap="md" component="section" aria-label="Invoice list">
        <InvoicesToolbar
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          searchRef={searchRef}
        />

        <Text size="sm" aria-live="polite">
          {hasFilters
            ? `Showing ${visible.length} of ${invoices.length} invoices`
            : `${invoices.length} ${invoices.length === 1 ? 'invoice' : 'invoices'}`}
        </Text>

        {visible.length === 0 ? (
          <Paper withBorder p="xl">
            <EmptyState withIndicatorBackground>
              <EmptyState.Indicator>
                <IconFilterOff />
              </EmptyState.Indicator>
              <EmptyState.Title order={2}>No invoices match</EmptyState.Title>
              <EmptyState.Description>Try another search term or status, or clear the filters.</EmptyState.Description>
              <EmptyState.Actions>
                <Button variant="default" onClick={clearFilters}>
                  Clear filters
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          </Paper>
        ) : (
          <>
            <Box visibleFrom="sm">
              <InvoicesTable invoices={visible} clientName={clientName} />
            </Box>
            <Box hiddenFrom="sm">
              <InvoiceCards invoices={visible} clientName={clientName} />
            </Box>
          </>
        )}
      </Stack>

      <Modal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        // Focus goes back by hand: the trigger is always on the page, and this also covers closing after save.
        onExitTransitionEnd={() => newButtonRef.current?.focus()}
        title="New invoice"
        size="lg"
        fullScreen={isPhone}
        closeOnClickOutside={false}
        returnFocus={false}
        closeButtonProps={{ 'aria-label': 'Close dialog' }}
      >
        <InvoiceForm key={formKey} clients={clients} onSubmit={handleCreate} onCancel={() => setFormOpened(false)} />
      </Modal>
    </Stack>
  )
}
