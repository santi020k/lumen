import { Paper, SimpleGrid, Stack, Stat, Text } from '@mantine/core'
import type { Invoice, InvoiceStatus } from '../../data'

interface TileProps {
  label: string
  invoices: Invoice[]
  caption: (count: number) => string
}

function Tile({ label, invoices, caption }: TileProps) {
  const total = invoices.reduce((sum, invoice) => sum + invoice.amount, 0)
  return (
    <Paper withBorder p="md">
      <Stack gap="xs">
        <Stat label={label} value={total} prefix="$" thousandSeparator decimalScale={2} fixedDecimalScale />
        <Text size="sm">{caption(invoices.length)}</Text>
      </Stack>
    </Paper>
  )
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function SummaryTiles({ invoices }: { invoices: Invoice[] }) {
  const withStatus = (...statuses: InvoiceStatus[]) => invoices.filter((invoice) => statuses.includes(invoice.status))

  return (
    <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" component="section" aria-label="Summary">
      <Tile
        label="Outstanding"
        invoices={withStatus('sent', 'overdue')}
        caption={(count) => `${plural(count, 'invoice')} sent or overdue`}
      />
      <Tile label="Overdue" invoices={withStatus('overdue')} caption={(count) => `${plural(count, 'invoice')} past due`} />
      <Tile label="Paid" invoices={withStatus('paid')} caption={(count) => `${plural(count, 'invoice')} paid`} />
    </SimpleGrid>
  )
}
