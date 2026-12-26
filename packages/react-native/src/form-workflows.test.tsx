import { act, createElement, type ReactElement, type Ref } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenDialogForm, LumenInlineEdit, LumenSearchDialog } from './form-workflows.js'
import { LumenText } from './foundation-primitives.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const host =
  (name: string) =>
  (props: Record<string, unknown>): ReactElement =>
    createElement(name, props)

const native = vi.hoisted(() => ({
  scrollToOffset: vi.fn(),
  window: { fontScale: 1, height: 900, scale: 2, width: 390 }
}))

interface MockListProps extends Record<string, unknown> {
  data: readonly unknown[]
  keyExtractor: (item: unknown) => string
  ListHeaderComponent?: ReactElement | null
  ref?: Ref<{ scrollToOffset: (options: { animated: boolean; offset: number }) => void }>
  renderItem: (info: { index: number; item: unknown }) => ReactElement
}

vi.mock('react-native', async () => {
  const { createElement: create, Fragment, useImperativeHandle } = await import('react')

  // Renders every row, so tests can read the header and the rows the virtualized list would draw.
  const FlatList = ({ data, keyExtractor, ListHeaderComponent, ref, renderItem, ...props }: MockListProps) => {
    useImperativeHandle(ref, () => ({ scrollToOffset: native.scrollToOffset }))

    return create(
      'List',
      props,
      ListHeaderComponent ?? null,
      ...data.map((item, index) => create(Fragment, { key: keyExtractor(item) }, renderItem({ index, item })))
    )
  }

  return {
    FlatList,
    useWindowDimensions: () => native.window,
    View: (props: Record<string, unknown>) => create('View', props)
  }
})
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme } = await import('./theme.js')
  const theme = createLumenTheme('light')

  return { useLumenTheme: () => theme }
})

vi.mock('./foundation-primitives.js', () => ({
  LumenButton: (props: Record<string, unknown>) => host('Button')(props),
  LumenText: (props: Record<string, unknown>) => host('Text')(props),
  LumenTextField: (props: Record<string, unknown>) => host('Input')(props)
}))
vi.mock('./form-components.js', () => ({
  LumenSearchField: (props: Record<string, unknown>) => host('Search')(props)
}))
vi.mock('./layout-primitives.js', () => ({
  LumenStack: (props: Record<string, unknown>) => host('Stack')(props)
}))
vi.mock('./overlay-components.js', () => ({
  LumenAdaptiveModal: (props: Record<string, unknown>) => host('Modal')(props),
  LumenSheet: (props: Record<string, unknown>) => host('Sheet')(props)
}))

let root: Root
const mount = (element: ReactElement) => {
  root = createRoot()
  act(() => {
    root.render(element)
  })
}
afterEach(() => {
  act(() => {
    root.unmount()
  })
  native.scrollToOffset.mockClear()
  native.window = { fontScale: 1, height: 900, scale: 2, width: 390 }
})
const read = (node: TestInstance, key: string): unknown => (node.props as Record<string, unknown>)[key]
const find = (type: string) => {
  const match = root.container.queryAll(node => node.type === type)[0]
  if (!match) throw new Error(`Missing ${type}`)
  return match
}
const invoke = async (type: string, key: string, ...args: unknown[]) => {
  const callback = read(find(type), key)
  if (typeof callback !== 'function') throw new Error(`Missing ${key}`)
  await act(async () => {
    Reflect.apply(callback, undefined, args)
    await Promise.resolve()
  })
}

test('pending forms block repeat submission and pass the modal dismissal guard', async () => {
  const submit = vi.fn()
  mount(
    <LumenDialogForm title="Name" locale="es-CO" visible pending onDismiss={vi.fn()} onSubmit={submit}>
      <LumenText>Ada</LumenText>
    </LumenDialogForm>
  )
  expect(read(find('Modal'), 'confirmLoading')).toBe(true)
  expect(read(find('Modal'), 'confirmLabel')).toBe('Guardar')
  await invoke('Modal', 'onConfirm')
  expect(submit).not.toHaveBeenCalled()
})

