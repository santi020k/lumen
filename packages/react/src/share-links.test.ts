// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { ShareLinks } from './share-links.js'

const roots: Root[] = []

const mount = () => {
  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  roots.push(root)

  return { container, root }
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

const flush = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
  })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  for (const root of roots.splice(0))
    act(() => {
      root.unmount()
    })

  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('renders a labelled group with copy and encoded platform links', () => {
  const { container, root } = mount()

  act(() => {
    root.render(
      createElement(ShareLinks, {
        labels: { linkedin: 'Post on LinkedIn' },
        targets: ['linkedin', 'email', 'x', 'linkedin'],
        title: 'Lumen & friends',
        url: 'https://lumen.santi020k.com/docs'
      })
    )
  })

  const group = required(container.querySelector('[role="group"]'))

  expect(group.getAttribute('aria-label')).toBe('Share')
  expect(group.classList.contains('ui-share-links')).toBe(true)
  expect(group.getAttribute('data-variant')).toBe('inline')

  const copy = required(container.querySelector('[data-ui-copy-button]'))

  expect(copy.getAttribute('aria-label')).toBe('Copy link')

  const links = [...container.querySelectorAll<HTMLAnchorElement>('a.ui-share-links__link')]

  expect(links.map(link => link.dataset.target)).toEqual(['linkedin', 'email', 'x'])

  const [linkedin, email, x] = links

  expect(linkedin?.textContent).toBe('Post on LinkedIn (opens in a new tab)')
  expect(linkedin?.rel).toBe('noopener noreferrer')
  expect(linkedin?.target).toBe('_blank')
  expect(email?.getAttribute('href')).toBe(
    `mailto:?subject=Lumen%20%26%20friends&body=${encodeURIComponent('https://lumen.santi020k.com/docs')}`
  )
  expect(email?.hasAttribute('target')).toBe(false)
  expect(email?.hasAttribute('rel')).toBe(false)
  expect(email?.querySelector('.ui-sr-only')).toBeNull()
  expect(x?.getAttribute('href')).toContain('text=Lumen%20%26%20friends')
})

test('renders nothing for unsafe or relative URLs', () => {
  expect(renderToStaticMarkup(createElement(ShareLinks, { url: 'javascript:alert(1)' }))).toBe('')
  expect(renderToStaticMarkup(createElement(ShareLinks, { url: '/relative' }))).toBe('')
})

test('server output keeps the native share action hidden', () => {
  const html = renderToStaticMarkup(createElement(ShareLinks, { nativeShare: true, url: 'https://example.com' }))

  expect(html).toContain('data-ui-share-native')
  expect(html).toMatch(/<li[^>]*data-slot="share-links-native"[^>]*hidden/u)
})

test('keeps native share hidden without navigator.share', async () => {
  vi.stubGlobal('navigator', {})

  const { container, root } = mount()

  act(() => {
    root.render(createElement(ShareLinks, { nativeShare: true, url: 'https://example.com' }))
  })

  await flush()

  expect(required(container.querySelector<HTMLButtonElement>('[data-ui-share-native]')).hidden).toBe(true)
})

test('native share reveals, marks busy, ignores repeat clicks, and reports aborts without throwing', async () => {
  let settle: (() => void) | undefined
  const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' })

  const share = vi.fn(
    () =>
      new Promise<void>((_resolve, reject) => {
        settle = () => {
          reject(abort)
        }
      })
  )

  vi.stubGlobal('navigator', { share })

  const onShareResult = vi.fn()
  const { container, root } = mount()

  act(() => {
    root.render(
      createElement(ShareLinks, {
        nativeShare: true,
        onShareResult,
        text: 'Read this',
        title: 'Lumen',
        url: 'https://example.com/a'
      })
    )
  })

  await flush()

  const button = required(container.querySelector<HTMLButtonElement>('[data-ui-share-native]'))

  expect(button.hidden).toBe(false)
  expect(required(button.closest('li')).hidden).toBe(false)

  act(() => {
    button.click()
  })

  act(() => {
    button.click()
  })

  expect(share).toHaveBeenCalledTimes(1)
  expect(share).toHaveBeenCalledWith({ text: 'Read this', title: 'Lumen', url: 'https://example.com/a' })
  expect(button.getAttribute('aria-busy')).toBe('true')

  await act(async () => {
    settle?.()

    await Promise.resolve()
  })

  await flush()

  expect(onShareResult).toHaveBeenCalledWith('aborted')
  expect(button.hasAttribute('aria-busy')).toBe(false)
})

test('stacked variant and disabled copy are reflected in markup', () => {
  const html = renderToStaticMarkup(
    createElement(ShareLinks, {
      copy: false,
      label: 'Share this',
      targets: ['reddit'],
      url: 'https://example.com',
      variant: 'stacked'
    })
  )

  expect(html).toContain('data-variant="stacked"')
  expect(html).toContain('aria-label="Share this"')
  expect(html).not.toContain('data-ui-copy-button')
  expect(html).toContain(`https://www.reddit.com/submit?url=${encodeURIComponent('https://example.com/')}`)
})

test('an explicit aria-label names the group instead of the default label', () => {
  const explicit = renderToStaticMarkup(
    createElement(ShareLinks, {
      'aria-label': 'Share this article',
      copy: false,
      targets: ['x'],
      url: 'https://example.com'
    })
  )
  const both = renderToStaticMarkup(
    createElement(ShareLinks, {
      'aria-label': 'Share this article',
      copy: false,
      label: 'Share page',
      targets: ['x'],
      url: 'https://example.com'
    })
  )

  expect(explicit).toContain('aria-label="Share this article"')
  expect(explicit).not.toContain('aria-label="Share"')
  expect(both).toContain('aria-label="Share this article"')
  expect(both).not.toContain('aria-label="Share page"')
})
