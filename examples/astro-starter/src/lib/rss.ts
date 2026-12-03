/** One feed entry. `link` is absolute. */
export interface RssItem {
  title: string
  link: string
  description: string
  pubDate: Date
  categories?: readonly string[]
}

export interface RssChannel {
  title: string
  description: string
  /** Absolute URL of the site or blog home. */
  link: string
  /** Absolute URL of the feed itself. */
  feedUrl: string
  language: string
  items: readonly RssItem[]
}

const xmlEntities: Readonly<Record<string, string>> = {
  '"': '&quot;',
  '&': '&amp;',
  "'": '&apos;',
  '<': '&lt;',
  '>': '&gt;'
}

/** Escapes text for XML element and attribute content with one linear pass. */
export const escapeXml = (value: string): string => {
  let escaped = ''

  for (const character of value) escaped += xmlEntities[character] ?? character

  return escaped
}

const element = (name: string, value: string) => `<${name}>${escapeXml(value)}</${name}>`

/** Renders an RSS 2.0 document. Items keep the order they are given in. */
export const renderRssFeed = (channel: RssChannel): string => {
  const items = channel.items.map(item =>
    [
      '<item>',
      element('title', item.title),
      element('link', item.link),
      `<guid isPermaLink="true">${escapeXml(item.link)}</guid>`,
      element('description', item.description),
      element('pubDate', item.pubDate.toUTCString()),
      ...(item.categories ?? []).map(category => element('category', category)),
      '</item>'
    ].join('')
  )

  const lastBuildDate = channel.items[0]?.pubDate

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    element('title', channel.title),
    element('link', channel.link),
    element('description', channel.description),
    element('language', channel.language),
    `<atom:link href="${escapeXml(channel.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...(lastBuildDate ? [element('lastBuildDate', lastBuildDate.toUTCString())] : []),
    ...items,
    '</channel>',
    '</rss>',
    ''
  ].join('\n')
}
