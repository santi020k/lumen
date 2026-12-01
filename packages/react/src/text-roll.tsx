import { composeClassName, type LumenTextRollMode, resolveLumenTextRoll } from '@santi020k/lumen-core'
import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

type TextRollStyle = CSSProperties & Record<`--ui-text-roll-${string}`, string>

export interface TextRollProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  mode?: LumenTextRollMode
  /** Milliseconds between glyphs in chars mode, clamped to 0–60. */
  stagger?: number
  text: string
}

/**
 * A short label inside a link or button that rolls upward when its nearest interactive
 * ancestor is hovered or receives keyboard focus. Assistive technology reads the label once.
 */
export const TextRoll = ({ className, mode, stagger, style, text, ...props }: TextRollProps) => {
  const model = resolveLumenTextRoll({ mode, stagger, text })
  const rootStyle: TextRollStyle = { ...style, '--ui-text-roll-stagger': `${model.stagger}ms` }
  const rootClassName = composeClassName('ui-text-roll', className)

  if (model.mode === 'line') {
    return (
      <span {...props} className={rootClassName} data-mode="line" style={rootStyle}>
        <span className="ui-text-roll__line">{text}</span>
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
