import { encode, QrCodeDataType, type QrCodeGenerateResult } from 'uqr'

/** Share of the code that can be damaged and still scan: about 7% (`L`), 15% (`M`), 25% (`Q`) or 30% (`H`). */
export type LumenQRCodeCorrection = 'L' | 'M' | 'Q' | 'H'
export type LumenQRCodeShape = 'square' | 'rounded' | 'dots' | 'fluid' | 'bars' | 'leaf'
export type LumenQRCodeCorners = 'square' | 'rounded' | 'circle' | 'leaf'
export type LumenQRCodeGradient = 'linear' | 'radial'

export const lumenQRCodeCorrections = ['L', 'M', 'Q', 'H'] as const satisfies readonly LumenQRCodeCorrection[]
export const lumenQRCodeShapes = [
  'square',
  'rounded',
  'dots',
  'fluid',
  'bars',
  'leaf'
] as const satisfies readonly LumenQRCodeShape[]
export const lumenQRCodeGradients = ['linear', 'radial'] as const satisfies readonly LumenQRCodeGradient[]
export const lumenQRCodeCorners = [
  'square',
  'rounded',
  'circle',
  'leaf'
] as const satisfies readonly LumenQRCodeCorners[]

export interface LumenQRCodeOptions {
  /** Weakest error correction to accept. The code uses a stronger level when that adds no modules. */
  correction?: LumenQRCodeCorrection | undefined
  /** Light margin in modules, from 0 to 32. Scanners expect 4 when nothing else surrounds the code. */
  quietZone?: number | undefined
  /** Drawing of the data modules. */
  shape?: LumenQRCodeShape | undefined
  /** Drawing of the three position markers and the alignment marks. Defaults to the match for `shape`. */
  corners?: LumenQRCodeCorners | undefined
  /** Module color as `#rgb` or `#rrggbb`. Colors too close to the background fall back to black. */
  color?: string | undefined
  /** Second color. The modules and corners blend from `color` to it. */
  gradientColor?: string | undefined
  /** Direction of the blend: corner to corner, or from the center out. */
  gradient?: LumenQRCodeGradient | undefined
  /** Color of the corners. Defaults to the module color or gradient. */
  cornerColor?: string | undefined
  /** Light color behind the code as `#rgb` or `#rrggbb`. Backgrounds too dark to scan fall back to white. */
  background?: string | undefined
  /** Image URL drawn in the center. It raises the error correction to `H`. */
  logo?: string | undefined
  /** Logo width as a share of the code, from 0.1 to 0.22. */
  logoSize?: number | undefined
}

export interface LumenQRCodeReady {
  status: 'ready'
  /** Standalone SVG document with the logo included. Use it for downloads and print. */
  svg: string
  /** `data:` URL for an `<img>`. It leaves the logo out, because browsers block images inside an SVG image. */
  src: string
  /** Resolved background color, for a frame around the code. */
  background: string
  /** Error correction the code ended up with. */
  correction: LumenQRCodeCorrection
  /** Modules per side, quiet zone included. */
  dimension: number
  /** Logo width as a percentage of the drawing, centered. Missing without a logo. */
  logoWidth?: number
}

export type LumenQRCodeResult = LumenQRCodeReady | { status: 'error'; reason: 'empty' | 'capacity' }

export interface LumenQRCodeDrawingOptions extends Omit<LumenQRCodeOptions, 'logo'> {
  /** Reserves a cleared center for a logo the caller draws. It raises the error correction to `H`. */
  logo?: boolean | undefined
}

/** One filled path of the drawing. */
export interface LumenQRCodeDrawingFill {
  /** SVG path data in drawing units. */
  d: string
  /** An opaque hex color, or `url(#id)` naming the drawing's gradient. */
  fill: string
}

/** A blend in drawing units (`userSpaceOnUse`), from `from` at offset 0 to `to` at offset 1. */
export type LumenQRCodeDrawingGradient =
  | { type: 'linear'; id: string; from: string; to: string; x1: number; y1: number; x2: number; y2: number }
  | { type: 'radial'; id: string; from: string; to: string; cx: number; cy: number; r: number }

/** The square left clear for a logo, in drawing units. */
export interface LumenQRCodeDrawingLogo {
  x: number
  y: number
  size: number
}

/**
 * A styled code as plain data, so every platform draws the same shapes. Paint the background over
 * the whole `side` square, then `modules`, then `corners` with the even-odd fill rule.
 */
