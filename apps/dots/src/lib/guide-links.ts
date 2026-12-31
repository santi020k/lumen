// The original guide's section links still appear in saved Studio projects and package documentation.
const sections = new Map([
  ['#studio', '/docs/studio'],
  ['#photo', '/docs/studio#photo'],
  ['#web', '/docs/web'],
  ['#scroll', '/docs/web#scroll'],
  ['#help', '/docs/web#help'],
  ['#lumen', '/docs/frameworks']
])

export const legacyGuidePath = (url: URL): string | undefined => {
  if (url.pathname !== '/docs' && url.pathname !== '/docs/') return undefined
  const target = sections.get(url.hash)
  if (!target) return undefined
  const next = new URL(target, url)
  return next.pathname + url.search + next.hash
}

const showcaseSections = new Set(['#headline', '#afterglow', '#playground', '#sound', '#picks', '#create'])

export const legacyShowcasePath = (url: URL) =>
  url.pathname === '/' && showcaseSections.has(url.hash) ? `/showcase${url.search}${url.hash}` : undefined
