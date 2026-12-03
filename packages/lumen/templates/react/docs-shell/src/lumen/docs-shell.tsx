'use client'

import {
  Anchor,
  type AnchorLink,
  Breadcrumb,
  Button,
  Code,
  Icon,
  PageNav,
  Prose,
  Sheet,
  Sidebar,
  SidebarItem,
  SiteFooter,
  SiteHeader,
  SkipLink,
  ThemeToggle,
  useDialog,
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

interface DocsNavigationProps {
  heading: 'h2' | 'h3'
  /** Runs when a link is followed, so client-side routers leave the page with the sheet closed. */
  onNavigate?: (() => void) | undefined
}

const DocsNavigation = ({ heading: Heading, onNavigate }: DocsNavigationProps) => (
  <nav aria-label="Documentation" className="lumen-docs-shell__navigation">
    {navigation.map(group => (
      <div className="lumen-docs-shell__group" key={group.title}>
        <Heading className="lumen-docs-shell__group-title">{group.title}</Heading>
        <ul className="lumen-docs-shell__group-list">
          {group.links.map(link => (
            <li key={link.href}>
              <SidebarItem current={link.current === true} href={link.href} label={link.label} onClick={onNavigate} />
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

/** Documentation site frame: header, sidebar navigation, page content, outline, and footer. */
export const DocsShell = ({ children, description = defaultDescription, title = 'Introduction' }: DocsShellProps) => {
  const id = useId()
  const navigationId = `${id}-navigation`
  const navigationTitleId = `${id}-navigation-title`
  const sheet = useDialog()
  const { toggleTheme } = useThemeToggle()

  return (
    <div className="lumen-docs-shell">
      <SkipLink href="#main-content">Skip to main content</SkipLink>

      <SiteHeader
        actions={<ThemeToggle onClick={toggleTheme} />}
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
        <Sidebar className="lumen-docs-shell__sidebar">
          <DocsNavigation heading="h2" />
        </Sidebar>

        <div className="lumen-docs-shell__content">
          <Button
            {...sheet.triggerProps}
            aria-controls={navigationId}
            aria-expanded={sheet.open}
            className="lumen-docs-shell__browse"
            variant="outline"
          >
            <Icon decorative name="panel-left" size="sm" />
            Browse documentation
          </Button>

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

      <Sheet
        {...sheet.dialogProps}
        aria-labelledby={navigationTitleId}
        className="lumen-docs-shell__sheet"
        id={navigationId}
      >
        <div className="lumen-docs-shell__sheet-header">
          <h2 className="lumen-docs-shell__sheet-title" id={navigationTitleId}>
            Documentation
          </h2>
          <Button {...sheet.closeProps} className="lumen-docs-shell__close" variant="ghost">
            <Icon decorative name="x" size="sm" />
            Close
          </Button>
        </div>
        <DocsNavigation heading="h3" onNavigate={sheet.close} />
      </Sheet>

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
