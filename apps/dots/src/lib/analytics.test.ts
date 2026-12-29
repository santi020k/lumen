import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  analyticsAllowed,
  analyticsRequest,
  dotsExportFormats,
  exportEvent,
  resolveAnalyticsEndpoint
} from './analytics.js'
import { dotsCatalog } from './dots-catalog.js'
import { pageViewEvent } from './page-view.js'

const origin = 'https://dots.santi020k.com'

test('analytics stay off without an endpoint and accept only same-origin paths', () => {
  expect(resolveAnalyticsEndpoint(undefined, origin)).toBe('')
  expect(resolveAnalyticsEndpoint('   ', origin)).toBe('')
  expect(resolveAnalyticsEndpoint('/api/events', origin)).toBe('/api/events')
  expect(resolveAnalyticsEndpoint(`${origin}/api/events?page=x#y`, origin)).toBe('/api/events')
  expect(resolveAnalyticsEndpoint('https://collector.example/api/events', origin)).toBe('')
  expect(resolveAnalyticsEndpoint('//collector.example/api/events', origin)).toBe('')
  expect(resolveAnalyticsEndpoint('http://dots.santi020k.com/api/events', origin)).toBe('')
  expect(resolveAnalyticsEndpoint('http://[bad', origin)).toBe('')
})

test('Global Privacy Control and Do Not Track turn counting off', () => {
  expect(analyticsAllowed({})).toBe(true)
  expect(analyticsAllowed({ doNotTrack: '0', globalPrivacyControl: false })).toBe(true)
  expect(analyticsAllowed({ globalPrivacyControl: true })).toBe(false)
  expect(analyticsAllowed({ doNotTrack: '1' })).toBe(false)
  expect(analyticsAllowed({ doNotTrack: 'yes' })).toBe(false)
})

test('only Studio and known component pages count, by slug and never by address', () => {
  const entry = dotsCatalog[0]

  if (!entry) throw new Error('The catalog needs a component')

  expect(pageViewEvent('/studio')).toEqual({ event: 'studio-view' })
  expect(pageViewEvent('/studio/')).toEqual({ event: 'studio-view' })
  expect(pageViewEvent(entry.dotsPath)).toEqual({ event: 'component-view', component: entry.slug })
  expect(pageViewEvent(`${entry.dotsPath}/`)).toEqual({ event: 'component-view', component: entry.slug })

  for (const path of [
    '/',
    '/showcase',
    '/docs',
    '/docs/components',
    '/docs/components/unknown',
    '/studio/embed',
    `${entry.dotsPath}/x`
  ])
    expect(pageViewEvent(path)).toBeUndefined()
})

test('exports report a format from the fixed list and nothing else', () => {
  for (const format of dotsExportFormats) expect(exportEvent(format)).toEqual({ event: 'studio-export', format })

  expect(exportEvent(undefined)).toBeUndefined()
  expect(exportEvent('my-artwork.png')).toBeUndefined()
})

test('every Studio export button maps to a known format', () => {
  const studio = readFileSync(new URL('../../../docs/src/components/DotStudio.astro', import.meta.url), 'utf8')
  const list = /const formats = \[([^\]]*)\]/u.exec(studio)?.[1] ?? ''
  const formats = [...list.matchAll(/'([^']+)'/gu)].map(match => match[1])

  expect(formats.length).toBeGreaterThan(0)
  for (const format of formats) expect(exportEvent(format)).toBeDefined()
  expect(exportEvent('Social')).toBeDefined()
})

test('requests carry only the event, without cookies or the page address', () => {
  const request = analyticsRequest({ event: 'studio-export', format: 'PNG' })

  expect(request).toMatchObject({
    credentials: 'omit',
    keepalive: true,
    method: 'POST',
    mode: 'same-origin',
    referrerPolicy: 'no-referrer'
  })
  expect(request.body).toBe(JSON.stringify({ event: 'studio-export', format: 'PNG' }))
})

test('the layout loads the analytics script only when the endpoint is set', () => {
  const layout = readFileSync(new URL('../layouts/SiteLayout.astro', import.meta.url), 'utf8')

  expect(layout).toContain('{analytics && <Analytics />}')
  expect(layout).toContain('import.meta.env.PUBLIC_DOTS_ANALYTICS_ENDPOINT')
})