export interface LumenQRCodeDrawing {
  status: 'ready'
  /** Resolved background color. */
  background: string
  /** Error correction the code ended up with. */
  correction: LumenQRCodeCorrection
  /** Modules per side, quiet zone included. */
  dimension: number
  /** Drawing units per side: the view box is `0 0 side side`. */
  side: number
  modules: LumenQRCodeDrawingFill
  corners: LumenQRCodeDrawingFill
  /** Present when the fills blend between two colors. */
  gradient?: LumenQRCodeDrawingGradient
  /** Present when `logo` reserved a cleared center. */
  logo?: LumenQRCodeDrawingLogo
}

export type LumenQRCodeDrawingResult = LumenQRCodeDrawing | { status: 'error'; reason: 'empty' | 'capacity' }

/** Drawing units per module. Every design uses whole units, so other platforms can match the output exactly. */
const unit = 40
const maxTextLength = 7089
const maxQuietZone = 32
const minContrast = 3
const defaultColor = '#000000'
const defaultBackground = '#ffffff'

const matchingCorners: Record<LumenQRCodeShape, LumenQRCodeCorners> = {
  bars: 'rounded',
  dots: 'circle',
  fluid: 'rounded',
  leaf: 'leaf',
  rounded: 'rounded',
  square: 'square'
}

const oneOf = <T extends string>(options: readonly T[], value: unknown): T | undefined =>
  options.find(option => option === value)

type Rgb = readonly [red: number, green: number, blue: number]
type ModuleTest = (x: number, y: number) => boolean
type CornerRadii = readonly [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number]

/** Accepts opaque hex colors only, so a color is safe to write into markup and its contrast can be measured. */
const parseHexColor = (color: unknown): Rgb | undefined => {
  if (typeof color !== 'string' || (color.length !== 4 && color.length !== 7)) return undefined

  if (!/^#[\da-f]+$/iu.test(color)) return undefined

  const step = color.length === 4 ? 1 : 2

  const channel = (index: number): number => {
    const digits = color.slice(1 + index * step, 1 + (index + 1) * step)

    return Number.parseInt(step === 1 ? digits + digits : digits, 16)
  }

  return [channel(0), channel(1), channel(2)]
}

const linearChannel = (value: number): number => {
  const share = value / 255

  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
}

const luminance = ([red, green, blue]: Rgb): number =>
  0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue)

/** Whether scanners can tell `color` from `background`: opaque hex colors, dark on light, at least 3:1. */
export const isLumenQRCodeColorReadable = (color: string, background: string = defaultBackground): boolean => {
  const dark = parseHexColor(color)
  const light = parseHexColor(background)

  if (!dark || !light) return false

  return (luminance(light) + 0.05) / (luminance(dark) + 0.05) >= minContrast
}

interface ResolvedColors {
  background: string
  color: string
  cornerColor: string | undefined
  gradientColor: string | undefined
}

const resolveColors = (
  options: Pick<LumenQRCodeOptions, 'background' | 'color' | 'cornerColor' | 'gradientColor'>
): ResolvedColors => {
  const { background: requested } = options
  const background = requested && isLumenQRCodeColorReadable(defaultColor, requested) ? requested : defaultBackground

  const readable = (color: string | undefined): string | undefined =>
    color && isLumenQRCodeColorReadable(color, background) ? color : undefined

  return {
    background,
    color: readable(options.color) ?? defaultColor,
    cornerColor: readable(options.cornerColor),
    gradientColor: readable(options.gradientColor)
  }
}

/** Clockwise rectangle in drawing units, with one radius per corner. */
const rectPath = (x: number, y: number, width: number, height: number, radii: CornerRadii): string => {
  const [topLeft, topRight, bottomRight, bottomLeft] = radii

  const arc = (radius: number, dx: number, dy: number): string =>
    radius > 0 ? `a${radius} ${radius} 0 0 1 ${dx * radius} ${dy * radius}` : ''

  return [
    `M${x + topLeft} ${y}h${width - topLeft - topRight}`,
    arc(topRight, 1, 1),
    `v${height - topRight - bottomRight}`,
    arc(bottomRight, -1, 1),
    `h${bottomRight + bottomLeft - width}`,
    arc(bottomLeft, -1, -1),
    `v${bottomLeft + topLeft - height}`,
    arc(topLeft, 1, -1),
    'z'
  ].join('')
}

