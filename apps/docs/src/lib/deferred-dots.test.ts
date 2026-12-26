// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { showDeferredDots, watchDeferredDots } from './deferred-dots'
import { selectPlatform, watchPlatformDots } from './platform-dots'

const required = <Value>(value: Value | null | undefined): Value => {
  if (value === null || value === undefined) throw new Error('Expected a value.')

  return value
}

const observers: { callback: IntersectionObserverCallback; margin: string | undefined; targets: Element[] }[] = []

class FakeObserver {
  readonly entry: (typeof observers)[number]

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.entry = { callback, margin: options?.rootMargin, targets: [] }

    observers.push(this.entry)
  }

  disconnect(): void {
    this.entry.targets = []
  }

  observe(target: Element): void {
    this.entry.targets.push(target)
  }
}

const enter = (target: Element): void => {
  for (const { callback, targets } of [...observers])
    if (targets.includes(target))
      callback([{ isIntersecting: true, target } as IntersectionObserverEntry], {} as IntersectionObserver)
}

const surfaceMarkup = `
  <div id="host">
    <div data-dots-still><p>Finished</p></div>
    <template data-deferred-dots="100px"><div data-slot="dot-surface" data-status="pending"><div data-slot="dot-surface-content"></div></div></template>
  </div>`

const initialize = vi.fn(async () => undefined)

beforeEach(() => {
  observers.length = 0

  initialize.mockReset().mockResolvedValue(undefined)

  vi.stubGlobal('IntersectionObserver', FakeObserver)
  vi.stubGlobal('LumenInitUiPrimitives', initialize)
  vi.stubGlobal('reportError', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()

  delete document.documentElement.dataset.uiMotion

  document.body.innerHTML = ''
})

describe('deferred dots', () => {
  it('waits until its parent is near, then replaces the still version', async () => {
    document.body.innerHTML = `<p id="host"><span data-dots-still>247</span><template data-deferred-dots="0px"><b data-slot="dot-shape">247</b></template></p>`

    const host = required(document.querySelector('#host'))

    watchDeferredDots(document)

    expect(observers[0]?.margin).toBe('0px')
    expect(initialize).not.toHaveBeenCalled()

    enter(host)

    expect(host.innerHTML).toBe('<b data-slot="dot-shape">247</b>')
    expect(initialize).toHaveBeenCalledWith(host)
  })

  it('moves finished content into a loose surface and settles it on screen', async () => {
    document.body.innerHTML = surfaceMarkup

    showDeferredDots(required(document.querySelector('template')))

    const surface = required(document.querySelector<HTMLElement>('[data-slot="dot-surface"]'))

    expect(surface.textContent).toContain('Finished')
    expect(surface.dataset.status).toBe('pending')

    await vi.waitFor(() => {
      expect(observers.some(({ targets }) => targets.includes(surface))).toBe(true)
    })

    enter(surface)

    await vi.waitFor(() => {
      expect(surface.dataset.status).toBe('ready')
    })
  })

  it('leaves finished content alone when motion is paused', () => {
    document.documentElement.dataset.uiMotion = 'reduce'
    document.body.innerHTML = surfaceMarkup

    showDeferredDots(required(document.querySelector('template')))

    expect(document.querySelector('[data-slot="dot-surface"]')).toBeNull()
    expect(document.querySelector('#host')?.textContent).toContain('Finished')
    expect(initialize).not.toHaveBeenCalled()
  })

  it('shows the content when the drawing code fails to load', async () => {
    initialize.mockRejectedValue(new Error('offline'))
    document.body.innerHTML = surfaceMarkup

    showDeferredDots(required(document.querySelector('template')))

    await vi.waitFor(() => {
      expect(document.querySelector<HTMLElement>('[data-slot="dot-surface"]')?.dataset.status).toBe('ready')
    })
  })
})

describe('platform dots', () => {
  it('copies the active icon before the first observation and follows the next step after loading', () => {
    document.body.innerHTML = `
      <div id="root">
        <template><span data-slot="dot-shape"><svg></svg></span></template>
        <ul>
          <li data-platform-step data-active><span><svg><path d="M0 0h1"/></svg></span></li>
          <li data-platform-step id="next"><span><svg><circle r="1"/></svg></span></li>
        </ul>
      </div>`

    const root = required(document.querySelector<HTMLElement>('#root'))
    const template = required(root.querySelector('template'))
    const stop = watchPlatformDots(root)

    expect(template.content.querySelector('svg path')?.getAttribute('d')).toBe('M0 0h1')
    expect(root.querySelector('[data-active] svg path')).not.toBeNull()

    template.replaceWith(template.content)
    enter(required(root.querySelector('#next')))

    expect(root.querySelector('[data-slot="dot-shape"] > svg circle')).not.toBeNull()
    expect(root.querySelector('[data-slot="dot-shape"] > svg path')).toBeNull()

    stop()
  })

  it('sends the mark of the chosen platform to dots that still wait in their template', () => {
    document.body.innerHTML = `
      <div id="root">
        <template><span data-slot="dot-shape"><svg id="web"></svg></span></template>
        <ul><li data-platform-step data-active></li><li data-platform-step id="apple"><svg id="mark"></svg></li></ul>
      </div>`

    const root = required(document.querySelector<HTMLElement>('#root'))
    const step = required(root.querySelector<HTMLElement>('#apple'))

    selectPlatform(root, step)

    expect(root.querySelectorAll('[data-active]')).toHaveLength(1)
    expect(step.hasAttribute('data-active')).toBe(true)
    expect(root.querySelector('template')?.content.querySelector('svg')?.id).toBe('mark')
    expect(step.querySelector('svg')).not.toBeNull()
  })
})
