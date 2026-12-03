'use client'

import {
  AppHeader,
  Avatar,
  Button,
  Empty,
  Icon,
  Illustration,
  PageHeader,
  SearchField,
  Sheet,
  Sidebar,
  SidebarItem,
  SkipLink,
  useDialog
} from '@santi020k/lumen-react'
import { type ReactNode, useId } from 'react'

interface NavigationItem {
  badge?: number
  current?: boolean
  href: string
  icon: string
  label: string
}

// One list feeds the sidebar and the small-screen sheet. Point each href at your own routes.
const navigation: readonly NavigationItem[] = [
  { current: true, href: '#overview', icon: 'layout-dashboard', label: 'Overview' },
  { badge: 12, href: '#projects', icon: 'folder-kanban', label: 'Projects' },
  { href: '#reports', icon: 'chart-column', label: 'Reports' },
  { href: '#team', icon: 'users', label: 'Team' },
  { href: '#settings', icon: 'settings', label: 'Settings' }
]

const account = { initials: 'RC', name: 'Riley Chen', role: 'Workspace admin' }

export interface DashboardShellProps {
  /** Page actions beside the title. Defaults to a "New project" button. */
  actions?: ReactNode
  /** Page content. Without it, the shell shows an example empty state. */
  children?: ReactNode
  /** Supporting sentence under the page title. */
  description?: string
  /** Short context label above the page title. */
  eyebrow?: string
  /** Page title, shown in the header bar and the page header. */
  title?: string
}

const Brand = () => (
  <p className="lumen-dashboard-shell__brand">
    <span aria-hidden="true" className="lumen-dashboard-shell__mark">
      A
    </span>
    Atlas
  </p>
)

const AccountSummary = () => (
  <div className="lumen-dashboard-shell__account">
    <Avatar aria-hidden="true" fallback={account.initials} />
    <span className="lumen-dashboard-shell__account-text">
      <strong>{account.name}</strong>
      <small>{account.role}</small>
    </span>
  </div>
)

/** `onNavigate` closes the sheet after a link is chosen, which client-side routers need. */
const WorkspaceNavigation = ({ onNavigate }: { onNavigate?: () => void }) => (
  <nav aria-label="Workspace" className="lumen-dashboard-shell__nav">
    {navigation.map(({ icon, ...item }) => (
      <SidebarItem {...item} icon={<Icon name={icon} />} key={item.href} onClick={onNavigate} />
    ))}
  </nav>
)

export const DashboardShell = ({
  actions,
  children,
  description = 'Projects, reports, and team activity across your workspace.',
  eyebrow = 'Atlas workspace',
  title = 'Overview'
}: DashboardShellProps) => {
  const id = useId()
  const sheetId = `${id}-navigation`
  const sheet = useDialog()

  return (
    <div className="lumen-dashboard-shell">
      <SkipLink href="#main-content">Skip to main content</SkipLink>

      <Sidebar className="lumen-dashboard-shell__sidebar">
        <Brand />
        <WorkspaceNavigation />
        <AccountSummary />
      </Sidebar>

      <div className="lumen-dashboard-shell__frame">
        <AppHeader
          actions={
            <>
              <SearchField aria-label="Search" className="lumen-dashboard-shell__search" placeholder="Search" />
              {/* Connect this button to your account menu. */}
              <Button
                aria-label="Account"
                className="lumen-dashboard-shell__account-button"
                size="icon"
                variant="ghost"
              >
                <Avatar aria-hidden="true" fallback={account.initials} />
              </Button>
            </>
          }
          className="lumen-dashboard-shell__header"
          leading={
            <Button
              {...sheet.triggerProps}
              aria-controls={sheetId}
              aria-label="Open navigation"
              className="lumen-dashboard-shell__menu"
              size="icon"
              variant="ghost"
            >
              <Icon name="menu" />
            </Button>
          }
          sticky
        >
          <p>{title}</p>
        </AppHeader>

        <main className="lumen-dashboard-shell__main" id="main-content" tabIndex={-1}>
          <PageHeader
            actions={
              actions ?? (
                <Button>
                  <Icon name="plus" size="sm" />
                  New project
                </Button>
              )
            }
            description={description}
            eyebrow={eyebrow}
            title={title}
          />
          {children ?? (
            <Empty className="lumen-dashboard-shell__empty">
              <Illustration size="sm" variant="empty" />
              <h2>Nothing here yet</h2>
              <p>Overview fills in as your team creates projects and shares reports.</p>
              <Button size="sm" variant="outline">
                <Icon name="user-plus" size="sm" />
                Invite your team
              </Button>
            </Empty>
          )}
        </main>
      </div>

      <Sheet
        {...sheet.dialogProps}
        aria-label="Workspace navigation"
        className="lumen-dashboard-shell__sheet"
        id={sheetId}
      >
        <div className="lumen-dashboard-shell__sheet-body">
          <div className="lumen-dashboard-shell__sheet-header">
            <Brand />
            <Button
              {...sheet.closeProps}
              aria-label="Close navigation"
              className="lumen-dashboard-shell__close"
              size="icon"
              variant="ghost"
            >
              <Icon name="x" />
            </Button>
          </div>
          <SearchField aria-label="Search" className="lumen-dashboard-shell__sheet-search" placeholder="Search" />
          <WorkspaceNavigation onNavigate={sheet.close} />
          <AccountSummary />
        </div>
      </Sheet>
    </div>
  )
}
