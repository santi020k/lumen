/** A brand gradient for one scheme: a CSS angle in degrees and three opaque `H S% L%` stops. */
export interface LumenPaletteGradient {
  angle: number
  stops: readonly [string, string, string]
}

export interface BrandGradient {
  light: LumenPaletteGradient
  dark: LumenPaletteGradient
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const gradientAngle = (value: unknown, label: string): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 360)
    throw new TypeError(`Expected ${label} as a number of degrees from 0 to 360.`)

  return value
}

/** Palette seeds round to whole channels. Packs retain the precision of reviewed design values. */
export const parseBrandGradient = (input: unknown, parseStop: (value: string) => string | null): BrandGradient => {
  if (!record(input)) throw new TypeError('Expected the palette gradient with light and dark stops.')

  const parseScheme = (gradient: unknown, scheme: 'light' | 'dark'): LumenPaletteGradient => {
    if (!record(gradient)) throw new TypeError(`Expected the ${scheme} brand gradient.`)

    if (!Array.isArray(gradient.stops) || gradient.stops.length !== 3)
      throw new TypeError(`Expected three ${scheme} brand gradient stops.`)

    const stops: readonly unknown[] = gradient.stops
    const read = (index: 0 | 1 | 2): string => {
      const value = stops[index]
      const channels = typeof value === 'string' && value.length <= 64 ? parseStop(value) : null

      if (!channels) throw new TypeError(`Expected opaque "H S% L%" channels for gradient.${scheme}.stops.${index}.`)

      return channels
    }

    return { angle: gradientAngle(gradient.angle, `gradient.${scheme}.angle`), stops: [read(0), read(1), read(2)] }
  }

  return { light: parseScheme(input.light, 'light'), dark: parseScheme(input.dark, 'dark') }
}

// No interpolation space: Dioxus Native and older browsers drop `in oklab` gradients.
export const gradientCss = ({ angle, stops }: LumenPaletteGradient): string =>
  `linear-gradient(${angle}deg, ${stops.map(stop => `hsl(${stop})`).join(', ')})`
