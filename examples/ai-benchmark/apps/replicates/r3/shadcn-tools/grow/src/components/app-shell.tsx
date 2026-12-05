import { useState, type ReactNode } from 'react'
import { MenuIcon, MoonIcon, NotebookPenIcon, SunIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { usePrefs } from '@/lib/prefs'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'

export const routes: Array<{ id: Route; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' }
]

const linkClass =
  'rounded-lg px-3 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground'

function NavLinks({ route, onSelect, className }: { route: Route; onSelect?: () => void; className?: string }) {
  return (
    <ul className={cn('flex gap-1', className)}>
      {routes.map(item => (
        <li key={item.id}>
          <a
            href={`#/${item.id}`}
            className={cn(linkClass, 'block')}
            aria-current={route === item.id ? 'page' : undefined}
            onClick={onSelect}
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { resolvedTheme, setTheme } = usePrefs()
  const dark = resolvedTheme === 'dark'

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={<Button variant="outline" size="icon" className="md:hidden" aria-label="Open navigation menu" />}
            >
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader>
                <SheetTitle>Navigation</SheetTitle>
                <SheetDescription>Go to another section of Fieldnote.</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile primary" className="px-4">
                <NavLinks route={route} onSelect={() => setMenuOpen(false)} className="flex-col" />
              </nav>
            </SheetContent>
          </Sheet>

          <a
            href="#/dashboard"
            className="flex items-center gap-2 rounded-lg px-1 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <NotebookPenIcon aria-hidden="true" className="size-5" />
            Fieldnote
          </a>

          <nav aria-label="Primary" className="ml-4 hidden md:block">
            <NavLinks route={route} />
          </nav>

          <Button
            variant="outline"
            size="icon"
            className="ml-auto"
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </header>
      <main className="page flex-1">{children}</main>
    </div>
  )
}
