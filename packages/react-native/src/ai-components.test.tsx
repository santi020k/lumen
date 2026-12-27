import { act, createElement, type ReactElement, StrictMode } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  LumenApprovalCard,
  type LumenApprovalCardProps,
  LumenReasoning,
  type LumenReasoningProps,
  LumenToolActivity,
  type LumenToolActivityProps
} from './ai-activity-components.js'
import {
  LumenMessage,
  LumenMessageActions,
  type LumenMessageActionsProps,
  LumenSourceCitation,
  LumenStreamMessage,
  type LumenStreamMessageProps
} from './ai-message-components.js'
import {
  LumenPromptComposer,
  type LumenPromptComposerProps,
  LumenPromptSuggestions,
  type LumenPromptSuggestionsProps
} from './ai-prompt-components.js'
import { createLumenTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const native = vi.hoisted(() => ({
  announce: vi.fn(),
  announceAndroid: vi.fn(),
  loop: vi.fn(),
  openURL: vi.fn(() => Promise.resolve(true)),
  platform: { OS: 'ios' },
  reduced: { value: false },
  start: vi.fn(),
  stop: vi.fn(),
  timing: vi.fn()
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  class Value {
    value: number

    constructor(initial: number) {
      this.value = initial
    }

    setValue(next: number): void {
      this.value = next
    }

    interpolate(config: { outputRange: readonly (number | string)[] }): { interpolated: readonly (number | string)[] } {
      return { interpolated: config.outputRange }
    }
  }

  const animation = (): { start: () => void; stop: () => void } => ({ start: native.start, stop: native.stop })

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibility: native.announceAndroid,
      announceForAccessibilityWithOptions: native.announce,
      isReduceMotionEnabled: () => Promise.resolve(native.reduced.value)
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      loop: (inner: unknown) => {
        native.loop(inner)

        return animation()
      },
      sequence: (legs: readonly unknown[]) => ({ legs }),
      Text: host('AnimatedText'),
      timing: (_value: unknown, config: unknown) => {
        native.timing(config)
        return animation()
      },
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (value: number) => value, linear: (value: number) => value },
    Image: host('Image'),
    Linking: { openURL: native.openURL },
    Platform: native.platform,
    Pressable: host('Pressable'),
    Text: host('Text'),
    StyleSheet: { absoluteFill: {} },
    TextInput: host('TextInput'),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(['Svg', 'Path', 'Rect', 'Circle', 'Line', 'Polyline', 'G'].map(name => [name, host(name)]))
})

const theme = createLumenTheme('light')
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.platform.OS = 'ios'
  native.reduced.value = false
  vi.useRealTimers()
  vi.clearAllMocks()
})

const prop = (node: TestInstance, name: string): unknown => {
  const props: Record<string, unknown> = node.props

  return props[name]
}

const invoke = (node: TestInstance, name: string, ...args: readonly unknown[]): void => {
  const callback = prop(node, name)

  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)

  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}

const flatten = (style: unknown): Record<string, unknown> => {
  if (typeof style === 'function') return flatten(Reflect.apply(style, undefined, [{ pressed: false }]))

  if (Array.isArray(style)) {
    const items: readonly unknown[] = style
    const merged: Record<string, unknown> = {}

    for (const item of items) Object.assign(merged, flatten(item))

    return merged
  }

  if (typeof style === 'object' && style !== null) return Object.fromEntries(Object.entries(style))

  return {}
}

const styleOf = (node: TestInstance): Record<string, unknown> => flatten(prop(node, 'style'))

const textOf = (node: TestInstance): string =>
  node.children.map(child => (typeof child === 'string' ? child : textOf(child))).join('')

const all = (root: Root, type: string): TestInstance[] => root.container.queryAll(node => node.type === type)

const first = (root: Root, type: string): TestInstance => {
  const [match] = all(root, type)

  if (!match) throw new Error(`Missing ${type}`)

  return match
}

const pressable = (root: Root, label: string): TestInstance => {
  const match = all(root, 'Pressable').find(
    node => prop(node, 'accessibilityLabel') === label || textOf(node) === label
  )

  if (!match) throw new Error(`Missing ${label}`)

  return match
}

const buttonLabels = (root: Root): unknown[] =>
  all(root, 'Pressable').map(node => prop(node, 'accessibilityLabel') ?? textOf(node))

const isDisabled = (node: TestInstance): boolean => prop(node, 'disabled') === true

const strokes = (node: TestInstance): unknown[] =>
  node.queryAll(child => child.type === 'Svg').map(svg => prop(svg, 'stroke'))

const render = (element: ReactElement, strict = false): Root => {
  const root = createRoot({ textComponentTypes: ['Text', 'AnimatedText'] })

  roots.push(root)

  act(() => {
    root.render(strict ? <StrictMode>{element}</StrictMode> : element)
  })

  return root
}

