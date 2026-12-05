import { useEffect, useState } from 'react'
import { App as AntApp, Button, ConfigProvider, Layout, theme } from 'antd'
import type { ThemeConfig } from 'antd'
import { invoices as seedInvoices, type Invoice } from './data'
import type { ThemeMode } from './lib'
import { Invoices } from './Invoices'
import './styles.css'

// Same Fieldnote colour overrides so text, placeholders and primary buttons meet WCAG 2.2 AA (4.5:1).
const lightTokens: ThemeConfig['token'] = {
  colorPrimary: '#0958d9',
  colorTextSecondary: '#434343',
  colorTextTertiary: '#595959',
  colorTextDescription: '#595959',
  colorTextPlaceholder: '#6b6b6b'
}
const darkTokens: ThemeConfig['token'] = {
  colorPrimary: '#69b1ff',
  colorTextLightSolid: '#000000',
  colorTextSecondary: '#d9d9d9',
  colorTextTertiary: '#a6a6a6',
  colorTextDescription: '#a6a6a6',
  colorTextPlaceholder: '#8c8c8c'
}

interface ShellProps {
  isDark: boolean
  setThemeMode: (m: ThemeMode) => void
}

function Shell({ isDark, setThemeMode }: ShellProps) {
  const { token } = theme.useToken()
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices)

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Layout.Header
        className="app-header"
        style={{ background: token.colorBgContainer, borderBottom: `1px solid ${token.colorBorderSecondary}` }}
      >
        <p className="brand">Ledger</p>
        <div className="header-actions">
          <Button aria-pressed={isDark} onClick={() => setThemeMode(isDark ? 'light' : 'dark')}>
            {isDark ? 'Light mode' : 'Dark mode'}
          </Button>
        </div>
      </Layout.Header>
      <Layout.Content id="main" tabIndex={-1}>
        <Invoices invoices={invoices} setInvoices={(fn) => setInvoices(fn)} />
      </Layout.Content>
    </Layout>
  )
}

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light')
  const isDark = themeMode === 'dark'

  useEffect(() => {
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
  }, [isDark])

  return (
    <ConfigProvider
      componentSize="medium"
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: isDark ? darkTokens : lightTokens
      }}
    >
      <AntApp>
        <Shell isDark={isDark} setThemeMode={setThemeMode} />
      </AntApp>
    </ConfigProvider>
  )
}