const evenRadii = (radius: number): CornerRadii => [radius, radius, radius, radius]

/** Separate modules still fill most of their cell: scanners misread dense codes once the gaps get wider. */
const modulePaths: Record<'rounded' | 'dots' | 'leaf', (x: number, y: number) => string> = {
  dots: (x, y) => rectPath(x, y, 40, 40, evenRadii(20)),
  leaf: (x, y) => rectPath(x + 1, y + 1, 38, 38, [18, 0, 18, 0]),
  rounded: (x, y) => rectPath(x + 1, y + 1, 38, 38, evenRadii(12))
}

const tilePath = (isDark: ModuleTest, side: number, drawModule: (x: number, y: number) => string): string => {
  const paths: string[] = []

  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      if (isDark(x, y)) paths.push(drawModule(x * unit, y * unit))
    }
  }

  return paths.join('')
}

/** One rounded bar for each vertical run of dark modules. */
const barPath = (isDark: ModuleTest, side: number): string => {
  const paths: string[] = []

  for (let x = 0; x < side; x += 1) {
    let start = 0

    while (start < side) {
      let end = start

      while (end < side && isDark(x, end)) end += 1

      if (end > start) {
        paths.push(rectPath(x * unit + 2, start * unit + 1, 36, (end - start) * unit - 2, evenRadii(18)))
      }

      start = end + 1
    }
  }

  return paths.join('')
}

interface OutlineCorner {
  /** Modules between the previous corner and this one. */
  length: number
  /** Direction in, as a unit step. */
  dx: number
  dy: number
  clockwise: boolean
}

/**
 * Walks one edge of a connected group of modules, keeping the dark side on the right. Groups that
 * touch only at a corner stay separate.
 */
const traceOutline = (isDark: ModuleTest, startX: number, startY: number, visited: Set<string>): OutlineCorner[] => {
  const corners: OutlineCorner[] = []
  let x = startX
  let y = startY
  let dx = 1
  let dy = 0
  let length = 0

  do {
    if (dx === 1) visited.add(`${x} ${y}`)

    x += dx

    y += dy

    length += 1

    // The two modules ahead: one continues the group, the other sits across the edge.
    const aheadX = dx === 1 || dy === -1 ? x : x - 1
    const aheadY = dx === 1 || dy === 1 ? y : y - 1
    const acrossX = dx === 1 || dy === 1 ? x : x - 1
    const acrossY = dx === -1 || dy === 1 ? y : y - 1
    const clockwise = !isDark(aheadX, aheadY)

    if (clockwise || isDark(acrossX, acrossY)) {
      corners.push({ clockwise, dx, dy, length })

      const turn = clockwise ? 1 : -1
      const nextX = -dy * turn

      dy = dx * turn

      dx = nextX

      length = 0
    }
  } while (x !== startX || y !== startY || dx !== 1)

  return corners
}

/** Draws connected modules as one shape, so neighbors meet without hairline gaps. */
const outlinePath = (isDark: ModuleTest, side: number, radius: number): string => {
  const paths: string[] = []
  const visited = new Set<string>()

  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      if (!isDark(x, y) || isDark(x, y - 1) || visited.has(`${x} ${y}`)) continue

      paths.push(`M${x * unit + radius} ${y * unit}`)

      for (const { clockwise, dx, dy, length } of traceOutline(isDark, x, y, visited)) {
        const distance = length * unit - radius * 2

        if (distance > 0) paths.push(dy === 0 ? `h${dx * distance}` : `v${dy * distance}`)

        if (radius > 0) {
          const turn = clockwise ? 1 : -1
          const endX = (dx - dy * turn) * radius
          const endY = (dy + dx * turn) * radius

          paths.push(`a${radius} ${radius} 0 0 ${clockwise ? 1 : 0} ${endX} ${endY}`)
        }
      }

      paths.push('z')
    }
  }

  return paths.join('')
}

const shapePath = (shape: LumenQRCodeShape, isDark: ModuleTest, side: number): string => {
  switch (shape) {
    case 'square':
      return outlinePath(isDark, side, 0)
    case 'fluid':
      return outlinePath(isDark, side, 20)
    case 'bars':
      return barPath(isDark, side)
    default:
      return tilePath(isDark, side, modulePaths[shape])
  }
}

