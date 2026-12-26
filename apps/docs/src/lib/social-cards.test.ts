import type { AuditedPage } from '@santi020k/og/audit'
import { expect, test } from 'vitest'

import { getSocialCardAlt, getSocialCardMetadata } from './social-cards'

const page = (pathname: string, title = 'Button for SwiftUI - Lumen UI'): AuditedPage => ({
  alternates: [],
  canonical: `https://lumen.santi020k.com${pathname}`,
  description: 'Build an accessible button with native usage and API guidance.',
  file: 'index.html',
  indexable: true,
  route: `${pathname}/`,
  schemaTypes: ['WebPage'],
  title
})

test('uses canonical routes and final descriptions while keeping branding out of card headings', () => {
  const metadata = getSocialCardMetadata(page('/docs/apple/components/button'))

  expect(metadata.pathname).toBe('/docs/apple/components/button')
  expect(metadata.title).toBe('Button for SwiftUI - Lumen UI')
  expect(metadata.cardTitle).toBe('Button for SwiftUI')
  expect(metadata.badge).toBe('SwiftUI')
  expect(metadata.description).toBe(page('/').description)
  expect(metadata.cardDescription).toBe(metadata.description)
  expect(metadata.alt).toContain('SwiftUI')
})

test('drops a description lead-in that repeats the card heading but keeps the page description', () => {
  const description = 'Timer for SwiftUI: Display countdowns and elapsed time. Examples and API reference.'
  const metadata = getSocialCardMetadata({
    ...page('/docs/apple/components/timer', 'Timer for SwiftUI - Lumen UI'),
    description
  })

  expect(metadata.cardDescription).toBe('Display countdowns and elapsed time. Examples and API reference.')
  expect(metadata.description).toBe(description)
})

test('drops a lead-in that names the start of a longer heading', () => {
  const metadata = getSocialCardMetadata({
    ...page('/docs/components/site-header', 'Site Header Component for Astro & React - Lumen UI'),
    description: 'Site header: Builds a public website header with responsive navigation.'
  })

  expect(metadata.cardDescription).toBe('Builds a public website header with responsive navigation.')
})

test.each([
  ['a lead-in that is not the heading', 'Button for SwiftUI', 'Accessible by default: Build a native button.'],
  ['a lead-in that ends inside a heading word', 'Tabs for SwiftUI', 'Tab: Switch between related panels.'],
  ['a colon without a following space', 'Button for SwiftUI', 'Button for SwiftUI:Run native actions.'],
  ['a lead-in with nothing after it', 'Button for SwiftUI', 'Button for SwiftUI: '],
  ['no lead-in', 'Button for SwiftUI', 'Build an accessible button with native usage and API guidance.']
])('keeps the full card description for %s', (_case, heading, description) => {
  const metadata = getSocialCardMetadata({
    ...page('/docs/apple/components/button', `${heading} - Lumen UI`),
    description
  })

  expect(metadata.cardDescription).toBe(description)
})

test('uses concise homepage artwork copy without changing canonical page metadata', () => {
  const home = page('/', 'Lumen UI - Accessible Components for AI Coding Agents')
  const metadata = getSocialCardMetadata(home)

  expect(metadata.title).toBe(home.title)
  expect(metadata.description).toBe(home.description)
  expect(metadata.cardTitle).toBe('A shared language. Every interface.')
  expect(metadata.cardDescription).toBe('Accessible components, shared themes, and tools for building with AI.')
  expect(metadata.alt).toContain(metadata.cardTitle)
  expect(metadata.visual).toBe('home')
})

test.each([
  ['/', 'Lumen UI - Accessible Components for AI Coding Agents'],
  ['/docs/apple/components/button', 'Button for SwiftUI - Lumen UI'],
  ['/templates/saas-admin', 'SaaS Admin — Lumen templates']
])('shares artwork alt text between the layout and manifest for %s', (pathname, title) => {
  const metadata = getSocialCardMetadata(page(pathname, title))

  expect(getSocialCardAlt(pathname, title)).toBe(metadata.alt)
  expect(getSocialCardAlt(pathname, title)).toContain(metadata.cardTitle)
  expect(getSocialCardAlt(pathname, title)).toContain(metadata.badge)
})

