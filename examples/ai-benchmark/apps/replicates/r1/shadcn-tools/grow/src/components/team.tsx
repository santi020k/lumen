import { useMemo, useRef, useState, type FormEvent } from 'react'
import { MoreHorizontalIcon, PlusIcon, SearchIcon, SearchXIcon, ShieldIcon, Trash2Icon } from 'lucide-react'
import { members as seedMembers, type Member, type Project } from '@/data'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { usePreferences } from '@/lib/preferences'
import { cn } from '@/lib/utils'

type Access = 'admin' | 'editor' | 'viewer'

interface TeamMember extends Member {
  access: Access
  pending: boolean
}

const accessOptions: { value: Access; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' }
]
const accessLabel = (a: Access) => accessOptions.find((o) => o.value === a)?.label ?? a

function isAccess(value: unknown): value is Access {
  return value === 'admin' || value === 'editor' || value === 'viewer'
}

const ALL = 'all'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const initialMembers: TeamMember[] = seedMembers.map((m, i) => ({
  ...m,
  access: i === 0 ? 'admin' : 'editor',
  pending: false
}))

function AccessSelect({ id, value, onChange }: { id: string; value: Access; onChange: (value: Access) => void }) {
  return (
    <Select
      items={accessOptions}
      value={value}
      onValueChange={(v) => {
        if (isAccess(v)) onChange(v)
      }}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {accessOptions.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function InviteForm({ onCancel, onInvite }: { onCancel: () => void; onInvite: (email: string, access: Access) => void }) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    if (!value) {
      setError('Email is required.')
    } else if (!EMAIL_PATTERN.test(value)) {
      setError('Enter a valid email address.')
    } else {
      onInvite(value, access)
      return
    }
    document.getElementById('invite-email')?.focus()
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Invite member</DialogTitle>
        <DialogDescription>Send an invitation to join Fieldnote. Required fields are marked with *.</DialogDescription>
      </DialogHeader>
      <FieldGroup className="gap-4">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="invite-email">Email *</FieldLabel>
          <Input
            id="invite-email"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'invite-email-error' : undefined}
          />
          <FieldError id="invite-email-error">{error}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-access">Access level</FieldLabel>
          <AccessSelect id="invite-access" value={access} onChange={setAccess} />
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-message">Message</FieldLabel>
          <Textarea id="invite-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
          <FieldDescription>Optional. Add a personal note to the invitation.</FieldDescription>
        </Field>
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}

function AccessForm({ member, onCancel, onSave }: { member: TeamMember | null; onCancel: () => void; onSave: (access: Access) => void }) {
  const [access, setAccess] = useState<Access>(member?.access ?? 'viewer')
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(access)
      }}
    >
      <DialogHeader>
        <DialogTitle>Change access{member ? ` for ${member.name}` : ''}</DialogTitle>
        <DialogDescription>Choose what this person can do in Fieldnote.</DialogDescription>
      </DialogHeader>
      <Field>
        <FieldLabel htmlFor="access-level">Access level</FieldLabel>
        <AccessSelect id="access-level" value={access} onChange={setAccess} />
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save access</Button>
      </DialogFooter>
    </form>
  )
}

