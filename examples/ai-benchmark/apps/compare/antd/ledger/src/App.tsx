import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App as AntApp, Button, ConfigProvider, Layout, Switch, Typography } from 'antd'
import { clients, invoices as seedInvoices } from './data'
import type { Invoice } from './data'
import { PageHeader } from './components/common'
import { InvoiceFormModal } from './components/InvoiceFormModal'
import { InvoicesTable } from './components/InvoicesTable'
import { LogoMark, PlusIcon } from './components/Icons'
import { SummaryTiles } from './components/SummaryTiles'
import { useSystemPrefersDark } from './hooks'
import { nextInvoiceNumber } from './lib/format'
import { buildTheme } from './theme'
import './styles.css'

interface ShellProps {
  isDark: boolean
  onDarkChange: (dark: boolean) => void
}

function Shell({ isDark, onDarkChange }: ShellProps) {
  const { message } = AntApp.useApp()
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((invoice) => ({ ...invoice })))
  const [modalOpen, setModalOpen] = useState(false)
  // Bumped on every open so the dialog's form remounts with fresh initial values.
  const [formSession, setFormSession] = useState(0)
  const newButtonRef = useRef<HTMLButtonElement>(null)

  const nextNumber = useMemo(() => nextInvoiceNumber(invoices), [invoices])

  const openCreate = useCallback(() => {
    setFormSession((value) => value + 1)
    setModalOpen(true)
  }, [])

  const handleSubmit = (invoice: Invoice) => {
    setInvoices((list) => [invoice, ...list])
    setModalOpen(false)
    message.success('Invoice created')
  }

  const skipToContent = () => {
    document.getElementById('main-content')?.focus()
  }

  return (
    <Layout className="lg-layout">
      <Layout.Header className="lg-header">
        <Button className="lg-skip-link" onClick={skipToContent}>
          Skip to main content
        </Button>
        <div className="lg-header-inner">
          <div className="lg-brand">
            <Typography.Text className="lg-brand-mark" aria-hidden="true">
              <LogoMark />
            </Typography.Text>
            <Typography.Text strong className="lg-brand-name">
              Ledger
            </Typography.Text>
          </div>
          <div className="lg-header-actions">
            <Typography.Text className="lg-theme-label" aria-hidden="true">
              Dark mode
            </Typography.Text>
            <Switch aria-label="Dark mode" checked={isDark} onChange={onDarkChange} />
          </div>
        </div>
      </Layout.Header>

      <Layout.Content id="main-content" className="lg-main" tabIndex={-1}>
        <div className="lg-container">
          <PageHeader
            title="Invoices"
            description="Track what you have billed, what is still owed and what has been paid."
            extra={
              <Button ref={newButtonRef} type="primary" icon={<PlusIcon />} onClick={openCreate} aria-haspopup="dialog">
                New invoice
              </Button>
            }
          />
          <SummaryTiles invoices={invoices} />
          <InvoicesTable invoices={invoices} clients={clients} onCreate={openCreate} />
        </div>
      </Layout.Content>

      <Layout.Footer className="lg-footer">
        <Typography.Text type="secondary">Ledger · data is kept in memory for this session only</Typography.Text>
      </Layout.Footer>

      <InvoiceFormModal
        key={formSession}
        open={modalOpen}
        clients={clients}
        nextNumber={nextNumber}
        onCancel={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        afterClose={() => newButtonRef.current?.focus()}
      />
    </Layout>
  )
}

export function App() {
  const systemDark = useSystemPrefersDark()
  const [darkOverride, setDarkOverride] = useState<boolean | null>(null)
  const isDark = darkOverride ?? systemDark
  const themeConfig = useMemo(() => buildTheme(isDark), [isDark])

  useEffect(() => {
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  return (
    <ConfigProvider theme={themeConfig}>
      <AntApp>
        <Shell isDark={isDark} onDarkChange={setDarkOverride} />
      </AntApp>
    </ConfigProvider>
  )
}
