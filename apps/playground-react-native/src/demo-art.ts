import { type LumenTheme, useLumenTheme } from '@santi020k/lumen-react-native'
import { useMemo } from 'react'
import type { ImageURISource } from 'react-native'

/**
 * Token-based demo art. Image, avatar, media and comparison demos need raster sources that work on
 * iOS, Android and web, so the playground paints small PNG scenes from the active theme's brand and
 * accent colors instead of shipping saturated placeholder photos. The PNG uses stored (uncompressed)
 * deflate blocks, which every platform decoder accepts and which needs no compression library.
 */

type Rgb = readonly [number, number, number]

const black: Rgb = [0, 0, 0]
const white: Rgb = [255, 255, 255]
const neutral: Rgb = [128, 128, 128]

export const parseDemoArtColor = (value: string): Rgb => {
  const match = /^#([\da-f]{6})$/iu.exec(value)

  if (!match?.[1]) return neutral

  const hex = Number.parseInt(match[1], 16)

  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
}

const mix = (first: Rgb, second: Rgb, weight: number): Rgb => [
  first[0] + (second[0] - first[0]) * weight,
  first[1] + (second[1] - first[1]) * weight,
  first[2] + (second[2] - first[2]) * weight
]

const clamp = (value: number): number => Math.min(1, Math.max(0, value))

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const amount = clamp((value - edge0) / (edge1 - edge0))

  return amount * amount * (3 - 2 * amount)
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index

  for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xed_b8_83_20 ^ (crc >>> 1) : crc >>> 1

  return crc >>> 0
})

const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xff_ff_ff_ff

  for (const byte of bytes) crc = (crcTable[(crc ^ byte) & 255] ?? 0) ^ (crc >>> 8)

  return (crc ^ 0xff_ff_ff_ff) >>> 0
}

const adler32 = (bytes: Uint8Array): number => {
  let first = 1
  let second = 0

  for (const byte of bytes) {
    first = (first + byte) % 65_521
    second = (second + first) % 65_521
  }

  return ((second << 16) | first) >>> 0
}

const uint32 = (value: number): number[] => [
  (value >>> 24) & 255,
  (value >>> 16) & 255,
  (value >>> 8) & 255,
  value & 255
]

const chunk = (type: 'IHDR' | 'IDAT' | 'IEND', data: Uint8Array): number[] => {
  const typed = new Uint8Array(4 + data.length)

  // PNG chunk identifiers are exactly four ASCII bytes, not display text.
  for (let index = 0; index < 4; index += 1) typed[index] = type.charCodeAt(index)
  typed.set(data, 4)

  return [...uint32(data.length), ...typed, ...uint32(crc32(typed))]
}

const maximumStoredBlock = 65_535

const storedDeflate = (raw: Uint8Array): Uint8Array => {
  const blocks = Math.max(1, Math.ceil(raw.length / maximumStoredBlock))
  const output = new Uint8Array(2 + raw.length + blocks * 5 + 4)
  let offset = 0

  output[offset++] = 0x78
  output[offset++] = 0x01

  for (let block = 0; block < blocks; block += 1) {
    const start = block * maximumStoredBlock
    const length = Math.min(maximumStoredBlock, raw.length - start)

    output[offset++] = block === blocks - 1 ? 1 : 0
    output[offset++] = length & 255
    output[offset++] = (length >>> 8) & 255
    output[offset++] = ~length & 255
    output[offset++] = (~length >>> 8) & 255
    output.set(raw.subarray(start, start + length), offset)
    offset += length
  }

  output.set(uint32(adler32(raw)), offset)

  return output
}

/** Encodes RGB pixels (row-major, three bytes per pixel) as a PNG file. */
export const encodeDemoArtPng = (width: number, height: number, pixels: Uint8Array): Uint8Array => {
  if (pixels.length !== width * height * 3) throw new RangeError('Pixel data does not match the image size')

  const raw = new Uint8Array(height * (width * 3 + 1))

  for (let row = 0; row < height; row += 1) {
    const start = row * (width * 3 + 1)

    raw[start] = 0
    raw.set(pixels.subarray(row * width * 3, (row + 1) * width * 3), start + 1)
  }

  const header = new Uint8Array([...uint32(width), ...uint32(height), 8, 2, 0, 0, 0])

  return new Uint8Array([
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
    ...chunk('IHDR', header),
    ...chunk('IDAT', storedDeflate(raw)),
    ...chunk('IEND', new Uint8Array())
  ])
}

const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export const encodeDemoArtBase64 = (bytes: Uint8Array): string => {
  let output = ''

  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0
    const second = bytes[index + 1]
    const third = bytes[index + 2]
    const value = (first << 16) | ((second ?? 0) << 8) | (third ?? 0)

    output += base64Alphabet[(value >> 18) & 63] ?? ''
    output += base64Alphabet[(value >> 12) & 63] ?? ''
    output += second === undefined ? '=' : (base64Alphabet[(value >> 6) & 63] ?? '')
    output += third === undefined ? '=' : (base64Alphabet[value & 63] ?? '')
  }

  return output
}

