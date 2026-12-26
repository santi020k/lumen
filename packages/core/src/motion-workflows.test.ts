// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  bindLumenMotionGroup,
  createLumenMotionGroupController,
  getLumenWorkflowTiming,
  isLumenWorkflowMotionReduced,
  resolveLumenMotionGroupStagger,
  runLumenViewTransition
} from './motion-workflows.js'

const preference = {
  addEventListener: vi.fn(),
  addListener: vi.fn(),
  dispatchEvent: vi.fn(),
  matches: false,
  media: '(prefers-reduced-motion: reduce)',
  onchange: null,
  removeEventListener: vi.fn(),
  removeListener: vi.fn()
}
const animations: { cancel: ReturnType<typeof vi.fn>; finished: Promise<void>; finish: () => void }[] = []
const animate = vi.fn(() => {
  let finish = (): void => {
    throw new Error('Animation not initialized')
  }
  const finished = new Promise<void>(resolve => {
    finish = resolve
  })
  const animation = { cancel: vi.fn(), finish, finished }
  animations.push(animation)
  return animation
})

beforeEach(() => {
  preference.matches = false
  vi.stubGlobal('matchMedia', () => preference)
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  animations.length = 0
  animate.mockClear()
})

afterEach(() => {
  // The latest input is tracked per document, so a press must not leak into the next test.
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  Reflect.deleteProperty(document, 'startViewTransition')
  vi.unstubAllGlobals()
})

const fixture = (): HTMLDivElement => {
  const root = document.createElement('div')
  root.innerHTML = '<button data-ui-motion-key="one" id="one">One</button><button data-ui-motion-key="two">Two</button>'
  document.body.append(root)
  for (const child of root.querySelectorAll<HTMLElement>('button')) {
    vi.spyOn(child, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, [...root.children].indexOf(child) * 40, 100, 40)
    )
  }
  return root
}

test('moves stable keyed nodes without replacing them or losing keyboard focus', () => {
  const root = fixture()
  const first = root.querySelector('button')
  if (!first) throw new Error('Expected first item')
  first.focus()
  const controller = createLumenMotionGroupController(root)
  controller.update(() => {
    root.append(first)
  })
  expect(document.activeElement).toBe(first)
  expect(root.lastElementChild).toBe(first)
  expect(animate).toHaveBeenCalledTimes(2)
  expect(animate).toHaveBeenCalledWith(
    [{ translate: '0px -40px' }, { translate: '0px 0px' }],
    expect.objectContaining({ duration: 160 })
  )
  controller.destroy()
  expect(animations.every(animation => animation.cancel.mock.calls.length === 1)).toBe(true)
})

test('exiting ghosts are inert, hidden from assistive technology, and removed on completion', async () => {
  const root = fixture()
  const item = root.querySelector('button')
  if (!item) throw new Error('Expected item')
  item.innerHTML = '<input id="draft" name="draft" autofocus>'
  const controller = createLumenMotionGroupController(root)
  controller.update(() => {
    item.remove()
  })
  const ghost = root.querySelector<HTMLElement>('[data-ui-motion-ghost]')
  expect(ghost?.inert).toBe(true)
  expect(ghost?.getAttribute('aria-hidden')).toBe('true')
  expect(ghost?.querySelector('[id], [name], [autofocus]')).toBeNull()
  expect(ghost?.hasAttribute('id')).toBe(false)
  for (const animation of animations) animation.finish()
  await Promise.resolve()
  expect(root.querySelector('[data-ui-motion-ghost]')).toBeNull()
  controller.destroy()
})

test('reduced motion and missing animation support preserve the final DOM immediately', () => {
  const root = fixture()
  preference.matches = true
  const controller = createLumenMotionGroupController(root)
  controller.update(() => {
    root.replaceChildren(document.createElement('button'))
  })
  expect(animate).not.toHaveBeenCalled()
  expect(root.querySelector('[data-ui-motion-ghost]')).toBeNull()
  preference.matches = false
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  controller.update(() => {
    root.replaceChildren()
  })
  expect(root.children).toHaveLength(0)
  controller.destroy()
})

