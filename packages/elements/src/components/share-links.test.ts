// @vitest-environment jsdom
import { lumenShareResultEventName, lumenShareStartEventName, readLumenShareResult } from '@santi020k/lumen-core'
import { afterEach, beforeAll, expect, type Mock, onTestFinished, test, vi } from 'vitest'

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

/** Lets the share promise chain settle through every pending microtask. */
const settled = async (): Promise<void> => {
  await new Promise<void>(resolve => {
    setTimeout(resolve, 0)
  })
}

interface PendingShare {
  settle: (error?: Error) => void
  share: Mock<(data?: ShareData) => Promise<void>>
}

/** Stubs navigator.share with a share sheet that stays open until the test settles it. */
const stubPendingShare = (): PendingShare => {
  let finish: ((error?: Error) => void) | undefined

  const share = vi.fn(
    (_data?: ShareData) =>
      new Promise<void>((resolve, reject) => {
        finish = error => {
          if (error) reject(error)
          else resolve()
        }
      })
  )

  vi.stubGlobal('navigator', { share })

  return {
    settle: error => {
      finish?.(error)
    },
    share
  }
}

const nativeButton = (root: HTMLElement): HTMLButtonElement =>
  required(root.querySelector<HTMLButtonElement>('[data-ui-share-native]'))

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

  root.addEventListener(lumenShareResultEventName, event => {
    const result = readLumenShareResult(event)

    if (result) results.push(result)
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

test('dispatches one bubbling start event from the host before sharing and none while pending', async () => {
  const { settle, share } = stubPendingShare()
  const root = await create({ 'native-share': '', url: 'https://example.com' })
  const button = nativeButton(root)
  const starts: { busy: string | null; event: Event; shareCalls: number }[] = []
  const results: (string | undefined)[] = []

  const listeners = new AbortController()

  onTestFinished(() => {
    listeners.abort()
  })

  document.addEventListener(
    lumenShareStartEventName,
    event => {
      starts.push({ busy: button.getAttribute('aria-busy'), event, shareCalls: share.mock.calls.length })
    },
    { signal: listeners.signal }
  )

  root.addEventListener(lumenShareResultEventName, event => {
    results.push(readLumenShareResult(event))
  })

  button.click()

  button.click()

  expect(starts).toHaveLength(1)
  expect(starts[0]?.event.target).toBe(root)
  expect(starts[0]?.event.bubbles).toBe(true)
  expect(starts[0]?.event.cancelable).toBe(false)
  expect(starts[0]?.busy).toBe('true')
  expect(starts[0]?.shareCalls).toBe(0)
  expect(share).toHaveBeenCalledTimes(1)
  expect(results).toEqual([])

  settle()

  await settled()

  expect(results).toEqual(['shared'])

  button.click()

  expect(starts).toHaveLength(2)
})

test('returns focus to the native button before reporting when the share sheet dropped it', async () => {
  const { settle } = stubPendingShare()
  const root = await create({ 'native-share': '', url: 'https://example.com' })
  const button = nativeButton(root)
  const focusedAtResult: (Element | null)[] = []

  root.addEventListener(lumenShareResultEventName, () => {
    focusedAtResult.push(document.activeElement)
  })

  button.focus()

  button.click()

  button.blur()

  expect(document.activeElement).toBe(document.body)

  settle(Object.assign(new Error('cancelled'), { name: 'AbortError' }))

  await settled()

  expect(document.activeElement).toBe(button)
  expect(focusedAtResult).toEqual([button])
})

test('restores focus to the current native button after a rebuild during the share', async () => {
  const { settle } = stubPendingShare()
  const root = await create({ 'native-share': '', url: 'https://example.com' })
  const original = nativeButton(root)

  original.focus()

  original.click()

  original.blur()

  root.setAttribute('native-share-label', 'Share now')

  const rebuilt = nativeButton(root)

  expect(rebuilt).not.toBe(original)
  expect(rebuilt.getAttribute('aria-busy')).toBe('true')

  settle()

  await settled()

  expect(document.activeElement).toBe(rebuilt)
})

test('leaves focus where the visitor moved it during the share', async () => {
  const { settle } = stubPendingShare()
  const root = await create({ 'native-share': '', targets: 'x', url: 'https://example.com' })
  const button = nativeButton(root)
  const link = required(root.querySelector<HTMLAnchorElement>('a[data-target="x"]'))
  const results: (string | undefined)[] = []

  root.addEventListener(lumenShareResultEventName, event => {
    results.push(readLumenShareResult(event))
  })

  button.focus()

  button.click()

  link.focus()

  settle(new Error('denied'))

  await settled()

  expect(results).toEqual(['failed'])
  expect(document.activeElement).toBe(link)
})

test('a share that settles after disconnect reports nothing and moves no focus', async () => {
  const { settle } = stubPendingShare()
  const root = await create({ 'native-share': '', url: 'https://example.com' })
  const button = nativeButton(root)
  const results: (string | undefined)[] = []

  root.addEventListener(lumenShareResultEventName, event => {
    results.push(readLumenShareResult(event))
  })

  button.focus()

  button.click()

  root.remove()

  settle()

  await settled()

  expect(results).toEqual([])
  expect(document.activeElement).toBe(document.body)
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
