import { describe, expect, test as it } from 'vitest'
import {
  LumenQRCodeCorrection,
  LumenQRCodeError,
  lumenQRCodeMatrix,
  lumenQRCodePath,
  lumenQRCodeSize
} from '../src/main/ets/components/QRCode'
import { qrMatrixFixtures } from './fixtures/qr-matrices.generated'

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
