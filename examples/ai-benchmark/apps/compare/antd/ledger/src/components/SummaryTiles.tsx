import { useMemo } from 'react'
import { Card, Col, Row, Statistic, Typography, theme } from 'antd'
import type { Invoice, InvoiceStatus } from '../data'
import { formatCurrency, pluralize, sumAmounts } from '../lib/format'

interface Tile {
  key: string
  title: string
  statuses: InvoiceStatus[]
  note: string
}

const TILES: Tile[] = [
  { key: 'outstanding', title: 'Outstanding', statuses: ['sent', 'overdue'], note: 'sent or overdue' },
  { key: 'overdue', title: 'Overdue', statuses: ['overdue'], note: 'past their due date' },
  { key: 'paid', title: 'Paid', statuses: ['paid'], note: 'settled' }
]

export function SummaryTiles({ invoices }: { invoices: Invoice[] }) {
  const { token } = theme.useToken()
  const totals = useMemo(() => TILES.map((tile) => ({ ...tile, ...sumAmounts(invoices, tile.statuses) })), [invoices])

  return (
    <section className="lg-section" aria-labelledby="summary-heading">
      <Typography.Title level={2} id="summary-heading" className="lg-visually-hidden">
        Summary
      </Typography.Title>
      <Row gutter={[token.margin, token.margin]}>
        {totals.map((tile) => (
          <Col key={tile.key} xs={24} sm={8}>
            <Card className="lg-stat-card">
              <Statistic
                title={tile.title}
                value={tile.total}
                formatter={(value) => formatCurrency(Number(value))}
              />
              <Typography.Text type="secondary">
                {pluralize(tile.count, 'invoice')} {tile.note}
              </Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>
    </section>
  )
}
