import { useState } from 'react'
import { MenuIcon, MoonIcon, NotebookPenIcon, SunIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { type Route, routeHref, routeLabels, routes } from '@/hooks/use-hash-route'
import type { ResolvedTheme } from '@/hooks/use-theme'

interface AppHeaderProps {
  route: Route
  theme: ResolvedTheme
  onToggleTheme: () => void
}

function NavLinks({ route, onNavigate, stacked }: { route: Route; onNavigate?: () => void; stacked?: boolean }) {
  return (
    <ul className={stacked ? 'flex flex-col gap-1' : 'flex items-center gap-1'}>
      {routes.map((item) => {
        const current = item === route

        return (
          <li key={item}>
            <Button
              nativeButton={false}
              render={<a href={routeHref(item)} />}
              variant={current ? 'secondary' : 'ghost'}
              aria-current={current ? 'page' : undefined}
              className={stacked ? 'w-full justify-start' : undefined}
              onClick={onNavigate}
            >
              {routeLabels[item]}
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
      <div className="app-container flex h-14 items-center gap-2">
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger
            render={<Button variant="ghost" size="icon" className="md:hidden" />}
            aria-label="Open navigation menu"
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <SheetHeader>
              <SheetTitle>Fieldnote</SheetTitle>
              <SheetDescription>Jump to a section.</SheetDescription>
            </SheetHeader>
            <nav aria-label="Primary" className="px-4">
              <NavLinks route={route} stacked onNavigate={() => setDrawerOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>

        <Button
          variant="ghost"
          nativeButton={false}
          render={<a href={routeHref('dashboard')} />}
          className="font-heading text-base font-semibold"
        >
          <NotebookPenIcon aria-hidden="true" data-icon="inline-start" />
          Fieldnote
        </Button>

        <nav aria-label="Primary" className="ml-6 hidden md:block">
          <NavLinks route={route} />
        </nav>

        <div className="ml-auto flex items-center gap-1">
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
