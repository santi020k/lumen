// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { normalizeLumenThemeTransition, runLumenThemeDots } from './theme-transition.js'

interface ViewTransitionRun {
  /** Settles `finished`, as when the dots reach the farthest corner. */
  finish: () => void
  /** Whether the root was marked when the transition started, before the browser reads the styles. */
  marked: boolean
  /** Rejects `ready` and leaves `finished` open, as when another transition replaces this one. */
  skip: () => void
  /** Runs the update callback, as the browser does once it has the picture of the old page. */
  update: () => void
}

const root = document.documentElement
const dotsAttribute = 'data-ui-theme-dots'
const runs: ViewTransitionRun[] = []
let matchingQueries: string[] = []

const stubViewTransitions = () => {
  const start = vi.fn((update: () => void) => {
    let finish = (): void => undefined
    let skip = (): void => undefined

    const finished = new Promise<void>(resolve => {
      finish = resolve
    })

    const ready = new Promise<void>((_resolve, reject) => {
      skip = () => {
        reject(new Error('Transition was skipped'))
      }
    })

    runs.push({ finish, marked: root.hasAttribute(dotsAttribute), skip, update })

    return { finished, ready, updateCallbackDone: Promise.resolve() }
  })

  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })

  return start
}

const run = (index: number): ViewTransitionRun => {
  const transition = runs[index]

  if (!transition) throw new Error(`Expected view transition ${index + 1}`)

  return transition
}

const mountControl = (): HTMLButtonElement => {
  const control = document.createElement('button')

  document.body.append(control)

  vi.spyOn(control, 'getBoundingClientRect').mockReturnValue(new DOMRect(900, 20, 40, 40))

  return control
}

/** Promise reactions run as microtasks, so let them deliver before asserting. */
const flushPromises = async (): Promise<void> => {
  await Promise.resolve()

  await Promise.resolve()
}

const expectClearedRoot = (): void => {
  expect(root.hasAttribute(dotsAttribute)).toBe(false)
  expect(root.hasAttribute('style')).toBe(false)
}

beforeEach(() => {
  runs.length = 0

  matchingQueries = []

  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matchingQueries.includes(query), media: query }))

  vi.stubGlobal('innerWidth', 1000)

  vi.stubGlobal('innerHeight', 700)
})

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')

  document.body.replaceChildren()

  root.removeAttribute(dotsAttribute)

  root.removeAttribute('data-ui-motion')

  root.removeAttribute('style')

  vi.unstubAllGlobals()

  vi.restoreAllMocks()
})

describe('normalizeLumenThemeTransition', () => {
  it('keeps known transitions and reads anything else as the default circle', () => {
    for (const transition of ['circle', 'dots', 'none']) {
      expect(normalizeLumenThemeTransition(transition)).toBe(transition)
    }

    for (const other of [undefined, null, '', 'DOTS', 'toString', true, 1]) {
      expect(normalizeLumenThemeTransition(other)).toBe('circle')
    }
  })
})

