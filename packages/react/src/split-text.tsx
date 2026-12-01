'use client'

import {
  composeClassName,
  type LumenMotionDuration,
  type LumenSplitTextBy,
  type LumenSplitTextTrigger,
  normalizeLumenSplitTextBy,
  normalizeLumenSplitTextCount,
  normalizeLumenSplitTextTrigger,
  splitLumenText
} from '@santi020k/lumen-core'
import { createLumenRevealController } from '@santi020k/lumen-core/reveal'
import { type CSSProperties, createElement, type HTMLAttributes, useEffect, useState } from 'react'

export type SplitTextElement = 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span'

export interface SplitTextProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  as?: SplitTextElement
  by?: LumenSplitTextBy
  duration?: LumenMotionDuration
  offset?: number
  stagger?: number
  text: string
  trigger?: LumenSplitTextTrigger
}

// JavaScript callers can omit or mistype `text`; render an empty label rather than "undefined".
const toSplitTextLabel = (value: unknown): string => {
  if (typeof value === 'string') return value

  return typeof value === 'number' ? String(value) : ''
}

const indexStyle = (index: number): CSSProperties & { '--ui-split-index': number } => ({ '--ui-split-index': index })

/** Splits text into masked spans; assistive technology reads one visually hidden copy. */
export const SplitText = ({
  as = 'span',
  by,
  className,
  duration = 'slow',
  offset,
  stagger,
  style,
  text,
  trigger,
  ...props
}: SplitTextProps) => {
  const [root, setRoot] = useState<HTMLElement | null>(null)
  const safeBy = normalizeLumenSplitTextBy(by)
  const safeTrigger = normalizeLumenSplitTextTrigger(trigger)
  const label = toSplitTextLabel(text)
  const { parts } = splitLumenText(label, { by: safeBy, offset })

  useEffect(() => {
    if (!root || safeTrigger !== 'visible') return

    return createLumenRevealController(root, {}).destroy
  }, [root, safeTrigger])

  const motionStyle: CSSProperties & { '--ui-split-stagger': string } = {
    ...style,
    '--ui-split-stagger': `${normalizeLumenSplitTextCount(stagger, 40)}ms`
  }

  return createElement(
    as,
    {
      ...props,
      className: composeClassName('ui-split-text', `ui-motion-duration-${duration}`, className),
      'data-by': safeBy,
      'data-trigger': safeTrigger,
      'data-ui-split-text': '',
      ref: setRoot,
      style: motionStyle
    },
    createElement('span', { className: 'ui-sr-only ui-split-text__label' }, label),
    createElement(
      'span',
      { 'aria-hidden': true, className: 'ui-split-text__visual' },
      parts.map(part =>
        part.kind === 'space'
          ? part.value
          : createElement(
              'span',
              { className: 'ui-split-text__word', key: part.items[0]?.index },
              part.items.map(item =>
                createElement(
                  'span',
                  { className: 'ui-split-text__mask', key: item.index },
                  createElement('span', { className: 'ui-split-text__item', style: indexStyle(item.index) }, item.value)
                )
              )
            )
      )
    )
  )
}
