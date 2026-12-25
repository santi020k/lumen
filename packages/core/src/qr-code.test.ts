import { encode } from 'uqr'
import { describe, expect, it, test } from 'vitest'

import {
  createLumenQRCode,
  createLumenQRCodeValue,
  isLumenQRCodeColorReadable,
  type LumenQRCodeOptions,
  type LumenQRCodeReady,
  lumenQRCodeCorners,
  lumenQRCodeShapes
} from './qr-code.js'

const address = 'https://lumen.santi020k.com'

const draw = (value: string, options?: LumenQRCodeOptions): LumenQRCodeReady => {
  const result = createLumenQRCode(value, options)

  if (result.status !== 'ready') throw new Error(`Expected a drawing, got ${result.reason}`)

  return result
}

/** The path data of the modules and of the corners, in that order. */
const paths = (svg: string): string[] =>
  svg
    .split(' d="')
    .slice(1)
    .map(part => part.slice(0, part.indexOf('"')))

/**
 * Vertical edges of a path made of straight lines, as `[x, top, bottom]` in modules. Counting the
 * edges left of a point tells whether it is inside, by the even-odd rule.
 */
const verticalEdges = (path: string): [x: number, top: number, bottom: number][] => {
  const edges: [number, number, number][] = []
  let x = 0
  let y = 0

  for (const [, command, first, second] of path.matchAll(/([Mhv])(-?\d+)(?: (-?\d+))?/gu)) {
    const amount = Number(first) / 40

    if (command === 'M') {
      x = amount
      y = Number(second) / 40
    } else if (command === 'h') {
      x += amount
    } else {
      edges.push([x, Math.min(y, y + amount), Math.max(y, y + amount)])
      y += amount
    }
  }

  return edges
}

describe('createLumenQRCode', () => {
  it.each([
    ['a short value', 'Lumen'],
    ['a web address', address],
    ['several alignment marks', 'https://example.com/'.repeat(12)]
  ])('draws every module of %s', (_, value) => {
    const { dimension, svg } = draw(value, { quietZone: 2 })
    const expected = encode(value, { boostEcc: true, border: 2, ecc: 'L' })
    const edges = paths(svg).flatMap(verticalEdges)

    const drawn = expected.data.map((row, y) =>
      row.map((_dark, x) => edges.filter(edge => edge[0] <= x && edge[1] <= y && edge[2] > y).length % 2 === 1)
    )

    expect(dimension).toBe(expected.size)
    expect(drawn).toEqual(expected.data)
  })

  it('draws every shape and corner combination in whole units', () => {
    const drawings = lumenQRCodeShapes.flatMap(shape =>
      lumenQRCodeCorners.map(corners => draw(address, { corners, shape }).svg)
    )

    expect(new Set(drawings).size).toBe(lumenQRCodeShapes.length * lumenQRCodeCorners.length)

    for (const svg of drawings) {
      for (const path of paths(svg)) expect(path).toMatch(/^[ahv\dMz -]+$/u)
    }
  })

  it('matches the corners to the shape unless they are set', () => {
    expect(draw(address, { shape: 'dots' }).svg).toBe(draw(address, { corners: 'circle', shape: 'dots' }).svg)
    expect(draw(address, { shape: 'dots' }).svg).not.toBe(draw(address, { corners: 'square', shape: 'dots' }).svg)
  })

  it('uses spare room for stronger error correction', () => {
    const plain = draw(address)

    expect(plain.dimension).toBe(encode(address, { border: 4, ecc: 'L' }).size)
    expect(draw('0123456789').correction).toBe('H')
    expect(draw(address, { correction: 'Q' }).correction).toMatch(/^[QH]$/u)
  })

  it('leaves room for a logo at the strongest correction', () => {
    const { correction, dimension, logoWidth, src, svg } = draw('Lumen', { logo: '/logo.svg?a=1&b="2"' })

    expect(correction).toBe('H')
    // Version 3 has 29 modules, plus the quiet zone.
    expect(dimension).toBe(37)
    expect(logoWidth).toBeCloseTo((6 / 37) * 100, 1)
    expect(svg).toContain('<image href="/logo.svg?a=1&amp;b=&quot;2&quot;"')
    expect(decodeURIComponent(src)).not.toContain('<image')
  })

  it('keeps the logo within what error correction can restore', () => {
    const share = (logoSize: number): number => {
      const { dimension, logoWidth = 0 } = draw(address, { logo: '/logo.svg', logoSize, quietZone: 0 })

      return (logoWidth / 100) * dimension
    }

    expect(share(5)).toBe(share(0.22))
    expect(share(-1)).toBe(share(0.1))
    expect(share(Number.NaN)).toBe(share(0.2))
  })

  it('falls back to colors scanners can read', () => {
    const { background, svg } = draw(address, {
      background: '#222222',
      color: '#ffe600',
      cornerColor: 'red" onload="alert(1)',
      gradientColor: '#eeeeee'
    })

    expect(background).toBe('#ffffff')
    expect(svg.match(/fill="[^"]*"/gu)).toEqual(['fill="#ffffff"', 'fill="#000000"', 'fill="#000000"'])
    expect(svg).not.toContain('onload')
  })

  it('blends the modules and corners along one gradient', () => {
    const { svg } = draw(address, { color: '#4c1d95', gradient: 'radial', gradientColor: '#be185d' })
    const id = /<radialGradient id="([^"]+)"/u.exec(svg)?.[1]

    expect(id).toBeTruthy()
    expect(svg.split(`fill="url(#${id})"`)).toHaveLength(3)
    expect(draw(address, { color: '#4c1d95', gradientColor: '#be185d' }).svg).toContain('<linearGradient')
  })

  it('replaces an invalid quiet zone with the standard one', () => {
    const { dimension } = draw(address, { quietZone: 4 })

    for (const quietZone of [-1, 1.5, 33, Number.NaN]) expect(draw(address, { quietZone }).dimension).toBe(dimension)

    expect(draw(address, { quietZone: 0 }).dimension).toBe(dimension - 8)
  })

  it('reports values it cannot encode', () => {
    expect(createLumenQRCode('')).toEqual({ reason: 'empty', status: 'error' })
    expect(createLumenQRCode('a'.repeat(3000))).toEqual({ reason: 'capacity', status: 'error' })
    expect(createLumenQRCode('a'.repeat(5_000_000))).toEqual({ reason: 'capacity', status: 'error' })
  })
})

