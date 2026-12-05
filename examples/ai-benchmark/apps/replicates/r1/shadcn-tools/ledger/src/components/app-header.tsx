import { MoonIcon, ReceiptTextIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/theme'

export function AppHeader() {
  const { theme, toggle } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4">
        <div className="flex items-center gap-2 font-semibold">
          <ReceiptTextIcon aria-hidden="true" className="size-5" />
          <span className="text-base">Ledger</span>
        </div>
        <Button variant="outline" size="icon" className="ml-auto" aria-label={`Switch to ${next} theme`} onClick={toggle}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
      </div>
    </header>
  )
}
