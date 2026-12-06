import { useEffect, useRef, useState } from 'react'
import { Button, Drawer, Layout, Menu, Switch, Typography, theme } from 'antd'
import { pages, useMediaQuery } from './lib'
import type { Density, Page } from './lib'

interface ShellProps {
  page: Page
  onNavigate: (page: Page) => void
  dark: boolean
  onToggleDark: (dark: boolean) => void
  density: Density
  children: React.ReactNode
}

const items = pages.map(p => ({ key: p.key, label: p.label }))

const isPage = (key: string): key is Page => pages.some(p => p.key === key)

export function Shell({ page, onNavigate, dark, onToggleDark, density, children }: ShellProps) {
  const { token } = theme.useToken()
  const narrow = useMediaQuery('(max-width: 767.98px)')
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement | HTMLAnchorElement>(null)

  // If the viewport grows while the drawer is open, close it.
  useEffect(() => {
    if (!narrow) setOpen(false)
  }, [narrow])

  useEffect(() => {
    document.body.style.background = token.colorBgLayout
    document.body.style.color = token.colorText
    document.body.classList.toggle('dark-mode', dark)
  }, [token.colorBgLayout, token.colorText, dark])

  useEffect(() => {
    document.title = `${pages.find(p => p.key === page)?.label ?? 'Fieldnote'} · Fieldnote`
  }, [page])

  const select = (key: string) => {
    if (isPage(key)) onNavigate(key)
    setOpen(false)
  }

  return (
    <Layout className="app-root" data-density={density} style={{ background: token.colorBgLayout }}>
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
        {narrow && (
          <Button
            ref={menuButton}
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            Menu
          </Button>
        )}
        <Typography.Text strong style={{ fontSize: token.fontSizeLG }}>
          Fieldnote
        </Typography.Text>
        {narrow ? (
          <span className="spacer" />
        ) : (
          <nav aria-label="Primary">
            <Menu
              mode="horizontal"
              items={items}
              selectedKeys={[page]}
              onClick={({ key }) => select(key)}
              style={{ borderBottom: 'none', background: 'transparent', minWidth: 0 }}
            />
          </nav>
        )}
        <label className="theme-toggle">
          <Typography.Text>Dark</Typography.Text>
          <Switch checked={dark} onChange={onToggleDark} aria-label="Dark theme" />
        </label>
      </Layout.Header>

      <Drawer
        title="Navigation"
        placement="left"
        size={280}
        open={open && narrow}
        onClose={() => setOpen(false)}
        keyboard
        focusable={{ trap: true, focusTriggerAfterClose: true }}
        destroyOnHidden
        afterOpenChange={isOpen => {
          if (!isOpen) menuButton.current?.focus()
        }}
      >
        <nav aria-label="Primary">
          <Menu
            mode="inline"
            items={items}
            selectedKeys={[page]}
            onClick={({ key }) => select(key)}
            style={{ borderInlineEnd: 'none' }}
          />
        </nav>
      </Drawer>

      <Layout.Content id="main" tabIndex={-1}>
        {children}
      </Layout.Content>
    </Layout>
  )
}
