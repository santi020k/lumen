import { act, createElement, type ReactElement } from 'react'
import { createRoot, type Root } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenCollapsibleNavigationBar } from './platform-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const motion = vi.hoisted(() => ({ reduced: false, setValue: vi.fn(), start: vi.fn(), stop: vi.fn(), timing: vi.fn() }))

vi.mock('react-native', () => ({
  Animated: {
    timing: (_value: unknown, config: { toValue: number }) => {
      motion.timing(config.toValue)

      return { start: motion.start, stop: motion.stop }
    },
    Value: class {
      setValue = motion.setValue

      interpolate() {
        return 0
      }
    },
    View: (props: Record<string, unknown>): ReactElement => createElement('AnimatedView', props)
  },
  Easing: { bezier: () => (value: number) => value },
  Platform: { OS: 'ios' },
  Pressable: 'Pressable',
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  useWindowDimensions: () => ({ fontScale: 1, height: 800, scale: 1, width: 400 }),
  View: 'View'
}))

vi.mock('./primitives.js', () => ({ LumenIcon: () => null }))

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => motion.reduced }))

vi.mock('./theme-context.js', async () => {
  const { lumenLightTheme } = await import('./theme.js')

  return { useLumenTheme: () => lumenLightTheme }
})

let root: Root | undefined

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined
  motion.reduced = false
  vi.clearAllMocks()
})

const render = (visible: boolean): void => {
  root ??= createRoot()

  const current = root

  act(() => {
    current.render(<LumenCollapsibleNavigationBar items={[]} onValueChange={vi.fn()} value="" visible={visible} />)
  })
}

test('hides the bar at once when the system reduces motion', () => {
  motion.reduced = true

  render(true)
  render(false)

  expect(motion.timing).not.toHaveBeenCalled()
  expect(motion.setValue).toHaveBeenLastCalledWith(0)
})

test('animates the bar when motion is allowed', () => {
  render(true)
  render(false)

  expect(motion.timing).toHaveBeenLastCalledWith(0)
  expect(motion.start).toHaveBeenCalled()
})
