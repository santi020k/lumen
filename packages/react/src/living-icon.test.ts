// @vitest-environment jsdom

import {
  getLumenLivingIconNames,
  type LumenIconData,
  type LumenLivingIconPreset,
  lumenLivingIconPresets
} from '@santi020k/lumen-core'
import { loadLumenIcon } from '@santi020k/lumen-core/icon-loader'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'
import { Icon as NamedIcon } from './components.js'
import {
  bookmarkLivingIcons,
  copyLivingIcons,
  downloadLivingIcons,
  Icon,
  Moon,
  microphoneLivingIcons,
  Play,
  playLivingIcons,
  Search,
  Sun
} from './icons.js'
import { findLivingIconArtwork } from './living-icon-helpers.js'

let root: Root | undefined

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

const parse = (markup: string) => {
  const container = document.createElement('div')

  container.innerHTML = markup

  const icon = container.firstElementChild

  if (!(icon instanceof HTMLElement)) throw new Error('Expected an icon')

  return icon
}

const layerNames = (icon: Element) =>
  [...icon.querySelectorAll('.ui-icon__layer')].map(layer => layer.getAttribute('data-ui-living-name'))

describe('static Living Icons', () => {
  it('leaves an Icon without living exactly as before', () => {
    expect(renderToStaticMarkup(createElement(Icon, { icon: Search }))).not.toContain('living')
    expect(renderToStaticMarkup(createElement(Icon, { icon: Search, style: { color: 'red' } }))).toContain(
      'style="color:red"'
    )
  })

  it('stacks preset layers inside the icon wrapper and marks the state on the root', () => {
    const icon = parse(
      renderToStaticMarkup(createElement(Icon, { living: 'copy', livingIcons: copyLivingIcons, state: 'copied' }))
    )

    expect(icon.className).toBe('ui-icon ui-icon--living')
    expect(icon.getAttribute('aria-hidden')).toBe('true')
    expect(icon.dataset.uiLiving).toBe('copy')
    expect(icon.dataset.uiLivingState).toBe('copied')
    expect(layerNames(icon)).toEqual(['copy', 'check'])
    expect(icon.querySelector('[data-ui-living-name="check"]')?.getAttribute('data-ui-living-enter')).toBe('draw')
    expect(icon.querySelector('[data-ui-living-name="check"] svg')?.getAttribute('class')).toBe(
      'ui-icon__svg lucide-check'
    )
  })

  it('writes progress as a custom property beside consumer styles', () => {
    const markup = renderToStaticMarkup(
      createElement(Icon, {
        living: 'download',
        livingIcons: downloadLivingIcons,
        progress: 40,
        state: 'progress',
        style: { color: 'red' }
      })
    )
    const icon = parse(markup)

    expect(icon.style.getPropertyValue('--ui-living-progress')).toBe('40')
    expect(icon.style.color).toBe('red')
    expect(icon.dataset.uiLivingProgress).toBe('determinate')
    expect(icon.querySelector('[data-ui-living-variant="meter"] circle')).not.toBeNull()
  })

  it('names the icon when labelled and marks a paused loop', () => {
    const icon = parse(
      renderToStaticMarkup(
        createElement(Icon, {
          label: 'Processing speech',
          living: 'microphone',
          livingIcons: microphoneLivingIcons,
          paused: true,
          state: 'processing'
        })
      )
    )

    expect(icon.getAttribute('role')).toBe('img')
    expect(icon.getAttribute('aria-label')).toBe('Processing speech')
    expect(icon.hasAttribute('aria-hidden')).toBe(false)
    expect(icon.hasAttribute('data-ui-living-paused')).toBe(true)
    // The layers themselves stay decorative.
    for (const svg of icon.querySelectorAll('svg')) expect(svg.getAttribute('aria-hidden')).toBe('true')
  })

  it('swaps between a list of existing icons by index or name', () => {
    const icon = parse(
      renderToStaticMarkup(
        createElement(Icon, { living: ['sun', 'moon'], livingIcons: [Sun, Moon], state: 'moon', transition: 'rotate' })
      )
    )

    expect(icon.dataset.uiLiving).toBe('custom')
    expect(icon.dataset.uiLivingState).toBe('1')
    expect(layerNames(icon)).toEqual(['sun', 'moon'])
    expect([...icon.querySelectorAll('[data-ui-living-enter="rotate"]')]).toHaveLength(2)
  })

  it('ships the artwork every preset draws', () => {
    const artwork: [LumenLivingIconPreset, readonly LumenIconData[]][] = [
      ['bookmark', bookmarkLivingIcons],
      ['copy', copyLivingIcons],
      ['download', downloadLivingIcons],
      ['microphone', microphoneLivingIcons],
      ['play', playLivingIcons]
    ]

    expect(artwork.map(([preset]) => preset).sort()).toEqual([...lumenLivingIconPresets].sort())

    for (const [preset, icons] of artwork) expect(icons.map(icon => icon.name)).toEqual(getLumenLivingIconNames(preset))
  })

  it('keeps the same layer nodes across state changes, so CSS transitions can reverse mid-way', async () => {
    const container = document.createElement('div')

    document.body.append(container)
    root = createRoot(container)

    const render = (state: string) =>
      act(async () => {
        root?.render(createElement(Icon, { living: 'play', livingIcons: playLivingIcons, state }))
      })

    await render('paused')

    const icon = container.querySelector<HTMLElement>('.ui-icon')
    const layers = [...container.querySelectorAll('.ui-icon__layer')]

    await render('playing')
    await render('paused')
    await render('playing')

    expect(container.querySelector('.ui-icon')).toBe(icon)
    expect([...container.querySelectorAll('.ui-icon__layer')]).toEqual(layers)
    expect(icon?.dataset.uiLivingState).toBe('playing')
  })
})

