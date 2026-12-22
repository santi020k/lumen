// @vitest-environment jsdom
import { lumenShareResultEventName, lumenShareStartEventName, readLumenShareResult } from '@santi020k/lumen-core'
import { afterEach, expect, type Mock, onTestFinished, test, vi } from 'vitest'

import { cleanupShareLinks, initShareLinks } from './runtime/controllers/share-links.js'

interface ShareFixture {
  button: HTMLButtonElement
  field: HTMLInputElement
}

interface PendingShare {
  settle: (error?: Error) => void
  share: Mock<(data?: ShareData) => Promise<void>>
}

const abortError = (): Error => Object.assign(new Error('cancelled'), { name: 'AbortError' })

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

const render = (): ShareFixture => {
  document.body.innerHTML = `
    <div aria-label="Share" class="ui-share-links" data-slot="share-links" role="group">
      <ul class="ui-share-links__list" role="list">
        <li class="ui-share-links__item" data-slot="share-links-native" hidden>
          <button
            class="ui-share-links__native"
            data-share-text="Read"
            data-share-url="https://example.com/"
            data-ui-share-native
            hidden
            type="button"
          >Share</button>
        </li>
      </ul>
    </div>
    <input aria-label="Note">
  `

  const button = document.querySelector<HTMLButtonElement>('[data-ui-share-native]')
  const field = document.querySelector('input')

  if (!button || !field) throw new Error('Expected the share fixture')

  initShareLinks(document)

  return { button, field }
}

/** Lets the share promise chain settle through every pending microtask. */
const settled = async (): Promise<void> => {
  await new Promise<void>(resolve => {
    setTimeout(resolve, 0)
  })
}

afterEach(() => {
  cleanupShareLinks()

  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('does not reveal or handle native share buttons owned by React or Elements', () => {
  const { share } = stubPendingShare()
  const { button } = render()
  document.body.insertAdjacentHTML(
    'beforeend',
    `<button hidden data-ui-share-native data-ui-owner="react">Share</button>
     <lumen-share-links><button hidden data-ui-share-native>Share</button></lumen-share-links>`
  )
  initShareLinks(document)
  const started = vi.fn()
  for (const other of document.querySelectorAll('button')) {
    if (other === button) continue
    expect(other.hidden).toBe(true)
    other.addEventListener(lumenShareStartEventName, started)
    other.click()
  }
  expect(started).not.toHaveBeenCalled()
  expect(share).not.toHaveBeenCalled()
})

test('leaves the next adapter in control when a pending share settles', async () => {
  const { settle, share } = stubPendingShare()
  const { button } = render()
  const result = vi.fn()
  button.addEventListener(lumenShareResultEventName, result)
  button.click()
  button.dataset.uiOwner = 'react'
  initShareLinks(document)
  button.setAttribute('aria-busy', 'false')
  settle()
  await settled()
  button.click()
  expect(button.getAttribute('aria-busy')).toBe('false')
  expect(share).toHaveBeenCalledTimes(1)
  expect(result).not.toHaveBeenCalled()
})

test('releases a settled share when the same button returns to Astro', async () => {
  const { settle, share } = stubPendingShare()
  const { button } = render()
  button.click()
  button.dataset.uiOwner = 'react'
  initShareLinks(document)
  settle()
  await settled()

  expect(button.getAttribute('aria-busy')).toBe('true')
  delete button.dataset.uiOwner
  initShareLinks(document)
  expect(button.hasAttribute('aria-busy')).toBe(false)
  button.click()
  expect(share).toHaveBeenCalledTimes(2)
  settle()
  await settled()
})

test('dispatches one bubbling start event before the share request and none while it is pending', async () => {
  const { settle, share } = stubPendingShare()
  const { button } = render()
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

  document.addEventListener(
    lumenShareResultEventName,
    event => {
      results.push(readLumenShareResult(event))
    },
    { signal: listeners.signal }
  )

  expect(button.hidden).toBe(false)

  button.click()

  button.click()

  expect(starts).toHaveLength(1)
  expect(starts[0]?.event.target).toBe(button)
  expect(starts[0]?.event.bubbles).toBe(true)
  expect(starts[0]?.event.cancelable).toBe(false)
  expect(starts[0]?.busy).toBe('true')
  expect(starts[0]?.shareCalls).toBe(0)
  expect(share).toHaveBeenCalledExactlyOnceWith({ text: 'Read', url: 'https://example.com/' })
  expect(results).toEqual([])

  settle()

  await settled()

  expect(results).toEqual(['shared'])
  expect(button.hasAttribute('aria-busy')).toBe(false)

  button.click()

  expect(starts).toHaveLength(2)
})

test('returns focus to the native button before reporting when the share sheet dropped it', async () => {
  const { settle } = stubPendingShare()
  const { button } = render()
  const focusedAtResult: (Element | null)[] = []

  button.addEventListener(lumenShareResultEventName, () => {
    focusedAtResult.push(document.activeElement)
  })

  button.focus()

  button.click()

  button.blur()

  expect(document.activeElement).toBe(document.body)

  settle(abortError())

  await settled()

  expect(document.activeElement).toBe(button)
  expect(focusedAtResult).toEqual([button])
})

test('leaves focus where the visitor moved it during the share', async () => {
  const { settle } = stubPendingShare()
  const { button, field } = render()
  const results: (string | undefined)[] = []

  button.addEventListener(lumenShareResultEventName, event => {
    results.push(readLumenShareResult(event))
  })

  button.focus()

  button.click()

  field.focus()

  settle(new Error('denied'))

  await settled()

  expect(results).toEqual(['failed'])
  expect(document.activeElement).toBe(field)
})

test('cleanup drops a pending result without moving focus', async () => {
  const { settle } = stubPendingShare()
  const { button } = render()
  const results: (string | undefined)[] = []

  button.addEventListener(lumenShareResultEventName, event => {
    results.push(readLumenShareResult(event))
  })

  button.focus()

  button.click()

  button.blur()

  cleanupShareLinks()

  settle()

  await settled()

  expect(results).toEqual([])
  expect(button.hasAttribute('aria-busy')).toBe(false)
  expect(document.activeElement).toBe(document.body)
})
