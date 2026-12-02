// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { defineLumenElements } from '../define.js'

import {
  LumenMessageActionsElement,
  LumenPromptComposerElement,
  LumenPromptSuggestionsElement,
  LumenReasoningElement,
  LumenStreamMessageElement
} from './ai-surfaces.js'

const required = <T extends Element>(element: T | null | undefined): T => {
  if (!element) throw new Error('Expected a rendered control')
  return element
}

const nextTask = (): Promise<void> =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

/** Flushes mutation observers and the queued details `toggle` task. */
const settle = async (): Promise<void> => {
  await nextTask()

  await nextTask()
}

afterEach(() => {
  document.body.replaceChildren()
})

test('prompt preserves an edited draft across state changes and reconnects with one controller', async () => {
  defineLumenElements(['PromptComposer'])
  const root = document.createElement('lumen-prompt-composer')
  root.setAttribute('value', 'Original')
  document.body.append(root)
  await Promise.resolve()
  expect(root).toBeInstanceOf(LumenPromptComposerElement)
  const input = required(root.querySelector('textarea'))
  input.value = 'Edited'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  root.setAttribute('pending', '')
  expect(input.value).toBe('Edited')
  expect(required(root.querySelector('[data-ui-prompt-stop]')).hasAttribute('hidden')).toBe(false)
  root.removeAttribute('pending')
  root.remove()
  document.body.append(root)
  await Promise.resolve()
  const submit = vi.fn()
  root.addEventListener('ui:prompt-submit', submit)
  required(root.querySelector('form')).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  expect(submit).toHaveBeenCalledTimes(1)
  expect(submit).toHaveBeenCalledWith(expect.objectContaining({ detail: { text: 'Edited' } }))
  expect(root.querySelectorAll('textarea')).toHaveLength(1)
  root.setAttribute('value', 'Replacement')
  expect(input.value).toBe('Replacement')
  root.setAttribute('disabled', '')
  expect(input.disabled).toBe(true)
})

test('approval status and disabled changes prevent decisions while keeping content', async () => {
  defineLumenElements(['ApprovalCard'])
  const root = document.createElement('lumen-approval-card')
  root.setAttribute('request-id', 'proposal')
  root.textContent = 'Review before publishing'
  document.body.append(root)
  await Promise.resolve()
  const respond = vi.fn()
  root.addEventListener('ui:approval-response', respond)
  const approve = required(root.querySelector<HTMLButtonElement>('[data-ui-approval-response="approve"]'))
  approve.click()
  expect(respond).toHaveBeenCalledTimes(1)
  root.setAttribute('status', 'approved')
  approve.click()
  expect(respond).toHaveBeenCalledTimes(1)
  expect(approve.disabled).toBe(true)
  expect(root.textContent).toContain('Review before publishing')
  root.setAttribute('status', 'pending')
  root.setAttribute('disabled', '')
  expect(approve.disabled).toBe(true)
})

test('streaming text never becomes markup or a token-by-token live region', async () => {
  defineLumenElements(['StreamMessage', 'SourceCitation'])
  const message = document.createElement('lumen-stream-message')
  message.setAttribute('text', '<img src=x onerror=alert(1)>')
  message.setAttribute('status', 'streaming')
  message.setAttribute('status-label', 'Writing')
  document.body.append(message)
  await Promise.resolve()
  expect(message).toBeInstanceOf(LumenStreamMessageElement)
  expect(message.querySelector('img')).toBeNull()
  const content = required(message.querySelector('[data-ui-stream-content]'))
  expect(content.getAttribute('aria-live')).toBe('off')
  expect(content.getAttribute('aria-busy')).toBe('true')
  expect(required(message.querySelector('[role="status"]')).textContent).toBe('Writing')
  const citation = document.createElement('lumen-source-citation')
  citation.setAttribute('href', 'javascript:alert(1)')
  citation.setAttribute('label', 'Unsafe source')
  document.body.append(citation)
  await Promise.resolve()
  expect(citation.querySelector('a')).toBeNull()
  citation.setAttribute('href', 'https://example.com')
  expect(required(citation.querySelector('a')).rel).toBe('noopener noreferrer')
})

