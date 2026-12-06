// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  createLumenSecretValueController,
  createLumenSecretValueMask,
  getLumenSecretValueCopyLabel,
  type LumenSecretValueController,
  type LumenSecretValueRequestDetail,
  lumenSecretValueLabels,
  resolveLumenSecretValueAutoHide,
  resolveLumenSecretValueLabels
} from './secret-value.js'

const fakeSecret = 'example-not-a-secret'
const controllers: LumenSecretValueController[] = []

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy()

  vi.useRealTimers()

  document.body.replaceChildren()
})

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected SecretValue fixture part')

  return element
}

const fixture = (attributes = '', source = '') => {
  document.body.innerHTML = `<div data-ui-secret-value role="group" aria-labelledby="label" ${attributes}>
    <span id="label" data-slot="secret-value-label">Account password</span>
    <span id="display" data-slot="secret-value-display">
      <span aria-hidden="true" data-slot="secret-value-mask">••••••••</span>
      <span data-slot="secret-value-hidden-text"></span>
      <span aria-hidden="true" data-slot="secret-value-spinner" hidden></span>
      <span id="text" data-slot="secret-value-text" hidden></span>
    </span>
    <button type="button" aria-controls="display" aria-expanded="false" aria-labelledby="toggle-label label" data-slot="button" data-ui-secret-value-toggle><span id="toggle-label" data-slot="secret-value-toggle-label">Show</span></button>
    <button type="button" data-slot="secret-value-copy" hidden>Copy</button>
    <span data-slot="secret-value-status" role="status"></span>
    <div data-slot="secret-value-error" role="alert" hidden><span data-slot="secret-value-error-message"></span><button type="button" data-slot="button" data-ui-secret-value-retry><span data-slot="secret-value-retry-label"></span></button></div>
    ${source}
  </div>`

  const root = required(document.querySelector<HTMLElement>('[data-ui-secret-value]'))
  const controller = createLumenSecretValueController(root)

  controllers.push(controller)

  return {
    controller,
    copy: required(root.querySelector<HTMLButtonElement>('[data-slot="secret-value-copy"]')),
    error: required(root.querySelector<HTMLElement>('[data-slot="secret-value-error"]')),
    mask: required(root.querySelector<HTMLElement>('[data-slot="secret-value-mask"]')),
    retry: required(root.querySelector<HTMLButtonElement>('[data-ui-secret-value-retry]')),
    root,
    spinner: required(root.querySelector<HTMLElement>('[data-slot="secret-value-spinner"]')),
    status: required(root.querySelector<HTMLElement>('[data-slot="secret-value-status"]')),
    text: required(root.querySelector<HTMLElement>('[data-slot="secret-value-text"]')),
    toggle: required(root.querySelector<HTMLButtonElement>('[data-ui-secret-value-toggle]'))
  }
}

const isRequestDetail = (detail: unknown): detail is LumenSecretValueRequestDetail =>
  typeof detail === 'object' && detail !== null && 'respondWith' in detail && typeof detail.respondWith === 'function'

const respond = (root: HTMLElement, value: () => unknown) => {
  const listener = vi.fn((event: Event) => {
    if (!(event instanceof CustomEvent) || !isRequestDetail(event.detail)) return

    // Reflect.apply exercises untyped JavaScript consumers that respond with malformed values.
    Reflect.apply(event.detail.respondWith, undefined, [value()])
  })

  root.addEventListener('ui:secret-value-request', listener)

  return listener
}

test('creates fixed masks that never reflect the secret length', () => {
  expect(createLumenSecretValueMask()).toBe('••••••••')
  expect(createLumenSecretValueMask({ maskLength: 4 })).toBe('••••')
  expect(createLumenSecretValueMask({ maskLength: '3' })).toBe('•••')
  expect(createLumenSecretValueMask({ mask: '****' })).toBe('****')
  expect(createLumenSecretValueMask({ mask: '   ', maskLength: 2 })).toBe('••')
  expect(createLumenSecretValueMask({ maskLength: 10_000 })).toHaveLength(64)

  for (const malformed of [0, -3, 2.5, Number.NaN, 'many', null]) {
    expect(createLumenSecretValueMask({ maskLength: malformed })).toBe('••••••••')
  }
})

