import { act, createElement, type ReactElement, type ReactNode, type Ref, useImperativeHandle } from 'react'
import { createRoot, type Root } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenTabs } from './selection-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const motion = vi.hoisted(() => ({ reduced: false, scrollTo: vi.fn() }))

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Pressable: 'Pressable',
  ScrollView: ({ ref, ...props }: { children?: ReactNode; ref?: Ref<unknown> }): ReactElement => {
    useImperativeHandle(ref, () => ({ scrollTo: motion.scrollTo }))

    return createElement('ScrollView', props)
  },
  StyleSheet: { create: (styles: unknown) => styles, hairlineWidth: 1 },
  Text: 'Text',
  View: 'View'
}))

vi.mock('react-native-svg', () => ({ Path: 'Path', Svg: 'Svg' }))

vi.mock('./glyph-icon.js', () => ({ LumenGlyphIcon: () => null }))

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => motion.reduced }))

vi.mock('./theme-context.js', async () => {
  const { lumenLightTheme } = await import('./theme.js')

  return { useLumenTheme: () => lumenLightTheme }
})

const options = [
  { label: 'Overview', value: 'overview' },
  { label: 'Activity', value: 'activity' }
]

let root: Root | undefined

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined
  motion.reduced = false
  vi.clearAllMocks()
})

const render = (value: string): Root => {
  root ??= createRoot()

  const current = root

  act(() => {
    current.render(
      <LumenTabs label="Views" onValueChange={vi.fn()} options={options} value={value}>
        {null}
      </LumenTabs>
    )
  })

  return current
}

const layOut = (current: Root): void => {
  const event = { nativeEvent: { layout: { height: 44, width: 200, x: 300, y: 0 } } }

  act(() => {
    for (const { props } of current.container.queryAll(() => true)) {
      const { onLayout }: { onLayout?: unknown } = props

      if (typeof onLayout === 'function') Reflect.apply(onLayout, undefined, [event])
    }
  })

  motion.scrollTo.mockClear()
}

test.each([
  { animated: false, reduced: true },
  { animated: true, reduced: false }
])('scrolls to the selected tab with animated $animated when reduced motion is $reduced', ({ animated, reduced }) => {
  motion.reduced = reduced

  layOut(render('overview'))
  render('activity')

  expect(motion.scrollTo).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ animated }))
})

test('stays where it is when only the motion preference changes', () => {
  layOut(render('overview'))
  motion.reduced = true
  render('overview')

  expect(motion.scrollTo).not.toHaveBeenCalled()
})
