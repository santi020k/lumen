import {
  getLumenCharacterCountAnnouncement,
  type LumenCharacterCountConfig,
  type LumenCharacterCountSnapshot
} from '@santi020k/lumen-core/character-count'
import { lumenSelectionBarAnnounceDelay, resolveLumenSelectionAnnouncement } from '@santi020k/lumen-core/selection-bar'
import { useEffect, useRef, useState } from 'react'

import { useLumenAiAnnouncement } from './ai-hooks.js'
import { resolveLumenRepeatedAnnouncement } from './workflow-recipes.js'

export interface LumenControllableOpen {
  open: boolean
  setOpen: (open: boolean) => void
}

/** Controlled `open` with an uncontrolled `defaultOpen` fallback; every request reaches `onOpenChange`. */
export const useLumenControllableOpen = (
  open: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange: ((open: boolean) => void) | undefined
): LumenControllableOpen => {
  const [internal, setInternal] = useState(defaultOpen)

  return {
    open: open ?? internal,
    setOpen: next => {
      if (open === undefined) setInternal(next)

      onOpenChange?.(next)
    }
  }
}

interface CharacterCountTracking {
  message: string
  snapshot: LumenCharacterCountSnapshot
}

const isSameCharacterCount = (first: LumenCharacterCountSnapshot, second: LumenCharacterCountSnapshot): boolean =>
  first.count === second.count && first.max === second.max && first.text === second.text

/**
 * Announces a character count politely when typing crosses a threshold or enters or leaves the over-limit
 * state, using the web counter's rules. The first render, deletions within the limit, and a changed `max`
 * stay silent. Returns the message for `LumenAiLiveRegion` on the web.
 */
export const useLumenCharacterCountAnnouncement = (
  config: LumenCharacterCountConfig,
  snapshot: LumenCharacterCountSnapshot
): string => {
  const [tracking, setTracking] = useState<CharacterCountTracking>({ message: '', snapshot })

  // Compare against the previous render's snapshot; a changed limit becomes the new silent baseline.
  if (!isSameCharacterCount(tracking.snapshot, snapshot)) {
    const message = getLumenCharacterCountAnnouncement(config, tracking.snapshot, snapshot)

    setTracking({
      message: message === undefined ? tracking.message : resolveLumenRepeatedAnnouncement(tracking.message, message),
      snapshot
    })
  }

  useLumenAiAnnouncement(tracking.message)

  return tracking.message
}

/**
 * Announces SelectionBar count changes politely: never on mount, at most one message per `delay`, and the
 * latest count always wins. Dropping to 0 announces `clearedLabel`. Returns the message for
 * `LumenAiLiveRegion` on the web.
 */
export const useLumenSelectionAnnouncement = (
  count: number,
  countText: string,
  clearedLabel: string,
  delay: number = lumenSelectionBarAnnounceDelay
): string => {
  const [message, setMessage] = useState('')
  const previous = useRef(count)
  const pending = useRef<string | undefined>(undefined)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const wait = Number.isFinite(delay) && delay >= 0 ? delay : lumenSelectionBarAnnounceDelay

  useEffect(() => {
    if (previous.current === count) return

    const next = resolveLumenSelectionAnnouncement(previous.current, count, countText, clearedLabel)

    previous.current = count

    if (next === undefined) return

    pending.current = next

    timer.current ??= setTimeout(() => {
      timer.current = undefined

      const latest = pending.current

      pending.current = undefined

      if (latest !== undefined) setMessage(current => resolveLumenRepeatedAnnouncement(current, latest))
    }, wait)
  }, [clearedLabel, count, countText, wait])

  useEffect(
    () => () => {
      if (timer.current !== undefined) clearTimeout(timer.current)

      timer.current = undefined

      pending.current = undefined
    },
    []
  )

  useLumenAiAnnouncement(message)

  return message
}
