import { Stat } from '@santi020k/lumen-react'
import type { Invoice, InvoiceStatus } from './data'
import { formatMoney } from './util'

const total = (invoices: Invoice[], statuses: InvoiceStatus[]): number =>
  invoices.filter(i => statuses.includes(i.status)).reduce((sum, i) => sum + i.amount, 0)

export function Summary({ invoices }: { invoices: Invoice[] }) {
  return (
    <section className="stat-grid" aria-label="Summary">
      <Stat label="Outstanding" value={formatMoney(total(invoices, ['sent', 'overdue']))} />
      <Stat label="Overdue" value={formatMoney(total(invoices, ['overdue']))} />
      <Stat label="Paid" value={formatMoney(total(invoices, ['paid']))} />
    </section>
  )
}
