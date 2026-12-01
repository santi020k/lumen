// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { LumenSecretValueRequestDetail } from '@santi020k/lumen-core'
import { afterEach, expect, test, vi } from 'vitest'

import { initCopyButtons } from './runtime/features/code.js'
import { cleanupSecretValues, initSecretValues } from './runtime/features/secret-value.js'

const fakeSecret = 'demo-0000-not-real'

const isRequest = (event: Event): event is CustomEvent<LumenSecretValueRequestDetail> =>
  event instanceof CustomEvent && event.type === 'ui:secret-value-request'

afterEach(() => {
  cleanupSecretValues()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const markup = (
  attributes = '',
  source = ''
) => `<div data-ui-secret-value data-slot="secret-value" role="group" aria-labelledby="pin-label" ${attributes}>
  <span id="pin-label" data-slot="secret-value-label">Door PIN</span>
  <span id="pin-display" data-slot="secret-value-display">
    <span aria-hidden="true" data-slot="secret-value-mask">••••</span>
    <span class="ui-sr-only" data-slot="secret-value-hidden-text">Value hidden</span>
    <span aria-hidden="true" class="ui-spinner" data-slot="secret-value-spinner" hidden></span>
    <span id="pin-text" data-slot="secret-value-text" hidden></span>
  </span>
  <span data-slot="secret-value-actions" hidden>
    <button type="button" class="ui-button" aria-controls="pin-display" aria-expanded="false" aria-labelledby="pin-toggle pin-label" data-slot="button" data-ui-secret-value-toggle><span id="pin-toggle" data-slot="secret-value-toggle-label">Show</span></button>
    <span data-slot="secret-value-copy" hidden>
      <button type="button" class="ui-button ui-copy-button" aria-label="Copy Door PIN" data-copy-label="Copy Door PIN" data-copy-target="#pin-text" data-copy-reset-after="0" data-slot="copy-button" data-state="idle" data-ui-copy-button><span data-slot="copy-idle">Copy</span></button>
    </span>
  </span>
  <span data-slot="secret-value-status" role="status"></span>
  <div data-slot="secret-value-error" role="alert" hidden><span data-slot="secret-value-error-message"></span><button type="button" data-slot="button" data-ui-secret-value-retry>Try again</button></div>
  ${source}
</div>`

const parts = (root: Element) => {
  const toggle = root.querySelector<HTMLButtonElement>('[data-ui-secret-value-toggle]')
  const text = root.querySelector<HTMLElement>('[data-slot="secret-value-text"]')
  const copy = root.querySelector<HTMLButtonElement>('[data-ui-copy-button]')
  const copyWrapper = root.querySelector<HTMLElement>('[data-slot="secret-value-copy"]')

  if (!toggle || !text || !copy || !copyWrapper) throw new Error('Expected SecretValue runtime fixture')

  return { copy, copyWrapper, text, toggle }
}

test('enhances authored Astro markup once and reveals an opted-in template value', () => {
  document.body.innerHTML = markup('', `<template data-slot="secret-value-source">${fakeSecret}</template>`)

  const root = document.querySelector<HTMLElement>('[data-ui-secret-value]')

  if (!root) throw new Error('Expected root')

  const { copyWrapper, text, toggle } = parts(root)
  const changes = vi.fn()

  root.addEventListener('ui:secret-value-change', changes)
  initSecretValues(document)
  initSecretValues(document)

  toggle.click()

  expect(root.dataset.state).toBe('revealed')
  expect(text.textContent).toBe(fakeSecret)
  expect(copyWrapper.hidden).toBe(false)
  expect(changes).toHaveBeenCalledOnce()
})

test('the copy action copies the revealed value, never the mask', async () => {
  const writeText = vi.fn(() => Promise.resolve())

  vi.stubGlobal('navigator', { clipboard: { writeText } })
  document.body.innerHTML = markup('', `<template data-slot="secret-value-source">${fakeSecret}</template>`)

  const root = document.querySelector<HTMLElement>('[data-ui-secret-value]')

  if (!root) throw new Error('Expected root')

  const { copy, text, toggle } = parts(root)

  // jsdom does not implement innerText, which the copy runtime reads from its target.
  Object.defineProperty(text, 'innerText', { configurable: true, get: () => text.textContent })
  initSecretValues(document)
  initCopyButtons(document)
  toggle.click()
  copy.click()

  await vi.waitFor(() => {
    expect(writeText).toHaveBeenCalledWith(fakeSecret)
  })
  expect(writeText).not.toHaveBeenCalledWith(expect.stringContaining('•'))
})

test('requests a value from the host when nothing is embedded', async () => {
  document.body.innerHTML = markup()

  const root = document.querySelector<HTMLElement>('[data-ui-secret-value]')

  if (!root) throw new Error('Expected root')

  const { text, toggle } = parts(root)

  document.addEventListener(
    'ui:secret-value-request',
    event => {
      if (isRequest(event)) event.detail.respondWith(Promise.resolve(fakeSecret))
    },
    { once: true }
  )

  initSecretValues(document)
  toggle.click()

  await vi.waitFor(() => {
    expect(text.textContent).toBe(fakeSecret)
  })
})

test('leaves Elements and React owned instances to their adapters', () => {
  document.body.innerHTML = `<div data-ui-owner="react">${markup('', `<template data-slot="secret-value-source">${fakeSecret}</template>`)}</div>`

  const root = document.querySelector<HTMLElement>('[data-ui-secret-value]')

  if (!root) throw new Error('Expected root')

  initSecretValues(document)
  parts(root).toggle.click()

  expect(root.dataset.state).toBeUndefined()
  expect(parts(root).text.textContent).toBe('')
})

test('the Astro component only serializes a value after an explicit opt-in', async () => {
  const source = await readFile(
    join(dirname(fileURLToPath(import.meta.url)), 'components', 'SecretValue.astro'),
    'utf8'
  )

  expect(source).toContain('if (value !== undefined && !embedValue)')
  expect(source).toContain(
    '{embedValue && value !== undefined && <template data-slot="secret-value-source">{value}</template>}'
  )
  expect(source).toContain('aria-expanded="false"')
  expect(source).toContain(`target={\`#\${textId}\`}`)
  expect(source).not.toMatch(/console\./u)
})

test('keeps actions hidden until the runtime enhances the markup', async () => {
  const component = await readFile(
    join(dirname(fileURLToPath(import.meta.url)), 'components', 'SecretValue.astro'),
    'utf8'
  )

  expect(component).toContain('<span class="ui-secret-value__actions" data-slot="secret-value-actions" hidden>')
  // Source comments use JSX syntax so they are not sent in page source.
  expect(component).not.toContain('<!--')

  document.body.innerHTML = markup()

  const actions = document.querySelector<HTMLElement>('[data-slot="secret-value-actions"]')

  if (!actions) throw new Error('Expected actions')

  expect(actions.hidden).toBe(true)

  initSecretValues(document)

  expect(actions.hidden).toBe(false)
})

test('cleanupSecretValues destroys controllers and initSecretValues prunes detached roots', () => {
  document.body.innerHTML = [
    markup('id="first-secret"', `<template data-slot="secret-value-source">${fakeSecret}</template>`),
    markup('id="second-secret"', `<template data-slot="secret-value-source">${fakeSecret}</template>`)
  ].join('')

  const first = document.getElementById('first-secret')
  const second = document.getElementById('second-secret')

  if (!first || !second) throw new Error('Expected secret value roots')

  initSecretValues(document)

  const firstToggle = parts(first).toggle
  const secondToggle = parts(second).toggle

  first.remove()
  initSecretValues(document)

  firstToggle.click()
  expect(parts(first).text.textContent).toBe('')

  document.body.append(first)
  initSecretValues(document)
  firstToggle.click()
  expect(parts(first).text.textContent).toBe(fakeSecret)

  cleanupSecretValues()

  secondToggle.click()
  expect(parts(second).text.textContent).toBe('')

  initSecretValues(document)
  secondToggle.click()
  expect(parts(second).text.textContent).toBe(fakeSecret)
})
