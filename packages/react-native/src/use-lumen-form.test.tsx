import { act, useLayoutEffect } from 'react'
import { createRoot, type Root } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { type LumenFormOptions, type LumenFormState, useLumenForm } from './use-lumen-form.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const deferred = <Value,>() => {
  let complete: (value: Value) => void = () => undefined
  const promise = new Promise<Value>(resolve => {
    complete = resolve
  })
  return { promise, resolve: complete }
}

let root: Root | undefined
let form: LumenFormState
type ScreenProps = Omit<LumenFormOptions, 'failureMessage'>

const Screen = (options: ScreenProps) => {
  const current = useLumenForm({ ...options, failureMessage: 'Could not save.' })
  useLayoutEffect(() => {
    form = current
  })
  return null
}

const mount = (options: ScreenProps) => {
  const screen = createRoot()
  root = screen
  act(() => {
    screen.render(<Screen {...options} />)
  })
}

const unmount = () => {
  root?.unmount()
  root = undefined
}

afterEach(() => {
  act(unmount)
})

test('validation blocks saving and a correction clears only its own messages', async () => {
  const save = vi.fn(() => null)
  mount({ submit: save, validate: () => ({ email: [' Required ', 'Too short'], password: 'Choose a password' }) })
  await act(async () => {
    expect(await form.submit()).toBe(false)
  })
  expect(save).not.toHaveBeenCalled()
  expect(form.field('email')).toEqual({ errorMessage: 'Required' })
  act(() => {
    form.edit('email')
  })
  expect(form.field('email')).toEqual({})
  expect(form.errors.fields).toEqual([{ name: 'password', message: 'Choose a password' }])
  expect(form.status).toBe('error')
})

test('one save starts even with two immediate presses and errors return to the summary and field', async () => {
  const save = vi.fn(() => Promise.resolve({ fields: [{ name: ' user ', message: ' Taken ' }], form: ' Invalid ' }))
  mount({ submit: save })
  await act(async () => {
    expect(await Promise.all([form.submit(), form.submit()])).toEqual([false, false])
  })
  expect(save).toHaveBeenCalledTimes(1)
  expect(form.errors).toEqual({ fields: [{ name: 'user', message: 'Taken' }], form: ['Invalid'] })
  expect(form.field('user')).toEqual({ errorMessage: 'Taken' })
  expect(form.pending).toBe(false)
})

test('reset invalidates a late save without unlocking a second attempt', async () => {
  const first = deferred<{ email: string }>()
  const second = deferred<void>()
  const signals: AbortSignal[] = []
  mount({
    submit: signal => {
      signals.push(signal)
      return signals.length === 1 ? first.promise : second.promise
    }
  })
  act(() => {
    void form.submit()
  })
  expect(form.pending).toBe(true)
  act(() => {
    form.reset()
    void form.submit()
  })
  expect(signals[0]?.aborted).toBe(true)
  await act(async () => {
    first.resolve({ email: 'Stale' })
    await first.promise
  })
  expect(form.pending).toBe(true)
  expect(form.errors.fields).toEqual([])
  await act(async () => {
    expect(await form.submit()).toBe(false)
    second.resolve()
  })
  expect(signals).toHaveLength(2)
  expect(form.status).toBe('success')
})

test('editing during validation prevents a stale save, and leaving aborts the current check', async () => {
  const check = deferred<void>()
  const save = vi.fn(() => null)
  const signals: AbortSignal[] = []
  mount({
    submit: save,
    validate: signal => {
      signals.push(signal)
      return check.promise
    }
  })
  act(() => {
    void form.submit()
  })
  expect(form.status).toBe('validating')
  await act(async () => {
    form.edit('user')
    check.resolve()
    await check.promise
  })
  expect(signals[0]?.aborted).toBe(true)
  expect(form.status).toBe('idle')
  act(() => {
    void form.submit()
    unmount()
  })
  expect(signals[1]?.aborted).toBe(true)
  expect(save).not.toHaveBeenCalled()
})

test('a failed request uses the supplied message and a retry clears it', async () => {
  const submit = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error('Private')).mockResolvedValue(undefined)
  mount({ submit })
  await act(async () => {
    expect(await form.submit()).toBe(false)
  })
  expect(form.errors.form).toEqual(['Could not save.'])
  await act(async () => {
    expect(await form.submit()).toBe(true)
  })
  expect(form.errors.form).toEqual([])
})
