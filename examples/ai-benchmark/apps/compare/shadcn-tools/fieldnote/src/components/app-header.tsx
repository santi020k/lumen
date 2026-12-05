import { useState } from 'react'
import { MenuIcon, MoonIcon, NotebookPenIcon, SunIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet'
import { routeHref, routes, type Route } from '@/hooks/use-hash-route'
import type { ResolvedTheme } from '@/hooks/use-theme'

interface AppHeaderProps {
  route: Route
  theme: ResolvedTheme
  onToggleTheme: () => void
}

function NavLinks({
  route,
  orientation,
  onNavigate
}: {
  route: Route
  orientation: 'horizontal' | 'vertical'
  onNavigate?: () => void
}) {
  return (
    <ul className={orientation === 'horizontal' ? 'flex items-center gap-1' : 'flex flex-col gap-1'}>
      {routes.map((item) => {
        const active = item.id === route
        return (
          <li key={item.id}>
            <Button
              variant={active ? 'secondary' : 'ghost'}
              size={orientation === 'vertical' ? 'lg' : 'default'}
              className={orientation === 'vertical' ? 'w-full justify-start' : undefined}
              nativeButton={false}
              render={
                <a
                  href={routeHref(item.id)}
                  aria-current={active ? 'page' : undefined}
                  onClick={onNavigate}
                />
              }
            >
              {item.label}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

export function AppHeader({ route, theme, onToggleTheme }: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="app-container flex h-14 items-center gap-3">
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger
            render={
              <Button variant="outline" size="icon" className="md:hidden" aria-label="Open navigation menu" />
            }
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>Fieldnote</SheetTitle>
              <SheetDescription>Go to a section of the app.</SheetDescription>
            </SheetHeader>
            <Separator />
            <nav aria-label="Primary" className="px-4">
              <NavLinks route={route} orientation="vertical" onNavigate={() => setDrawerOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>

        <a
          href={routeHref('dashboard')}
          className="flex items-center gap-2 rounded-md font-heading text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <NotebookPenIcon aria-hidden="true" className="size-4" />
          </span>
          Fieldnote
        </a>

        <nav aria-label="Primary" className="ml-4 hidden md:block">
          <NavLinks route={route} orientation="horizontal" />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </div>
    </header>
  )
}