test('a rejected edit retains the draft, and closing discards it', async () => {
  const props = { label: 'Name', onEditingChange: vi.fn(), onSave: vi.fn(), value: 'Ada' }
  mount(<LumenInlineEdit {...props} editing />)
  await invoke('Input', 'onChangeText', 'Bea')
  await invoke('Input', 'onSubmitEditing')
  expect(props.onSave).toHaveBeenCalledWith('Bea')
  act(() => {
    root.render(<LumenInlineEdit {...props} error="In use" editing />)
  })
  expect(read(find('Input'), 'value')).toBe('Bea')
  act(() => {
    root.render(<LumenInlineEdit {...props} editing={false} />)
  })
  act(() => {
    root.render(<LumenInlineEdit {...props} editing />)
  })
  expect(read(find('Input'), 'value')).toBe('Ada')
})

test('search cancels stale requests, retries failures and passes the ranked result through', async () => {
  interface Match {
    id: string
    label: string
  }
  let complete: (items: Match[]) => void = () => undefined
  const first = new Promise<Match[]>(resolve => {
    complete = resolve
  })
  const signals: AbortSignal[] = []
  const result = { id: 'Ranked', label: '  ' }
  const provider = vi.fn((query: string, signal: AbortSignal) => {
    signals.push(signal)
    if (query === 'old') return first
    if (signals.length === 2) return Promise.reject(new Error('Offline'))
    return Promise.resolve([result])
  })
  const props = { provider, title: 'Find', onDismiss: vi.fn(), onSelect: vi.fn() }
  mount(<LumenSearchDialog {...props} visible />)
  expect(provider).not.toHaveBeenCalled()
  await invoke('Search', 'onChangeText', 'old')
  await invoke('Search', 'onChangeText', 'new')
  expect(signals[0]?.aborted).toBe(true)
  expect(read(find('Button'), 'children')).toBe('Retry')
  await invoke('Button', 'onPress')
  await act(async () => {
    complete([{ id: '1', label: 'Stale' }])
    await first
  })
  expect(read(find('Button'), 'accessibilityLabel')).toBe('Ranked')
  await invoke('Button', 'onPress')
  expect(props.onSelect).toHaveBeenCalledWith(result)
  act(() => {
    root.render(<LumenSearchDialog {...props} visible={false} />)
  })
  expect(signals[2]?.aborted).toBe(true)
})

test('replacing the provider hides previous matches for an unchanged query', async () => {
  const props = { title: 'Find', onDismiss: vi.fn(), onSelect: vi.fn() }
  const provider = () => Promise.resolve([{ id: 'first', label: 'First account' }])
  mount(<LumenSearchDialog {...props} provider={provider} visible />)
  await invoke('Search', 'onChangeText', 'item')
  expect(read(find('Button'), 'children')).toBe('First account')
  const pending = () => new Promise<never>(() => undefined)
  act(() => {
    root.render(<LumenSearchDialog {...props} provider={pending} visible />)
  })
  expect(root.container.queryAll(node => node.type === 'Button')).toHaveLength(0)
  expect(read(find('Text'), 'children')).toBe('Searching')
})

