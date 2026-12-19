/**
 * Pure helpers for the rendered audit polish checks: color parsing, compositing, WCAG contrast,
 * word scanning, line detection and element path formatting.
 *
 * `createPolishKit` runs in Node and, serialized with `Function.prototype.toString`, in the audited
 * page. Keep its body self-contained: no imports, module constants or outside helpers.
 */

export interface PolishColor {
  r: number
  g: number
  b: number
  a: number
}

export interface PolishRect {
  top: number
  bottom: number
  width: number
  height: number
}

export interface PolishPathSegment {
  tag: string
  id: string
  classes: readonly string[]
  hint: { name: string; value: string } | null
}

export interface PolishWordCandidate {
  start: number
  end: number
  length: number
}

export interface PolishTokenColor {
  name: string
  color: PolishColor
}

/** Pure helpers shared by Node and the page. Keep the body self-contained; it is serialized. */
export const createPolishKit = () => {
  const clamp = (value: number, minimum: number, maximum: number): number => Math.min(maximum, Math.max(minimum, value))

  const isSeparator = (character: string): boolean =>
    character === ',' ||
    character === ' ' ||
    character === '\t' ||
    character === '\n' ||
    character === '\r' ||
    character === '\f'

  const splitColorArguments = (body: string): { channels: string[]; alpha: string | undefined } | null => {
    const tokens: string[] = []
    let current = ''
    let alphaIndex = -1

    for (const character of body) {
      if (isSeparator(character) || character === '/') {
        if (current) tokens.push(current)

        current = ''

        if (character === '/') {
          if (alphaIndex >= 0) return null

          alphaIndex = tokens.length
        }

        continue
      }

      current += character
    }

    if (current) tokens.push(current)

    if (alphaIndex < 0) return { channels: tokens, alpha: undefined }

    if (tokens.length !== alphaIndex + 1) return null

    return { channels: tokens.slice(0, alphaIndex), alpha: tokens[alphaIndex] }
  }

  const numeric = (token: string): number => {
    if (!token || token.length > 32) return Number.NaN

    for (const character of token) {
      if (!'0123456789.eE+-'.includes(character)) return Number.NaN
    }

    return Number(token)
  }

  const parseComponent = (token: string | undefined): { value: number; percent: boolean } | null => {
    if (token === undefined) return null

    if (token === 'none') return { value: 0, percent: false }

    const percent = token.endsWith('%')
    const value = numeric(percent ? token.slice(0, -1) : token)

    return Number.isFinite(value) ? { value, percent } : null
  }

  const angleUnits: readonly (readonly [string, number])[] = [
    ['deg', 1],
    ['grad', 0.9],
    ['rad', 180 / Math.PI],
    ['turn', 360]
  ]

  const parseAngle = (token: string | undefined): number => {
    if (token === undefined) return Number.NaN

    if (token === 'none') return 0

    for (const [unit, factor] of angleUnits) {
      if (token.endsWith(unit)) return numeric(token.slice(0, -unit.length)) * factor
    }

    return numeric(token)
  }

  const parseAlpha = (token: string | undefined): number => {
    if (token === undefined) return 1

    const component = parseComponent(token)

    if (!component) return Number.NaN

    return clamp(component.percent ? component.value / 100 : component.value, 0, 1)
  }

  const rgbChannel = (token: string | undefined): number => {
    const component = parseComponent(token)

    if (!component) return Number.NaN

    return clamp(component.percent ? component.value * 2.55 : component.value, 0, 255)
  }

  /** A unit fraction from a number or percentage, where `scale` is the number that 100% means. */
  const fraction = (token: string | undefined, scale: number): number => {
    const component = parseComponent(token)

    if (!component) return Number.NaN

    return component.percent ? (component.value / 100) * scale : component.value
  }

  const hslToRgb = (hue: number, saturation: number, lightness: number): [number, number, number] => {
    const h = ((hue % 360) + 360) % 360
    const s = clamp(saturation, 0, 1)
    const l = clamp(lightness, 0, 1)
    const amount = s * Math.min(l, 1 - l)

    const channel = (offset: number): number => {
      const k = (offset + h / 30) % 12

      return (l - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255
    }

    return [channel(0), channel(8), channel(4)]
  }

  const encode = (linear: number): number => {
    const value = clamp(linear, 0, 1)

    return (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055) * 255
  }

  const decode = (channel: number): number => {
    const value = clamp(channel, 0, 255) / 255

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }

  const oklabToRgb = (lightness: number, a: number, b: number): [number, number, number] => {
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3

    return [
      encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
    ]
  }

  const predefinedToRgb = (channels: readonly string[]): [number, number, number] | null => {
    const [space, ...values] = channels

    if (values.length !== 3) return null

    const [red, green, blue] = values.map(value => fraction(value, 1))

    if (red === undefined || green === undefined || blue === undefined) return null

    if (space === 'srgb') return [clamp(red, 0, 1) * 255, clamp(green, 0, 1) * 255, clamp(blue, 0, 1) * 255]

    if (space === 'srgb-linear') return [encode(red), encode(green), encode(blue)]

    if (space === 'display-p3') {
      const [r, g, b] = [red, green, blue].map(value => decode(clamp(value, 0, 1) * 255))

      if (r === undefined || g === undefined || b === undefined) return null

      return [
        encode(1.2249401 * r - 0.2249404 * g),
        encode(-0.0420569 * r + 1.0420571 * g),
        encode(-0.0196376 * r - 0.0786361 * g + 1.0982735 * b)
      ]
    }

    return null
  }

  const parseHex = (text: string): PolishColor | null => {
    const digits = text.slice(1)

    if (![3, 4, 6, 8].includes(digits.length)) return null

    const values: number[] = []

    for (const character of digits) {
      const value = '0123456789abcdef'.indexOf(character)

      if (value < 0) return null

      values.push(value)
    }

    const short = digits.length <= 4
    const channel = (index: number): number =>
      short ? (values[index] ?? 0) * 17 : (values[index * 2] ?? 0) * 16 + (values[index * 2 + 1] ?? 0)
    const hasAlpha = digits.length === 4 || digits.length === 8

    return { r: channel(0), g: channel(1), b: channel(2), a: hasAlpha ? channel(3) / 255 : 1 }
  }

  const channelsFor = (name: string, channels: readonly string[]): [number, number, number] | null => {
    switch (name) {
      case 'rgb':
      case 'rgba':
        return channels.length === 3
          ? [rgbChannel(channels[0]), rgbChannel(channels[1]), rgbChannel(channels[2])]
          : null

      case 'hsl':
      case 'hsla':
        return channels.length === 3
          ? hslToRgb(parseAngle(channels[0]), fraction(channels[1], 100) / 100, fraction(channels[2], 100) / 100)
          : null

      case 'oklab':
        return channels.length === 3
          ? oklabToRgb(fraction(channels[0], 1), fraction(channels[1], 0.4), fraction(channels[2], 0.4))
          : null

      case 'oklch': {
        if (channels.length !== 3) return null

        const chroma = fraction(channels[1], 0.4)
        const hue = (parseAngle(channels[2]) * Math.PI) / 180

        return oklabToRgb(fraction(channels[0], 1), chroma * Math.cos(hue), chroma * Math.sin(hue))
      }

      case 'color':
        return predefinedToRgb(channels)

      default:
        return null
    }
  }

  /** Parses computed CSS colors: rgb, hsl, hex, transparent, oklab, oklch and color() in sRGB or Display P3. */
  const parseColor = (value: string): PolishColor | null => {
    const text = value.trim().toLowerCase()

    if (!text || text.length > 256) return null

    if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }

    if (text.startsWith('#')) return parseHex(text)

    const open = text.indexOf('(')

    if (open <= 0 || !text.endsWith(')')) return null

    const name = text.slice(0, open)
    const parts = splitColorArguments(text.slice(open + 1, -1))

    if (!parts) return null

    let { channels, alpha } = parts
    const legacy = name === 'rgb' || name === 'rgba' || name === 'hsl' || name === 'hsla'

    if (legacy && channels.length === 4 && alpha === undefined) {
      alpha = channels[3]

      channels = channels.slice(0, 3)
    }

    const rgb = channelsFor(name, channels)
    const a = parseAlpha(alpha)

    if (!rgb?.every(channel => Number.isFinite(channel)) || !Number.isFinite(a)) return null

    return { r: rgb[0], g: rgb[1], b: rgb[2], a }
  }

  const withAlpha = (color: PolishColor, factor: number): PolishColor => ({
    ...color,
    a: clamp(color.a * factor, 0, 1)
  })

  /** Source-over compositing of `top` onto `bottom`. */
  const over = (top: PolishColor, bottom: PolishColor): PolishColor => {
    const a = top.a + bottom.a * (1 - top.a)

    if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 }

    const mix = (front: number, back: number): number => (front * top.a + back * bottom.a * (1 - top.a)) / a

    return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a }
  }

  const relativeLuminance = (color: PolishColor): number =>
    0.2126 * decode(color.r) + 0.7152 * decode(color.g) + 0.0722 * decode(color.b)

  const contrastRatio = (first: PolishColor, second: PolishColor): number => {
    const one = relativeLuminance(first)
    const two = relativeLuminance(second)

    return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
  }

  const isLargeText = (fontSizePixels: number, fontWeight: number): boolean =>
    fontSizePixels >= 24 || (fontSizePixels >= 18.66 && fontWeight >= 700)

  const requiredContrast = (fontSizePixels: number, fontWeight: number): number =>
    isLargeText(fontSizePixels, fontWeight) ? 3 : 4.5

  /** Rounds down so a reported ratio never reads as passing when it fails. */
  const floorRatio = (ratio: number): number => Math.floor(ratio * 100) / 100

  /**
   * Composites text over its background stack.
   * `layers` run from the text element outward and end with the first opaque background, if any;
   * `canvas` is the page canvas behind them. `textOpacity` fades the text alone; `groupOpacity`
   * fades text and background together over the canvas.
   */
  const resolveContrast = (input: {
    text: PolishColor
    layers: readonly PolishColor[]
    canvas: PolishColor
    textOpacity: number
    groupOpacity: number
  }): { foreground: PolishColor; background: PolishColor; ratio: number } => {
    const base = { ...input.canvas, a: 1 }
    let background = base

    for (let index = input.layers.length - 1; index >= 0; index -= 1) {
      const layer = input.layers[index]

      if (layer) background = over(layer, background)
    }

    let foreground = over(withAlpha(input.text, input.textOpacity), background)

    if (input.groupOpacity < 1) {
      foreground = over(withAlpha(foreground, input.groupOpacity), base)

      background = over(withAlpha(background, input.groupOpacity), base)
    }

    return { foreground, background, ratio: contrastRatio(foreground, background) }
  }

  /** Matches a color to the first token with the same RGB; alpha variants of a token match it too. */
  const matchToken = (color: PolishColor, tokens: readonly PolishTokenColor[], tolerance = 2): string | undefined => {
    if (color.a <= 0) return undefined

    for (const token of tokens) {
      if (
        Math.abs(token.color.r - color.r) <= tolerance &&
        Math.abs(token.color.g - color.g) <= tolerance &&
        Math.abs(token.color.b - color.b) <= tolerance
      ) {
        return token.name
      }
    }

    return undefined
  }

  const tokenPreferences: Readonly<Record<'text' | 'background', readonly string[]>> = {
    text: ['ink', 'ink-soft', 'ink-muted', 'on-brand', 'on-danger', 'brand', 'accent', 'danger', 'success', 'warning'],
    background: ['canvas', 'surface', 'surface-muted', 'surface-strong', 'brand-solid', 'brand-soft', 'brand', 'danger']
  }

  /** Orders tokens so a shared RGB value reads as the role it plays, such as `on-brand` text on `surface`. */
  const orderTokens = (tokens: readonly PolishTokenColor[], usage: 'text' | 'background'): PolishTokenColor[] => {
    const preferred = tokenPreferences[usage]

    const rank = (token: PolishTokenColor): number => {
      const index = preferred.indexOf(token.name)

      return index < 0 ? preferred.length : index
    }

    return [...tokens].sort((first, second) => rank(first) - rank(second))
  }

  const formatColor = (color: PolishColor): string => {
    const channels = [color.r, color.g, color.b].map(channel => String(Math.round(clamp(channel, 0, 255)))).join(' ')
    const alpha = Math.round(clamp(color.a, 0, 1) * 100) / 100

    return alpha < 1 ? `rgb(${channels} / ${String(alpha)})` : `rgb(${channels})`
  }

  const formatPixels = (value: number | string): string => {
    const number = typeof value === 'number' ? value : Number.parseFloat(value)

    return Number.isFinite(number) ? `${String(Math.round(number * 10) / 10)}px` : 'unknown'
  }

  const formatCorner = (value: string): string => {
    const corner = value.trim()

    if (corner.endsWith('px') && !corner.includes(' ')) {
      const number = Number.parseFloat(corner)

      return Number.isFinite(number) && number >= 1000 ? 'pill' : formatPixels(number)
    }

    return corner.slice(0, 40) || '0px'
  }

  /** Summarizes four computed corner radii, or returns null when the box is square. */
  const formatRadius = (corners: readonly string[]): string | null => {
    const values = corners.map(formatCorner)

    if (values.every(value => value === '0px')) return null

    const first = values[0] ?? '0px'

    return values.every(value => value === first) ? first : values.join(' ')
  }

  const isAsciiWord = (code: number): boolean =>
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 45 ||
    code === 95

  /** A short token of letters, digits, hyphens and underscores, or null. */
  const safeToken = (value: string | null | undefined, maximum = 40): string | null => {
    if (!value || value.length > maximum) return null

    for (let index = 0; index < value.length; index += 1) {
      if (!isAsciiWord(value.charCodeAt(index))) return null
    }

    return value
  }

  const cssIdentifier = (value: string): string => {
    let result = ''

    for (let index = 0; index < value.length; index += 1) {
      const code = value.charCodeAt(index)
      const character = value.charAt(index)

      if (code < 0x20 || code === 0x7f) continue

      if (index === 0 && code >= 48 && code <= 57) {
        result += `\\3${character} `

        continue
      }

      result += isAsciiWord(code) || code >= 0x80 ? character : `\\${character}`
    }

    return result
  }

  const isAttributeName = (name: string): boolean => {
    if (!name.startsWith('data-ui-') || name.length > 48) return false

    for (let index = 0; index < name.length; index += 1) {
      const code = name.charCodeAt(index)

      if (!((code >= 48 && code <= 57) || (code >= 97 && code <= 122) || code === 45)) return false
    }

    return true
  }

  /** Formats tag, id, up to two classes (Lumen `ui-*` classes first) and one data-ui-* hint. */
  const formatPathSegment = (segment: PolishPathSegment): string => {
    let tag = ''

    for (const character of segment.tag.toLowerCase().slice(0, 40)) {
      if (isAsciiWord(character.charCodeAt(0)) && character !== '_') tag += character
    }

    let text = tag || '*'

    if (segment.id && segment.id.length <= 64) text += `#${cssIdentifier(segment.id)}`

    const classes = segment.classes.filter(name => name.length > 0 && name.length <= 48)
    const ordered = [
      ...classes.filter(name => name.startsWith('ui-')),
      ...classes.filter(name => !name.startsWith('ui-'))
    ]

    text += ordered
      .slice(0, 2)
      .map(name => `.${cssIdentifier(name)}`)
      .join('')

    const hint = segment.hint

    if (hint && isAttributeName(hint.name)) {
      const value = safeToken(hint.value, 24)

      text += value ? `[${hint.name}="${value}"]` : `[${hint.name}]`
    }

    return text
  }

  /** Joins segments from the outermost ancestor to the element itself. */
  const formatPath = (segments: readonly PolishPathSegment[]): string =>
    segments.map(formatPathSegment).join(' > ') || 'body'

  const isBreakingSpace = (code: number): boolean =>
    code === 0x20 ||
    code === 0x09 ||
    code === 0x0a ||
    code === 0x0c ||
    code === 0x0d ||
    code === 0x1680 ||
    (code >= 0x2000 && code <= 0x200b && code !== 0x2007) ||
    code === 0x2028 ||
    code === 0x2029 ||
    code === 0x205f ||
    code === 0x3000

  /** Characters after which a line may break without splitting a word. */
  const isWordBreakMark = (code: number): boolean =>
    code === 0x2d ||
    code === 0x2f ||
    code === 0x5c ||
    code === 0xad ||
    code === 0x2010 ||
    code === 0x2012 ||
    code === 0x2013 ||
    code === 0x2014

  const noSpaceScripts: readonly (readonly [number, number])[] = [
    [0x0e00, 0x0eff],
    [0x1000, 0x109f],
    [0x1100, 0x11ff],
    [0x1780, 0x17ff],
    [0x2e80, 0x9fff],
    [0xa000, 0xa4cf],
    [0xa960, 0xa97f],
    [0xac00, 0xd7ff],
    [0xf900, 0xfaff],
    [0xff00, 0xffef],
    [0x20000, 0x3ffff]
  ]

  /** Scripts that break lines between characters, where a word-level check does not apply. */
  const isNoSpaceScript = (code: number): boolean => noSpaceScripts.some(([from, to]) => code >= from && code <= to)

  const isUrlLike = (token: string): boolean => {
    const lower = token.toLowerCase()

    return (
      lower.includes('://') ||
      lower.startsWith('www.') ||
      lower.startsWith('mailto:') ||
      (lower.includes('@') && lower.includes('.')) ||
      (lower.includes('.') && (lower.includes('/') || lower.includes('\\')))
    )
  }

  const wordCharacter = /^[\p{L}\p{N}\p{M}]$/u

  /**
   * Finds words worth measuring in one text node with a single linear scan.
   * Skips tokens longer than `maximumLength` code points, URL-like tokens and no-space scripts,
   * and splits the rest at hyphens, dashes and slashes, where a break is legitimate.
   */
  const wordCandidates = (text: string, maximumLength = 30): PolishWordCandidate[] => {
    const words: PolishWordCandidate[] = []

    const examine = (start: number, end: number): void => {
      let codePoints = 0

      for (let index = start; index < end; ) {
        const code = text.codePointAt(index) ?? 0

        codePoints += 1

        if (codePoints > maximumLength || isNoSpaceScript(code)) return

        index += code > 0xffff ? 2 : 1
      }

      if (isUrlLike(text.slice(start, end))) return

      let wordStart = start
      let letters = 0

      const push = (wordEnd: number): void => {
        if (letters >= 2) words.push({ start: wordStart, end: wordEnd, length: letters })
      }

      for (let index = start; index < end; ) {
        const code = text.codePointAt(index) ?? 0
        const size = code > 0xffff ? 2 : 1

        if (isWordBreakMark(code)) {
          push(index)

          wordStart = index + size

          letters = 0
        } else if (wordCharacter.test(String.fromCodePoint(code))) {
          letters += 1
        }

        index += size
      }

      push(end)
    }

    let tokenStart = -1

    for (let index = 0; index <= text.length; index += 1) {
      const separator = index === text.length || isBreakingSpace(text.charCodeAt(index))

      if (separator && tokenStart >= 0) {
        examine(tokenStart, index)

        tokenStart = -1
      } else if (!separator && tokenStart < 0) {
        tokenStart = index
      }
    }

    return words
  }

  /** True when rectangles sit on different line boxes: they overlap vertically by less than half a line. */
  const spansLines = (rects: readonly PolishRect[]): boolean => {
    let first: PolishRect | undefined

    for (const rect of rects) {
      if (rect.width <= 0.5 || rect.height <= 0) continue

      if (!first) {
        first = rect

        continue
      }

      const overlap = Math.min(first.bottom, rect.bottom) - Math.max(first.top, rect.top)

      if (overlap < Math.min(first.height, rect.height) / 2) return true
    }

    return false
  }

  /**
   * The `data-theme` value for a scheme pass. A suffixed theme such as `santi020k-light` keeps its
   * prefix; anything else becomes `light` or `dark`.
   */
  const nextThemeAttribute = (current: string | null, theme: 'light' | 'dark'): string => {
    const other = theme === 'dark' ? 'light' : 'dark'
    const value = current ?? ''

    if (value.length > other.length + 1 && value.endsWith(`-${other}`)) {
      return `${value.slice(0, -other.length)}${theme}`
    }

    if (value.length > theme.length + 1 && value.endsWith(`-${theme}`)) return value

    return theme
  }

  const increment = (counts: Map<string, number>, key: string, by = 1): void => {
    counts.set(key, (counts.get(key) ?? 0) + by)
  }

  const compareText = (first: string, second: string): number => {
    if (first < second) return -1

    return first > second ? 1 : 0
  }

  const numericKey = (value: string): number => {
    const number = Number.parseFloat(value)

    return Number.isFinite(number) ? number : Number.POSITIVE_INFINITY
  }

  /**
   * Keeps the `limit` most frequent values. Pixel measures are then ordered by size so a stray
   * value stands out; colors stay ordered by frequency.
   */
  const summarizeCounts = (
    counts: ReadonlyMap<string, number>,
    limit: number,
    numericOrder: boolean
  ): { distinct: number; values: { value: string; count: number }[] } => {
    const values = [...counts]
      .map(([value, count]) => ({ value, count }))
      .sort((first, second) => second.count - first.count || compareText(first.value, second.value))
      .slice(0, limit)

    if (numericOrder) {
      values.sort((first, second) => {
        const one = numericKey(first.value)
        const two = numericKey(second.value)

        if (one !== two) return one < two ? -1 : 1

        return compareText(first.value, second.value)
      })
    }

    return { distinct: counts.size, values }
  }

  return {
    contrastRatio,
    cssIdentifier,
    floorRatio,
    formatColor,
    formatPath,
    formatPathSegment,
    formatPixels,
    formatRadius,
    increment,
    isLargeText,
    isUrlLike,
    matchToken,
    nextThemeAttribute,
    orderTokens,
    over,
    parseColor,
    relativeLuminance,
    requiredContrast,
    resolveContrast,
    safeToken,
    spansLines,
    summarizeCounts,
    withAlpha,
    wordCandidates
  }
}

export type PolishKit = ReturnType<typeof createPolishKit>
