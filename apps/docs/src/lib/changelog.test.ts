import { describe, expect, test as it } from 'vitest'

import { resolveReleaseState } from '../data/release-state'

import { getChangelogHighlights, parseChangelog, renderChangelogEntry, renderChangelogInline } from './changelog'

describe('changelog', () => {
  it.each([
    ['draft', 'Preview'],
    ['approved', 'Approved candidate']
  ])('keeps %s candidates separate from the latest release', (status, label) => {
    const releases = ['7.0.0', '6.2.0', '6.1.0'].map(version => ({ sections: [], version }))
    const contract = { status, targetVersion: '7.0.0' }
    const preview = resolveReleaseState(contract, new Set(['v7.0.0-rc.1']))
    const bothPending = getChangelogHighlights(releases, preview, false)
    expect(bothPending.latestRelease?.version).toBe('6.1.0')
    expect(bothPending.latestReleaseHref).toBe('#v6.1.0')
    expect(bothPending.releaseLabel('6.2.0')).toBe('Preview')
    const pending = getChangelogHighlights(releases, preview, true)
    expect(pending.latestRelease?.version).toBe('6.2.0')
    expect(pending.latestReleaseHref).toBe('#v6.2.0')
    expect(releases.map(release => pending.releaseLabel(release.version))).toEqual([label, 'Latest release', 'Release'])
    const published = getChangelogHighlights(releases, resolveReleaseState(contract, new Set(['v7.0.0'])), true)
    expect(published.latestRelease?.version).toBe('7.0.0')
    expect(published.latestReleaseHref).toBe('#v7.0.0')
    expect(published.releaseLabel('7.0.0')).toBe('Latest release')
  })

  it('links to highlights when the changelog contains only previews', () => {
    const preview = resolveReleaseState({ status: 'draft', targetVersion: '7.0.0' }, new Set<string>())
    const highlights = getChangelogHighlights([{ sections: [], version: '7.0.0' }], preview, false)
    expect(highlights.latestRelease).toBeUndefined()
    expect(highlights.latestReleaseHref).toBe('#release-highlights')
  })

  it('parses releases and removes dependency-only entries', () => {
    const releases = parseChangelog(`# @santi020k/lumen

## 0.2.0

### Minor Changes

- [\`abc1234\`](https://github.com/santi020k/lumen/commit/abc1234) - Add a new primitive.

  Include the same contract in \`Astro\` and React.

### Patch Changes

- Fix focus behavior.

- Updated dependencies [[\`abc1234\`](https://github.com/santi020k/lumen/commit/abc1234)]:
  - @santi020k/lumen-core@0.2.0
`)

    expect(releases).toHaveLength(1)
    expect(releases[0]?.version).toBe('0.2.0')
    expect(releases[0]?.sections.map(section => section.title)).toEqual(['Minor Changes', 'Patch Changes'])
    expect(releases[0]?.sections[0]?.entries[0]?.blocks).toHaveLength(2)
    expect(releases[0]?.sections[1]?.entries).toHaveLength(1)
  })

  it('renders supported inline Markdown with safe external links', () => {
    const html = renderChangelogInline(
      '[`abc1234`](https://github.com/santi020k/lumen/commit/abc1234) - Use `<Button>`.'
    )

    expect(html).toContain('<a href="https://github.com/santi020k/lumen/commit/abc1234"')
    expect(html).toContain('<code>abc1234</code>')
    expect(html).toContain('Use <code>&lt;Button&gt;</code>.')
  })

  it('renders bold text outside code spans and keeps unpaired markers literal', () => {
    expect(renderChangelogInline('**Removed (breaking).** Use `**kept**`.')).toBe(
      '<strong>Removed (breaking).</strong> Use <code>**kept**</code>.'
    )
    expect(renderChangelogInline('An `unpaired backtick and **half bold')).toBe('An `unpaired backtick and **half bold')
    expect(renderChangelogInline('**<script>**')).toBe('<strong>&lt;script&gt;</strong>')
  })

  it('renders bold text that wraps a code span', () => {
    expect(renderChangelogInline('**Behavior change (React `Select`):** submits nothing.')).toBe(
      '<strong>Behavior change (React <code>Select</code>):</strong> submits nothing.'
    )
    expect(renderChangelogInline('Strip 0 markers from `code`.')).toBe('Strip 0 markers from <code>code</code>.')
  })

  it('keeps paragraphs and nested lists inside one entry', () => {
    const [release] = parseChangelog(`## 6.0.0

### Major Changes

- Complete the palette migration.

  **Removed (breaking).**
  - The Field and Clay themes are gone everywhere:
    - their stylesheets;
    - their React Native exports.
  - The Studio preset is gone.

  Starters keep the retired colors
  but use the generator's neutral scale.

- Another change.
`)
    const entries = release?.sections[0]?.entries ?? []

    expect(entries).toHaveLength(2)
    expect(entries[0]?.blocks.map(block => block.kind)).toEqual(['paragraph', 'paragraph', 'list', 'paragraph'])
    expect(renderChangelogEntry(entries[0] ?? { blocks: [] })).toBe(
      '<p>Complete the palette migration.</p>' +
        '<p><strong>Removed (breaking).</strong></p>' +
        '<ul><li>The Field and Clay themes are gone everywhere:' +
        '<ul><li>their stylesheets;</li><li>their React Native exports.</li></ul></li>' +
        '<li>The Studio preset is gone.</li></ul>' +
        '<p>Starters keep the retired colors but use the generator&#039;s neutral scale.</p>'
    )
  })

  it('continues a list item across wrapped lines and a following indented paragraph', () => {
    const [release] = parseChangelog(`## 1.0.0

### Patch Changes

- Summary.
  - First item wraps
    onto a second line.

    And keeps an indented paragraph.
  - Second item.
`)
    const entry = release?.sections[0]?.entries[0] ?? { blocks: [] }

    expect(renderChangelogEntry(entry)).toBe(
      '<p>Summary.</p><ul><li>First item wraps onto a second line. And keeps an indented paragraph.</li>' +
        '<li>Second item.</li></ul>'
    )
  })

  it('parses a long run of markers in linear time', () => {
    const marker = '*'.repeat(50_000)
    const started = performance.now()

    expect(renderChangelogInline(`${marker}\`${marker}`)).toContain('`')
    expect(performance.now() - started).toBeLessThan(500)
  })
})
