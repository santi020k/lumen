// @vitest-environment jsdom
import type { LumenMessageFeedback, LumenStreamStatus } from '@santi020k/lumen-core'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  ApprovalCard,
  MessageActions,
  PromptComposer,
  PromptSuggestions,
  Reasoning,
  SourceCitation,
  StreamMessage
} from './ai-surfaces.js'

const roots: Root[] = []
const mount = () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push(root)
  return { root, container }
}
const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered control')
  return element
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})
afterEach(() => {
  for (const root of roots.splice(0))
    act(() => {
      root.unmount()
    })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

test('controlled prompt emits trimmed text and stop requests without owning transport', () => {
  const { root, container } = mount()
  const submit = vi.fn()
  const stop = vi.fn()
  act(() => {
    root.render(createElement(PromptComposer, { value: ' Hello ', onPromptSubmit: submit, onStop: stop }))
  })
  const form = required(container.querySelector('form'))
  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  expect(submit).toHaveBeenCalledWith({ text: 'Hello' })
  act(() => {
    root.render(
      createElement(PromptComposer, { value: ' Hello ', pending: true, onPromptSubmit: submit, onStop: stop })
    )
  })
  act(() => {
    required(container.querySelector<HTMLButtonElement>('[data-ui-prompt-stop]')).click()
  })
  expect(stop).toHaveBeenCalledTimes(1)
  expect(required(container.querySelector('textarea')).value).toBe(' Hello ')
})

test('standard form ID owns external submit controls and the textarea has its own label ID', () => {
  const { root, container } = mount()
  const submit = vi.fn()
  act(() => {
    root.render(
      createElement(
        'div',
        null,
        createElement(PromptComposer, { id: 'composer', value: 'Hello', onPromptSubmit: submit }),
        createElement('button', { form: 'composer', type: 'submit' }, 'External send')
      )
    )
  })
  const form = required(container.querySelector('form'))
  const input = required(container.querySelector('textarea'))
  const external = required(container.querySelector<HTMLButtonElement>('button[form]'))
  expect(form.id).toBe('composer')
  expect(input.id).not.toBe(form.id)
  expect(container.querySelector('label')?.htmlFor).toBe(input.id)
  expect(external.form).toBe(form)
  act(() => {
    external.click()
  })
  expect(submit).toHaveBeenCalledWith({ text: 'Hello' })
})

test('native reset updates the uncontrolled React draft and canceled reset keeps it', () => {
  const { root, container } = mount()
  const change = vi.fn()
  act(() => {
    root.render(createElement(PromptComposer, { defaultValue: 'Initial', onValueChange: change }))
  })
  act(() => {
    required(container.querySelector('form')).reset()
  })
  expect(change).toHaveBeenCalledWith('Initial')
  act(() => {
    root.render(
      createElement(PromptComposer, {
        defaultValue: 'Initial',
        onValueChange: change,
        onReset: event => {
          event.preventDefault()
        }
      })
    )
  })
  act(() => {
    required(container.querySelector('form')).reset()
  })
  expect(change).toHaveBeenCalledTimes(1)
})

test('approval callbacks stop when the consumer changes the request status', () => {
  const { root, container } = mount()
  const respond = vi.fn()
  act(() => {
    root.render(
      createElement(ApprovalCard, { label: 'Review', requestId: 'one', statusLabel: 'Pending', onResponse: respond })
    )
  })
  const button = required(container.querySelector<HTMLButtonElement>('[data-ui-approval-response="approve"]'))
  act(() => {
    button.click()
  })
  expect(respond).toHaveBeenCalledWith({ requestId: 'one', response: 'approve' })
  act(() => {
    root.render(
      createElement(ApprovalCard, {
        label: 'Review',
        requestId: 'one',
        status: 'approved',
        statusLabel: 'Approved',
        onResponse: respond
      })
    )
  })
  expect(button.disabled).toBe(true)
  act(() => {
    button.click()
  })
  expect(respond).toHaveBeenCalledTimes(1)
})

test('stream content remains outside polite status and invalid citations are inert', () => {
  const { root, container } = mount()
  act(() => {
    root.render(
      createElement(
        StreamMessage,
        { status: 'streaming', statusLabel: 'Writing' },
        // biome-ignore lint/security/noScriptUrl: the test asserts that a javascript: URL is rejected.
        createElement(SourceCitation, { href: 'javascript:alert(1)', label: 'Source' })
      )
    )
  })
  expect(required(container.querySelector('[data-ui-stream-content]')).getAttribute('aria-live')).toBe('off')
  expect(required(container.querySelector('[role="status"]')).textContent).toBe('Writing')
  expect(container.querySelector('a')).toBeNull()
})

// jsdom queues the native toggle event as a task after the open attribute changes.
const settle = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })
const clickSummary = async (details: HTMLDetailsElement) => {
  await act(async () => {
    required(details.querySelector('summary')).click()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

test('reasoning server markup opens only while streaming and marks the content busy', () => {
  const streaming = renderToStaticMarkup(
    createElement(Reasoning, { label: 'Thinking…', status: 'streaming' }, 'Step one')
  )
  expect(streaming).toBe(
    [
      '<details class="ui-reasoning" data-collapse-on-complete="true" data-status="streaming"',
      ' data-ui-reasoning="true" open=""><summary><span class="ui-reasoning__label">Thinking…</span></summary>',
      '<div aria-busy="true" aria-live="off" class="ui-reasoning__content" data-ui-reasoning-content="true">',
      'Step one</div></details>'
    ].join('')
  )
  const complete = renderToStaticMarkup(createElement(Reasoning, { label: 'Thought for 2 seconds' }, 'Done'))
  expect(complete).toContain('data-status="complete"')
  expect(complete).toContain('aria-busy="false"')
  expect(complete).not.toContain('open=')
  expect(
    renderToStaticMarkup(createElement(Reasoning, { defaultOpen: true, label: 'Thought', status: 'complete' }))
  ).toContain('open=""')
})

test('reasoning opens while streaming and closes once when streaming ends', async () => {
  const { root, container } = mount()
  const toggle = vi.fn()
  const render = (status: LumenStreamStatus) => {
    act(() => {
      root.render(createElement(Reasoning, { label: 'Thinking…', onToggle: toggle, status }, 'Step one'))
    })
  }
  render('streaming')
  const details = required(container.querySelector<HTMLDetailsElement>('details[data-ui-reasoning]'))
  const content = required(container.querySelector('[data-ui-reasoning-content]'))
  expect(details.open).toBe(true)
  expect(content.getAttribute('aria-busy')).toBe('true')
  expect(content.getAttribute('aria-live')).toBe('off')
  render('complete')
  await settle()
  expect(details.open).toBe(false)
  expect(details.dataset.status).toBe('complete')
  expect(content.getAttribute('aria-busy')).toBe('false')
  expect(toggle).toHaveBeenCalled()
  render('complete')
  expect(details.open).toBe(false)
  render('streaming')
  await settle()
  expect(details.open).toBe(true)
})

test('reasoning keeps the person’s choice over later status changes', async () => {
  const { root, container } = mount()
  const render = (status: LumenStreamStatus) => {
    act(() => {
      root.render(createElement(Reasoning, { label: 'Thinking…', status }, 'Step one'))
    })
  }
  render('streaming')
  const details = required(container.querySelector<HTMLDetailsElement>('details'))
  await clickSummary(details)
  expect(details.open).toBe(false)
  render('complete')
  render('streaming')
  await settle()
  expect(details.open).toBe(false)
  await clickSummary(details)
  expect(details.open).toBe(true)
  render('complete')
  await settle()
  expect(details.open).toBe(true)
})

test('reasoning reopened after completion stays open through the next stream', async () => {
  const { root, container } = mount()
  const render = (status: LumenStreamStatus) => {
    act(() => {
      root.render(createElement(Reasoning, { label: 'Thought', status }, 'Step one'))
    })
  }
  render('complete')
  const details = required(container.querySelector<HTMLDetailsElement>('details'))
  expect(details.open).toBe(false)
  await clickSummary(details)
  expect(details.open).toBe(true)
  render('streaming')
  render('complete')
  await settle()
  expect(details.open).toBe(true)
})

test('reasoning can stay open after streaming ends', async () => {
  const { root, container } = mount()
  const render = (status: LumenStreamStatus) => {
    act(() => {
      root.render(createElement(Reasoning, { collapseOnComplete: false, label: 'Thinking…', status }, 'Step one'))
    })
  }
  render('streaming')
  const details = required(container.querySelector<HTMLDetailsElement>('details'))
  expect(details.dataset.collapseOnComplete).toBe('false')
  render('complete')
  await settle()
  expect(details.open).toBe(true)
})

test('message actions render copy, retry, and rating in order and keep an uncontrolled rating', () => {
  const { root, container } = mount()
  const feedback = vi.fn()
  const retry = vi.fn()
  const bubbled = vi.fn()
  container.addEventListener('ui:message-feedback', bubbled)
  act(() => {
    root.render(
      createElement(MessageActions, {
        copyValue: 'The answer',
        messageId: 'm1',
        onFeedback: feedback,
        onRetry: retry,
        retry: true
      })
    )
  })
  const group = required(container.querySelector<HTMLElement>('[data-ui-message-actions]'))
  const action = (name: string) =>
    required(group.querySelector<HTMLButtonElement>(`button[data-ui-message-action="${name}"]`))
  expect(group.getAttribute('role')).toBe('group')
  expect(group.getAttribute('aria-label')).toBe('Message actions')
  expect(group.dataset.feedback).toBe('')
  expect(group.dataset.messageId).toBe('m1')
  expect([...group.querySelectorAll('button')].map(button => button.textContent)).toEqual([
    'CopyCopiedCould not copy',
    'Retry',
    'Good response',
    'Bad response'
  ])
  const copy = required(group.querySelector<HTMLButtonElement>('[data-ui-copy-button]'))
  expect(copy.getAttribute('aria-label')).toBe('Copy')
  expect(copy.classList.contains('ui-button--ghost')).toBe(true)
  expect(copy.classList.contains('ui-button--icon')).toBe(true)
  expect(action('positive').getAttribute('aria-pressed')).toBe('false')
  act(() => {
    action('positive').click()
  })
  expect(feedback).toHaveBeenLastCalledWith({ messageId: 'm1', value: 'positive' })
  expect(group.dataset.feedback).toBe('positive')
  expect(action('positive').getAttribute('aria-pressed')).toBe('true')
  expect(action('negative').getAttribute('aria-pressed')).toBe('false')
  expect(bubbled).toHaveBeenCalledTimes(1)
  act(() => {
    action('negative').click()
  })
  expect(feedback).toHaveBeenLastCalledWith({ messageId: 'm1', value: 'negative' })
  expect(group.dataset.feedback).toBe('negative')
  act(() => {
    action('negative').click()
  })
  expect(feedback).toHaveBeenLastCalledWith({ messageId: 'm1', value: null })
  expect(group.dataset.feedback).toBe('')
  expect(action('negative').getAttribute('aria-pressed')).toBe('false')
  act(() => {
    action('retry').click()
  })
  expect(retry).toHaveBeenCalledWith({ messageId: 'm1' })
  expect(feedback).toHaveBeenCalledTimes(3)
})

test('a controlled rating changes only when the parent passes a new value', () => {
  const { root, container } = mount()
  const feedback = vi.fn()
  const render = (value: LumenMessageFeedback | null) => {
    act(() => {
      root.render(createElement(MessageActions, { feedback: value, messageId: 'm1', onFeedback: feedback }))
    })
  }
  render('positive')
  const group = required(container.querySelector<HTMLElement>('[data-ui-message-actions]'))
  const positive = required(group.querySelector<HTMLButtonElement>('[data-ui-message-action="positive"]'))
  const negative = required(group.querySelector<HTMLButtonElement>('[data-ui-message-action="negative"]'))
  act(() => {
    negative.click()
  })
  expect(feedback).toHaveBeenLastCalledWith({ messageId: 'm1', value: 'negative' })
  expect(group.dataset.feedback).toBe('positive')
  expect(positive.getAttribute('aria-pressed')).toBe('true')
  act(() => {
    positive.click()
  })
  expect(feedback).toHaveBeenLastCalledWith({ messageId: 'm1', value: null })
  expect(group.dataset.feedback).toBe('positive')
  render(null)
  expect(group.dataset.feedback).toBe('')
  expect(positive.getAttribute('aria-pressed')).toBe('false')
  act(() => {
    positive.click()
  })
  expect(feedback).toHaveBeenLastCalledWith({ messageId: 'm1', value: 'positive' })
  expect(group.dataset.feedback).toBe('')
})

test('message actions start from a default rating and leave out copy and retry unless asked', () => {
  const { root, container } = mount()
  act(() => {
    root.render(
      createElement(
        MessageActions,
        { defaultFeedback: 'negative', messageId: 'm2' },
        createElement('button', { type: 'button' }, 'Share')
      )
    )
  })
  const group = required(container.querySelector<HTMLElement>('[data-ui-message-actions]'))
  expect(group.dataset.feedback).toBe('negative')
  expect(group.querySelector('[data-ui-copy-button]')).toBeNull()
  expect(group.querySelector('[data-ui-message-action="retry"]')).toBeNull()
  expect([...group.querySelectorAll('button')].map(button => button.textContent)).toEqual([
    'Good response',
    'Bad response',
    'Share'
  ])
  act(() => {
    root.render(createElement(MessageActions, { messageId: 'm2', retry: true, showFeedback: false }))
  })
  expect([...group.querySelectorAll('button')].map(button => button.textContent)).toEqual(['Retry'])
})

test('disabled message actions and a missing message id keep retry and rating silent but copy available', () => {
  const { root, container } = mount()
  const feedback = vi.fn()
  const retry = vi.fn()
  const render = (messageId: string, disabled: boolean) => {
    act(() => {
      root.render(
        createElement(MessageActions, {
          copyValue: 'The answer',
          disabled,
          messageId,
          onFeedback: feedback,
          onRetry: retry,
          retry: true
        })
      )
    })
  }
  const cases: [messageId: string, disabled: boolean][] = [
    ['m1', true],
    ['', false]
  ]
  for (const [messageId, disabled] of cases) {
    render(messageId, disabled)
    const group = required(container.querySelector<HTMLElement>('[data-ui-message-actions]'))
    expect(group.dataset.disabled).toBe(String(disabled))
    for (const button of group.querySelectorAll<HTMLButtonElement>('button[data-ui-message-action]')) {
      expect(button.disabled).toBe(true)
      act(() => {
        button.click()
      })
    }
    expect(required(group.querySelector<HTMLButtonElement>('[data-ui-copy-button]')).disabled).toBe(false)
    expect(group.dataset.feedback).toBe('')
  }
  expect(feedback).not.toHaveBeenCalled()
  expect(retry).not.toHaveBeenCalled()
})

test('prompt suggestions stay out of the page until they have prompts and report the latest callback', () => {
  const { root, container } = mount()
  const first = vi.fn()
  const latest = vi.fn()
  act(() => {
    root.render(createElement(PromptSuggestions, { onSuggestionSelect: first, suggestions: [] }))
  })
  expect(container.innerHTML).toBe('')
  const render = (onSuggestionSelect: typeof first) => {
    act(() => {
      root.render(
        createElement(PromptSuggestions, {
          onSuggestionSelect,
          suggestions: [
            { label: '  ' },
            { label: ' Summarize ', value: ' Summarize this thread ' },
            { label: 'Translate' },
            { label: 'Translate' }
          ]
        })
      )
    })
  }
  render(first)
  render(latest)
  const group = required(container.querySelector<HTMLElement>('[data-ui-prompt-suggestions]'))
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('button[data-ui-prompt-suggestion]')]
  expect(group.getAttribute('role')).toBe('group')
  expect(group.getAttribute('aria-label')).toBe('Suggested prompts')
  expect(group.dataset.disabled).toBe('false')
  expect(group.dataset.submitOnSelect).toBe('false')
  expect(group.hasAttribute('data-target')).toBe(false)
  expect(buttons.map(button => [button.textContent, button.dataset.value])).toEqual([
    ['Summarize', 'Summarize this thread'],
    ['Translate', 'Translate'],
    ['Translate', 'Translate']
  ])
  expect(buttons[0]?.className).toBe('ui-button ui-button--outline ui-button--sm')
  act(() => {
    required(buttons[0] ?? null).click()
  })
  expect(latest).toHaveBeenCalledWith({ value: 'Summarize this thread' })
  expect(first).not.toHaveBeenCalled()
  act(() => {
    root.render(
      createElement(PromptSuggestions, { suggestions: [] }, createElement('a', { href: '/prompts' }, 'More prompts'))
    )
  })
  expect(required(container.querySelector('[data-ui-prompt-suggestions]')).textContent).toBe('More prompts')
})

test('disabled prompt suggestions do not report a choice', () => {
  const { root, container } = mount()
  const select = vi.fn()
  act(() => {
    root.render(
      createElement(PromptSuggestions, {
        disabled: true,
        onSuggestionSelect: select,
        suggestions: [{ label: 'Summarize' }]
      })
    )
  })
  const button = required(container.querySelector<HTMLButtonElement>('[data-ui-prompt-suggestion]'))
  expect(required(container.querySelector<HTMLElement>('[data-ui-prompt-suggestions]')).dataset.disabled).toBe('true')
  expect(button.disabled).toBe(true)
  act(() => {
    button.click()
  })
  expect(select).not.toHaveBeenCalled()
})

test('a suggestion fills an uncontrolled React prompt composer and can submit it', () => {
  const { root, container } = mount()
  const change = vi.fn()
  const select = vi.fn()
  const submit = vi.fn()
  const render = (submitOnSelect: boolean) => {
    act(() => {
      root.render(
        createElement(
          'div',
          null,
          createElement(PromptSuggestions, {
            onSuggestionSelect: select,
            submitOnSelect,
            suggestions: [{ label: 'Summarize', value: 'Summarize this thread' }],
            target: 'composer'
          }),
          createElement(PromptComposer, { id: 'composer', onPromptSubmit: submit, onValueChange: change })
        )
      )
    })
  }
  render(false)
  const input = required(container.querySelector<HTMLTextAreaElement>('#composer-input'))
  const send = required(container.querySelector<HTMLButtonElement>('[data-ui-prompt-send]'))
  const suggestion = required(container.querySelector<HTMLButtonElement>('[data-ui-prompt-suggestion]'))
  expect(send.disabled).toBe(true)
  act(() => {
    suggestion.click()
  })
  expect(select).toHaveBeenCalledWith({ value: 'Summarize this thread' })
  expect(input.value).toBe('Summarize this thread')
  expect(change).toHaveBeenLastCalledWith('Summarize this thread')
  expect(send.disabled).toBe(false)
  expect(submit).not.toHaveBeenCalled()
  render(true)
  expect(input.value).toBe('Summarize this thread')
  act(() => {
    suggestion.click()
  })
  expect(submit).toHaveBeenCalledWith({ text: 'Summarize this thread' })
})
