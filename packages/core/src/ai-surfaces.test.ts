// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import {
  bindLumenApprovalCard,
  bindLumenMessageActions,
  bindLumenPromptSuggestions,
  bindLumenReasoning,
  canSubmitLumenPrompt,
  createLumenPromptComposerController,
  fillLumenPromptComposer,
  nextLumenMessageFeedback,
  normalizeLumenMessageFeedback,
  normalizeLumenPromptLimit,
  normalizeLumenPromptSuggestions,
  normalizeLumenStreamStatus,
  readLumenApprovalResponseDetail,
  readLumenMessageFeedbackDetail,
  readLumenMessageRetryDetail,
  readLumenPromptSubmitDetail,
  readLumenPromptSuggestionDetail,
  resolveLumenCitationHref,
  resolveLumenReasoningOpen
} from './ai-surfaces.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
})

const prompt = () => {
  const form = document.createElement('form')
  form.dataset.pending = 'false'
  form.innerHTML =
    '<textarea data-ui-prompt-input maxlength="10"></textarea><button data-ui-prompt-send type="submit">Send</button><button data-ui-prompt-stop type="button">Stop</button>'
  document.body.append(form)
  const input = form.querySelector('textarea')
  const send = form.querySelector<HTMLButtonElement>('[data-ui-prompt-send]')
  const stop = form.querySelector<HTMLButtonElement>('[data-ui-prompt-stop]')
  if (!input || !send || !stop) throw new Error('Expected composer controls')
  return { form, input, send, stop }
}

test('prompt limits and payloads reject invalid input without changing domain ownership', () => {
  expect(canSubmitLumenPrompt(' \n ')).toBe(false)
  expect(canSubmitLumenPrompt('hello', 4)).toBe(false)
  expect(canSubmitLumenPrompt('hello', 5)).toBe(true)
  expect(normalizeLumenPromptLimit(Number.NaN)).toBe(4000)
  expect(normalizeLumenPromptLimit(0)).toBe(4000)
  expect(normalizeLumenPromptLimit(Number.MAX_SAFE_INTEGER)).toBe(2147483647)
  expect(readLumenPromptSubmitDetail({ text: 'Hello' })).toEqual({ text: 'Hello' })
  expect(readLumenPromptSubmitDetail({ text: 12 })).toBeUndefined()
  expect(readLumenApprovalResponseDetail({ requestId: 'request', response: 'approve' })).toEqual({
    requestId: 'request',
    response: 'approve'
  })
  expect(readLumenApprovalResponseDetail({ requestId: 1, response: 'approve' })).toBeUndefined()
  expect(readLumenApprovalResponseDetail({ requestId: 'request', response: 'execute' })).toBeUndefined()
})

test.each([
  'javascript:alert(1)',
  'data:text/html,hello',
  '//evil.example',
  '/\\evil.example',
  'https://user:password@example.com',
  'https://example.com\n',
  'java\tscript:alert(1)',
  'not a URL'
])('rejects unsafe citation %s', value => {
  expect(resolveLumenCitationHref(value)).toBeUndefined()
})

test.each([undefined, null, 12, { href: 'https://example.com' }])('rejects non-string citation input %s', value => {
  expect(resolveLumenCitationHref(value)).toBeUndefined()
})

test('citations preserve local paths and normalize safe web URLs', () => {
  expect(resolveLumenCitationHref('/docs/motion?source=assistant#timing')).toBe('/docs/motion?source=assistant#timing')
  expect(resolveLumenCitationHref('https://example.com')).toBe('https://example.com/')
  expect(resolveLumenCitationHref('http://localhost:4321/docs')).toBe('http://localhost:4321/docs')
  expect(resolveLumenCitationHref(`javascript:${'x'.repeat(100000)}`)).toBeUndefined()
})

test('composer emits trimmed text, prevents accidental navigation, and rejects pending and empty submission', () => {
  const { form, input, send } = prompt()
  const listener = vi.fn()
  form.addEventListener('ui:prompt-submit', listener)
  const controller = createLumenPromptComposerController(form)
  expect(send.disabled).toBe(true)
  input.value = ' hello '
  input.dispatchEvent(new Event('input'))
  expect(send.disabled).toBe(false)
  const submit = new Event('submit', { cancelable: true })
  form.dispatchEvent(submit)
  expect(submit.defaultPrevented).toBe(true)
  expect(listener).toHaveBeenCalledWith(expect.objectContaining({ detail: { text: 'hello' } }))
  form.dataset.pending = 'true'
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(listener).toHaveBeenCalledTimes(1)
  controller.destroy()
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(listener).toHaveBeenCalledTimes(1)
})

