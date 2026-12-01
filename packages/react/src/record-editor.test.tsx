// @vitest-environment jsdom
import { act, useLayoutEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { type LumenRecordEditorOptions, useLumenRecordEditor } from './record-editor-state.js'
import type { LumenReviewResult } from './review-workflow.js'

let root: Root
let container: HTMLDivElement
let editor: ReturnType<typeof useLumenRecordEditor> | undefined
const get = () => {
  if (!editor) throw new Error('Missing editor')
  return editor
}
const base = { id: 'a', revision: '1', values: { name: 'Before', secret: 'excluded' } }
const fields = [{ key: 'name', label: 'Name' }]
const View = (props: LumenRecordEditorOptions) => {
  const result = useLumenRecordEditor(props)
  useLayoutEffect(() => {
    editor = result
  })
  return null
}
const render = (submit: LumenRecordEditorOptions['submit'], overrides: Partial<LumenRecordEditorOptions> = {}) =>
  act(async () => {
    await Promise.resolve()
    root.render(
      <View
        record={base}
        fields={fields}
        submit={submit}
        uncertainMessage="Check outcome"
        conflictMessage="Conflict"
        {...overrides}
      />
    )
  })
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  container.remove()
  editor = undefined
  vi.unstubAllGlobals()
})

test('reviews an immutable allowlist, saves it once and preserves the source', async () => {
  const submit = vi.fn(() => Promise.resolve({ status: 'success' } satisfies LumenReviewResult))
  await render(submit)
  await act(async () => {
    await Promise.resolve()
    get().setValue('name', 'After')
  })
  await act(async () => {
    await Promise.resolve()
    expect(get().review()).toBe(true)
  })
  expect(get().proposal).toEqual({ id: 'a', expectedRevision: '1', changes: { name: 'After' } })
  expect(Object.isFrozen(get().proposal?.changes)).toBe(true)
  await act(async () => {
    await Promise.resolve()
    await Promise.all([get().confirm(), get().confirm()])
  })
  expect(submit).toHaveBeenCalledTimes(1)
  expect(get().status).toBe('success')
  expect(base.values.name).toBe('Before')
  await render(submit, { record: { ...base, revision: '2', values: { name: 'After' } } })
  expect(get().status).toBe('success')
  expect(get().proposal?.expectedRevision).toBe('1')
})

test('invalid drafts, edits after review and remote conflicts cannot commit stale values', async () => {
  const submit = vi.fn(() => Promise.resolve({ status: 'success' } satisfies LumenReviewResult))
  const validate = (values: Readonly<Record<string, string>>) => (values.name === 'bad' ? { name: 'Invalid name' } : {})
  await render(submit, { validate })
  await act(async () => {
    await Promise.resolve()
    get().setValue('name', 'bad')
  })
  await act(async () => {
    await Promise.resolve()
    expect(get().review()).toBe(false)
  })
  expect(get().errors.name).toBe('Invalid name')
  await act(async () => {
    await Promise.resolve()
    get().setValue('name', 'valid')
  })
  await act(async () => {
    await Promise.resolve()
    get().review()
  })
  await act(async () => {
    await Promise.resolve()
    get().setValue('name', 'newer')
  })
  expect(get().proposal).toBeUndefined()
  await act(async () => {
    await Promise.resolve()
    expect(await get().confirm()).toBe(false)
  })
  await act(async () => {
    await Promise.resolve()
    get().review()
  })
  await render(submit, { record: { ...base, revision: '2', values: { ...base.values, name: 'Remote' } } })
  expect(get().conflict).toBe(true)
  expect(get().draft.name).toBe('newer')
  await act(async () => {
    await Promise.resolve()
    expect(await get().confirm()).toBe(false)
    get().reset()
  })
  expect(get().draft.name).toBe('Remote')
  expect(submit).not.toHaveBeenCalled()
})

test('unknown save outcomes retain and lock drafts until explicit reconciliation', async () => {
  await render(() => Promise.reject(new Error('private infrastructure error')))
  await act(async () => {
    await Promise.resolve()
    get().setValue('name', 'After')
  })
  await act(async () => {
    await Promise.resolve()
    get().review()
  })
  await act(async () => {
    await Promise.resolve()
    await get().confirm()
  })
  expect(get().status).toBe('uncertain')
  expect(get().message).toBe('Check outcome')
  await act(async () => {
    await Promise.resolve()
    expect(get().reset()).toBe(false)
    expect(get().setValue('name', 'lost')).toBe(false)
  })
  expect(get().draft.name).toBe('After')
  await act(async () => {
    await Promise.resolve()
    get().reconcile({ status: 'failure', message: 'Confirmed rejection' })
  })
  expect(get().status).toBe('failure')
  await act(async () => {
    await Promise.resolve()
    expect(get().reset()).toBe(true)
  })
  expect(get().draft.name).toBe('Before')
})

test('a record disappearing during refresh preserves its draft and blocks submission', async () => {
  const submit = vi.fn(() => Promise.resolve({ status: 'success' } satisfies LumenReviewResult))
  await render(submit)
  await act(async () => {
    await Promise.resolve()
    get().setValue('name', 'Retained')
  })
  await render(submit, { available: false })
  expect(get().draft.name).toBe('Retained')
  await act(async () => {
    await Promise.resolve()
    expect(get().review()).toBe(false)
  })
  expect(submit).not.toHaveBeenCalled()
})
