import { useMemo, useRef, useState } from 'react'
import { MoreHorizontalIcon, SearchIcon, ShieldIcon, UserMinusIcon, UserPlusIcon, UsersIcon } from 'lucide-react'

import { ChangeAccessDialog } from '@/components/change-access-dialog'
import { type InviteInput, InviteMemberDialog } from '@/components/invite-member-dialog'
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Project } from '@/data'
import { useDensity } from '@/hooks/use-density'
import { type AccessLevel, accessLabels, type TeamMember } from '@/lib/team'
import { cn } from '@/lib/utils'

const ALL_ROLES = 'all'

interface TeamPageProps {
  team: readonly TeamMember[]
  projects: readonly Project[]
  onInvite: (input: InviteInput) => void
  onChangeAccess: (id: string, access: AccessLevel) => void
  onRemove: (id: string) => void
}

function MemberBadges({ member }: { member: TeamMember }) {
  return (
    <>
      <Badge variant="secondary">{accessLabels[member.access]}</Badge>
      {member.status === 'pending' && <Badge variant="outline">Pending</Badge>}
    </>
  )
}

export function TeamPage({ team, projects, onInvite, onChangeAccess, onRemove }: TeamPageProps) {
  const density = useDensity()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [target, setTarget] = useState<TeamMember | null>(null)

  const inviteButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const actionTriggers = useRef(new Map<string, HTMLButtonElement>())

  const ownedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const project of projects) counts.set(project.ownerId, (counts.get(project.ownerId) ?? 0) + 1)

    return counts
  }, [projects])

  const roleItems = useMemo(() => {
    const roles = [...new Set(team.flatMap((member) => (member.role ? [member.role] : [])))].sort((a, b) =>
      a.localeCompare(b)
    )

    return [{ label: 'All roles', value: ALL_ROLES }, ...roles.map((role) => ({ label: role, value: role }))]
  }, [team])

  // A role can disappear when its last member is removed; fall back to "All roles".
  const activeRole = roleItems.some((item) => item.value === roleFilter) ? roleFilter : ALL_ROLES

  const existingEmails = useMemo(
    () => new Set(team.flatMap((member) => (member.email ? [member.email.toLowerCase()] : []))),
    [team]
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return team
      .filter((member) => activeRole === ALL_ROLES || member.role === activeRole)
      .filter((member) => {
        if (!needle) return true

        return [member.name, member.role ?? '', member.email ?? ''].some((text) => text.toLowerCase().includes(needle))
      })
  }, [team, query, activeRole])

  const filtersActive = query.trim() !== '' || activeRole !== ALL_ROLES
  const cellPadding = density === 'compact' ? 'py-1.5' : 'py-3'

  // The row (and its actions button) may be gone after a removal, so fall back to "Invite member".
  function resolveReturnFocus(): HTMLElement | null {
    const element = returnFocusRef.current

    return element?.isConnected ? element : inviteButtonRef.current
  }

  function openInvite() {
    returnFocusRef.current = inviteButtonRef.current
    setInviteOpen(true)
  }

  function openChangeAccess(member: TeamMember) {
    returnFocusRef.current = actionTriggers.current.get(member.id) ?? inviteButtonRef.current
    setTarget(member)
    setAccessOpen(true)
  }

  function openRemove(member: TeamMember) {
    returnFocusRef.current = actionTriggers.current.get(member.id) ?? inviteButtonRef.current
    setTarget(member)
    setRemoveOpen(true)
  }

  function handleInvite(input: InviteInput) {
    onInvite(input)
    setInviteOpen(false)
  }

  function handleChangeAccess(access: AccessLevel) {
    if (!target) return
    onChangeAccess(target.id, access)
    setAccessOpen(false)
  }

  function confirmRemove() {
    if (!target) return
    onRemove(target.id)
    setRemoveOpen(false)
  }

  function clearFilters() {
    setQuery('')
    setRoleFilter(ALL_ROLES)
    searchRef.current?.focus()
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Team</h1>
          <p className="text-sm text-muted-foreground">See who’s on the team, invite people and manage access.</p>
        </div>
        <Button ref={inviteButtonRef} onClick={openInvite} aria-haspopup="dialog">
          <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
          Invite member
        </Button>
      </div>

      <search className="toolbar" data-columns="2" aria-label="Filter members">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            ref={searchRef}
            type="search"
            aria-label="Search members"
            placeholder="Search by name, role or email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>

        <Select
          items={roleItems}
          value={activeRole}
          onValueChange={(value) => {
            if (value) setRoleFilter(value)
          }}
        >
          <SelectTrigger aria-label="Filter by job role" className="w-full">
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

      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {visible.length} of {team.length} {team.length === 1 ? 'member' : 'members'}
      </p>

      {visible.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{filtersActive ? 'No matching members' : 'No members yet'}</EmptyTitle>
              <EmptyDescription>
                {filtersActive
                  ? 'Nothing matches your search and role filter. Try different terms or clear the filters.'
                  : 'Invite your teammates to start collaborating on projects.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {filtersActive ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openInvite} aria-haspopup="dialog">
                  <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
                  Invite member
                </Button>
              )}
            </EmptyContent>
          </Empty>
        </Card>
      ) : (
        <Card className="py-0">
          <Table>
            <caption className="sr-only">Team members</caption>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead className="hidden sm:table-cell">Job role</TableHead>
                <TableHead className="hidden md:table-cell">Access</TableHead>
                <TableHead className="text-right">
                  <span className="sm:hidden">Projects</span>
                  <span className="hidden sm:inline">Projects owned</span>
                </TableHead>
                <TableHead className="pr-4 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((member) => {
                const owned = ownedCounts.get(member.id) ?? 0

                return (
                  <TableRow key={member.id}>
                    <TableCell className={cn('pl-4 whitespace-normal', cellPadding)}>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar aria-hidden="true">
                          <AvatarFallback>{member.initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="font-medium wrap-anywhere">{member.name}</span>
                          <span className="text-xs text-muted-foreground sm:hidden">{member.role ?? 'Role not set'}</span>
                          <span className="flex flex-wrap gap-1 md:hidden">
                            <MemberBadges member={member} />
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className={cn('hidden sm:table-cell', cellPadding)}>
                      {member.role ?? <span className="text-muted-foreground">Not set</span>}
                    </TableCell>
                    <TableCell className={cn('hidden md:table-cell', cellPadding)}>
                      <span className="flex flex-wrap gap-1">
                        <MemberBadges member={member} />
                      </span>
                    </TableCell>
                    <TableCell className={cn('text-right tabular-nums', cellPadding)}>{owned}</TableCell>
                    <TableCell className={cn('pr-4 text-right', cellPadding)}>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          ref={(element: HTMLButtonElement | null) => {
                            if (element) actionTriggers.current.set(member.id, element)
                            else actionTriggers.current.delete(member.id)
                          }}
                          render={<Button variant="ghost" size="icon-sm" />}
                          aria-label={`Actions for ${member.name}`}
                        >
                          <MoreHorizontalIcon aria-hidden="true" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => openChangeAccess(member)}>
                              <ShieldIcon aria-hidden="true" />
                              Change access
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuItem variant="destructive" onClick={() => openRemove(member)}>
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
        </Card>
      )}

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        existingEmails={existingEmails}
        onSubmit={handleInvite}
        finalFocus={resolveReturnFocus}
      />

      <ChangeAccessDialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        member={target}
        onSubmit={handleChangeAccess}
        finalFocus={resolveReturnFocus}
      />

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent finalFocus={resolveReturnFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {target?.name ?? 'member'}?</AlertDialogTitle>
            <AlertDialogDescription>
              {target?.status === 'pending'
                ? 'Their invitation will be cancelled. You can invite them again later.'
                : 'They’ll lose access to Fieldnote. You can invite them again later.'}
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
