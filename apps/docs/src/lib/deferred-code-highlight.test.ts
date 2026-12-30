// @vitest-environment jsdom

import { lumenCodeTokenClassNames, renderLumenCodeHtml } from '@santi020k/lumen-core'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderCodeTokens } from './code-highlight-tokens'
import { type LoadCodeRenderer, watchCodeHighlights } from './deferred-code-highlight'

const source = 'const markup = "<img src=x onerror=alert(1)> & close"\nexport default markup'

const escapeSource = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const panel = (value: string, hidden: boolean, code = source): string =>
  `<div role="tabpanel" data-value="${value}"${hidden ? ' hidden' : ''}><figure data-ui-code data-language="tsx"><pre><code data-code-plain>${escapeSource(code)}</code></pre></figure></div>`

const required = <Value>(value: Value | null | undefined): Value => {
  if (value === null || value === undefined) throw new Error('Expected a value.')

  return value
}

const panelIn = (value: string): HTMLElement => required(document.querySelector<HTMLElement>(`[data-value="${value}"]`))

const codeIn = (value: string): HTMLElement => required(panelIn(value).querySelector<HTMLElement>('pre > code'))

const loadRenderer = vi.fn<LoadCodeRenderer>(async () => renderCodeTokens)

const flush = async (): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

afterEach(() => {
  document.body.replaceChildren()
  loadRenderer.mockClear()
})

describe('code highlight tokens', () => {
  it('builds the same highlight as core from text nodes', () => {
    const fragment = renderCodeTokens(document, source, 'tsx')
    const container = document.createElement('code')

    container.append(fragment)

    expect(container.innerHTML).toBe(renderLumenCodeHtml(source, 'tsx'))
    expect(container.querySelector(`.${lumenCodeTokenClassNames.keyword}`)?.textContent).toBe('const')
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toBe(source)
  })
})

describe('deferred code highlights', () => {
  it('loads nothing while plain panels stay hidden', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', true)}${panel('vue', true)}</div>`

    watchCodeHighlights(document.body, loadRenderer)

    await flush()

    expect(loadRenderer).not.toHaveBeenCalled()
    expect(codeIn('react').querySelector('span')).toBeNull()
    expect(codeIn('react').textContent).toBe(source)
  })

  it('highlights a plain panel that is already open, such as a restored tab', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', false)}${panel('vue', true)}</div>`

    watchCodeHighlights(document.body, loadRenderer)

    await flush()

    expect(codeIn('react').querySelector(`.${lumenCodeTokenClassNames.keyword}`)).not.toBeNull()
    expect(codeIn('react').textContent).toBe(source)
    expect(codeIn('react').hasAttribute('data-code-plain')).toBe(false)
    expect(codeIn('vue').querySelector('span')).toBeNull()
    expect(document.querySelector('img')).toBeNull()
  })

  it('highlights a panel once it opens, however the tab was chosen', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', true)}${panel('vue', true)}</div>`

    watchCodeHighlights(document.body, loadRenderer)

    panelIn('react').hidden = false

    await flush()

    expect(loadRenderer).toHaveBeenCalledOnce()
    expect(codeIn('react').querySelector('span')).not.toBeNull()
    expect(codeIn('react').textContent).toBe(source)
    expect(codeIn('vue').querySelector('span')).toBeNull()
  })

  it('keeps the plain text when the tokenizer fails to load', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', false)}</div>`

    watchCodeHighlights(document.body, async () => {
      throw new Error('offline')
    })

    await flush()

    expect(codeIn('react').querySelector('span')).toBeNull()
    expect(codeIn('react').textContent).toBe(source)
  })

  it('drops a pending highlight after watching stops', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', true)}</div>`

    let finishLoading: (render: typeof renderCodeTokens) => void = () => undefined

    const pending = new Promise<typeof renderCodeTokens>(resolve => {
      finishLoading = resolve
    })

    const stop = watchCodeHighlights(document.body, () => pending)

    panelIn('react').hidden = false

    await flush()

    stop()
    finishLoading(renderCodeTokens)

    await flush()

    expect(codeIn('react').querySelector('span')).toBeNull()
    expect(codeIn('react').textContent).toBe(source)
  })

  it('keeps code that changed while the tokenizer loaded', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', true)}</div>`

    let finishLoading: (render: typeof renderCodeTokens) => void = () => undefined

    const pending = new Promise<typeof renderCodeTokens>(resolve => {
      finishLoading = resolve
    })

    watchCodeHighlights(document.body, () => pending)

    panelIn('react').hidden = false

    await flush()

    codeIn('react').textContent = 'changed'
    finishLoading(renderCodeTokens)

    await flush()

    expect(codeIn('react').querySelector('span')).toBeNull()
    expect(codeIn('react').textContent).toBe('changed')
  })

  it('stops watching when asked', async () => {
    document.body.innerHTML = `<div data-ui-tabs>${panel('react', true)}</div>`

    const stop = watchCodeHighlights(document.body, loadRenderer)

    stop()

    panelIn('react').hidden = false

    await flush()

    expect(loadRenderer).not.toHaveBeenCalled()
    expect(codeIn('react').querySelector('span')).toBeNull()
  })
})