/** Radii of a marker's outer edge, inner edge and center, in drawing units. */
const markerRadii: Record<LumenQRCodeCorners, Record<'finder' | 'alignment', readonly [number, number, number]>> = {
  circle: { alignment: [100, 60, 20], finder: [140, 100, 60] },
  leaf: { alignment: [56, 24, 12], finder: [80, 44, 28] },
  rounded: { alignment: [56, 24, 12], finder: [88, 52, 32] },
  square: { alignment: [0, 0, 0], finder: [0, 0, 0] }
}

interface Marker {
  /** Top left module. */
  x: number
  y: number
  /** Modules per side: 7 for a position marker, 5 for an alignment mark. */
  size: 5 | 7
  /** Corner a `leaf` marker keeps sharp, as an index into `CornerRadii`. */
  sharp: number
}

/** A ring with a solid center. The ring's hole relies on the even-odd fill rule. */
const markerPath = ({ sharp, size, x, y }: Marker, corners: LumenQRCodeCorners): string => {
  const radii = markerRadii[corners][size === 7 ? 'finder' : 'alignment']

  const square = (inset: number, radius: number): string => {
    const side = (size - inset * 2) * unit
    const at = (index: number): number => (corners === 'leaf' && index === sharp ? 0 : radius)

    return rectPath((x + inset) * unit, (y + inset) * unit, side, side, [at(0), at(1), at(2), at(3)])
  }

  return square(0, radii[0]) + square(1, radii[1]) + square(2, radii[2])
}

const findMarkers = ({ size, types }: QrCodeGenerateResult): Marker[] => {
  const markers: Marker[] = [
    { sharp: 2, size: 7, x: 0, y: 0 },
    { sharp: 3, size: 7, x: size - 7, y: 0 },
    { sharp: 1, size: 7, x: 0, y: size - 7 }
  ]

  const isAlignment = (x: number, y: number): boolean => types[y]?.[x] === QrCodeDataType.Alignment

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (isAlignment(x, y) && !isAlignment(x - 1, y) && !isAlignment(x, y - 1)) {
        markers.push({ sharp: 0, size: 5, x, y })
      }
    }
  }

  return markers
}

/** A centered square of modules left out for the logo. */
interface Clearing {
  start: number
  end: number
}

/**
 * Room for the logo: an odd number of modules, so it stays centered, with half a module of margin on
 * each side. At most 22% of the width, which spends under three quarters of level `H` in every version.
 */
const clearLogo = (side: number, logoSize: number | undefined): Clearing => {
  const share = Number.isFinite(logoSize) ? Math.min(0.22, Math.max(0.1, logoSize ?? 0)) : 0.2
  const wanted = Math.ceil(side * share + 1)
  const modules = wanted % 2 === 0 ? wanted + 1 : wanted

  return { end: (side + modules) / 2, start: (side - modules) / 2 }
}

const overlaps = ({ end, start }: Clearing, { size, x, y }: Marker): boolean =>
  x < end && y < end && x + size > start && y + size > start

const escapeAttribute = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const createGradient = (
  gradient: LumenQRCodeGradient,
  side: number,
  from: string,
  to: string
): LumenQRCodeDrawingGradient => {
  // The id names its colors, so several files inlined in one page can't pick up each other's gradient.
  const id = `lumen-qr-${gradient}-${from.slice(1)}-${to.slice(1)}-${side}`

  // The radial blend reaches the outer edge of the position markers instead of the corners of the drawing.
  return gradient === 'radial'
    ? { cx: side / 2, cy: side / 2, from, id, r: side / 2, to, type: 'radial' }
    : { from, id, to, type: 'linear', x1: 0, x2: side, y1: 0, y2: side }
}

const gradientMarkup = (gradient: LumenQRCodeDrawingGradient): string => {
  const { from, id, to } = gradient
  const stops = `<stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/>`

  return gradient.type === 'radial'
    ? `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${gradient.cx}" cy="${gradient.cy}" r="${gradient.r}">${stops}</radialGradient></defs>`
    : `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${gradient.x1}" y1="${gradient.y1}" x2="${gradient.x2}" y2="${gradient.y2}">${stops}</linearGradient></defs>`
}

const encodeModules = (
  value: string,
  correction: LumenQRCodeCorrection | undefined,
  logo: boolean
): QrCodeGenerateResult | undefined => {
  const ecc = logo ? 'H' : (oneOf(lumenQRCodeCorrections, correction) ?? 'L')

  try {
    // Version 3 is the smallest code that keeps a comfortable margin of error correction under a logo.
    return encode(value, { boostEcc: true, border: 0, ecc, minVersion: logo ? 3 : 1 })
  } catch {
    return undefined
  }
}

