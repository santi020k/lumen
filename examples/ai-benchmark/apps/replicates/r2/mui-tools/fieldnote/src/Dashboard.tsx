import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Grid from '@mui/material/Grid'
import LinearProgress from '@mui/material/LinearProgress'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { activity, members } from './data'
import { useStore } from './store'
import { StatusChip } from './components'
import { formatMoney, memberName, relativeTime } from './utils'

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }} component="section" aria-label={label}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 700, mt: 0.5, overflowWrap: 'anywhere' }}>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

export function Dashboard() {
  const { projects } = useStore()
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const avg = projects.length ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((s, p) => s + p.spent, 0)
  const budget = projects.reduce((s, p) => s + p.budget, 0)
  const over = projects.filter((p) => p.spent > p.budget)

  return (
    <Stack spacing={3}>
      <Typography variant="h1" component="h1">
        Dashboard
      </Typography>

      {over.length > 0 && (
        <Alert severity="warning" role="alert">
          <AlertTitle>
            {over.length} {over.length === 1 ? 'project is' : 'projects are'} over budget
          </AlertTitle>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {over.map((p) => (
              <li key={p.id}>
                {p.name}: {formatMoney(p.spent)} spent of {formatMoney(p.budget)} (
                {formatMoney(p.spent - p.budget)} over)
              </li>
            ))}
          </Box>
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatTile label="Active projects" value={String(active)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatTile label="At-risk projects" value={String(atRisk)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatTile label="Average progress" value={`${avg}%`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatTile label="Spent vs budget" value={formatMoney(spent)} hint={`of ${formatMoney(budget)} budget`} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card variant="outlined" component="section" aria-labelledby="progress-heading" sx={{ height: '100%' }}>
            <CardHeader title="Project progress" slotProps={{ title: { variant: 'h2', component: 'h2', id: 'progress-heading' } }} />
            <CardContent sx={{ pt: 0 }}>
              <List disablePadding>
                {projects.map((p) => (
                  <ListItem key={p.id} disableGutters sx={{ display: 'block' }}>
                    <Stack direction="row" spacing={1} sx={{ mb: 0.75, justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography sx={{ fontWeight: 500, minWidth: 0, overflowWrap: 'anywhere' }}>{p.name}</Typography>
                      <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: 'center' }}>
                        <StatusChip status={p.status} />
                        <Typography variant="body2" sx={{ minWidth: '3ch', textAlign: 'right' }}>
                          {p.progress}%
                        </Typography>
                      </Stack>
                    </Stack>
                    <LinearProgress variant="determinate" value={p.progress} aria-label={`${p.name} progress`} sx={{ height: 8, borderRadius: 4 }} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card variant="outlined" component="section" aria-labelledby="activity-heading" sx={{ height: '100%' }}>
            <CardHeader title="Recent activity" slotProps={{ title: { variant: 'h2', component: 'h2', id: 'activity-heading' } }} />
            <CardContent sx={{ pt: 0 }}>
              <List disablePadding>
                {activity.map((a) => {
                  const m = members.find((x) => x.id === a.memberId)
                  return (
                    <ListItem key={a.id} disableGutters alignItems="flex-start">
                      <ListItemAvatar>
                        <Avatar aria-hidden sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.875rem', fontWeight: 600 }}>
                          {m?.initials ?? '?'}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={`${memberName(members, a.memberId)} ${a.message}`}
                        secondary={<time dateTime={a.at}>{relativeTime(a.at)}</time>}
                        slotProps={{ primary: { variant: 'body2' } }}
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
