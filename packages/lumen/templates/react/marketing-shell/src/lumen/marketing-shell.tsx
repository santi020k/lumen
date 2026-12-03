import {
  BackToTop,
  ButtonLink,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Hero,
  Icon,
  type IconProps,
  RevealGroup,
  SectionHeader,
  SiteFooter,
  SiteHeader,
  SkipLink
} from '@santi020k/lumen-react'
import type { ReactNode } from 'react'

interface MarketingLink {
  current?: boolean
  href: string
  label: string
}

interface MarketingFeature {
  description: string
  icon: NonNullable<IconProps['name']>
  title: string
}

interface MarketingFooterGroup {
  links: readonly MarketingLink[]
  title: string
}

const headerLinks: readonly MarketingLink[] = [
  { current: true, href: '/product', label: 'Product' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/customers', label: 'Customers' },
  { href: '/blog', label: 'Blog' }
]

const featureCards: readonly MarketingFeature[] = [
  {
    description: 'Turn ideas, feedback, and requests into a roadmap the whole company can follow.',
    icon: 'layers',
    title: 'Plan in one place'
  },
  {
    description: 'Route reviews, approvals, and updates to the right people without chasing anyone.',
    icon: 'workflow',
    title: 'Automate the handoffs'
  },
  {
    description: 'Follow delivery health and outcomes with live reports that keep themselves current.',
    icon: 'chart-line',
    title: 'See progress clearly'
  }
]

const footerGroups: readonly MarketingFooterGroup[] = [
  {
    links: [
      { href: '/features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/integrations', label: 'Integrations' },
      { href: '/changelog', label: 'Changelog' }
    ],
    title: 'Product'
  },
  {
    links: [
      { href: '/about', label: 'About' },
      { href: '/customers', label: 'Customers' },
      { href: '/careers', label: 'Careers' },
      { href: '/contact', label: 'Contact' }
    ],
    title: 'Company'
  },
  {
    links: [
      { href: '/blog', label: 'Blog' },
      { href: '/guides', label: 'Guides' },
      { href: '/help', label: 'Help center' },
      { href: '/status', label: 'Status' }
    ],
    title: 'Resources'
  }
]

const defaultTitle = 'Plan, build, and launch with your whole team'

const defaultDescription =
  'Atlas brings roadmaps, feedback, and releases into one calm workspace, so every team knows what ships next.'

// Read once at module load so rendering stays pure.
const copyrightYear = new Date().getFullYear()

export interface MarketingShellProps {
  /** Page content. Without it, the shell renders an example landing page. */
  children?: ReactNode
  /** Supporting sentence under the example hero title. */
  description?: string
  /** Example hero title, shown when the page passes no content. */
  title?: string
}

interface ExampleLandingProps {
  description: string
  title: string
}

const ExampleLanding = ({ description, title }: ExampleLandingProps) => (
  <>
    <Container className="lumen-marketing-shell__hero">
      <Hero
        actions={
          <>
            <ButtonLink href="/get-started">Get started</ButtonLink>
            <ButtonLink href="#features" variant="secondary">
              See how it works
            </ButtonLink>
          </>
        }
        description={description}
        eyebrow="Built for growing teams"
        layout="centered"
        title={title}
      />
    </Container>

    <Container as="section" className="lumen-marketing-shell__section" id="features">
      <SectionHeader
        description="Replace scattered documents and status meetings with one shared view of the work."
        eyebrow="Why Atlas"
        title="Everything your team needs to move together"
      />
      <RevealGroup className="lumen-marketing-shell__features">
        {featureCards.map(feature => (
          <Card className="lumen-marketing-shell__feature" key={feature.title}>
            <Icon className="lumen-marketing-shell__feature-icon" decorative name={feature.icon} size="xl" />
            <CardHeader>
              <CardTitle as="h3">{feature.title}</CardTitle>
              <CardDescription as="p">{feature.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </RevealGroup>
    </Container>

    <Container as="section" className="lumen-marketing-shell__section">
      <Card density="spacious" variant="muted">
        <SectionHeader
          actions={
            <>
              <ButtonLink href="/get-started">Get started</ButtonLink>
              <ButtonLink href="/contact" variant="secondary">
                Talk to sales
              </ButtonLink>
            </>
          }
          description="Start free in minutes, or talk with our team about a rollout plan for your organization."
          title="Ready to see Atlas in action?"
        />
      </Card>
    </Container>
  </>
)

/**
 * Public website frame for marketing pages. Import marketing-shell.css once in your layout. The
 * render touches no browser globals, so it works with server rendering and static export.
 */
export const MarketingShell = ({
  children,
  description = defaultDescription,
  title = defaultTitle
}: MarketingShellProps) => (
  <div className="lumen-marketing-shell">
    <SkipLink href="#main-content">Skip to main content</SkipLink>

    <SiteHeader
      actions={
        <>
          <ButtonLink href="/sign-in" variant="ghost">
            Sign in
          </ButtonLink>
          <ButtonLink href="/get-started">Get started</ButtonLink>
        </>
      }
      brand={<a href="/">Atlas</a>}
      className="lumen-marketing-shell__header"
      menuLabel="Menu"
      navLabel="Main"
    >
      {headerLinks.map(link => (
        <a aria-current={link.current ? 'page' : undefined} href={link.href} key={link.href}>
          {link.label}
        </a>
      ))}
    </SiteHeader>

    <main className="lumen-marketing-shell__main" id="main-content" tabIndex={-1}>
      {children ?? <ExampleLanding description={description} title={title} />}
    </main>

    <SiteFooter
      brand={
        <>
          <strong>Atlas</strong>
          <p>The shared workspace for teams that plan, build, and launch together.</p>
        </>
      }
      className="lumen-marketing-shell__footer"
      legal={<p>© {copyrightYear} Atlas, Inc. All rights reserved.</p>}
      navLabel="Footer"
    >
      {footerGroups.map(group => (
        <div data-slot="site-footer-group" key={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map(link => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </SiteFooter>

    <BackToTop className="lumen-marketing-shell__back-to-top" focusTarget="#main-content" revealAfter={480}>
      <Icon decorative name="arrow-up" size="sm" />
      Back to top
    </BackToTop>
  </div>
)
