import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import LinearProgress from '@mui/material/LinearProgress'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Typography from '@mui/material/Typography'
import AccountBalanceWalletRounded from '@mui/icons-material/AccountBalanceWalletRounded'
import PlayCircleRounded from '@mui/icons-material/PlayCircleRounded'
import TrendingUpRounded from '@mui/icons-material/TrendingUpRounded'
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded'
import type { ReactNode } from 'react'
import type { Activity, Member, Project } from '../data'
import { StatusChip } from '../components/StatusChip'
import {
  avatarColor,
  findMember,
  formatCompactCurrency,
  formatCurrency,
  formatRelativeTime
} from '../utils'

interface DashboardProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

interface StatTileProps {
  label: string
  value: string
  caption: ReactNode
  icon: ReactNode
  tone: 'primary' | 'warning' | 'info' | 'success' | 'error'
  children?: ReactNode
}

function StatTile({ label, value, caption, icon, tone, children }: StatTileProps) {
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
        <Typography component="p" variant="h4" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
          {value}
        </Typography>
        {children}
        <Typography variant="body2" color="text.secondary">
          {caption}
        </Typography>
      </CardContent>
    </Card>
  )
}

export function Dashboard({ projects, members, activity }: DashboardProps) {
  const activeCount = projects.filter((p) => p.status === 'active').length
  const atRiskCount = projects.filter((p) => p.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0)
  const totalSpent = projects.reduce((sum, p) => sum + p.spent, 0)
  const spentRatio = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter((p) => p.spent > p.budget)
  const sortedActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))
  const now = new Date()

  return (
    <>
      <header className="page-header">
        <Typography component="h1" variant="h1">
          Dashboard
        </Typography>
        <Typography color="text.secondary">A snapshot of every project in flight.</Typography>
      </header>

      {overBudget.length > 0 && (
        <Alert severity="warning" variant="outlined" sx={{ mb: 3, bgcolor: 'background.paper' }}>
          <AlertTitle>
            {overBudget.length === 1
              ? '1 project is over budget'
              : `${overBudget.length} projects are over budget`}
          </AlertTitle>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {overBudget.map((p) => (
              <li key={p.id}>
                <strong>{p.name}</strong>: spent {formatCurrency(p.spent)} of{' '}
                {formatCurrency(p.budget)} ({formatCurrency(p.spent - p.budget)} over)
              </li>
            ))}
          </Box>
        </Alert>
      )}

      <div className="stat-grid">
        <StatTile
          label="Active projects"
          value={String(activeCount)}
          caption={`of ${projects.length} total projects`}
          icon={<PlayCircleRounded fontSize="small" />}
          tone="primary"
        />
        <StatTile
          label="At-risk projects"
          value={String(atRiskCount)}
          caption={atRiskCount === 0 ? 'Nothing flagged' : 'Need attention this week'}
          icon={<WarningAmberRounded fontSize="small" />}
          tone="warning"
        />
        <StatTile
          label="Average progress"
          value={`${averageProgress}%`}
          caption="Across all projects"
          icon={<TrendingUpRounded fontSize="small" />}
          tone="info"
        >
          <LinearProgress
            variant="determinate"
            value={averageProgress}
            color="info"
            aria-label="Average progress"
          />
        </StatTile>
        <StatTile
          label="Spent vs budget"
          value={`${formatCompactCurrency(totalSpent)} / ${formatCompactCurrency(totalBudget)}`}
          caption={`${spentRatio}% of total budget spent`}
          icon={<AccountBalanceWalletRounded fontSize="small" />}
          tone={spentRatio > 100 ? 'error' : 'success'}
        >
          <LinearProgress
            variant="determinate"
            value={Math.min(spentRatio, 100)}
            color={spentRatio > 100 ? 'error' : 'success'}
            aria-label="Budget spent"
            aria-valuetext={`${formatCurrency(totalSpent)} of ${formatCurrency(totalBudget)}`}
          />
        </StatTile>
      </div>

      <div className="dashboard-columns">
        <Card component="section" aria-labelledby="progress-heading">
          <CardHeader
            title="Project progress"
            slotProps={{ title: { id: 'progress-heading', component: 'h2', variant: 'h2' } }}
          />
          <CardContent sx={{ pt: 0 }}>
            {projects.length === 0 ? (
              <Typography color="text.secondary">No projects yet.</Typography>
            ) : (
              <List disablePadding>
                {projects.map((p) => (
                  <ListItem key={p.id} disableGutters divider sx={{ display: 'block', py: 1.5 }}>
                    <Box className="progress-row-head">
                      <Typography sx={{ fontWeight: 600, minWidth: 0 }} noWrap>
                        {p.name}
                      </Typography>
                      <StatusChip status={p.status} />
                    </Box>
                    <Box className="progress-row-bar">
                      <LinearProgress
                        variant="determinate"
                        value={p.progress}
                        color={p.status === 'at-risk' ? 'warning' : p.status === 'done' ? 'success' : 'primary'}
                        aria-label={`${p.name} progress`}
                        sx={{ flexGrow: 1 }}
                      />
                      <Typography variant="body2" color="text.secondary" sx={{ minWidth: '3.5ch', textAlign: 'right' }}>
                        {p.progress}%
                      </Typography>
                    </Box>
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>

        <Card component="section" aria-labelledby="activity-heading">
          <CardHeader
            title="Recent activity"
            slotProps={{ title: { id: 'activity-heading', component: 'h2', variant: 'h2' } }}
          />
          <CardContent sx={{ pt: 0 }}>
            <List disablePadding>
              {sortedActivity.map((item) => {
                const member = findMember(members, item.memberId)
                const name = member?.name ?? 'Someone'
                return (
                  <ListItem key={item.id} disableGutters alignItems="flex-start">
                    <ListItemAvatar>
                      <Avatar
                        aria-hidden="true"
                        sx={{ bgcolor: avatarColor(item.memberId), color: '#fff', fontSize: '0.875rem', fontWeight: 600 }}
                      >
                        {member?.initials ?? '?'}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <>
                          <strong>{name}</strong> {item.message}
                        </>
                      }
                      secondary={
                        <time dateTime={item.at} title={new Date(item.at).toLocaleString()}>
                          {formatRelativeTime(item.at, now)}
                        </time>
                      }
                    />
                  </ListItem>
                )
              })}
            </List>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
