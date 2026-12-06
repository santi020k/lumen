import { useMemo, useRef, useState, type FormEvent } from 'react'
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
import type { Member, Project } from '../data'

export type Access = 'admin' | 'editor' | 'viewer'

export interface TeamMember extends Member {
  access: Access
  pending: boolean
  email?: string
}

const accessLabels: Record<Access, string> = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' }
const accessOptions = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' }
]
const isAccess = (v: string): v is Access => v in accessLabels
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function RowActions({ member, onChange, onRemove }: { member: TeamMember; onChange: () => void; onRemove: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger aria-label={`Actions for ${member.name}`} data-actions-for={member.id}>
        <Icon icon={Ellipsis} />
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={`${member.name} actions`}>
        <DropdownMenuItem
          onClick={() => {
            setOpen(false)
            onChange()
          }}
        >
          Change access
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            setOpen(false)
            onRemove()
          }}
        >
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function InviteForm({ onSubmit }: { onSubmit: (email: string, access: Access) => void }) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = email.trim()
    if (!value) {
      setError('Enter an email address.')
    } else if (!emailPattern.test(value)) {
      setError('Enter a valid email address, like name@company.com.')
    } else {
      onSubmit(value, access)
      return
    }
    document.getElementById('inv-email')?.focus()
  }

  return (
    <form noValidate onSubmit={submit}>
      <DialogBody>
        <div className="form-grid">
          <Field invalid={Boolean(error)}>
            <Label htmlFor="inv-email">Email</Label>
            <Input
              id="inv-email"
              type="email"
              value={email}
              required
              autoComplete="email"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'inv-email-err' : undefined}
              onChange={e => {
                setEmail(e.target.value)
                if (error) setError(undefined)
              }}
            />
            {error && <FieldError id="inv-email-err" message={error} />}
          </Field>
          <Field>
            <Label htmlFor="inv-access">Access level</Label>
            <Select
              id="inv-access"
              value={access}
              options={accessOptions}
              onChange={e => {
                if (isAccess(e.target.value)) setAccess(e.target.value)
              }}
            />
          </Field>
          <Field>
            <Label htmlFor="inv-message">Message (optional)</Label>
            <Textarea id="inv-message" rows={3} value={message} onChange={e => setMessage(e.target.value)} />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}

function AccessForm({ member, onSubmit }: { member: TeamMember | null; onSubmit: (access: Access) => void }) {
  const [access, setAccess] = useState<Access>(member?.access ?? 'viewer')
  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        onSubmit(access)
      }}
    >
      <DialogBody>
        <Field>
          <Label htmlFor="acc-level">Access level</Label>
          <Select
            id="acc-level"
            value={access}
            options={accessOptions}
            onChange={e => {
              if (isAccess(e.target.value)) setAccess(e.target.value)
            }}
          />
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">Save changes</Button>
      </DialogFooter>
    </form>
  )
}

interface Props {
  team: TeamMember[]
  projects: Project[]
  setTeam: (updater: (prev: TeamMember[]) => TeamMember[]) => void
}