const rerender = (root: Root, element: ReactElement): void => {
  act(() => {
    root.render(element)
  })
}

/** The web's visually hidden polite live region; native platforms announce explicitly instead. */
const liveRegionText = (root: Root): string | undefined => {
  const region = all(root, 'Text').find(node => prop(node, 'accessibilityLiveRegion') === 'polite')

  return region ? textOf(region) : undefined
}

/** Resolves the reduced-motion query, which starts conservative until the platform answers. */
const settleMotion = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
  })
}

describe('LumenMessage', () => {
  it('draws assistant bubbles at the leading edge and user bubbles at the trailing edge', () => {
    const assistant = render(<LumenMessage>Hello there</LumenMessage>)
    const [assistantRow, assistantBubble] = all(assistant, 'View')

    if (!assistantRow || !assistantBubble) throw new Error('Missing message')

    expect(styleOf(assistantRow)).toMatchObject({ alignSelf: 'flex-start', flexDirection: 'row', maxWidth: '85%' })
    expect(styleOf(assistantBubble)).toMatchObject({
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: theme.radii.lg + 4,
      paddingHorizontal: 14,
      paddingVertical: 8
    })
    expect(styleOf(first(assistant, 'Text'))).toMatchObject({ color: theme.colors.ink, fontSize: 14, lineHeight: 21 })
    expect(prop(assistantRow, 'accessibilityLabel')).toBeUndefined()

    const user = render(
      <LumenMessage avatar={createElement('Avatar')} from="user">
        Thanks
      </LumenMessage>
    )
    const [userRow, avatarSlot, userBubble] = all(user, 'View')

    if (!userRow || !avatarSlot || !userBubble) throw new Error('Missing user message')

    expect(styleOf(userRow)).toMatchObject({ alignSelf: 'flex-end', flexDirection: 'row-reverse', gap: 8 })
    expect(styleOf(avatarSlot)).toMatchObject({ marginTop: 4 })
    expect(all(user, 'Avatar')).toHaveLength(1)
    expect(styleOf(userBubble)).toMatchObject({ backgroundColor: theme.colors.brandSoft })
  })

  it('keeps element content in reading order instead of merging it into one label', () => {
    const root = render(
      <LumenMessage>Read the {createElement('Link', { accessibilityRole: 'link' })} guide</LumenMessage>
    )

    expect(all(root, 'Link')).toHaveLength(1)
    expect(all(root, 'Text').map(textOf)).toEqual(['Read the ', ' guide'])
  })
})

describe('LumenStreamMessage', () => {
  const stream = (props: Partial<LumenStreamMessageProps> = {}): ReactElement => (
    <LumenStreamMessage statusLabel="Thinking…" {...props}>
      Draft answer
    </LumenStreamMessage>
  )

  it('names the reply, keeps content out of live regions, and marks it busy while streaming', () => {
    const root = render(stream({ status: 'streaming' }))
    const [article, content] = all(root, 'View')

    if (!article || !content) throw new Error('Missing stream message')

    expect(prop(article, 'role')).toBe('article')
    expect(prop(article, 'accessibilityLabel')).toBe('Assistant')
    expect(prop(content, 'accessibilityLiveRegion')).toBe('none')
    expect(prop(content, 'accessibilityState')).toEqual({ busy: true })

    const status = all(root, 'Text').find(node => textOf(node) === 'Thinking…')

    if (!status) throw new Error('Missing status')

    // The visible status is not a live region, so Android never reads it on mount or when it scrolls into view.
    expect(prop(status, 'accessibilityLiveRegion')).toBeUndefined()
    expect(styleOf(first(root, 'AnimatedView'))).toMatchObject({ backgroundColor: theme.colors.brand, width: 6 })

    rerender(root, stream({ status: 'complete' }))

    expect(prop(content, 'accessibilityState')).toEqual({ busy: false })
    expect(styleOf(first(root, 'AnimatedView'))).toMatchObject({ backgroundColor: theme.colors.success })
  })

  it('turns the whole status danger on error', () => {
    const root = render(stream({ status: 'error', statusLabel: 'Failed' }))
    const status = all(root, 'Text').find(node => textOf(node) === 'Failed')

    if (!status) throw new Error('Missing status')

    expect(styleOf(status)).toMatchObject({ color: theme.colors.danger, fontSize: 12 })
    expect(styleOf(first(root, 'AnimatedView'))).toMatchObject({ backgroundColor: theme.colors.danger })
  })

  it('announces the status label politely only when it changes', () => {
    const root = render(stream({ status: 'streaming' }))

    rerender(root, stream({ status: 'streaming' }))

    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, stream({ status: 'complete', statusLabel: 'Done' }))
    rerender(root, stream({ status: 'complete', statusLabel: 'Done' }))

    expect(native.announce).toHaveBeenCalledTimes(1)
    expect(native.announce).toHaveBeenCalledWith('Done', { queue: true })

    rerender(root, stream({ status: 'streaming', statusLabel: 'Thinking…' }))

    expect(native.announce).toHaveBeenLastCalledWith('Thinking…', { queue: true })
    expect(native.announceAndroid).not.toHaveBeenCalled()
  })

  it('announces status changes on Android after mount, never on the first render', () => {
    native.platform.OS = 'android'

    const root = render(stream({ status: 'streaming' }))

    expect(native.announceAndroid).not.toHaveBeenCalled()

    rerender(root, stream({ status: 'complete', statusLabel: 'Done' }))
    rerender(root, stream({ status: 'complete', statusLabel: 'Done' }))

    expect(native.announceAndroid).toHaveBeenCalledTimes(1)
    expect(native.announceAndroid).toHaveBeenCalledWith('Done')
    expect(native.announce).not.toHaveBeenCalled()
  })

  it('fills a hidden web live region only once the status changes', () => {
    native.platform.OS = 'web'

    const root = render(stream({ status: 'streaming' }))

    expect(liveRegionText(root)).toBe('')

    rerender(root, stream({ status: 'complete', statusLabel: 'Done' }))

    expect(liveRegionText(root)).toBe('Done')
    expect(liveRegionText(render(stream({ status: 'complete' })))).toBe('')

    native.platform.OS = 'ios'

    expect(liveRegionText(render(stream()))).toBeUndefined()
  })

  it('pulses the streaming dot unless reduced motion is on', async () => {
    render(stream({ status: 'streaming' }))

    await settleMotion()

    expect(native.loop).toHaveBeenCalledTimes(1)
    expect(native.start).toHaveBeenCalled()

    vi.clearAllMocks()
    native.reduced.value = true

    render(stream({ status: 'streaming' }))

    await settleMotion()

    expect(native.loop).not.toHaveBeenCalled()
  })
})

