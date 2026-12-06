import type { ReactNode } from 'react'
import { Avatar, Badge, Typography } from 'antd'
import type { Member, ProjectStatus } from '../data'
import { STATUS_META } from '../lib/format'
import { avatarColor } from '../theme'

/** Initials avatar. Decorative: the member's name is always rendered alongside it. */
export const MemberAvatar = ({ member, size = 'default' }: { member: Member | undefined; size?: 'small' | 'default' }) => (
  <Avatar size={size} aria-hidden="true" style={{ backgroundColor: avatarColor(member?.id ?? '?'), flex: 'none' }}>
    {member?.initials ?? '?'}
  </Avatar>
)

export const PageHeader = ({ title, description, extra }: { title: string; description?: ReactNode; extra?: ReactNode }) => (
  <div className="fn-page-header">
    <div className="fn-page-heading">
      <Typography.Title level={1} className="fn-flush">
        {title}
      </Typography.Title>
      {description && (
        <Typography.Paragraph type="secondary" className="fn-flush">
          {description}
        </Typography.Paragraph>
      )}
    </div>
    {extra && <div className="fn-page-actions">{extra}</div>}
  </div>
)

export const StatusBadge = ({ status }: { status: ProjectStatus }) => (
  <Badge status={STATUS_META[status].badge} text={STATUS_META[status].label} />
)
