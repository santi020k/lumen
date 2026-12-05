import { Paper, Text, Title } from '@mantine/core'
import { MemberAvatar } from '../../components/MemberAvatar'
import type { Activity, Member } from '../../data'
import { formatAbsoluteTime, formatRelativeTime } from '../../format'
import classes from './Dashboard.module.css'

interface ActivityListProps {
  activity: Activity[]
  members: Member[]
}

export function ActivityList({ activity, members }: ActivityListProps) {
  const headingId = 'recent-activity-heading'
  const sorted = [...activity].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <Paper withBorder p="lg" component="section" aria-labelledby={headingId}>
      <Title order={2} size="h4" id={headingId} mb="md">
        Recent activity
      </Title>
      <ul className={classes.list}>
        {sorted.map((item) => {
          const member = members.find((candidate) => candidate.id === item.memberId)
          const name = member?.name ?? 'Someone'
          return (
            <li key={item.id} className={classes.activityItem}>
              <MemberAvatar name={name} />
              <div className={classes.activityTexts}>
                <Text size="sm">
                  <span className={classes.strong}>{name}</span> {item.message}
                </Text>
                <Text size="xs" component="time" dateTime={item.at} title={formatAbsoluteTime(item.at)}>
                  {formatRelativeTime(item.at)}
                </Text>
              </div>
            </li>
          )
        })}
      </ul>
    </Paper>
  )
}
