// @vitest-environment jsdom
import type { LumenSecretValueRequestDetail } from '@santi020k/lumen-core'
import { afterEach, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenSecretValueElement } from './define.js'

const fakeSecret = 'sample-1234-not-real'

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const required = <T extends Element>(element: T | null | undefined): T => {
  if (!element) throw new Error('Expected SecretValue element part')

  return element
}

const isSecretValue = (element: Element): element is LumenSecretValueElement =>
  element instanceof LumenSecretValueElement

const fixture = (attributes: Record<string, string> = {}, source?: string) => {
  defineLumenElements(['SecretValue'])

  const element = document.createElement('lumen-secret-value')

  for (const [name, value] of Object.entries({ label: 'Account password', ...attributes })) {
    element.setAttribute(name, value)
  }

  if (source !== undefined) {
    const template = document.createElement('template')

    template.dataset.slot = 'secret-value-source'

    template.innerHTML = source

    element.append(template)
  }

  document.body.append(element)

  if (!isSecretValue(element)) throw new Error('Expected an upgraded SecretValue element')

  const part = (slot: string) => required(element.querySelector<HTMLElement>(`[data-slot="${slot}"]`))

  return {
    copyWrapper: element.querySelector<HTMLElement>('[data-slot="secret-value-copy"]'),
    element,
    error: part('secret-value-error'),
    label: part('secret-value-label'),
    mask: part('secret-value-mask'),
    status: part('secret-value-status'),
    text: part('secret-value-text'),
    toggle: required(element.querySelector<HTMLButtonElement>('[data-ui-secret-value-toggle]'))
  }
}

const isRequest = (event: Event): event is CustomEvent<LumenSecretValueRequestDetail> =>
  event instanceof CustomEvent && event.type === 'ui:secret-value-request'

const answer = (element: HTMLElement, value: Promise<string>) => {
  element.addEventListener('ui:secret-value-request', event => {
    if (isRequest(event)) event.detail.respondWith(value)
  })
}

test('renders a labelled, masked group with a disclosure toggle and no secret', () => {
  const { copyWrapper, element, label, mask, text, toggle } = fixture({ 'mask-length': '4' })

  expect(element.getAttribute('role')).toBe('group')
  expect(element.getAttribute('aria-labelledby')).toBe(label.id)
  expect(label.textContent).toBe('Account password')
  expect(mask.textContent).toBe('••••')
  expect(mask.getAttribute('aria-hidden')).toBe('true')
  expect(text.textContent).toBe('')
  expect(copyWrapper?.hidden).toBe(true)
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(toggle.getAttribute('aria-labelledby')?.split(' ')).toContain(label.id)
  expect(toggle.textContent).toBe('Show')
  expect(element.querySelector('lumen-copy-button')?.getAttribute('label')).toBe('Copy Account password')
})

test('reveals from a request event, exposes copy, and removes the secret on hide', async () => {
  const { copyWrapper, element, text, toggle } = fixture()

  answer(element, Promise.resolve(fakeSecret))
  toggle.click()

  await vi.waitFor(() => {
    expect(element.dataset.state).toBe('revealed')
  })
  expect(text.textContent).toBe(fakeSecret)
  expect(copyWrapper?.hidden).toBe(false)
  expect(toggle.textContent).toBe('Hide')
  expect(element.querySelector('lumen-copy-button')?.getAttribute('target')).toBe(`#${text.id}`)

  element.hide()
  expect(text.textContent).toBe('')
  expect(element.textContent).not.toContain(fakeSecret)
})

test('copies the revealed value through the composed CopyButton', async () => {
  const writeText = vi.fn(() => Promise.resolve())

  vi.stubGlobal('navigator', { clipboard: { writeText } })

  const { element, text } = fixture({}, fakeSecret)

  Object.defineProperty(text, 'innerText', { configurable: true, get: () => text.textContent })
  await element.reveal()
  required(element.querySelector<HTMLElement>('lumen-copy-button')).click()

  await vi.waitFor(() => {
    expect(writeText).toHaveBeenCalledWith(fakeSecret)
  })
})

test('shows a localized alert with retry when the request fails', async () => {
  const { element, error, toggle } = fixture({
    'error-label': 'No se pudo cargar.',
    'retry-label': 'Reintentar',
    'show-label': 'Mostrar'
  })

  expect(toggle.textContent).toBe('Mostrar')
  answer(element, Promise.reject(new Error('offline')))
  toggle.click()

  await vi.waitFor(() => {
    expect(element.dataset.state).toBe('error')
  })
  expect(error.getAttribute('role')).toBe('alert')
  expect(error.hidden).toBe(false)
  expect(error.textContent).toContain('No se pudo cargar.')
  expect(error.textContent).toContain('Reintentar')
})

test('auto-hides and drops the value on disconnect', async () => {
  vi.useFakeTimers()

  const { element, status, text } = fixture({ 'auto-hide-after': '500' }, fakeSecret)

  await element.reveal()
  expect(text.textContent).toBe(fakeSecret)
  vi.advanceTimersByTime(500)
  expect(element.dataset.state).toBe('hidden')
  expect(status.textContent).toBe('Value hidden')

  await element.reveal()
  element.remove()
  expect(text.textContent).toBe('')

  document.body.append(element)
  expect(element.dataset.state).toBe('hidden')
  expect(element.querySelectorAll('[data-slot="secret-value-display"]')).toHaveLength(1)
})

test('updates labels and mask from attributes and honors copy="false"', () => {
  const { element, label, mask, copyWrapper } = fixture({ copy: 'false' })

  expect(copyWrapper).toBeNull()
  element.setAttribute('label', 'Door PIN')
  element.setAttribute('mask', '****')
  expect(label.textContent).toBe('Door PIN')
  expect(mask.textContent).toBe('****')
})

test('restores the copy action when copy is enabled again', async () => {
  const { element, text, toggle } = fixture({ copy: 'false' }, 'demo-value')
  const copyWrapper = () => element.querySelector<HTMLElement>('[data-slot="secret-value-copy"]')

  expect(copyWrapper()).toBeNull()

  element.setAttribute('copy', 'true')

  expect(copyWrapper()?.hidden).toBe(true)
  expect(copyWrapper()?.querySelector('lumen-copy-button')?.getAttribute('label')).toBe('Copy Account password')

  element.setAttribute('copy', 'false')

  toggle.click()

  await vi.waitFor(() => {
    expect(element.dataset.state).toBe('revealed')
  })

  expect(copyWrapper()).toBeNull()

  element.removeAttribute('copy')

  expect(copyWrapper()?.hidden).toBe(false)
  expect(copyWrapper()?.querySelector('lumen-copy-button')?.getAttribute('target')).toBe(`#${text.id}`)
  expect(element.querySelectorAll('[data-slot="secret-value-copy"]')).toHaveLength(1)
})