test('resolves labels, copy names, and auto-hide durations defensively', () => {
  expect(resolveLumenSecretValueLabels({ hide: 'Ocultar', show: ' ' })).toEqual({
    ...lumenSecretValueLabels,
    hide: 'Ocultar'
  })
  expect(getLumenSecretValueCopyLabel({ copy: 'Copy' }, 'Account password')).toBe('Copy Account password')
  expect(resolveLumenSecretValueAutoHide('1500')).toBe(1500)
  expect(resolveLumenSecretValueAutoHide(250.4)).toBe(250)

  for (const disabled of [0, -1, '', 'soon', Number.POSITIVE_INFINITY, undefined, {}]) {
    expect(resolveLumenSecretValueAutoHide(disabled)).toBeUndefined()
  }
})

test('starts masked without the secret in the accessibility tree', () => {
  const { copy, root, text, toggle } = fixture('', `<template data-slot="secret-value-source">${fakeSecret}</template>`)

  expect(root.dataset.state).toBe('hidden')
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(text.hidden).toBe(true)
  expect(text.textContent).toBe('')
  expect(copy.hidden).toBe(true)
  expect(root.textContent).not.toContain(fakeSecret)
  expect(root.querySelector('[data-slot="secret-value-hidden-text"]')?.textContent).toBe('Value hidden')
})

test('reveals an explicitly embedded template value, offers copy, and clears it on hide', () => {
  const { copy, mask, root, text, toggle } = fixture(
    '',
    `<template data-slot="secret-value-source">${fakeSecret}</template>`
  )
  const changes: string[] = []

  root.addEventListener('ui:secret-value-change', event => {
    if (event instanceof CustomEvent) changes.push(JSON.stringify(event.detail))
  })

  toggle.click()

  expect(root.dataset.state).toBe('revealed')
  expect(text.textContent).toBe(fakeSecret)
  expect(text.hidden).toBe(false)
  expect(mask.hidden).toBe(true)
  expect(copy.hidden).toBe(false)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(toggle.textContent).toBe('Hide')

  toggle.click()

  expect(root.dataset.state).toBe('hidden')
  expect(text.textContent).toBe('')
  expect(copy.hidden).toBe(true)
  expect(toggle.textContent).toBe('Show')
  expect(changes).toEqual(['{"state":"revealed"}', '{"state":"hidden"}'])
})

test('requests the value, shows a busy loading state, then reveals the response', async () => {
  const { root, spinner, status, text, toggle } = fixture('data-ui-secret-value-loading-label="Loading password"')
  let resolve: (value: string) => void = () => undefined
  const listener = respond(
    root,
    () =>
      new Promise<string>(_resolve => {
        resolve = _resolve
      })
  )

  toggle.click()

  expect(listener).toHaveBeenCalledOnce()
  expect(root.dataset.state).toBe('loading')
  expect(root.getAttribute('aria-busy')).toBe('true')
  expect(spinner.hidden).toBe(false)
  expect(status.textContent).toBe('Loading password')

  resolve(fakeSecret)
  await vi.waitFor(() => {
    expect(root.dataset.state).toBe('revealed')
  })

  expect(root.hasAttribute('aria-busy')).toBe(false)
  expect(spinner.hidden).toBe(true)
  expect(text.textContent).toBe(fakeSecret)
  expect(status.textContent).toBe('')
})

test('a canceled request keeps the value hidden without an error', () => {
  const { error, root, toggle } = fixture()

  root.addEventListener('ui:secret-value-request', event => {
    event.preventDefault()
  })

  toggle.click()

  expect(root.dataset.state).toBe('hidden')
  expect(error.hidden).toBe(true)
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
})

test('reports an unanswered request and rejected or malformed responses without exposing the reason', async () => {
  const { error, root, toggle } = fixture()

  toggle.click()

  expect(root.dataset.state).toBe('error')
  expect(error.hidden).toBe(false)
  expect(error.textContent).toContain('Could not load the value.')
  expect(error.textContent).toContain('Try again')

  toggle.click()
  expect(root.dataset.state).toBe('hidden')

  const listener = respond(root, () => Promise.reject(new Error(`server said ${fakeSecret}`)))

  toggle.click()
  await vi.waitFor(() => {
    expect(root.dataset.state).toBe('error')
  })
  expect(root.textContent).not.toContain(fakeSecret)
  expect(listener).toHaveBeenCalledOnce()

  root.removeEventListener('ui:secret-value-request', listener)

  respond(root, () => Promise.resolve(42))

  toggle.click()
  toggle.click()
  await vi.waitFor(() => {
    expect(root.dataset.state).toBe('error')
  })
})