describe('named Living Icons', () => {
  it('loads each layer by name when no artwork is imported', async () => {
    const render = () => parse(renderToStaticMarkup(createElement(NamedIcon, { living: 'bookmark', state: 'saved' })))

    // Each layer waits in its own boundary, so the wrapper and its state render at once.
    expect(render().dataset.uiLivingState).toBe('saved')
    expect(render().querySelector('svg')).toBeNull()

    await loadLumenIcon('bookmark')

    const icon = render()

    expect(icon.dataset.uiLivingState).toBe('saved')
    expect(layerNames(icon)).toEqual(['bookmark', 'bookmark'])
    expect(icon.querySelectorAll('svg.lucide-bookmark')).toHaveLength(2)
    expect(icon.querySelector('[data-ui-living-variant="filled"] svg')).not.toBeNull()
  })

  it('draws imported layers at once and ignores name and children', async () => {
    await loadLumenIcon('pause')

    const markup = renderToStaticMarkup(
      createElement(NamedIcon, { living: 'play', livingIcons: [Play], name: 'search', state: 'playing' }, 'fallback')
    )
    const icon = parse(markup)

    expect(markup).not.toContain('fallback')
    expect(markup).not.toContain('lucide-search')
    expect(icon.querySelector('[data-ui-living-name="play"] svg')?.getAttribute('class')).toBe(
      'ui-icon__svg lucide-play'
    )
    expect(icon.querySelector('[data-ui-living-name="pause"] svg')?.getAttribute('class')).toBe(
      'ui-icon__svg lucide-pause'
    )
  })

  it('renders a named Icon without living as before', async () => {
    await loadLumenIcon('search')

    expect(renderToStaticMarkup(createElement(NamedIcon, { name: 'search' }))).toBe(
      renderToStaticMarkup(createElement(Icon, { icon: Search }))
    )
  })
})

test('keeps colliding icon names in separate packs', () => {
  const custom = { ...Search, source: 'custom' }
  expect(findLivingIconArtwork([Search, custom], 'custom:search')).toBe(custom)
  expect(findLivingIconArtwork([custom, Search], 'search')).toBe(Search)
})
