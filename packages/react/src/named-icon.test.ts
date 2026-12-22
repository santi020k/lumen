// @vitest-environment jsdom

import type { LumenIconData } from '@santi020k/lumen-core'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Icon } from './components.js'

// Like core, one request per icon is shared and records its artwork once it loads. Each request
// waits until the test settles it. Count loads of the artwork, including retries after a failure.
const icons = vi.hoisted(() => ({
  loads: [] as string[],
  loaded: new Map<string, LumenIconData>(),
  requests: new Map<string, { promise: Promise<LumenIconData | null>; resolve: (icon: LumenIconData | null) => void }>()
}))

vi.mock('@santi020k/lumen-core/icon-loader', () => ({
  getLoadedLumenIcon: (name: string) => icons.loaded.get(name) ?? null,
  loadLumenIcon: (name: string) => {
    const pending = icons.requests.get(name)

    if (pending) return pending.promise

    icons.loads.push(name)

    let settleRequest: (icon: LumenIconData | null) => void = () => undefined
    const promise = new Promise<LumenIconData | null>(resolve => {
      settleRequest = resolve
    })

    icons.requests.set(name, { promise, resolve: settleRequest })

    return promise
  }
}))

const artwork = (name: string): LumenIconData => ({ name, node: [['path', { d: 'M0 0h24' }]], size: 24 })

let root: Root | undefined

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  icons.loads.length = 0
  icons.loaded.clear()
  icons.requests.clear()
  vi.unstubAllGlobals()
})

const settle = async (name: string, icon: LumenIconData | null) => {
  const pending = icons.requests.get(name)

  if (!pending) throw new Error(`No pending ${name} icon request`)

  icons.requests.delete(name)

  if (icon) icons.loaded.set(name, icon)

  await act(async () => {
    pending.resolve(icon)
    await pending.promise
  })
}

// Awaiting act lets React retry a suspended icon when its request settles.
const render = async (props: Parameters<typeof Icon>[0]) => {
  const container = document.createElement('div')

  document.body.append(container)
  root = createRoot(container)
  await act(async () => {
    root?.render(createElement(Icon, props))
  })

  return container
}

test('shows the children while a named icon loads, then its artwork', async () => {
  const container = await render({ children: '*', name: 'pending-icon' })

  expect(container.querySelector('.ui-icon')?.textContent).toBe('*')
  expect(container.querySelector('svg')).toBeNull()

  await settle('pending-icon', artwork('pending-icon'))

  expect(container.querySelector('svg')?.getAttribute('class')).toBe('ui-icon__svg lucide-pending-icon')
  expect(container.querySelector('.ui-icon')?.textContent).toBe('')
})

test('keeps the latest fallback when a superseded icon finishes loading', async () => {
  const container = await render({ children: 'First', name: 'first-icon' })

  await act(async () => {
    root?.render(createElement(Icon, { name: 'second-icon' }, 'Second'))
  })

  await settle('first-icon', artwork('first-icon'))
  expect(container.textContent).toBe('Second')
  expect(container.querySelector('svg')).toBeNull()

  await settle('second-icon', artwork('second-icon'))
  expect(container.textContent).toBe('')
  expect(container.querySelector('svg')?.getAttribute('class')).toBe('ui-icon__svg lucide-second-icon')
})

test('draws an icon that has already loaded without waiting', async () => {
  icons.loaded.set('ready-icon', artwork('ready-icon'))

  const container = await render({ name: 'ready-icon' })

  expect(container.querySelector('svg')?.getAttribute('class')).toBe('ui-icon__svg lucide-ready-icon')
  expect(icons.loads).toEqual([])
})

test('keeps the children for an unknown name', async () => {
  const container = await render({ children: '?', name: 'unknown' })

  await settle('unknown', null)

  expect(container.querySelector('.ui-icon')?.textContent).toBe('?')
  expect(container.querySelector('svg')).toBeNull()
})

test('keeps the children when the icon fails to load and asks again after a remount', async () => {
  const container = await render({ children: '!', name: 'flaky-icon' })

  await settle('flaky-icon', null)

  expect(container.querySelector('.ui-icon')?.textContent).toBe('!')

  await act(async () => {
    root?.render(createElement(Icon, { className: 'again', name: 'flaky-icon' }, '!'))
  })

  expect(icons.loads).toEqual(['flaky-icon'])

  act(() => root?.unmount())
  await render({ children: '!', name: 'flaky-icon' })

  expect(icons.loads).toEqual(['flaky-icon', 'flaky-icon'])

  await settle('flaky-icon', artwork('flaky-icon'))

  expect(document.querySelector('svg')).not.toBeNull()
})

test('retries a failed request on the next server render without waiting for an effect cleanup', async () => {
  const markup = () => renderToStaticMarkup(createElement(Icon, { name: 'server-icon' }, '*'))

  expect(markup()).toContain('*')
  await settle('server-icon', null)

  expect(markup()).toContain('*')
  expect(icons.loads).toEqual(['server-icon', 'server-icon'])

  await settle('server-icon', artwork('server-icon'))
  expect(markup()).toContain('ui-icon__svg lucide-server-icon')
})

test('draws imported artwork at once and ignores the name', async () => {
  const container = await render({ icon: artwork('imported'), name: 'never-loaded' })

  expect(container.querySelector('svg')?.getAttribute('class')).toBe('ui-icon__svg lucide-imported')
  expect(icons.loads).toEqual([])
})

test('shares one request between icons with the same name', async () => {
  const container = document.createElement('div')

  document.body.append(container)
  root = createRoot(container)
  await act(async () => {
    root?.render(
      createElement(
        'div',
        null,
        createElement(Icon, { name: 'shared-icon' }),
        createElement(Icon, { name: 'shared-icon' })
      )
    )
  })

  expect(icons.loads).toEqual(['shared-icon'])

  await settle('shared-icon', artwork('shared-icon'))

  expect(container.querySelectorAll('svg')).toHaveLength(2)
})
