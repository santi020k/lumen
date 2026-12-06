/** ArkTS implementation of the shared bounded sRGB/HSV color contract. */
export interface LumenRGBA {
  red: number
  green: number
  blue: number
  alpha: number
}
export interface LumenHSVA {
  hue: number
  saturation: number
  value: number
  alpha: number
}
export interface LumenColorSwatch {
  id: string
  label: string
  value: string
  disabled?: boolean
}

/** Preserve a user's achromatic hue only for the next matching controlled-value acknowledgement. */
export class LumenColorEcho {
  private pendingValue: string | undefined = undefined

  emitted(value: string): void {
    this.pendingValue = value
  }

  consume(value: string, alphaChanged: boolean): boolean {
    const preserveChannels = this.pendingValue === value && !alphaChanged
    this.pendingValue = undefined
    return preserveChannels
  }
}

const channelValid = (value: number): boolean => Number.isInteger(value) && value >= 0 && value <= 255
const unitValid = (value: number): boolean => Number.isFinite(value) && value >= 0 && value <= 1

const rgbaValid = (color: LumenRGBA): boolean =>
  channelValid(color.red) && channelValid(color.green) && channelValid(color.blue) && unitValid(color.alpha)

const decimal = (text: string): number | null => {
  if (!text.length) return null

  let dots = 0
  let digits = 0

  for (const character of text) {
    if (character === '.') dots++
    else if (character >= '0' && character <= '9') digits++
    else return null
  }

  return dots <= 1 && digits > 0 ? Number(text) : null
}

const hexDigit = (character: string): boolean =>
  (character >= '0' && character <= '9') || (character >= 'a' && character <= 'f')

const parseHex = (hex: string): LumenRGBA | null => {
  if (![3, 4, 6, 8].includes(hex.length)) return null

  let full = ''

  for (const character of hex) {
    if (!hexDigit(character)) return null

    full += hex.length < 5 ? character + character : character
  }

  return {
    red: Number.parseInt(full.slice(0, 2), 16),
    green: Number.parseInt(full.slice(2, 4), 16),
    blue: Number.parseInt(full.slice(4, 6), 16),
    alpha: full.length === 8 ? Number.parseInt(full.slice(6, 8), 16) / 255 : 1
  }
}

const parseRGBA = (value: string): LumenRGBA | null => {
  if (!value.startsWith('rgba(') || !value.endsWith(')')) return null

  const parts = value
    .slice(5, -1)
    .split(',')
    .map(part => decimal(part.trim()))
  const red = parts[0]
  const green = parts[1]
  const blue = parts[2]
  const alpha = parts[3]

  if (parts.length !== 4 || red == null || green == null || blue == null || alpha == null) return null

  const color: LumenRGBA = { red, green, blue, alpha }

  return rgbaValid(color) ? color : null
}

/** Bounded, dependency-free sRGB parsing: hex and numeric rgba() only. */
export const parseLumenColor = (input: string): LumenRGBA | null => {
  if (typeof input !== 'string' || input.length > 64) return null

  const value = input.trim().toLowerCase()

  return value.startsWith('#') ? parseHex(value.slice(1)) : parseRGBA(value)
}

export const formatLumenColor = (color: LumenRGBA, allowAlpha = false): string | null => {
  if (!rgbaValid(color) || (!allowAlpha && color.alpha !== 1)) return null

  const bytes = [color.red, color.green, color.blue]
  if (allowAlpha) bytes.push(Math.round(color.alpha * 255))

  return `#${bytes.map(byte => byte.toString(16).padStart(2, '0')).join('')}`
}

export const lumenRGBAToHSVA = (color: LumenRGBA): LumenHSVA | null => {
  if (!rgbaValid(color)) return null

  const red = color.red / 255
  const green = color.green / 255
  const blue = color.blue / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  let hue = 0

  if (delta) {
    if (max === red) hue = ((green - blue) / delta) % 6
    else if (max === green) hue = (blue - red) / delta + 2
    else hue = (red - green) / delta + 4

    hue = (hue * 60 + 360) % 360
  }

  return { hue, saturation: max === 0 ? 0 : delta / max, value: max, alpha: color.alpha }
}

const hsvaValid = (color: LumenHSVA): boolean =>
  Number.isFinite(color.hue) &&
  color.hue >= 0 &&
  color.hue <= 360 &&
  unitValid(color.saturation) &&
  unitValid(color.value) &&
  unitValid(color.alpha)

export const lumenHSVAToRGBA = (color: LumenHSVA): LumenRGBA | null => {
  if (!hsvaValid(color)) return null

  const hue = (color.hue % 360) / 60
  const chroma = color.value * color.saturation
  const secondary = chroma * (1 - Math.abs((hue % 2) - 1))
  const offset = color.value - chroma

  const sectors: number[][] = [
    [chroma, secondary, 0],
    [secondary, chroma, 0],
    [0, chroma, secondary],
    [0, secondary, chroma],
    [secondary, 0, chroma],
    [chroma, 0, secondary]
  ]

  const sector = sectors[Math.floor(hue)]

  if (!sector) return null

  const red = sector[0] ?? 0
  const green = sector[1] ?? 0
  const blue = sector[2] ?? 0

  return {
    red: Math.round((red + offset) * 255),
    green: Math.round((green + offset) * 255),
    blue: Math.round((blue + offset) * 255),
    alpha: color.alpha
  }
}

/** ArkUI uses AARRGGBB while the public cross-platform contract serializes RRGGBBAA. */
export const lumenColorForArkUI = (color: LumenRGBA): string => {
  const canonical = formatLumenColor(color, true)
  return canonical === null ? '#00000000' : `#${canonical.slice(7, 9)}${canonical.slice(1, 7)}`
}

export const lumenColorSwatches = (swatches: LumenColorSwatch[]): LumenColorSwatch[] => {
  const ids = new Set<string>()
  for (const swatch of swatches) {
    if (swatch.id.trim().length === 0 || swatch.label.trim().length === 0 || ids.has(swatch.id)) {
      throw new RangeError('Color swatches require unique nonblank IDs and nonblank labels.')
    }
    ids.add(swatch.id)
  }
  return swatches
}
