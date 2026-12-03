import { describe, expect, test as it } from 'vitest'

import { escapeXml, renderRssFeed } from '../../../../examples/astro-starter/src/lib/rss'

const channel = {
  title: 'Notes & sketches',
  description: 'A "sample" <blog>',
  link: 'https://example.com/blog',
  feedUrl: 'https://example.com/rss.xml?format=rss&v=2',
  language: 'en'
}

describe('Astro starter RSS feed', () => {
  it('escapes every XML special character', () => {
    expect(escapeXml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&apos;s&lt;/a&gt;'
    )
  })

  it('escapes long adversarial input in linear time', () => {
    const value = '<&'.repeat(50_000)

    expect(escapeXml(value)).toBe('&lt;&amp;'.repeat(50_000))
  })

  it('renders channel metadata, items in order, and categories', () => {
    const xml = renderRssFeed({
      ...channel,
      items: [
        {
          title: 'Second <post>',
          link: 'https://example.com/blog/second',
          description: 'Newest',
          pubDate: new Date(Date.UTC(2026, 10, 30)),
          categories: ['Design', 'A&B']
        },
        {
          title: 'First',
          link: 'https://example.com/blog/first',
          description: 'Oldest',
          pubDate: new Date(Date.UTC(2026, 0, 2))
        }
      ]
    })

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
    expect(xml).toContain('<title>Notes &amp; sketches</title>')
    expect(xml).toContain('<description>A &quot;sample&quot; &lt;blog&gt;</description>')
    expect(xml).toContain('<atom:link href="https://example.com/rss.xml?format=rss&amp;v=2" rel="self"')
    expect(xml).toContain('<lastBuildDate>Mon, 30 Nov 2026 00:00:00 GMT</lastBuildDate>')
    expect(xml).toContain('<guid isPermaLink="true">https://example.com/blog/second</guid>')
    expect(xml).toContain('<category>A&amp;B</category>')
    expect(xml.indexOf('Second &lt;post&gt;')).toBeLessThan(xml.indexOf('<title>First</title>'))
  })

  it('omits the build date when the feed has no items', () => {
    const xml = renderRssFeed({ ...channel, items: [] })

    expect(xml).not.toContain('<lastBuildDate>')
    expect(xml).not.toContain('<item>')
    expect(xml.trimEnd().endsWith('</rss>')).toBe(true)
  })
})
