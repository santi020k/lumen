import { Paper, Table, Text, VisuallyHidden } from '@mantine/core'
import { accessLabel, type TeamMember } from '../../types'
import { MemberActionsMenu, type MemberActions } from './MemberActionsMenu'
import { MemberIdentity } from './MemberIdentity'
import classes from './Team.module.css'

interface MembersTableProps extends MemberActions {
  members: TeamMember[]
  ownedCounts: Record<string, number>
}

export function MembersTable({ members, ownedCounts, onChangeAccess, onRemove }: MembersTableProps) {
  const rows = members.map((member) => (
    <Table.Tr key={member.id}>
      <Table.Th scope="row" className={classes.nameCell}>
        <MemberIdentity member={member} />
      </Table.Th>
      <Table.Td>
        <Text size="sm">{member.role ?? 'Not set yet'}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm">{accessLabel(member.access)}</Text>
      </Table.Td>
      <Table.Td className={classes.count}>
        <Text size="sm">{ownedCounts[member.id] ?? 0}</Text>
      </Table.Td>
      <Table.Td className={classes.actionsCell}>
        <MemberActionsMenu member={member} onChangeAccess={onChangeAccess} onRemove={onRemove} />
      </Table.Td>
    </Table.Tr>
  ))

  return (
    <Paper withBorder className={classes.tablePaper}>
      <Table.ScrollContainer minWidth={640}>
        <Table highlightOnHover aria-label="Members">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Member</Table.Th>
              <Table.Th scope="col">Job role</Table.Th>
              <Table.Th scope="col">Access</Table.Th>
              <Table.Th scope="col" className={classes.count}>
                Projects owned
              </Table.Th>
              <Table.Th scope="col">
                <VisuallyHidden>Actions</VisuallyHidden>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  )
}
