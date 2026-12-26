import { expect, test, vi } from 'vitest'

import {
  type LumenFormErrors,
  LumenFormState,
  LumenSubmitStatus,
  lumenSummaryRows
} from '../src/main/ets/components/FormState'

const empty: LumenFormErrors = { fields: [], form: [] }
const returned: LumenFormErrors = {
  fields: [
    { name: ' email ', label: ' Address ', message: ' Taken ' },
    { name: 'email', message: 'Use a work address' },
    { name: 'city', message: 'Unavailable', focusable: false },
    { name: ' ', message: 'Ignore' },
    { name: 'plan', message: ' ' }
  ],
  form: [' ', ' Update your details ']
}
const failureMessage = 'Try again'

test('normalizes field and form errors without making non-focusable rows actionable', () => {
  expect(lumenSummaryRows(returned)).toEqual([
    { name: '', message: 'Update your details' },
    { name: 'email', message: 'Address: Taken' },
    { name: 'email', message: 'Use a work address' },
    { name: '', message: 'Unavailable' }
  ])
})

test('local validation prevents a save and editing preserves unrelated messages', async () => {
  const form = new LumenFormState()
  const submit = vi.fn(() => Promise.resolve(empty))
  expect(await form.submit({ failureMessage, submit, validate: () => returned })).toBe(false)
  expect(submit).not.toHaveBeenCalled()
  expect(form.message('email')).toBe('Taken')
  form.edit('email')
  expect(form.message('email')).toBe('')
  expect(form.errors.fields).toHaveLength(1)
  expect(form.message('city')).toBe('Unavailable')
  expect(form.errors.form).toEqual(['Update your details'])
  expect(form.status).toBe(LumenSubmitStatus.Invalid)
  expect(await form.submit({ failureMessage, submit })).toBe(true)
  expect(form.errors).toEqual(empty)
  expect(form.status).toBe(LumenSubmitStatus.Succeeded)
})

test('a repeated tap does not save twice, and reset discards the previous result', async () => {
  const form = new LumenFormState()
  const submit = vi.fn(() => Promise.resolve(returned))
  const first = form.submit({ failureMessage, submit })
  const second = form.submit({ failureMessage, submit })
  expect(form.pending).toBe(true)
  form.reset()
  expect(await first).toBe(false)
  expect(await second).toBe(false)
  expect(submit).toHaveBeenCalledTimes(1)
  expect(form.status).toBe(LumenSubmitStatus.Idle)
  expect(form.errors).toEqual(empty)
})

test('discarding a late failure leaves the next save free to return its own messages', async () => {
  const form = new LumenFormState()
  const stale = form.submit({ failureMessage, submit: () => Promise.reject(new Error('stale')) })
  form.edit('email')
  const latest = form.submit({ failureMessage, submit: () => Promise.resolve(returned) })
  expect(await stale).toBe(false)
  expect(await latest).toBe(false)
  expect(form.message('email')).toBe('Taken')
  expect(form.status).toBe(LumenSubmitStatus.Invalid)
  expect(form.pending).toBe(false)
})

test('a rejected request shows the localized failure without disclosing the exception', async () => {
  const form = new LumenFormState()
  expect(await form.submit({ failureMessage, submit: () => Promise.reject(new Error('private')) })).toBe(false)
  expect(form.status).toBe(LumenSubmitStatus.Failed)
  expect(form.errors.form).toEqual([failureMessage])
  expect(form.pending).toBe(false)
})
