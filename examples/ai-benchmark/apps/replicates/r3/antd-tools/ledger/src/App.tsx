import { useEffect, useMemo, useState } from 'react'
import { App as AntApp, ConfigProvider, Layout, Switch, Typography, theme } from 'antd'
import { invoices as seedInvoices } from './data'
import type { Invoice } from './data'
import { Invoices } from './Invoices'
import './app.css'

function Shell({
  dark,
  onToggleDark,
  children
}: {
  dark: boolean
  onToggleDark: (dark: boolean) => void
  children: React.ReactNode
}) {
  const { token } = theme.useToken()

  useEffect(() => {
    document.body.style.background = token.colorBgLayout
    document.body.style.color = token.colorText
    document.body.classList.toggle('dark-mode', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }, [token.colorBgLayout, token.colorText, dark])

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  return (
    <Layout className="app-root" style={{ background: token.colorBgLayout }}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Layout.Header
        className="app-header"
        style={{
          background: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorderSecondary}`
        }}
      >
        <Typography.Text strong style={{ fontSize: token.fontSizeLG }}>
          Ledger
        </Typography.Text>
        <span className="spacer" />
        <label className="theme-toggle">
          <Typography.Text>Dark</Typography.Text>
          <Switch checked={dark} onChange={onToggleDark} aria-label="Dark theme" />
        </label>
      </Layout.Header>
      <Layout.Content id="main" tabIndex={-1}>
        {children}
      </Layout.Content>
    </Layout>
  )
}

export function App() {
  const [dark, setDark] = useState(false)
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map(i => ({ ...i })))

  // Same tokens as Fieldnote so text and controls meet WCAG 2.2 AA in both themes.
  const config = useMemo(
    () => ({
      algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: dark
        ? {
            colorPrimary: '#5ea6ff',
            colorTextLightSolid: '#0a0a0a',
            colorError: '#ff7875',
            colorTextDescription: 'rgba(255,255,255,0.72)',
            colorTextPlaceholder: 'rgba(255,255,255,0.58)'
          }
        : {
            colorPrimary: '#0958d9',
            colorError: '#cf1322',
            colorTextDescription: 'rgba(0,0,0,0.68)',
            colorTextPlaceholder: 'rgba(0,0,0,0.56)'
          }
    }),
    [dark]
  )

  return (
    <ConfigProvider theme={config}>
      <AntApp>
        <Shell dark={dark} onToggleDark={setDark}>
          <Invoices invoices={invoices} setInvoices={setInvoices} />
        </Shell>
      </AntApp>
    </ConfigProvider>
  )
}
