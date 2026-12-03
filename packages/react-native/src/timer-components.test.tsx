import { act, createElement, type ReactElement, StrictMode } from 'react'
import type { AppStateStatus } from 'react-native'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { LumenTimer, type LumenTimerProps } from './timer-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const native = vi.hoisted(() => ({
  announce: vi.fn(),
  announceAndroid: vi.fn(),
  platform: { OS: 'ios' },
  advanceAfterRender: false,
  listeners: new Set<(state: AppStateStatus) => void>(),
  state: { currentState: 'active' }
}))
vi.mock('react-native', () => ({
  AppState: {
    get currentState() {
      return native.state.currentState
    },
    addEventListener: (_event: string, listener: (state: AppStateStatus) => void) => {
      native.listeners.add(listener)
      return {
        remove: () => {
          native.listeners.delete(listener)
        }
      }
    }
  },
  AccessibilityInfo: {
    announceForAccessibilityWithOptions: native.announce,
    announceForAccessibility: native.announceAndroid
  },
  Platform: native.platform,
  Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props)
}))
vi.mock('./foundation-primitives.js', () => ({
  LumenText: (props: Record<string, unknown>): ReactElement => {
    if (native.advanceAfterRender) {
      native.advanceAfterRender = false
      vi.setSystemTime(2000)
    }
    return createElement('Text', props)
  }
}))
const roots: Root[] = []
const prop = (node: TestInstance, key: string): unknown => {
  const props: Record<string, unknown> = node.props
  return props[key]
}
const render = (props: Partial<LumenTimerProps> = {}): Root => {
  const root = createRoot()
  roots.push(root)
  act(() => {
    root.render(
      <StrictMode>
        <LumenTimer label="Remaining" to={2000} {...props} />
      </StrictMode>
    )
  })
  return root
}
const value = (root: Root): unknown => {
  const node = root.container.queryAll(
    instance => prop(instance, 'accessibilityLabel') === 'Remaining' && instance.type === 'Text'
  )[0]
  if (!node) throw new Error('Missing timer')
  expect(prop(node, 'accessibilityLiveRegion')).toBe('none')
  return prop(node, 'children')
}
const background = (state: AppStateStatus): void => {
  act(() => {
    native.state.currentState = state
    for (const listener of native.listeners) listener(state)
  })
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(0)
})
afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
  native.state.currentState = 'active'
  native.platform.OS = 'ios'
  native.listeners.clear()
  native.advanceAfterRender = false
  vi.useRealTimers()
  vi.clearAllMocks()
})

test('counts down on second boundaries and completes once under strict effects', () => {
  const complete = vi.fn()
  const root = render({ to: 1250, onComplete: complete, announce: 'complete', completeLabel: 'Done' })
  expect(value(root)).toBe('00:00:02')
  expect(native.announce).not.toHaveBeenCalled()
  act(() => {
    vi.advanceTimersByTime(250)
  })
  expect(value(root)).toBe('00:00:01')
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(value(root)).toBe('00:00:00')
  expect(complete).toHaveBeenCalledTimes(1)
  expect(native.announce).toHaveBeenCalledWith('Done', { queue: true })
  act(() => {
    vi.advanceTimersByTime(3000)
  })
  background('background')
  background('active')
  expect(complete).toHaveBeenCalledTimes(1)
})

