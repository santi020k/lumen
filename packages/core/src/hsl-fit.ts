/** Opaque HSL channels: hue in degrees, saturation and lightness in percent. */
export interface HslChannels {
  h: number
  s: number
  l: number
}

export const normalizeHue = (hue: number): number => ((Math.round(hue) % 360) + 360) % 360

export const clampHslPercentage = (value: number): number =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0

export const formatHslChannels = ({ h, s, l }: HslChannels): string =>
  `${normalizeHue(h)} ${Math.round(clampHslPercentage(s))}% ${Math.round(clampHslPercentage(l))}%`

/**
 * Walks lightness one step at a time from the seed until the color reaches the target contrast against
 * every background, so the result stays as close to the seed as the contrast target allows. `contrast`
 * measures a foreground against a background, both as HSL channel strings.
 */
export const fitContrast = (
  color: HslChannels,
  backgrounds: readonly string[],
  direction: 1 | -1,
  minimum: number,
  contrast: (foreground: string, background: string) => number
): HslChannels => {
  for (
    let lightness = Math.round(Math.min(100, Math.max(0, color.l)));
    lightness >= 0 && lightness <= 100;
    lightness += direction
  ) {
    const candidate = { ...color, l: lightness }
    const channels = formatHslChannels(candidate)

    if (backgrounds.every(background => contrast(channels, background) >= minimum)) return candidate
  }

  return { ...color, l: direction === 1 ? 100 : 0 }
}
