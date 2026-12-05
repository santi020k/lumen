import { useId, useMemo, useRef, useState } from 'react'
import { ActionsMenu } from '../components/ActionsMenu'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import type { Project } from '../data'
import { ACCESS_LABELS } from '../lib/team'
import type { AccessLevel, InviteInput, TeamMember } from '../types'
import { ChangeAccessDialog, InviteMemberDialog, RemoveMemberDialog } from './TeamDialogs'
import './Team.css'

interface TeamProps {
  members: TeamMember[]
  projects: Project[]
  onInvite: (input: InviteInput) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

type DialogState =
  | { kind: 'invite' }
  | { kind: 'access'; member: TeamMember }
  | { kind: 'remove'; member: TeamMember }
  | null

/** Empty string means "all roles". */
const ALL_ROLES = ''

export function Team({ members, projects, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState(ALL_ROLES)
  const [dialog, setDialog] = useState<DialogState>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const roleOptions = useMemo(() => {
    const roles = new Set(members.map((member) => member.role).filter((role) => role !== ''))
    // Keep the active filter selectable even if its last member was removed.
    if (roleFilter !== ALL_ROLES) roles.add(roleFilter)
    return Array.from(roles).sort((a, b) => a.localeCompare(b))
  }, [members, roleFilter])

  const existingEmails = useMemo(
    () => new Set(members.map((member) => member.email.toLowerCase())),
    [members]
  )

  const visibleMembers = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return members.filter((member) => {
      if (roleFilter !== ALL_ROLES && member.role !== roleFilter) return false
      if (needle === '') return true
      return [member.name, member.email, member.role].some((text) => text.toLowerCase().includes(needle))
    })
  }, [members, query, roleFilter])

  const hasFilters = query.trim() !== '' || roleFilter !== ALL_ROLES
  const closeDialog = () => setDialog(null)

  const clearFilters = () => {
    setQuery('')
    setRoleFilter(ALL_ROLES)
    searchRef.current?.focus()
  }

  const resultsSummary =
    visibleMembers.length === members.length
      ? `${members.length} ${members.length === 1 ? 'member' : 'members'}`
      : `Showing ${visibleMembers.length} of ${members.length} members`

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">See who’s on the team, what they own and what they can access.</p>
        </div>
        <button
          ref={inviteButtonRef}
          type="button"
          className="btn btn--primary"
          onClick={() => setDialog({ kind: 'invite' })}
        >
          <Icon name="plus" size={16} />
          Invite member
        </button>
      </div>

      <section className="card team-card" aria-labelledby={`${ids}-table-title`}>
        <h2 id={`${ids}-table-title`} className="sr-only">
          Team members
        </h2>
        <div className="toolbar" role="search" aria-label="Filter members">
          <div className="field toolbar__search">
            <label className="sr-only" htmlFor={`${ids}-search`}>
              Search members
            </label>
            <span className="input-icon">
              <Icon name="search" size={16} />
              <input
                ref={searchRef}
                id={`${ids}-search`}
                className="input"
                type="search"
                placeholder="Search by name, email or role"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </span>
          </div>
          <div className="field toolbar__filter">
            <label className="field__label toolbar__label" htmlFor={`${ids}-role`}>
              Role
            </label>
            <span className="select-wrap">
              <select
                id={`${ids}-role`}
                className="select"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
              >
                <option value={ALL_ROLES}>All roles</option>
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} />
            </span>
          </div>
        </div>

        <p className="results-summary" role="status">
          {resultsSummary}
        </p>

        {visibleMembers.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon">
              <Icon name={hasFilters ? 'search' : 'users'} size={22} />
            </span>
            <h3 className="empty-state__title">{hasFilters ? 'No members match your filters' : 'No members yet'}</h3>
            <p className="empty-state__text">
              {hasFilters
                ? 'Try a different search term or role, or clear the filters to see everyone.'
                : 'Invite teammates to start sharing projects.'}
            </p>
            {hasFilters ? (
              <button type="button" className="btn btn--secondary" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => setDialog({ kind: 'invite' })}>
                <Icon name="plus" size={16} />
                Invite member
              </button>
            )}
          </div>
        ) : (
          <table className="project-table team-table" role="table">
            <caption className="sr-only">Team members</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  Member
                </th>
                <th scope="col" role="columnheader">
                  Job role
                </th>
                <th scope="col" role="columnheader">
                  Access
                </th>
                <th scope="col" role="columnheader">
                  Projects owned
                </th>
                <th scope="col" role="columnheader">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visibleMembers.map((member) => {
                const pending = member.status === 'pending'
                const owned = ownedCounts.get(member.id) ?? 0
                return (
                  <tr key={member.id} role="row">
                    <th scope="row" role="rowheader" className="cell-member">
                      <span className="member">
                        <Avatar member={member} />
                        <span className="member__text">
                          <span className="member__name">
                            {member.name}
                            {pending ? <span className="badge badge--pending">Pending</span> : null}
                          </span>
                          {pending ? null : <span className="member__email">{member.email}</span>}
                        </span>
                      </span>
                    </th>
                    <td role="cell" className="cell-role">
                      {member.role === '' ? <span className="cell-muted">No job role yet</span> : member.role}
                    </td>
                    <td role="cell" className="cell-access">
                      <span className="team-cell__label">Access </span>
                      {ACCESS_LABELS[member.access]}
                    </td>
                    <td role="cell" className="cell-projects">
                      {owned}
                      <span className="team-cell__label"> {owned === 1 ? 'project' : 'projects'} owned</span>
                    </td>
                    <td role="cell" className="cell-actions">
                      <ActionsMenu
                        label={`Actions for ${member.name}`}
                        actions={[
                          {
                            id: 'access',
                            label: 'Change access',
                            icon: <Icon name="shield" size={16} />,
                            onSelect: () => setDialog({ kind: 'access', member })
                          },
                          {
                            id: 'remove',
                            label: 'Remove',
                            tone: 'danger',
                            icon: <Icon name="trash" size={16} />,
                            onSelect: () => setDialog({ kind: 'remove', member })
                          }
                        ]}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {dialog?.kind === 'invite' ? (
        <InviteMemberDialog
          existingEmails={existingEmails}
          fallbackFocusRef={inviteButtonRef}
          onClose={closeDialog}
          onSubmit={(input) => {
            onInvite(input)
            setDialog(null)
            toast('Invitation sent')
          }}
        />
      ) : null}

      {dialog?.kind === 'access' ? (
        <ChangeAccessDialog
          member={dialog.member}
          fallbackFocusRef={inviteButtonRef}
          onClose={closeDialog}
          onSubmit={(access) => {
            onChangeAccess(dialog.member.id, access)
            setDialog(null)
            toast('Access updated')
          }}
        />
      ) : null}

      {dialog?.kind === 'remove' ? (
        <RemoveMemberDialog
          member={dialog.member}
          fallbackFocusRef={inviteButtonRef}
          onClose={closeDialog}
          onConfirm={() => {
            onRemove(dialog.member.id)
            setDialog(null)
            toast('Member removed')
          }}
        />
      ) : null}
    </div>
  )
}
