import { useState, type ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import LinearProgress from '@mui/material/LinearProgress'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutlined'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import { activity, type Project } from '../data'
import { formatCompactCurrency, formatCurrency, getMember, relativeTime, statusMeta } from '../format'
import { PageHeading } from './PageHeading'

function progressColor(status: Project['status']): 'inherit' | 'primary' | 'error' | 'success' {
  const color = statusMeta[status].color

  return color === 'default' ? 'inherit' : color
}

interface StatProps {
  icon: ReactNode
  label: string
  value: string
  footer?: ReactNode
}

function StatTile({ icon, label, value, footer }: StatProps) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }} aria-hidden="true">
            {icon}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
              {value}
            </Typography>
          </Box>
        </Stack>
        {footer}
      </CardContent>
    </Card>
  )
}

export function Dashboard({ projects }: { projects: Project[] }) {
  const [now] = useState(() => Date.now())

  const activeCount = projects.filter(p => p.status === 'active').length
  const atRiskCount = projects.filter(p => p.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0)
  const totalSpent = projects.reduce((sum, p) => sum + p.spent, 0)
  const spentPercent = totalBudget ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0
  const overBudget = projects.filter(p => p.spent > p.budget)

  return (
    <Stack spacing={3}>
      <PageHeading title="Dashboard" subtitle="Where every project stands today." />

      {overBudget.length > 0 && (
        <Alert severity="warning" role="region" aria-label="Budget warning">
          <Typography sx={{ fontWeight: 600 }}>
            {overBudget.length === 1 ? '1 project is' : `${overBudget.length} projects are`} over budget
          </Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
            {overBudget.map(p => (
              <li key={p.id}>
                {p.name}: {formatCurrency(p.spent)} spent of {formatCurrency(p.budget)} (
                {formatCurrency(p.spent - p.budget)} over)
              </li>
            ))}
          </Box>
        </Alert>
      )}

      <Grid container spacing={2} component="section" aria-label="Key figures">
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile icon={<PlayCircleOutlineIcon />} label="Active projects" value={String(activeCount)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile icon={<ReportProblemOutlinedIcon />} label="At-risk projects" value={String(atRiskCount)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile icon={<TrendingUpIcon />} label="Average progress" value={`${averageProgress}%`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatTile
            icon={<PaymentsOutlinedIcon />}
            label="Spent vs budget"
            value={`${formatCompactCurrency(totalSpent)} / ${formatCompactCurrency(totalBudget)}`}
            footer={
              <LinearProgress
                variant="determinate"
                value={spentPercent}
                aria-label={`Budget used: ${spentPercent}%`}
                color={totalSpent > totalBudget ? 'error' : 'primary'}
                sx={{ mt: 1.5, height: 8, borderRadius: 4 }}
              />
            }
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card variant="outlined" component="section" aria-labelledby="progress-heading" sx={{ height: '100%' }}>
            <CardContent>
              <Typography id="progress-heading" variant="h6" component="h2">
                Project progress
              </Typography>
              <List disablePadding>
                {projects.map(p => (
                  <ListItem key={p.id} disableGutters>
                    <Box sx={{ width: '100%' }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
                        <Typography variant="body1">{p.name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {statusMeta[p.status].label} · {p.progress}%
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={p.progress}
                        aria-label={`${p.name} progress`}
                        color={progressColor(p.status)}
                        sx={{ mt: 0.75, height: 8, borderRadius: 4 }}
                      />
                    </Box>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card variant="outlined" component="section" aria-labelledby="activity-heading" sx={{ height: '100%' }}>
            <CardContent>
              <Typography id="activity-heading" variant="h6" component="h2">
                Recent activity
              </Typography>
              <List disablePadding>
                {activity.map(item => {
                  const member = getMember(item.memberId)

                  return (
                    <ListItem key={item.id} disableGutters alignItems="flex-start">
                      <ListItemAvatar>
                        <Avatar
                          aria-hidden="true"
                          sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.95rem' }}
                        >
                          {member?.initials ?? '?'}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <>
                            <Box component="span" sx={{ fontWeight: 600 }}>
                              {member?.name ?? 'Someone'}
                            </Box>{' '}
                            {item.message}
                          </>
                        }
                        secondary={<time dateTime={item.at}>{relativeTime(item.at, now)}</time>}
                      />
                    </ListItem>
                  )
                })}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  )
}
