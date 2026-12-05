import {
  AlertDialog,
  Avatar,
  Badge,
  Button,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Empty,
  Field,
  Label,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, SearchX, Shield, Trash, UserPlus } from '@santi020k/lumen-react/icons'
import { type Dispatch, type SetStateAction, useId, useMemo, useState } from 'react'
import type { Project } from '../data'
import { type AccessLevel, accessLabel, createId, initialsFromEmail, type TeamMember } from '../lib'
import { AccessDialog, InviteDialog, type InviteDraft } from './TeamDialogs'

const INVITE_BUTTON_ID = 'invite-member-button'
const ALL_ROLES = 'all'

const actionsTriggerId = (memberId: string): string => `member-actions-${memberId}`

/** Returns focus after a dialog closes, once the native dialog has finished its own focus restoration. */
const focusById = (id: string): void => {
  window.setTimeout(() => {
    document.getElementById(id)?.focus()
  }, 0)
}

interface TeamProps {
  onChange: Dispatch<SetStateAction<TeamMember[]>>
  projects: readonly Project[]
  team: readonly TeamMember[]
}

interface RowActionsProps {
  member: TeamMember
  onChangeAccess: (member: TeamMember) => void
  onRemove: (member: TeamMember) => void
}

const RowActions = ({ member, onChangeAccess, onRemove }: RowActionsProps) => {
  const [open, setOpen] = useState(false)

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} placement="bottom-end" aria-label={`Actions for ${member.name}`}>
      <DropdownMenuTrigger id={actionsTriggerId(member.id)} aria-label={`Actions for ${member.name}`} className="fn-actions-trigger">
        <Icon icon={Ellipsis} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          onClick={() => {
            setOpen(false)
            onChangeAccess(member)
          }}
        >
          <Icon icon={Shield} />
          Change access
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="fn-danger-item"
          onClick={() => {
            setOpen(false)
            onRemove(member)
          }}
        >
          <Icon icon={Trash} />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const Team = ({ onChange, projects, team }: TeamProps) => {
  const id = useId()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState(ALL_ROLES)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteKey, setInviteKey] = useState(0)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const [accessKey, setAccessKey] = useState(0)
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null)
  const removeTitleId = `${id}-remove-title`
  const removeDescriptionId = `${id}-remove-description`

  const projectCounts = useMemo(() => {
    const counts = new Map<string, number>()

    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)

    return counts
  }, [projects])

  const roles = useMemo(
    () => [...new Set(team.map(member => member.role).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [team]
  )

  // A role can disappear when its last member is removed; fall back to every role.
  const activeRole = roleFilter === ALL_ROLES || roles.includes(roleFilter) ? roleFilter : ALL_ROLES

  const visibleMembers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return team
      .filter(member => activeRole === ALL_ROLES || member.role === activeRole)
      .filter(member =>
        needle ? [member.name, member.email, member.role].some(text => text.toLocaleLowerCase().includes(needle)) : true
      )
  }, [activeRole, query, team])

  const filtersActive = query.trim() !== '' || activeRole !== ALL_ROLES
  const pendingCount = team.filter(member => member.status === 'pending').length

  const clearFilters = (): void => {
    setQuery('')
    setRoleFilter(ALL_ROLES)
    focusById(`${id}-search`)
  }

  const openInvite = (): void => {
    setInviteKey(key => key + 1)
    setInviteOpen(true)
  }

  const handleInviteOpenChange = (open: boolean): void => {
    setInviteOpen(open)

    if (!open) focusById(INVITE_BUTTON_ID)
  }

  const isTaken = (email: string): boolean => {
    const normalized = email.toLocaleLowerCase()

    return team.some(member => member.email.toLocaleLowerCase() === normalized)
  }

  const invite = (draft: InviteDraft): void => {
    onChange(current => [
      ...current,
      {
        id: createId(),
        name: draft.email,
        email: draft.email,
        role: '',
        initials: initialsFromEmail(draft.email),
        access: draft.access,
        status: 'pending'
      }
    ])
    toast.create({
      title: 'Invitation sent',
      description: `${draft.email} was invited as ${accessLabel(draft.access)}.`,
      variant: 'success'
    })
  }

  const openAccess = (member: TeamMember): void => {
    setAccessTarget(member)
    setAccessKey(key => key + 1)
    setAccessOpen(true)
  }

  const handleAccessOpenChange = (open: boolean): void => {
    setAccessOpen(open)

    if (!open && accessTarget) focusById(actionsTriggerId(accessTarget.id))
  }

  const saveAccess = (access: AccessLevel): void => {
    if (!accessTarget) return

    const targetId = accessTarget.id

    onChange(current => current.map(member => (member.id === targetId ? { ...member, access } : member)))
    toast.create({
      title: 'Access updated',
      description: `${accessTarget.name} is now ${accessLabel(access)}.`,
      variant: 'success'
    })
  }

  const handleRemoveOpenChange = (open: boolean): void => {
    if (open) return

    const target = removeTarget

    setRemoveTarget(null)

    if (target) focusById(actionsTriggerId(target.id))
  }

  const confirmRemove = (): void => {
    if (!removeTarget) return

    const removed = removeTarget

    onChange(current => current.filter(member => member.id !== removed.id))
    setRemoveTarget(null)
    toast.create({ title: 'Member removed', description: `${removed.name} was removed from the team.`, variant: 'success' })
    focusById(INVITE_BUTTON_ID)
  }

  return (
    <div className="fn-page">
      <header className="fn-page-header">
        <div>
          <h1 className="fn-page-title">Team</h1>
          <p className="fn-page-subtitle">
            {team.length} {team.length === 1 ? 'member' : 'members'}
            {pendingCount > 0 ? `, ${pendingCount} pending` : ''}
          </p>
        </div>
        <Button id={INVITE_BUTTON_ID} onClick={openInvite} aria-haspopup="dialog">
          <Icon icon={UserPlus} />
          Invite member
        </Button>
      </header>

      <search className="fn-toolbar fn-toolbar--pair" aria-label="Filter members">
        <Field className="fn-toolbar-search">
          <Label htmlFor={`${id}-search`}>Search</Label>
          <SearchField
            id={`${id}-search`}
            placeholder="Name, email or role"
            value={query}
            onChange={event => setQuery(event.currentTarget.value)}
          />
        </Field>
        <Field>
          <Label htmlFor={`${id}-role`}>Job role</Label>
          <Select
            id={`${id}-role`}
            value={activeRole}
            onValueChange={value => setRoleFilter(value)}
            options={[{ value: ALL_ROLES, label: 'All roles' }, ...roles.map(role => ({ value: role, label: role }))]}
          />
        </Field>
      </search>

      <p className="fn-visually-hidden" role="status" aria-live="polite">
        {visibleMembers.length === 1 ? '1 member shown' : `${visibleMembers.length} members shown`}
      </p>

      {visibleMembers.length === 0 ? (
        <Empty className="fn-empty">
          <Icon icon={SearchX} size="xl" />
          <h2>No members match</h2>
          <p>
            {filtersActive
              ? 'Try a different search or job role, or clear the filters to see everyone.'
              : 'There is nobody on the team yet. Invite someone to get started.'}
          </p>
          {filtersActive ? (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </Empty>
      ) : (
        <Table layout="records" className="fn-table">
          <table role="table" aria-labelledby={`${id}-caption`}>
            <caption id={`${id}-caption`} className="fn-visually-hidden">
              Team members
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">
                  Member
                </th>
                <th role="columnheader" scope="col">
                  Job role
                </th>
                <th role="columnheader" scope="col">
                  Access
                </th>
                <th role="columnheader" scope="col">
                  Projects owned
                </th>
                <th role="columnheader" scope="col">
                  <span className="fn-visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visibleMembers.map(member => {
                const pending = member.status === 'pending'

                return (
                  <tr role="row" key={member.id}>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Member
                      </span>
                      <span className="fn-member">
                        <Avatar aria-hidden="true">{member.initials}</Avatar>
                        <span className="fn-cell-stack">
                          <strong>{member.name}</strong>
                          {pending ? null : <span className="fn-muted fn-small">{member.email}</span>}
                          {pending ? (
                            <span>
                              <Badge variant="secondary">Pending</Badge>
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Job role
                      </span>
                      {member.role ? member.role : <span className="fn-muted">Not set</span>}
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Access
                      </span>
                      {accessLabel(member.access)}
                    </td>
                    <td role="cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Projects owned
                      </span>
                      <span className="fn-progress-value">{projectCounts.get(member.id) ?? 0}</span>
                    </td>
                    <td role="cell" className="fn-actions-cell">
                      <span aria-hidden="true" className="ui-table__label">
                        Actions
                      </span>
                      <RowActions member={member} onChangeAccess={openAccess} onRemove={setRemoveTarget} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Table>
      )}

      <InviteDialog
        formKey={`invite-${inviteKey}`}
        open={inviteOpen}
        isTaken={isTaken}
        onOpenChange={handleInviteOpenChange}
        onInvite={invite}
      />

      <AccessDialog
        formKey={`${accessTarget?.id ?? 'none'}-${accessKey}`}
        open={accessOpen}
        member={accessTarget}
        onOpenChange={handleAccessOpenChange}
        onSave={saveAccess}
      />

      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={handleRemoveOpenChange}
        aria-labelledby={removeTitleId}
        aria-describedby={removeDescriptionId}
      >
        <DialogHeader>
          <DialogTitle id={removeTitleId}>Remove member?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id={removeDescriptionId}>
            {removeTarget ? <strong>{removeTarget.name}</strong> : 'This member'} will lose access to Fieldnote. You can
            invite them again later.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline" autoFocus>
            Cancel
          </DialogClose>
          <Button variant="destructive" tone="danger" onClick={confirmRemove}>
            <Icon icon={Trash} />
            Remove member
          </Button>
        </DialogFooter>
      </AlertDialog>
    </div>
  )
}