test('tool activity treats open="false" as closed', async () => {
  defineLumenElements(['ToolActivity'])
  const activity = document.createElement('lumen-tool-activity')

  activity.setAttribute('open', 'false')
  document.body.append(activity)
  await Promise.resolve()

  const details = required(activity.querySelector('details'))

  expect(details.open).toBe(false)

  activity.setAttribute('open', 'true')
  expect(details.open).toBe(true)

  activity.setAttribute('open', 'false')
  expect(details.open).toBe(false)
})

test('reasoning opens while streaming and collapses once on completion without rebuilding', async () => {
  defineLumenElements(['Reasoning'])

  const reasoning = new LumenReasoningElement()

  reasoning.setAttribute('label', 'Thinking…')

  reasoning.setAttribute('status', 'streaming')

  reasoning.textContent = 'Checking the order history'

  document.body.append(reasoning)

  await Promise.resolve()

  const details = required(reasoning.querySelector('details'))
  const label = required(details.querySelector(':scope > summary > .ui-reasoning__label'))
  const content = required(details.querySelector(':scope > [data-ui-reasoning-content]'))

  expect(details.className).toBe('ui-reasoning')
  expect(details.hasAttribute('data-ui-reasoning')).toBe(true)
  expect(details.dataset.status).toBe('streaming')
  expect(details.dataset.collapseOnComplete).toBe('true')
  expect(details.open).toBe(true)
  expect(label.textContent).toBe('Thinking…')
  expect(content.className).toBe('ui-reasoning__content')
  expect(content.getAttribute('aria-busy')).toBe('true')
  expect(content.getAttribute('aria-live')).toBe('off')
  expect(content.textContent).toBe('Checking the order history')

  await settle()

  expect(reasoning.hasAttribute('open')).toBe(true)

  reasoning.setAttribute('label', 'Thought for 12 seconds')

  reasoning.setAttribute('status', 'complete')

  await settle()

  expect(reasoning.querySelectorAll('details')).toHaveLength(1)
  expect(reasoning.querySelector('details')).toBe(details)
  expect(details.dataset.status).toBe('complete')
  expect(details.open).toBe(false)
  expect(content.getAttribute('aria-busy')).toBe('false')
  expect(label.textContent).toBe('Thought for 12 seconds')
  expect(reasoning.hasAttribute('open')).toBe(false)

  required(details.querySelector('summary')).click()

  reasoning.setAttribute('label', 'Thought for 13 seconds')

  await settle()

  expect(details.open).toBe(true)
  expect(reasoning.hasAttribute('open')).toBe(true)
})

test('reasoning keeps a manual toggle and honors collapse-on-complete="false"', async () => {
  defineLumenElements(['Reasoning'])

  const reasoning = new LumenReasoningElement()

  reasoning.setAttribute('label', 'Thinking…')

  reasoning.setAttribute('status', 'streaming')

  document.body.append(reasoning)

  await Promise.resolve()

  const details = required(reasoning.querySelector('details'))

  required(details.querySelector('summary')).click()

  expect(details.open).toBe(false)

  reasoning.setAttribute('status', 'complete')

  await settle()

  reasoning.setAttribute('status', 'streaming')

  await settle()

  expect(details.open).toBe(false)
  expect(reasoning.hasAttribute('open')).toBe(false)

  const kept = new LumenReasoningElement()

  kept.setAttribute('collapse-on-complete', 'false')

  kept.setAttribute('status', 'streaming')

  document.body.append(kept)

  await Promise.resolve()

  const keptDetails = required(kept.querySelector('details'))

  expect(keptDetails.dataset.collapseOnComplete).toBe('false')
  expect(required(keptDetails.querySelector('.ui-reasoning__label')).textContent).toBe('Reasoning')

  kept.setAttribute('status', 'complete')

  await settle()

  expect(keptDetails.open).toBe(true)
})

test('reasoning applies the open attribute and releases its binding while disconnected', async () => {
  defineLumenElements(['Reasoning'])

  const reasoning = new LumenReasoningElement()

  reasoning.setAttribute('open', '')

  document.body.append(reasoning)

  await Promise.resolve()

  const details = required(reasoning.querySelector('details'))

  expect(details.dataset.status).toBe('complete')
  expect(details.open).toBe(true)

  reasoning.setAttribute('open', 'false')

  expect(details.open).toBe(false)

  reasoning.remove()

  details.dataset.status = 'streaming'

  await settle()

  expect(details.open).toBe(false)

  details.dataset.status = 'complete'

  reasoning.setAttribute('status', 'streaming')

  document.body.append(reasoning)

  await settle()

  expect(reasoning.querySelectorAll('details')).toHaveLength(1)
  expect(details.dataset.status).toBe('streaming')
  expect(details.open).toBe(true)
})

