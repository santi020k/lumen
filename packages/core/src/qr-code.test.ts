import { encode } from 'uqr'
import { describe, expect, it, test } from 'vitest'

import {
  createLumenQRCode,
  createLumenQRCodeDrawing,
  createLumenQRCodeValue,
  isLumenQRCodeColorReadable,
  type LumenQRCodeDrawing,
  type LumenQRCodeDrawingGradient,
  type LumenQRCodeDrawingOptions,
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

const model = (value: string, options?: LumenQRCodeDrawingOptions): LumenQRCodeDrawing => {
  const result = createLumenQRCodeDrawing(value, options)

  if (result.status !== 'ready') throw new Error(`Expected a drawing model, got ${result.reason}`)

  return result
}

const gradientXml = (gradient: LumenQRCodeDrawingGradient): string => {
  const stops = `<stop stop-color="${gradient.from}"/><stop offset="1" stop-color="${gradient.to}"/>`

  return gradient.type === 'radial'
    ? `<defs><radialGradient id="${gradient.id}" gradientUnits="userSpaceOnUse" cx="${gradient.cx}" cy="${gradient.cy}" r="${gradient.r}">${stops}</radialGradient></defs>`
    : `<defs><linearGradient id="${gradient.id}" gradientUnits="userSpaceOnUse" x1="${gradient.x1}" y1="${gradient.y1}" x2="${gradient.x2}" y2="${gradient.y2}">${stops}</linearGradient></defs>`
}

/** The SVG document the published format promises for a drawing model, written out independently. */
const expectedSvg = (drawing: LumenQRCodeDrawing, logoHref?: string): string => {
  const { background, corners, gradient, logo, modules, side } = drawing
  const image =
    logo && logoHref !== undefined
      ? `<image href="${logoHref}" x="${logo.x}" y="${logo.y}" width="${logo.size}" height="${logo.size}"/>`
      : ''

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}">`,
    gradient ? gradientXml(gradient) : '',
    `<rect fill="${background}" width="${side}" height="${side}"/>`,
    `<path fill="${modules.fill}" d="${modules.d}"/>`,
    `<path fill="${corners.fill}" fill-rule="evenodd" d="${corners.d}"/>`,
    image,
    '</svg>'
  ].join('')
}

describe('createLumenQRCodeDrawing', () => {
  it('serializes to the same SVG and data URL as createLumenQRCode for every style', () => {
    const styles: Omit<LumenQRCodeOptions, 'logo'>[] = [
      {},
      { quietZone: 0 },
      { quietZone: 9 },
      { correction: 'H' },
      { color: '#1d4ed8', gradientColor: '#7c3aed' },
      { color: '#1d4ed8', gradient: 'radial', gradientColor: '#7c3aed' },
      { cornerColor: '#b91c1c', gradientColor: '#7c3aed' },
      { background: '#faf5ff', color: '#4c1d95' },
      ...lumenQRCodeShapes.flatMap(shape => lumenQRCodeCorners.map(corners => ({ corners, shape })))
    ]

    for (const options of styles) {
      const drawing = model(address, options)
      const ready = draw(address, options)
      const svg = expectedSvg(drawing)

      expect(ready.svg).toBe(svg)
      expect(ready.src).toBe(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`)
      expect(ready).toMatchObject({
        background: drawing.background,
        correction: drawing.correction,
        dimension: drawing.dimension
      })
      expect(ready.logoWidth).toBeUndefined()
    }
  })

  it('reserves the same logo square that createLumenQRCode fills', () => {
    const drawing = model('Lumen', { logo: true, logoSize: 0.2 })
    const ready = draw('Lumen', { logo: '/logo.svg?a=1&b="2"', logoSize: 0.2 })
    const logo = drawing.logo

    if (!logo) throw new Error('Expected a logo clearing')

    expect(drawing.correction).toBe('H')
    expect(drawing.dimension).toBe(37)
    expect(logo.x).toBe(logo.y)
    expect(logo.x * 2 + logo.size).toBe(drawing.side)
    expect(logo.size % 40).toBe(0)
    expect(ready.svg).toBe(expectedSvg(drawing, '/logo.svg?a=1&amp;b=&quot;2&quot;'))
    // The image URL stays out of the data URL, which browsers load as an image.
    expect(ready.src).toBe(`data:image/svg+xml;utf8,${encodeURIComponent(expectedSvg(drawing))}`)
    expect(ready.logoWidth).toBe(Math.round((logo.size / drawing.side) * 10000) / 100)
    expect(model('Lumen', { logo: true, logoSize: 5 }).logo).toEqual(
      model('Lumen', { logo: true, logoSize: 0.22 }).logo
    )
  })

  it('treats only `true` as a logo and leaves absent parts out of the model', () => {
    const plain = model(address)

    expect('gradient' in plain).toBe(false)
    expect('logo' in plain).toBe(false)
    expect(model(address, { logo: false })).toEqual(plain)
    expect(model(address, { logo: undefined })).toEqual(plain)
    expect(draw(address, { logo: '' }).svg).toBe(expectedSvg(plain))
  })

  it('describes gradients in user-space drawing units', () => {
    const linear = model(address, { color: '#1d4ed8', gradientColor: '#7c3aed' })
    const radial = model(address, { color: '#1d4ed8', gradient: 'radial', gradientColor: '#7c3aed' })

    expect(linear.gradient).toEqual({
      from: '#1d4ed8',
      id: `lumen-qr-linear-1d4ed8-7c3aed-${linear.side}`,
      to: '#7c3aed',
      type: 'linear',
      x1: 0,
      x2: linear.side,
      y1: 0,
      y2: linear.side
    })
    expect(radial.gradient).toEqual({
      cx: radial.side / 2,
      cy: radial.side / 2,
      from: '#1d4ed8',
      id: `lumen-qr-radial-1d4ed8-7c3aed-${radial.side}`,
      r: radial.side / 2,
      to: '#7c3aed',
      type: 'radial'
    })
    expect(linear.modules.fill).toBe(`url(#${linear.gradient?.id ?? ''})`)
    expect(linear.corners.fill).toBe(linear.modules.fill)
    expect(model(address, { cornerColor: '#b91c1c', gradientColor: '#7c3aed' }).corners.fill).toBe('#b91c1c')
  })

  it('returns data, not markup, even for hostile input', () => {
    const drawing = model(address, {
      background: '"><script>',
      color: '"/><path d="M0 0',
      cornerColor: 'red" onload="alert(1)',
      gradientColor: 'url(#x)',
      logo: true
    })

    const strings = [
      drawing.background,
      drawing.modules.fill,
      drawing.modules.d,
      drawing.corners.fill,
      drawing.corners.d
    ]

    for (const text of strings) expect(text).not.toMatch(/[<>"]/u)

    expect(drawing).toMatchObject({ background: '#ffffff', modules: { fill: '#000000' }, corners: { fill: '#000000' } })
    expect(drawing.gradient).toBeUndefined()
  })

  it('reports values it cannot encode', () => {
    expect(createLumenQRCodeDrawing('')).toEqual({ reason: 'empty', status: 'error' })
    expect(createLumenQRCodeDrawing('a'.repeat(3000))).toEqual({ reason: 'capacity', status: 'error' })
    expect(createLumenQRCodeDrawing('a'.repeat(5_000_000))).toEqual({ reason: 'capacity', status: 'error' })
    expect(createLumenQRCodeDrawing('🌞'.repeat(1000), { logo: true })).toEqual({ reason: 'capacity', status: 'error' })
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