test('duplicate identities skip ambiguous animation and application exceptions still propagate', () => {
  const root = fixture()
  const items = [...root.querySelectorAll<HTMLElement>('button')]
  for (const item of items) item.dataset.uiMotionKey = 'duplicate'
  const controller = createLumenMotionGroupController(root)
  expect(() => {
    controller.update(() => {
      root.replaceChildren()
      throw new Error('Application update failed')
    })
  }).toThrow('Application update failed')
  expect(animate).not.toHaveBeenCalled()
  controller.destroy()
})

test('observed child changes animate once and internal ghosts do not cancel their own exits', async () => {
  const root = fixture()
  const cleanup = bindLumenMotionGroup(root)
  root.firstElementChild?.remove()
  await Promise.resolve()
  await Promise.resolve()
  expect(animations).toHaveLength(2)
  expect(animations.every(animation => animation.cancel.mock.calls.length === 0)).toBe(true)
  cleanup()
  expect(root.querySelector('[data-ui-motion-ghost]')).toBeNull()
  root.replaceChildren()
  await Promise.resolve()
  expect(animations).toHaveLength(2)
})

test('workflow timing follows nested presets without rescaling explicit times', () => {
  const root = fixture()
  const item = root.firstElementChild
  if (!item) throw new Error('Missing motion group item')

  root.dataset.lumenPreset = 'aura'
  expect(getLumenWorkflowTiming(item, 'fast').duration).toBe(144)
  root.style.setProperty('--ui-duration', 'calc(160ms * 1.2)')
  expect(getLumenWorkflowTiming(root).duration).toBe(192)
  root.dataset.uiMotion = 'calm'
  expect(getLumenWorkflowTiming(root).duration).toBe(120)
  root.style.setProperty('--ui-duration', '0.25s')
  expect(getLumenWorkflowTiming(root).duration).toBe(250)
  root.style.setProperty('--ui-duration', '0ms')
  expect(getLumenWorkflowTiming(root).duration).toBe(0)
})

test('shadow children and slotted controls inherit motion and respect reduction across hosts', () => {
  const host = document.createElement('div')
  host.dataset.lumenPreset = 'aura'
  const shadow = host.attachShadow({ mode: 'open' })
  const slot = document.createElement('slot')
  shadow.append(slot)
  const child = fixture()
  host.append(child)
  document.body.append(host)

  expect(getLumenWorkflowTiming(slot).duration).toBe(192)
  slot.dataset.uiMotion = 'calm'
  expect(getLumenWorkflowTiming(child).duration).toBe(120)
  expect(isLumenWorkflowMotionReduced(child)).toBe(false)
  host.dataset.uiMotion = 'reduce'
  expect(isLumenWorkflowMotionReduced(child)).toBe(true)
})

test('duration tokens accept milliseconds, seconds and zero while rejecting invalid values', () => {
  const root = fixture()
  root.style.setProperty('--ui-duration', '.25s')
  expect(getLumenWorkflowTiming(root).duration).toBe(250)
  root.style.setProperty('--ui-duration', '0ms')
  expect(getLumenWorkflowTiming(root).duration).toBe(0)
  root.style.setProperty('--ui-duration', '-1ms')
  expect(getLumenWorkflowTiming(root).duration).toBe(160)
  root.style.setProperty('--ui-duration', '200')
  expect(getLumenWorkflowTiming(root).duration).toBe(160)
  root.style.setProperty('--ui-duration', '10px solid s')
  expect(getLumenWorkflowTiming(root).duration).toBe(160)
  root.style.setProperty('--ui-duration', '200pxs')
  expect(getLumenWorkflowTiming(root).duration).toBe(160)
  root.style.setProperty('--ui-duration', '100ms 200ms')
  expect(getLumenWorkflowTiming(root).duration).toBe(160)
  root.style.setProperty('--ui-duration', `${'1'.repeat(50_000)}xms`)
  expect(getLumenWorkflowTiming(root).duration).toBe(160)
  root.style.setProperty('--ui-duration', '250MS')
  expect(getLumenWorkflowTiming(root).duration).toBe(250)
  root.style.setProperty('--ui-duration', '0.25S')
  expect(getLumenWorkflowTiming(root).duration).toBe(250)
})