const messageAction = (root: HTMLElement, action: string): HTMLButtonElement =>
  required(root.querySelector<HTMLButtonElement>(`button[data-ui-message-action="${action}"]`))

const actionOrder = (root: HTMLElement): string[] =>
  [...root.children].map(child => child.getAttribute('data-ui-message-action') ?? child.localName)

test('message actions render copy, retry, and rating controls before authored children', async () => {
  defineLumenElements(['MessageActions'])

  const actions = new LumenMessageActionsElement()
  const share = document.createElement('button')

  share.type = 'button'

  share.textContent = 'Share'

  actions.append(share)

  actions.setAttribute('message-id', 'm1')

  actions.setAttribute('copy-value', 'The answer')

  actions.setAttribute('retry', '')

  actions.setAttribute('feedback', 'positive')

  document.body.append(actions)

  await Promise.resolve()

  expect(customElements.get('lumen-copy-button')).toBeDefined()
  expect(actions.classList.contains('ui-message-actions')).toBe(true)
  expect(actions.getAttribute('role')).toBe('group')
  expect(actions.getAttribute('aria-label')).toBe('Message actions')
  expect(actions.hasAttribute('data-ui-message-actions')).toBe(true)
  expect(actions.dataset.messageId).toBe('m1')
  expect(actions.dataset.disabled).toBe('false')
  expect(actions.dataset.feedback).toBe('positive')
  expect(actionOrder(actions)).toEqual(['lumen-copy-button', 'retry', 'positive', 'negative', 'button'])

  const copy = required(actions.querySelector('lumen-copy-button'))

  expect(copy.classList.contains('ui-copy-button')).toBe(true)
  expect(copy.classList.contains('ui-button--ghost')).toBe(true)
  expect(copy.classList.contains('ui-button--icon')).toBe(true)
  expect(copy.getAttribute('value')).toBe('The answer')
  expect(copy.getAttribute('aria-label')).toBe('Copy')
  expect(copy.getAttribute('copied-label')).toBe('Copied')
  expect(copy.getAttribute('error-label')).toBe('Could not copy')
  expect(required(copy.querySelector('[data-slot="copy-idle"]')).textContent).toBe('Copy')

  const retry = messageAction(actions, 'retry')

  expect(retry.className).toBe('ui-button ui-button--ghost ui-button--icon')
  expect(retry.type).toBe('button')
  expect(retry.dataset.slot).toBe('button')
  expect(required(retry.querySelector(':scope > .ui-button__content')).textContent).toBe('Retry')
  expect(messageAction(actions, 'positive').getAttribute('aria-pressed')).toBe('true')
  expect(messageAction(actions, 'positive').textContent).toBe('Good response')
  expect(messageAction(actions, 'negative').getAttribute('aria-pressed')).toBe('false')
  expect(messageAction(actions, 'negative').textContent).toBe('Bad response')

  actions.setAttribute('label', 'Answer actions')

  actions.setAttribute('copy-label', 'Copy answer')

  actions.setAttribute('copied-label', 'Answer copied')

  expect(actions.getAttribute('aria-label')).toBe('Answer actions')
  expect(actions.querySelector('lumen-copy-button')).toBe(copy)
  expect(copy.getAttribute('aria-label')).toBe('Copy answer')
  expect(required(copy.querySelector('[data-slot="copy-idle"]')).textContent).toBe('Copy answer')
  expect(required(copy.querySelector('[data-slot="copy-copied"]')).textContent).toBe('Answer copied')
})

