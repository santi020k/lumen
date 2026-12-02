// @vitest-environment jsdom
import { act, createElement, useLayoutEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  type ConversationAttachment,
  type ConversationTransport,
  parseConversationEvent,
  useConversation
} from '../templates/react/ai-workbench/src/lumen/conversation.js'
import { ConversationAttachments } from '../templates/react/ai-workbench/src/lumen/conversation-attachments.js'

let root: Root
let container: HTMLDivElement
let conversation: ReturnType<typeof useConversation> | undefined
const get = () => {
  if (!conversation) throw new Error('Missing conversation')
  return conversation
}
type Options = Parameters<typeof useConversation>[0]
const View = (options: Options) => {
  const result = useConversation(options)
  useLayoutEffect(() => {
    conversation = result
  })
  return null
}
const render = (transport: ConversationTransport, extra: Partial<Options> = {}) =>
  act(async () => {
    await Promise.resolve()
    root.render(
      createElement(View, { transport, errorMessage: 'Safe failure', uncertainMessage: 'Check outcome', ...extra })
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
  conversation = undefined
  vi.unstubAllGlobals()
})

test('normalizes untrusted stream events and completes plain text, sources and tool updates', async () => {
  expect(() => parseConversationEvent({ type: 'delta', text: {} })).toThrow('Invalid')
  expect(() => parseConversationEvent({ type: 'reasoning', text: 12 })).toThrow('Invalid')
  await render(async function* () {
    await Promise.resolve()
    yield { type: 'reasoning', text: 'Check the ' }
    yield { type: 'reasoning', text: '<b>catalog</b>' }
    yield { type: 'delta', text: '<script>plain text</script>' }
    yield { type: 'source', source: { id: 'one', label: 'Before', href: 'https://example.com' } }
    yield { type: 'source', source: { id: 'one', label: 'After', href: 'https://example.com' } }
    yield { type: 'tool', tool: { id: 'one', label: 'Search', detail: 'Done', status: 'success' } }
  })
  await act(async () => {
    await Promise.resolve()
    expect(await get().send('Hello')).toBe(true)
  })
  const assistant = get().messages[1]
  expect(assistant?.phase).toBe('complete')
  expect(assistant?.content).toBe('<script>plain text</script>')
  expect(assistant?.reasoning).toBe('Check the <b>catalog</b>')
  expect(assistant?.sources.map(source => source.label)).toEqual(['After'])
})

test('stopping ignores late chunks even when the provider ignores cancellation', async () => {
  let release: (() => void) | undefined
  const gate = new Promise<void>(resolve => {
    release = resolve
  })
  let signal: AbortSignal | undefined
  await render(async function* (request) {
    signal = request.signal
    yield { type: 'delta', text: 'First' }
    await gate
    yield { type: 'delta', text: 'Stale' }
  })
  let pending: Promise<boolean> | undefined
  await act(async () => {
    await Promise.resolve()
    pending = get().send('Hello')
    await Promise.resolve()
  })
  await act(async () => {
    await Promise.resolve()
    get().stop()
  })
  expect(signal?.aborted).toBe(true)
  await act(async () => {
    await Promise.resolve()
    release?.()
    await pending
  })
  expect(get().messages[1]?.content).toBe('First')
  expect(get().messages[1]?.phase).toBe('canceled')
})

test('failed generation retries without duplicating the user message and archives previous versions', async () => {
  let attempts = 0
  await render(async function* () {
    await Promise.resolve()
    attempts++
    if (attempts === 1) throw new Error('private failure')
    yield { type: 'delta', text: 'Recovered' }
  })
  await act(async () => {
    await Promise.resolve()
    await get().send('Hello')
  })
  expect(get().failure).toBe('Safe failure')
  await act(async () => {
    await Promise.resolve()
    await get().retry()
  })
  expect(get().messages).toHaveLength(2)
  expect(get().versions).toHaveLength(1)
  expect(get().messages[1]?.content).toBe('Recovered')
})

test('editing preserves the old branch, sends only confirmed history and retains attachment references', async () => {
  const requests: string[][] = []
  await render(async function* ({ history, prompt }) {
    await Promise.resolve()
    requests.push(history.map(message => message.content))
    yield { type: 'delta', text: prompt }
  })
  await act(async () => {
    await Promise.resolve()
    await get().send('Original', false, [{ id: 'file', name: 'notes.txt' }])
  })
  const id = get().messages[0]?.id
  if (!id) throw new Error('Missing user message')
  await act(async () => {
    await Promise.resolve()
    await get().revise(id, 'Revised', [])
  })
  expect(requests).toEqual([['Original'], ['Revised']])
  expect(get().versions[0]?.messages[0]?.attachments).toEqual([{ id: 'file', name: 'notes.txt' }])
  await act(async () => {
    await Promise.resolve()
    expect(get().restoreVersion(1)).toBe(true)
  })
  expect(get().messages[0]?.content).toBe('Original')
  expect(get().versions[0]?.messages[0]?.content).toBe('Revised')
})

test('explicit approval is deduplicated and unknown action outcomes cannot be retried', async () => {
  const onApproval = vi.fn(() => Promise.reject(new Error('private error')))
  await render(
    async function* () {
      await Promise.resolve()
      yield { type: 'approval', approval: { id: 'action', label: 'Apply', detail: 'Reviewed command' } }
    },
    { onApproval }
  )
  await act(async () => {
    await Promise.resolve()
    await get().send('Prepare')
  })
  const id = get().messages[1]?.id
  if (!id) throw new Error('Missing assistant message')
  await act(async () => {
    await Promise.resolve()
    await Promise.all([get().respond(id, 'action', 'approve'), get().respond(id, 'action', 'approve')])
  })
  expect(onApproval).toHaveBeenCalledTimes(1)
  expect(get().messages[1]?.approvals[0]).toMatchObject({ status: 'uncertain', message: 'Check outcome' })
  await act(async () => {
    await Promise.resolve()
    await get().respond(id, 'action', 'approve')
  })
  expect(onApproval).toHaveBeenCalledTimes(1)
})

test('removed uploads are aborted and late completion cannot reattach the file', async () => {
  let finish: ((attachment: ConversationAttachment) => void) | undefined
  const pending = new Promise<ConversationAttachment>(resolve => {
    finish = resolve
  })
  let signal: AbortSignal | undefined
  const onChange = vi.fn()
  await act(async () => {
    await Promise.resolve()
    root.render(
      createElement(ConversationAttachments, {
        options: {
          upload: (_file, abort) => {
            signal = abort
            return pending
          }
        },
        onChange
      })
    )
  })
  const input = container.querySelector('input')
  if (!input) throw new Error('Missing upload input')
  await act(async () => {
    await Promise.resolve()
    Object.defineProperty(input, 'files', { value: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] })
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(onChange).toHaveBeenLastCalledWith([], true)
  await act(async () => {
    await Promise.resolve()
    container.querySelector<HTMLButtonElement>('[aria-label="Remove attachment: notes.txt"]')?.click()
  })
  expect(signal?.aborted).toBe(true)
  await act(async () => {
    await Promise.resolve()
    finish?.({ id: 'late', name: 'notes.txt' })
    await pending
  })
  expect(onChange).toHaveBeenLastCalledWith([], false)
  expect(container.querySelector('article')).toBeNull()
})

test('reused approval IDs cannot silently change the reviewed proposal', async () => {
  let generation = 0
  await render(async function* () {
    await Promise.resolve()
    generation++
    yield {
      type: 'approval',
      approval: { id: 'same', label: 'Apply', detail: generation === 1 ? 'Original' : 'Changed' }
    }
  })
  await act(async () => {
    await get().send('First')
  })
  await act(async () => {
    await get().send('Second')
  })
  expect(get().messages[1]?.approvals[0]?.detail).toBe('Original')
  expect(get().messages[3]?.approvals).toEqual([])
  expect(get().messages[3]?.phase).toBe('error')
  expect(get().failure).toBe('Safe failure')
})
