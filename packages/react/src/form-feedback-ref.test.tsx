// @vitest-environment jsdom
import { act, createRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Alert, ErrorSummary, FieldError } from './components.js'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const render = (node: ReactNode) => {
  act(() => {
    root.render(node)
  })
}

test('ErrorSummary passes its ref to the summary section so a failed submit can focus it', () => {
  const ref = createRef<HTMLElement>()
  render(<ErrorSummary errors={{ email: 'Enter an email address.' }} id="signup-errors" ref={ref} />)
  const section = container.querySelector('section[data-ui-error-summary]')

  expect(section).not.toBeNull()
  expect(ref.current).toBe(section)
  expect(ref.current?.id).toBe('signup-errors')

  act(() => {
    ref.current?.focus()
  })

  expect(document.activeElement).toBe(section)
})

test('ErrorSummary keeps its ref while it has no errors to show', () => {
  const ref = createRef<HTMLElement>()
  render(<ErrorSummary ref={ref} />)

  expect(ref.current).toBe(container.querySelector('section[data-ui-error-summary]'))
  expect(ref.current?.hidden).toBe(true)
})

test('FieldError and Alert pass their refs to their root elements', () => {
  const errorRef = createRef<HTMLParagraphElement>()
  const alertRef = createRef<HTMLElement>()
  render(
    <>
      <FieldError message="Enter an email address." ref={errorRef} />
      <Alert ref={alertRef} variant="destructive">
        The form could not be sent.
      </Alert>
    </>
  )

  expect(errorRef.current).toBe(container.querySelector('p[data-ui-field-error]'))
  expect(errorRef.current?.textContent).toBe('Enter an email address.')
  expect(alertRef.current).toBe(container.querySelector('aside.ui-alert'))
})
