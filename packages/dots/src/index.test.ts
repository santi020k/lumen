// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Stand in for the core binding: like the real one, it prepends a canvas, marks the host live and
// undoes both on cleanup. The renderer itself is covered by the core suite.
const bind = vi.hoisted(() =>
  vi.fn((root: HTMLElement) => {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    root.prepend(canvas)
    root.dataset.dots = 'live'
    return () => {
      canvas.remove()
      delete root.dataset.dots
    }
  })
)

// The scroll binding is covered by the core suite. Here it only has to be forwarded.
const scrollCleanup = vi.hoisted(() => vi.fn())
const bindScroll = vi.hoisted(() => vi.fn((_root: HTMLElement, _update: unknown) => scrollCleanup))

vi.mock('@santi020k/lumen-core/dot-studio', () => ({ bindDotComposition: bind, bindDotScroll: bindScroll }))

const { bindDotScroll, mountDots } = await import('./index.js')

let host: HTMLElement

beforeEach(() => {
  bind.mockClear()
  bindScroll.mockClear()
  host = document.createElement('section')
  host.innerHTML = '<h1>Hello</h1><button type="button">Start</button>'
  document.body.append(host)
})

afterEach(() => {
  host.remove()
})

describe('mountDots', () => {
  it('exports only the mount, scroll and sequence functions and binds nothing on import', async () => {
    expect(Object.keys(await import('./index.js')).sort()).toEqual(['DotSequence', 'bindDotScroll', 'mountDots'])
    expect(bind).not.toHaveBeenCalled()
    expect(bindScroll).not.toHaveBeenCalled()
  })

  it('forwards bindDotScroll to the core binding and returns its cleanup', () => {
    const update = () => undefined

    expect(bindDotScroll(host, update)).toBe(scrollCleanup)
    expect(bindScroll).toHaveBeenCalledWith(host, update)
  })

  it('passes a single scene to the core binding as data-config', () => {
    mountDots(host, { pattern: 'galaxy', colors: ['#112233'] })

    expect(bind).toHaveBeenCalledWith(host)
    expect(JSON.parse(host.dataset.config ?? '')).toEqual({ pattern: 'galaxy', colors: ['#112233'] })
  })

  it('passes a Studio project with scenes and layers unchanged', () => {
    const project = {
      scenes: [{ pattern: 'text' as const, text: 'Hi' }, { pattern: 'heart' as const }],
      layers: [{ pattern: 'starfield' as const, opacity: 0.4 }],
      playback: 'ping-pong' as const
    }
    mountDots(host, project)

    expect(JSON.parse(host.dataset.config ?? '')).toEqual(project)
  })

  it('passes JSON text through and defaults to an empty scene', () => {
    mountDots(host, '{"pattern":"wave"}')
    expect(host.dataset.config).toBe('{"pattern":"wave"}')

    mountDots(host)
    expect(host.dataset.config).toBe('{}')
  })

  it('falls back to the default scene when the config cannot become JSON', () => {
    const cyclic: Record<string, unknown> = { pattern: 'knot' }
    cyclic.self = cyclic
    mountDots(host, cyclic)

    expect(host.dataset.config).toBe('{}')
  })

  it('keeps host content and puts the canvas behind it', () => {
    mountDots(host, { pattern: 'aurora' })
    const [canvas, heading, button] = host.children

    expect(canvas?.tagName).toBe('CANVAS')
    expect(heading?.textContent).toBe('Hello')
    expect(button?.textContent).toBe('Start')
    expect(canvas?.getAttribute('style')).toContain('pointer-events:none')
    expect(canvas?.getAttribute('style')).toContain('z-index:-1')
    expect(host.style.position).toBe('relative')
    expect(host.style.isolation).toBe('isolate')
  })

  it('leaves local events alone', () => {
    const click = vi.fn()
    const button = host.querySelector('button')
    button?.addEventListener('click', click)
    mountDots(host, { pattern: 'sphere' })
    button?.click()

    expect(click).toHaveBeenCalledOnce()
  })

  it('keeps a host that is already positioned', () => {
    host.style.position = 'absolute'
    mountDots(host)

    expect(host.style.position).toBe('absolute')
  })

  it('restores the host on cleanup and ignores a second call', () => {
    host.dataset.config = 'mine'
    host.dataset.dots = 'earlier'
    host.style.isolation = 'auto'
    const cleanup = mountDots(host, { pattern: 'rain' })
    cleanup()
    cleanup()

    expect(host.querySelector('canvas')).toBeNull()
    expect(host.children).toHaveLength(2)
    expect(host.dataset.config).toBe('mine')
    expect(host.dataset.dots).toBe('earlier')
    expect(host.style.position).toBe('')
    expect(host.style.isolation).toBe('auto')
  })

  it('removes the attributes it added', () => {
    mountDots(host)()

    expect(host.hasAttribute('data-config')).toBe(false)
    expect(host.hasAttribute('data-dots')).toBe(false)
    expect(host.getAttribute('style')).toBeFalsy()
  })

  it('replaces an earlier animation on the same element', () => {
    const first = mountDots(host, { pattern: 'orbit' })
    mountDots(host, { pattern: 'helix' })

    expect(host.querySelectorAll('canvas')).toHaveLength(1)
    expect(JSON.parse(host.dataset.config ?? '')).toEqual({ pattern: 'helix' })

    first()
    expect(host.querySelectorAll('canvas')).toHaveLength(1)
  })

  it('rejects a missing element', () => {
    // A plain JavaScript caller can pass the null from a missed getElementById.
    expect(() => {
      Reflect.apply(mountDots, undefined, [null])
    }).toThrow(TypeError)
  })
})
