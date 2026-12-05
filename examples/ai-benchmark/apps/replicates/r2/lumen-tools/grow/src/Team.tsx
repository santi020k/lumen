import { useMemo, useRef, useState } from 'react'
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
  Label,
  SearchField,
  Select,
  Table,
  useToast
} from '@santi020k/lumen-react'
import { Ellipsis, Icon, Plus } from '@santi020k/lumen-react/icons'
import type { Project } from './data'
import { InviteDialog, type InviteInput } from './InviteDialog'
import { accessLabels, accessOptions, isAccess, type Access, type TeamMember } from './teamTypes'

interface Props {
  team: TeamMember[]
  setTeam: (updater: (prev: TeamMember[]) => TeamMember[]) => void
  projects: Project[]
}

const NO_ROLE = '__none__'
const noRoleLabel = 'Not assigned yet'

const roleKey = (m: TeamMember) => m.role || NO_ROLE

const accessTones: Record<Access, 'default' | 'secondary' | 'outline'> = {
  admin: 'default',
  editor: 'secondary',
  viewer: 'outline'
}

const initialsFromEmail = (email: string): string => {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)

  return (letters || '?').toUpperCase()
}

export function Team({ team, setTeam, projects }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editing, setEditing] = useState<TeamMember | null>(null)
  const [editAccess, setEditAccess] = useState<Access>('viewer')
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const inviteButton = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<string | null>(null)

  const restoreFocus = () => {
    const id = returnTo.current

    window.setTimeout(() => {
      const target = id ? document.getElementById(id) : null

      ;(target ?? inviteButton.current)?.focus()
    }, 50)
  }

  const roleOptions = useMemo(() => {
    const keys = Array.from(new Set(team.map(roleKey))).sort((a, b) => a.localeCompare(b))

    return [
      { value: 'all', label: 'All roles' },
      ...keys.map(k => ({ value: k, label: k === NO_ROLE ? noRoleLabel : k }))
    ]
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
        (role === 'all' || roleKey(m) === role) &&
        (!q || `${m.name} ${m.role} ${m.email ?? ''}`.toLowerCase().includes(q))
    )
  }, [team, query, role])

  const clearFilters = () => {
    setQuery('')
    setRole('all')
  }

  const openInvite = () => {
    returnTo.current = null
    setInviteOpen(true)
  }

  const send = (input: InviteInput) => {
    const local = input.email.split('@')[0] ?? input.email

    setTeam(prev => [
      ...prev,
      {
        id: `m${Date.now()}`,
        name: local,
        email: input.email,
        role: '',
        initials: initialsFromEmail(input.email),
        access: input.access,
        pending: true
      }
    ])
    toast.create({ title: 'Invitation sent', variant: 'success' })
    setInviteOpen(false)
    restoreFocus()
  }

  const openAccess = (m: TeamMember) => {
    returnTo.current = `member-actions-${m.id}`
    setEditAccess(m.access)
    setEditing(m)
  }

  const saveAccess = () => {
    if (!editing) return
    const id = editing.id

    setTeam(prev => prev.map(m => (m.id === id ? { ...m, access: editAccess } : m)))
    toast.create({ title: 'Access updated', variant: 'success' })
    setEditing(null)
    restoreFocus()
  }

  const confirmRemove = () => {
    if (!removing) return
    const id = removing.id

    setTeam(prev => prev.filter(m => m.id !== id))
    toast.create({ title: 'Member removed', variant: 'success' })
    setRemoving(null)
    returnTo.current = null
    restoreFocus()
  }

  return (
    <>
      <div className="page-head">
        <h2 className="page-title">Team</h2>
        <Button ref={inviteButton} onClick={openInvite}>
          <Icon icon={Plus} /> Invite member
        </Button>
      </div>

      <div className="toolbar" role="search">
        <div className="toolbar-field">
          <Label htmlFor="team-search">Search members</Label>
          <SearchField
            id="team-search"
            placeholder="Search by name or role"
            value={query}
            onChange={e => setQuery(e.currentTarget.value)}
          />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="team-role">Job role</Label>
          <Select id="team-role" value={role} options={roleOptions} onChange={e => setRole(e.currentTarget.value)} />
        </div>
      </div>

      {visible.length === 0 ? (
        <Empty>
          <h3>No members match</h3>
          <p>Try a different search term or job role.</p>
          <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="muted">
              {visible.length} {visible.length === 1 ? 'member' : 'members'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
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
                    <span className="member-cell">
                      <span aria-hidden="true">
                        <Avatar alt="" fallback={m.initials} />
                      </span>
                      <span className="member-name">{m.name}</span>
                      {m.pending && <Badge variant="warning">Pending</Badge>}
                    </span>
                  </th>
                  <td>{m.role || noRoleLabel}</td>
                  <td><Badge variant={accessTones[m.access]}>{accessLabels[m.access]}</Badge></td>
                  <td>{counts.get(m.id) ?? 0}</td>
                  <td className="ui-table__cell--actions">
                    <DropdownMenu placement="bottom-end">
                      <DropdownMenuTrigger id={`member-actions-${m.id}`} aria-label={`Actions for ${m.name}`}>
                        <Icon icon={Ellipsis} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => openAccess(m)}>Change access</DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            returnTo.current = `member-actions-${m.id}`
                            setRemoving(m)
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

      <InviteDialog
        open={inviteOpen}
        existingEmails={team.flatMap(m => (m.email ? [m.email.toLowerCase()] : []))}
        onOpenChange={o => {
          setInviteOpen(o)
          if (!o) restoreFocus()
        }}
        onSend={send}
      />

      <Dialog
        open={editing !== null}
        onOpenChange={o => {
          if (!o) {
            setEditing(null)
            restoreFocus()
          }
        }}
        aria-labelledby="access-title"
      >
        <DialogHeader>
          <DialogTitle id="access-title">Change access</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form
            id="access-form"
            className="form-stack"
            onSubmit={e => {
              e.preventDefault()
              saveAccess()
            }}
          >
            <p className="muted">{editing ? `Choose what ${editing.name} can do.` : ''}</p>
            <Field>
              <Label htmlFor="access-level">Access level</Label>
              <Select
                id="access-level"
                value={editAccess}
                options={accessOptions}
                onChange={e => {
                  const v = e.currentTarget.value

                  if (isAccess(v)) setEditAccess(v)
                }}
              />
            </Field>
          </form>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button type="submit" form="access-form">Save access</Button>
        </DialogFooter>
      </Dialog>

      <AlertDialog
        open={removing !== null}
        onOpenChange={o => {
          if (!o) {
            setRemoving(null)
            restoreFocus()
          }
        }}
        aria-labelledby="remove-title"
        aria-describedby="remove-description"
      >
        <DialogHeader>
          <DialogTitle id="remove-title">Remove this member?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="remove-description">
            {removing ? `${removing.name} will lose access to the workspace.` : ''}
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button variant="destructive" onClick={confirmRemove}>Remove</Button>
        </DialogFooter>
      </AlertDialog>
    </>
  )
}
