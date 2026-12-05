import type { Client, Invoice } from '../data'
import { formatCurrency, formatDate } from '../lib/format'
import { StatusBadge } from './StatusBadge'
import './InvoiceTable.css'

interface InvoiceTableProps {
  invoices: Invoice[]
  clientById: ReadonlyMap<string, Client>
}

/**
 * Explicit ARIA table roles are kept because the narrow-screen card layout
 * changes `display`, which drops native table semantics in some browsers.
 */
export function InvoiceTable({ invoices, clientById }: InvoiceTableProps) {
  return (
    <table className="invoice-table" role="table">
      <caption className="sr-only">Invoices, newest first</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">
            Number
          </th>
          <th scope="col" role="columnheader">
            Client
          </th>
          <th scope="col" role="columnheader" className="cell-amount">
            Amount
          </th>
          <th scope="col" role="columnheader">
            Due date
          </th>
          <th scope="col" role="columnheader">
            Status
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {invoices.map((invoice) => {
          const client = clientById.get(invoice.clientId)
          return (
            <tr key={invoice.id} role="row">
              <th scope="row" role="rowheader" className="cell-number">
                {invoice.number}
              </th>
              <td role="cell" className="cell-client">
                <span className="client-name">{client?.name ?? 'Unknown client'}</span>
                {client ? <span className="client-email">{client.email}</span> : null}
              </td>
              <td role="cell" className="cell-amount">
                {formatCurrency(invoice.amount)}
              </td>
              <td role="cell" className="cell-due">
                <span className="cell-due__label">Due </span>
                <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
              </td>
              <td role="cell" className="cell-status">
                <StatusBadge status={invoice.status} />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
