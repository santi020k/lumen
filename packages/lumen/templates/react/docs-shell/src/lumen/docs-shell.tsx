'use client'

import {
  Anchor,
  type AnchorLink,
  Breadcrumb,
  Code,
  Icon,
  PageNav,
  Prose,
  Sidebar,
  SidebarItem,
  SidebarTrigger,
  SiteFooter,
  SiteHeader,
  SkipLink,
  ThemeToggle,
  useThemeToggle
} from '@santi020k/lumen-react'
import { type ReactNode, useId } from 'react'

interface DocsLink {
  current?: boolean
  href: string
  label: string
}

interface DocsNavigationGroup {
  links: readonly DocsLink[]
  title: string
}

interface DocsBreadcrumb {
  href?: string
  label: string
}

interface DocsPageLink {
  href: string
  title: string
}

const siteLinks: readonly DocsLink[] = [
  { current: true, href: '/docs', label: 'Guides' },
  { href: '/docs/components', label: 'Components' },
  { href: '/docs/api', label: 'API' },
  { href: '/changelog', label: 'Changelog' }
]

const navigation: readonly DocsNavigationGroup[] = [
  {
    links: [
      { current: true, href: '/docs/introduction', label: 'Introduction' },
      { href: '/docs/installation', label: 'Installation' },
      { href: '/docs/theming', label: 'Theming' }
    ],
    title: 'Getting started'
  },
  {
    links: [
      { href: '/docs/components/button', label: 'Button' },
      { href: '/docs/components/dialog', label: 'Dialog' },
      { href: '/docs/components/table', label: 'Table' }
    ],
    title: 'Components'
  }
]

const breadcrumbTrail: readonly DocsBreadcrumb[] = [{ href: '/docs', label: 'Guides' }, { label: 'Getting started' }]

const pageLinks: { next: DocsPageLink; previous: DocsPageLink } = {
  next: { href: '/docs/installation', title: 'Installation' },
  previous: { href: '/docs', title: 'Guides overview' }
}

// Point these at the current page's heading ids when you render your own content.
const tableOfContents: AnchorLink[] = [
  { href: '#overview', label: 'Overview' },
  { href: '#quick-start', label: 'Quick start' }
]

const installCommand = 'pnpm add @atlas-docs/core'

const defaultDescription = 'Start here to learn how the Atlas Docs guides are organized and how to install the toolkit.'

export interface DocsShellProps {
  /** Page content. A short example article renders when it is omitted. */
  children?: ReactNode
  /** Lead paragraph of the fallback article. */
  description?: string
  /** Current page title for the breadcrumb and the fallback article heading. */
  title?: string
}

const DocsNavigation = () => (
  <nav aria-label="Documentation" className="lumen-docs-shell__navigation">
    {navigation.map(group => (
      <div className="lumen-docs-shell__group" key={group.title}>
        <h2 className="lumen-docs-shell__group-title">{group.title}</h2>
        <ul className="lumen-docs-shell__group-list">
          {group.links.map(link => (
            <li key={link.href}>
              <SidebarItem current={link.current === true} href={link.href} label={link.label} />
            </li>
          ))}
        </ul>
      </div>
    ))}
  </nav>
)

const FallbackArticle = ({ description, title }: Required<Pick<DocsShellProps, 'description' | 'title'>>) => (
  <>
    <h1>{title}</h1>
    <p className="lumen-docs-shell__lead">{description}</p>
    <h2 id="overview">Overview</h2>
    <p>
      Guides explain concepts step by step, component pages document each building block, and the API reference lists
      every option. Use the navigation to move between topics.
    </p>
    <h2 id="quick-start">Quick start</h2>
    <p>Install the toolkit with your package manager, then import its stylesheet once in your root layout.</p>
    <Code
      code={installCommand}
      codeLabel="Install command"
      copy
      label="Terminal"
      language="bash"
      recoveryLabel="Select and copy the install command"
      variant="block"
    />
  </>
)

/**
 * Documentation site frame: header, sidebar navigation, page content, outline, and footer. The
 * navigation renders once: from 48rem the sidebar sits beside the content, and below it the Browse
 * documentation trigger opens the same sidebar as a sheet that closes after a link is followed.
 */
export const DocsShell = ({ children, description = defaultDescription, title = 'Introduction' }: DocsShellProps) => {
  const id = useId()
  const navigationId = `${id}-navigation`
  const navigationTitleId = `${id}-navigation-title`
  const { theme, toggleTheme } = useThemeToggle()

  return (
    <div className="lumen-docs-shell">
      <SkipLink href="#main-content">Skip to main content</SkipLink>

      <SiteHeader
        actions={<ThemeToggle aria-pressed={theme === 'dark'} onClick={toggleTheme} />}
        brand={
          <a href="/">
            <Icon decorative name="book-open" />
            Atlas Docs
          </a>
        }
      >
        {siteLinks.map(link => (
          <a aria-current={link.current ? 'page' : undefined} href={link.href} key={link.href}>
            {link.label}
          </a>
        ))}
      </SiteHeader>

      <div className="lumen-docs-shell__body">
        <Sidebar
          aria-labelledby={navigationTitleId}
          className="lumen-docs-shell__sidebar"
          collapse="sheet"
          id={navigationId}
        >
          <div className="lumen-docs-shell__sidebar-header">
            <h2 className="lumen-docs-shell__sidebar-title" id={navigationTitleId}>
              Documentation
            </h2>
            <SidebarTrigger action="close" className="lumen-docs-shell__close" target={navigationId}>
              <Icon decorative name="x" size="sm" />
              Close
            </SidebarTrigger>
          </div>
          <DocsNavigation />
        </Sidebar>

        <div className="lumen-docs-shell__content">
          <SidebarTrigger className="lumen-docs-shell__browse" target={navigationId}>
            <Icon decorative name="panel-left" size="sm" />
            Browse documentation
          </SidebarTrigger>

          <main className="lumen-docs-shell__main" id="main-content" tabIndex={-1}>
            <Breadcrumb
              className="lumen-docs-shell__breadcrumb"
              items={[...breadcrumbTrail, { current: true, label: title }]}
            />
            <Prose className="lumen-docs-shell__prose">
              {children ?? <FallbackArticle description={description} title={title} />}
            </Prose>
            <PageNav className="lumen-docs-shell__page-nav" next={pageLinks.next} previous={pageLinks.previous} />
          </main>
        </div>

        <div className="lumen-docs-shell__toc">
          <h2 className="lumen-docs-shell__toc-title">On this page</h2>
          <Anchor className="lumen-docs-shell__toc-nav" items={tableOfContents} />
        </div>
      </div>

      <SiteFooter
        brand={
          <>
            <a className="lumen-docs-shell__footer-brand" href="/">
              Atlas Docs
            </a>
            <p>Guides, references, and release notes for teams building with Atlas.</p>
          </>
        }
        className="lumen-docs-shell__footer"
        legal={<p>© 2026 Atlas Docs</p>}
      />
    </div>
  )
}
