'use client'

import {
  addLumenDescribedBy,
  getLumenCharacterCountAnnouncement,
  getLumenCharacterCountLiveText,
  getLumenCharacterCountSnapshot,
  type LumenCharacterCountControl,
  type LumenCharacterCountSnapshot,
  type LumenCharacterCountTemplate,
  removeLumenDescribedBy,
  resolveLumenCharacterCountConfig,
  resolveLumenCharacterCountControl
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, useEffect, useId, useMemo, useRef, useState } from 'react'

export interface CharacterCountProps extends Omit<ComponentPropsWithRef<'p'>, 'children'> {
  /** Remaining counts that announce politely while typing. Defaults to `[20, 10, 0]`. */
  announceAt?: readonly number[]
  /** ID of the paired input or textarea. Defaults to the control of the enclosing Field. */
  controlId?: string
  locale?: string
  /** Maximum user-perceived characters. Input is never truncated; validate the limit in the form. */
  max: number
  /** `{count}` template, or one template per plural category. */
  overLabel?: LumenCharacterCountTemplate
  remainingLabel?: LumenCharacterCountTemplate
  /**
   * The control's current value. Pass it for controlled inputs and server rendering; without it the
   * counter reads the control's DOM value after mount and on every input.
   */
  value?: string
}

/**
 * Shows the characters left for an input or textarea, linked through `aria-describedby`. It
 * announces politely only at thresholds and when crossing the limit, and never truncates input.
 */
export const CharacterCount = ({
  announceAt,
  className,
  controlId,
  locale,
  max,
  overLabel,
  remainingLabel,
  value: valueProp,
  ...props
}: CharacterCountProps) => {
  const valueId = `${useId()}-value`
  const valueRef = useRef<HTMLSpanElement | null>(null)
  const announcedRef = useRef<LumenCharacterCountSnapshot | undefined>(undefined)
  const composingRef = useRef(false)
  const controlRef = useRef<LumenCharacterCountControl | null>(null)
  const [domValue, setDomValue] = useState('')
  const [composition, setComposition] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const thresholdKey = announceAt?.join(' ')
  const remainingKey = typeof remainingLabel === 'object' ? JSON.stringify(remainingLabel) : remainingLabel
  const overKey = typeof overLabel === 'object' ? JSON.stringify(overLabel) : overLabel

  const config = useMemo(
    () =>
      resolveLumenCharacterCountConfig({
        announceAt: thresholdKey,
        locale,
        max,
        overLabel: overKey,
        remainingLabel: remainingKey
      }),
    [locale, max, overKey, remainingKey, thresholdKey]
  )

  const snapshot = getLumenCharacterCountSnapshot(config, valueProp ?? domValue)

  useEffect(() => {
    const owner = valueRef.current

    if (!owner) return

    const next = resolveLumenCharacterCountControl(owner, controlId)

    controlRef.current = next

    if (!next) return

    let resetTimer: ReturnType<typeof setTimeout> | undefined

    const read = (): void => {
      setDomValue(next.value)
    }

    const onCompositionStart = (): void => {
      composingRef.current = true
    }

    const onCompositionEnd = (): void => {
      composingRef.current = false

      read()

      setComposition(current => current + 1)
    }

    const onReset = (event: Event): void => {
      // A reset event fires before the browser restores default values.
      if (event.target !== next.form) return

      clearTimeout(resetTimer)

      resetTimer = setTimeout(read, 0)
    }

    read()

    next.addEventListener('input', read)

    next.addEventListener('change', read)

    next.addEventListener('compositionstart', onCompositionStart)

    next.addEventListener('compositionend', onCompositionEnd)

    next.ownerDocument.addEventListener('reset', onReset, true)

    return () => {
      clearTimeout(resetTimer)

      controlRef.current = null

      next.removeEventListener('input', read)

      next.removeEventListener('change', read)

      next.removeEventListener('compositionstart', onCompositionStart)

      next.removeEventListener('compositionend', onCompositionEnd)

      next.ownerDocument.removeEventListener('reset', onReset, true)

      removeLumenDescribedBy(next, valueId)

      delete next.dataset.uiCharacterCountOver
    }
  }, [controlId, valueId])

  // Re-link after every count change: a React-owned control can rewrite its own aria-describedby.
  // biome-ignore lint/correctness/useExhaustiveDependencies: control, value and count changes re-render the control, which can drop the link.
  useEffect(() => {
    const control = controlRef.current

    if (!control) return

    addLumenDescribedBy(control, valueId)

    if (snapshot.state === 'over') control.dataset.uiCharacterCountOver = 'true'
    else delete control.dataset.uiCharacterCountOver
  }, [controlId, domValue, snapshot.state, snapshot.count, valueId])

  // biome-ignore lint/correctness/useExhaustiveDependencies: composition is a trigger; the count is announced again once composition ends.
  useEffect(() => {
    if (composingRef.current) return

    const message = getLumenCharacterCountAnnouncement(config, announcedRef.current, snapshot)

    announcedRef.current = snapshot

    if (message !== undefined) setAnnouncement(current => getLumenCharacterCountLiveText(current, message))
  }, [config, snapshot, composition])

  return (
    <p
      className={composeClassName('ui-character-count', className)}
      data-slot="character-count"
      data-state={snapshot.state}
      data-ui-character-count
      data-ui-owner="react"
      {...props}
    >
      <span className="ui-character-count__value" data-slot="character-count-value" id={valueId} ref={valueRef}>
        {snapshot.text}
      </span>
      <span aria-atomic="true" aria-live="polite" className="ui-sr-only" data-slot="character-count-announcer">
        {announcement}
      </span>
    </p>
  )
}
