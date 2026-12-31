import { act, createElement, type ReactElement } from 'react'
import { createRoot, type Root } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenLeaderboard } from './leaderboard.js'
import { LumenRewardReveal } from './reward-reveal.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const motion = vi.hoisted(() => ({
  reduced: false,
  starts: [] as number[],
  completions: [] as ((result: { finished: boolean }) => void)[],
  stop: vi.fn()
}))

vi.mock('./reduced-motion.js', () => ({
  useLumenReducedMotion: () => motion.reduced,
  useLumenMotionPreference: () => motion.reduced
}))
vi.mock('./accessibility-announcement.js', () => ({ useLumenAccessibilityAnnouncement: vi.fn() }))
vi.mock('./confetti.js', () => ({ LumenConfetti: () => createElement('Paper') }))
vi.mock('./entrance-components.js', () => ({ LumenEntrance: (props: object) => createElement('Entrance', props) }))
vi.mock('./foundation-primitives.js', () => ({ LumenText: (props: object) => createElement('Text', props) }))
vi.mock('react-native', () => {
  class Value {
    value: number
    constructor(value: number) {
      this.value = value
    }
    setValue(value: number): void {
      this.value = value
    }
    stopAnimation(callback?: (value: number) => void): void {
      callback?.(this.value)
    }
    interpolate(): number {
      return this.value
    }
  }
  return {
    Platform: { OS: 'ios' },
    Easing: { bezier: () => (t: number) => t },
    View: (props: object) => createElement('View', props),
    Animated: {
      Value,
      View: (props: object) => createElement('AnimatedView', props),
      timing: (value: Value) => ({
        start: (complete?: (result: { finished: boolean }) => void) => {
          motion.starts.push(value.value)
          if (complete) motion.completions.push(complete)
        },
        stop: motion.stop
      })
    }
  }
})

let root: Root | undefined
const render = (element: ReactElement): Root => {
  const current = root ?? createRoot({ textComponentTypes: ['Text'] })
  root = current
  act(() => {
    current.render(element)
  })
  return current
}

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  root = undefined
  motion.reduced = false
  motion.starts.length = 0
  motion.completions.length = 0
  motion.stop.mockClear()
})

const reward = (revealed: boolean): ReactElement => (
  <LumenRewardReveal cover={<ViewCover />} revealed={revealed} confetti>
    <Prize />
  </LumenRewardReveal>
)
const ViewCover = (): ReactElement => createElement('Cover')
const Prize = (): ReactElement => createElement('Prize')

test('a cancelled reveal cannot complete a later one or launch its paper', () => {
  const tree = render(reward(false))
  const count = (type: string): number => tree.container.queryAll(node => node.type === type).length

  expect(count('Prize')).toBe(0)
  render(reward(true))
  render(reward(false))
  expect(motion.stop).toHaveBeenCalled()
  render(reward(true))
  act(() => {
    motion.completions[0]?.({ finished: true })
  })
  expect(count('Paper')).toBe(0)
  act(() => {
    motion.completions[1]?.({ finished: true })
  })
  expect(count('Cover')).toBe(0)
  expect(count('Prize')).toBe(1)
  expect(count('Paper')).toBe(1)
})

test('an initially open reward and reduced motion both skip the timeline', () => {
  const tree = render(reward(true))
  render(reward(false))
  motion.reduced = true
  render(reward(true))
  expect(motion.starts).toEqual([])
  expect(tree.container.queryAll(node => node.type === 'Paper')).toHaveLength(0)
  expect(tree.container.queryAll(node => node.type === 'Prize')).toHaveLength(1)
})

test('rank changes travel the measured distance and keep the accessible order current', () => {
  const a = { id: 'a', label: 'Ana', score: 4 }
  const b = { id: 'b', label: 'Bo', score: 3 }
  const tree = render(<LumenLeaderboard label="Results" entries={[a, b]} />)
  const rows = () => tree.container.queryAll(node => node.type === 'AnimatedView')

  act(() => {
    for (const [index, row] of rows().entries()) {
      const { onLayout } = row.props as Record<string, unknown>
      if (typeof onLayout !== 'function') throw new Error('Missing layout handler')
      Reflect.apply(onLayout, undefined, [{ nativeEvent: { layout: { height: index === 0 ? 70 : 45 } } }])
    }
  })
  render(<LumenLeaderboard label="Results" entries={[{ ...b, score: 5 }, a]} />)
  expect(rows()[0]?.props).toMatchObject({ accessibilityLabel: '1, Bo, 5' })
  expect(motion.starts).toHaveLength(2)
  expect(motion.starts).toContain(78)
  expect(motion.starts).toContain(-53)
  motion.reduced = true
  render(<LumenLeaderboard label="Results" entries={[a, b]} />)
  expect(motion.starts).toHaveLength(2)
})
