import { useRef, useState, type FormEvent } from 'react'
import { MoreHorizontalIcon, SearchIcon, ShieldIcon, Trash2Icon, UserPlusIcon, UsersIcon } from 'lucide-react'

import { members, type Project } from '@/data'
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
import { Card } from '@/components/ui/card'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { PageHeading, stackGap } from '@/components/page-heading'

export type Access = 'admin' | 'editor' | 'viewer'

export interface TeamMember {
  id: string
  name: string
  role: string
  initials: string
  access: Access
  pending: boolean
}

const accessLabels: Record<Access, string> = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' }
const accessItems = (['admin', 'editor', 'viewer'] as const).map(value => ({ value, label: accessLabels[value] }))

function isAccess(value: unknown): value is Access {
  return value === 'admin' || value === 'editor' || value === 'viewer'
}

export const seedTeam: TeamMember[] = members.map((m, i) => ({
  ...m,
  access: i === 0 ? 'admin' : 'editor',
  pending: false
}))

const roleFilterItems = [
  { value: 'all', label: 'All roles' },
  ...[...new Set(members.map(m => m.role))].sort().map(r => ({ value: r, label: r }))
]

const cellPadding = 'py-3 in-data-[density=compact]:py-1'
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

let nextId = 100

function AccessSelect({ id, value, onChange }: { id: string; value: Access; onChange: (v: Access) => void }) {
  return (
    <Select
      items={accessItems}
      value={value}
      onValueChange={v => {
        if (isAccess(v)) onChange(v)
      }}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {accessItems.map(item => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function InviteForm({ onSubmit }: { onSubmit: (email: string, access: Access) => void }) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()
  const emailRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = email.trim()
    const next = !value
      ? 'Enter an email address.'
      : !emailPattern.test(value)
        ? 'Enter a valid email address.'
        : undefined
    setError(next)
    if (next) return emailRef.current?.focus()
    onSubmit(value, access)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input
            id="invite-email"
            ref={emailRef}
            type="email"
            autoComplete="off"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            aria-required="true"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'invite-email-error' : undefined}
          />
          {error && <FieldError id="invite-email-error">{error}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-access">Access level</FieldLabel>
          <AccessSelect id="invite-access" value={access} onChange={setAccess} />
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-message">Message (optional)</FieldLabel>
          <Textarea id="invite-message" rows={3} value={message} onChange={e => setMessage(e.target.value)} />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}

function AccessForm({ member, onSubmit }: { member: TeamMember; onSubmit: (access: Access) => void }) {
  const [access, setAccess] = useState<Access>(member.access)
  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        onSubmit(access)
      }}
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="change-access">Access level</FieldLabel>
          <AccessSelect id="change-access" value={access} onChange={setAccess} />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Save access</Button>
      </DialogFooter>
    </form>
  )
}

interface Props {
  projects: Project[]
  team: TeamMember[]
  onChange: (team: TeamMember[]) => void
}

export function TeamPage({ projects, team, onChange }: Props) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)

  const restoreFocus = useRef<HTMLElement | null>(null)
  const inviteButton = useRef<HTMLButtonElement>(null)

  const ownedCount = (id: string) => projects.filter(p => p.ownerId === id).length

  const needle = query.trim().toLowerCase()
  const visible = team
    .filter(m => role === 'all' || m.role === role)
    .filter(m => !needle || m.name.toLowerCase().includes(needle) || m.role.toLowerCase().includes(needle))
  const filtered = query !== '' || role !== 'all'

  function invite(email: string, access: Access) {
    nextId += 1
    const initials = email.slice(0, 2).toUpperCase()
    onChange([...team, { id: `t${nextId}`, name: email, role: '', initials, access, pending: true }])
    toast.add({ title: 'Invitation sent', type: 'success' })
    setInviteOpen(false)
  }

  function changeAccess(access: Access) {
    if (!accessTarget) return
    onChange(team.map(m => (m.id === accessTarget.id ? { ...m, access } : m)))
    toast.add({ title: 'Access updated', type: 'success' })
    setAccessOpen(false)
  }

  function remove() {
    if (!removeTarget) return
    onChange(team.filter(m => m.id !== removeTarget.id))
    // The row's menu button is about to disappear, so hand focus to a stable control.
    restoreFocus.current = inviteButton.current
    toast.add({ title: 'Member removed', type: 'success' })
    setRemoveOpen(false)
  }

  return (
    <div className={stackGap}>
      <PageHeading
        title="Team"
        description="See who is on the team and what they own."
        actions={
          <Button
            ref={inviteButton}
            onClick={() => {
              restoreFocus.current = inviteButton.current
              setInviteOpen(true)
            }}
          >
            <UserPlusIcon data-icon="inline-start" />
            Invite member
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem]">
        <Field>
          <FieldLabel htmlFor="team-search">Search members</FieldLabel>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="team-search"
              type="search"
              placeholder="Name or role"
              className="pl-8"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="team-role-filter">Job role</FieldLabel>
          <Select items={roleFilterItems} value={role} onValueChange={v => v && setRole(v)}>
            <SelectTrigger id="team-role-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {roleFilterItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <p className="text-muted-foreground" role="status" aria-live="polite">
        Showing {visible.length} of {team.length} members
      </p>

      {visible.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No members found</EmptyTitle>
            <EmptyDescription>
              {filtered ? 'Nothing matches your search and filters.' : 'Invite someone to get started.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {filtered && (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('')
                  setRole('all')
                }}
              >
                Clear filters
              </Button>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Member</TableHead>
                <TableHead className="hidden sm:table-cell">Job role</TableHead>
                <TableHead>Projects owned</TableHead>
                <TableHead className="w-12 pr-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(m => (
                <TableRow key={m.id}>
                  <TableCell className={`${cellPadding} pl-4 whitespace-normal`}>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback aria-hidden="true">{m.initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex min-w-0 flex-col">
                        <span className="flex flex-wrap items-center gap-2 font-medium">
                          <span className="break-all">{m.name}</span>
                          {m.pending && <Badge variant="secondary">Pending</Badge>}
                        </span>
                        <span className="text-muted-foreground sm:hidden">{m.role || 'Role not set'}</span>
                        <span className="text-muted-foreground">{accessLabels[m.access]} access</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className={`${cellPadding} hidden sm:table-cell`}>{m.role || '—'}</TableCell>
                  <TableCell className={`${cellPadding} tabular-nums`}>{ownedCount(m.id)}</TableCell>
                  <TableCell className={`${cellPadding} pr-4`}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${m.name}`}
                            onClick={e => {
                              restoreFocus.current = e.currentTarget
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
        </Card>
      )}

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent finalFocus={restoreFocus} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>Send an invitation by email. They appear as pending until they accept.</DialogDescription>
          </DialogHeader>
          <InviteForm onSubmit={invite} />
        </DialogContent>
      </Dialog>

      <Dialog open={accessOpen} onOpenChange={setAccessOpen}>
        <DialogContent finalFocus={restoreFocus}>
          <DialogHeader>
            <DialogTitle>Change access</DialogTitle>
            <DialogDescription>Choose what {accessTarget?.name ?? 'this member'} can do in Fieldnote.</DialogDescription>
          </DialogHeader>
          {accessTarget && <AccessForm key={accessTarget.id} member={accessTarget} onSubmit={changeAccess} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent finalFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removeTarget?.name ?? 'member'}?</AlertDialogTitle>
            <AlertDialogDescription>They lose access to Fieldnote. Projects they own stay in place.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
