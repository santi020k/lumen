import { useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import {
  AlertDialog,
  Avatar,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Empty,
  Field,
  FieldError,
  Input,
  Label,
  SearchField,
  Select,
  Table,
  Textarea,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Plus } from '@santi020k/lumen-react/icons'
import type { Project } from '../data'
import { accessLabels, accessOptions, isAccess, type Access, type TeamMember } from '../lib'

interface Props {
  team: TeamMember[]
  setTeam: Dispatch<SetStateAction<TeamMember[]>>
  projects: Project[]
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function InviteForm({ onSubmit }: { onSubmit: (email: string, access: Access) => void }) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    const next = !value
      ? 'Enter an email address.'
      : !emailPattern.test(value)
        ? 'Enter a valid email address.'
        : undefined
    setError(next)
    if (next) return document.getElementById('invite-email')?.focus()
    onSubmit(value, access)
  }

  return (
    <DialogBody>
      <form id="invite-form" className="form-stack" onSubmit={submit} noValidate>
        <Field invalid={Boolean(error)}>
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            value={email}
            required
            aria-required="true"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'invite-email-error' : undefined}
            onChange={e => setEmail(e.target.value)}
          />
          {error && <FieldError id="invite-email-error" message={error} />}
        </Field>
        <Field>
          <Label htmlFor="invite-access">Access level</Label>
          <Select
            id="invite-access"
            name="access"
            options={accessOptions}
            value={access}
            onValueChange={v => {
              if (isAccess(v)) setAccess(v)
            }}
          />
        </Field>
        <Field>
          <Label htmlFor="invite-message">Message (optional)</Label>
          <Textarea
            id="invite-message"
            name="message"
            rows={3}
            value={message}
            onChange={e => setMessage(e.target.value)}
          />
        </Field>
      </form>
    </DialogBody>
  )
}

function AccessForm({ member, onSubmit }: { member: TeamMember; onSubmit: (access: Access) => void }) {
  const [access, setAccess] = useState<Access>(member.access)
  return (
    <DialogBody>
      <form
        id="access-form"
        className="form-stack"
        onSubmit={e => {
          e.preventDefault()
          onSubmit(access)
        }}
      >
        <Field>
          <Label htmlFor="access-level">Access level</Label>
          <Select
            id="access-level"
            name="access"
            options={accessOptions}
            value={access}
            onValueChange={v => {
              if (isAccess(v)) setAccess(v)
            }}
          />
        </Field>
      </form>
    </DialogBody>
  )
}