test('pauses background work, refreshes immediately and preserves completion', () => {
  const complete = vi.fn()
  const root = render({ onComplete: complete })
  background('background')
  expect(vi.getTimerCount()).toBe(0)
  act(() => {
    vi.advanceTimersByTime(5000)
  })
  expect(complete).not.toHaveBeenCalled()
  background('active')
  expect(value(root)).toBe('00:00:00')
  expect(complete).toHaveBeenCalledTimes(1)
  act(() => {
    root.unmount()
  })
  roots.splice(roots.indexOf(root), 1)
  expect(native.listeners.size).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

test('elapsed values clamp future starts and announce only changed minutes', () => {
  const root = render({ mode: 'elapsed', from: 1000, announce: 'minute', locale: 'en' })
  expect(value(root)).toBe('00:00:00')
  act(() => {
    vi.advanceTimersByTime(60_000)
  })
  expect(value(root)).toBe('00:00:59')
  expect(native.announce).not.toHaveBeenCalled()
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(value(root)).toBe('00:01:00')
  expect(native.announce).toHaveBeenCalledTimes(1)
})

test('invalid and initially expired timers stay silent; retargeting starts a new countdown', () => {
  const complete = vi.fn()
  const root = render({ to: 'invalid', onComplete: complete })
  expect(value(root)).toBe('--:--')
  act(() => {
    root.render(
      <StrictMode>
        <LumenTimer label="Remaining" to={-1} onComplete={complete} announce="complete" />
      </StrictMode>
    )
  })
  expect(complete).not.toHaveBeenCalled()
  act(() => {
    root.render(
      <StrictMode>
        <LumenTimer label="Remaining" to={1000} onComplete={complete} announce="complete" />
      </StrictMode>
    )
  })
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(complete).toHaveBeenCalledTimes(1)
})

test('retargeting a running countdown to an expired target stays silent', () => {
  const complete = vi.fn()
  const root = render({ to: 5000, onComplete: complete, announce: 'complete' })
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(value(root)).toBe('00:00:04')
  act(() => {
    root.render(
      <StrictMode>
        <LumenTimer label="Remaining" to={500} onComplete={complete} announce="complete" />
      </StrictMode>
    )
  })
  expect(value(root)).toBe('00:00:00')
  act(() => {
    vi.advanceTimersByTime(5000)
  })
  background('background')
  background('active')
  expect(complete).not.toHaveBeenCalled()
  expect(native.announce).not.toHaveBeenCalled()
})

test('delayed effect startup still completes the running value shown at render', () => {
  const complete = vi.fn()
  native.advanceAfterRender = true
  const root = createRoot()
  roots.push(root)
  act(() => {
    root.render(<LumenTimer label="Remaining" to={1000} onComplete={complete} />)
  })
  expect(value(root)).toBe('00:00:00')
  expect(complete).toHaveBeenCalledTimes(1)
})

test('clock rollback resumes running digits without repeating completion', () => {
  const complete = vi.fn()
  const root = render({ to: 1000, onComplete: complete })
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(complete).toHaveBeenCalledTimes(1)
  background('background')
  vi.setSystemTime(0)
  background('active')
  expect(value(root)).toBe('00:00:01')
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(value(root)).toBe('00:00:00')
  expect(complete).toHaveBeenCalledTimes(1)
})

test('Android uses its native announcement API and web keeps a polite live region', () => {
  native.platform.OS = 'android'
  const android = render({ to: 1000, announce: 'complete', completeLabel: 'Finished' })
  expect(native.announceAndroid).not.toHaveBeenCalled()
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(native.announceAndroid).toHaveBeenCalledExactlyOnceWith('Finished')
  expect(native.announce).not.toHaveBeenCalled()
  expect(
    android.container.queryAll(node => node.type === 'Text' && prop(node, 'accessibilityLiveRegion') === 'polite')
  ).toHaveLength(0)
  act(() => {
    android.unmount()
  })
  roots.splice(roots.indexOf(android), 1)
  native.platform.OS = 'web'
  const web = render({ to: 2000, announce: 'complete', completeLabel: 'Finished' })
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  const live = web.container.queryAll(
    node => node.type === 'Text' && prop(node, 'accessibilityLiveRegion') === 'polite'
  )
  expect(live).toHaveLength(1)
  expect(live[0] && prop(live[0], 'children')).toBe('Finished')
  expect(native.announceAndroid).toHaveBeenCalledTimes(1)
})

test.each(['active', 'background'] as const)('expired retarget remains silent with a stopped clock while %s', state => {
  const complete = vi.fn()
  const root = render({ to: 1000, onComplete: complete, announce: 'complete' })
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(complete).toHaveBeenCalledTimes(1)
  act(() => {
    vi.advanceTimersByTime(9000)
  })
  if (state === 'background') background(state)
  // Preserve the mounted StrictMode tree: this exercises retargeting, not a fresh mount.
  act(() => {
    root.render(
      <StrictMode>
        <LumenTimer label="Remaining" to={5000} onComplete={complete} announce="complete" />
      </StrictMode>
    )
  })
  background('active')
  expect(value(root)).toBe('00:00:00')
  expect(complete).toHaveBeenCalledTimes(1)
  expect(native.announce).toHaveBeenCalledTimes(1)
  act(() => {
    root.render(
      <StrictMode>
        <LumenTimer label="Remaining" to={12000} onComplete={complete} announce="complete" />
      </StrictMode>
    )
  })
  act(() => {
    vi.advanceTimersByTime(2000)
  })
  expect(complete).toHaveBeenCalledTimes(2)
})