test('view changes execute once when unsupported, reduced, or synchronously rejected', async () => {
  const update = vi.fn()
  await runLumenViewTransition(document, update)
  expect(update).toHaveBeenCalledTimes(1)
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: () => {
      throw new Error('Unavailable')
    }
  })
  await runLumenViewTransition(document, update)
  expect(update).toHaveBeenCalledTimes(2)
  preference.matches = true
  await runLumenViewTransition(document, update)
  expect(update).toHaveBeenCalledTimes(3)
})

test('view transition rendering failure preserves successful updates and application errors propagate', async () => {
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: () => Promise<void>) => ({
      finished: Promise.reject(new Error('Animation canceled')),
      ready: Promise.reject(new Error('Duplicate transition names')),
      updateCallbackDone: update()
    })
  })
  const update = vi.fn()
  await runLumenViewTransition(document, update)
  expect(update).toHaveBeenCalledTimes(1)
  await expect(
    runLumenViewTransition(document, () => {
      throw new Error('Application error')
    })
  ).rejects.toThrow('Application error')
})

test('entering items stagger in document order, hold their first frame, and cap at maxDelay', () => {
  const root = fixture()
  const controller = createLumenMotionGroupController(root, { maxDelay: 80, stagger: 40 })

  controller.update(() => {
    for (const key of ['three', 'four', 'five', 'six']) {
      const item = document.createElement('button')

      item.dataset.uiMotionKey = key

      root.append(item)
    }
  })

  const calls: readonly unknown[][] = animate.mock.calls
  const timings = calls.filter(call => JSON.stringify(call[0]).includes('"opacity":0')).map(call => call[1])

  expect(timings).toEqual([
    expect.objectContaining({ duration: 160 }),
    expect.objectContaining({ delay: 40, fill: 'backwards' }),
    expect.objectContaining({ delay: 80, fill: 'backwards' }),
    expect.objectContaining({ delay: 80, fill: 'backwards' })
  ])
  expect(timings[0]).not.toHaveProperty('delay')

  controller.destroy()
})

test('stagger timing clamps untrusted input and defaults the cap to eight staggers', () => {
  expect(resolveLumenMotionGroupStagger(undefined, undefined)).toEqual({ maxDelay: 0, stagger: 0 })
  expect(resolveLumenMotionGroupStagger('40', '320')).toEqual({ maxDelay: 320, stagger: 40 })
  expect(resolveLumenMotionGroupStagger('40', undefined)).toEqual({ maxDelay: 320, stagger: 40 })
  expect(resolveLumenMotionGroupStagger(-5, 'soon')).toEqual({ maxDelay: 0, stagger: 0 })
  expect(resolveLumenMotionGroupStagger(1e9, 1e9)).toEqual({ maxDelay: 2000, stagger: 1000 })
  expect(resolveLumenMotionGroupStagger(1000, undefined)).toEqual({ maxDelay: 2000, stagger: 1000 })
})

const appendKeyed = (root: HTMLElement, keys: readonly string[]): void => {
  for (const key of keys) {
    const item = document.createElement('button')

    item.dataset.uiMotionKey = key

    root.append(item)
  }
}

const enteringDelays = (): unknown[] => {
  const calls: readonly unknown[][] = animate.mock.calls

  return calls
    .filter(call => JSON.stringify(call[0]).includes('"opacity":0'))
    .map(call => {
      const timing = call[1]

      return typeof timing === 'object' && timing !== null && 'delay' in timing ? timing.delay : 0
    })
}

test('running entrances do not interrupt the next update, which staggers its own new items', () => {
  const root = fixture()
  const controller = createLumenMotionGroupController(root, { stagger: 40 })

  controller.update(() => {
    appendKeyed(root, ['three', 'four'])
  })

  expect(enteringDelays()).toEqual([0, 40])

  animate.mockClear()

  controller.update(() => {
    appendKeyed(root, ['five', 'six'])
  })

  // The first entrances were committed before measuring, and the new items still rise in turn.
  expect(animations.slice(0, 2).every(animation => animation.cancel.mock.calls.length === 1)).toBe(true)
  expect(enteringDelays()).toEqual([0, 40])

  controller.destroy()
})

