import { useEffect, useState } from 'react'
import { ThemeToggle, ToastProvider } from '@santi020k/lumen-react'
import { invoices as seedInvoices, type Invoice } from './data'
import { Invoices } from './views/Invoices'

const darkQuery = '(prefers-color-scheme: dark)'

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices)
  const [isDark, setIsDark] = useState(() => window.matchMedia(darkQuery).matches)

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  return (
    <ToastProvider placement="bottom-right">
      <header className="app-header">
        <p className="brand">Ledger</p>
        <ThemeToggle aria-label="Dark theme" aria-pressed={isDark} onClick={() => setIsDark(d => !d)} />
      </header>
      <main className="page">
        <Invoices invoices={invoices} setInvoices={setInvoices} />
      </main>
    </ToastProvider>
  )
}