test('message actions add and remove optional controls in place', async () => {
  defineLumenElements(['MessageActions'])

  const actions = new LumenMessageActionsElement()

  actions.setAttribute('message-id', 'm1')

  actions.setAttribute('show-feedback', 'false')

  document.body.append(actions)

  await Promise.resolve()

  expect(actionOrder(actions)).toEqual([])

  actions.setAttribute('retry', '')

  actions.setAttribute('copy-value', '')

  actions.removeAttribute('show-feedback')

  expect(actionOrder(actions)).toEqual(['lumen-copy-button', 'retry', 'positive', 'negative'])

  const retry = messageAction(actions, 'retry')

  retry.focus()

  actions.setAttribute('retry-label', 'Regenerate')

  expect(document.activeElement).toBe(retry)
  expect(retry.textContent).toBe('Regenerate')

  actions.removeAttribute('copy-value')

  actions.setAttribute('retry', 'false')

  expect(actionOrder(actions)).toEqual(['positive', 'negative'])
})

test('message actions announce retry and ratings, and an uncanceled rating toggles itself', async () => {
  defineLumenElements(['MessageActions'])

  const actions = new LumenMessageActionsElement()

  actions.setAttribute('message-id', 'm1')

  actions.setAttribute('retry', '')

  document.body.append(actions)

  await Promise.resolve()

  const retried = vi.fn()
  const rated = vi.fn()

  actions.addEventListener('ui:message-retry', retried)

  actions.addEventListener('ui:message-feedback', rated)

  messageAction(actions, 'retry').click()

  expect(retried).toHaveBeenCalledTimes(1)
  expect(retried).toHaveBeenCalledWith(expect.objectContaining({ detail: { messageId: 'm1' } }))

  messageAction(actions, 'positive').click()

  expect(rated).toHaveBeenLastCalledWith(
    expect.objectContaining({ cancelable: true, detail: { messageId: 'm1', value: 'positive' } })
  )
  expect(actions.feedback).toBe('positive')

  // An unrelated update keeps the person's rating.
  actions.setAttribute('positive-label', 'Helpful')

  expect(actions.feedback).toBe('positive')
  expect(messageAction(actions, 'positive').getAttribute('aria-pressed')).toBe('true')

  messageAction(actions, 'negative').click()

  expect(rated).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { messageId: 'm1', value: 'negative' } }))
  expect(actions.feedback).toBe('negative')

  messageAction(actions, 'negative').click()

  expect(rated).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { messageId: 'm1', value: null } }))
  expect(actions.feedback).toBeNull()
  expect(actions.dataset.feedback).toBe('')

  await Promise.resolve()

  expect(messageAction(actions, 'negative').getAttribute('aria-pressed')).toBe('false')
})

test('a canceled rating leaves the feedback to the application', async () => {
  defineLumenElements(['MessageActions'])

  const actions = new LumenMessageActionsElement()

  actions.setAttribute('message-id', 'm1')

  document.body.append(actions)

  await Promise.resolve()

  const negative = messageAction(actions, 'negative')

  actions.addEventListener('ui:message-feedback', event => {
    event.preventDefault()
  })

  negative.click()

  expect(actions.feedback).toBeNull()
  expect(negative.getAttribute('aria-pressed')).toBe('false')

  actions.feedback = 'negative'

  expect(actions.getAttribute('feedback')).toBe('negative')
  expect(actions.dataset.feedback).toBe('negative')
  expect(negative.getAttribute('aria-pressed')).toBe('true')

  actions.feedback = null

  expect(actions.dataset.feedback).toBe('')
  expect(negative.getAttribute('aria-pressed')).toBe('false')
})

test('disabled message actions turn off retry and rating but keep copy available', async () => {
  defineLumenElements(['MessageActions'])

  const actions = new LumenMessageActionsElement()

  actions.setAttribute('message-id', 'm1')

  actions.setAttribute('copy-value', 'Answer')

  actions.setAttribute('retry', '')

  actions.setAttribute('disabled', '')

  document.body.append(actions)

  await Promise.resolve()

  const listener = vi.fn()
  const controls = [...actions.querySelectorAll<HTMLButtonElement>('button[data-ui-message-action]')]

  actions.addEventListener('ui:message-retry', listener)

  actions.addEventListener('ui:message-feedback', listener)

  expect(actions.dataset.disabled).toBe('true')
  expect(controls).toHaveLength(3)

  for (const control of controls) {
    expect(control.disabled).toBe(true)
    // Native `:disabled` carries the disabled look, so no class can outlive the attribute.
    expect(control.classList.contains('ui-button--disabled')).toBe(false)

    control.click()
  }

  expect(listener).not.toHaveBeenCalled()

  const copy = required(actions.querySelector('lumen-copy-button'))

  expect(copy.hasAttribute('disabled')).toBe(false)
  expect(copy.hasAttribute('aria-disabled')).toBe(false)

  actions.removeAttribute('disabled')

  expect(controls.every(control => !control.disabled)).toBe(true)

  actions.setAttribute('message-id', '')

  expect(controls.every(control => control.disabled)).toBe(true)
})

