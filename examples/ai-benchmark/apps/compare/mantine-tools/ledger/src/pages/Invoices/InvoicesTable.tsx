import { Paper, Table, Text } from '@mantine/core'
import { StatusBadge } from '../../components/StatusBadge'
import type { Invoice } from '../../data'
import { formatCurrency, formatDate } from '../../format'
import classes from './Invoices.module.css'

interface InvoicesTableProps {
  invoices: Invoice[]
  clientName: (clientId: string) => string
}

export function InvoicesTable({ invoices, clientName }: InvoicesTableProps) {
  const rows = invoices.map((invoice) => (
    <Table.Tr key={invoice.id}>
      <Table.Th scope="row" className={classes.numberCell}>
        <Text size="sm" className={classes.invoiceNumber}>
          {invoice.number}
        </Text>
      </Table.Th>
      <Table.Td>
        <Text size="sm">{clientName(invoice.clientId)}</Text>
      </Table.Td>
      <Table.Td className={classes.amountCell}>
        <Text size="sm" className={classes.amount}>
          {formatCurrency(invoice.amount)}
        </Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm" component="time" dateTime={invoice.dueDate} className={classes.nowrap}>
          {formatDate(invoice.dueDate)}
        </Text>
      </Table.Td>
      <Table.Td>
        <StatusBadge status={invoice.status} />
      </Table.Td>
    </Table.Tr>
  ))

  return (
    <Paper withBorder className={classes.tablePaper}>
      <Table.ScrollContainer minWidth={640}>
        <Table highlightOnHover tabularNums aria-label="Invoices">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Number</Table.Th>
              <Table.Th scope="col">Client</Table.Th>
              <Table.Th scope="col" className={classes.amountCell}>
                Amount
              </Table.Th>
              <Table.Th scope="col">Due date</Table.Th>
              <Table.Th scope="col">Status</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  )
}
