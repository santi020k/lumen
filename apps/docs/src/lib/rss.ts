export interface RssItem {
  author: string
  description: string
  /** A stable permalink. Keep it unchanged after publishing so readers don't see the item twice. */
  guid: string
  link: string
  /** An ISO date (`YYYY-MM-DD`), read as midnight UTC. */
  publishedAt: string
  title: string
}

export interface RssChannel {
  description: string
  items: readonly RssItem[]
  link: string
  title: string
}

const xmlEntities: Readonly<Record<string, string>> = {
  '"': '&quot;',
  '&': '&amp;',
  "'": '&#39;',
  '<': '&lt;',
  '>': '&gt;'
}

/** Escape text for XML element content and attribute values in one linear pass. */
export const escapeXml = (value: string): string => {
  let escaped = ''

  for (const character of value) escaped += xmlEntities[character] ?? character

  return escaped
}

const renderItem = (item: RssItem): string => `<item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>
      <description>${escapeXml(item.description)}</description>
      <dc:creator>${escapeXml(item.author)}</dc:creator>
      <pubDate>${new Date(`${item.publishedAt}T00:00:00Z`).toUTCString()}</pubDate>
    </item>`

export const renderRssFeed = (channel: RssChannel): string => `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <link>${escapeXml(channel.link)}</link>
    <description>${escapeXml(channel.description)}</description>
    <language>en</language>
    ${channel.items.map(renderItem).join('\n')}
  </channel>
</rss>`

export const rssResponse = (body: string): Response =>
  new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
