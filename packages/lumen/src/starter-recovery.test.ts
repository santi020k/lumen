// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { StarterApp as Notebook } from '../templates/starters/desktop/src/lumen/desktop.js'
import { StarterApp as Finance } from '../templates/starters/finance/src/lumen/finance.js'
import { StarterApp as Productivity } from '../templates/starters/productivity/src/lumen/productivity.js'

const key = 'notebook.documents.v1'
const backup = `${key}.unreadable`

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
})

afterEach(() => {
  localStorage.removeItem(key)
  localStorage.removeItem(backup)
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const mount = (app: typeof Notebook) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  act(() => {
    root.render(createElement(app))
  })
  return {
    click(label: string) {
      const button = [...container.querySelectorAll('button')].find(item => item.textContent?.trim() === label)
      if (!button) throw new Error(`Missing ${label}`)
      act(() => {
        button.click()
      })
    },
    unmount() {
      act(() => {
        root.unmount()
      })
    }
  }
}

test('duplicate notebook IDs are repaired without losing either record', () => {
  localStorage.setItem(
    key,
    JSON.stringify([
      { id: 2, title: 'A', body: 'one' },
      { id: 2, title: 'B', body: 'two' }
    ])
  )
  const app = mount(Notebook)
  try {
    app.click('B')
    expect(document.querySelector<HTMLTextAreaElement>('#note-body')?.value).toBe('two')
    app.click('Save all')
    expect(localStorage.getItem(key)).toBe(
      JSON.stringify([
        { id: 1, title: 'A', body: 'one' },
        { id: 2, title: 'B', body: 'two' }
      ])
    )
  } finally {
    app.unmount()
  }
})

test.each([null, 'other backup'])('recovery protects the original and any prior backup (%s)', prior => {
  localStorage.setItem(key, '{broken')
  if (prior !== null) localStorage.setItem(backup, prior)
  const app = mount(Notebook)
  try {
    expect(localStorage.getItem(key)).toBe('{broken')
    app.click('Back up original and save')
    expect(localStorage.getItem(backup)).toBe(prior ?? '{broken')
    const expected = prior === null ? /Studio journal/u : /^\{broken$/u
    expect(localStorage.getItem(key)).toMatch(expected)
  } finally {
    app.unmount()
  }
})

const typeBody = (value: string) => {
  const body = document.querySelector<HTMLTextAreaElement>('#note-body')
  if (!body) throw new Error('Missing note body')
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(body, value)
    body.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

test('a stale window keeps its edits instead of overwriting a newer save', () => {
  const app = mount(Notebook)
  try {
    const newer = JSON.stringify([{ id: 1, title: 'Other window', body: 'newer' }])
    localStorage.setItem(key, newer)
    typeBody('stale edit')
    app.click('Save all')
    expect(localStorage.getItem(key)).toBe(newer)
    expect(document.querySelector('[role="status"]')?.textContent).toMatch(/Saved notes changed/u)
    expect(document.querySelector<HTMLTextAreaElement>('#note-body')?.value).toBe('stale edit')
  } finally {
    app.unmount()
  }
})

test('a competing save while waiting for the notebook lock preserves both drafts', async () => {
  const queue: (() => void)[] = []
  const gate = new Promise<void>(resolve => {
    queue.push(resolve)
  })
  const request = vi.fn(async (_name: string, write: () => void) => {
    await gate
    write()
  })
  vi.stubGlobal('navigator', { locks: { request } })
  const app = mount(Notebook)
  try {
    typeBody('waiting draft')
    app.click('Save all')
    expect(request).toHaveBeenCalledWith(key, expect.any(Function))
    expect(localStorage.getItem(key)).toBeNull()
    const winner = JSON.stringify([{ id: 1, title: 'Other window', body: 'first draft' }])
    localStorage.setItem(key, winner)
    await act(async () => {
      for (const release of queue) release()
      await gate
    })
    expect(localStorage.getItem(key)).toBe(winner)
    expect(document.querySelector('[role="status"]')?.textContent).toMatch(/Saved notes changed/u)
    expect(document.querySelector<HTMLTextAreaElement>('#note-body')?.value).toBe('waiting draft')
  } finally {
    app.unmount()
  }
})

test('repeated saves from the same window succeed', () => {
  const app = mount(Notebook)
  try {
    typeBody('first')
    app.click('Save all')
    expect(localStorage.getItem(key)).toMatch(/"body":"first"/u)
    typeBody('second')
    app.click('Save all')
    expect(localStorage.getItem(key)).toMatch(/"body":"second"/u)
    expect(document.querySelector('[role="status"]')?.textContent).toBe('Saved on this device.')
  } finally {
    app.unmount()
  }
})

test('a failed write keeps the edit and a retry saves it', () => {
  const app = mount(Notebook)
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  try {
    typeBody('retry me')
    app.click('Save all')
    expect(localStorage.getItem(key)).toBeNull()
    expect(document.querySelector('[role="status"]')?.textContent).toMatch(/Storage unavailable/u)
    expect(document.querySelector<HTMLTextAreaElement>('#note-body')?.value).toBe('retry me')
    app.click('Save all')
    expect(localStorage.getItem(key)).toMatch(/"body":"retry me"/u)
    expect(document.querySelector('[role="status"]')?.textContent).toBe('Saved on this device.')
  } finally {
    write.mockRestore()
    app.unmount()
  }
})

test('a stale window keeps its draft without recreating deleted notes', () => {
  const app = mount(Notebook)
  try {
    typeBody('saved')
    app.click('Save all')
    expect(localStorage.getItem(key)).toMatch(/"body":"saved"/u)
    localStorage.removeItem(key)
    typeBody('draft')
    app.click('Save all')
    expect(localStorage.getItem(key)).toBeNull()
    expect(document.querySelector('[role="status"]')?.textContent).toMatch(/Saved notes changed/u)
    expect(document.querySelector<HTMLTextAreaElement>('#note-body')?.value).toBe('draft')
  } finally {
    app.unmount()
  }
})

test('the command shortcut leaves Option+N available for typing accents', () => {
  const app = mount(Productivity)
  try {
    const search = document.getElementById('starter-command-search')
    const accent = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Dead',
      code: 'KeyN',
      altKey: true
    })
    expect(search?.dispatchEvent(accent)).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    expect(document.activeElement).toBe(search)
  } finally {
    app.unmount()
  }
})

test('finance starts on the local day even near midnight', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2030, 1, 3, 23, 59))
  const app = mount(Finance)
  try {
    const date = document.querySelector<HTMLInputElement>('#finance-date')
    expect(date?.value).toBe('2030-02-03')
    expect(date?.max).toBe('2030-02-03')
  } finally {
    app.unmount()
  }
})