test('returning to an earlier query waits for its fresh answer and scrolls the list to the top', async () => {
  const pending = new Map<string, (items: { id: string; label: string }[]) => void>()
  const signals: AbortSignal[] = []
  const provider = vi.fn(
    (query: string, signal: AbortSignal) =>
      new Promise<{ id: string; label: string }[]>(resolve => {
        signals.push(signal)
        pending.set(query, resolve)
      })
  )
  const resolve = async (query: string, label: string) => {
    await act(async () => {
      pending.get(query)?.([{ id: label, label }])
      await Promise.resolve()
    })
  }
  mount(<LumenSearchDialog provider={provider} title="Find" onDismiss={vi.fn()} onSelect={vi.fn()} visible />)
  await invoke('Search', 'onChangeText', 'a')
  await resolve('a', 'Alpha')
  expect(read(find('Button'), 'children')).toBe('Alpha')
  await invoke('Search', 'onChangeText', 'b')
  await invoke('Search', 'onChangeText', 'a')
  expect(signals[1]?.aborted).toBe(true)
  expect(provider).toHaveBeenCalledTimes(3)
  expect(root.container.queryAll(node => node.type === 'Button')).toHaveLength(0)
  expect(read(find('Text'), 'children')).toBe('Searching')
  expect(native.scrollToOffset).toHaveBeenCalledWith({ animated: false, offset: 0 })
  await resolve('a', 'Alpha again')
  expect(read(find('Button'), 'children')).toBe('Alpha again')
})

test('search renders one virtualized list inside a non-scrolling sheet, with details and disabled rows', async () => {
  const onSelect = vi.fn()
  const items = [
    { detail: 'Engineer', id: 'ada', label: 'Ada' },
    { disabled: true, id: 'bea', label: 'Bea' }
  ]
  mount(
    <LumenSearchDialog
      provider={() => Promise.resolve(items)}
      title="Find"
      onDismiss={vi.fn()}
      onSelect={onSelect}
      visible
    />
  )
  expect(read(find('Sheet'), 'scrollable')).toBe(false)
  const list = find('List')
  expect(read(list, 'accessibilityRole')).toBe('list')
  expect(read(list, 'keyboardShouldPersistTaps')).toBe('handled')
  expect(read(list, 'removeClippedSubviews')).toBe(false)
  // Regular windows keep the field above the list.
  expect(list.queryAll(node => node.type === 'Search')).toHaveLength(0)
  await invoke('Search', 'onChangeText', 'a')
  const rows = root.container.queryAll(node => node.type === 'Button')
  const [ada, bea] = rows
  if (!ada || !bea) throw new Error('Missing rows')
  expect(read(ada, 'accessibilityLabel')).toBe('Ada, Engineer')
  expect(ada.queryAll(node => node.type === 'Text' && read(node, 'children') === 'Engineer')).toHaveLength(1)
  expect(read(bea, 'disabled')).toBe(true)
  const press = read(bea, 'onPress')
  if (typeof press !== 'function') throw new Error('Missing onPress')
  act(() => {
    Reflect.apply(press, undefined, [])
  })
  expect(onSelect).not.toHaveBeenCalled()
})

test('rotating to a short window moves the field into the list header and keeps the query', async () => {
  const provider = vi.fn(() => Promise.resolve([{ id: 'ada', label: 'Ada' }]))
  const props = { provider, title: 'Find', onDismiss: vi.fn(), onSelect: vi.fn() }
  mount(<LumenSearchDialog {...props} visible />)
  await invoke('Search', 'onChangeText', 'ad')
  native.window = { fontScale: 1, height: 390, scale: 2, width: 844 }
  await act(async () => {
    root.render(<LumenSearchDialog {...props} visible />)
    await Promise.resolve()
  })
  expect(find('List').queryAll(node => node.type === 'Search')).toHaveLength(1)
  expect(read(find('Search'), 'value')).toBe('ad')
  expect(read(find('Button'), 'children')).toBe('Ada')
  expect(provider).toHaveBeenCalledTimes(1)
  native.window = { fontScale: 2, height: 900, scale: 2, width: 390 }
  act(() => {
    root.render(<LumenSearchDialog {...props} visible />)
  })
  expect(find('List').queryAll(node => node.type === 'Search')).toHaveLength(1)
  native.window = { fontScale: 1, height: 900, scale: 2, width: 390 }
  act(() => {
    root.render(<LumenSearchDialog {...props} visible />)
  })
  expect(find('List').queryAll(node => node.type === 'Search')).toHaveLength(0)
  expect(read(find('Search'), 'value')).toBe('ad')
})
