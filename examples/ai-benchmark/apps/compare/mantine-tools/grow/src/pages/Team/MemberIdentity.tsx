import { Badge, Group, Text } from '@mantine/core'
import { MemberAvatar } from '../../components/MemberAvatar'
import type { TeamMember } from '../../types'
import classes from './Team.module.css'

interface MemberIdentityProps {
  member: TeamMember
  /** Heading element in the card list, plain text inside a table row header. */
  nameElement?: 'h2' | 'span'
}

export function MemberIdentity({ member, nameElement = 'span' }: MemberIdentityProps) {
  const pending = member.status === 'pending'
  return (
    <Group gap="sm" wrap="nowrap">
      <MemberAvatar name={member.name} />
      <div className={classes.memberTexts}>
        <Text component={nameElement} size="sm" className={classes.memberName}>
          {member.name}
        </Text>
        {pending ? (
          <Badge variant="dot" color="yellow" size="sm">
            Pending
          </Badge>
        ) : (
          <Text size="xs" className={classes.email}>
            {member.email}
          </Text>
        )}
      </div>
    </Group>
  )
}
