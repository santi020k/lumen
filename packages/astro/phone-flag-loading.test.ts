// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { initPhoneInputControllers } from './runtime/controllers/phone-input.js'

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

afterEach(() => {
  document.body.replaceChildren()
  flags.loaded.clear()
  flags.requests.clear()
})

const settle = (region: string, source: string | null) => {
  const pending = flags.requests.get(region)

  if (!pending) throw new Error(`No pending ${region} flag request`)

  flags.requests.delete(region)

  if (source) flags.loaded.set(region, source)

  pending.resolve(source)
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

// The server renders Colombia's flag next to the option it selected.
const mount = () => {
  document.body.innerHTML =
    '<div data-ui-phone-input><span data-slot="country-flag"><img alt="" src="data:image/png;base64,co"></span><span data-ui-phone-code></span><select class="ui-phone-input__country"><option value="CO" selected>Colombia</option><option value="US">United States</option></select><input class="ui-phone-input__number"></div>'

  const input = document.querySelector('input')
  const image = document.querySelector('img')

  if (!input || !image) throw new Error('Missing phone fixture')

  initPhoneInputControllers(document)

  const type = (value: string) => {
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  return { image, type }
}

test('keeps the server-rendered flag without loading it again', () => {
  const { image } = mount()

  expect(image.getAttribute('src')).toBe('data:image/png;base64,co')
  expect(flags.requests.size).toBe(0)
})

test('drops a flag response that a later region replaced', async () => {
  const { image, type } = mount()

  type('+1 212 555 0123')
  type('+57 601 555 0123')
  settle('CO', 'data:image/png;base64,co-loaded')
  await flush()
  settle('US', 'data:image/png;base64,us')
  await flush()

  expect(image.getAttribute('src')).toBe('data:image/png;base64,co-loaded')
})

test("empties the flag instead of keeping another country's when the next one can't load", async () => {
  const { image, type } = mount()

  type('+1 212 555 0123')
  expect(image.hasAttribute('src')).toBe(false)

  settle('US', null)
  await flush()
  expect(image.hasAttribute('src')).toBe(false)
})

test('shows a flag that already loaded without waiting', () => {
  flags.loaded.set('US', 'data:image/png;base64,us')

  const { image, type } = mount()

  type('+1 212 555 0123')

  expect(image.getAttribute('src')).toBe('data:image/png;base64,us')
  expect(flags.requests.has('US')).toBe(false)
})
