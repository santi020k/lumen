import type { ReactNode } from 'react'
import { Flex, Typography } from 'antd'

interface PageHeaderProps {
  title: string
  description?: string
  extra?: ReactNode
}

export function PageHeader({ title, description, extra }: PageHeaderProps) {
  return (
    <Flex justify="space-between" align="flex-end" gap="middle" wrap className="page-header">
      <div className="page-header-text">
        <Typography.Title level={1} style={{ margin: 0, fontSize: 28 }}>
          {title}
        </Typography.Title>
        {description && (
          <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
            {description}
          </Typography.Paragraph>
        )}
      </div>
      {extra}
    </Flex>
  )
}

interface SectionTitleProps {
  id?: string
  children: ReactNode
}

/** Card titles rendered as real level-2 headings. */
export function SectionTitle({ id, children }: SectionTitleProps) {
  return (
    <Typography.Title level={2} id={id} style={{ margin: 0, fontSize: 16 }}>
      {children}
    </Typography.Title>
  )
}
