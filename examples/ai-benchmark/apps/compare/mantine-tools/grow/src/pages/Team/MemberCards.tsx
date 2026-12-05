import { Group, Paper, Stack, Text } from '@mantine/core'
import { accessLabel, type TeamMember } from '../../types'
import { MemberActionsMenu, type MemberActions } from './MemberActionsMenu'
import { MemberIdentity } from './MemberIdentity'
import classes from './Team.module.css'

interface MemberCardsProps extends MemberActions {
  members: TeamMember[]
  ownedCounts: Record<string, number>
}

/** The member list on narrow screens, where the table columns do not fit. */
export function MemberCards({ members, ownedCounts, onChangeAccess, onRemove }: MemberCardsProps) {
  return (
    <ul className={classes.cardList} aria-label="Members">
      {members.map((member) => {
        const owned = ownedCounts[member.id] ?? 0
        return (
          <li key={member.id}>
            <Paper withBorder p="md">
              <Stack gap="sm">
                <Group justify="space-between" wrap="nowrap" align="flex-start" gap="sm">
                  <div className={classes.memberTexts}>
                    <MemberIdentity member={member} nameElement="h2" />
                  </div>
                  <MemberActionsMenu member={member} onChangeAccess={onChangeAccess} onRemove={onRemove} />
                </Group>
                <Group justify="space-between" gap="xs">
                  <Text size="sm">
                    {member.role ?? 'Job role not set yet'} · {accessLabel(member.access)}
                  </Text>
                  <Text size="sm" className={classes.nowrap}>
                    {owned} {owned === 1 ? 'project' : 'projects'} owned
                  </Text>
                </Group>
              </Stack>
            </Paper>
          </li>
        )
      })}
    </ul>
  )
}
