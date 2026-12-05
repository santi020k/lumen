import type { ReactNode } from 'react'
import { Badge, Typography } from 'antd'
import type { InvoiceStatus } from '../data'
import { STATUS_META } from '../lib/format'

export const PageHeader = ({ title, description, extra }: { title: string; description?: ReactNode; extra?: ReactNode }) => (
  <div className="lg-page-header">
    <div className="lg-page-heading">
      <Typography.Title level={1} className="lg-flush">
        {title}
      </Typography.Title>
      {description && (
        <Typography.Paragraph type="secondary" className="lg-flush">
          {description}
        </Typography.Paragraph>
      )}
    </div>
    {extra && <div className="lg-page-actions">{extra}</div>}
  </div>
)

export const StatusBadge = ({ status }: { status: InvoiceStatus }) => (
  <Badge status={STATUS_META[status].badge} text={STATUS_META[status].label} />
)
