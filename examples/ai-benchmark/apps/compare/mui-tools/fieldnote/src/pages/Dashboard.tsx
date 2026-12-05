import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import LinearProgress from '@mui/material/LinearProgress'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import InsightsOutlined from '@mui/icons-material/InsightsOutlined'
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined'
import ReportProblemOutlined from '@mui/icons-material/ReportProblemOutlined'
import RocketLaunchOutlined from '@mui/icons-material/RocketLaunchOutlined'
import type { Activity, Member, Project } from '../data'
import { MemberAvatar, PageHeader, ProgressBar, SectionHeading, StatusChip } from '../components/common'
import { formatAbsoluteDateTime, formatCurrency, formatRelativeTime } from '../lib/format'

interface DashboardProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

type TileTone = 'primary' | 'warning' | 'success' | 'secondary'

interface StatTileProps {
  label: string
  value: string
  detail: ReactNode
  icon: ReactNode
  tone: TileTone
  children?: ReactNode
}

function StatTile({ label, value, detail, icon, tone, children }: StatTileProps) {
  return (
    <Card component="article" sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <Typography component="h3" variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {label}
            </Typography>
            <Typography component="p" variant="h4" sx={{ fontWeight: 600, mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
              {value}
            </Typography>
          </div>
          <Box
            aria-hidden
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 2,
              bgcolor: `${tone}.main`,
              color: `${tone}.contrastText`
            }}
          >
            {icon}
          </Box>
        </Stack>
        {children}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {detail}
        </Typography>
      </CardContent>
    </Card>
  )
}

export function Dashboard({ projects, members, activity }: DashboardProps) {
  const memberById = new Map(members.map((m) => [m.id, m]))
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const avgProgress = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0)
  const totalSpent = projects.reduce((sum, p) => sum + p.spent, 0)
  const spentPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter((p) => p.spent > p.budget)
  const recent = [...activity].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <>
      <PageHeader title="Dashboard" description="A snapshot of every project the team is tracking." />

      {overBudget.length > 0 && (
        <Alert severity="warning" icon={<ReportProblemOutlined />} sx={{ mb: 3 }}>
          <AlertTitle>
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </AlertTitle>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {overBudget.map((p) => (
              <li key={p.id}>
                <strong>{p.name}</strong>: {formatCurrency(p.spent)} spent of {formatCurrency(p.budget)} (
                {formatCurrency(p.spent - p.budget)} over)
              </li>
            ))}
          </Box>
        </Alert>
      )}

      <section aria-labelledby="overview-heading" className="fn-section">
        <SectionHeading id="overview-heading">Overview</SectionHeading>
        <div className="fn-stat-grid">
          <StatTile
            label="Active projects"
            value={String(active)}
            detail={`of ${projects.length} total projects`}
            icon={<RocketLaunchOutlined />}
            tone="primary"
          />
          <StatTile
            label="At-risk projects"
            value={String(atRisk)}
            detail={atRisk === 0 ? 'Nothing flagged right now' : 'Need attention this week'}
            icon={<ReportProblemOutlined />}
            tone="warning"
          />
          <StatTile
            label="Average progress"
            value={`${avgProgress}%`}
            detail="Across all projects"
            icon={<InsightsOutlined />}
            tone="success"
          >
            <LinearProgress
              variant="determinate"
              value={avgProgress}
              aria-label="Average progress across all projects"
              sx={{ mt: 1.5 }}
            />
          </StatTile>
          <StatTile
            label="Spent vs budget"
            value={formatCurrency(totalSpent)}
            detail={`${spentPct}% of ${formatCurrency(totalBudget)} total budget`}
            icon={<PaymentsOutlined />}
            tone="secondary"
          >
            <LinearProgress
              variant="determinate"
              value={Math.min(100, spentPct)}
              color="secondary"
              aria-label="Total spent as a share of total budget"
              sx={{ mt: 1.5 }}
            />
          </StatTile>
        </div>
      </section>

      <div className="fn-dashboard-grid">
        <section aria-labelledby="progress-heading">
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <SectionHeading id="progress-heading">Project progress</SectionHeading>
              {projects.length === 0 ? (
                <Typography color="text.secondary">No projects yet.</Typography>
              ) : (
                <List disablePadding aria-labelledby="progress-heading">
                  {projects.map((p) => (
                    <ListItem key={p.id} disableGutters divider sx={{ display: 'block', py: 1.5 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, minWidth: 0 }}
                      >
                        <Typography component="h3" variant="body1" sx={{ fontWeight: 500, minWidth: 0 }} noWrap>
                          {p.name}
                        </Typography>
                        <StatusChip status={p.status} />
                      </Stack>
                      <ProgressBar value={p.progress} label={`${p.name} progress`} />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </section>

        <section aria-labelledby="activity-heading">
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <SectionHeading id="activity-heading">Recent activity</SectionHeading>
              <List disablePadding aria-labelledby="activity-heading">
                {recent.map((a) => {
                  const member = memberById.get(a.memberId)
                  return (
                    <ListItem key={a.id} disableGutters alignItems="flex-start" sx={{ py: 1 }}>
                      <ListItemAvatar sx={{ minWidth: 48 }}>
                        <MemberAvatar member={member} size={36} />
                      </ListItemAvatar>
                      <ListItemText
                        sx={{ my: 0 }}
                        primary={
                          <>
                            <strong>{member?.name ?? 'Someone'}</strong> {a.message}
                          </>
                        }
                        secondary={
                          <time dateTime={a.at} title={formatAbsoluteDateTime(a.at)}>
                            {formatRelativeTime(a.at)}
                          </time>
                        }
                      />
                    </ListItem>
                  )
                })}
              </List>
            </CardContent>
          </Card>
        </section>
      </div>
    </>
  )
}
