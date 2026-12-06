import { useMemo, useRef, useState, type FormEvent } from 'react'
import { MoreHorizontalIcon, PlusIcon, SearchIcon, ShieldIcon, Trash2Icon, UsersIcon } from 'lucide-react'

import type { Project } from '@/data'
import {
  AlertDialog,
  AlertDialogAction,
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export interface TeamMember {
  id: string
  name: string
  role: string
  initials: string
  access: AccessLevel
  pending: boolean
}

export interface InviteInput {
  email: string
  access: AccessLevel
  message: string
}

interface TeamProps {
  members: TeamMember[]
  projects: Project[]
  onInvite: (input: InviteInput) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

const accessOptions: Array<{ value: AccessLevel; label: string; description: string }> = [
  { value: 'admin', label: 'Admin', description: 'Manage members, projects and settings.' },
  { value: 'editor', label: 'Editor', description: 'Create and edit projects.' },
  { value: 'viewer', label: 'Viewer', description: 'View projects only.' }
]

const accessLabels: Record<AccessLevel, string> = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' }

function isAccessLevel(value: unknown): value is AccessLevel {
  return value === 'admin' || value === 'editor' || value === 'viewer'
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function AccessChoice({
  value,
  onChange,
  idPrefix
}: {
  value: AccessLevel
  onChange: (v: AccessLevel) => void
  idPrefix: string
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">Access level</FieldLegend>
      <RadioGroup
        value={value}
        onValueChange={v => {
          if (isAccessLevel(v)) onChange(v)
        }}
        aria-label="Access level"
      >
        {accessOptions.map(option => (
          <Field key={option.value} orientation="horizontal">
            <RadioGroupItem value={option.value} id={`${idPrefix}-${option.value}`} />
            <FieldLabel htmlFor={`${idPrefix}-${option.value}`}>
              {option.label}
              <span className="font-normal text-muted-foreground"> – {option.description}</span>
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
    </FieldSet>
  )
}

function InviteForm({ onSubmit }: { onSubmit: (input: InviteInput) => void }) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const value = email.trim()
    let next: string | undefined
    if (!value) next = 'Email is required.'
    else if (!emailPattern.test(value)) next = 'Enter a valid email address.'
    setError(next)
    if (next) {
      requestAnimationFrame(() => {
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    onSubmit({ email: value, access, message: message.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input
            id="invite-email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'invite-email-error' : undefined}
            required
            autoComplete="off"
          />
          {error && <FieldError id="invite-email-error">{error}</FieldError>}
        </Field>
        <AccessChoice value={access} onChange={setAccess} idPrefix="invite-access" />
        <Field>
          <FieldLabel htmlFor="invite-message">Message (optional)</FieldLabel>
          <Textarea id="invite-message" rows={3} value={message} onChange={e => setMessage(e.target.value)} />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}

function AccessForm({ member, onSubmit }: { member: TeamMember; onSubmit: (access: AccessLevel) => void }) {
  const [access, setAccess] = useState<AccessLevel>(member.access)
  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        onSubmit(access)
      }}
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <AccessChoice value={access} onChange={setAccess} idPrefix="change-access" />
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">Save access</Button>
      </DialogFooter>
    </form>
  )
}

export function Team({ members, projects, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const inviteRef = useRef<HTMLButtonElement>(null)

  const ownedCount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const roleItems = useMemo(() => {
    const roles = Array.from(new Set(members.map(m => m.role).filter(r => r !== ''))).sort()
    return [{ value: 'all', label: 'All roles' }, ...roles.map(r => ({ value: r, label: r }))]
  }, [members])

  const activeRole = roleItems.some(r => r.value === role) ? role : 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members
      .filter(m => activeRole === 'all' || m.role === activeRole)
      .filter(m => !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q))
  }, [members, query, activeRole])

  const filtered = query.trim() !== '' || activeRole !== 'all'

  function clearFilters() {
    setQuery('')
    setRole('all')
  }

  return (
    <div className="flex flex-col gap-(--density-gap)">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Team</h1>
        <Button ref={inviteRef} onClick={() => setInviteOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          Invite member
        </Button>
      </div>

      <form
        role="search"
        aria-label="Filter team members"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={e => e.preventDefault()}
      >
        <Field className="sm:max-w-xs">
          <FieldLabel htmlFor="team-search">Search</FieldLabel>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="team-search"
              type="search"
              className="pl-8"
              placeholder="Name or job role"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field className="sm:w-48">
          <FieldLabel htmlFor="team-role-filter">Job role</FieldLabel>
          <Select items={roleItems} value={activeRole} onValueChange={v => setRole(typeof v === 'string' ? v : 'all')}>
            <SelectTrigger id="team-role-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {roleItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </form>

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>No members found</EmptyTitle>
            <EmptyDescription>
              {filtered ? 'Nothing matches your search and filters.' : 'There are no team members yet.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {filtered ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setInviteOpen(true)}>Invite member</Button>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead className="hidden sm:table-cell">Job role</TableHead>
                <TableHead>Access</TableHead>
                <TableHead className="text-right">Projects owned</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(m => (
                <TableRow key={m.id} className="*:py-(--cell-py)">
                  <TableCell className="max-w-0 min-w-32 whitespace-normal sm:max-w-none">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback aria-hidden="true">{m.initials}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-medium">{m.name}</div>
                        <div className="text-xs text-muted-foreground sm:hidden">{m.role || 'Pending'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{m.role || '—'}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge variant="outline">{accessLabels[m.access]}</Badge>
                      {m.pending && <Badge variant="secondary">Pending</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{ownedCount.get(m.id) ?? 0}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.name}`} />}
                      >
                        <MoreHorizontalIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => {
                              setAccessTarget(m)
                              setAccessOpen(true)
                            }}
                          >
                            <ShieldIcon />
                            Change access
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              setRemoveTarget(m)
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
        <DialogContent finalFocus={inviteRef} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>Send an invitation to join your team.</DialogDescription>
          </DialogHeader>
          <InviteForm
            onSubmit={input => {
              onInvite(input)
              toast.add({ title: 'Invitation sent', type: 'success' })
              setInviteOpen(false)
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={accessOpen} onOpenChange={setAccessOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change access</DialogTitle>
            <DialogDescription>
              {accessTarget ? `Choose what ${accessTarget.name} can do.` : 'Choose an access level.'}
            </DialogDescription>
          </DialogHeader>
          {accessTarget && (
            <AccessForm
              member={accessTarget}
              onSubmit={access => {
                onChangeAccess(accessTarget.id, access)
                toast.add({ title: 'Access updated', type: 'success' })
                setAccessOpen(false)
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget ? `${removeTarget.name} will lose access to Fieldnote.` : 'This member will lose access.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (removeTarget) {
                  onRemove(removeTarget.id)
                  toast.add({ title: 'Member removed', type: 'success' })
                }
                setRemoveOpen(false)
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