test('focusing an item that is still waiting to enter shows it at once', () => {
  const root = fixture()
  const finish = vi.fn()

  animate.mockImplementationOnce(() => {
    const animation = { cancel: vi.fn(), finish, finished: new Promise<void>(() => undefined) }

    animations.push(animation)

    return animation
  })

  const controller = createLumenMotionGroupController(root, { stagger: 40 })

  controller.update(() => {
    appendKeyed(root, ['three'])
  })

  root
    .querySelector<HTMLElement>('[data-ui-motion-key="three"]')
    ?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))

  expect(finish).toHaveBeenCalledOnce()

  controller.destroy()
})

test('a pointer press leaves an entering item in place until keyboard focus asks for it', () => {
  const root = fixture()
  const finish = vi.fn()

  animate.mockImplementationOnce(() => {
    const animation = { cancel: vi.fn(), finish, finished: new Promise<void>(() => undefined) }

    animations.push(animation)

    return animation
  })

  const controller = createLumenMotionGroupController(root, { stagger: 40 })

  controller.update(() => {
    appendKeyed(root, ['three'])
  })

  const entering = root.querySelector<HTMLElement>('[data-ui-motion-key="three"]')

  if (!entering) throw new Error('Expected entering item')

  // A press focuses its target before the release; finishing the entrance then would move it.
  entering.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  entering.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))

  expect(finish).not.toHaveBeenCalled()

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
  entering.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))

  expect(finish).toHaveBeenCalledOnce()

  controller.destroy()
})

const flushObservers = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

const translateCalls = (): unknown[] => {
  const calls: readonly unknown[][] = animate.mock.calls

  return calls.map(call => call[0]).filter(frames => JSON.stringify(frames).includes('translate'))
}

/** Reports a computed `translate` per keyed item, as a browser does while a move runs. */
const stubAnimatedTranslate = (offsets: Record<string, string>): { mockRestore(): void } => {
  const read = window.getComputedStyle.bind(window)

  return vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    const style = read(element, pseudo)
    const offset = element instanceof HTMLElement ? offsets[element.dataset.uiMotionKey ?? ''] : undefined

    if (offset === undefined) return style

    const readProperty = style.getPropertyValue.bind(style)

    return Object.assign(style, {
      getPropertyValue: (property: string) => (property === 'translate' ? offset : readProperty(property))
    })
  })
}

test('an ancestor that reduces motion mid-animation settles every running item', async () => {
  const root = fixture()
  const section = document.createElement('section')
  section.append(root)
  document.body.append(section)
  const first = root.querySelector('button')
  if (!first) throw new Error('Expected first item')
  const controller = createLumenMotionGroupController(root)
  controller.update(() => {
    root.append(first)
  })
  expect(animations).toHaveLength(2)
  section.dataset.uiMotion = 'reduce'
  await flushObservers()
  expect(animations.every(animation => animation.cancel.mock.calls.length === 1)).toBe(true)
  controller.destroy()
})

test('motion groups and view transitions work where the window has no matchMedia', async () => {
  vi.stubGlobal('matchMedia', undefined)
  const root = fixture()
  const first = root.querySelector('button')
  if (!first) throw new Error('Expected first item')
  const controller = createLumenMotionGroupController(root)
  controller.update(() => {
    root.append(first)
  })
  expect(animate).toHaveBeenCalledTimes(2)
  controller.destroy()
  const update = vi.fn()
  await runLumenViewTransition(document, update)
  expect(update).toHaveBeenCalledOnce()
})

test('an update during a move starts the next move from where each item appears', () => {
  const root = fixture()
  const [one, two] = [...root.querySelectorAll<HTMLElement>('button')]
  if (!one || !two) throw new Error('Expected items')
  const controller = createLumenMotionGroupController(root)
  controller.update(() => {
    root.append(one)
  })
  animate.mockClear()
  controller.update(() => {
    root.append(two)
  })
  expect(animations.slice(0, 2).every(animation => animation.cancel.mock.calls.length === 1)).toBe(true)
  expect(translateCalls()).toEqual([
    [{ translate: '0px 40px' }, { translate: '0px 0px' }],
    [{ translate: '0px -40px' }, { translate: '0px 0px' }]
  ])
  controller.destroy()
})

