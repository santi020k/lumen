// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test as it, type Mock, vi } from 'vitest'

import { StarterApp } from '../templates/starters/ai/src/lumen/ai.js'

const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL')
const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL')

const restore = (name: 'createObjectURL' | 'revokeObjectURL', descriptor: PropertyDescriptor | undefined) => {
  if (descriptor) Object.defineProperty(URL, name, descriptor)
  else Reflect.deleteProperty(URL, name)
}

let container: HTMLDivElement
let root: Root
let created: string[]
let revokeObjectURL: Mock<(url: string) => void>

const revoked = () => revokeObjectURL.mock.calls.map(([url]) => url)

const attach = (...names: string[]) => {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')

  if (!input) throw new Error('Missing file input')

  Object.defineProperty(input, 'files', {
    configurable: true,
    value: names.map(name => new File(['x'], name, { type: 'image/png' }))
  })

  act(() => {
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

const press = (label: string) => {
  const button = container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)

  if (!button) throw new Error(`Missing ${label}`)

  act(() => {
    button.click()
  })
}

// Uploads advance 20% every 200 ms, so one second finishes a file and fails a “fail” fixture at 60%.
const finishUploads = () => {
  act(() => {
    vi.advanceTimersByTime(1000)
  })
}

const sendPrompt = (text: string) => {
  const form = container.querySelector('form[data-ui-prompt-composer]')

  if (!form) throw new Error('Missing prompt composer')

  act(() => {
    form.dispatchEvent(new CustomEvent('ui:prompt-submit', { cancelable: true, detail: { text } }))
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  created = []
  revokeObjectURL = vi.fn((_url: string) => undefined)
  // jsdom has no object URLs, so the test hands out predictable ones and records revocations.
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: () => {
      const url = `blob:preview-${created.length + 1}`

      created.push(url)

      return url
    },
    writable: true
  })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL, writable: true })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  act(() => {
    root.render(createElement(StarterApp))
  })
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  restore('createObjectURL', originalCreate)
  restore('revokeObjectURL', originalRevoke)
})

describe('AI starter image previews', () => {
  it('revokes a preview when its unsent file is removed or canceled, and only once', () => {
    attach('ready.png')
    finishUploads()
    press('Remove ready.png')

    expect(revoked()).toEqual(['blob:preview-1'])

    attach('pending.png')
    press('Cancel pending.png')

    expect(revoked()).toEqual(['blob:preview-1', 'blob:preview-2'])

    act(() => {
      root.unmount()
    })
    root = createRoot(container)

    expect(revoked()).toEqual(['blob:preview-1', 'blob:preview-2'])
  })

  it('keeps sent previews and revokes failed files cleared by sending', () => {
    attach('sent.png', 'fail.png')
    finishUploads()

    expect(container.textContent).toContain('Upload interrupted.')

    sendPrompt('Summarize the attached files')

    expect(revoked()).toEqual(['blob:preview-2'])
    expect(container.querySelector('[aria-label="Attached files"]')?.textContent).toContain('sent.png')

    // The thread still shows the sent preview, so only unmounting releases it.
    act(() => {
      root.unmount()
    })
    root = createRoot(container)

    expect(revoked()).toEqual(['blob:preview-2', 'blob:preview-1'])
  })
})