test('isLumenQRCodeColorReadable needs opaque dark-on-light hex colors', () => {
  expect(isLumenQRCodeColorReadable('#000')).toBe(true)
  expect(isLumenQRCodeColorReadable('#7c3aed', '#faf5ff')).toBe(true)
  expect(isLumenQRCodeColorReadable('#fff', '#000')).toBe(false)
  expect(isLumenQRCodeColorReadable('#00000080')).toBe(false)
  expect(isLumenQRCodeColorReadable('black')).toBe(false)
})

describe('createLumenQRCodeValue', () => {
  it('escapes Wi-Fi names and passwords', () => {
    expect(createLumenQRCodeValue({ password: 'p;a:s,s\\"', ssid: 'Café; 2', type: 'wifi' })).toBe(
      String.raw`WIFI:T:WPA;S:Café\; 2;P:p\;a\:s\,s\\\";;`
    )
    expect(createLumenQRCodeValue({ hidden: true, ssid: 'Guest', type: 'wifi' })).toBe('WIFI:T:nopass;S:Guest;H:true;;')
  })

  it('builds a contact card without empty fields', () => {
    expect(
      createLumenQRCodeValue({
        name: 'Ada\nLovelace',
        organization: 'Engines, Inc.',
        phone: '+44 (20) 7946',
        type: 'contact'
      })
    ).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        String.raw`N:Ada\nLovelace;;;;`,
        String.raw`FN:Ada\nLovelace`,
        String.raw`ORG:Engines\, Inc.`,
        'TEL:+44207946',
        'END:VCARD'
      ].join('\r\n')
    )
  })

  it('builds email, phone, message and location links', () => {
    expect(
      createLumenQRCodeValue({ address: 'hi+a?b@example.com', body: 'A & B', subject: 'Hello', type: 'email' })
    ).toBe('mailto:hi%2Ba%3Fb@example.com?subject=Hello&body=A%20%26%20B')
    expect(createLumenQRCodeValue({ number: '+57 300 123', type: 'phone' })).toBe('tel:+57300123')
    expect(createLumenQRCodeValue({ message: 'On my way', number: '300-123', type: 'sms' })).toBe(
      'SMSTO:300123:On my way'
    )
    expect(createLumenQRCodeValue({ latitude: 6.2442, longitude: -75.5812, type: 'location' })).toBe(
      'geo:6.2442,-75.5812'
    )
  })
})
