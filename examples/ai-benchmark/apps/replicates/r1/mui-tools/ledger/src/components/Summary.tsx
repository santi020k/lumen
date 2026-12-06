import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import type { Invoice } from '../data'
import { formatMoney } from '../format'

function StatTile({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary" component="p">
          {label}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 700, mt: 0.5 }}>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="p">
          {hint}
        </Typography>
      </CardContent>
    </Card>
  )
}

function total(list: Invoice[], statuses: Invoice['status'][]): number {
  return list.filter(i => statuses.includes(i.status)).reduce((sum, i) => sum + i.amount, 0)
}

export function Summary({ invoices }: { invoices: Invoice[] }) {
  return (
    <Grid container spacing={2} component="section" aria-label="Summary">
      <Grid size={{ xs: 12, sm: 4 }}>
        <StatTile label="Outstanding" value={formatMoney(total(invoices, ['sent', 'overdue']))} hint="Sent and overdue invoices" />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <StatTile label="Overdue" value={formatMoney(total(invoices, ['overdue']))} hint="Past their due date" />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <StatTile label="Paid" value={formatMoney(total(invoices, ['paid']))} hint="Collected so far" />
      </Grid>
    </Grid>
  )
}