test('selects section visuals for chart and agent guides and labels each native platform', () => {
  expect(getSocialCardMetadata(page('/docs/web/data-visualization/data')).eyebrow).toBe('Charts & reporting')
  expect(getSocialCardMetadata(page('/docs/mcp/reference')).eyebrow).toBe('AI & developer tools')
  expect(getSocialCardMetadata(page('/docs/android/components/button')).badge).toBe('Android / Compose')
  expect(getSocialCardMetadata(page('/docs/react-native/components/button')).badge).toBe('React Native')
  expect(getSocialCardMetadata(page('/docs/frameworks/dioxus')).badge).toBe('Dioxus / Rust')
  expect(getSocialCardMetadata(page('/docs/frameworks/gpui')).badge).toBe('GPUI / Rust')
  expect(getSocialCardMetadata(page('/docs/frameworks/tauri')).badge).toBe('Tauri / Rust')
  expect(getSocialCardMetadata(page('/docs/frameworks/react')).badge).toBe('Web frameworks')
  expect(getSocialCardMetadata(page('/blog/what-makes-a-ui-primitive')).badge).toBe('Blog')
  expect(getSocialCardMetadata(page('/blog')).badge).toBe('Blog')
  expect(getSocialCardMetadata(page('/templates/saas-admin', 'SaaS Admin — Lumen templates')).cardTitle).toBe(
    'SaaS Admin'
  )
})

test.each([
  ['/docs/components', 'components'],
  ['/docs/apple/components/button', 'components'],
  ['/docs/android/components/line-chart', 'charts'],
  ['/docs/components/box-plot', 'charts'],
  ['/docs/components/calendar-heatmap', 'charts'],
  ['/docs/react-native/demos/sparkline', 'charts'],
  ['/docs/web/reporting', 'charts'],
  ['/docs/web/data-visualization/native', 'charts'],
  ['/docs/web/themes', 'themes'],
  ['/docs/theme-packs', 'themes'],
  ['/docs/theme-playground', 'themes'],
  ['/docs/dots', 'themes'],
  ['/docs/fonts', 'themes'],
  ['/docs/palettes', 'themes'],
  ['/docs/classic', 'themes'],
  ['/docs/apple/components/theme', 'themes'],
  ['/docs/mcp/reference', 'ai'],
  ['/docs/ai-skill', 'ai'],
  ['/docs/migrations/v5-to-v6', 'docs'],
  ['/docs/migrations/v6-to-v7', 'docs'],
  ['/docs/whats-new/v7', 'docs'],
  ['/docs/frameworks/dioxus', 'docs']
])('selects the appropriate visual for %s', (pathname, visual) => {
  expect(getSocialCardMetadata(page(pathname)).visual).toBe(visual)
})

test.each(['/docs/mcp-tools', '/docs/airports', '/docs/palettes-guide', '/blog/reporting', '/docs/components-extra'])(
  'does not infer a visual from partial route names in %s',
  pathname => {
    expect(getSocialCardMetadata(page(pathname)).visual).toBe('docs')
  }
)

test('matches badges at route boundaries and supports trailing slashes', () => {
  expect(getSocialCardMetadata(page('/blogger')).badge).toBe('Community & resources')
  expect(getSocialCardMetadata(page('/docs/android-extra')).badge).toBe('Documentation')
  expect(getSocialCardMetadata(page('/docs/frameworks/dioxus-extra')).badge).toBe('Web frameworks')
  expect(getSocialCardMetadata(page('/docs/components/line-chart/')).visual).toBe('charts')
  expect(getSocialCardMetadata(page('/docs/apple/')).badge).toBe('SwiftUI')
})

test('fails generation when a public page has incomplete metadata', () => {
  expect(() => getSocialCardMetadata({ ...page('/docs'), description: '' })).toThrow('Missing social-card metadata')
  expect(() => getSocialCardMetadata({ ...page('/docs'), title: '' })).toThrow('Missing social-card metadata')
  expect(() => getSocialCardMetadata({ ...page('/docs'), description: '  ' })).toThrow('Missing social-card metadata')
  expect(() => getSocialCardMetadata({ ...page('/docs'), title: '  ' })).toThrow('Missing social-card metadata')
  const missingCanonical = page('/docs')

  delete missingCanonical.canonical

  expect(() => getSocialCardMetadata(missingCanonical)).toThrow('Missing social-card metadata')
})
