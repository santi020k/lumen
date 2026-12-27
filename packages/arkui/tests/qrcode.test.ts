import { describe, expect, test as it } from 'vitest'
import {
  LumenQRCodeCorrection,
  LumenQRCodeError,
  lumenQRCodeMatrix,
  lumenQRCodePath,
  lumenQRCodeSize
} from '../src/main/ets/components/QRCode'
import {
  isLumenQRCodeColorReadable,
  LumenQRCodeStyle,
  lumenQRCodeDrawing
} from '../src/main/ets/components/QRCodeDrawing'
import drawings from './fixtures/qr-drawings.txt?raw'
import { qrMatrixFixtures } from './fixtures/qr-matrices.generated'

const field = (fields: string[], index: number): string => {
  const value = fields[index]
  if (value === undefined) throw new Error(`Missing fixture field ${index}`)
  return value
}

const matrixOf = (rows: string): boolean[][] => rows.split(',').map(row => Array.from(row, cell => cell === '1'))

const firstMatrix = (): boolean[][] => matrixOf(field(field(drawings.split('\n'), 0).split('|'), 3))

describe('ArkUI QR drawing', () => {
  it('matches the web renderer paths for every shape, corner and logo clearing', () => {
    const lines = drawings.split('\n').filter(line => line.length > 0)
    expect(lines).toHaveLength(6)
    for (const line of lines) {
      const fields = line.split('|')
      const style = new LumenQRCodeStyle()
      style.shape = field(fields, 0)
      style.corners = field(fields, 1) === '-' ? '' : field(fields, 1)
      const logo = field(fields, 2) !== '0'
      const modules = matrixOf(field(fields, 3))
      const drawing = lumenQRCodeDrawing(modules, 4, style, logo)
      expect(drawing.side).toBe(modules.length * 40)
      expect(drawing.logo).toBe(Number(field(fields, 2)))
      expect(drawing.modules).toBe(field(fields, 4))
      expect(drawing.markers).toBe(field(fields, 5))
    }
  })

  it('falls back to black on white and drops unreadable or invalid colors', () => {
    const style = new LumenQRCodeStyle()
    style.color = '#eee'
    style.background = '#000'
    style.gradientColor = '#123'
    style.cornerColor = 'red'
    style.gradient = 'conic'
    const modules = firstMatrix()
    const drawing = lumenQRCodeDrawing(modules, 4, style, false)
    expect(drawing.background).toBe('#ffffff')
    expect(drawing.color).toBe('#000000')
    expect(drawing.gradientColor).toBe('#123')
    expect(drawing.cornerColor).toBe('')
    expect(drawing.gradient).toBe('linear')
    style.background = '#fffef0'
    style.color = '#1e3a8a'
    style.cornerColor = '#7c2d12'
    style.gradient = 'radial'
    style.gradientColor = '#12345'
    const custom = lumenQRCodeDrawing(modules, 4, style, false)
    expect([custom.background, custom.color, custom.cornerColor, custom.gradientColor, custom.gradient]).toEqual([
      '#fffef0',
      '#1e3a8a',
      '#7c2d12',
      '',
      'radial'
    ])
    for (const value of ['#ggg', '#0000', '000000', '#00000g', ''])
      expect(isLumenQRCodeColorReadable(value, '#ffffff')).toBe(false)
  })

  it('clamps logo sizes and draws nothing for a malformed matrix', () => {
    const modules = firstMatrix()
    const style = new LumenQRCodeStyle()
    const logoWidth = (size: number): number => {
      style.logoSize = size
      return lumenQRCodeDrawing(modules, 4, style, true).logo
    }
    expect(logoWidth(0)).toBe(logoWidth(0.1))
    expect(logoWidth(0.5)).toBe(logoWidth(0.22))
    expect(logoWidth(Number.NaN)).toBe(logoWidth(0.2))
    expect(logoWidth(0.2) % 80).toBe(0)
    style.logoSize = 0.2
    expect(lumenQRCodeDrawing(modules, 4, style, false).logo).toBe(0)
    for (const quiet of [-1, 4.5, 40]) {
      const empty = lumenQRCodeDrawing(modules, quiet, style, false)
      expect([empty.modules, empty.markers, empty.logo]).toEqual(['', '', 0])
    }
    const ragged = modules.map((row, index) => (index === 10 ? row.slice(1) : row))
    expect(lumenQRCodeDrawing(ragged, 4, style, false).modules).toBe('')
    expect(lumenQRCodeDrawing([], 4, style, false).markers).toBe('')
  })
})

describe('ArkUI offline QR encoder', () => {
  it('matches canonical uqr 0.1.3 matrices across correction levels, Unicode, and maximum numeric capacity', () => {
    const corrections = new Map<string, LumenQRCodeCorrection>([
      ['L', LumenQRCodeCorrection.Low],
      ['M', LumenQRCodeCorrection.Medium],
      ['Q', LumenQRCodeCorrection.Quartile],
      ['H', LumenQRCodeCorrection.High]
    ])
    for (const fixture of qrMatrixFixtures) {
      const correction = corrections.get(fixture.correction)
      if (correction === undefined) throw new Error('Fixture correction must be supported')
      const actual = lumenQRCodeMatrix(fixture.value.repeat(fixture.repeat), correction, fixture.quietZone)
      expect(actual.error).toBe(LumenQRCodeError.None)
      expect(actual.dimension).toBe(fixture.dimension)
      expect(actual.modules.map(row => row.map(dark => (dark ? '1' : '0')).join(''))).toEqual(fixture.rows)
    }
  })
  it('reserves at least version three and high correction for a local logo', () => {
    const small = lumenQRCodeMatrix('A', LumenQRCodeCorrection.Low, 4, true)
    expect(small.dimension).toBe(37)
    expect(small).toEqual(lumenQRCodeMatrix('A', LumenQRCodeCorrection.High, 4, true))
    expect(lumenQRCodeMatrix('A').dimension).toBe(29)
  })
  it('keeps a module quiet zone and exposes explicit safe failures', () => {
    const matrix = lumenQRCodeMatrix('Lumen', LumenQRCodeCorrection.High, 32)
    expect(matrix.error).toBe(LumenQRCodeError.None)
    expect(matrix.modules.slice(0, 32).every(row => row.every(value => !value))).toBe(true)
    expect(
      matrix.modules.every(row => row.slice(0, 32).every(value => !value) && row.slice(-32).every(value => !value))
    ).toBe(true)
    expect(lumenQRCodeMatrix('').error).toBe(LumenQRCodeError.Empty)
    for (const quiet of [0, 3, 33, 4.5, Number.NaN])
      expect(lumenQRCodeMatrix('Lumen', LumenQRCodeCorrection.Low, quiet).error).toBe(LumenQRCodeError.Options)
    for (const value of ['1'.repeat(7090), 'x'.repeat(7089), '\uD800'])
      expect(lumenQRCodeMatrix(value).error).toBe(LumenQRCodeError.Capacity)
    expect(
      lumenQRCodePath([
        [false, true, true],
        [true, false, true]
      ])
    ).toBe('M1 0h2v1h-2zM0 1h1v1h-1zM2 1h1v1h-1z')
    for (const size of [0, -1, Number.NaN, 4097]) expect(lumenQRCodeSize(size)).toBe(160)
    expect(lumenQRCodeSize(256)).toBe(256)
  })
})
