import {
  createLumenQRCode,
  type LumenQRCodeOptions,
  lumenQRCodeCorners,
  lumenQRCodeShapes
} from '@santi020k/lumen-core/qr-code'
import { describe, expect, test as it } from 'vitest'

import {
  createLumenQRCodeDrawing,
  encodeLumenQRCode,
  type LumenQRCodeDrawing,
  type LumenQRCodeDrawingOptions,
  lumenQRCodePath
} from './qrcode-recipes.js'

const value = 'https://lumen.santi020k.com/qr'

const ready = (options: LumenQRCodeDrawingOptions = {}, input = value): LumenQRCodeDrawing => {
  const drawing = createLumenQRCodeDrawing(input, options)

  if (drawing.status !== 'ready') throw new Error(`Expected a drawing, got ${drawing.reason}`)

  return drawing
}

const coreSvg = (options: LumenQRCodeOptions, input = value): string => {
  const result = createLumenQRCode(input, { correction: 'M', quietZone: 4, ...options })

  if (result.status !== 'ready') throw new Error('Expected a core drawing')

  return result.svg
}

describe('styled QR drawing parity with the shared renderer', () => {
  it('matches the shared paths for every shape and corner style', () => {
    for (const shape of lumenQRCodeShapes) {
      for (const corners of lumenQRCodeCorners) {
        const drawing = ready({ corners, shape })
        const svg = coreSvg({ corners, shape })

        expect(svg).toContain(`viewBox="0 0 ${drawing.side} ${drawing.side}"`)
        expect(svg).toContain(`<path fill="${drawing.modules.fill}" d="${drawing.modules.d}"/>`)
        expect(svg).toContain(`<path fill="${drawing.corners.fill}" fill-rule="evenodd" d="${drawing.corners.d}"/>`)
        expect(drawing.side).toBe(drawing.dimension * 40)
        expect(drawing.corners.d.length).toBeGreaterThan(0)
      }
    }
  })

  it('defaults to square modules, matching corners and black on white', () => {
    const drawing = ready()

    expect(drawing.background).toBe('#ffffff')
    // `M` is the weakest accepted level; the encoder may raise it when that adds no modules.
    expect(drawing.correction).toMatch(/^[MQH]$/u)
    expect(drawing.modules.fill).toBe('#000000')
    expect(drawing.corners.fill).toBe('#000000')
    expect(drawing.gradient).toBeUndefined()
    expect(drawing.logo).toBeUndefined()
    expect(ready({ shape: 'dots' }).corners.d).toBe(ready({ corners: 'circle', shape: 'dots' }).corners.d)
  })

  it('keeps the four-module quiet zone around the modules', () => {
    const drawing = ready()
    const modules = encodeLumenQRCode(value, 'M', 4)

    if (modules.status !== 'ready') throw new Error('Expected a matrix')

    expect(drawing.dimension).toBe(modules.dimension)
    expect(ready({ quietZone: 8 }).dimension).toBe(drawing.dimension + 8)
    // The top left marker starts four modules in.
    expect(drawing.corners.d.startsWith('M160 160')).toBe(true)
  })

  it('reads linear and radial gradients with user-space geometry', () => {
    const linear = ready({ color: '#1d4ed8', gradientColor: '#7c3aed' })

    expect(linear.gradient).toMatchObject({
      from: '#1d4ed8',
      to: '#7c3aed',
      type: 'linear',
      x1: 0,
      x2: linear.side,
      y1: 0,
      y2: linear.side
    })
    expect(linear.modules.fill).toBe(`url(#${linear.gradient?.id ?? ''})`)
    expect(linear.corners.fill).toBe(linear.modules.fill)

    const radial = ready({ color: '#1d4ed8', gradient: 'radial', gradientColor: '#7c3aed' })

    expect(radial.gradient).toMatchObject({
      cx: radial.side / 2,
      cy: radial.side / 2,
      r: radial.side / 2,
      type: 'radial'
    })
    expect(radial.gradient?.id).not.toBe(linear.gradient?.id)
  })

  it('keeps a separate corner color over a gradient', () => {
    const drawing = ready({ cornerColor: '#b91c1c', gradientColor: '#7c3aed' })

    expect(drawing.corners.fill).toBe('#b91c1c')
    expect(drawing.modules.fill.startsWith('url(#')).toBe(true)
  })

  it('clears a centered logo square and raises the correction to H', () => {
    const plain = ready()
    const drawing = ready({ logo: true, logoSize: 0.2 })
    const logo = drawing.logo

    if (!logo) throw new Error('Expected a logo clearing')

    expect(drawing.correction).toBe('H')
    expect(logo.x).toBe(logo.y)
    expect(logo.x * 2 + logo.size).toBe(drawing.side)
    expect(logo.size % 40).toBe(0)
    expect(drawing.modules.d).not.toBe(plain.modules.d)
    expect(coreSvg({ logo: 'logo', logoSize: 0.2 })).toContain(`width="${logo.size}" height="${logo.size}"`)
    // Sizes outside 0.1–0.22 clamp instead of eating the code.
    expect(ready({ logo: true, logoSize: 5 }).logo?.size).toBe(ready({ logo: true, logoSize: 0.22 }).logo?.size)
    expect(ready({ logo: true, logoSize: Number.NaN }).logo).toBeDefined()
  })
})

