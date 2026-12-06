import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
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
  VisuallyHidden,
  useDialog,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Shield, Trash, UserPlus } from '@santi020k/lumen-react/icons'
import type { Project } from '../data'
import { accessLabel, initialsFromEmail, type AccessLevel, type TeamMember } from '../lib/team'
import { AccessDialog, InviteDialog, type InviteInput } from './TeamDialogs'

const allRoles = 'all'

interface TeamProps {
  members: TeamMember[]
  projects: Project[]
  onChange: Dispatch<SetStateAction<TeamMember[]>>
}

export function Team({ members, projects, onChange }: TeamProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(allRoles)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [accessOpen, setAccessOpen] = useState(false)
  const [selected, setSelected] = useState<TeamMember | null>(null)
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)

  const returnFocusRef = useRef<HTMLElement | null>(null)
  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()

    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)

    return counts
  }, [projects])

  const roleOptions = useMemo(() => {
    const roles = [...new Set(members.flatMap(member => (member.role ? [member.role] : [])))].toSorted((a, b) =>
      a.localeCompare(b)
    )

    return [{ label: 'All roles', value: allRoles }, ...roles.map(role => ({ label: role, value: role }))]
  }, [members])

  const visibleMembers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return members
      .filter(member => roleFilter === allRoles || member.role === roleFilter)
      .filter(member => {
        if (!needle) return true

        return [member.name, member.email, member.role ?? ''].some(text => text.toLocaleLowerCase().includes(needle))
      })
  }, [members, query, roleFilter])

  const existingEmails = useMemo(() => members.map(member => member.email.toLocaleLowerCase()), [members])

  const hasFilters = query.trim() !== '' || roleFilter !== allRoles

  const restoreFocus = (): void => {
    const target = returnFocusRef.current

    window.setTimeout(() => {
      if (target?.isConnected) target.focus()
      else inviteButtonRef.current?.focus()
    }, 0)
  }

  const actionsTriggerFor = (memberId: string): HTMLElement | null => {
    const element = document.querySelector(`[data-member-actions="${memberId}"]`)

    return element instanceof HTMLElement ? element : null
  }

  const openInvite = (trigger: HTMLElement): void => {
    returnFocusRef.current = trigger

    setFormKey(key => key + 1)

    setInviteOpen(true)
  }

  const openAccess = (member: TeamMember): void => {
    returnFocusRef.current = actionsTriggerFor(member.id)

    setSelected(member)

    setFormKey(key => key + 1)

    setAccessOpen(true)
  }

  const openRemove = (member: TeamMember): void => {
    returnFocusRef.current = actionsTriggerFor(member.id)

    setRemoving(member)

    setRemoveOpen(true)
  }

  const handleInviteOpenChange = (next: boolean): void => {
    setInviteOpen(next)

    if (!next) restoreFocus()
  }

  const handleAccessOpenChange = (next: boolean): void => {
    setAccessOpen(next)

    if (!next) restoreFocus()
  }

  const handleRemoveOpenChange = (next: boolean): void => {
    setRemoveOpen(next)

    if (!next) restoreFocus()
  }

  const handleInvite = (input: InviteInput): void => {
    const invited: TeamMember = {
      access: input.access,
      email: input.email,
      id: `i-${Date.now().toString(36)}`,
      initials: initialsFromEmail(input.email),
      name: input.email,
      role: null,
      status: 'pending'
    }

    onChange(current => [...current, invited])

    toast.create({
      description: `${input.email} was invited as ${accessLabel(input.access)}.`,
      title: 'Invitation sent',
      variant: 'success'
    })

    setInviteOpen(false)

    restoreFocus()
  }

  const handleAccessSave = (access: AccessLevel): void => {
    if (!selected) return

    onChange(current => current.map(member => (member.id === selected.id ? { ...member, access } : member)))

    toast.create({
      description: `${selected.name} now has ${accessLabel(access)} access.`,
      title: 'Access updated',
      variant: 'success'
    })

    setAccessOpen(false)

    restoreFocus()
  }

  const confirmRemove = (): void => {
    if (!removing) return

    onChange(current => current.filter(member => member.id !== removing.id))

    toast.create({ title: 'Member removed', variant: 'success' })

    returnFocusRef.current = inviteButtonRef.current

    setRemoveOpen(false)

    restoreFocus()
  }

  const clearFilters = (): void => {
    setQuery('')

    setRoleFilter(allRoles)

    searchRef.current?.focus()
  }

  const removeDialog = useDialog({ alert: true, onOpenChange: handleRemoveOpenChange, open: removeOpen })

  return (
    <div className="fn-page">
      <header className="fn-page-header fn-page-header--split">
        <div>
          <h1 className="fn-page-title">Team</h1>
          <p className="fn-page-lede">See who works on what and manage their access.</p>
        </div>
        <Button ref={inviteButtonRef} onClick={event => openInvite(event.currentTarget)}>
          <Icon icon={UserPlus} />
          Invite member
        </Button>
      </header>

      <search className="fn-toolbar fn-toolbar--pair">
        <Field className="fn-toolbar__search">
          <Label htmlFor="member-search">Search members</Label>
          <SearchField
            id="member-search"
            placeholder="Name, email or job role"
            ref={searchRef}
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Field>
        <Field>
          <Label htmlFor="role-filter">Job role</Label>
          <Select id="role-filter" options={roleOptions} value={roleFilter} onValueChange={setRoleFilter} />
        </Field>
      </search>

      <p aria-live="polite" className="fn-result-count" role="status">
        Showing {visibleMembers.length} of {members.length} {members.length === 1 ? 'member' : 'members'}
      </p>

      {visibleMembers.length === 0 ? (
        <Empty>
          <h2>{hasFilters ? 'No members match your filters' : 'No members yet'}</h2>
          <p>
            {hasFilters
              ? 'Try a different search term or job role, or clear the filters to see everyone.'
              : 'Invite a teammate to start collaborating on projects.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button onClick={event => openInvite(event.currentTarget)}>
              <Icon icon={UserPlus} />
              Invite member
            </Button>
          )}
        </Empty>
      ) : (
        <Table layout="records">
          <table aria-label="Team members" role="table">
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
                  <VisuallyHidden>Actions</VisuallyHidden>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visibleMembers.map(member => (
                <tr key={member.id} role="row">
                  <td role="cell">
                    <span aria-hidden="true" className="ui-table__label">
                      Member
                    </span>
                    <span className="fn-owner fn-member">
                      <Avatar aria-hidden="true" fallback={member.initials} />
                      <span className="fn-project-name">{member.name}</span>
                      {member.status === 'pending' && <Badge variant="secondary">Pending</Badge>}
                    </span>
                  </td>
                  <td role="cell">
                    <span aria-hidden="true" className="ui-table__label">
                      Job role
                    </span>
                    {member.role ?? <span className="fn-muted">Not set yet</span>}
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
                    <span className="fn-tabular">{ownedCounts.get(member.id) ?? 0}</span>
                  </td>
                  <td className="fn-actions-cell" role="cell">
                    <span aria-hidden="true" className="ui-table__label">
                      Actions
                    </span>
                    <DropdownMenu placement="bottom-end">
                      <DropdownMenuTrigger aria-label={`Actions for ${member.name}`} data-member-actions={member.id}>
                        <Icon icon={Ellipsis} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => openAccess(member)}>
                          <Icon icon={Shield} />
                          Change access
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => openRemove(member)}>
                          <Icon icon={Trash} />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}

      <InviteDialog
        existingEmails={existingEmails}
        formKey={formKey}
        open={inviteOpen}
        onOpenChange={handleInviteOpenChange}
        onSend={handleInvite}
      />

      <AccessDialog
        formKey={formKey}
        member={selected}
        open={accessOpen}
        onOpenChange={handleAccessOpenChange}
        onSave={handleAccessSave}
      />

      <AlertDialog
        {...removeDialog.dialogProps}
        aria-describedby="remove-dialog-description"
        aria-labelledby="remove-dialog-title"
      >
        <DialogHeader>
          <DialogTitle id="remove-dialog-title">Remove member?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="remove-dialog-description">
            {removing ? (
              <>
                <strong>{removing.name}</strong> will lose access to Fieldnote. You can invite them again later.
              </>
            ) : (
              'This member will lose access to Fieldnote.'
            )}
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose autoFocus variant="outline">
            Cancel
          </DialogClose>
          <Button tone="danger" onClick={confirmRemove}>
            Remove member
          </Button>
        </DialogFooter>
      </AlertDialog>
    </div>
  )
}
