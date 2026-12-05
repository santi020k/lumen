import { useMemo } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Invoice } from '@/data'
import { formatCurrency } from '@/lib/format'
import { sumAmounts } from '@/lib/invoices'

interface Tile {
  label: string
  value: string
  detail: string
}

function countLabel(count: number, suffix: string): string {
  return `${count} ${count === 1 ? 'invoice' : 'invoices'} ${suffix}`
}

export function SummaryTiles({ invoices }: { invoices: readonly Invoice[] }) {
  const tiles = useMemo<Tile[]>(() => {
    const outstanding = invoices.filter((invoice) => invoice.status === 'sent' || invoice.status === 'overdue')
    const overdue = invoices.filter((invoice) => invoice.status === 'overdue')
    const paid = invoices.filter((invoice) => invoice.status === 'paid')

    return [
      {
        label: 'Outstanding',
        value: formatCurrency(sumAmounts(outstanding)),
        detail: countLabel(outstanding.length, 'sent or overdue')
      },
      { label: 'Overdue', value: formatCurrency(sumAmounts(overdue)), detail: countLabel(overdue.length, 'past due') },
      { label: 'Paid', value: formatCurrency(sumAmounts(paid)), detail: countLabel(paid.length, 'settled') }
    ]
  }, [invoices])

  return (
    <section aria-labelledby="summary-heading" className="section-stack">
      <h2 id="summary-heading" className="sr-only">
        Summary
      </h2>
      <ul className="stat-grid">
        {tiles.map((tile) => (
          <li key={tile.label} className="min-w-0">
            <Card className="h-full">
              <CardHeader>
                <CardDescription>{tile.label}</CardDescription>
                <CardTitle className="text-2xl font-semibold tabular-nums">{tile.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{tile.detail}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