test('message actions stop dispatching while disconnected and bind once after reconnecting', async () => {
  defineLumenElements(['MessageActions'])

  const actions = new LumenMessageActionsElement()

  actions.setAttribute('message-id', 'm1')

  actions.setAttribute('retry', '')

  document.body.append(actions)

  await Promise.resolve()

  const retried = vi.fn()
  const retry = messageAction(actions, 'retry')

  actions.addEventListener('ui:message-retry', retried)

  actions.remove()

  retry.click()

  expect(retried).not.toHaveBeenCalled()

  document.body.append(actions)

  await Promise.resolve()

  retry.click()

  expect(retried).toHaveBeenCalledTimes(1)
  expect(actions.querySelectorAll('button[data-ui-message-action="retry"]')).toHaveLength(1)
})

const suggestionButtons = (root: HTMLElement): HTMLButtonElement[] => [
  ...root.querySelectorAll<HTMLButtonElement>('button[data-ui-prompt-suggestion]')
]

test('prompt suggestions render validated suggestions from JSON or the property', async () => {
  defineLumenElements(['PromptSuggestions'])

  const suggestions = new LumenPromptSuggestionsElement()

  suggestions.setAttribute('target', 'composer')

  suggestions.setAttribute(
    'suggestions',
    JSON.stringify([
      { label: 'Summarize', value: 'Summarize this thread' },
      { label: '  Draft a reply  ' },
      { label: '   ' },
      { value: 'No label' },
      'Plain text'
    ])
  )

  document.body.append(suggestions)

  await Promise.resolve()

  expect(suggestions.classList.contains('ui-prompt-suggestions')).toBe(true)
  expect(suggestions.getAttribute('role')).toBe('group')
  expect(suggestions.getAttribute('aria-label')).toBe('Suggested prompts')
  expect(suggestions.hasAttribute('data-ui-prompt-suggestions')).toBe(true)
  expect(suggestions.dataset.target).toBe('composer')
  expect(suggestions.dataset.disabled).toBe('false')
  expect(suggestions.dataset.submitOnSelect).toBe('false')
  expect(suggestions.hidden).toBe(false)

  const [first] = suggestionButtons(suggestions)

  expect(suggestionButtons(suggestions).map(button => [button.textContent, button.dataset.value])).toEqual([
    ['Summarize', 'Summarize this thread'],
    ['Draft a reply', 'Draft a reply']
  ])
  expect(first?.className).toBe('ui-button ui-button--outline ui-button--sm')
  expect(first?.type).toBe('button')
  expect(first?.dataset.slot).toBe('button')
  expect(required(first?.querySelector(':scope > .ui-button__content')).textContent).toBe('Summarize')

  suggestions.suggestions = [{ label: 'Explain', value: 'Explain the change' }]

  expect(suggestions.suggestions).toEqual([{ label: 'Explain', value: 'Explain the change' }])
  expect(suggestionButtons(suggestions)).toHaveLength(1)
  expect(suggestionButtons(suggestions)[0]).toBe(first)
  expect(first?.dataset.value).toBe('Explain the change')

  suggestions.setAttribute('label', 'Try asking')

  suggestions.removeAttribute('target')

  expect(suggestions.getAttribute('aria-label')).toBe('Try asking')
  expect(suggestions.hasAttribute('data-target')).toBe(false)

  suggestions.setAttribute('suggestions', 'not json')

  suggestions.suggestions = undefined

  expect(suggestions.suggestions).toEqual([])
  expect(suggestionButtons(suggestions)).toHaveLength(0)
  expect(suggestions.hidden).toBe(true)

  suggestions.setAttribute('suggestions', '[{"label":"Plan a trip"}]')

  expect(suggestionButtons(suggestions)).toHaveLength(1)
  expect(suggestions.hidden).toBe(false)
})

