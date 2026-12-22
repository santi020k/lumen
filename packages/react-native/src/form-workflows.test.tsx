import { act, createElement, type ReactElement } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenDialogForm, LumenInlineEdit, LumenSearchDialog } from './form-workflows.js'
import { LumenText } from './foundation-primitives.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const host =
  (name: string) =>
  (props: Record<string, unknown>): ReactElement =>
    createElement(name, props)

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