export function Team({ team, projects, setTeam }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [accessFor, setAccessFor] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const inviteButton = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<string | null>(null)

  const roleOptions = useMemo(() => {
    const roles = [...new Set(team.filter(m => !m.pending).map(m => m.role))].sort()
    return [{ value: 'all', label: 'All roles' }, ...roles.map(r => ({ value: r, label: r }))]
  }, [team])

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of projects) map.set(p.ownerId, (map.get(p.ownerId) ?? 0) + 1)
    return map
  }, [projects])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team.filter(
      m =>
        (role === 'all' || m.role === role) &&
        (!q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q))
    )
  }, [team, query, role])

  const filtered = query !== '' || role !== 'all'

  function restoreFocus() {
    const id = returnTo.current
    returnTo.current = null
    setTimeout(() => {
      const target = id ? document.querySelector<HTMLElement>(`[data-actions-for="${id}"]`) : null
      ;(target ?? inviteButton.current)?.focus()
    }, 0)
  }

  function openInvite() {
    setFormKey(k => k + 1)
    returnTo.current = null
    setInviteOpen(true)
  }

  function invite(email: string, access: Access) {
    const initials = email.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?'
    setTeam(prev => [
      ...prev,
      { id: `m${Date.now()}`, name: email, role: 'Pending invitation', initials, access, pending: true, email }
    ])
    toast.create({ title: 'Invitation sent', variant: 'success' })
    setInviteOpen(false)
    restoreFocus()
  }

  function saveAccess(access: Access) {
    if (accessFor) {
      const id = accessFor.id
      setTeam(prev => prev.map(m => (m.id === id ? { ...m, access } : m)))
      toast.create({ title: 'Access updated', variant: 'success' })
    }
    setAccessOpen(false)
    restoreFocus()
  }

  function confirmRemove() {
    if (removing) {
      const id = removing.id
      setTeam(prev => prev.filter(m => m.id !== id))
      toast.create({ title: 'Member removed', variant: 'success' })
    }
    returnTo.current = null
    setRemoveOpen(false)
    restoreFocus()
  }

  return (
    <>
      <div className="page-title-row">
        <h1>Team</h1>
        <Button ref={inviteButton} onClick={openInvite}>
          <Icon icon={Plus} /> Invite member
        </Button>
      </div>
      <div className="toolbar" role="search">
        <div className="toolbar-field toolbar-search">
          <Label htmlFor="team-search">Search members</Label>
          <SearchField id="team-search" value={query} placeholder="Search by name or role" onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="team-role">Job role</Label>
          <Select id="team-role" value={role} options={roleOptions} onChange={e => setRole(e.target.value)} />
        </div>
      </div>
      {visible.length === 0 ? (
        <Empty>
          <h2>No members found</h2>
          <p>{filtered ? 'No member matches your search or filter.' : 'Invite your first team member to get started.'}</p>
          {filtered ? (
            <Button
              variant="outline"
              onClick={() => {
                setQuery('')
                setRole('all')
              }}
            >
              Clear filters
            </Button>
          ) : (
            <Button onClick={openInvite}>Invite member</Button>
          )}
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="sr-only">Team members</caption>
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col">Job role</th>
                <th scope="col">Access</th>
                <th scope="col">Projects owned</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map(m => (
                <tr key={m.id}>
                  <th scope="row">
                    <div className="member-cell">
                      <Avatar fallback={m.initials} alt="" />
                      <span className="member-name">{m.name}</span>
                    </div>
                  </th>
                  <td>{m.role}</td>
                  <td>
                    <Badge variant={m.pending ? 'warning' : 'secondary'}>
                      {accessLabels[m.access]}
                      {m.pending ? ' (pending)' : ''}
                    </Badge>
                  </td>
                  <td>{counts.get(m.id) ?? 0}</td>
                  <td className="ui-table__cell--actions">
                    <RowActions
                      member={m}
                      onChange={() => {
                        returnTo.current = m.id
                        setAccessFor(m)
                        setFormKey(k => k + 1)
                        setAccessOpen(true)
                      }}
                      onRemove={() => {
                        returnTo.current = m.id
                        setRemoving(m)
                        setRemoveOpen(true)
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}
      <Dialog
        open={inviteOpen}
        onOpenChange={o => {
          setInviteOpen(o)
          if (!o) restoreFocus()
        }}
        aria-labelledby="invite-title"
      >
        <DialogHeader>
          <DialogTitle id="invite-title">Invite member</DialogTitle>
        </DialogHeader>
        <InviteForm key={formKey} onSubmit={invite} />
      </Dialog>
      <Dialog
        open={accessOpen}
        onOpenChange={o => {
          setAccessOpen(o)
          if (!o) restoreFocus()
        }}
        aria-labelledby="access-title"
      >
        <DialogHeader>
          <DialogTitle id="access-title">{accessFor ? `Change access for ${accessFor.name}` : 'Change access'}</DialogTitle>
        </DialogHeader>
        <AccessForm key={formKey} member={accessFor} onSubmit={saveAccess} />
      </Dialog>
      <AlertDialog
        open={removeOpen}
        onOpenChange={o => {
          setRemoveOpen(o)
          if (!o) restoreFocus()
        }}
        aria-labelledby="remove-title"
        aria-describedby="remove-desc"
      >
        <DialogHeader>
          <DialogTitle id="remove-title">Remove this member?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="remove-desc">{removing ? `${removing.name} will lose access to Fieldnote.` : ''}</p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button variant="destructive" onClick={confirmRemove}>Remove</Button>
        </DialogFooter>
      </AlertDialog>
    </>
  )
}
