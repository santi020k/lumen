import type { ReactNode } from 'react'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { InvoiceStatus } from '../data'
import { statusLabels } from '../lib/format'

type PaletteKey = 'primary' | 'success' | 'info' | 'error'

const statusColors: Record<InvoiceStatus, PaletteKey> = {
  draft: 'info',
  sent: 'primary',
  overdue: 'error',
  paid: 'success'
}

export function StatusChip({ status }: { status: InvoiceStatus }) {
  return <Chip size="small" color={statusColors[status]} label={statusLabels[status]} />
}

interface SectionHeadingProps {
  id: string
  children: ReactNode
  action?: ReactNode
}

export function SectionHeading({ id, children, action }: SectionHeadingProps) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5, minWidth: 0 }}
    >
      <Typography id={id} variant="h2" component="h2">
        {children}
      </Typography>
      {action}
    </Stack>
  )
}

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export const PAGE_TITLE_ID = 'page-title'

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ alignItems: { xs: 'stretch', sm: 'flex-end' }, justifyContent: 'space-between', mb: 3 }}
    >
      <div>
        <Typography
          id={PAGE_TITLE_ID}
          variant="h1"
          component="h1"
          tabIndex={-1}
          sx={{ '&:focus': { outline: 'none' } }}
        >
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </div>
      {actions}
    </Stack>
  )
}
