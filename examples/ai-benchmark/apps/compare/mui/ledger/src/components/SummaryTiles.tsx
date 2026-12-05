import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import PendingActionsRounded from '@mui/icons-material/PendingActionsRounded'
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded'
import type { ReactNode } from 'react'
import type { Invoice } from '../data'
import { formatCurrency, sumAmounts } from '../utils'

interface StatTileProps {
  label: string
  value: string
  caption: string
  icon: ReactNode
  tone: 'primary' | 'error' | 'success'
}

function StatTile({ label, value, caption, icon, tone }: StatTileProps) {
  return (
    <Card component="section" aria-label={label} sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1, height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Typography component="h2" variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
            {label}
          </Typography>
          <Avatar
            variant="rounded"
            aria-hidden="true"
            sx={{ bgcolor: `${tone}.main`, color: `${tone}.contrastText`, width: 36, height: 36 }}
          >
            {icon}
          </Avatar>
        </Box>
        <Typography
          component="p"
          variant="h4"
          sx={{
            fontWeight: 700,
            lineHeight: 1.1,
            fontSize: { xs: '1.75rem', lg: '2.125rem' },
            fontVariantNumeric: 'tabular-nums',
            overflowWrap: 'anywhere'
          }}
        >
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {caption}
        </Typography>
      </CardContent>
    </Card>
  )
}

function countCaption(count: number): string {
  return `${count} ${count === 1 ? 'invoice' : 'invoices'}`
}

export function SummaryTiles({ invoices }: { invoices: Invoice[] }) {
  const outstanding = invoices.filter((i) => i.status === 'sent' || i.status === 'overdue')
  const overdue = invoices.filter((i) => i.status === 'overdue')
  const paid = invoices.filter((i) => i.status === 'paid')

  return (
    <div className="stat-grid">
      <StatTile
        label="Outstanding"
        value={formatCurrency(sumAmounts(outstanding))}
        caption={`${countCaption(outstanding.length)} sent or overdue`}
        icon={<PendingActionsRounded fontSize="small" />}
        tone="primary"
      />
      <StatTile
        label="Overdue"
        value={formatCurrency(sumAmounts(overdue))}
        caption={overdue.length === 0 ? 'Nothing past due' : `${countCaption(overdue.length)} past due`}
        icon={<ReportProblemRounded fontSize="small" />}
        tone="error"
      />
      <StatTile
        label="Paid"
        value={formatCurrency(sumAmounts(paid))}
        caption={`${countCaption(paid.length)} settled`}
        icon={<CheckCircleRounded fontSize="small" />}
        tone="success"
      />
    </div>
  )
}
