import { Group, Paper, Stack, Text } from '@mantine/core'
import { StatusBadge } from '../../components/StatusBadge'
import type { Invoice } from '../../data'
import { formatCurrency, formatDate } from '../../format'
import classes from './Invoices.module.css'

interface InvoiceCardsProps {
  invoices: Invoice[]
  clientName: (clientId: string) => string
}

/** The invoice list on phones, where the five table columns do not fit. */
export function InvoiceCards({ invoices, clientName }: InvoiceCardsProps) {
  return (
    <ul className={classes.cardList} aria-label="Invoices">
      {invoices.map((invoice) => (
        <li key={invoice.id}>
          <Paper withBorder p="md">
            <Stack gap="xs">
              <Group justify="space-between" wrap="nowrap" gap="sm">
                <Text component="h2" size="sm" className={classes.invoiceNumber}>
                  {invoice.number}
                </Text>
                <StatusBadge status={invoice.status} />
              </Group>
              <Text size="sm">{clientName(invoice.clientId)}</Text>
              <Group justify="space-between" wrap="nowrap" gap="sm">
                <Text size="xs">
                  Due{' '}
                  <time dateTime={invoice.dueDate} className={classes.nowrap}>
                    {formatDate(invoice.dueDate)}
                  </time>
                </Text>
                <Text size="sm" className={classes.amount}>
                  {formatCurrency(invoice.amount)}
                </Text>
              </Group>
            </Stack>
          </Paper>
        </li>
      ))}
    </ul>
  )
}
