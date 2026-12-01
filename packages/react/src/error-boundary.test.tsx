// @vitest-environment jsdom
import { act, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { ErrorBoundary, type ErrorBoundaryFallbackProps } from './index.js'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

const failure = { shouldThrow: true }

const Unstable = (): ReactNode => {
  if (failure.shouldThrow) throw new Error('Database password leaked at /srv/app.ts:42')

  return <p>Recovered content</p>
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  // React reports caught render errors to the console; keep the test output focused.
  vi.spyOn(console, 'error').mockImplementation(() => undefined)

  failure.shouldThrow = true

  container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  container.remove()

  vi.restoreAllMocks()

  vi.unstubAllGlobals()
})

const render = (node: ReactNode): void => {
  act(() => {
    root.render(node)
  })
}

const getButton = (name: string): HTMLButtonElement => {
  const button = [...container.querySelectorAll('button')].find(item => item.textContent === name)

  if (!button) throw new Error(`Missing ${name} button`)

  return button
}

const click = (element: Element): void => {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

test('renders children when nothing throws', () => {
  failure.shouldThrow = false

  render(
    <ErrorBoundary>
      <Unstable />
    </ErrorBoundary>
  )

  expect(container.textContent).toBe('Recovered content')

  expect(container.querySelector('[data-ui-error-state]')).toBeNull()
})

test('shows a safe default ErrorState without the thrown message or stack', () => {
  render(
    <ErrorBoundary>
      <Unstable />
    </ErrorBoundary>
  )

  const fallback = container.querySelector('[data-ui-error-state]')

  expect(fallback).not.toBeNull()

  expect(fallback?.getAttribute('role')).toBe('status')

  expect(container.textContent).toContain('Something went wrong')

  expect(container.textContent).not.toContain('password')

  expect(container.textContent).not.toContain('app.ts')

  expect(getButton('Try again').type).toBe('button')
})

test('localizes the default fallback copy', () => {
  render(
    <ErrorBoundary description="Reload to continue." retryLabel="Reload" title="Section unavailable">
      <Unstable />
    </ErrorBoundary>
  )

  expect(container.textContent).toContain('Section unavailable')

  expect(container.textContent).toContain('Reload to continue.')

  expect(getButton('Reload')).toBeInstanceOf(HTMLButtonElement)
})

test('retry resets the boundary and calls onReset', () => {
  const onReset = vi.fn()

  render(
    <ErrorBoundary onReset={onReset}>
      <Unstable />
    </ErrorBoundary>
  )

  failure.shouldThrow = false

  click(getButton('Try again'))

  expect(onReset).toHaveBeenCalledTimes(1)

  expect(container.textContent).toBe('Recovered content')
})

test('retry shows the fallback again when the children still throw', () => {
  render(
    <ErrorBoundary>
      <Unstable />
    </ErrorBoundary>
  )

  click(getButton('Try again'))

  expect(container.querySelector('[data-ui-error-state]')).not.toBeNull()
})

test('calls onError with the thrown value and component stack', () => {
  const errors: { error: unknown; info: ErrorInfo }[] = []

  render(
    <ErrorBoundary onError={(error, info) => errors.push({ error, info })}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(errors).toHaveLength(1)

  expect(errors[0]?.error).toBeInstanceOf(Error)

  expect(typeof errors[0]?.info.componentStack).toBe('string')
})

test('renders a fallback node or a render function with error and reset', () => {
  render(
    <ErrorBoundary fallback={<p>Custom fallback</p>}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(container.textContent).toBe('Custom fallback')

  const received: unknown[] = []

  const renderFallback = ({ error, reset }: ErrorBoundaryFallbackProps): ReactNode => {
    received.push(error)

    return (
      <button onClick={reset} type="button">
        Reload section
      </button>
    )
  }

  render(
    <ErrorBoundary fallback={renderFallback} key="render-function">
      <Unstable />
    </ErrorBoundary>
  )

  expect(received.at(-1)).toBeInstanceOf(Error)

  failure.shouldThrow = false

  click(getButton('Reload section'))

  expect(container.textContent).toBe('Recovered content')
})

test('a null fallback renders nothing', () => {
  render(
    <ErrorBoundary fallback={null}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(container.innerHTML).toBe('')
})

test('resets automatically when resetKeys change and keeps the fallback while they match', () => {
  const onReset = vi.fn()

  render(
    <ErrorBoundary onReset={onReset} resetKeys={['projects', 1]}>
      <Unstable />
    </ErrorBoundary>
  )

  failure.shouldThrow = false

  render(
    <ErrorBoundary onReset={onReset} resetKeys={['projects', 1]}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(container.querySelector('[data-ui-error-state]')).not.toBeNull()

  expect(onReset).not.toHaveBeenCalled()

  render(
    <ErrorBoundary onReset={onReset} resetKeys={['projects', 2]}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(onReset).toHaveBeenCalledTimes(1)

  expect(container.textContent).toBe('Recovered content')
})

test('resets when the number of resetKeys changes', () => {
  render(
    <ErrorBoundary resetKeys={['projects']}>
      <Unstable />
    </ErrorBoundary>
  )

  failure.shouldThrow = false

  render(
    <ErrorBoundary resetKeys={['projects', 'archived']}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(container.textContent).toBe('Recovered content')
})

test('changing resetKeys in the render that throws does not loop', () => {
  const onReset = vi.fn()

  failure.shouldThrow = false

  render(
    <ErrorBoundary onReset={onReset} resetKeys={[1]}>
      <Unstable />
    </ErrorBoundary>
  )

  failure.shouldThrow = true

  render(
    <ErrorBoundary onReset={onReset} resetKeys={[2]}>
      <Unstable />
    </ErrorBoundary>
  )

  expect(onReset).not.toHaveBeenCalled()

  expect(container.querySelector('[data-ui-error-state]')).not.toBeNull()
})