describe('LumenPromptComposer', () => {
  const composer = (props: Partial<LumenPromptComposerProps> = {}): ReactElement => (
    <LumenPromptComposer onSubmit={vi.fn()} onValueChange={vi.fn()} value="" {...props} />
  )

  it('enables send only for trimmed text, submits it trimmed, and never clears the value itself', () => {
    const onSubmit = vi.fn()
    const onValueChange = vi.fn()
    const root = render(composer({ onSubmit, onValueChange }))

    expect(isDisabled(pressable(root, 'Send'))).toBe(true)
    expect(prop(first(root, 'TextInput'), 'accessibilityLabel')).toBe('Message')
    expect(all(root, 'Text').map(textOf)).toContain('Message')

    rerender(root, composer({ onSubmit, onValueChange, value: '   ' }))

    expect(isDisabled(pressable(root, 'Send'))).toBe(true)

    rerender(root, composer({ onSubmit, onValueChange, value: '  Plan a trip  ' }))

    const send = pressable(root, 'Send')

    expect(isDisabled(send)).toBe(false)

    invoke(send, 'onPress')

    expect(onSubmit).toHaveBeenCalledWith('Plan a trip')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('limits the input to maxLength and blocks send for longer host values', () => {
    const onValueChange = vi.fn()
    const root = render(composer({ maxLength: 5, onValueChange, value: 'Hello' }))
    const input = first(root, 'TextInput')

    expect(prop(input, 'maxLength')).toBe(5)

    invoke(input, 'onChangeText', 'Hello world')

    expect(onValueChange).toHaveBeenCalledWith('Hello')

    rerender(root, composer({ maxLength: 5, onValueChange, value: 'Hello!' }))

    expect(isDisabled(pressable(root, 'Send'))).toBe(true)

    rerender(root, composer({ maxLength: 0, value: 'Hi' }))

    expect(prop(first(root, 'TextInput'), 'maxLength')).toBe(4000)
  })

  it('waits while pending and shows stop only then, disabled with the composer', () => {
    const onStop = vi.fn()
    const root = render(composer({ onStop, value: 'Next question' }))

    expect(buttonLabels(root)).toEqual(['Send'])

    rerender(root, composer({ onStop, pending: true, stopLabel: 'Stop answer', value: 'Next question' }))

    expect(buttonLabels(root)).toEqual(['Send', 'Stop answer'])
    expect(isDisabled(pressable(root, 'Send'))).toBe(true)
    expect(prop(first(root, 'View'), 'accessibilityState')).toEqual({ busy: true })

    invoke(pressable(root, 'Stop answer'), 'onPress')

    expect(onStop).toHaveBeenCalledTimes(1)

    rerender(root, composer({ disabled: true, onStop, pending: true, value: 'Next question' }))

    expect(isDisabled(pressable(root, 'Stop'))).toBe(true)
    expect(prop(first(root, 'TextInput'), 'editable')).toBe(false)
  })

  it('submits from the native Return key only with submitOnEnter', () => {
    const onSubmit = vi.fn()
    const root = render(composer({ onSubmit, value: 'Hi' }))

    expect(prop(first(root, 'TextInput'), 'submitBehavior')).toBe('newline')
    expect(prop(first(root, 'TextInput'), 'onSubmitEditing')).toBeUndefined()

    rerender(root, composer({ onSubmit, submitOnEnter: true, value: ' Hi ' }))

    const input = first(root, 'TextInput')

    expect(prop(input, 'submitBehavior')).toBe('submit')
    expect(prop(input, 'returnKeyType')).toBe('send')

    invoke(input, 'onSubmitEditing')

    expect(onSubmit).toHaveBeenCalledWith('Hi')
  })

  it('submits on a plain web Enter and keeps Shift+Enter for a newline', () => {
    native.platform.OS = 'web'

    const onSubmit = vi.fn()
    const root = render(composer({ onSubmit, submitOnEnter: true, value: 'Hello' }))
    const input = first(root, 'TextInput')
    const preventDefault = vi.fn()

    expect(prop(input, 'submitBehavior')).toBeUndefined()

    invoke(input, 'onKeyPress', { nativeEvent: { key: 'Enter', shiftKey: true }, preventDefault })

    expect(onSubmit).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()

    invoke(input, 'onKeyPress', { nativeEvent: { key: 'Enter' }, preventDefault })

    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith('Hello')
  })

  it('grows the web textarea with its content up to the maximum', () => {
    native.platform.OS = 'web'

    const root = render(composer({ value: 'Line' }))

    const measure = (height: number): void => {
      invoke(first(root, 'TextInput'), 'onContentSizeChange', { nativeEvent: { contentSize: { height, width: 300 } } })
    }

    measure(140)

    expect(styleOf(first(root, 'TextInput'))).toMatchObject({ height: 140 })

    measure(900)

    expect(styleOf(first(root, 'TextInput')).height).toBeLessThan(320)

    rerender(root, composer({ value: '' }))

    expect(styleOf(first(root, 'TextInput')).height).toBeUndefined()
  })
})

describe('LumenReasoning', () => {
  const reasoning = (props: Partial<LumenReasoningProps> = {}): ReactElement => (
    <LumenReasoning label="Thinking…" {...props}>
      Comparing sources
    </LumenReasoning>
  )

  const header = (root: Root): TestInstance => pressable(root, 'Thinking…')
  const isOpen = (root: Root): boolean => all(root, 'Text').some(node => textOf(node) === 'Comparing sources')

  it('opens by default only while streaming and exposes the expanded state', () => {
    const complete = render(reasoning())

    expect(isOpen(complete)).toBe(false)
    expect(prop(header(complete), 'accessibilityState')).toEqual({ expanded: false })

    const streaming = render(reasoning({ status: 'streaming' }))

    expect(isOpen(streaming)).toBe(true)
    expect(prop(header(streaming), 'accessibilityState')).toEqual({ expanded: true })

    const content = all(streaming, 'View').find(node => prop(node, 'accessibilityLiveRegion') === 'none')

    if (!content) throw new Error('Missing reasoning content')

    expect(prop(content, 'accessibilityState')).toEqual({ busy: true })
  })

  it('closes once when streaming ends unless collapseOnComplete is off', () => {
    const onOpenChange = vi.fn()
    const root = render(reasoning({ onOpenChange, status: 'streaming' }))

    rerender(root, reasoning({ onOpenChange, status: 'complete' }))

    expect(isOpen(root)).toBe(false)
    expect(onOpenChange).toHaveBeenCalledWith(false)

    const kept = render(reasoning({ collapseOnComplete: false, status: 'streaming' }))

    rerender(kept, reasoning({ collapseOnComplete: false, status: 'complete' }))

    expect(isOpen(kept)).toBe(true)
  })

  it('lets the person’s own toggle win over later status changes', () => {
    const onOpenChange = vi.fn()
    const root = render(reasoning({ onOpenChange, status: 'streaming' }))

    invoke(header(root), 'onPress')

    expect(isOpen(root)).toBe(false)
    expect(onOpenChange).toHaveBeenCalledWith(false)

    rerender(root, reasoning({ onOpenChange, status: 'complete' }))
    rerender(root, reasoning({ onOpenChange, status: 'streaming' }))

    expect(isOpen(root)).toBe(false)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })

  it('requests automatic changes from a controlling host', () => {
    const onOpenChange = vi.fn()
    const root = render(reasoning({ onOpenChange, open: false, status: 'complete' }))

    rerender(root, reasoning({ onOpenChange, open: false, status: 'streaming' }))

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(isOpen(root)).toBe(false)

    rerender(root, reasoning({ onOpenChange, open: true, status: 'streaming' }))

    expect(isOpen(root)).toBe(true)
  })

  it('shimmers the label while streaming unless reduced motion is on', async () => {
    const root = render(reasoning({ status: 'streaming' }))

    await settleMotion()

    expect(native.loop).toHaveBeenCalledTimes(1)
    expect(native.timing).toHaveBeenCalledWith(expect.objectContaining({ useNativeDriver: true, isInteraction: false }))
    expect(styleOf(first(root, 'AnimatedText')).color).toEqual({
      interpolated: [theme.colors.inkMuted, theme.colors.ink, theme.colors.inkMuted]
    })

    vi.clearAllMocks()
    native.reduced.value = true

    const still = render(reasoning({ status: 'streaming' }))

    await settleMotion()

    expect(native.loop).not.toHaveBeenCalled()
    expect(styleOf(first(still, 'AnimatedText')).color).toBe(theme.colors.inkSoft)
  })
})

describe('LumenMessageActions', () => {
  const actions = (props: Partial<LumenMessageActionsProps> = {}): ReactElement => (
    <LumenMessageActions messageId="message-1" {...props} />
  )

  it('orders copy, retry and the rating pair inside a named group', () => {
    const root = render(actions({ onCopy: vi.fn(), retry: true }))
    const group = first(root, 'View')

    expect(prop(group, 'role')).toBe('group')
    expect(prop(group, 'accessibilityLabel')).toBe('Message actions')
    expect(buttonLabels(root)).toEqual(['Copy', 'Retry', 'Good response', 'Bad response'])
    expect(buttonLabels(render(actions({ showFeedback: false })))).toEqual([])
  })

  it('toggles an uncontrolled rating and clears it when pressed again', () => {
    const onFeedback = vi.fn()
    const root = render(actions({ onFeedback }))

    invoke(pressable(root, 'Good response'), 'onPress')

    expect(onFeedback).toHaveBeenLastCalledWith('message-1', 'positive')
    expect(prop(pressable(root, 'Good response'), 'accessibilityRole')).toBe('togglebutton')
    expect(prop(pressable(root, 'Good response'), 'accessibilityState')).toEqual({ checked: true, disabled: false })
    expect(styleOf(pressable(root, 'Good response'))).toMatchObject({ backgroundColor: theme.colors.brandSoft })
    expect(strokes(pressable(root, 'Good response'))).toEqual([theme.colors.brand])

    invoke(pressable(root, 'Good response'), 'onPress')

    expect(onFeedback).toHaveBeenLastCalledWith('message-1', null)
    expect(prop(pressable(root, 'Good response'), 'accessibilityState')).toEqual({ checked: false, disabled: false })

    invoke(pressable(root, 'Bad response'), 'onPress')

    expect(onFeedback).toHaveBeenLastCalledWith('message-1', 'negative')
  })

  it('exposes ratings as toggle buttons natively and as aria-pressed buttons on the web', () => {
    const nativeRoot = render(actions({ defaultFeedback: 'negative', onCopy: vi.fn(), retry: true }))
    const bad = pressable(nativeRoot, 'Bad response')

    expect(prop(bad, 'accessibilityRole')).toBe('togglebutton')
    expect(prop(bad, 'accessibilityState')).toEqual({ checked: true, disabled: false })
    expect(prop(bad, 'aria-pressed')).toBeUndefined()
    expect(prop(pressable(nativeRoot, 'Retry'), 'accessibilityRole')).toBe('button')
    expect(prop(pressable(nativeRoot, 'Retry'), 'accessibilityState')).toEqual({ disabled: false })

    native.platform.OS = 'web'

    const web = render(actions({ defaultFeedback: 'negative', disabled: true, onCopy: vi.fn() }))

    for (const [label, pressed] of [
      ['Good response', false],
      ['Bad response', true]
    ] as const) {
      const button = pressable(web, label)

      expect(prop(button, 'accessibilityRole')).toBe('button')
      expect(prop(button, 'aria-pressed')).toBe(pressed)
      expect(prop(button, 'aria-selected')).toBeUndefined()
      expect(prop(button, 'accessibilityState')).toEqual({ disabled: true })
      expect(prop(button, 'aria-disabled')).toBe(true)
    }

    expect(prop(pressable(web, 'Copy'), 'aria-pressed')).toBeUndefined()
  })

  it('reports controlled ratings without changing them', () => {
    const onFeedback = vi.fn()
    const root = render(actions({ feedback: 'positive', onFeedback }))

    invoke(pressable(root, 'Good response'), 'onPress')

    expect(onFeedback).toHaveBeenCalledWith('message-1', null)
    expect(prop(pressable(root, 'Good response'), 'accessibilityState')).toEqual({ checked: true, disabled: false })

    invoke(pressable(root, 'Bad response'), 'onPress')

    expect(onFeedback).toHaveBeenLastCalledWith('message-1', 'negative')
  })

  it('turns retry and rating off while disabled or without a message ID, keeping copy', () => {
    const onRetry = vi.fn()

    for (const props of [{ disabled: true }, { messageId: '' }]) {
      const root = render(actions({ onCopy: vi.fn(), onRetry, retry: true, ...props }))

      expect(isDisabled(pressable(root, 'Copy'))).toBe(false)
      expect(isDisabled(pressable(root, 'Retry'))).toBe(true)
      expect(isDisabled(pressable(root, 'Good response'))).toBe(true)
      expect(styleOf(pressable(root, 'Retry'))).toMatchObject({ opacity: 0.45 })

      invoke(pressable(root, 'Retry'), 'onPress')
    }

    expect(onRetry).not.toHaveBeenCalled()

    const enabled = render(actions({ onRetry, retry: true }))

    invoke(pressable(enabled, 'Retry'), 'onPress')

    expect(onRetry).toHaveBeenCalledWith('message-1')
  })

  it('shows copy only with onCopy and hands it the message and value', () => {
    expect(buttonLabels(render(actions({ copyValue: 'Answer' })))).not.toContain('Copy')

    const onCopy = vi.fn()
    const root = render(actions({ copyValue: 'Answer', onCopy }))

    invoke(pressable(root, 'Copy'), 'onPress')

    expect(onCopy).toHaveBeenCalledWith({ messageId: 'message-1', value: 'Answer' })
  })

  it('confirms a copy for two seconds, then returns to rest', () => {
    vi.useFakeTimers()

    const root = render(actions({ onCopy: () => undefined }))

    invoke(pressable(root, 'Copy'), 'onPress')

    const copied = pressable(root, 'Copied')

    expect(strokes(copied)).toEqual([theme.colors.success])
    expect(native.announce).toHaveBeenCalledWith('Copied', { queue: true })

    act(() => {
      vi.advanceTimersByTime(1999)
    })

    expect(buttonLabels(root)).toContain('Copied')

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(buttonLabels(root)).toContain('Copy')
    expect(strokes(pressable(root, 'Copy'))).toEqual([theme.colors.inkMuted])
  })

  it('shows the error state when the host returns false or throws', () => {
    for (const onCopy of [
      () => false,
      () => {
        throw new Error('Clipboard unavailable')
      }
    ]) {
      const root = render(actions({ onCopy }))

      invoke(pressable(root, 'Copy'), 'onPress')

      expect(strokes(pressable(root, 'Could not copy'))).toEqual([theme.colors.danger])
    }
  })

  it('waits for asynchronous clipboard results', async () => {
    const resolved = render(actions({ onCopy: () => Promise.resolve(true) }))

    invoke(pressable(resolved, 'Copy'), 'onPress')

    await act(async () => {
      await Promise.resolve()
    })

    expect(buttonLabels(resolved)).toContain('Copied')

    const rejected = render(actions({ onCopy: () => Promise.reject(new Error('Denied')) }))

    invoke(pressable(rejected, 'Copy'), 'onPress')

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(buttonLabels(rejected)).toContain('Could not copy')
  })

  it('reports only the latest of overlapping asynchronous copies', async () => {
    const settlers: ((copied: boolean) => void)[] = []
    const onCopy = () =>
      new Promise<boolean>(resolve => {
        settlers.push(resolve)
      })
    const root = render(actions({ onCopy }))

    invoke(pressable(root, 'Copy'), 'onPress')
    invoke(pressable(root, 'Copy'), 'onPress')

    expect(settlers).toHaveLength(2)

    await act(async () => {
      settlers[1]?.(true)
      await Promise.resolve()
    })

    expect(buttonLabels(root)).toContain('Copied')

    await act(async () => {
      settlers[0]?.(false)
      await Promise.resolve()
    })

    expect(buttonLabels(root)).toContain('Copied')
    expect(buttonLabels(root)).not.toContain('Could not copy')
  })

  it('keeps copy feedback working after a strict-mode remount', () => {
    vi.useFakeTimers()

    const root = render(actions({ onCopy: () => true }), true)

    invoke(pressable(root, 'Copy'), 'onPress')

    expect(buttonLabels(root)).toContain('Copied')

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(buttonLabels(root)).toContain('Copy')
  })

  it('announces copy feedback on Android and through a web live region', () => {
    native.platform.OS = 'android'

    const android = render(actions({ onCopy: () => true }))

    invoke(pressable(android, 'Copy'), 'onPress')

    expect(native.announceAndroid).toHaveBeenCalledWith('Copied')

    native.platform.OS = 'web'

    const web = render(actions({ onCopy: () => false }))
    const region = (): TestInstance => {
      const match = all(web, 'Text').find(node => prop(node, 'accessibilityLiveRegion') === 'polite')

      if (!match) throw new Error('Missing live region')

      return match
    }

    expect(textOf(region())).toBe('')

    invoke(pressable(web, 'Copy'), 'onPress')

    expect(textOf(region())).toBe('Could not copy')
  })
})

describe('LumenPromptSuggestions', () => {
  const suggestions = (props: Partial<LumenPromptSuggestionsProps> = {}): ReactElement => (
    <LumenPromptSuggestions
      onSuggestionSelect={vi.fn()}
      suggestions={[
        { label: '  Summarize this thread  ', value: 'Summarize the thread in three bullets' },
        { label: '   ' },
        { label: 'Draft a reply' },
        { label: 'Draft a reply' }
      ]}
      {...props}
    />
  )

  it('renders normalized pills in a named group and hands the host the prompt value', () => {
    const onSuggestionSelect = vi.fn()
    const root = render(suggestions({ onSuggestionSelect }))

    expect(prop(first(root, 'View'), 'accessibilityLabel')).toBe('Suggested prompts')
    expect(buttonLabels(root)).toEqual(['Summarize this thread', 'Draft a reply', 'Draft a reply'])

    invoke(pressable(root, 'Summarize this thread'), 'onPress')
    invoke(pressable(root, 'Draft a reply'), 'onPress')

    expect(onSuggestionSelect.mock.calls).toEqual([['Summarize the thread in three bullets'], ['Draft a reply']])
  })

  it('renders nothing without suggestions or extra content', () => {
    expect(render(suggestions({ suggestions: [{ label: ' ' }] })).container.children).toEqual([])
    expect(all(render(suggestions({ children: createElement('Extra'), suggestions: [] })), 'Extra')).toHaveLength(1)
  })

  it('turns every pill off while disabled', () => {
    const onSuggestionSelect = vi.fn()
    const root = render(suggestions({ disabled: true, onSuggestionSelect }))

    for (const pill of all(root, 'Pressable')) {
      expect(isDisabled(pill)).toBe(true)

      invoke(pill, 'onPress')
    }

    expect(onSuggestionSelect).not.toHaveBeenCalled()
  })
})

describe('LumenToolActivity', () => {
  const tool = (props: Partial<LumenToolActivityProps> = {}): ReactElement => (
    <LumenToolActivity label="Search the web" statusLabel="Searching…" {...props}>
      3 sources found
    </LumenToolActivity>
  )

  it('starts collapsed and shows the status and details when opened', () => {
    const onOpenChange = vi.fn()
    const root = render(tool({ onOpenChange, status: 'running' }))
    const summary = pressable(root, 'Search the web')

    expect(prop(summary, 'accessibilityState')).toEqual({ expanded: false })
    expect(all(root, 'Text').map(textOf)).toEqual(['Search the web'])

    invoke(summary, 'onPress')

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(prop(pressable(root, 'Search the web'), 'accessibilityState')).toEqual({ expanded: true })
    expect(all(root, 'Text').map(textOf)).toEqual(['Search the web', 'Searching…', '3 sources found'])

    const indicator = all(root, 'View').find(node => styleOf(node).width === 32)

    if (!indicator) throw new Error('Missing indicator')

    expect(styleOf(indicator)).toMatchObject({ backgroundColor: theme.colors.surfaceStrong })
    expect(strokes(indicator)).toEqual([theme.colors.ink])
  })

  it('follows a controlling host', () => {
    const onOpenChange = vi.fn()
    const root = render(tool({ onOpenChange, open: false }))

    invoke(pressable(root, 'Search the web'), 'onPress')

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(prop(pressable(root, 'Search the web'), 'accessibilityState')).toEqual({ expanded: false })

    rerender(root, tool({ onOpenChange, open: true }))

    expect(prop(pressable(root, 'Search the web'), 'accessibilityState')).toEqual({ expanded: true })
  })

  it('announces status changes on every platform, even while collapsed', () => {
    const ios = render(tool())

    expect(native.announce).not.toHaveBeenCalled()

    rerender(ios, tool({ status: 'success', statusLabel: 'Found 3 sources' }))

    expect(native.announce).toHaveBeenCalledWith('Found 3 sources', { queue: true })

    native.platform.OS = 'android'

    const android = render(tool())

    expect(native.announceAndroid).not.toHaveBeenCalled()

    rerender(android, tool({ status: 'success', statusLabel: 'Found 3 sources' }))

    expect(native.announceAndroid).toHaveBeenCalledWith('Found 3 sources')

    native.platform.OS = 'web'

    const web = render(tool())

    expect(liveRegionText(web)).toBe('')

    rerender(web, tool({ status: 'error', statusLabel: 'Search failed' }))

    expect(prop(pressable(web, 'Search the web'), 'accessibilityState')).toEqual({ expanded: false })
    expect(liveRegionText(web)).toBe('Search failed')
  })

  it('keeps the visible status out of live regions', () => {
    const root = render(tool({ defaultOpen: true, statusLabel: 'Searching…' }))
    const status = all(root, 'Text').find(node => textOf(node) === 'Searching…')

    if (!status) throw new Error('Missing status')

    expect(prop(status, 'accessibilityLiveRegion')).toBeUndefined()
  })
})

describe('LumenApprovalCard', () => {
  const card = (props: Partial<LumenApprovalCardProps> = {}): ReactElement => (
    <LumenApprovalCard
      label="Send the report?"
      onResponse={vi.fn()}
      requestId="request-1"
      statusLabel="Waiting for approval"
      {...props}
    >
      The agent will email the weekly report to 4 people.
    </LumenApprovalCard>
  )

  it('names the card and requests a decision while pending', () => {
    const onResponse = vi.fn()
    const root = render(card({ onResponse }))
    const container = first(root, 'View')

    expect(prop(container, 'role')).toBe('group')
    expect(prop(container, 'accessibilityLabel')).toBe('Send the report?')
    expect(all(root, 'Text').map(textOf).slice(0, 3)).toEqual([
      'Send the report?',
      'The agent will email the weekly report to 4 people.',
      'Waiting for approval'
    ])

    invoke(pressable(root, 'Approve'), 'onPress')
    invoke(pressable(root, 'Reject'), 'onPress')

    expect(onResponse.mock.calls).toEqual([
      ['request-1', 'approve'],
      ['request-1', 'reject']
    ])
  })

  it('turns both decisions off once decided, while disabled, or without a request ID', () => {
    const onResponse = vi.fn()

    const blocked: Partial<LumenApprovalCardProps>[] = [
      { status: 'approved' },
      { status: 'rejected' },
      { disabled: true },
      { requestId: '' }
    ]

    for (const props of blocked) {
      const root = render(card({ onResponse, ...props }))

      for (const label of ['Approve', 'Reject']) {
        expect(isDisabled(pressable(root, label))).toBe(true)

        invoke(pressable(root, label), 'onPress')
      }
    }

    expect(onResponse).not.toHaveBeenCalled()
  })

  it('announces the status label politely when it changes', () => {
    const root = render(card())

    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, card({ status: 'approved', statusLabel: 'Approved' }))

    expect(native.announce).toHaveBeenCalledWith('Approved', { queue: true })

    native.platform.OS = 'web'

    const web = render(card())

    expect(liveRegionText(web)).toBe('')

    rerender(web, card({ status: 'rejected', statusLabel: 'Rejected' }))

    expect(liveRegionText(web)).toBe('Rejected')
  })
})

describe('LumenSourceCitation', () => {
  it('opens a safe destination as a link with a 44pt touch target', () => {
    const root = render(<LumenSourceCitation href="https://lumen.santi020k.com/docs" label="Lumen docs" />)
    const link = pressable(root, 'Lumen docs')

    expect(prop(link, 'accessibilityRole')).toBe('link')
    expect(prop(link, 'hitSlop')).toEqual({ bottom: 11, left: 0, right: 0, top: 11 })
    expect(styleOf(link)).toMatchObject({ backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radii.full })

    invoke(link, 'onPressIn')

    expect(styleOf(pressable(root, 'Lumen docs'))).toMatchObject({ backgroundColor: theme.colors.surfaceStrong })

    invoke(pressable(root, 'Lumen docs'), 'onPress')

    expect(native.openURL).toHaveBeenCalledWith('https://lumen.santi020k.com/docs')
  })

  it('lets the host route the link instead', () => {
    const onOpen = vi.fn()
    const root = render(<LumenSourceCitation href="https://example.com/a" label="Example" onOpen={onOpen} />)

    invoke(pressable(root, 'Example'), 'onPress')

    expect(onOpen).toHaveBeenCalledWith('https://example.com/a')
    expect(native.openURL).not.toHaveBeenCalled()
  })

  it('renders an inert chip without a link role for unsafe or missing destinations', () => {
    for (const href of ['javascript:alert(1)', '/local/path', 'https://user:secret@example.com', undefined]) {
      const root = render(<LumenSourceCitation href={href ?? ''} label="Untrusted" />)

      expect(all(root, 'Pressable')).toHaveLength(0)
      expect(root.container.queryAll(node => prop(node, 'accessibilityRole') === 'link')).toHaveLength(0)
      expect(all(root, 'Text').map(textOf)).toEqual(['Untrusted'])
    }

    expect(all(render(<LumenSourceCitation label="No link" />), 'Pressable')).toHaveLength(0)
  })
})
