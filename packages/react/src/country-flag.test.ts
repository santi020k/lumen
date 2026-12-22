// @vitest-environment jsdom

import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { CountryFlag } from './components.js'

// Like core, one request per region is shared and records its artwork once it loads. Each request
// waits until the test settles it, so responses can arrive in any order.
const flags = vi.hoisted(() => ({
  loaded: new Map<string, string>(),
  requests: new Map<string, { promise: Promise<string | null>; resolve: (source: string | null) => void }>()
}))

vi.mock('@santi020k/lumen-core/phone-flags', () => ({
  getLoadedLumenPhoneFlagSource: (region: string) => flags.loaded.get(region.toUpperCase()) ?? null,
  hasLumenPhoneFlag: () => true,
  loadLumenPhoneFlagSource: (region: string) => {
    const key = region.toUpperCase()
    const pending = flags.requests.get(key)

    if (pending) return pending.promise

    let settleRequest: (source: string | null) => void = () => undefined
    const promise = new Promise<string | null>(resolve => {
      settleRequest = resolve
    })

    flags.requests.set(key, { promise, resolve: settleRequest })

    return promise
  }
}))

let root: Root | undefined

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  flags.loaded.clear()
  flags.requests.clear()
  vi.unstubAllGlobals()
})

const settle = async (region: string, source: string | null) => {
  const pending = flags.requests.get(region)

  if (!pending) throw new Error(`No pending ${region} flag request`)

  flags.requests.delete(region)

  if (source) flags.loaded.set(region, source)

  await act(async () => {
    pending.resolve(source)
    await pending.promise
  })
}

const render = (regionCode: string) => {
  if (!root) {
    const container = document.createElement('div')

    document.body.append(container)
    root = createRoot(container)
  }

  act(() => root?.render(createElement(CountryFlag, { decorative: true, regionCode })))

  return () => document.querySelector('img')
}

test("empties the flag instead of keeping another country's when the next one can't load", async () => {
  const image = render('CO')

  await settle('CO', 'data:image/png;base64,co')
  expect(image()?.getAttribute('src')).toBe('data:image/png;base64,co')

  render('US')
  expect(image()?.hasAttribute('src')).toBe(false)

  await settle('US', null)
  expect(image()?.hasAttribute('src')).toBe(false)
})

test('shows the latest region when an earlier response arrives last', async () => {
  const image = render('US')

  render('CO')
  await settle('CO', 'data:image/png;base64,co')
  await settle('US', 'data:image/png;base64,us')

  expect(image()?.getAttribute('src')).toBe('data:image/png;base64,co')
})

test('shows a flag that already loaded on its first render', () => {
  flags.loaded.set('US', 'data:image/png;base64,us')

  const image = render('US')

  expect(image()?.getAttribute('src')).toBe('data:image/png;base64,us')
  expect(flags.requests.has('US')).toBe(false)
})
