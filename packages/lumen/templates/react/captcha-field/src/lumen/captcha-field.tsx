'use client'

import { Button, Field, FieldError, Label, Spinner } from '@santi020k/lumen-react'
import { useEffect, useId, useRef, useState } from 'react'

export type CaptchaFieldStatus = 'expired' | 'failed' | 'loading' | 'ready' | 'verified'

export interface CaptchaCallbacks {
  /** The widget failed or the network blocked it. */
  onError: () => void
  /** The token expired; the person must complete the check again. */
  onExpire: () => void
  /** The widget rendered and waits for the person, or verifies on its own. */
  onReady: () => void
  onVerify: (token: string) => void
}

export interface CaptchaFieldLabels {
  expired: string
  failed: string
  loading: string
  retry: string
  verified: string
}

export interface CaptchaFieldRecipeProps {
  /** Validation message from the form, for example when the check was not completed. */
  error?: string | undefined
  id: string
  label: string
  labels: CaptchaFieldLabels
  /**
   * Reserved height so the widget does not shift the layout while it loads. Turnstile's normal and
   * flexible sizes are 65px tall; compact is 140px.
   */
  minBlockSize?: string
  /**
   * Renders the vendor widget into `container` and returns its cleanup. Load the vendor script here;
   * reject or throw when it cannot load. Lumen never loads a captcha script itself. It runs once per
   * attempt: a new function on re-render, such as an inline arrow, does not remount the widget.
   */
  mount: (container: HTMLElement, callbacks: CaptchaCallbacks) => (() => void) | Promise<() => void>
  /** Hidden input name that carries the token. Verify it on the server, never only in the browser. */
  name?: string
  onTokenChange?: (token: string | undefined) => void
}

/**
 * A labelled slot for any captcha widget with reserved space, polite status text, retry, and a
 * FieldError. The vendor widget names its own controls; this field groups and describes them.
 */
export const CaptchaFieldRecipe = ({
  error,
  id,
  label,
  labels,
  minBlockSize = '65px',
  mount,
  name = 'captcha-token',
  onTokenChange
}: CaptchaFieldRecipeProps) => {
  const labelId = `${id}-label`
  const statusId = `${id}-status`
  const errorId = `${id}-error`
  const slotId = useId()
  // The slot element is state, so a retry's fresh slot (a new `key`) remounts the widget in it.
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const tokenChangeRef = useRef(onTokenChange)
  // Held in a ref so an inline `mount` function does not tear down and remount the widget each render.
  const mountRef = useRef(mount)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<CaptchaFieldStatus>('loading')
  const [token, setToken] = useState('')

  useEffect(() => {
    tokenChangeRef.current = onTokenChange
  }, [onTokenChange])

  useEffect(() => {
    mountRef.current = mount
  }, [mount])

  useEffect(() => {
    const container = slot

    if (!container) return

    let active = true
    let cleanup: (() => void) | undefined

    const updateToken = (next: string): void => {
      setToken(next)

      tokenChangeRef.current?.(next || undefined)
    }

    const callbacks: CaptchaCallbacks = {
      onError: () => {
        if (!active) return

        updateToken('')

        setStatus('failed')
      },
      onExpire: () => {
        if (!active) return

        updateToken('')

        setStatus('expired')
      },
      onReady: () => {
        if (active) setStatus(current => (current === 'verified' ? current : 'ready'))
      },
      onVerify: next => {
        if (!active) return

        updateToken(next)

        setStatus('verified')
      }
    }

    // An async function also turns a mount that throws synchronously into the failed state.
    const start = async (): Promise<void> => {
      const dispose = await mountRef.current(container, callbacks)

      if (active) cleanup = dispose
      else dispose()
    }

    start().catch(() => {
      if (active) setStatus('failed')
    })

    return () => {
      active = false

      cleanup?.()

      container.replaceChildren()
    }
  }, [slot])

  const message = {
    expired: labels.expired,
    failed: labels.failed,
    loading: labels.loading,
    ready: '',
    verified: labels.verified
  }[status]

  return (
    <Field invalid={Boolean(error)}>
      <Label id={labelId}>{label}</Label>
      {/* A fieldset is a native group; its default border, padding and min-content width are reset. */}
      <fieldset
        aria-labelledby={labelId}
        aria-describedby={[statusId, error ? errorId : ''].filter(Boolean).join(' ')}
        aria-busy={status === 'loading'}
        data-captcha-status={status}
        style={{ border: 0, display: 'grid', gap: '0.5rem', margin: 0, minBlockSize, minInlineSize: 0, padding: 0 }}
      >
        <div key={`${slotId}-${attempt}`} ref={setSlot} data-captcha-slot />
        <p id={statusId} role="status" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          {status === 'loading' ? <Spinner aria-hidden="true" /> : null}
          {message}
        </p>
        {status === 'failed' || status === 'expired' ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              // Remounting the slot renders a fresh widget; the old token is no longer valid.
              setToken('')

              onTokenChange?.(undefined)

              setStatus('loading')

              setAttempt(current => current + 1)
            }}
          >
            {labels.retry}
          </Button>
        ) : null}
      </fieldset>
      <input type="hidden" name={name} value={token} />
      <FieldError id={errorId} message={error} />
    </Field>
  )
}