/** The level is stored next to the top left marker, masked with a fixed pattern. */
const readCorrection = ({ data }: QrCodeGenerateResult): LumenQRCodeCorrection => {
  const high = data[8]?.[0] !== true
  const low = data[8]?.[1] === true

  if (high) return low ? 'Q' : 'H'

  return low ? 'L' : 'M'
}

/**
 * Encodes `value` offline and describes the styled drawing as plain data: paths, colors, gradient and
 * the logo clearing, in whole drawing units. Invalid options fall back to their defaults, and a color
 * scanners can't read falls back to black on white. `createLumenQRCode` serializes this model to SVG.
 */
export const createLumenQRCodeDrawing = (
  value: string,
  options: LumenQRCodeDrawingOptions = {}
): LumenQRCodeDrawingResult => {
  if (typeof value !== 'string' || value.length === 0) return { reason: 'empty', status: 'error' }

  const withLogo = options.logo === true

  // The longest QR code holds 7089 digits, so longer input never reaches the encoder.
  const code = value.length > maxTextLength ? undefined : encodeModules(value, options.correction, withLogo)

  if (!code) return { reason: 'capacity', status: 'error' }

  const { quietZone: requestedQuietZone = 4 } = options

  const quietZone =
    Number.isInteger(requestedQuietZone) && requestedQuietZone >= 0 && requestedQuietZone <= maxQuietZone
      ? requestedQuietZone
      : 4

  const dimension = code.size + quietZone * 2
  const side = dimension * unit
  const shape = oneOf(lumenQRCodeShapes, options.shape) ?? 'square'
  const corners = oneOf(lumenQRCodeCorners, options.corners) ?? matchingCorners[shape]
  const clearing = withLogo ? clearLogo(code.size, options.logoSize) : undefined

  const isCleared: ModuleTest = (x, y) =>
    clearing !== undefined && Math.min(x, y) >= clearing.start && Math.max(x, y) < clearing.end

  // An alignment mark the logo cuts into is drawn as ordinary modules, so what is left of it still helps.
  const markers = findMarkers(code).filter(marker => !clearing || !overlaps(clearing, marker))

  const inMarker: ModuleTest = (x, y) =>
    markers.some(marker => x >= marker.x && x < marker.x + marker.size && y >= marker.y && y < marker.y + marker.size)

  const isDark: ModuleTest = (x, y) =>
    code.data[y - quietZone]?.[x - quietZone] === true &&
    !inMarker(x - quietZone, y - quietZone) &&
    !isCleared(x - quietZone, y - quietZone)

  const { background, color, cornerColor, gradientColor } = resolveColors(options)
  const gradientStyle = oneOf(lumenQRCodeGradients, options.gradient) ?? 'linear'
  const gradient = gradientColor ? createGradient(gradientStyle, side, color, gradientColor) : undefined
  const fill = gradient ? `url(#${gradient.id})` : color

  const cornerPath = markers
    .map(marker => markerPath({ ...marker, x: marker.x + quietZone, y: marker.y + quietZone }, corners))
    .join('')

  const logoSide = clearing ? (clearing.end - clearing.start - 1) * unit : 0
  const logoStart = (side - logoSide) / 2

  return {
    background,
    correction: readCorrection(code),
    corners: { d: cornerPath, fill: cornerColor ?? fill },
    dimension,
    modules: { d: shapePath(shape, isDark, dimension), fill },
    side,
    status: 'ready',
    ...(gradient ? { gradient } : {}),
    ...(clearing ? { logo: { size: logoSide, x: logoStart, y: logoStart } } : {})
  }
}

/** Writes the drawing as SVG markup, without the closing tag, so a logo image can follow. */
const drawingMarkup = ({ background, corners, gradient, modules, side }: LumenQRCodeDrawing): string =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}">`,
    gradient ? gradientMarkup(gradient) : '',
    `<rect fill="${background}" width="${side}" height="${side}"/>`,
    `<path fill="${modules.fill}" d="${modules.d}"/>`,
    `<path fill="${corners.fill}" fill-rule="evenodd" d="${corners.d}"/>`
  ].join('')

/**
 * Encodes `value` offline and draws it as SVG. Invalid options fall back to their defaults, and a
 * color scanners can't read falls back to black on white.
 */
