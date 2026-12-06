import { act, createElement, type ReactElement } from 'react'

import { createRoot, type TestInstance } from 'test-renderer'
import { expect, test, vi } from 'vitest'

import { LumenButton, LumenText } from './primitives.js'
import { LumenTimeline, LumenTimelineItem } from './timeline-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => ({
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props)
}))
vi.mock('./primitives.js', () => ({
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
  LumenButton: (props: Record<string, unknown>): ReactElement => createElement('Button', props)
}))
vi.mock('./theme-context.js', () => ({
  useLumenTheme: () => ({
    spacing: { xs: 4, md: 16 },
    radii: { full: 999 },
    colors: { brand: '#036', line: '#888', surface: '#fff' }
  })
}))
const read = (node: TestInstance, key: string): unknown => (node.props as Record<string, unknown>)[key]
const styleOf = (node: TestInstance): Record<string, unknown> => {
  const style = read(node, 'style')

  return typeof style === 'object' && style !== null && !Array.isArray(style) ? { ...style } : {}
}
const connector = (node: TestInstance): boolean => {
  const style = styleOf(node)

  return node.type === 'View' && style.position === 'absolute' && style.width === 2
}

test('terminal item suppresses only connector and retains host content/action/custom dot', () => {
  const root = createRoot()
  const action = vi.fn()

  for (const isLast of [false, true]) {
    act(() => {
      root.render(
        <LumenTimeline label="History">
          <LumenTimelineItem isLast={isLast} dot={<LumenText>Custom marker</LumenText>}>
            <LumenText>Full multiline content 😀</LumenText>
            <LumenButton onPress={action}>View record</LumenButton>
          </LumenTimelineItem>
        </LumenTimeline>
      )
    })
    expect(root.container.queryAll(connector)).toHaveLength(isLast ? 0 : 1)
    expect(
      root.container.queryAll(node => node.type === 'Text' && read(node, 'children') === 'Custom marker')
    ).toHaveLength(1)
    const button = root.container.queryAll(node => node.type === 'Button')[0]

    if (!button) throw new Error('Missing host action')

    const callback = read(button, 'onPress')

    const callable = (value: unknown): value is () => void => typeof value === 'function'

    if (!callable(callback)) throw new Error('Missing host callback')

    act(() => {
      callback()
    })
  }
  expect(action).toHaveBeenCalledTimes(2)
  act(() => {
    root.unmount()
  })
})

test('hides decorative marker subtree while preserving host order and child controls', () => {
  const root = createRoot()
  const ids = ['first', 'second', 'third']

  for (const events of [ids, [...ids].reverse(), []]) {
    act(() => {
      root.render(
        <LumenTimeline label="Localized history">
          {events.map((id, index) => (
            <LumenTimelineItem key={id} isLast={index === events.length - 1}>
              <LumenText>{id}</LumenText>
            </LumenTimelineItem>
          ))}
        </LumenTimeline>
      )
    })
    const labels = root.container.queryAll(node => node.type === 'Text').map(node => read(node, 'children'))

    expect(labels).toEqual(events)
    const hidden = root.container.queryAll(node => node.type === 'View' && read(node, 'aria-hidden') === true)

    expect(hidden).toHaveLength(events.length)
    expect(hidden.every(node => read(node, 'importantForAccessibility') === 'no-hide-descendants')).toBe(true)
    expect(root.container.queryAll(connector)).toHaveLength(Math.max(0, events.length - 1))
  }
  act(() => {
    root.unmount()
  })
})

test('default dot is a hollow brand ring and the rail reaches the next dot without a gap', () => {
  const root = createRoot()

  act(() => {
    root.render(
      <LumenTimeline label="History">
        <LumenTimelineItem>
          <LumenText>Created</LumenText>
        </LumenTimelineItem>
        <LumenTimelineItem isLast>
          <LumenText>Approved</LumenText>
        </LumenTimelineItem>
      </LumenTimeline>
    )
  })
  const dots = root.container.queryAll(node => node.type === 'View' && styleOf(node).borderColor === '#036')

  expect(dots).toHaveLength(2)
  const hollowRing = { backgroundColor: '#fff', borderRadius: 999, borderWidth: 2, height: 12, width: 12 }

  expect(dots.map(styleOf)).toMatchObject([hollowRing, hollowRing])
  const [rail] = root.container.queryAll(connector)

  if (!rail) throw new Error('Missing rail')

  // The rail starts under the dot (5pt offset + 12pt dot), centers on the 12pt track and ends at the next dot.
  expect(styleOf(rail)).toMatchObject({ backgroundColor: '#888', bottom: -5, start: 5, top: 17 })
  const [timeline] = root.container.queryAll(node => read(node, 'accessibilityLabel') === 'History')

  if (!timeline) throw new Error('Missing timeline')

  // Items own their spacing, so the container adds no gap that would break the rail.
  expect(styleOf(timeline)).not.toHaveProperty('gap')
  act(() => {
    root.unmount()
  })
})
