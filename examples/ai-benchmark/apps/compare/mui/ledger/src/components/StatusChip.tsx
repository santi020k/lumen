import Chip from '@mui/material/Chip'
import type { ChipProps } from '@mui/material/Chip'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import EditNoteRounded from '@mui/icons-material/EditNoteRounded'
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded'
import SendRounded from '@mui/icons-material/SendRounded'
import type { ReactElement } from 'react'
import type { InvoiceStatus } from '../data'
import { statusLabels } from '../utils'

const statusColor: Record<InvoiceStatus, ChipProps['color']> = {
  draft: 'default',
  sent: 'info',
  paid: 'success',
  overdue: 'error'
}

const statusIcon: Record<InvoiceStatus, ReactElement> = {
  draft: <EditNoteRounded />,
  sent: <SendRounded />,
  paid: <CheckCircleRounded />,
  overdue: <ErrorOutlineRounded />
}

export function StatusChip({ status }: { status: InvoiceStatus }) {
  return (
    <Chip
      size="small"
      color={statusColor[status]}
      icon={statusIcon[status]}
      label={statusLabels[status]}
      // The default (draft) chip icon inherits text color so it keeps AA contrast in both schemes.
      sx={status === 'draft' ? { '& .MuiChip-icon': { color: 'inherit' } } : undefined}
    />
  )
}
