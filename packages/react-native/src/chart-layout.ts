import { useId, useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'

/** Recompute geometry at container size instead of shrinking text or hiding points offscreen. */
export const useLumenChartLayout = (): {
  height: number
  onLayout: (event: LayoutChangeEvent) => void
  width: number
} => {
  const [width, setWidth] = useState(320)

  return {
    height: Math.min(320, Math.max(220, width * 0.75)),
    onLayout: event => {
      const measured = event.nativeEvent.layout.width

      if (Number.isFinite(measured) && measured > 0) setWidth(Math.floor(measured))
    },
    width
  }
}

const isChartIdCharacter = (character: string): boolean =>
  (character >= 'a' && character <= 'z') ||
  (character >= 'A' && character <= 'Z') ||
  (character >= '0' && character <= '9') ||
  character === '-' ||
  character === '_'

/**
 * A document-unique SVG id for chart gradients. React ids contain characters that are not valid in
 * an SVG `url(#…)` reference on the web renderer, so only letters, digits, `-` and `_` are kept.
 */
export const useLumenChartId = (prefix: string): string => {
  const id = useId()
  let safe = ''

  for (const character of id) if (isChartIdCharacter(character)) safe += character

  return `${prefix}-${safe}`
}
