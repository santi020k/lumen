import { describe, expect, test as it } from 'vitest'

import {
  getCurrentDocsContextLink,
  getDocsContextLinks,
  isDocsContextLinkCurrent,
  sharedDocumentationLinks
} from './docs-context-navigation'
import { getDocsPlatform } from './platforms'

describe('documentation context navigation', () => {
  it('makes the wearable guide discoverable from shared, Apple, and Android navigation', () => {
    expect(getDocsPlatform('/docs/wearables')).toBeUndefined()
    expect(sharedDocumentationLinks.some(link => link.href === '/docs/wearables')).toBe(true)

    for (const platform of [undefined, 'apple', 'android'] as const) {
      expect(getCurrentDocsContextLink(getDocsContextLinks(platform), '/docs/wearables')?.label).toBe(
        'Watch and wearables'
      )
    }
    expect(getDocsContextLinks('react-native').some(link => link.href === '/docs/wearables')).toBe(false)
  })

  it('makes fonts discoverable globally and within shared foundations', () => {
    expect(getDocsPlatform('/docs/fonts')).toBe('foundations')
    expect(sharedDocumentationLinks.some(link => link.href === '/docs/fonts')).toBe(true)

    for (const platform of [undefined, 'foundations'] as const) {
      expect(getCurrentDocsContextLink(getDocsContextLinks(platform), '/docs/fonts')?.label).toBe(
        'Fonts and typography'
      )
    }
  })

  it('links the Tailwind guide from web documentation', () => {
    expect(getCurrentDocsContextLink(getDocsContextLinks('web'), '/docs/web/tailwind')?.label).toBe('Tailwind CSS')
  })

  it('links the Dioxus guide beside the other web framework guides', () => {
    const links = getDocsContextLinks('web')
    const labels = links.map(link => link.label)

    expect(getCurrentDocsContextLink(links, '/docs/frameworks/dioxus')?.label).toBe('Dioxus')
    expect(labels.indexOf('Dioxus')).toBe(labels.indexOf('Elements') + 1)
    expect(getCurrentDocsContextLink(links, '/docs/frameworks/gpui')?.label).toBe('GPUI')
    expect(labels.indexOf('GPUI')).toBe(labels.indexOf('Dioxus') + 1)
    expect(getCurrentDocsContextLink(links, '/docs/frameworks/tauri')?.label).toBe('Tauri v2')
    expect(labels.indexOf('Tauri v2')).toBe(labels.indexOf('GPUI') + 1)
  })

  it('marks the migration collection current on every version guide', () => {
    const links = getDocsContextLinks(undefined)

    const routes = [
      '/docs/migrations',
      '/docs/migrations/v1-to-v2',
      '/docs/migrations/v2-to-v3',
      '/docs/migrations/v3-to-v4',
      '/docs/migrations/v4-to-v5',
      '/docs/migrations/v5-to-v6',
      '/docs/migrations/v6-to-v7'
    ]

    for (const route of routes) {
      expect(getCurrentDocsContextLink(links, route)?.label).toBe('Migration guides')
    }
  })

  it.each(['/docs/whats-new', '/docs/whats-new/v7'])('keeps release highlights active on %s', route => {
    expect(getCurrentDocsContextLink(getDocsContextLinks(undefined), route)?.label).toBe('Release highlights')
    expect(sharedDocumentationLinks.some(link => link.href === '/docs/whats-new')).toBe(true)
  })

  it('links the Lumen Classic guide from shared documentation', () => {
    expect(getCurrentDocsContextLink(getDocsContextLinks(undefined), '/docs/classic')?.label).toBe('Lumen Classic')
    expect(sharedDocumentationLinks.some(link => link.href === '/docs/classic')).toBe(true)
  })

  it('gives every platform a focused overview and deeper navigation', () => {
    for (const platform of ['web', 'react-native', 'apple', 'android', 'foundations'] as const) {
      const links = getDocsContextLinks(platform)

      expect(links[0]?.label).toBe('Overview')
      expect(links.length).toBeGreaterThan(3)
    }
  })

  it('keeps the project overview and shared foundations visible as global documentation', () => {
    expect(sharedDocumentationLinks.slice(0, 2)).toEqual([
      { href: '/docs', label: 'Project overview' },
      { href: '/docs/foundations', label: 'Shared foundations' }
    ])

    expect(getDocsContextLinks(undefined).slice(0, 2)).toEqual([
      { href: '/docs', label: 'Project overview', match: 'exact' },
      { href: '/docs/foundations', label: 'Foundations', match: 'prefix' }
    ])
  })

  it('keeps component detail routes within their platform section', () => {
    const webComponents = getDocsContextLinks('web').find(link => link.label === 'Components')
    const appleComponents = getDocsContextLinks('apple').find(link => link.label === 'Components')

    expect(webComponents && isDocsContextLinkCurrent(webComponents, '/docs/components/button')).toBe(true)
    expect(appleComponents && isDocsContextLinkCurrent(appleComponents, '/docs/apple/components/button')).toBe(true)
  })

  it('links every platform to its dedicated playground route', () => {
    for (const platform of ['web', 'react-native', 'apple', 'android'] as const) {
      const playground = getDocsContextLinks(platform).find(link => link.label === 'Playground')

      expect(playground?.href).toBe(`/docs/${platform}/playground`)
    }
  })

  it('does not mark anchor destinations as the current page', () => {
    const install = getDocsContextLinks('react-native').find(link => link.label === 'Install')

    expect(install && isDocsContextLinkCurrent(install, '/docs/react-native')).toBe(false)
  })

  it('links React Native to its native hook reference', () => {
    const hooks = getDocsContextLinks('react-native').find(link => link.label === 'Hooks')

    expect(hooks?.href).toBe('/docs/react-native/hooks')
    expect(hooks && isDocsContextLinkCurrent(hooks, '/docs/react-native/hooks')).toBe(true)
    expect(getDocsContextLinks('apple').some(link => link.label === 'Hooks')).toBe(false)
  })
})

describe('current documentation destination', () => {
  it.each([
    ['', 'Overview'],
    ['#tokens-in-use', 'Color roles'],
    ['#composition-in-use', 'Composition'],
    ['#installation', 'Use the tokens'],
    ['#components', 'Coverage'],
    ['#component%73', 'Coverage'],
    ['#principles', 'Principles'],
    ['#unknown', 'Overview'],
    ['#%', 'Overview']
  ])('selects exactly one foundations destination for %s', (hash, label) => {
    expect(getCurrentDocsContextLink(getDocsContextLinks('foundations'), '/docs/foundations/', hash)?.label).toBe(label)
  })

  it('selects dedicated native guides without leaking their state into component pages', () => {
    const links = getDocsContextLinks('apple')

    expect(getCurrentDocsContextLink(links, '/docs/apple/installation')?.label).toBe('Install')
    expect(getCurrentDocsContextLink(links, '/docs/apple/theming')?.label).toBe('Theme')
    expect(getCurrentDocsContextLink(links, '/docs/apple/components/button', '#theme')?.label).toBe('Components')
  })

  it('preserves prefix sections for child routes and rejects partial path matches', () => {
    const links = getDocsContextLinks('web')

    expect(getCurrentDocsContextLink(links, '/docs/components/button', '#api')?.label).toBe('Components')
    expect(getCurrentDocsContextLink(links, '/docs/components-extra', '#api')).toBeUndefined()
  })
})
