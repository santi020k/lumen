import { useRef, useState } from 'react'
import { MoreHorizontalIcon, ShieldIcon, UserMinusIcon, UserPlusIcon, UserSearchIcon, SearchIcon } from 'lucide-react'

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
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import type { Project } from '@/data'
import { accessLabels, type AccessLevel, type TeamMember } from '@/lib/team'
import { cn } from '@/lib/utils'
import { ChangeAccessDialog, InviteMemberDialog, type InviteValues } from '@/pages/team-dialogs'

const ALL_ROLES = 'all'

interface TeamProps {
  team: TeamMember[]
  projects: Project[]
  compact: boolean
  onInvite: (values: InviteValues) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

function actionsTriggerId(memberId: string) {
  return `member-actions-${memberId}`
}

export function Team({ team, projects, compact, onInvite, onChangeAccess, onRemove }: TeamProps) {
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteKey, setInviteKey] = useState(0)
  const [accessOpen, setAccessOpen] = useState(false)
  const [changing, setChanging] = useState<TeamMember | null>(null)
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const removeReturnIdRef = useRef<string | null>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const inviteReturnFocusRef = useRef<HTMLElement | null>(null)
  const accessReturnFocusRef = useRef<HTMLElement | null>(null)

  const ownedCounts = new Map<string, number>()
  for (const p of projects) ownedCounts.set(p.ownerId, (ownedCounts.get(p.ownerId) ?? 0) + 1)

  const roles = Array.from(new Set(team.map((m) => m.role).filter((r) => r !== ''))).sort((a, b) =>
    a.localeCompare(b)
  )
  const roleItems: Array<{ label: string; value: string }> = [
    { label: 'All roles', value: ALL_ROLES },
    ...roles.map((r) => ({ label: r, value: r }))
  ]
  // If the last member with the selected role is removed, fall back to all roles.
  const activeRole = roleFilter === ALL_ROLES || roles.includes(roleFilter) ? roleFilter : ALL_ROLES

  const normalizedQuery = query.trim().toLowerCase()
  const filtersActive = normalizedQuery !== '' || activeRole !== ALL_ROLES

