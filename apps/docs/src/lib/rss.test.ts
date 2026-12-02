import { describe, expect, test as it } from 'vitest'

import { escapeXml, renderRssFeed, rssResponse } from './rss'

const item = {
  author: 'Santiago Molina',
  description: 'Roles & contrast for <dark> "modes"',
  guid: 'https://lumen.santi020k.com/blog/post',
  link: 'https://lumen.santi020k.com/blog/post',
  publishedAt: '2026-08-13',
  title: "Tokens that don't break"
}

describe('RSS feeds', () => {
  it('escapes every XML special character', () => {
    expect(escapeXml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;'
    )
  })

  it('escapes adversarially long input in linear time without dropping characters', () => {
    const input = '&<'.repeat(50_000)
    const escaped = escapeXml(input)

    expect(escaped).toHaveLength('&amp;&lt;'.length * 50_000)
    expect(escaped.startsWith('&amp;&lt;&amp;&lt;')).toBe(true)
  })

  it('renders channel and item metadata with UTC publication dates', () => {
    const feed = renderRssFeed({
      description: 'Notes & guides',
      items: [item],
      link: 'https://lumen.santi020k.com/blog',
      title: 'Lumen UI Blog'
    })

    expect(feed.startsWith('<?xml version="1.0" encoding="UTF-8" ?>')).toBe(true)
    expect(feed).toContain('<title>Lumen UI Blog</title>')
    expect(feed).toContain('<description>Notes &amp; guides</description>')
    expect(feed).toContain('<title>Tokens that don&#39;t break</title>')
    expect(feed).toContain('<description>Roles &amp; contrast for &lt;dark&gt; &quot;modes&quot;</description>')
    expect(feed).toContain('<guid isPermaLink="true">https://lumen.santi020k.com/blog/post</guid>')
    expect(feed).toContain('<dc:creator>Santiago Molina</dc:creator>')
    expect(feed).toContain('<pubDate>Thu, 13 Aug 2026 00:00:00 GMT</pubDate>')
  })

  it('renders a valid empty channel', () => {
    const feed = renderRssFeed({ description: 'Empty', items: [], link: 'https://example.com', title: 'Empty' })

    expect(feed).not.toContain('<item>')
    expect(feed).toContain('</channel>')
  })

  it('serves feeds with the RSS content type', () => {
    expect(rssResponse('<rss />').headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8')
  })
})