export function Team({ projects }: { projects: Project[] }) {
  const { density } = usePreferences()
  const [people, setPeople] = useState<TeamMember[]>(initialMembers)
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<string>(ALL)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)

  const inviteButton = useRef<HTMLButtonElement | null>(null)
  const rowButtons = useRef(new Map<string, HTMLButtonElement>())
  const lastRow = useRef<string | null>(null)
  const restoreFocus = (): HTMLElement | null => {
    const rowButton = lastRow.current ? rowButtons.current.get(lastRow.current) : undefined
    return rowButton ?? inviteButton.current
  }

  const roleOptions = useMemo(() => {
    const roles = Array.from(new Set(people.filter((p) => !p.pending).map((p) => p.role))).sort()
    return [{ value: ALL, label: 'All roles' }, ...roles.map((r) => ({ value: r, label: r }))]
  }, [people])

  const ownedCount = (id: string) => projects.filter((p) => p.ownerId === id).length

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return people
      .filter((p) => role === ALL || p.role === role)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q))
  }, [people, query, role])

  const filtersActive = query !== '' || role !== ALL
  const clearFilters = () => {
    setQuery('')
    setRole(ALL)
  }

  const invite = (email: string, access: Access) => {
    const initials = email.slice(0, 2).toUpperCase()
    setPeople((prev) => [...prev, { id: `m${Date.now()}`, name: email, role: 'Pending invite', initials, access, pending: true }])
    setInviteOpen(false)
    toast.add({ title: 'Invitation sent', type: 'success' })
  }

  const saveAccess = (access: Access) => {
    if (!accessTarget) return
    setPeople((prev) => prev.map((p) => (p.id === accessTarget.id ? { ...p, access } : p)))
    setAccessOpen(false)
    toast.add({ title: 'Access updated', type: 'success' })
  }

  const confirmRemove = () => {
    if (!removeTarget) return
    setPeople((prev) => prev.filter((p) => p.id !== removeTarget.id))
    lastRow.current = null
    setRemoveOpen(false)
    toast.add({ title: 'Member removed', type: 'success' })
  }

  const cell = density === 'compact' ? 'py-1' : 'py-3'

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <Button
          ref={inviteButton}
          onClick={() => {
            lastRow.current = null
            setInviteOpen(true)
          }}
        >
          <PlusIcon data-icon="inline-start" />
          Invite member
        </Button>
      </div>

      <div role="search" className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search team members"
            placeholder="Search by name or role"
            className="pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select items={roleOptions} value={role} onValueChange={(v) => setRole(v ?? ALL)}>
          <SelectTrigger aria-label="Filter by job role" className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {roleOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No members found</EmptyTitle>
            <EmptyDescription>
              {filtersActive ? 'Nothing matches your search or filter.' : 'Invite your first team member to get started.'}
            </EmptyDescription>
          </EmptyHeader>
          {filtersActive && (
            <EmptyContent>
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead className="hidden sm:table-cell">Job role</TableHead>
                <TableHead className="hidden md:table-cell">Access</TableHead>
                <TableHead className="text-right">Projects owned</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className={cn('font-medium whitespace-normal', cell)}>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{p.initials}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <span className="block break-words">{p.name}</span>
                        <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                          {p.pending ? 'Pending' : p.role} · {accessLabel(p.access)}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className={cn('hidden sm:table-cell', cell)}>
                    {p.pending ? <Badge variant="outline">Pending</Badge> : p.role}
                  </TableCell>
                  <TableCell className={cn('hidden md:table-cell', cell)}>
                    <Badge variant="secondary">{accessLabel(p.access)}</Badge>
                  </TableCell>
                  <TableCell className={cn('text-right tabular-nums', cell)}>{ownedCount(p.id)}</TableCell>
                  <TableCell className={cell}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${p.name}`}
                            ref={(el: HTMLButtonElement | null) => {
                              if (el) rowButtons.current.set(p.id, el)
                              else rowButtons.current.delete(p.id)
                            }}
                          />
                        }
                      >
                        <MoreHorizontalIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => {
                              lastRow.current = p.id
                              setAccessTarget(p)
                              setAccessOpen(true)
                            }}
                          >
                            <ShieldIcon />
                            Change access
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              lastRow.current = p.id
                              setRemoveTarget(p)
                              setRemoveOpen(true)
                            }}
                          >
                            <Trash2Icon />
                            Remove
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent finalFocus={restoreFocus} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
          <InviteForm onCancel={() => setInviteOpen(false)} onInvite={invite} />
        </DialogContent>
      </Dialog>

      <Dialog open={accessOpen} onOpenChange={setAccessOpen}>
        <DialogContent finalFocus={restoreFocus} className="sm:max-w-md">
          <AccessForm member={accessTarget} onCancel={() => setAccessOpen(false)} onSave={saveAccess} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent finalFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removeTarget?.name ?? 'member'}?</AlertDialogTitle>
            <AlertDialogDescription>They will lose access to Fieldnote. Projects they own are not deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={confirmRemove}>
              Remove member
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