describe('styled QR drawing safeguards', () => {
  it('falls back to readable colors', () => {
    expect(ready({ color: '#eeeeee' }).modules.fill).toBe('#000000')
    expect(ready({ background: '#111111' }).background).toBe('#ffffff')
    expect(ready({ color: '#000', cornerColor: '#fafafa' }).corners.fill).toBe('#000')
    expect(ready({ gradientColor: '#ffffff' }).gradient).toBeUndefined()
  })

  it('rejects markup and non-hex colors instead of passing them to the drawing', () => {
    const drawing = ready({ background: 'url(#x)', color: '"/><path d="M0 0', gradientColor: 'red' })

    expect(drawing.modules.fill).toBe('#000000')
    expect(drawing.background).toBe('#ffffff')
    expect(drawing.gradient).toBeUndefined()
  })

  it('keeps the quiet zone, correction, empty and capacity errors', () => {
    expect(createLumenQRCodeDrawing('', {})).toEqual({ reason: 'empty', status: 'error' })
    expect(createLumenQRCodeDrawing(value, { quietZone: 3 })).toEqual({ reason: 'options', status: 'error' })
    expect(createLumenQRCodeDrawing(value, { quietZone: 33 })).toEqual({ reason: 'options', status: 'error' })
    expect(createLumenQRCodeDrawing(value, { quietZone: 4.5 })).toEqual({ reason: 'options', status: 'error' })
    expect(createLumenQRCodeDrawing('A'.repeat(100000))).toEqual({ reason: 'capacity', status: 'error' })
    expect(createLumenQRCodeDrawing('🌞'.repeat(1000), { logo: true }).status).toBe('error')
  })

  it('draws the longest numeric payload in bounded time', () => {
    const started = performance.now()
    const drawing = createLumenQRCodeDrawing('1'.repeat(7089), { correction: 'L', shape: 'fluid' })

    expect(drawing.status).toBe('ready')
    expect(performance.now() - started).toBeLessThan(5000)
  })
})

describe('offline QR encoding', () => {
  it('encodes deterministic standard finder patterns with a four-module quiet zone', () => {
    const result = encodeLumenQRCode('HELLO WORLD')
    expect(result).toEqual(encodeLumenQRCode('HELLO WORLD'))
    if (result.status !== 'ready') throw new Error('Expected a QR matrix')
    expect(result.dimension).toBe(29)
    expect(result.modules.slice(0, 4).every(row => row.every(dark => !dark))).toBe(true)
    expect(result.modules[4]?.slice(4, 11)).toEqual([true, true, true, true, true, true, true])
    expect(result.modules[5]?.slice(4, 11)).toEqual([true, false, false, false, false, false, true])
    expect(lumenQRCodePath(result.modules)).toContain('M4 4h1v1h-1z')
  })
  it('preserves Unicode, correction and changed values', () => {
    expect(encodeLumenQRCode('1'.repeat(3000), 'L').status).toBe('ready')
    expect(encodeLumenQRCode('Molina 🌞 日本語').status).toBe('ready')
    expect(encodeLumenQRCode('A')).not.toEqual(encodeLumenQRCode('B'))
    for (const correction of ['L', 'M', 'Q', 'H'] as const)
      expect(encodeLumenQRCode('HELLO', correction).status).toBe('ready')
  })
  it('rejects invalid options, empty values and adversarial payloads', () => {
    expect(encodeLumenQRCode('')).toEqual({ status: 'error', reason: 'empty' })
    expect(encodeLumenQRCode('A', 'M', 3)).toEqual({ status: 'error', reason: 'options' })
    expect(encodeLumenQRCode('A', 'M', Number.NaN).status).toBe('error')
    expect(encodeLumenQRCode('A'.repeat(100000))).toEqual({ status: 'error', reason: 'capacity' })
    expect(encodeLumenQRCode('🌞'.repeat(1000), 'H').status).toBe('error')
  })
})
