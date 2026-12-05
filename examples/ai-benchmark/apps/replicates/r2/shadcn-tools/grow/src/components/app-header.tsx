import { useRef, useState } from 'react'
import { MenuIcon, MoonIcon, NotebookPenIcon, SunIcon } from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { usePreferences } from '@/lib/preferences'

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'

export const pages: { id: Page; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' }
]

function NavLinks({
  page,
  onNavigate,
  orientation
}: {
  page: Page
  onNavigate?: () => void
  orientation: 'row' | 'column'
}) {
  return (
    <ul className={cn('flex gap-1', orientation === 'column' ? 'flex-col' : 'items-center')}>
      {pages.map(item => (
        <li key={item.id}>
          <a
            href={`#/${item.id}`}
            aria-current={page === item.id ? 'page' : undefined}
            onClick={onNavigate}
            className={cn(
              buttonVariants({ variant: page === item.id ? 'secondary' : 'ghost', size: 'lg' }),
              orientation === 'column' && 'w-full justify-start',
              page === item.id && 'font-semibold'
            )}
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function AppHeader({ page }: { page: Page }) {
  const { resolvedTheme, setTheme } = usePreferences()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4">
        <Button
          ref={menuButton}
          variant="outline"
          size="icon"
          className="md:hidden"
          aria-label="Open navigation menu"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <MenuIcon />
        </Button>

        <a href="#/dashboard" className="flex items-center gap-2 rounded-md font-heading text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <NotebookPenIcon className="size-4" aria-hidden="true" />
          </span>
          Fieldnote
        </a>

        <nav aria-label="Primary" className="ml-4 hidden md:block">
          <NavLinks page={page} orientation="row" />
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

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" finalFocus={menuButton} className="md:hidden">
          <SheetHeader>
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Go to another section of Fieldnote.</SheetDescription>
          </SheetHeader>
          <nav aria-label="Mobile" className="px-4">
            <NavLinks page={page} orientation="column" onNavigate={() => setMenuOpen(false)} />
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  )
}
