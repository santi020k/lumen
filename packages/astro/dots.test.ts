// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { runtimeController as dots } from './runtime/controllers/dots.js'
import { runtimeController as motionToggle } from './runtime/controllers/motion-toggle.js'

const { bindLumenDots } = vi.hoisted(() => ({ bindLumenDots: vi.fn() }))

vi.mock('@santi020k/lumen-core/dots', () => ({ bindLumenDots }))

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const release = vi.fn()

beforeEach(() => {
  bindLumenDots.mockReset().mockReturnValue(release)

  release.mockReset()

  localStorage.clear()

  document.documentElement.removeAttribute('data-ui-motion')
})

afterEach(() => {
  dots.cleanup()

  motionToggle.cleanup()

  document.body.replaceChildren()
})

describe('dot component sources', () => {
  it.each([
    ['DotChart', 'chart'],
    ['DotField', 'field'],
    ['DotFlow', 'flow'],
    ['DotGlobe', 'globe'],
    ['DotImage', 'image'],
    ['DotProgress', 'progress'],
    ['DotShape', 'shape'],
    ['DotSurface', 'surface'],
    ['DotWave', 'wave']
  ])('marks %s for the runtime', async (name, kind) => {
    const source = await read(`./components/${name}.astro`)

    expect(source).toContain(`data-ui-dots="${kind}"`)
    expect(source).not.toContain('<script')
  })

  it('assembles a map only on request', async () => {
    expect(await read('./components/WorldMap.astro')).toContain(
      "data-ui-dots={animated === 'assemble' ? 'map' : undefined}"
    )
  })

  it('needs no script for DotStatus', async () => {
    const source = await read('./components/DotStatus.astro')

    expect(source).not.toContain('data-ui-dots')
    expect(source).not.toContain('<script')
    expect(source).toContain('createLumenDotStatusModel({ pattern, size })')
  })
})

describe('dots runtime', () => {
  it('binds each root once and releases the ones a page swap removed', () => {
    document.body.innerHTML = '<div data-ui-dots="field"></div><div data-ui-dots="surface"></div>'

    dots.init(document)

    dots.init(document)

    expect(bindLumenDots).toHaveBeenCalledTimes(2)

    document.body.firstElementChild?.remove()

    dots.init(document)

    expect(release).toHaveBeenCalledTimes(1)
    expect(bindLumenDots).toHaveBeenCalledTimes(2)

    dots.cleanup()

    expect(release).toHaveBeenCalledTimes(2)
  })
})

describe('motion toggle runtime', () => {
  const button =
    '<button aria-pressed="false" data-storage-key="site-motion" data-ui-motion-toggle type="button"></button>'

  it('pauses the page from any toggle and keeps the others in step', async () => {
    document.body.innerHTML = button + button

    motionToggle.init(document)

    motionToggle.init(document)

    const [first, second] = document.querySelectorAll('button')

    first?.click()

    await Promise.resolve()

    expect(document.documentElement.dataset.uiMotion).toBe('reduce')
    expect(localStorage.getItem('site-motion')).toBe('paused')
    expect(second?.getAttribute('aria-pressed')).toBe('true')

    second?.click()

    await Promise.resolve()

    expect(document.documentElement.hasAttribute('data-ui-motion')).toBe(false)
    expect(first?.getAttribute('aria-pressed')).toBe('false')
  })

  it('puts a saved pause back after a page swap', () => {
    localStorage.setItem('site-motion', 'paused')

    document.body.innerHTML = button

    motionToggle.init(document)

    expect(document.documentElement.dataset.uiMotion).toBe('reduce')
    expect(document.querySelector('button')?.getAttribute('aria-pressed')).toBe('true')
  })
})
