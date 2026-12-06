import type { ResolvedTheme } from '../types'
import { Icon } from './Icon'
import './AppHeader.css'

interface AppHeaderProps {
  theme: ResolvedTheme
  onToggleTheme: () => void
}

export function AppHeader({ theme, onToggleTheme }: AppHeaderProps) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <p className="brand">
          <span className="brand__mark" aria-hidden="true">
            <Icon name="logo" size={18} />
          </span>
          Ledger
        </p>

        <div className="header-actions">
          <button
            type="button"
            className="icon-button icon-button--bordered"
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
            onClick={onToggleTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>
  )
}
