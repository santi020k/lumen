import { composeClassName, type LumenTextRollMode, resolveLumenTextRoll } from '@santi020k/lumen-core'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

type TextRollStyle = CSSProperties & Record<`--ui-text-roll-${string}`, string>

export interface TextRollProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /**
   * Rich label content, used when `text` is unset. It always rolls as one line: text and styled
   * inline text get the incoming copy, while icons move with the line without one.
   */
  children?: ReactNode
  mode?: LumenTextRollMode
  /** Milliseconds between glyphs in chars mode, clamped to 0–60. */
  stagger?: number
  /** The label. Required for chars mode; leave it unset to roll `children`. */
  text?: string
}

/**
 * A short label inside a link or button that rolls upward when its nearest interactive
 * ancestor is hovered or receives keyboard focus. Assistive technology reads the label once.
 */
export const TextRoll = ({ children, className, mode, stagger, style, text, ...props }: TextRollProps) => {
  const model = resolveLumenTextRoll({ mode, stagger, text: text ?? '' })
  const rootStyle: TextRollStyle = { ...style, '--ui-text-roll-stagger': `${model.stagger}ms` }
  const rootClassName = composeClassName('ui-text-roll', className)

  if (model.mode === 'line') {
    return (
      <span {...props} className={rootClassName} data-mode="line" style={rootStyle}>
        <span className="ui-text-roll__line">{text ?? children}</span>
      </span>
    )
  }

  return (
    <span {...props} className={rootClassName} data-mode="chars" style={rootStyle}>
      <span className="ui-sr-only">{text}</span>
      <span aria-hidden="true" className="ui-text-roll__glyphs">
        {model.tokens.map((token, position) => {
          if (token.kind === 'space') return token.text

          const glyphStart = token.glyphs[0]?.index ?? position

          return (
            <span className="ui-text-roll__word" key={`word-${glyphStart}`}>
              {token.glyphs.map(glyph => {
                const glyphStyle: TextRollStyle = { '--ui-text-roll-index': String(glyph.index) }

                return (
                  <span className="ui-text-roll__glyph" key={glyph.index} style={glyphStyle}>
                    {glyph.character}
                  </span>
                )
              })}
            </span>
          )
        })}
      </span>
    </span>
  )
}