test('an unexpected reveal failure shows the error state and is reported to the platform', async () => {
  const { error, root, toggle } = fixture('', `<template data-slot="secret-value-source">${fakeSecret}</template>`)
  const view = root.ownerDocument.defaultView

  if (view === null) throw new Error('The fixture needs a window')

  const failure = new Error('template unavailable')
  const reportError = vi.fn<(error: unknown) => void>()
  const content = vi.spyOn(HTMLTemplateElement.prototype, 'content', 'get').mockImplementation(() => {
    throw failure
  })

  Object.defineProperty(view, 'reportError', { configurable: true, value: reportError, writable: true })

  try {
    toggle.click()

    await vi.waitFor(() => {
      expect(root.dataset.state).toBe('error')
    })
    expect(error.hidden).toBe(false)
    expect(reportError).toHaveBeenCalledExactlyOnceWith(failure)
  } finally {
    content.mockRestore()
    Reflect.deleteProperty(view, 'reportError')
  }
})

test('retry moves focus to the persistent toggle and requests again', async () => {
  const { retry, root, text, toggle } = fixture()
  let attempts = 0

  respond(root, () => {
    attempts += 1

    return attempts === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(fakeSecret)
  })

  toggle.click()
  await vi.waitFor(() => {
    expect(root.dataset.state).toBe('error')
  })

  retry.focus()
  retry.click()

  expect(document.activeElement).toBe(toggle)
  await vi.waitFor(() => {
    expect(root.dataset.state).toBe('revealed')
  })
  expect(text.textContent).toBe(fakeSecret)
  expect(attempts).toBe(2)
})

test('drops a response that arrives after the user hides the value', async () => {
  const { root, text, toggle } = fixture()
  let resolve: (value: string) => void = () => undefined

  respond(
    root,
    () =>
      new Promise<string>(_resolve => {
        resolve = _resolve
      })
  )

  toggle.click()
  toggle.click()
  resolve(fakeSecret)
  await Promise.resolve()
  await Promise.resolve()

  expect(root.dataset.state).toBe('hidden')
  expect(text.textContent).toBe('')
})

test('discards loaded values on hide by default and caches them only when requested', async () => {
  const uncached = fixture()
  let requests = 0

  respond(uncached.root, () => {
    requests += 1

    return Promise.resolve(fakeSecret)
  })

  uncached.toggle.click()
  await vi.waitFor(() => {
    expect(uncached.root.dataset.state).toBe('revealed')
  })
  uncached.toggle.click()
  uncached.toggle.click()
  await vi.waitFor(() => {
    expect(uncached.root.dataset.state).toBe('revealed')
  })
  expect(requests).toBe(2)

  document.body.replaceChildren()

  const cached = fixture('data-ui-secret-value-cache-on-hide="true"')
  let cachedRequests = 0

  respond(cached.root, () => {
    cachedRequests += 1

    return Promise.resolve(fakeSecret)
  })

  cached.toggle.click()
  await vi.waitFor(() => {
    expect(cached.root.dataset.state).toBe('revealed')
  })
  cached.toggle.click()
  expect(cached.text.textContent).toBe('')
  cached.toggle.click()
  expect(cached.root.dataset.state).toBe('revealed')
  expect(cached.text.textContent).toBe(fakeSecret)
  expect(cachedRequests).toBe(1)
})

test('automatically hides after the configured delay and announces it', () => {
  const { root, status, text, toggle } = fixture(
    'auto-hide-after="1000"',
    `<template data-slot="secret-value-source">${fakeSecret}</template>`
  )

  toggle.click()
  expect(root.dataset.state).toBe('revealed')

  vi.advanceTimersByTime(999)
  expect(root.dataset.state).toBe('revealed')

  vi.advanceTimersByTime(1)
  expect(root.dataset.state).toBe('hidden')
  expect(text.textContent).toBe('')
  expect(status.textContent).toBe('Value hidden')
})

test('destroy clears revealed content and ignores later interaction', () => {
  const { controller, root, text, toggle } = fixture(
    '',
    `<template data-slot="secret-value-source">${fakeSecret}</template>`
  )

  toggle.click()
  controller.destroy()

  expect(text.textContent).toBe('')

  toggle.click()
  expect(root.textContent).not.toContain(fakeSecret)
})

test('the programmatic API reveals and hides', async () => {
  const { controller, root } = fixture('', `<template data-slot="secret-value-source">${fakeSecret}</template>`)

  await controller.reveal()
  expect(controller.state).toBe('revealed')

  controller.hide()
  expect(controller.state).toBe('hidden')
  expect(root.textContent).not.toContain(fakeSecret)
})
