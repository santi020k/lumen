import { MoonIcon, ReceiptTextIcon, SunIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { ResolvedTheme } from '@/hooks/use-theme'

interface AppHeaderProps {
  theme: ResolvedTheme
  onToggleTheme: () => void
}

export function AppHeader({ theme, onToggleTheme }: AppHeaderProps) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="app-container flex h-14 items-center gap-3">
        <p className="flex items-center gap-2 font-heading text-base font-semibold">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ReceiptTextIcon aria-hidden="true" className="size-4" />
          </span>
          Ledger
        </p>

        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
          >
            {theme === 'dark' ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </header>
  )
}
