import { useState, type ReactNode } from 'react'
import { LayoutDashboardIcon, FolderKanbanIcon, MenuIcon, MoonIcon, NotebookPenIcon, SettingsIcon, SunIcon, UsersIcon } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { usePreferences } from '@/lib/preferences'
import { cn } from '@/lib/utils'

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'

const navItems: { page: Page; label: string; icon: LucideIcon }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
  { page: 'projects', label: 'Projects', icon: FolderKanbanIcon },
  { page: 'team', label: 'Team', icon: UsersIcon },
  { page: 'settings', label: 'Settings', icon: SettingsIcon }
]

interface AppShellProps {
  page: Page
  onNavigate: (page: Page) => void
  children: ReactNode
}

export function AppShell({ page, onNavigate, children }: AppShellProps) {
  const { resolvedTheme, setTheme, density } = usePreferences()
  const [menuOpen, setMenuOpen] = useState(false)
  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger render={<Button variant="outline" size="icon" className="md:hidden" aria-label="Open navigation menu" />}>
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Fieldnote</SheetTitle>
                <SheetDescription>Navigate to a section</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile" className="flex flex-col gap-1 px-2">
                {navItems.map(({ page: target, label, icon: Icon }) => (
                  <Button
                    key={target}
                    variant={page === target ? 'secondary' : 'ghost'}
                    className="justify-start"
                    aria-current={page === target ? 'page' : undefined}
                    onClick={() => {
                      onNavigate(target)
                      setMenuOpen(false)
                    }}
                  >
                    <Icon data-icon="inline-start" />
                    {label}
                  </Button>
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2 font-semibold">
            <NotebookPenIcon aria-hidden="true" className="size-5" />
            <span className="text-base">Fieldnote</span>
          </div>

          <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 md:flex">
            {navItems.map(({ page: target, label }) => (
              <Button
                key={target}
                variant={page === target ? 'secondary' : 'ghost'}
                aria-current={page === target ? 'page' : undefined}
                onClick={() => onNavigate(target)}
              >
                {label}
              </Button>
            ))}
          </nav>

          <Button
            variant="outline"
            size="icon"
            className="ml-auto"
            aria-label={`Switch to ${nextTheme} theme`}
            onClick={() => setTheme(nextTheme)}
          >
            {resolvedTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        data-density={density}
        className={cn(
          'mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 outline-none',
          density === 'compact' ? 'gap-3 py-4' : 'gap-6 py-8'
        )}
      >
        {children}
      </main>
    </div>
  )
}
