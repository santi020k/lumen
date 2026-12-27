'use client'

import {
  createLumenSecretValueMask,
  getLumenSecretValueCopyLabel,
  type LumenSecretValueLabels,
  type LumenSecretValueState,
  resolveLumenSecretValueAutoHide,
  resolveLumenSecretValueLabels
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

import { CopyButton } from './components.js'
import { Button } from './editorial-controls.js'
import { reportLumenError } from './report-error.js'
import { Spinner } from './server-components.js'
import { useDots } from './use-dots.js'

interface SecretValueBaseProps extends Omit<ComponentPropsWithoutRef<'div'>, 'aria-labelledby' | 'children' | 'role'> {
  /** Hides a revealed value after this many milliseconds. */
  autoHideAfter?: number
  /** Keeps a loaded value in memory after hiding so the next reveal skips `loadValue`. */
  cacheOnHide?: boolean
  /** Offers a copy action after reveal. */
  copy?: boolean
  /** Draws the mask as loose dots that clear when the value is revealed. */
  dots?: boolean
  label: string
  labels?: Partial<LumenSecretValueLabels>
  mask?: string
  maskLength?: number
  /** Receives load failures. Lumen never logs them because they may contain sensitive output. */
  onLoadError?: (error: unknown) => void
  onStateChange?: (state: LumenSecretValueState) => void
}

interface SecretValueLoadedProps {
  /** Called on reveal; the value is held only while revealed unless `cacheOnHide` is set. */
  loadValue: () => Promise<string>
  value?: never
}

interface SecretValueSuppliedProps {
  loadValue?: never
  /**
   * A value already available to the client. A value passed from a server-rendered page or a Server
   * Component is serialized into the page source and hydration payload; use `loadValue` for
   * sensitive values.
   */
  value: string
}

export type SecretValueProps = SecretValueBaseProps & (SecretValueLoadedProps | SecretValueSuppliedProps)

export const SecretValue = ({
  autoHideAfter,
  cacheOnHide = false,
  className,
  copy = true,
  dots = false,
  label,
  labels: labelOverrides,
  loadValue,
  mask,
  maskLength,
  onLoadError,
  onStateChange,
  value,
  ...props
}: SecretValueProps) => {
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const labelId = `${id}-label`
  const displayId = `${id}-display`
  const toggleLabelId = `${id}-toggle-label`
  const labels = useMemo(() => resolveLumenSecretValueLabels(labelOverrides), [labelOverrides])
  const [state, setState] = useState<LumenSecretValueState>('hidden')
  const [loaded, setLoaded] = useState<string | undefined>(undefined)
  const [status, setStatus] = useState('')
  const cacheRef = useRef<string | undefined>(undefined)
  const operationRef = useRef(0)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const copyRef = useRef<HTMLSpanElement>(null)
  const onStateChangeRef = useRef(onStateChange)
  const reportedStateRef = useRef<LumenSecretValueState>('hidden')
  const autoHide = resolveLumenSecretValueAutoHide(autoHideAfter)

  useEffect(() => {
    onStateChangeRef.current = onStateChange
  }, [onStateChange])

  useEffect(() => {
    if (reportedStateRef.current === state) return

    reportedStateRef.current = state

    onStateChangeRef.current?.(state)
  }, [state])

  const hide = useCallback(
    (automatic = false) => {
      operationRef.current += 1

      // Keep focus on a persistent control when the copy action disappears.
      const copyAction = copyRef.current

      if (copyAction?.contains(copyAction.ownerDocument.activeElement))
        toggleRef.current?.focus({ preventScroll: true })

      if (!cacheOnHide) cacheRef.current = undefined

      setLoaded(undefined)

      setStatus(automatic ? labels.hidden : '')

      setState('hidden')
    },
    [cacheOnHide, labels.hidden]
  )

  const reveal = useCallback(async () => {
    const current = ++operationRef.current

    setStatus('')

    if (value !== undefined) {
      setState('revealed')

      return
    }

    if (cacheRef.current !== undefined) {
      setLoaded(cacheRef.current)

      setState('revealed')

      return
    }

    setState('loading')

    setStatus(labels.loading)

    try {
      const next: unknown = await loadValue()

      if (current !== operationRef.current) return

      if (typeof next !== 'string') throw new TypeError('SecretValue loadValue must resolve to a string.')

      if (cacheOnHide) cacheRef.current = next

      setLoaded(next)

      setStatus('')

      setState('revealed')
    } catch (error) {
      if (current !== operationRef.current) return

      setStatus('')

      setState('error')

      onLoadError?.(error)
    }
  }, [cacheOnHide, labels.loading, loadValue, onLoadError, value])

  useEffect(() => {
    if (state !== 'revealed' || autoHide === undefined) return

    const timer = globalThis.setTimeout(() => {
      hide(true)
    }, autoHide)

    return () => {
      globalThis.clearTimeout(timer)
    }
  }, [autoHide, hide, state])

  useEffect(
    () => () => {
      // Invalidate in-flight loads and drop the cache on unmount.
      operationRef.current += 1

      cacheRef.current = undefined
    },
    []
  )

  useDots(rootRef, 'bindLumenSecretValueDots', dots)

  const revealed = state === 'revealed'
  const secret = revealed ? (value ?? loaded) : undefined
  const expanded = state !== 'hidden'

  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group of a value and its buttons, not a form fieldset.
    <div
      {...props}
      ref={rootRef}
      aria-busy={state === 'loading' ? true : undefined}
      aria-labelledby={labelId}
      className={composeClassName('ui-secret-value', className)}
      data-mask={dots ? 'dots' : undefined}
      data-slot="secret-value"
      data-state={state}
      data-ui-owner="react"
      data-ui-secret-value=""
      role="group"
    >
      <span className="ui-secret-value__label" data-slot="secret-value-label" id={labelId}>
        {label}
      </span>
      <span className="ui-secret-value__display" data-slot="secret-value-display" id={displayId}>
        <span aria-hidden="true" className="ui-secret-value__mask" data-slot="secret-value-mask" hidden={revealed}>
          {createLumenSecretValueMask({ mask, maskLength })}
        </span>
        <span className="ui-sr-only" data-slot="secret-value-hidden-text" hidden={revealed}>
          {labels.hidden}
        </span>
        <Spinner data-slot="secret-value-spinner" hidden={state !== 'loading'} />
        <span className="ui-secret-value__text" data-slot="secret-value-text" hidden={!revealed}>
          {secret}
        </span>
      </span>
      <span className="ui-secret-value__actions" data-slot="secret-value-actions">
        <Button
          aria-controls={displayId}
          aria-expanded={expanded}
          aria-labelledby={`${toggleLabelId} ${labelId}`}
          data-ui-secret-value-toggle=""
          onClick={event => {
            if (state !== 'hidden') {
              hide()

              return
            }

            const { ownerDocument } = event.currentTarget

            reveal().catch((error: unknown) => {
              reportLumenError(error, ownerDocument)
            })
          }}
          ref={toggleRef}
          size="sm"
          variant="outline"
        >
          <span data-slot="secret-value-toggle-label" id={toggleLabelId}>
            {expanded ? labels.hide : labels.show}
          </span>
        </Button>
        {copy && secret !== undefined && (
          <span data-slot="secret-value-copy" ref={copyRef}>
            <CopyButton
              copiedLabel={labels.copied}
              errorLabel={labels.copyError}
              label={getLumenSecretValueCopyLabel(labels, label)}
              size="sm"
              value={secret}
              variant="outline"
            >
              {labels.copy}
            </CopyButton>
          </span>
        )}
      </span>
      <span aria-atomic="true" aria-live="polite" className="ui-sr-only" data-slot="secret-value-status" role="status">
        {status}
      </span>
      <div className="ui-secret-value__error" data-slot="secret-value-error" hidden={state !== 'error'} role="alert">
        {state === 'error' && (
          <>
            <span data-slot="secret-value-error-message">{labels.error}</span>
            <Button
              data-ui-secret-value-retry=""
              onClick={event => {
                const { ownerDocument } = event.currentTarget

                toggleRef.current?.focus({ preventScroll: true })

                reveal().catch((error: unknown) => {
                  reportLumenError(error, ownerDocument)
                })
              }}
              size="sm"
              variant="outline"
            >
              {labels.retry}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
