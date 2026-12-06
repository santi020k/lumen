// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import {
  clearVisualInteractionControllers,
  initVisualInteractionControllers
} from './runtime/controllers/visual-interactions.js'

afterEach(() => {
  clearVisualInteractionControllers()
  document.body.replaceChildren()
})

test('Astro initialization is idempotent and view swaps remove approval listeners', () => {
  document.body.innerHTML =
    '<div data-ui-approval-card data-request-id="one" data-status="pending"><button data-ui-approval-response="approve">Approve</button></div>'
  const root = document.querySelector<HTMLElement>('[data-ui-approval-card]')
  const button = document.querySelector('button')
  if (!root || !button) throw new Error('Expected approval fixture')
  let count = 0
  root.addEventListener('ui:approval-response', () => {
    count++
  })
  initVisualInteractionControllers(document)
  initVisualInteractionControllers(document)
  button.click()
  expect(count).toBe(1)
  document.dispatchEvent(new Event('astro:before-swap'))
  button.click()
  expect(count).toBe(1)
  initVisualInteractionControllers(document)
  button.click()
  expect(count).toBe(2)
})

test('detached Astro roots are cleaned before new controllers bind', () => {
  document.body.innerHTML =
    '<form data-ui-prompt-composer><textarea data-ui-prompt-input>Hello</textarea><button data-ui-prompt-send>Send</button></form>'
  const form = document.querySelector('form')
  if (!form) throw new Error('Expected prompt form')
  initVisualInteractionControllers(document)
  form.remove()
  initVisualInteractionControllers(document)
  const submit = new Event('submit', { cancelable: true })
  form.dispatchEvent(submit)
  expect(submit.defaultPrevented).toBe(false)
})

test('Astro binds Reasoning, MessageActions, and PromptSuggestions once and releases them on swap', async () => {
  document.body.innerHTML = `
    <details data-ui-reasoning data-status="idle"><summary>Thinking</summary><div data-ui-reasoning-content>Steps</div></details>
    <div data-ui-message-actions data-message-id="m1"><button data-ui-message-action="positive" type="button">Good</button></div>
    <textarea id="prompt" data-ui-prompt-input></textarea>
    <div data-ui-prompt-suggestions data-target="prompt"><button data-ui-prompt-suggestion data-value="Plan a trip" type="button">Plan</button></div>`
  const reasoning = document.querySelector('details')
  const actions = document.querySelector<HTMLElement>('[data-ui-message-actions]')
  const rating = actions?.querySelector('button')
  const suggestion = document.querySelector<HTMLButtonElement>('[data-ui-prompt-suggestion]')
  const input = document.querySelector('textarea')
  if (!reasoning || !actions || !rating || !suggestion || !input) throw new Error('Expected AI fixtures')
  let ratings = 0
  actions.addEventListener('ui:message-feedback', () => {
    ratings++
  })
  initVisualInteractionControllers(document)
  initVisualInteractionControllers(document)
  reasoning.dataset.status = 'streaming'
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(reasoning.open).toBe(true)
  rating.click()
  expect(ratings).toBe(1)
  suggestion.click()
  expect(input.value).toBe('Plan a trip')
  document.dispatchEvent(new Event('astro:before-swap'))
  rating.click()
  expect(ratings).toBe(1)
})
