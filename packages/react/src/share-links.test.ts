// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, type Mock, test, vi } from 'vitest'

import { ShareLinks, type ShareLinksProps } from './share-links.js'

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

/** Settles the share promise chain and the React updates it schedules. */
const settleWithin = async (settle: () => void): Promise<void> => {
  await act(async () => {
    settle()

    await new Promise<void>(resolve => {
      setTimeout(resolve, 0)
    })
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

const mountNativeShare = async (props: Partial<ShareLinksProps> = {}) => {
  const { container, root } = mount()

  act(() => {
    root.render(createElement(ShareLinks, { nativeShare: true, url: 'https://example.com', ...props }))
  })

  await flush()

  return { button: required(container.querySelector<HTMLButtonElement>('[data-ui-share-native]')), container, root }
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
  expect(html).toContain('data-ui-owner="react"')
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

test('onShareStart runs once per share before the request and not while it is pending', async () => {
  const { settle, share } = stubPendingShare()
  const shareCallsAtStart: number[] = []
  const onShareStart = vi.fn(() => {
    shareCallsAtStart.push(share.mock.calls.length)
  })
  const onShareResult = vi.fn()
  const { button } = await mountNativeShare({ onShareResult, onShareStart })

  act(() => {
    button.click()
  })

  act(() => {
    button.click()
  })

  expect(onShareStart).toHaveBeenCalledTimes(1)
  expect(shareCallsAtStart).toEqual([0])
  expect(share).toHaveBeenCalledTimes(1)
  expect(button.getAttribute('aria-busy')).toBe('true')

  await settleWithin(() => {
    settle()
  })

  expect(onShareResult).toHaveBeenCalledExactlyOnceWith('shared')

  act(() => {
    button.click()
  })

  expect(onShareStart).toHaveBeenCalledTimes(2)
})

test('a throwing onShareStart still runs the share and clears the busy state', async () => {
  const { settle, share } = stubPendingShare()
  const reported: unknown[] = []
  const onShareResult = vi.fn()

  const { button } = await mountNativeShare({
    onShareResult,
    onShareStart: () => {
      throw new Error('analytics failed')
    }
  })

  const report = (event: ErrorEvent): void => {
    event.preventDefault()

    reported.push(event.error)
  }

  window.addEventListener('error', report)

  try {
    act(() => {
      button.click()
    })
  } catch (error) {
    reported.push(error)
  } finally {
    window.removeEventListener('error', report)
  }

  expect(reported).toHaveLength(1)
  expect(share).toHaveBeenCalledTimes(1)

  await settleWithin(() => {
    settle()
  })

  expect(onShareResult).toHaveBeenCalledExactlyOnceWith('shared')
  expect(button.hasAttribute('aria-busy')).toBe(false)
})

test('takes focus from the previous control on pointer activation before a cancelled share', async () => {
  const { settle } = stubPendingShare()
  const { button, container } = await mountNativeShare()
  const previous = document.createElement('button')
  container.append(previous)
  previous.focus()
  act(() => {
    button.click()
  })
  expect(document.activeElement).toBe(button)
  await settleWithin(() => {
    settle(Object.assign(new Error('cancelled'), { name: 'AbortError' }))
  })
  expect(document.activeElement).toBe(button)
})

test('returns focus to the native button before onShareResult when the share sheet dropped it', async () => {
  const { settle } = stubPendingShare()
  const focusedAtResult: (Element | null)[] = []
  const { button } = await mountNativeShare({
    onShareResult: () => {
      focusedAtResult.push(document.activeElement)
    }
  })

  button.focus()

  act(() => {
    button.click()
  })

  button.blur()

  expect(document.activeElement).toBe(document.body)

  await settleWithin(() => {
    settle(Object.assign(new Error('cancelled'), { name: 'AbortError' }))
  })

  expect(document.activeElement).toBe(button)
  expect(focusedAtResult).toEqual([button])
})

test('leaves focus where the visitor moved it during the share', async () => {
  const { settle } = stubPendingShare()
  const onShareResult = vi.fn()
  const { button, container } = await mountNativeShare({ onShareResult, targets: ['x'] })
  const link = required(container.querySelector<HTMLAnchorElement>('a[data-target="x"]'))

  button.focus()

  act(() => {
    button.click()
  })

  link.focus()

  await settleWithin(() => {
    settle(new Error('denied'))
  })

  expect(onShareResult).toHaveBeenCalledExactlyOnceWith('failed')
  expect(document.activeElement).toBe(link)
})

test('a share that settles after unmount reports nothing and moves no focus', async () => {
  const { settle } = stubPendingShare()
  const onShareResult = vi.fn()
  const { button, root } = await mountNativeShare({ onShareResult })

  button.focus()

  act(() => {
    button.click()
  })

  act(() => {
    root.unmount()
  })

  await settleWithin(() => {
    settle()
  })

  expect(onShareResult).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(document.body)
})
