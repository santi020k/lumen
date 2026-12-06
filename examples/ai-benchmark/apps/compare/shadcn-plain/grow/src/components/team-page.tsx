import { useMemo, useRef, useState } from 'react'
import {
  MoreHorizontalIcon,
  SearchIcon,
  SearchXIcon,
  ShieldIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersIcon
} from 'lucide-react'
import { toast } from 'sonner'
import type { Project } from '@/data'
import { cn } from '@/lib/utils'
import { accessLabels, pendingBadgeClasses, type AccessLevel, type TeamMember } from '@/lib/team-meta'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { ChangeAccessDialog } from '@/components/change-access-dialog'
import { InviteMemberDialog, type InviteValues } from '@/components/invite-member-dialog'

const allRoles = 'all'

interface TeamPageProps {
  team: TeamMember[]
  projects: Project[]
  onInvite: (values: InviteValues) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

type PendingAction = { type: 'access' | 'remove'; member: TeamMember }

export function TeamPage({ team, projects, onInvite, onChangeAccess, onRemove }: TeamPageProps) {
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(allRoles)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
  const [accessMember, setAccessMember] = useState<TeamMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [removing, setRemoving] = useState<TeamMember | null>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const accessReturnFocusRef = useRef<HTMLElement | null>(null)
  const removeTriggerRef = useRef<HTMLElement | null>(null)

  // After a removal the row's menu button is gone, so fall back to "Invite member".
  const removeFinalFocus = () => {
    const trigger = removeTriggerRef.current
    return trigger?.isConnected ? trigger : inviteButtonRef.current
  }

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)
    return counts
  }, [projects])

  const roles = useMemo(
    () => Array.from(new Set(team.map((m) => m.role).filter((role) => role !== ''))).sort((a, b) => a.localeCompare(b)),
    [team]
  )

  const roleItems = useMemo(
    () => [{ value: allRoles, label: 'All job roles' }, ...roles.map((role) => ({ value: role, label: role }))],
    [roles]
  )

  // If the last member with the selected role is removed, fall back to showing everyone.
  const activeRole = roleFilter === allRoles || roles.includes(roleFilter) ? roleFilter : allRoles

  const takenEmails = useMemo(() => new Set(team.map((m) => m.email.toLowerCase())), [team])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return team
      .filter((m) => activeRole === allRoles || m.role === activeRole)
      .filter((m) => {
        if (!q) return true
        return [m.name, m.email, m.role].some((text) => text.toLowerCase().includes(q))
      })
  }, [team, query, activeRole])

  const filtersActive = query.trim() !== '' || activeRole !== allRoles

  const clearFilters = () => {
    setQuery('')
    setRoleFilter(allRoles)
    searchRef.current?.focus()
  }

  const runRowAction = (action: PendingAction, trigger: HTMLElement | null) => {
    if (action.type === 'access') {
      accessReturnFocusRef.current = trigger
      setAccessMember(action.member)
      setAccessOpen(true)
    } else {
      removeTriggerRef.current = trigger
      setRemoving(action.member)
      setRemoveOpen(true)
    }
  }

  const handleInvite = (values: InviteValues) => {
    onInvite(values)
    setInviteOpen(false)
    toast.success('Invitation sent')
  }

  const handleChangeAccess = (access: AccessLevel) => {
    if (!accessMember) return
    onChangeAccess(accessMember.id, access)
    setAccessOpen(false)
    toast.success('Access updated')
  }

  const confirmRemove = () => {
    if (!removing) return
    onRemove(removing.id)
    setRemoveOpen(false)
    toast.success('Member removed')
  }

  return (
    <div className="page-stack">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
          <p className="text-muted-foreground">See who’s on the team, what they own and what they can access.</p>
        </div>
        <Button ref={inviteButtonRef} onClick={() => setInviteOpen(true)} size="lg" className="self-start sm:self-auto">
          <UserPlusIcon aria-hidden="true" data-icon="inline-start" />
          Invite member
        </Button>
      </div>

      <search aria-label="Filter team members" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="flex flex-col gap-2">
          <Label htmlFor="team-search">Search</Label>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchRef}
              id="team-search"
              type="search"
              placeholder="Name, email or job role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 pl-8"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label id="role-filter-label" htmlFor="role-filter">
            Job role
          </Label>
          <Select
            items={roleItems}
            value={activeRole}
            onValueChange={(value) => {
              if (typeof value === 'string') setRoleFilter(value)
            }}
          >
            <SelectTrigger id="role-filter" aria-labelledby="role-filter-label" className="h-9! w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roleItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </search>

      <p className="text-sm text-muted-foreground" aria-live="polite" aria-atomic="true">
        Showing {visible.length} of {team.length} {team.length === 1 ? 'member' : 'members'}
      </p>

      <Card className="py-0">
        {visible.length === 0 ? (
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {filtersActive ? <SearchXIcon aria-hidden="true" /> : <UsersIcon aria-hidden="true" />}
              </EmptyMedia>
              <EmptyTitle>
                <h2>{filtersActive ? 'No members match your filters' : 'No team members yet'}</h2>
              </EmptyTitle>
              <EmptyDescription>
                {filtersActive
                  ? 'Try a different search term or job role, or clear the filters to see everyone.'
                  : 'Invite your teammates to start collaborating on projects.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {filtersActive ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => setInviteOpen(true)}>
                  <UserPlusIcon aria-hidden="true" data-icon="inline-start" />
                  Invite member
                </Button>
              )}
            </EmptyContent>
          </Empty>
        ) : (
          <Table className="table-fixed md:table-auto">
            <TableCaption className="sr-only">Team members</TableCaption>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="pl-4">
                  Member
                </TableHead>
                <TableHead scope="col" className="hidden md:table-cell">
                  Job role
                </TableHead>
                <TableHead scope="col" className="hidden md:table-cell">
                  Access
                </TableHead>
                <TableHead scope="col" className="w-20 text-right whitespace-normal md:w-auto">
                  Projects owned
                </TableHead>
                <TableHead scope="col" className="w-12 pr-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  ownedCount={ownedCounts.get(member.id) ?? 0}
                  onAction={runRowAction}
                />
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        takenEmails={takenEmails}
        onSubmit={handleInvite}
        returnFocusRef={inviteButtonRef}
      />

      <ChangeAccessDialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        member={accessMember}
        onSubmit={handleChangeAccess}
        returnFocusRef={accessReturnFocusRef}
      />

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent finalFocus={removeFinalFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove “{removing?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.status === 'pending'
                ? 'Their invitation will be cancelled and the link will stop working.'
                : 'They’ll lose access to Fieldnote right away. Projects they own aren’t deleted.'}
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

interface MemberRowProps {
  member: TeamMember
  ownedCount: number
  onAction: (action: PendingAction, trigger: HTMLElement | null) => void
}

function MemberRow({ member, ownedCount, onAction }: MemberRowProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pendingRef = useRef<PendingAction | null>(null)
  const pending = member.status === 'pending'
  const roleLabel = member.role || 'No job role yet'
  const accessLabel = accessLabels[member.access]

  return (
    <TableRow>
      <TableCell className="py-3 pl-4 whitespace-normal">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar aria-hidden="true">
            <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
              {member.initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium wrap-anywhere">{member.name}</span>
              {pending && <Badge className={cn('border-transparent', pendingBadgeClasses)}>Pending</Badge>}
            </span>
            {member.email !== member.name && (
              <span className="text-xs text-muted-foreground wrap-anywhere">{member.email}</span>
            )}
            <span className="text-xs text-muted-foreground md:hidden">
              {roleLabel} · {accessLabel} access
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell className={cn('hidden py-3 md:table-cell', !member.role && 'text-muted-foreground')}>
        {roleLabel}
      </TableCell>
      <TableCell className="hidden py-3 md:table-cell">
        <Badge variant="outline">{accessLabel}</Badge>
      </TableCell>
      <TableCell className="py-3 text-right tabular-nums">{ownedCount}</TableCell>
      <TableCell className="py-3 pr-4 text-right">
        <DropdownMenu
          onOpenChangeComplete={(open) => {
            const action = pendingRef.current
            if (!open && action) {
              pendingRef.current = null
              onAction(action, triggerRef.current)
            }
          }}
        >
          <DropdownMenuTrigger
            render={
              <Button ref={triggerRef} variant="ghost" size="icon" aria-label={`Actions for ${member.name}`} />
            }
          >
            <MoreHorizontalIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => (pendingRef.current = { type: 'access', member })}>
              <ShieldIcon aria-hidden="true" />
              Change access
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => (pendingRef.current = { type: 'remove', member })}
            >
              <UserMinusIcon aria-hidden="true" />
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  )
}
