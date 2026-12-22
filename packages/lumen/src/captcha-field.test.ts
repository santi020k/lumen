// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { afterEach, expect, test, vi } from 'vitest'

import {
  bindCaptchaField,
  type CaptchaCallbacks
} from '../templates/shared/dom/captcha-field/src/lumen/captcha-controller.js'

const markup = readFileSync(
  resolve(import.meta.dirname, '../templates/elements/captcha-field/src/lumen/captcha-field.html'),
  'utf8'
)

const field = () => {
  const form = document.createElement('form')
  form.innerHTML = markup
  document.body.append(form)

  const root = form.querySelector<HTMLElement>('lumen-field')
  const retry = form.querySelector<HTMLElement>('lumen-button')
  const group = form.querySelector('fieldset')
  const message = form.querySelector('[data-captcha-message]')

  if (!root || !retry || !group || !message) throw new Error('Missing captcha controls')

  return { form, group, message, retry, root, token: () => new FormData(form).get('captcha-token') }
}

afterEach(() => {
  document.body.replaceChildren()
})

test('retries an expired challenge with a fresh container and ignores stale callbacks', async () => {
  const { group, message, retry, root, token } = field()
  const attempts: CaptchaCallbacks[] = []
  const containers: HTMLElement[] = []
  const cleanup = vi.fn()
  const change = vi.fn()
  const dispose = bindCaptchaField(
    root,
    (container, callbacks) => {
      containers.push(container)
      attempts.push(callbacks)

      return cleanup
    },
    change
  )

  await Promise.resolve()
  expect(group.dataset.captchaStatus).toBe('loading')
  attempts[0]?.onReady()
  expect(group.dataset.captchaStatus).toBe('ready')
  attempts[0]?.onVerify('first')
  attempts[0]?.onReady()
  expect(message.textContent).toBe('Check complete.')
  expect(token()).toBe('first')
  attempts[0]?.onExpire()
  expect(cleanup).toHaveBeenCalledTimes(1)
  expect(change).toHaveBeenLastCalledWith(undefined)
  expect(token()).toBe('')
  expect(message.textContent).toBe('The check expired.')
  retry.click()
  expect(containers[0]).not.toBe(containers[1])
  expect(containers[0]?.isConnected).toBe(false)
  expect(document.activeElement).toBe(root.querySelector('[data-captcha-slot]'))
  attempts[1]?.onVerify('second')
  attempts[0]?.onError()
  attempts[0]?.onVerify('stale')
  expect(token()).toBe('second')
  dispose()
  dispose()
  attempts[1]?.onVerify('late')
  await Promise.resolve()
  expect(cleanup).toHaveBeenCalledTimes(2)
  expect(token()).toBe('')
})

test('cleans up delayed mounts after rebinding and clears a verified token on form reset', async () => {
  const { form, group, root, token } = field()
  const cleanup = vi.fn()
  const first = bindCaptchaField(root, async () => {
    await Promise.resolve()
    return cleanup
  })
  const attempts: CaptchaCallbacks[] = []
  const dispose = bindCaptchaField(root, (_container, callbacks) => {
    attempts.push(callbacks)
    return cleanup
  })

  first()
  await Promise.resolve()
  await Promise.resolve()
  expect(cleanup).toHaveBeenCalledTimes(1)
  attempts[0]?.onVerify('token')
  expect(token()).toBe('token')
  form.reset()
  await Promise.resolve()
  expect(token()).toBe('')
  expect(group.dataset.captchaStatus).toBe('loading')
  expect(attempts).toHaveLength(2)
  dispose()
})

test('a throwing widget disposer still clears the token and detaches the old widget', async () => {
  const { root, token } = field()
  const dispose = bindCaptchaField(root, (_container, callbacks) => {
    callbacks.onVerify('verified')

    return () => {
      throw new Error('Widget already removed')
    }
  })

  await Promise.resolve()
  expect(token()).toBe('verified')
  expect(dispose).toThrow('Widget already removed')
  expect(token()).toBe('')
  expect(root.querySelector('[data-captcha-slot]')?.childElementCount).toBe(0)
})

test('a rejected widget mount clears any early token and makes retry available', async () => {
  const { group, message, retry, root, token } = field()
  const dispose = bindCaptchaField(root, (_container, callbacks) => {
    callbacks.onVerify('early')
    throw new Error('The widget failed to load.')
  })

  await Promise.resolve()
  expect(token()).toBe('')
  expect(message.textContent).toBe('The check could not load.')
  expect(group.dataset.captchaStatus).toBe('failed')
  expect(retry.closest('[hidden]')).toBeNull()
  dispose()
})
