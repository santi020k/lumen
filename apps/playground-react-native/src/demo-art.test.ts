import { describe, expect, test as it, vi } from 'vitest'

import { createDemoArtSource, encodeDemoArtBase64, encodeDemoArtPng, parseDemoArtColor } from './demo-art'

// The art module only needs the theme hook at render time; keep native UI modules out of Node.
vi.mock('@santi020k/lumen-react-native', () => ({ useLumenTheme: () => undefined }))

const palette = { accent: '#6D2BCA', brand: '#4A2CDD', brandSoft: '#EFEDFD' }

const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xff_ff_ff_ff

  for (const byte of bytes) {
    crc ^= byte

    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xed_b8_83_20 ^ (crc >>> 1) : crc >>> 1
  }

  return (crc ^ 0xff_ff_ff_ff) >>> 0
}

const readUint32 = (bytes: Uint8Array, offset: number): number =>
  (((bytes[offset] ?? 0) << 24) |
    ((bytes[offset + 1] ?? 0) << 16) |
    ((bytes[offset + 2] ?? 0) << 8) |
    (bytes[offset + 3] ?? 0)) >>>
  0

const decodeBase64 = (value: string): Uint8Array => Uint8Array.from(atob(value), character => character.charCodeAt(0))

describe('demo art', () => {
  it('writes a valid PNG with checksummed IHDR, IDAT and IEND chunks', () => {
    const png = encodeDemoArtPng(2, 1, new Uint8Array([255, 0, 0, 0, 0, 255]))

    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])

    const types: string[] = []
    let offset = 8

    while (offset < png.length) {
      const length = readUint32(png, offset)
      const typed = png.subarray(offset + 4, offset + 8 + length)

      types.push(String.fromCharCode(...typed.subarray(0, 4)))

      expect(readUint32(png, offset + 8 + length)).toBe(crc32(typed))

      offset += 12 + length
    }

    expect(types).toEqual(['IHDR', 'IDAT', 'IEND'])
    expect(readUint32(png, 16)).toBe(2)
    expect(readUint32(png, 20)).toBe(1)
  })

  it('rejects pixel data that does not match the image size', () => {
    expect(() => encodeDemoArtPng(2, 2, new Uint8Array(3))).toThrow(RangeError)
  })

  it('encodes base64 with padding like the platform encoder', () => {
    for (const sample of [[], [1], [1, 2], [1, 2, 3], [250, 251, 252, 253]]) {
      const bytes = new Uint8Array(sample)

      expect(encodeDemoArtBase64(bytes)).toBe(btoa(String.fromCharCode(...bytes)))
    }
  })

  it('parses hex tokens and falls back to a neutral color', () => {
    expect(parseDemoArtColor('#4A2CDD')).toEqual([74, 44, 221])
    expect(parseDemoArtColor('hsl(250 72% 52%)')).toEqual([128, 128, 128])
  })

  it('paints theme scenes as PNG data URIs, with a muted before variant', () => {
    const vivid = createDemoArtSource('landscape', palette)
    const muted = createDemoArtSource('landscape', palette, { muted: true })
    const portrait = createDemoArtSource('portrait', palette)

    for (const source of [vivid, muted, portrait]) {
      expect(source.uri).toMatch(/^data:image\/png;base64,/u)
    }

    // Sources carry no size, so the image components keep their own aspect-ratio layout.
    expect(Object.keys(vivid)).toEqual(['uri'])
    expect(muted.uri).not.toBe(vivid.uri)

    const vividBytes = decodeBase64(vivid.uri?.split(',')[1] ?? '')
    const portraitBytes = decodeBase64(portrait.uri?.split(',')[1] ?? '')

    expect([readUint32(vividBytes, 16), readUint32(vividBytes, 20)]).toEqual([160, 90])
    expect([readUint32(portraitBytes, 16), readUint32(portraitBytes, 20)]).toEqual([64, 64])
  })
})
