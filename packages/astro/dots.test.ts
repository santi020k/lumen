// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { runtimeController as dotVeil } from './runtime/controllers/dot-veil.js'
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

  dotVeil.cleanup()

  motionToggle.cleanup()

  document.body.replaceChildren()
})

describe('dot component sources', () => {
  it.each(['DotScene', 'DotSequence'])('exposes project controls on %s', async name => {
    const source = await read(`./components/${name}.astro`)
    expect(source).toContain('JSON.stringify(config)')
    expect(source).toContain("data-paused={paused ? '' : undefined}")
    expect(source).toContain('data-position={position}')
  })

  it.each([
    ['DotChart', 'chart'],
    ['DotBorder', 'effect'],
    ['DotBurst', 'effect'],
    ['DotConstellation', 'effect'],
    ['DotDrawing', 'effect'],
    ['DotScroll', 'effect'],
    ['DotCounter', 'effect'],
    ['DotDissolve', 'effect'],
    ['DotMagnet', 'effect'],
    ['DotPageTransition', 'effect'],
    ['DotPoster', 'effect'],
    ['DotReadingProgress', 'effect'],
    ['DotReveal', 'effect'],
    ['DotScramble', 'effect'],
    ['DotTicker', 'effect'],
    ['DotTypography', 'effect'],
    ['DotScene', 'effect'],
    ['DotSequence', 'effect'],
    ['DotGeometry', 'effect'],
    ['DotAudio', 'effect'],
    ['DotPhysics', 'effect'],
    ['DotIllustration', 'effect'],
    ['DotGradient', 'effect'],
    ['DotSignature', 'effect'],
    ['AnimationTimeline', 'effect'],
    ['KeyframeEditor', 'effect'],
    ['GradientEditor', 'effect'],
    ['CanvasToolbar', 'effect'],
    ['PresetGallery', 'effect'],
    ['DotSpectrum', 'effect'],
    ['DotTrail', 'effect'],
    ['DotTransition', 'effect'],
    ['DotCursor', 'cursor'],
    ['DotMorph', 'shape'],
    ['DotText', 'shape'],
    ['DotField', 'field'],
    ['DotFlow', 'flow'],
    ['DotGlobe', 'globe'],
    ['DotImage', 'image'],
    ['DotProgress', 'progress'],
    ['DotShape', 'shape'],
    ['DotSurface', 'surface'],
    ['DotVeil', 'veil'],
    ['DotWave', 'wave']
  ])('marks %s for the runtime', async (name, kind) => {
    const source = await read(`./components/${name}.astro`)

    expect(source).toContain(`data-ui-dots="${kind}"`)
    expect(source).not.toContain('<script')
  })

  it('draws a secret value mask in dots only on request', async () => {
    const source = await read('./components/SecretValue.astro')

    expect(source).toContain("data-ui-dots={dots ? 'secret' : undefined}")
    expect(source).toContain("data-mask={dots ? 'dots' : undefined}")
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

describe('dot veil runtime', () => {
  const veil = (label: string, content = ''): string =>
    `<div data-state="closed" data-ui-dot-veil data-ui-dot-veil-hide-label="Hide ${label}" data-ui-dot-veil-show-label="Show ${label}"><div>${content}</div><button aria-expanded="false" data-ui-dot-veil-toggle type="button"><span data-slot="dot-veil-toggle-label">Show ${label}</span></button></div>`

  const isOpen = (root: Element | null | undefined): boolean => root?.getAttribute('data-state') === 'open'

  it('opens and closes a veil and says so', () => {
    document.body.innerHTML = veil('the ending')

    dotVeil.init(document)

    dotVeil.init(document)

    const root = document.body.firstElementChild
    const button = document.querySelector('button')
    const changes: unknown[] = []

    document.body.addEventListener('ui:dot-veil-change', event => {
      if (event instanceof CustomEvent) changes.push(event.detail)
    })

    button?.click()

    expect(isOpen(root)).toBe(true)
    expect(button?.getAttribute('aria-expanded')).toBe('true')
    expect(button?.textContent).toBe('Hide the ending')

    button?.click()

    expect(isOpen(root)).toBe(false)
    expect(button?.textContent).toBe('Show the ending')
    expect(changes).toEqual([{ open: true }, { open: false }])

    dotVeil.cleanup()

    button?.click()

    expect(isOpen(root)).toBe(false)
  })

  it('keeps a veil inside another one separate', () => {
    document.body.innerHTML = veil('the plot', veil('the ending'))

    dotVeil.init(document)

    const [outer, inner] = document.querySelectorAll('[data-ui-dot-veil]')

    inner?.querySelector('button')?.click()

    expect(isOpen(inner)).toBe(true)
    expect(isOpen(outer)).toBe(false)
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
