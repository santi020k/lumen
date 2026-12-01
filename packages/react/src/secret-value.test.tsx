// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { SecretValue } from './secret-value.js'

const fakeSecret = 'illustrative-4242-not-real'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const part = (slot: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)

  if (!element) throw new Error(`Expected ${slot}`)

  return element
}

const toggle = (): HTMLButtonElement => {
  const element = container.querySelector<HTMLButtonElement>('[data-ui-secret-value-toggle]')

  if (!element) throw new Error('Expected toggle')

  return element
}

const click = async (element: HTMLElement) => {
  await act(async () => {
    element.click()
    await Promise.resolve()
  })
}

test('starts masked with a labelled disclosure and keeps the value out of the DOM', () => {
  act(() => {
    root.render(<SecretValue label="Account password" maskLength={6} value={fakeSecret} />)
  })

  const group = part('secret-value')

  expect(group.getAttribute('role')).toBe('group')
  expect(group.getAttribute('aria-labelledby')).toBe(part('secret-value-label').id)
  expect(part('secret-value-mask').textContent).toBe('••••••')
  expect(part('secret-value-mask').getAttribute('aria-hidden')).toBe('true')
  expect(toggle().getAttribute('aria-expanded')).toBe('false')
  expect(toggle().getAttribute('aria-labelledby')).toContain(part('secret-value-label').id)
  expect(toggle().textContent).toBe('Show')
  expect(container.textContent).not.toContain(fakeSecret)
  expect(container.innerHTML).not.toContain(fakeSecret)
  expect(container.querySelector('[data-slot="secret-value-copy"]')).toBeNull()
})

test('reveals a supplied value, offers copy, and removes both on hide', async () => {
  const onStateChange = vi.fn()

  act(() => {
    root.render(<SecretValue label="Door PIN" onStateChange={onStateChange} value={fakeSecret} />)
  })

  await click(toggle())

  expect(part('secret-value-text').textContent).toBe(fakeSecret)
  expect(toggle().getAttribute('aria-expanded')).toBe('true')
  expect(toggle().textContent).toBe('Hide')
  expect(part('secret-value-copy').querySelector('button')?.getAttribute('aria-label')).toBe('Copy Door PIN')

  await click(toggle())

  expect(container.textContent).not.toContain(fakeSecret)
  expect(container.querySelector('[data-slot="secret-value-copy"]')).toBeNull()
  expect(onStateChange.mock.calls).toEqual([['revealed'], ['hidden']])
})

test('copies the revealed value, never the mask', async () => {
  const writeText = vi.fn(() => Promise.resolve())

  vi.stubGlobal('navigator', { clipboard: { writeText } })

  act(() => {
    root.render(<SecretValue label="Door PIN" value={fakeSecret} />)
  })

  await click(toggle())

  const copy = part('secret-value-copy').querySelector('button')

  if (!copy) throw new Error('Expected copy button')

  await click(copy)

  expect(writeText).toHaveBeenCalledWith(fakeSecret)
})

test('loads on first reveal with a busy state and discards the value on hide by default', async () => {
  let resolve: (value: string) => void = () => undefined
  const loadValue = vi.fn(
    () =>
      new Promise<string>(_resolve => {
        resolve = _resolve
      })
  )

  act(() => {
    root.render(<SecretValue label="API key" loadValue={loadValue} />)
  })

  await click(toggle())

  expect(loadValue).toHaveBeenCalledOnce()
  expect(part('secret-value').getAttribute('aria-busy')).toBe('true')
  expect(part('secret-value-spinner').hidden).toBe(false)
  expect(part('secret-value-status').textContent).toBe('Loading value')

  await act(async () => {
    resolve(fakeSecret)
    await Promise.resolve()
  })

  expect(part('secret-value').hasAttribute('aria-busy')).toBe(false)
  expect(part('secret-value-text').textContent).toBe(fakeSecret)

  await click(toggle())
  loadValue.mockImplementation(() => Promise.resolve(fakeSecret))
  await click(toggle())
  await act(async () => {
    await Promise.resolve()
  })

  expect(loadValue).toHaveBeenCalledTimes(2)
})

test('caches a loaded value across hides when cacheOnHide is set', async () => {
  const loadValue = vi.fn(() => Promise.resolve(fakeSecret))

  act(() => {
    root.render(<SecretValue cacheOnHide label="API key" loadValue={loadValue} />)
  })

  await click(toggle())
  await act(async () => {
    await Promise.resolve()
  })
  await click(toggle())
  expect(container.textContent).not.toContain(fakeSecret)
  await click(toggle())

  expect(part('secret-value-text').textContent).toBe(fakeSecret)
  expect(loadValue).toHaveBeenCalledOnce()
})

test('shows an alert with retry, reports the error, and recovers', async () => {
  const onLoadError = vi.fn()
  const loadValue = vi
    .fn<() => Promise<string>>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(fakeSecret)

  act(() => {
    root.render(
      <SecretValue
        label="API key"
        labels={{ error: 'Could not load the key.', retry: 'Retry' }}
        loadValue={loadValue}
        onLoadError={onLoadError}
      />
    )
  })

  await click(toggle())
  await act(async () => {
    await Promise.resolve()
  })

  const error = part('secret-value-error')

  expect(error.getAttribute('role')).toBe('alert')
  expect(error.hidden).toBe(false)
  expect(error.textContent).toContain('Could not load the key.')
  expect(onLoadError).toHaveBeenCalledWith(expect.any(Error))

  const retry = container.querySelector<HTMLButtonElement>('[data-ui-secret-value-retry]')

  if (!retry) throw new Error('Expected retry')

  retry.focus()
  await click(retry)
  await act(async () => {
    await Promise.resolve()
  })

  expect(document.activeElement).toBe(toggle())
  expect(part('secret-value-text').textContent).toBe(fakeSecret)
  expect(part('secret-value-error').hidden).toBe(true)
})

test('ignores a load that resolves after the value was hidden', async () => {
  let resolve: (value: string) => void = () => undefined

  act(() => {
    root.render(
      <SecretValue
        label="API key"
        loadValue={() =>
          new Promise<string>(_resolve => {
            resolve = _resolve
          })
        }
      />
    )
  })

  await click(toggle())
  await click(toggle())
  await act(async () => {
    resolve(fakeSecret)
    await Promise.resolve()
  })

  expect(part('secret-value').dataset.state).toBe('hidden')
  expect(container.textContent).not.toContain(fakeSecret)
})

test('auto-hides after the configured delay, announces it, and returns focus from copy', async () => {
  vi.useFakeTimers()

  act(() => {
    root.render(<SecretValue autoHideAfter={1000} label="Door PIN" value={fakeSecret} />)
  })

  await click(toggle())
  part('secret-value-copy').querySelector('button')?.focus()

  act(() => {
    vi.advanceTimersByTime(1000)
  })

  expect(part('secret-value').dataset.state).toBe('hidden')
  expect(container.textContent).not.toContain(fakeSecret)
  expect(part('secret-value-status').textContent).toBe('Value hidden')
  expect(document.activeElement).toBe(toggle())
})