export function Team({ team, setTeam, projects }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<(() => HTMLElement | null) | null>(null)

  const restoreFocus = () => {
    const target = returnTo.current?.() ?? inviteButtonRef.current
    window.setTimeout(() => (target?.isConnected ? target : inviteButtonRef.current)?.focus(), 0)
  }

  const rowTrigger = (id: string) => () => document.querySelector<HTMLElement>(`[data-row-actions="${id}"]`)

  const roles = Array.from(new Set(team.filter(m => m.role).map(m => m.role))).sort()
  const roleOptions = [{ value: 'all', label: 'All roles' }, ...roles.map(r => ({ value: r, label: r }))]
  const ownedCount = (id: string) => projects.filter(p => p.ownerId === id).length

  const q = query.trim().toLowerCase()
  const visible = team
    .filter(m => role === 'all' || m.role === role)
    .filter(m => !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q))

  const clearFilters = () => {
    setQuery('')
    setRole('all')
  }

  const onInviteChange = (open: boolean) => {
    setInviteOpen(open)
    if (!open) restoreFocus()
  }
  const onAccessChange = (open: boolean) => {
    setAccessOpen(open)
    if (!open) restoreFocus()
  }
  const onRemoveChange = (open: boolean) => {
    setRemoveOpen(open)
    if (!open) restoreFocus()
  }

  const invite = (email: string, access: Access) => {
    const local = email.split('@')[0] ?? email
    const initials = local.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?'
    setTeam(list => [
      ...list,
      { id: crypto.randomUUID(), name: email, role: '', initials, access, pending: true }
    ])
    toast.create({ title: 'Invitation sent', variant: 'success' })
    onInviteChange(false)
  }

  const changeAccess = (access: Access) => {
    if (accessTarget) {
      const id = accessTarget.id
      setTeam(list => list.map(m => (m.id === id ? { ...m, access } : m)))
      toast.create({ title: 'Access updated', variant: 'success' })
    }
    onAccessChange(false)
  }

  const confirmRemove = () => {
    if (removeTarget) {
      const id = removeTarget.id
      setTeam(list => list.filter(m => m.id !== id))
      toast.create({ title: 'Member removed', variant: 'success' })
    }
    returnTo.current = null
    onRemoveChange(false)
  }

  return (
    <>
      <h1>Team</h1>

      <div className="toolbar" role="search" aria-label="Filter team members">
        <div className="filter-field grow">
          <Label htmlFor="team-search">Search team</Label>
          <SearchField
            id="team-search"
            placeholder="Search by name or role"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-field fixed">
          <Label htmlFor="team-role-filter">Job role</Label>
          <Select id="team-role-filter" options={roleOptions} value={role} onValueChange={setRole} />
        </div>
        <Button
          ref={inviteButtonRef}
          className="toolbar-end"
          onClick={() => {
            returnTo.current = () => inviteButtonRef.current
            setInviteOpen(true)
          }}
        >
          <Icon icon={Plus} /> Invite member
        </Button>
      </div>

      {visible.length === 0 ? (
        <Empty>
          <h2>No members match</h2>
          <p>Try a different search or job role, or clear the filters.</p>
          <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="muted">
              Showing {visible.length} of {team.length} members
            </caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Job role</th>
                <th scope="col">Access</th>
                <th scope="col">Projects owned</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(m => (
                <tr key={m.id}>
                  <th scope="row">
                    <span className="person">
                      <Avatar fallback={m.initials} />
                      <span>{m.name}</span>
                      {m.pending && <Badge variant="secondary">Pending</Badge>}
                    </span>
                  </th>
                  <td>{m.role || '—'}</td>
                  <td>{accessLabels[m.access]}</td>
                  <td>{ownedCount(m.id)}</td>
                  <td className="ui-table__cell--actions">
                    <DropdownMenu placement="bottom-end">
                      <DropdownMenuTrigger data-row-actions={m.id} aria-label={`Actions for ${m.name}`}>
                        <Icon icon={Ellipsis} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent aria-label={`${m.name} actions`}>
                        <DropdownMenuItem
                          onClick={() => {
                            setAccessTarget(m)
                            returnTo.current = rowTrigger(m.id)
                            setAccessOpen(true)
                          }}
                        >
                          Change access
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setRemoveTarget(m)
                            returnTo.current = rowTrigger(m.id)
                            setRemoveOpen(true)
                          }}
                        >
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

      <Dialog open={inviteOpen} onOpenChange={onInviteChange} aria-labelledby="invite-title">
        <DialogHeader>
          <DialogTitle id="invite-title">Invite member</DialogTitle>
        </DialogHeader>
        {inviteOpen && <InviteForm onSubmit={invite} />}
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button type="submit" form="invite-form">Send invitation</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={accessOpen} onOpenChange={onAccessChange} aria-labelledby="access-title">
        <DialogHeader>
          <DialogTitle id="access-title">Change access{accessTarget ? ` for ${accessTarget.name}` : ''}</DialogTitle>
        </DialogHeader>
        {accessOpen && accessTarget && (
          <AccessForm key={accessTarget.id} member={accessTarget} onSubmit={changeAccess} />
        )}
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button type="submit" form="access-form">Save access</Button>
        </DialogFooter>
      </Dialog>

      <AlertDialog
        open={removeOpen}
        onOpenChange={onRemoveChange}
        aria-labelledby="remove-title"
        aria-describedby="remove-description"
      >
        <DialogHeader>
          <DialogTitle id="remove-title">Remove this member?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="remove-description">“{removeTarget?.name}” will lose access to Fieldnote.</p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button variant="destructive" onClick={confirmRemove}>Remove</Button>
        </DialogFooter>
      </AlertDialog>
    </>
  )
}
