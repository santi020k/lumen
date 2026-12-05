import { useMemo } from 'react'
import { Card, Col, Row, Statistic, Typography } from 'antd'
import type { Invoice, InvoiceStatus } from '../data'
import { formatCurrency } from '../utils'

interface SummaryTilesProps {
  invoices: Invoice[]
}

function totalFor(invoices: Invoice[], statuses: InvoiceStatus[]) {
  const matching = invoices.filter((inv) => statuses.includes(inv.status))
  return { amount: matching.reduce((sum, inv) => sum + inv.amount, 0), count: matching.length }
}

function countLabel(count: number): string {
  return count === 1 ? '1 invoice' : `${count} invoices`
}

export function SummaryTiles({ invoices }: SummaryTilesProps) {
  const tiles = useMemo(
    () => [
      { key: 'outstanding', title: 'Outstanding', hint: 'Sent and overdue', ...totalFor(invoices, ['sent', 'overdue']) },
      { key: 'overdue', title: 'Overdue', hint: 'Past due date', ...totalFor(invoices, ['overdue']) },
      { key: 'paid', title: 'Paid', hint: 'Settled', ...totalFor(invoices, ['paid']) }
    ],
    [invoices]
  )

  return (
    <section aria-labelledby="summary-heading">
      <h2 id="summary-heading" className="sr-only">
        Summary
      </h2>
      <Row gutter={[24, 24]}>
        {tiles.map((tile) => (
          <Col key={tile.key} xs={24} md={8}>
            <Card className="stat-card">
              <Statistic title={tile.title} value={formatCurrency(tile.amount)} />
              <Typography.Text type="secondary">
                {tile.hint} · {countLabel(tile.count)}
              </Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>
    </section>
  )
}