describe('runLumenThemeDots', () => {
  it('spreads from the control and marks the root only while the transition runs', async () => {
    const commit = vi.fn()
    const control = mountControl()
    const start = stubViewTransitions()

    runLumenThemeDots(control, commit)

    expect(start).toHaveBeenCalledOnce()
    expect(run(0).marked).toBe(true)
    expect(commit).not.toHaveBeenCalled()
    expect(root.style.getPropertyValue('--ui-theme-dots-x')).toBe('920px')
    expect(root.style.getPropertyValue('--ui-theme-dots-y')).toBe('40px')
    // The bottom left corner is the farthest: 920px across and 660px down.
    expect(root.style.getPropertyValue('--ui-theme-dots-reach')).toBe(`${Math.ceil(Math.hypot(920, 660))}px`)

    run(0).update()

    expect(commit).toHaveBeenCalledExactlyOnceWith(control)
    expect(root.hasAttribute(dotsAttribute)).toBe(true)

    run(0).finish()

    await flushPromises()

    expect(commit).toHaveBeenCalledOnce()

    expectClearedRoot()
  })

  it('keeps the inline styles a page set on the root', async () => {
    root.style.setProperty('--page', '1')

    stubViewTransitions()

    runLumenThemeDots(mountControl(), vi.fn())

    run(0).update()

    run(0).finish()

    await flushPromises()

    expect(root.getAttribute('style')?.replaceAll(' ', '')).toBe('--page:1;')
  })

  it('commits at once without the View Transitions API', () => {
    const commit = vi.fn()
    const control = mountControl()

    runLumenThemeDots(control, commit)

    expect(commit).toHaveBeenCalledExactlyOnceWith(control)

    expectClearedRoot()
  })

  it.each([
    ['the system asks for reduced motion', '(prefers-reduced-motion: reduce)'],
    ['forced colors are active', '(forced-colors: active)']
  ])('commits at once when %s', (_reason, query) => {
    const commit = vi.fn()
    const start = stubViewTransitions()

    matchingQueries = [query]

    runLumenThemeDots(mountControl(), commit)

    expect(start).not.toHaveBeenCalled()
    expect(commit).toHaveBeenCalledOnce()

    expectClearedRoot()
  })

  it('commits at once while Lumen motion is paused on the page', () => {
    const commit = vi.fn()
    const start = stubViewTransitions()

    root.dataset.uiMotion = 'reduce'

    runLumenThemeDots(mountControl(), commit)

    expect(start).not.toHaveBeenCalled()
    expect(commit).toHaveBeenCalledOnce()

    expectClearedRoot()
  })

  it('runs on touch devices', () => {
    const start = stubViewTransitions()

    matchingQueries = ['(hover: none) and (pointer: coarse)']

    runLumenThemeDots(mountControl(), vi.fn())

    expect(start).toHaveBeenCalledOnce()
  })

  it('commits once and clears the root when the transition cannot start', () => {
    const commit = vi.fn()

    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: () => {
        throw new Error('Unavailable')
      }
    })

    runLumenThemeDots(mountControl(), commit)

    expect(commit).toHaveBeenCalledOnce()

    expectClearedRoot()
  })

  it('commits once and clears the root when the transition is skipped', async () => {
    const commit = vi.fn()

    stubViewTransitions()

    runLumenThemeDots(mountControl(), commit)

    run(0).skip()

    await flushPromises()

    expect(commit).toHaveBeenCalledOnce()

    expectClearedRoot()

    // The browser still calls the update of a skipped transition.
    run(0).update()

    expect(commit).toHaveBeenCalledOnce()
  })

  it('clears the root when the transition finishes with an error', async () => {
    const commit = vi.fn()

    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: (update: () => void) => {
        update()

        return {
          finished: Promise.reject(new Error('Animation canceled')),
          ready: Promise.resolve(),
          updateCallbackDone: Promise.resolve()
        }
      }
    })

    runLumenThemeDots(mountControl(), commit)

    await flushPromises()

    expect(commit).toHaveBeenCalledOnce()

    expectClearedRoot()
  })

  it('ignores a press on any toggle until the running dots settle', async () => {
    const [first, second, third] = [vi.fn(), vi.fn(), vi.fn()]
    const start = stubViewTransitions()

    runLumenThemeDots(mountControl(), first)

    runLumenThemeDots(mountControl(), second)

    run(0).update()

    runLumenThemeDots(mountControl(), second)

    expect(start).toHaveBeenCalledOnce()

    run(0).skip()

    await flushPromises()

    runLumenThemeDots(mountControl(), third)

    // The first transition settling late leaves the marks of the one that followed it.
    run(0).finish()

    await flushPromises()

    expect(root.hasAttribute(dotsAttribute)).toBe(true)

    run(1).update()

    expect(first).toHaveBeenCalledOnce()
    expect(second).not.toHaveBeenCalled()
    expect(third).toHaveBeenCalledOnce()
  })

  it('commits from the root when the press removed the control', () => {
    const commit = vi.fn()
    const control = mountControl()

    stubViewTransitions()

    runLumenThemeDots(control, commit)

    control.remove()

    run(0).update()

    expect(commit).toHaveBeenCalledExactlyOnceWith(root)
  })
})
