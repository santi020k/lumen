import type { LumenIconData } from '@santi020k/lumen-core'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements } from './define.js'

// Like core, one request per icon is shared and records its artwork once it loads. Each request
// waits until the test settles it.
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

const preload = (...names: string[]) => {
  for (const name of names) icons.loaded.set(name, artwork(name))
}

const settle = (name: string, icon: LumenIconData | null) => {
  const pending = icons.requests.get(name)

  if (!pending) throw new Error(`No pending ${name} icon request`)

  icons.requests.delete(name)

  if (icon) icons.loaded.set(name, icon)

  pending.resolve(icon)
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

const mount = (attributes: Record<string, string>) => {
  const icon = document.createElement('lumen-icon')

  for (const [name, value] of Object.entries(attributes)) icon.setAttribute(name, value)

  document.body.append(icon)

  return icon
}

const layers = (icon: Element) => [...icon.querySelectorAll('.ui-icon__layer')]
const layerNames = (icon: Element) => layers(icon).map(layer => layer.getAttribute('data-ui-living-name'))

describe('<lumen-icon living>', () => {
  it('keeps artwork that loads before a detached icon is connected again', async () => {
    const icon = mount({ living: 'copy' })

    icon.remove()
    settle('copy', artwork('copy'))
    settle('check', artwork('check'))
    await flush()
    document.body.append(icon)

    expect(icon.querySelectorAll('.ui-icon__layer svg')).toHaveLength(2)
  })

  it('stacks preset layers with loaded artwork and marks the state on the root', () => {
    preload('copy', 'check')

    const icon = mount({ living: 'copy', state: 'copied' })

    expect(icon.classList.contains('ui-icon')).toBe(true)
    expect(icon.classList.contains('ui-icon--living')).toBe(true)
    expect(icon.getAttribute('data-ui-living')).toBe('copy')
    expect(icon.getAttribute('data-ui-living-state')).toBe('copied')
    expect(icon.getAttribute('aria-hidden')).toBe('true')
    expect(layerNames(icon)).toEqual(['copy', 'check'])
    expect(icon.querySelector('[data-ui-living-name="check"] svg')?.getAttribute('class')).toBe(
      'ui-icon__svg lucide-check'
    )
    expect(icons.calls).toEqual([])
  })

  it('changes state on the root only, keeping the layer nodes so CSS can reverse a swap', () => {
    preload('play', 'pause')

    const icon = mount({ living: 'play' })
    const before = layers(icon)

    expect(icon.getAttribute('data-ui-living-state')).toBe('paused')

    icon.setAttribute('state', 'playing')
    icon.setAttribute('state', 'paused')
    icon.setAttribute('state', 'playing')

    expect(layers(icon)).toEqual(before)
    expect(icon.getAttribute('data-ui-living-state')).toBe('playing')
  })

  it('writes progress as a custom property and drops it for an indeterminate ring', () => {
    preload('download', 'arrow-down', 'circle', 'circle-check')

    const icon = mount({ living: 'download', progress: '40', state: 'progress' })

    expect(icon.style.getPropertyValue('--ui-living-progress')).toBe('40')
    expect(icon.getAttribute('data-ui-living-progress')).toBe('determinate')

    icon.setAttribute('progress', '250')
    expect(icon.style.getPropertyValue('--ui-living-progress')).toBe('100')

    icon.removeAttribute('progress')
    expect(icon.style.getPropertyValue('--ui-living-progress')).toBe('')
    expect(icon.hasAttribute('data-ui-living-progress')).toBe(false)
  })

  it('marks a paused icon unless paused is "false"', () => {
    preload('mic', 'mic-audio-lines', 'loader-circle')

    const icon = mount({ living: 'microphone', paused: '', state: 'processing' })

    expect(icon.hasAttribute('data-ui-living-paused')).toBe(true)

    icon.setAttribute('paused', 'false')
    expect(icon.hasAttribute('data-ui-living-paused')).toBe(false)
  })

  it('swaps a list of existing icons by index or name', () => {
    preload('sun', 'moon')

    const icon = mount({ living: 'sun moon', state: 'moon', transition: 'rotate' })

    expect(icon.getAttribute('data-ui-living')).toBe('custom')
    expect(icon.getAttribute('data-ui-living-state')).toBe('1')
    expect(layers(icon).map(layer => layer.getAttribute('data-ui-living-enter'))).toEqual(['rotate', 'rotate'])

    icon.setAttribute('state', '0')
    expect(icon.getAttribute('data-ui-living-state')).toBe('0')
  })

  it('rebuilds the layers when the source changes', () => {
    preload('sun', 'moon', 'play', 'pause')

    const icon = mount({ living: 'sun moon' })
    const before = layers(icon)

    icon.setAttribute('living', 'play')

    expect(layerNames(icon)).toEqual(['play', 'pause'])
    expect(layers(icon)[0]).not.toBe(before[0])
  })

  it('names the icon when labelled', () => {
    preload('bookmark')

    const icon = mount({ label: 'Saved', living: 'bookmark', state: 'saved' })

    expect(icon.getAttribute('role')).toBe('img')
    expect(icon.getAttribute('aria-label')).toBe('Saved')
    expect(icon.hasAttribute('aria-hidden')).toBe(false)
  })

  it('loads missing layers by name and drops a response once the layers are gone', async () => {
    const icon = mount({ living: 'copy' })

    expect(icons.calls).toEqual(['copy', 'check'])
    expect(icon.querySelector('svg')).toBeNull()

    settle('copy', artwork('copy'))
    await flush()

    expect(icon.querySelector('[data-ui-living-name="copy"] svg')).not.toBeNull()

    preload('sun', 'moon')
    icon.setAttribute('living', 'sun moon')
    settle('check', artwork('check'))
    await flush()

    expect(layerNames(icon)).toEqual(['sun', 'moon'])
    expect(icon.querySelector('.lucide-check')).toBeNull()
  })

  it('keeps the layers when name changes, and returns to a plain icon once living is removed', async () => {
    preload('copy', 'check', 'search')

    const icon = mount({ living: 'copy', name: 'check' })

    icon.setAttribute('name', 'search')
    expect(layerNames(icon)).toEqual(['copy', 'check'])

    icon.removeAttribute('living')
    await flush()

    expect(layers(icon)).toEqual([])
    expect(icon.classList.contains('ui-icon--living')).toBe(false)
    expect(icon.hasAttribute('data-ui-living-state')).toBe(false)
    expect(icon.querySelector('svg')?.getAttribute('class')).toBe('ui-icon__svg lucide-search')
  })

  it('adopts server-rendered layers instead of rebuilding them', () => {
    preload('play', 'pause')

    const server = mount({ living: 'play' })
    const markup = server.innerHTML

    document.body.replaceChildren()

    const icon = document.createElement('lumen-icon')

    icon.innerHTML = markup

    const before = [...icon.children]

    icon.setAttribute('living', 'play')
    document.body.append(icon)

    expect([...icon.children]).toEqual(before)
  })
})
