import { satteri } from '@astrojs/markdown-satteri'
import { describe, expect, test as it } from 'vitest'

import {
  heroDocumentTitles,
  repositoryMarkdown,
  repositoryMarkdownLinks,
  resolveRepositoryLink
} from './repository-markdown'

describe('Markdown table navigation', () => {
  it('labels keyboard scroll regions per document and preserves migration links', async () => {
    const renderer = await repositoryMarkdown.createRenderer({ syntaxHighlight: false })
    const table = '| Guide |\n| --- |\n| [Upgrade](../migrating-v6-to-v7.md) |'
    const source = `## Packages\n\n${table}\n\n${table}`
    const options = { fileURL: new URL('file:///repo/docs/releases/v7.0.0.md') }
    const { code } = await renderer.render(source, options)

    expect(code).toContain('class="table-scroll"')
    expect(code).toContain('tabindex="0"')
    expect(code).toContain('role="region"')
    expect(code).toContain('aria-label="Packages (table)"')
    expect(code).toContain('aria-label="Packages (table 2)"')
    expect(code).toContain('href="/docs/migrations/v6-to-v7"')
    expect((await renderer.render(source, options)).code).toEqual(code)
  })
})

describe('repository document links', () => {
  it.each([
    ['migrating-v1-to-v2.md', '/docs/migrations/v1-to-v2'],
    ['migrating-v2-to-v3.md', '/docs/migrations/v2-to-v3'],
    ['migrating-v4-to-v5.md#review-apply-and-verify', '/docs/migrations/v4-to-v5#review-apply-and-verify'],
    [
      'migrating-v5-to-v6.md#keep-the-lumen-5-look-with-classic',
      '/docs/migrations/v5-to-v6#keep-the-lumen-5-look-with-classic'
    ],
    ['lumen-classic.md', '/docs/classic'],
    [
      'migrating-v3-to-v4.md#content-flow-and-layout-spacing',
      '/docs/migrations/v3-to-v4#content-flow-and-layout-spacing'
    ],
    [
      '../registry/lumen-6-contract.json',
      'https://github.com/santi020k/lumen/blob/main/registry/lumen-6-contract.json'
    ],
    ['native-patterns.md', 'https://github.com/santi020k/lumen/blob/main/docs/native-patterns.md'],
    ['#upgrade', '#upgrade'],
    ['/docs/web', '/docs/web'],
    ['https://example.com', 'https://example.com']
  ])('resolves %s to %s', (href, expected) => {
    expect(resolveRepositoryLink(href)).toBe(expected)
  })

  it('resolves links relative to the v7 release notes and migration guide', async () => {
    const renderer = await satteri({ mdastPlugins: [repositoryMarkdownLinks] }).createRenderer({
      syntaxHighlight: false
    })
    const release = await renderer.render(
      '[Guide](../migrating-v6-to-v7.md#react-native-icons) and [contract][v7].\n\n[v7]: ../../registry/lumen-7-contract.json',
      { fileURL: new URL('file:///repo/docs/releases/v7.0.0.md') }
    )
    expect(release.code).toContain('href="/docs/migrations/v6-to-v7#react-native-icons"')
    expect(release.code).toContain('href="/registry/lumen-7-contract.json"')
    const guide = await renderer.render('[Notes](releases/v7.0.0.md?view=all#translated-routes-and-navigation)', {
      fileURL: new URL('file:///repo/docs/migrating-v6-to-v7.md')
    })
    expect(guide.code).toContain('href="/docs/whats-new/v7?view=all#translated-routes-and-navigation"')
    expect(
      resolveRepositoryLink('../form-recipes.md#sign-in-codes-and-provider-slots', '/docs/releases/v7.0.0.md')
    ).toBe('https://github.com/santi020k/lumen/blob/main/docs/form-recipes.md#sign-in-codes-and-provider-slots')
  })

  it('rewrites inline and reference links only in the imported repository documents', async () => {
    const renderer = await satteri({ mdastPlugins: [repositoryMarkdownLinks] }).createRenderer({
      syntaxHighlight: false
    })
    const source = '[Next](migrating-v2-to-v3.md) and [contract][v4].\n\n[v4]: ../registry/lumen-6-contract.json'
    const unrelated = await renderer.render(source, { fileURL: new URL('file:///repo/docs/ai-usage.md') })
    const migration = await renderer.render(source, { fileURL: new URL('file:///repo/docs/migrating-v3-to-v4.md') })

    const theme = await renderer.render('[Download](../apps/docs/public/examples/themes/harbor.css)', {
      fileURL: new URL('file:///repo/docs/community-web-themes.md')
    })
    expect(theme.code).toContain('href="/examples/themes/harbor.css"')

    const firstUpgrade = await renderer.render(source, { fileURL: new URL('file:///repo/docs/migrating-v1-to-v2.md') })

    const fifthUpgrade = await renderer.render('[Guide](migrating-v4-to-v5.md) and [CSS](selective-installation.md)', {
      fileURL: new URL('file:///repo/docs/migrating-v4-to-v5.md')
    })

    expect(fifthUpgrade.code).toContain('href="/docs/migrations/v4-to-v5"')
    expect(fifthUpgrade.code).toContain(
      'href="https://github.com/santi020k/lumen/blob/main/docs/selective-installation.md"'
    )
    const sixthUpgrade = await renderer.render('[Release](releases/v6.0.0.md) and [previous](migrating-v4-to-v5.md)', {
      fileURL: new URL('file:///repo/docs/migrating-v5-to-v6.md')
    })

    expect(sixthUpgrade.code).toContain('href="https://github.com/santi020k/lumen/blob/main/docs/releases/v6.0.0.md"')
    expect(sixthUpgrade.code).toContain('href="/docs/migrations/v4-to-v5"')
    expect(firstUpgrade.code).toContain('href="/docs/migrations/v2-to-v3"')
    expect(unrelated.code).toContain('href="migrating-v2-to-v3.md"')
    expect(migration.code).toContain('href="/docs/migrations/v2-to-v3"')
    expect(migration.code).toContain(
      'href="https://github.com/santi020k/lumen/blob/main/registry/lumen-6-contract.json"'
    )
  })
})

describe('hero document titles', () => {
  it('demotes the title only in documents shown under a page hero', async () => {
    const renderer = await satteri({ mdastPlugins: [heroDocumentTitles] }).createRenderer({ syntaxHighlight: false })
    const source = '# Lumen Classic\n\n## When to choose Classic'
    const classic = await renderer.render(source, { fileURL: new URL('file:///repo/docs/lumen-classic.md') })
    const migration = await renderer.render(source, { fileURL: new URL('file:///repo/docs/migrating-v5-to-v6.md') })

    expect(classic.code).not.toContain('<h1')
    expect(classic.code).toMatch(/<h2[^>]*>Lumen Classic<\/h2>/u)
    expect(classic.code).toMatch(/<h2[^>]*>When to choose Classic<\/h2>/u)
    expect(migration.code).toMatch(/<h1[^>]*>Lumen Classic<\/h1>/u)
  })
})
