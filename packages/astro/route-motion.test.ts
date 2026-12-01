// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { bindLumenRouteMotion } from './route-motion.js'

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()

  document.body.replaceChildren()
  delete document.documentElement.dataset.uiRouteMotion
  document.documentElement.removeAttribute('data-ui-route-glide')
})

const swap = (from: string, to: string, finished: Promise<void>, direction = 'forward') => {
  const newDocument = document.implementation.createHTMLDocument('next')

  document.dispatchEvent(
    Object.assign(new Event('astro:before-swap'), {
      direction,
      from: new URL(from, 'https://example.com'),
      newDocument,
      to: new URL(to, 'https://example.com'),
      viewTransition: { finished }
    })
  )

  return newDocument.documentElement
}

test('marks the incoming root with the move between navigation sections', () => {
  document.body.innerHTML = ['/', '/work/', '/blog/']
    .map(path => `<a data-ui-route-section href="${path}">${path}</a>`)
    .join('')

  cleanups.push(bindLumenRouteMotion())

  const root = swap('/work/', '/blog/', new Promise<void>(() => undefined))

  expect(root.dataset.uiRouteMotion).toBe('next')
  expect(root.hasAttribute('data-ui-route-glide')).toBe(true)
})

test('reads relative section links, skips links without an href, and passes the archive option through', () => {
  document.body.innerHTML =
    '<a data-ui-route-section href="work/">Work</a><a data-ui-route-section>Here</a>' +
    '<a data-ui-route-section href="/blog/">Blog</a>'

  cleanups.push(bindLumenRouteMotion({ archivePages: true }))

  expect(swap('/blog/', '/work/', new Promise<void>(() => undefined)).dataset.uiRouteMotion).toBe('prev')
  expect(swap('/blog/', '/blog/2/', new Promise<void>(() => undefined)).dataset.uiRouteMotion).toBe('next')
})

test('applies a path normalizer and clears the copied marks when the transition settles', async () => {
  cleanups.push(bindLumenRouteMotion({ normalizePath: pathname => pathname.replace(/^\/es(?=\/|$)/u, '') || '/' }))

  let settle = (): void => undefined
  const finished = new Promise<void>(resolve => {
    settle = resolve
  })
  const root = swap('/blog/post/', '/es/blog/post/', finished)

  expect(root.dataset.uiRouteMotion).toBe('fade')

  // Astro copies the incoming root's attributes onto the page during the swap.
  document.documentElement.dataset.uiRouteMotion = 'fade'

  settle()

  await finished

  await Promise.resolve()

  expect(document.documentElement.hasAttribute('data-ui-route-motion')).toBe(false)
})

test('ignores unrelated events and stops listening after cleanup', () => {
  const cleanup = bindLumenRouteMotion()

  document.dispatchEvent(new Event('astro:before-swap'))

  cleanup()

  const root = swap('/a/', '/a/b/', new Promise<void>(() => undefined))

  expect(root.hasAttribute('data-ui-route-motion')).toBe(false)
})
