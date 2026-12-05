import type { Invoice, InvoiceStatus } from '@/data'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'

export function Summary({ invoices }: { invoices: Invoice[] }) {
  const matching = (statuses: InvoiceStatus[]) => invoices.filter((i) => statuses.includes(i.status))
  const sum = (statuses: InvoiceStatus[]) => matching(statuses).reduce((total, i) => total + i.amount, 0)

  const tiles = [
    { label: 'Outstanding', value: sum(['sent', 'overdue']), hint: `${matching(['sent', 'overdue']).length} sent or overdue` },
    { label: 'Overdue', value: sum(['overdue']), hint: `${matching(['overdue']).length} past due` },
    { label: 'Paid', value: sum(['paid']), hint: `${matching(['paid']).length} settled` }
  ]

  return (
    <section aria-label="Summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {tiles.map((tile) => (
        <Card key={tile.label}>
          <CardHeader>
            <CardDescription>{tile.label}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatCurrency(tile.value)}</CardTitle>
            <CardDescription>{tile.hint}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </section>
  )
}
