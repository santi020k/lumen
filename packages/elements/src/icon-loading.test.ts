import type { LumenIconData } from '@santi020k/lumen-core'
import { afterEach, expect, test, vi } from 'vitest'

import { defineLumenElements } from './define.js'

// Like core, one request per icon is shared and records its artwork once it loads. Each request
// waits until the test settles it, so responses can arrive in any order.
const icons = vi.hoisted(() => ({
  calls: [] as string[],
  loaded: new Map<string, LumenIconData>(),
  requests: new Map<string, { promise: Promise<LumenIconData | null>; resolve: (icon: LumenIconData | null) => void }>()
}))

vi.mock('@santi020k/lumen-core/icon-loader', async () => {
  const { renderLumenIconDataSvg } = await import('@santi020k/lumen-core')

  return {
    loadLumenIcon: (name: string) => {
      icons.calls.push(name)

      const pending = icons.requests.get(name)

      if (pending) return pending.promise

      let settleRequest: (icon: LumenIconData | null) => void = () => undefined
      const promise = new Promise<LumenIconData | null>(resolve => {
        settleRequest = resolve
      })

      icons.requests.set(name, { promise, resolve: settleRequest })

      return promise
    },
    renderLoadedLumenIconSvg: (name: string) => {
      const icon = icons.loaded.get(name)

      return icon ? renderLumenIconDataSvg(icon) : null
    }
  }
})

defineLumenElements(['Icon'])

afterEach(() => {
  document.body.replaceChildren()
  icons.calls.length = 0
  icons.loaded.clear()
  icons.requests.clear()
})

const artwork = (name: string): LumenIconData => ({ name, node: [['path', { d: 'M0 0h24' }]], size: 24 })

const settle = (name: string, icon: LumenIconData | null) => {
  const pending = icons.requests.get(name)

  if (!pending) throw new Error(`No pending ${name} icon request`)

  icons.requests.delete(name)

  if (icon) icons.loaded.set(name, icon)

  pending.resolve(icon)
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

const mount = (name: string, content = '') => {
  const icon = document.createElement('lumen-icon')

  icon.innerHTML = content
  icon.setAttribute('name', name)
  document.body.append(icon)

  return icon
}

const drawnIcon = (icon: Element) => icon.querySelector('svg')?.getAttribute('class')

test('keeps first content while an icon loads, then draws it', async () => {
  const icon = mount('search', '<svg class="server"></svg>')

  expect(drawnIcon(icon)).toBe('server')

  settle('search', artwork('search'))
  await flush()

  expect(drawnIcon(icon)).toBe('ui-icon__svg lucide-search')
})

test('drops server artwork if the name changes before the first request settles', async () => {
  const icon = mount('check', '<svg class="server"></svg>')

  icon.setAttribute('label', 'Saved')
  expect(drawnIcon(icon)).toBe('server')

  icon.setAttribute('name', 'search')
  expect(icon.innerHTML).toBe('')

  settle('check', artwork('check'))
  await flush()
  expect(icon.innerHTML).toBe('')

  settle('search', artwork('search'))
  await flush()
  expect(drawnIcon(icon)).toBe('ui-icon__svg lucide-search')

  icon.removeAttribute('name')
  expect(icon.innerHTML).toBe('')
})

test('draws a loaded icon without a request', () => {
  icons.loaded.set('check', artwork('check'))

  const icon = mount('check')

  expect(drawnIcon(icon)).toBe('ui-icon__svg lucide-check')
  expect(icons.calls).toEqual([])
})

test('clears an unknown name once the loader finds nothing', async () => {
  const icon = mount('unknown', '<svg class="server"></svg>')

  settle('unknown', null)
  await flush()

  expect(icon.innerHTML).toBe('')
})

test('never shows the previous icon or a superseded response', async () => {
  icons.loaded.set('check', artwork('check'))

  const icon = mount('check')

  icon.setAttribute('name', 'search')

  // The check mark no longer matches the name while the search icon loads.
  expect(icon.innerHTML).toBe('')

  icon.setAttribute('name', 'x')
  settle('x', artwork('x'))
  await flush()
  settle('search', artwork('search'))
  await flush()

  expect(drawnIcon(icon)).toBe('ui-icon__svg lucide-x')
})

test('stays empty when an icon fails to load', async () => {
  icons.loaded.set('check', artwork('check'))

  const icon = mount('check')

  icon.setAttribute('name', 'search')
  settle('search', null)
  await flush()

  expect(icon.innerHTML).toBe('')
})