  const visible = team
    .filter((m) => activeRole === ALL_ROLES || m.role === activeRole)
    .filter((m) => {
      if (normalizedQuery === '') return true
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.role.toLowerCase().includes(normalizedQuery) ||
        (m.email ? m.email.toLowerCase().includes(normalizedQuery) : false)
      )
    })

  const existingEmails = team.flatMap((m) => (m.email ? [m.email.toLowerCase()] : []))

  const clearFilters = () => {
    setQuery('')
    setRoleFilter(ALL_ROLES)
    searchRef.current?.focus()
  }

  const openInvite = (trigger: HTMLElement | null) => {
    inviteReturnFocusRef.current = trigger
    setInviteKey((k) => k + 1)
    setInviteOpen(true)
  }

  const handleInvite = (values: InviteValues) => {
    onInvite(values)
    toast.add({ title: 'Invitation sent', description: values.email, type: 'success' })
    setInviteOpen(false)
  }

  const openChangeAccess = (member: TeamMember) => {
    accessReturnFocusRef.current = document.getElementById(actionsTriggerId(member.id))
    setChanging(member)
    setAccessOpen(true)
  }

  const handleChangeAccess = (access: AccessLevel) => {
    if (!changing) return
    onChangeAccess(changing.id, access)
    toast.add({
      title: 'Access updated',
      description: `${changing.name} now has ${accessLabels[access]} access.`,
      type: 'success'
    })
    setAccessOpen(false)
  }

  const openRemove = (member: TeamMember) => {
    removeReturnIdRef.current = actionsTriggerId(member.id)
    setRemoving(member)
    setRemoveOpen(true)
  }

  const confirmRemove = () => {
    if (!removing) return
    onRemove(removing.id)
    toast.add({ title: 'Member removed', description: removing.name, type: 'success' })
    // The row (and its menu button) is gone, so focus falls back to "Invite member".
    removeReturnIdRef.current = null
    setRemoveOpen(false)
  }

  const cellPadding = compact ? 'py-1.5' : 'py-3'
  const pendingCount = team.filter((m) => m.pending).length

  return (
    <div className="page-section">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Team</h1>
          <p className="text-muted-foreground">
            {team.length} {team.length === 1 ? 'member' : 'members'}
            {pendingCount > 0 ? `, ${pendingCount} pending` : ''}.
          </p>
        </div>
        <Button ref={inviteButtonRef} onClick={(e) => openInvite(e.currentTarget)}>
          <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
          Invite member
        </Button>
      </div>

      <search className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupInput
            ref={searchRef}
            type="search"
            placeholder="Search by name or role"
            aria-label="Search members"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
        </InputGroup>
        <Select
          items={roleItems}
          value={activeRole}
          onValueChange={(value) => {
            if (typeof value === 'string') setRoleFilter(value)
          }}
        >
          <SelectTrigger aria-label="Filter by job role" className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {roleItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </search>

      <p className="sr-only" role="status">
        {visible.length} of {team.length} members shown
      </p>

      <Card size={compact ? 'sm' : 'default'} className="py-0">
        <CardContent className="px-0">
          {visible.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UserSearchIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{filtersActive ? 'No matching members' : 'No team members yet'}</EmptyTitle>
                <EmptyDescription>
                  {filtersActive
                    ? 'Nothing matches your search and role filter. Try different terms or clear the filters.'
                    : 'Invite teammates to start collaborating on projects.'}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                {filtersActive ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button onClick={(e) => openInvite(e.currentTarget)}>
                    <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
                    Invite member
                  </Button>
                )}
              </EmptyContent>
            </Empty>
          ) : (
            <Table>
              <TableCaption className="sr-only">Team members</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Member</TableHead>
                  <TableHead className="hidden sm:table-cell">Job role</TableHead>
                  <TableHead className="hidden md:table-cell">Access</TableHead>
                  <TableHead className="text-right">
                    Projects<span className="sr-only"> owned</span>
                  </TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((m) => {
                  const owned = ownedCounts.get(m.id) ?? 0
                  const roleLabel = m.role === '' ? 'Role not set' : m.role
                  return (
                    <TableRow key={m.id}>
                      <TableCell className={cn('pl-4 whitespace-normal', cellPadding)}>
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar aria-hidden="true">
                            <AvatarFallback>{m.initials}</AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="font-medium wrap-anywhere">{m.name}</span>
                              {m.pending && <Badge variant="outline">Pending</Badge>}
                            </div>
                            <span className="text-xs text-muted-foreground sm:hidden">{roleLabel}</span>
                            <span className="text-xs text-muted-foreground md:hidden">
                              {accessLabels[m.access]} access
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className={cn('hidden sm:table-cell', cellPadding)}>
                        {m.role === '' ? <span className="text-muted-foreground">{roleLabel}</span> : m.role}
                      </TableCell>
                      <TableCell className={cn('hidden md:table-cell', cellPadding)}>
                        {accessLabels[m.access]}
                      </TableCell>
                      <TableCell className={cn('text-right tabular-nums', cellPadding)}>{owned}</TableCell>
                      <TableCell className={cn('pr-4 text-right', cellPadding)}>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            id={actionsTriggerId(m.id)}
                            render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.name}`} />}
                          >
                            <MoreHorizontalIcon aria-hidden="true" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onClick={() => openChangeAccess(m)}>
                                <ShieldIcon aria-hidden="true" />
                                Change access
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem variant="destructive" onClick={() => openRemove(m)}>
                                <UserMinusIcon aria-hidden="true" />
                                Remove
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        formKey={inviteKey}
        existingEmails={existingEmails}
        onSubmit={handleInvite}
        returnFocusRef={inviteReturnFocusRef}
      />

      <ChangeAccessDialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        member={changing}
        onSubmit={handleChangeAccess}
        returnFocusRef={accessReturnFocusRef}
      />

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent
          finalFocus={() => {
            const id = removeReturnIdRef.current
            const trigger = id ? document.getElementById(id) : null
            return trigger ?? inviteButtonRef.current ?? true
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing
                ? removing.pending
                  ? `The invitation to ${removing.name} will be cancelled.`
                  : `${removing.name} will lose access to Fieldnote. Projects they own keep their current owner.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmRemove}>
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
