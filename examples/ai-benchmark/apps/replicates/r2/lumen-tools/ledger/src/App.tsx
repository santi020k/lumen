import { useEffect, useState } from 'react'
import { ThemeToggle } from '@santi020k/lumen-react'
import { invoices as seedInvoices, type Invoice } from './data'
import { Invoices } from './Invoices'
import { Summary } from './Summary'

const darkQuery = '(prefers-color-scheme: dark)'

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => [...seedInvoices])
  const [dark, setDark] = useState(() => window.matchMedia(darkQuery).matches)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <>
      <header className="shell-header">
        <h1 className="brand">Ledger</h1>
        <div className="header-actions">
          <ThemeToggle aria-label="Dark theme" aria-pressed={dark} onClick={() => setDark(!dark)} />
        </div>
      </header>

      <main className="page">
        <Summary invoices={invoices} />
        <Invoices invoices={invoices} setInvoices={update => setInvoices(update)} />
      </main>
    </>
  )
}
