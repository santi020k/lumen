import { useMemo, type ReactNode } from 'react'
import { AlertTriangleIcon, CircleCheckIcon, HourglassIcon } from 'lucide-react'
import type { Invoice, InvoiceStatus } from '@/data'
import { formatCurrency } from '@/lib/format'
import { Card, CardAction, CardContent, CardDescription, CardHeader } from '@/components/ui/card'

interface SummaryTileProps {
  label: string
  value: string
  hint: string
  icon: ReactNode
}

function SummaryTile({ label, value, hint, icon }: SummaryTileProps) {
  return (
    <li>
      <Card className="h-full">
        <CardHeader>
          <CardDescription>
            <h3 className="font-medium">{label}</h3>
          </CardDescription>
          <CardAction>
            <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              {icon}
            </span>
          </CardAction>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </CardContent>
      </Card>
    </li>
  )
}

function countLabel(count: number): string {
  return count === 1 ? '1 invoice' : `${count} invoices`
}

export function SummaryTiles({ invoices }: { invoices: readonly Invoice[] }) {
  const totals = useMemo(() => {
    const sum = (statuses: readonly InvoiceStatus[]) => {
      const matching = invoices.filter((invoice) => statuses.includes(invoice.status))
      return { amount: matching.reduce((total, invoice) => total + invoice.amount, 0), count: matching.length }
    }
    return { outstanding: sum(['sent', 'overdue']), overdue: sum(['overdue']), paid: sum(['paid']) }
  }, [invoices])

  return (
    <section aria-labelledby="summary-heading">
      <h2 id="summary-heading" className="sr-only">
        Summary
      </h2>
      <ul className="stat-grid">
        <SummaryTile
          label="Outstanding"
          value={formatCurrency(totals.outstanding.amount)}
          hint={`${countLabel(totals.outstanding.count)} sent or overdue`}
          icon={<HourglassIcon className="size-4" aria-hidden="true" />}
        />
        <SummaryTile
          label="Overdue"
          value={formatCurrency(totals.overdue.amount)}
          hint={totals.overdue.count > 0 ? `${countLabel(totals.overdue.count)} past due` : 'Nothing past due'}
          icon={<AlertTriangleIcon className="size-4" aria-hidden="true" />}
        />
        <SummaryTile
          label="Paid"
          value={formatCurrency(totals.paid.amount)}
          hint={`${countLabel(totals.paid.count)} settled`}
          icon={<CircleCheckIcon className="size-4" aria-hidden="true" />}
        />
      </ul>
    </section>
  )
}
