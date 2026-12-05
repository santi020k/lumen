import { useMemo } from 'react'
import type { Invoice } from '../data'
import { formatCurrency, pluralize } from '../lib/format'
import { Icon, type IconName } from './Icon'
import './SummaryTiles.css'

interface StatTileProps {
  label: string
  value: string
  meta: string
  icon: IconName
  tone: 'accent' | 'danger' | 'success'
}

function StatTile({ label, value, meta, icon, tone }: StatTileProps) {
  return (
    <li className="card stat-tile">
      <div className="stat-tile__head">
        <h3 className="stat-tile__label">{label}</h3>
        <span className={`stat-tile__icon stat-tile__icon--${tone}`}>
          <Icon name={icon} size={16} />
        </span>
      </div>
      <p className="stat-tile__value">{value}</p>
      <p className="stat-tile__meta">{meta}</p>
    </li>
  )
}

function sum(invoices: Invoice[]): number {
  return invoices.reduce((total, invoice) => total + invoice.amount, 0)
}

export function SummaryTiles({ invoices }: { invoices: Invoice[] }) {
  const stats = useMemo(() => {
    const outstanding = invoices.filter((invoice) => invoice.status === 'sent' || invoice.status === 'overdue')
    const overdue = invoices.filter((invoice) => invoice.status === 'overdue')
    const paid = invoices.filter((invoice) => invoice.status === 'paid')
    return {
      outstanding: { total: sum(outstanding), count: outstanding.length },
      overdue: { total: sum(overdue), count: overdue.length },
      paid: { total: sum(paid), count: paid.length }
    }
  }, [invoices])

  return (
    <section aria-labelledby="summary-title">
      <h2 id="summary-title" className="sr-only">
        Summary
      </h2>
      <ul className="stat-grid">
        <StatTile
          label="Outstanding"
          value={formatCurrency(stats.outstanding.total)}
          meta={`${pluralize(stats.outstanding.count, 'invoice')} sent or overdue`}
          icon="wallet"
          tone="accent"
        />
        <StatTile
          label="Overdue"
          value={formatCurrency(stats.overdue.total)}
          meta={
            stats.overdue.count === 0
              ? 'Nothing past due'
              : `${pluralize(stats.overdue.count, 'invoice')} past due`
          }
          icon="clock"
          tone="danger"
        />
        <StatTile
          label="Paid"
          value={formatCurrency(stats.paid.total)}
          meta={`${pluralize(stats.paid.count, 'invoice')} settled`}
          icon="check"
          tone="success"
        />
      </ul>
    </section>
  )
}
