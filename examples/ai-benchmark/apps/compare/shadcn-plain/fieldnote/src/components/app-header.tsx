import { useEffect, useState } from 'react'
import { MenuIcon, MoonIcon, NotebookPenIcon, SunIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet'
import { usePreferences } from '@/components/preferences'
import { routes, type Route } from '@/lib/use-hash-route'

interface NavLinksProps {
  current: Route
  orientation: 'horizontal' | 'vertical'
  onNavigate?: () => void
}

function NavLinks({ current, orientation, onNavigate }: NavLinksProps) {
  return (
    <ul className={cn('flex gap-1', orientation === 'vertical' && 'flex-col')}>
      {routes.map((route) => {
        const active = route.id === current
        return (
          <li key={route.id}>
            <a
              href={route.href}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                buttonVariants({ variant: 'ghost', size: orientation === 'vertical' ? 'lg' : 'default' }),
                'text-muted-foreground hover:text-foreground',
                orientation === 'vertical' && 'w-full justify-start px-3',
                active && 'bg-muted text-foreground'
              )}
            >
              {route.label}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = usePreferences()
  const isDark = resolvedTheme === 'dark'
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Dark theme"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <MoonIcon aria-hidden="true" /> : <SunIcon aria-hidden="true" />}
    </Button>
  )
}

export function AppHeader({ route }: { route: Route }) {
  const [menuOpen, setMenuOpen] = useState(false)

  // Close the drawer if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)')
    const handleChange = () => {
      if (media.matches) setMenuOpen(false)
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="app-container flex h-14 items-center gap-2 md:gap-6">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={
              <Button variant="outline" size="icon" className="md:hidden" aria-label="Open navigation menu" />
            }
          >
            <MenuIcon aria-hidden="true" />
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader className="border-b">
              <SheetTitle className="flex items-center gap-2">
                <NotebookPenIcon className="size-4" aria-hidden="true" />
                Fieldnote
              </SheetTitle>
              <SheetDescription>Go to a section of the app.</SheetDescription>
            </SheetHeader>
            <nav aria-label="Primary" className="px-3">
              <NavLinks current={route} orientation="vertical" onNavigate={() => setMenuOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>

        <a
          href="#/dashboard"
          className="flex items-center gap-2 rounded-md text-base font-semibold tracking-tight"
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <NotebookPenIcon className="size-4" aria-hidden="true" />
          </span>
          Fieldnote
        </a>

        <nav aria-label="Primary" className="hidden md:block">
          <NavLinks current={route} orientation="horizontal" />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