test('choosing a suggestion fills and optionally submits the target composer unless canceled', async () => {
  defineLumenElements(['PromptComposer', 'PromptSuggestions'])

  const composer = new LumenPromptComposerElement()
  const suggestions = new LumenPromptSuggestionsElement()

  composer.id = 'composer'

  suggestions.setAttribute('target', 'composer')

  suggestions.suggestions = [{ label: 'Summarize', value: 'Summarize this thread' }, { label: 'Translate' }]

  document.body.append(composer, suggestions)

  await Promise.resolve()

  const input = required(composer.querySelector('textarea'))
  const [summarize, translate] = suggestionButtons(suggestions)
  const chosen = vi.fn()
  const submitted = vi.fn()

  suggestions.addEventListener('ui:prompt-suggestion', chosen)

  composer.addEventListener('ui:prompt-submit', submitted)

  required(summarize).click()

  expect(chosen).toHaveBeenLastCalledWith(
    expect.objectContaining({ cancelable: true, detail: { value: 'Summarize this thread' } })
  )
  expect(input.value).toBe('Summarize this thread')
  expect(submitted).not.toHaveBeenCalled()

  suggestions.setAttribute('submit-on-select', '')

  required(translate).click()

  expect(input.value).toBe('Translate')
  expect(submitted).toHaveBeenCalledWith(expect.objectContaining({ detail: { text: 'Translate' } }))

  suggestions.addEventListener('ui:prompt-suggestion', event => {
    event.preventDefault()
  })

  required(summarize).click()

  expect(chosen).toHaveBeenCalledTimes(3)
  expect(input.value).toBe('Translate')
  expect(submitted).toHaveBeenCalledTimes(1)
})

test('disabled or disconnected prompt suggestions ignore choices', async () => {
  defineLumenElements(['PromptSuggestions'])

  const suggestions = new LumenPromptSuggestionsElement()

  suggestions.setAttribute('disabled', '')

  suggestions.setAttribute('suggestions', '[{"label":"Summarize"}]')

  document.body.append(suggestions)

  await Promise.resolve()

  const chosen = vi.fn()
  const button = required(suggestionButtons(suggestions)[0])

  suggestions.addEventListener('ui:prompt-suggestion', chosen)

  expect(suggestions.dataset.disabled).toBe('true')
  expect(button.disabled).toBe(true)
  expect(button.classList.contains('ui-button--disabled')).toBe(false)

  button.click()

  expect(chosen).not.toHaveBeenCalled()

  suggestions.removeAttribute('disabled')

  expect(button.disabled).toBe(false)

  button.click()

  expect(chosen).toHaveBeenCalledTimes(1)

  suggestions.remove()

  button.click()

  expect(chosen).toHaveBeenCalledTimes(1)

  document.body.append(suggestions)

  await Promise.resolve()

  button.click()

  expect(chosen).toHaveBeenCalledTimes(2)
})

test('prompt suggestions hide an empty group but keep authored suggestions and an authored hidden state', async () => {
  defineLumenElements(['PromptSuggestions'])

  const empty = new LumenPromptSuggestionsElement()
  const authored = new LumenPromptSuggestionsElement()
  const hiddenByAuthor = new LumenPromptSuggestionsElement()
  const custom = document.createElement('button')

  custom.type = 'button'

  custom.dataset.uiPromptSuggestion = ''

  custom.dataset.value = 'Plan a weekend trip'

  custom.textContent = 'Plan a trip'

  authored.append(custom)

  hiddenByAuthor.hidden = true

  hiddenByAuthor.setAttribute('suggestions', '[{"label":"Summarize"}]')

  document.body.append(empty, authored, hiddenByAuthor)

  await Promise.resolve()

  expect(empty.hidden).toBe(true)
  expect(authored.hidden).toBe(false)
  expect(hiddenByAuthor.hidden).toBe(true)

  const chosen = vi.fn()

  authored.addEventListener('ui:prompt-suggestion', chosen)

  custom.click()

  expect(chosen).toHaveBeenCalledWith(expect.objectContaining({ detail: { value: 'Plan a weekend trip' } }))
})
