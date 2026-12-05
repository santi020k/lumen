import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Avatar from '@mui/material/Avatar'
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
import { activity, members, type Project } from '../data'
import { formatMoney, progressColors, relativeTime } from '../format'

interface Props {
  projects: Project[]
}

interface StatProps {
  label: string
  value: string
  hint?: string
}

function StatTile({ label, value, hint }: StatProps) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary" component="p">
          {label}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 700, mt: 0.5 }}>
          {value}
        </Typography>
        {hint ? (
          <Typography variant="caption" color="text.secondary" component="p">
            {hint}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function Dashboard({ projects }: Props) {
  const active = projects.filter(p => p.status === 'active').length
  const atRisk = projects.filter(p => p.status === 'at-risk').length
  const avg = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const spent = projects.reduce((sum, p) => sum + p.spent, 0)
  const budget = projects.reduce((sum, p) => sum + p.budget, 0)
  const overBudget = projects.filter(p => p.spent > p.budget)
  const now = Date.now()

  return (
    <Stack spacing={3}>
      <Typography variant="h1" component="h1">
        Dashboard
      </Typography>

      {overBudget.length > 0 ? (
        <Alert severity="warning">
          <AlertTitle>
            {overBudget.length === 1 ? '1 project is' : `${overBudget.length} projects are`} over budget
          </AlertTitle>
          <Stack component="ul" sx={{ m: 0, pl: 2.5 }}>
            {overBudget.map(p => (
              <li key={p.id}>
                <strong>{p.name}</strong>: {formatMoney(p.spent)} spent of {formatMoney(p.budget)} budget (
                {formatMoney(p.spent - p.budget)} over)
              </li>
            ))}
          </Stack>
        </Alert>
      ) : null}

      <Grid container spacing={2} component="section" aria-label="Key figures">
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
          <StatTile
            label="Spent vs budget"
            value={formatMoney(spent)}
            hint={`of ${formatMoney(budget)} total budget`}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card component="section" aria-labelledby="progress-heading" sx={{ height: '100%' }}>
            <CardHeader
              title={
                <Typography variant="h2" component="h2" id="progress-heading">
                  Project progress
                </Typography>
              }
            />
            <CardContent sx={{ pt: 0 }}>
              <Stack component="ul" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {projects.map(p => (
                  <li key={p.id}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {p.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {p.progress}%
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={p.progress}
                      color={progressColors[p.status]}
                      aria-label={`${p.name} progress`}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </li>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Card component="section" aria-labelledby="activity-heading" sx={{ height: '100%' }}>
            <CardHeader
              title={
                <Typography variant="h2" component="h2" id="activity-heading">
                  Recent activity
                </Typography>
              }
            />
            <CardContent sx={{ pt: 0 }}>
              <List disablePadding>
                {activity.map(a => {
                  const member = members.find(m => m.id === a.memberId)
                  return (
                    <ListItem key={a.id} disableGutters alignItems="flex-start">
                      <ListItemAvatar>
                        <Avatar aria-hidden="true" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', width: 36, height: 36, fontSize: '0.85rem' }}>
                          {member?.initials ?? '?'}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={`${member?.name ?? 'Someone'} ${a.message}`}
                        secondary={<time dateTime={a.at}>{relativeTime(a.at, now)}</time>}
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
