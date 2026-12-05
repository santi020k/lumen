import Chip from '@mui/material/Chip'
import type { ChipProps } from '@mui/material/Chip'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import EditNoteRounded from '@mui/icons-material/EditNoteRounded'
import PlayCircleRounded from '@mui/icons-material/PlayCircleRounded'
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded'
import type { ReactElement } from 'react'
import type { ProjectStatus } from '../data'
import { statusLabels } from '../utils'

const statusColor: Record<ProjectStatus, ChipProps['color']> = {
  planning: 'info',
  active: 'primary',
  'at-risk': 'warning',
  done: 'success'
}

const statusIcon: Record<ProjectStatus, ReactElement> = {
  planning: <EditNoteRounded />,
  active: <PlayCircleRounded />,
  'at-risk': <WarningAmberRounded />,
  done: <CheckCircleRounded />
}

export function StatusChip({ status }: { status: ProjectStatus }) {
  return (
    <Chip
      size="small"
      color={statusColor[status]}
      icon={statusIcon[status]}
      label={statusLabels[status]}
    />
  )
}