test('explicit native actions remain available unless the application cancels the request', () => {
  const { form, input } = prompt()
  form.setAttribute('action', '/messages')
  input.value = 'hello'
  const controller = createLumenPromptComposerController(form)
  const submit = new Event('submit', { cancelable: true })
  form.dispatchEvent(submit)
  expect(submit.defaultPrevented).toBe(false)
  form.addEventListener('ui:prompt-submit', event => {
    event.preventDefault()
  })
  const canceled = new Event('submit', { cancelable: true })
  form.dispatchEvent(canceled)
  expect(canceled.defaultPrevented).toBe(true)
  controller.destroy()
})

test('Enter submission is optional and never intercepts composition, modifiers or canceled keys', () => {
  const { form, input } = prompt()
  input.value = 'hello'
  const submit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => undefined)
  const controller = createLumenPromptComposerController(form)
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))
  expect(submit).not.toHaveBeenCalled()
  form.dataset.submitOnEnter = 'true'
  const modifiers = [{ isComposing: true }, { shiftKey: true }, { ctrlKey: true }, { altKey: true }, { metaKey: true }]
  for (const modifier of modifiers) {
    input.dispatchEvent(new KeyboardEvent('keydown', { ...modifier, key: 'Enter', cancelable: true }))
  }
  expect(submit).not.toHaveBeenCalled()
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))
  expect(submit).toHaveBeenCalledTimes(1)
  controller.destroy()
})

test('pending stop and reset behavior updates safely and cleans up delayed work', async () => {
  vi.useFakeTimers()
  const { form, input, send, stop } = prompt()
  const stopRequest = vi.fn()
  form.addEventListener('ui:prompt-stop', stopRequest)
  const controller = createLumenPromptComposerController(form)
  form.dataset.pending = 'true'
  await Promise.resolve()
  expect(stop.hidden).toBe(false)
  stop.click()
  expect(stopRequest).toHaveBeenCalledTimes(1)
  form.dataset.pending = 'false'
  input.value = 'hello'
  input.dispatchEvent(new Event('input'))
  expect(send.disabled).toBe(false)
  form.reset()
  vi.runAllTimers()
  expect(send.disabled).toBe(true)
  controller.destroy()
  stop.click()
  expect(stopRequest).toHaveBeenCalledTimes(1)
})

test('approval emits only a decision for its own pending request and responds to state changes', async () => {
  const root = document.createElement('div')
  root.dataset.uiApprovalCard = ''
  root.dataset.requestId = 'request-1'
  root.dataset.status = 'pending'
  root.innerHTML = '<button data-ui-approval-response="approve">Approve</button>'
  document.body.append(root)
  const button = root.querySelector('button')
  if (!button) throw new Error('Expected approve action')
  const listener = vi.fn()
  root.addEventListener('ui:approval-response', listener)
  const cleanup = bindLumenApprovalCard(root)
  button.click()
  expect(listener).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { requestId: 'request-1', response: 'approve' } })
  )
  root.dataset.status = 'approved'
  await Promise.resolve()
  expect(button.disabled).toBe(true)
  button.click()
  expect(listener).toHaveBeenCalledTimes(1)
  root.dataset.status = 'pending'
  root.dataset.disabled = 'true'
  await Promise.resolve()
  expect(button.disabled).toBe(true)
  cleanup()
})

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

const reasoning = (status: string, attributes = '') => {
  document.body.innerHTML = `<details data-ui-reasoning data-status="${status}" ${attributes}><summary>Thinking</summary><div data-ui-reasoning-content>Steps</div></details>`
  const root = document.querySelector('details')
  const summary = document.querySelector('summary')
  const content = document.querySelector<HTMLElement>('[data-ui-reasoning-content]')
  if (!root || !summary || !content) throw new Error('Expected reasoning fixture')
  return { content, root, summary }
}

test('stream statuses normalize to a known value', () => {
  expect(normalizeLumenStreamStatus('streaming')).toBe('streaming')
  expect(normalizeLumenStreamStatus('thinking')).toBe('idle')
  expect(normalizeLumenStreamStatus(undefined, 'complete')).toBe('complete')
})

test.each([
  [{ previous: 'idle', next: 'streaming', open: false, userToggled: false }, true],
  [{ previous: 'streaming', next: 'complete', open: true, userToggled: false }, false],
  [{ previous: 'streaming', next: 'error', open: true, userToggled: false }, false],
  [{ previous: 'streaming', next: 'complete', open: true, userToggled: false, collapseOnComplete: false }, true],
  [{ previous: 'streaming', next: 'complete', open: true, userToggled: true }, true],
  [{ previous: 'idle', next: 'streaming', open: false, userToggled: true }, false],
  [{ previous: 'complete', next: 'complete', open: true, userToggled: false }, true],
  [{ previous: 'idle', next: 'complete', open: false, userToggled: false }, false]
] as const)('reasoning open state follows %o', (options, expected) => {
  expect(resolveLumenReasoningOpen(options)).toBe(expected)
})

