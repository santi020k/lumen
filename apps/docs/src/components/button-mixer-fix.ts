import { parseColor, type Rgba, worstContrast } from './button-mixer-contrast'
import type { Palette } from './button-mixer-tokens'

const black = { r: 0, g: 0, b: 0, a: 1 }
const white = { r: 255, g: 255, b: 255, a: 1 }
function toward(color: Rgba, target: Rgba, amount: number) {
  const channel = (value: number) => Math.round(value + (target.r - value) * amount)
  return { r: channel(color.r), g: channel(color.g), b: channel(color.b), a: 1 }
}
function hex({ r, g, b }: Rgba) {
  return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('')}`
}

// Try the smallest text adjustment first. For gradients spanning light and dark,
// move the stops together just far enough for one foreground to work throughout.
export function fixContrast(palette: Palette): Palette {
  const from = parseColor(palette.from)
  const to = parseColor(palette.to)
  const ink = parseColor(palette.ink)
  if (!from || !to || !ink || worstContrast(ink, [from, to], white) >= 4.5) return palette
  for (let step = 1; step <= 100; step++) {
    for (const target of [black, white]) {
      const text = toward(ink, target, step / 100)
      if (worstContrast(text, [from, to], white) >= 4.5) return { ...palette, ink: hex(text) }
    }
  }
  for (let step = 1; step <= 100; step++) {
    for (const fill of [white, black]) {
      const start = toward(from, fill, step / 100)
      const end = toward(to, fill, step / 100)
      const text = fill === white ? black : white
      if (worstContrast(text, [start, end], white) >= 4.5)
        return { ...palette, ink: hex(text), from: hex(start), to: hex(end) }
    }
  }
  return palette
}