export interface DemoArtPalette {
  accent: string
  brand: string
  brandSoft: string
}

export type DemoArtScene = 'landscape' | 'portrait'

const paint = (width: number, height: number, shade: (x: number, y: number) => Rgb, muted: boolean): Uint8Array => {
  const pixels = new Uint8Array(width * height * 3)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const color = shade((x + 0.5) / width, (y + 0.5) / height)
      // The muted scene reads as an unedited "before" photo: mostly gray with a hint of the palette.
      const luminance = color[0] * 0.2126 + color[1] * 0.7152 + color[2] * 0.0722
      const output = muted ? mix(color, [luminance, luminance, luminance], 0.82) : color
      const offset = (y * width + x) * 3

      pixels[offset] = Math.round(output[0])
      pixels[offset + 1] = Math.round(output[1])
      pixels[offset + 2] = Math.round(output[2])
    }
  }

  return pixels
}

const landscapeShade =
  (palette: DemoArtPalette, aspect: number) =>
  (x: number, y: number): Rgb => {
    const brand = parseDemoArtColor(palette.brand)
    const accent = parseDemoArtColor(palette.accent)
    const soft = parseDemoArtColor(palette.brandSoft)
    const horizon = mix(accent, soft, 0.55)
    let color = mix(mix(brand, black, 0.12), horizon, smoothstep(0, 0.66, y))
    const sunDistance = Math.hypot((x - 0.7) * aspect, y - 0.36)

    // The sun lightens the brand in both schemes, so it reads as light on dark-mode brand colors too.
    color = mix(color, mix(brand, white, 0.72), 1 - smoothstep(0.08, 0.2, sunDistance))

    const feather = 0.012
    const farRidge = 0.58 + Math.sin(x * 7.2 + 0.6) * 0.045 + Math.sin(x * 15.1) * 0.012

    color = mix(color, mix(mix(brand, accent, 0.5), black, 0.22), smoothstep(farRidge - feather, farRidge + feather, y))

    const nearRidge = 0.74 + Math.sin(x * 4.4 + 2.1) * 0.06

    return mix(color, mix(brand, black, 0.48), smoothstep(nearRidge - feather, nearRidge + feather, y))
  }

const portraitShade =
  (palette: DemoArtPalette) =>
  (x: number, y: number): Rgb => {
    const brand = parseDemoArtColor(palette.brand)
    const accent = parseDemoArtColor(palette.accent)
    const feather = 0.02
    const figure = mix(brand, white, 0.78)
    let color = mix(brand, accent, clamp((x + y) / 2))
    const head = Math.hypot(x - 0.5, y - 0.4)

    color = mix(color, figure, 1 - smoothstep(0.17 - feather, 0.17 + feather, head))

    const shoulders = Math.hypot((x - 0.5) / 1.25, y - 1.02)

    return mix(color, figure, 1 - smoothstep(0.4 - feather, 0.4 + feather, shoulders))
  }

const sceneSizes: Record<DemoArtScene, { height: number; width: number }> = {
  landscape: { height: 90, width: 160 },
  portrait: { height: 64, width: 64 }
}

/** Paints a token-colored scene and returns it as a PNG data URI source. */
export const createDemoArtSource = (
  scene: DemoArtScene,
  palette: DemoArtPalette,
  { muted = false }: { muted?: boolean } = {}
): ImageURISource => {
  const { height, width } = sceneSizes[scene]
  const shade = scene === 'portrait' ? portraitShade(palette) : landscapeShade(palette, width / height)
  const png = encodeDemoArtPng(width, height, paint(width, height, shade, muted))

  // No width or height on the source: React Native would apply them as the image's default size
  // and override the component's aspect-ratio layout.
  return { uri: `data:image/png;base64,${encodeDemoArtBase64(png)}` }
}

export interface DemoArt {
  landscape: ImageURISource
  landscapeMuted: ImageURISource
  portrait: ImageURISource
}

const paletteOf = (theme: LumenTheme): DemoArtPalette => ({
  accent: theme.colors.accent,
  brand: theme.colors.brand,
  brandSoft: theme.colors.brandSoft
})

/** Theme-aware demo art, repainted when the brand palette changes. */
export const useDemoArt = (): DemoArt => {
  const theme = useLumenTheme()
  const { accent, brand, brandSoft } = paletteOf(theme)

  return useMemo(() => {
    const palette = { accent, brand, brandSoft }

    return {
      landscape: createDemoArtSource('landscape', palette),
      landscapeMuted: createDemoArtSource('landscape', palette, { muted: true }),
      portrait: createDemoArtSource('portrait', palette)
    }
  }, [accent, brand, brandSoft])
}