test('reasoning opens while streaming, closes once when done, and marks the content busy', async () => {
  const { content, root } = reasoning('idle')
  const unbind = bindLumenReasoning(root)
  expect(content.getAttribute('aria-busy')).toBe('false')
  root.dataset.status = 'streaming'
  await flush()
  expect(root.open).toBe(true)
  expect(content.getAttribute('aria-busy')).toBe('true')
  root.dataset.status = 'complete'
  await flush()
  expect(root.open).toBe(false)
  expect(content.getAttribute('aria-busy')).toBe('false')
  unbind()
  root.dataset.status = 'streaming'
  await flush()
  expect(root.open).toBe(false)
})

test('reasoning keeps the person’s choice and can stay open after completion', async () => {
  const first = reasoning('streaming', 'open')
  const unbindFirst = bindLumenReasoning(first.root)
  first.summary.click()
  first.root.open = true
  first.root.dataset.status = 'complete'
  await flush()
  expect(first.root.open).toBe(true)
  unbindFirst()

  const second = reasoning('streaming', 'open data-collapse-on-complete="false"')
  const unbindSecond = bindLumenReasoning(second.root)
  second.root.dataset.status = 'complete'
  await flush()
  expect(second.root.open).toBe(true)
  unbindSecond()
})

test('reasoning ignores roots that are not details elements', () => {
  const root = document.createElement('div')
  root.dataset.status = 'streaming'
  expect(() => {
    bindLumenReasoning(root)()
  }).not.toThrow()
})

test('message feedback toggles, clears, and rejects unknown payloads', () => {
  expect(normalizeLumenMessageFeedback('positive')).toBe('positive')
  expect(normalizeLumenMessageFeedback('love')).toBeNull()
  expect(nextLumenMessageFeedback(null, 'positive')).toBe('positive')
  expect(nextLumenMessageFeedback('positive', 'positive')).toBeNull()
  expect(nextLumenMessageFeedback('positive', 'negative')).toBe('negative')
  expect(readLumenMessageFeedbackDetail({ messageId: 'm1', value: null })).toEqual({ messageId: 'm1', value: null })
  expect(readLumenMessageFeedbackDetail({ messageId: 'm1', value: 'negative' })).toEqual({
    messageId: 'm1',
    value: 'negative'
  })
  expect(readLumenMessageFeedbackDetail({ messageId: 'm1', value: 'great' })).toBeUndefined()
  expect(readLumenMessageFeedbackDetail({ messageId: 1, value: null })).toBeUndefined()
  expect(readLumenMessageFeedbackDetail({ messageId: 'm1' })).toBeUndefined()
  expect(readLumenMessageRetryDetail({ messageId: 'm1' })).toEqual({ messageId: 'm1' })
  expect(readLumenMessageRetryDetail({ messageId: null })).toBeUndefined()
})

const messageActions = (attributes = 'data-message-id="m1"') => {
  document.body.innerHTML = `<div data-ui-message-actions ${attributes}><button data-ui-message-action="retry" type="button">Retry</button><button data-ui-message-action="positive" type="button">Good</button><button data-ui-message-action="negative" type="button">Bad</button></div>`
  const root = document.querySelector<HTMLElement>('[data-ui-message-actions]')
  const [retry, positive, negative] = document.querySelectorAll<HTMLButtonElement>('button')
  if (!root || !retry || !positive || !negative) throw new Error('Expected message actions fixture')
  return { negative, positive, retry, root }
}

test('message actions request a retry and keep one rating pressed at a time', async () => {
  const { negative, positive, retry, root } = messageActions()
  const retries: unknown[] = []
  const ratings: unknown[] = []
  root.addEventListener('ui:message-retry', event => retries.push(event instanceof CustomEvent && event.detail))
  root.addEventListener('ui:message-feedback', event => ratings.push(event instanceof CustomEvent && event.detail))
  const unbind = bindLumenMessageActions(root)
  expect(positive.getAttribute('aria-pressed')).toBe('false')
  retry.click()
  expect(retries).toEqual([{ messageId: 'm1' }])
  positive.click()
  await flush()
  expect(positive.getAttribute('aria-pressed')).toBe('true')
  negative.click()
  await flush()
  expect(positive.getAttribute('aria-pressed')).toBe('false')
  expect(negative.getAttribute('aria-pressed')).toBe('true')
  negative.click()
  await flush()
  expect(negative.getAttribute('aria-pressed')).toBe('false')
  expect(ratings).toEqual([
    { messageId: 'm1', value: 'positive' },
    { messageId: 'm1', value: 'negative' },
    { messageId: 'm1', value: null }
  ])
  unbind()
  retry.click()
  expect(retries).toHaveLength(1)
})

