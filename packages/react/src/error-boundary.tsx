'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'

import { ErrorState } from './components.js'
import { Button } from './editorial-controls.js'

export interface ErrorBoundaryFallbackProps {
  /** The thrown value. Sanitize it before showing any part of it to people. */
  error: unknown
  /** Clears the caught error and renders the children again. */
  reset: () => void
}

export type ErrorBoundaryFallback = ReactNode | ((props: ErrorBoundaryFallbackProps) => ReactNode)

export interface ErrorBoundaryProps {
  children?: ReactNode
  /** Default fallback description. */
  description?: string
  /** Replaces the default ErrorState fallback. A function receives the error and a reset callback. */
  fallback?: ErrorBoundaryFallback
  /** Records diagnostics through the application's own reporting. */
  onError?: (error: unknown, info: ErrorInfo) => void
  /** Runs after the boundary resets from its retry action or a resetKeys change. */
  onReset?: () => void
  /** Resets a caught error when any entry changes, compared with Object.is. */
  resetKeys?: readonly unknown[]
  /** Default fallback retry button label. */
  retryLabel?: string
  /** Default fallback heading. */
  title?: string
}

interface ErrorBoundaryState {
  error: unknown
  hasError: boolean
}

const emptyResetKeys: readonly unknown[] = []

const haveResetKeysChanged = (previous: readonly unknown[], next: readonly unknown[]): boolean => (
  previous.length !== next.length || previous.some((key, index) => !Object.is(key, next[index]))
)

/**
 * React adapter utility that catches render errors in its children and shows a Lumen ErrorState.
 * The default fallback never renders the thrown message or stack; report it through `onError`.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: undefined, hasError: false }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error, hasError: true }
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    this.props.onError?.(error, info)
  }

  override componentDidUpdate(previousProps: ErrorBoundaryProps, previousState: ErrorBoundaryState): void {
    // Only an error caught before this update resets, so keys changing in the failing render cannot loop.
    if (!this.state.hasError || !previousState.hasError) return

    const previousKeys = previousProps.resetKeys ?? emptyResetKeys
    const nextKeys = this.props.resetKeys ?? emptyResetKeys

    if (haveResetKeysChanged(previousKeys, nextKeys)) this.reset()
  }

  reset = (): void => {
    this.setState({ error: undefined, hasError: false })

    this.props.onReset?.()
  }

  override render(): ReactNode {
    const { children, description, fallback, retryLabel, title } = this.props

    if (!this.state.hasError) return children

    if (typeof fallback === 'function') return fallback({ error: this.state.error, reset: this.reset })

    if (fallback !== undefined) return fallback

    return (
      <ErrorState
        actions={<Button onClick={this.reset}>{retryLabel ?? 'Try again'}</Button>}
        announce="polite"
        description={description ?? 'This section could not be displayed. Try again in a moment.'}
        title={title ?? 'Something went wrong'}
      />
    )
  }
}