export const createLumenQRCode = (value: string, options: LumenQRCodeOptions = {}): LumenQRCodeResult => {
  const { logo: logoUrl } = options
  const hasLogoUrl = typeof logoUrl === 'string' && logoUrl.length > 0
  const drawing = createLumenQRCodeDrawing(value, { ...options, logo: hasLogoUrl })

  if (drawing.status !== 'ready') return drawing

  const markup = drawingMarkup(drawing)

  const result: LumenQRCodeReady = {
    background: drawing.background,
    correction: drawing.correction,
    dimension: drawing.dimension,
    src: `data:image/svg+xml;utf8,${encodeURIComponent(`${markup}</svg>`)}`,
    status: 'ready',
    svg: `${markup}</svg>`
  }

  const { logo, side } = drawing

  if (!hasLogoUrl || !logo) return result

  return {
    ...result,
    logoWidth: Math.round((logo.size / side) * 10000) / 100,
    svg: `${markup}<image href="${escapeAttribute(logoUrl)}" x="${logo.x}" y="${logo.y}" width="${logo.size}" height="${logo.size}"/></svg>`
  }
}

/** What a scanned code should do. Text and web addresses need no helper: encode them as they are. */
export type LumenQRCodeContent =
  | { type: 'wifi'; ssid: string; password?: string | undefined; security?: 'WPA' | 'WEP'; hidden?: boolean }
  | {
      type: 'contact'
      name: string
      organization?: string | undefined
      jobTitle?: string | undefined
      phone?: string | undefined
      email?: string | undefined
      url?: string | undefined
    }
  | { type: 'email'; address: string; subject?: string | undefined; body?: string | undefined }
  | { type: 'phone'; number: string }
  | { type: 'sms'; number: string; message?: string | undefined }
  | { type: 'location'; latitude: number; longitude: number }

const escapeWifi = (value: string): string => value.replaceAll(/[\\;,":]/gu, character => `\\${character}`)

const escapeContact = (value: string): string =>
  value.replaceAll(/[\\;,]/gu, character => `\\${character}`).replaceAll(/\r\n|\r|\n/gu, String.raw`\n`)

/** Keeps the characters a dialer understands. */
const phoneDigits = (number: string): string => number.replaceAll(/[^\d+*#]/gu, '')

const contactValue = (content: Extract<LumenQRCodeContent, { type: 'contact' }>): string => {
  const fields: readonly (readonly [string, string | undefined])[] = [
    ['ORG', content.organization],
    ['TITLE', content.jobTitle],
    ['TEL', content.phone && phoneDigits(content.phone)],
    ['EMAIL', content.email],
    ['URL', content.url]
  ]

  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeContact(content.name)};;;;`,
    `FN:${escapeContact(content.name)}`,
    ...fields.flatMap(([name, value]) => (value ? [`${name}:${escapeContact(value)}`] : [])),
    'END:VCARD'
  ].join('\r\n')
}

const emailValue = ({ address, body, subject }: Extract<LumenQRCodeContent, { type: 'email' }>): string => {
  const query = [
    subject ? `subject=${encodeURIComponent(subject)}` : '',
    body ? `body=${encodeURIComponent(body)}` : ''
  ].filter(Boolean)

  const recipient = encodeURIComponent(address).replaceAll('%40', '@')

  return `mailto:${recipient}${query.length > 0 ? `?${query.join('&')}` : ''}`
}

const wifiValue = (content: Extract<LumenQRCodeContent, { type: 'wifi' }>): string => {
  const { hidden, password, security = 'WPA', ssid } = content
  const access = password
    ? `T:${security};S:${escapeWifi(ssid)};P:${escapeWifi(password)}`
    : `T:nopass;S:${escapeWifi(ssid)}`

  return `WIFI:${access};${hidden ? 'H:true;' : ''};`
}

/** Builds the text phones recognize for a Wi-Fi network, contact, email, call, message or place. */
export const createLumenQRCodeValue = (content: LumenQRCodeContent): string => {
  switch (content.type) {
    case 'wifi':
      return wifiValue(content)
    case 'contact':
      return contactValue(content)
    case 'email':
      return emailValue(content)
    case 'phone':
      return `tel:${phoneDigits(content.number)}`
    case 'sms':
      return `SMSTO:${phoneDigits(content.number)}:${content.message ?? ''}`
    case 'location':
      return `geo:${content.latitude},${content.longitude}`
  }
}