test('a canceled rating stays with the application and disabled actions stay silent', async () => {
  const { positive, retry, root } = messageActions('data-message-id="m1" data-feedback="negative"')
  root.addEventListener('ui:message-feedback', event => {
    event.preventDefault()
  })
  const retries = vi.fn()
  root.addEventListener('ui:message-retry', retries)
  const unbind = bindLumenMessageActions(root)
  positive.click()
  await flush()
  expect(root.dataset.feedback).toBe('negative')
  expect(positive.getAttribute('aria-pressed')).toBe('false')
  root.dataset.disabled = 'true'
  await flush()
  expect(retry.disabled).toBe(true)
  retry.click()
  expect(retries).not.toHaveBeenCalled()
  unbind()
})

test('message actions without a message id are disabled', () => {
  const { retry, root } = messageActions('')
  const unbind = bindLumenMessageActions(root)
  expect(retry.disabled).toBe(true)
  unbind()
})

test('prompt suggestions keep labeled items and fall back to the label as the prompt', () => {
  expect(
    normalizeLumenPromptSuggestions([
      { label: ' Summarize ', value: ' Summarize this thread ' },
      { label: 'Plan a trip' },
      { label: 'Blank value', value: '  ' },
      { label: '   ' },
      { value: 'No label' },
      'loose string',
      null
    ])
  ).toEqual([
    { label: 'Summarize', value: 'Summarize this thread' },
    { label: 'Plan a trip', value: 'Plan a trip' },
    { label: 'Blank value', value: 'Blank value' }
  ])
  expect(normalizeLumenPromptSuggestions('Summarize')).toEqual([])
  const long = 'x'.repeat(100000)
  expect(normalizeLumenPromptSuggestions([{ label: ` ${long} ` }])).toEqual([{ label: long, value: long }])
  expect(readLumenPromptSuggestionDetail({ value: 'Plan' })).toEqual({ value: 'Plan' })
  expect(readLumenPromptSuggestionDetail({ value: 1 })).toBeUndefined()
})

const suggestions = (attributes: string) => {
  document.body.innerHTML = `<form id="composer" data-ui-prompt-composer data-pending="false"><textarea data-ui-prompt-input maxlength="200"></textarea><button data-ui-prompt-send type="submit">Send</button></form><div data-ui-prompt-suggestions ${attributes}><button data-ui-prompt-suggestion data-value="Summarize this thread" type="button">Summarize</button></div>`
  const form = document.querySelector('form')
  const input = document.querySelector('textarea')
  const root = document.querySelector<HTMLElement>('[data-ui-prompt-suggestions]')
  const button = root?.querySelector('button')
  if (!form || !input || !root || !button) throw new Error('Expected suggestion fixture')
  return { button, form, input, root }
}

test('a suggestion fills the target composer through an input event', () => {
  const { button, input, root } = suggestions('data-target="composer"')
  const inputs = vi.fn()
  const chosen: unknown[] = []
  input.addEventListener('input', inputs)
  root.addEventListener('ui:prompt-suggestion', event => chosen.push(event instanceof CustomEvent && event.detail))
  const unbind = bindLumenPromptSuggestions(root)
  button.click()
  expect(input.value).toBe('Summarize this thread')
  expect(inputs).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(input)
  expect(chosen).toEqual([{ value: 'Summarize this thread' }])
  unbind()
})

test('a suggestion can submit through the composer, and a canceled one leaves the input alone', () => {
  const submitted = suggestions('data-target="composer" data-submit-on-select="true"')
  const controller = createLumenPromptComposerController(submitted.form)
  const prompts: unknown[] = []
  submitted.form.addEventListener('ui:prompt-submit', event =>
    prompts.push(event instanceof CustomEvent && event.detail)
  )
  const unbind = bindLumenPromptSuggestions(submitted.root)
  submitted.button.click()
  expect(prompts).toEqual([{ text: 'Summarize this thread' }])
  unbind()
  controller.destroy()

  const canceled = suggestions('data-target="composer"')
  canceled.root.addEventListener('ui:prompt-suggestion', event => {
    event.preventDefault()
  })
  const unbindCanceled = bindLumenPromptSuggestions(canceled.root)
  canceled.button.click()
  expect(canceled.input.value).toBe('')
  unbindCanceled()
})

test('disabled suggestions and disabled composers are not filled', async () => {
  const { button, input, root } = suggestions('data-target="composer"')
  const unbind = bindLumenPromptSuggestions(root)
  root.dataset.disabled = 'true'
  await flush()
  expect(button.disabled).toBe(true)
  button.click()
  expect(input.value).toBe('')
  root.dataset.disabled = 'false'
  await flush()
  input.disabled = true
  button.click()
  expect(input.value).toBe('')
  expect(fillLumenPromptComposer(input, 'Hello')).toBe(false)
  unbind()
})