test('an observed change during a move resumes from the animated offset', async () => {
  const root = fixture()
  const [one, two] = [...root.querySelectorAll<HTMLElement>('button')]
  if (!one || !two) throw new Error('Expected items')
  const cleanup = bindLumenMotionGroup(root)
  root.append(one)
  await flushObservers()
  expect(animations).toHaveLength(2)
  // Halfway through the first move, both items appear at 20px.
  const style = stubAnimatedTranslate({ one: '0px -20px', two: '0px 20px' })
  animate.mockClear()
  root.append(two)
  await flushObservers()
  style.mockRestore()
  expect(translateCalls()).toEqual([
    [{ translate: '0px 20px' }, { translate: '0px 0px' }],
    [{ translate: '0px -20px' }, { translate: '0px 0px' }]
  ])
  cleanup()
})

test('an observed change during a move applies without motion when offsets are unreadable', async () => {
  const root = fixture()
  const [one, two] = [...root.querySelectorAll<HTMLElement>('button')]
  if (!one || !two) throw new Error('Expected items')
  const cleanup = bindLumenMotionGroup(root)
  root.append(one)
  await flushObservers()
  const style = stubAnimatedTranslate({ one: 'calc(1px + 2%)', two: '0px 20px' })
  animate.mockClear()
  root.append(two)
  await flushObservers()
  style.mockRestore()
  expect(animate).not.toHaveBeenCalled()
  expect(animations.every(animation => animation.cancel.mock.calls.length === 1)).toBe(true)
  expect([...root.children]).toEqual([one, two])
  cleanup()
})

test('a route move marks the root for the transition and clears once it settles', async () => {
  let settle = (): void => undefined
  const finished = new Promise<void>(resolve => {
    settle = resolve
  })
  let marked: string | undefined

  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: () => Promise<void>) => {
      marked = document.documentElement.dataset.uiRouteMotion

      const updateCallbackDone = update()

      return { finished, ready: Promise.resolve(), updateCallbackDone }
    }
  })

  const running = runLumenViewTransition(document, vi.fn(), { routeMove: { glide: true, motion: 'next' } })

  await Promise.resolve()

  expect(marked).toBe('next')
  expect(document.documentElement.hasAttribute('data-ui-route-glide')).toBe(true)

  settle()

  await running

  await Promise.resolve()

  expect(document.documentElement.hasAttribute('data-ui-route-motion')).toBe(false)
  expect(document.documentElement.hasAttribute('data-ui-route-glide')).toBe(false)
})

test('a skipped transition never marks the root', async () => {
  const startViewTransition = vi.fn()
  const update = vi.fn()

  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: startViewTransition })

  preference.matches = true

  await runLumenViewTransition(document, update, { routeMove: { glide: false, motion: 'deeper' } })

  expect(startViewTransition).not.toHaveBeenCalled()
  expect(update).toHaveBeenCalledOnce()
  expect(document.documentElement.hasAttribute('data-ui-route-motion')).toBe(false)
})

test('an older transition settling never clears the marks of a newer one with the same motion', async () => {
  const settles: (() => void)[] = []

  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: () => Promise<void>) => {
      const finished = new Promise<void>(resolve => {
        settles.push(resolve)
      })

      return { finished, ready: Promise.resolve(), updateCallbackDone: update() }
    }
  })

  const routeMove = { glide: true, motion: 'next' } as const
  const first = runLumenViewTransition(document, vi.fn(), { routeMove })
  const second = runLumenViewTransition(document, vi.fn(), { routeMove })

  settles[0]?.()

  await first

  await Promise.resolve()

  expect(document.documentElement.dataset.uiRouteMotion).toBe('next')
  expect(document.documentElement.hasAttribute('data-ui-route-glide')).toBe(true)

  settles[1]?.()

  await second

  await Promise.resolve()

  expect(document.documentElement.hasAttribute('data-ui-route-motion')).toBe(false)
  expect(document.documentElement.hasAttribute('data-ui-route-glide')).toBe(false)
})
