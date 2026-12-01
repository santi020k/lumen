// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { LumenShareLinksElement, lumenShareLinksElementConfig } from './share-links.js'

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

const tick = async (): Promise<void> => {
  await Promise.resolve()

  await Promise.resolve()
}

const create = async (attributes: Record<string, string>): Promise<LumenShareLinksElement> => {
  const root = document.createElement(lumenShareLinksElementConfig.tagName)

  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)

  document.body.append(root)

  await tick()

  if (!(root instanceof LumenShareLinksElement)) throw new Error('Expected an upgraded share element')

  return root
}

beforeAll(() => {
  if (!customElements.get(lumenShareLinksElementConfig.tagName)) {
    customElements.define(lumenShareLinksElementConfig.tagName, LumenShareLinksElement)
  }
})

afterEach(() => {
  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('renders a labelled group with a copy button and safe intent links', async () => {
  const root = await create({
    label: 'Share this',
    'label-x': 'Post on X',
    'share-title': 'Lumen & friends',
    targets: 'x email bogus',
    url: 'https://lumen.santi020k.com/docs'
  })

  expect(root.getAttribute('role')).toBe('group')
  expect(root.getAttribute('aria-label')).toBe('Share this')
  expect(root.classList.contains('ui-share-links')).toBe(true)
  expect(root.dataset.variant).toBe('inline')

  const copy = required(root.querySelector('lumen-copy-button'))

  expect(copy.getAttribute('value')).toBe('https://lumen.santi020k.com/docs')
  expect(copy.getAttribute('label')).toBe('Copy link')
  expect(copy.getAttribute('recovery-label')).toBe('Copy the link manually')

  const links = [...root.querySelectorAll<HTMLAnchorElement>('a.ui-share-links__link')]

  expect(links.map(link => link.dataset.target)).toEqual(['x', 'email'])
  expect(links[0]?.textContent).toBe('Post on X (opens in a new tab)')
  expect(links[0]?.rel).toBe('noopener noreferrer')
  expect(links[0]?.target).toBe('_blank')
  expect(links[1]?.getAttribute('href')).toBe(
    `mailto:?subject=Lumen%20%26%20friends&body=${encodeURIComponent('https://lumen.santi020k.com/docs')}`
  )
  expect(links[1]?.hasAttribute('target')).toBe(false)
})

test('renders nothing for unsafe URLs and re-renders on attribute changes', async () => {
  const root = await create({ url: 'javascript:alert(1)' })

  expect(root.children).toHaveLength(0)

  root.setAttribute('url', 'https://example.com')

  expect(root.querySelectorAll('a')).toHaveLength(3)

  root.setAttribute('copy', 'false')

  root.setAttribute('variant', 'stacked')

  expect(root.querySelector('lumen-copy-button')).toBeNull()
  expect(root.dataset.variant).toBe('stacked')
})

test('resolves relative URLs against the document base', async () => {
  const root = await create({ targets: 'linkedin', url: '/post' })

  expect(required(root.querySelector('lumen-copy-button')).getAttribute('value')).toBe(
    new URL('/post', document.baseURI).href
  )
})

test('keeps native share hidden without navigator.share', async () => {
  const root = await create({ 'native-share': '', url: 'https://example.com' })
  const button = required(root.querySelector<HTMLButtonElement>('[data-ui-share-native]'))

  expect(button.hidden).toBe(true)
  expect(required(button.closest('li')).hidden).toBe(true)
})

test('native share button matches the Astro and React Button markup', async () => {
  const root = await create({ 'native-share': '', 'native-share-label': 'Share page', url: 'https://example.com' })
  const button = required(root.querySelector<HTMLButtonElement>('[data-ui-share-native]'))

  expect(button.className).toBe('ui-button ui-button--outline ui-button--default-size ui-share-links__native')
  expect(button.dataset.slot).toBe('button')
  expect(button.type).toBe('button')
  expect(button.innerHTML).toBe('<span class="ui-button__content">Share page</span>')
})

test('restores focus to the equivalent link after an attribute rebuild', async () => {
  const root = await create({ targets: 'x linkedin', url: 'https://example.com' })

  required(root.querySelector<HTMLAnchorElement>('a[data-target="linkedin"]')).focus()

  root.setAttribute('label-linkedin', 'Post on LinkedIn')

  const rebuilt = required(root.querySelector<HTMLAnchorElement>('a[data-target="linkedin"]'))

  expect(rebuilt.textContent).toContain('Post on LinkedIn')
  expect(document.activeElement).toBe(rebuilt)

  root.setAttribute('targets', 'x')

  expect(root.contains(document.activeElement)).toBe(false)
})

test('native share marks busy, ignores repeat activation, and reports failures without throwing', async () => {
  let settle: (() => void) | undefined

  const share = vi.fn(
    () =>
      new Promise<void>((_resolve, reject) => {
        settle = () => {
          reject(new Error('denied'))
        }
      })
  )

  vi.stubGlobal('navigator', { share })

  const root = await create({
    'native-share': '',
    'native-share-label': 'Share this',
    'share-text': 'Read',
    url: 'https://example.com'
  })
  const button = required(root.querySelector<HTMLButtonElement>('[data-ui-share-native]'))
  const results: string[] = []

  root.addEventListener('ui:share-result', event => {
    if (!(event instanceof CustomEvent)) return

    const detail: unknown = event.detail

    if (typeof detail === 'object' && detail !== null && 'result' in detail) results.push(String(detail.result))
  })

  expect(button.hidden).toBe(false)
  expect(button.textContent).toBe('Share this')

  button.click()

  button.click()

  expect(share).toHaveBeenCalledTimes(1)
  expect(share).toHaveBeenCalledWith({ text: 'Read', url: 'https://example.com/' })
  expect(button.getAttribute('aria-busy')).toBe('true')

  settle?.()

  await tick()

  await tick()

  expect(button.hasAttribute('aria-busy')).toBe(false)
  expect(results).toEqual(['failed'])
})

test('disconnect removes native share listeners', async () => {
  const share = vi.fn(() => Promise.resolve())

  vi.stubGlobal('navigator', { share })

  const root = await create({ 'native-share': '', url: 'https://example.com' })
  const button = required(root.querySelector<HTMLButtonElement>('[data-ui-share-native]'))

  root.remove()

  button.click()

  expect(share).not.toHaveBeenCalled()
})

test('an author aria-label survives renders while the label attribute keeps the owned name current', async () => {
  const explicit = await create({ 'aria-label': 'Share this article', label: 'Share page', url: 'https://example.com' })

  expect(explicit.getAttribute('aria-label')).toBe('Share this article')

  explicit.setAttribute('label', 'Share again')

  await tick()

  expect(explicit.getAttribute('aria-label')).toBe('Share this article')

  const owned = await create({ url: 'https://example.com' })

  expect(owned.getAttribute('aria-label')).toBe('Share')

  owned.setAttribute('label', 'Share page')

  await tick()

  expect(owned.getAttribute('aria-label')).toBe('Share page')
})
