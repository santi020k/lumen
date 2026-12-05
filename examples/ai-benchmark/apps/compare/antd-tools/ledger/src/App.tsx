import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App as AntApp, ConfigProvider, Layout, Switch, Typography } from 'antd'
import { clients, invoices as seedInvoices, type Invoice } from './data'
import { buildTheme, type ResolvedTheme } from './theme'
import { Invoices } from './pages/Invoices'
import './styles.css'

function prefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function App() {
  const [mode, setMode] = useState<ResolvedTheme>(() => (prefersDark() ? 'dark' : 'light'))
  const themeConfig = useMemo(() => buildTheme(mode), [mode])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = mode
    root.style.colorScheme = mode
  }, [mode])

  return (
    <ConfigProvider theme={themeConfig}>
      <AntApp>
        <Shell mode={mode} onModeChange={setMode} />
      </AntApp>
    </ConfigProvider>
  )
}

interface ShellProps {
  mode: ResolvedTheme
  onModeChange: (mode: ResolvedTheme) => void
}

function Shell({ mode, onModeChange }: ShellProps) {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((inv) => ({ ...inv })))
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  const handleCreate = useCallback((invoice: Invoice) => {
    setInvoices((prev) => [invoice, ...prev])
  }, [])

  return (
    <Layout className="app-layout">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to main content
      </a>
      <Layout.Header className="app-header">
        <Typography.Text strong className="brand">
          <span aria-hidden="true" className="brand-mark">◆</span>
          Ledger
        </Typography.Text>
        <div className="theme-toggle">
          <label htmlFor="theme-toggle">
            <Typography.Text>Dark mode</Typography.Text>
          </label>
          <Switch
            id="theme-toggle"
            checked={mode === 'dark'}
            onChange={(checked) => onModeChange(checked ? 'dark' : 'light')}
          />
        </div>
      </Layout.Header>

      <Layout.Content>
        <main id="main" ref={mainRef} tabIndex={-1} className="app-main">
          <Invoices invoices={invoices} clients={clients} onCreate={handleCreate} />
        </main>
      </Layout.Content>
      <Layout.Footer className="app-footer">
        <Typography.Text type="secondary">Ledger · data is kept in memory for this session</Typography.Text>
      </Layout.Footer>
    </Layout>
  )
}
