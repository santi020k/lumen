import { describe, expect, test as it } from 'vitest'

import {
  formatLumenColor,
  LumenColorEcho,
  lumenColorForArkUI,
  lumenColorSwatches,
  lumenHSVAToRGBA,
  lumenRGBAToHSVA,
  parseLumenColor
} from '../src/main/ets/components/ColorPicker'

describe('bounded native color editing', () => {
  it('parses short and full hex forms and numeric RGBA', () => {
    expect(parseLumenColor(' #AbC ')).toEqual({ red: 170, green: 187, blue: 204, alpha: 1 })
    expect(parseLumenColor('#1234')).toEqual({ red: 17, green: 34, blue: 51, alpha: 68 / 255 })
    expect(parseLumenColor('rgba(10, 20, 30, .5)')).toEqual({ red: 10, green: 20, blue: 30, alpha: 0.5 })
    for (const input of [
      '#gggggg',
      '#12345',
      'red',
      'rgba(256,0,0,1)',
      'rgba(1.5,0,0,1)',
      'rgba(0,0,0,2)',
      'rgba(0,0,0,NaN)',
      '#'.repeat(1_000_000)
    ])
      expect(parseLumenColor(input)).toBeNull()
  })

  it('serializes public alpha last and converts to ArkUI alpha first only at the rendering boundary', () => {
    const color = { red: 17, green: 34, blue: 51, alpha: 68 / 255 }
    expect(formatLumenColor(color)).toBeNull()
    expect(formatLumenColor(color, true)).toBe('#11223344')
    expect(lumenColorForArkUI(color)).toBe('#44112233')
    expect(formatLumenColor({ red: Number.NaN, green: 0, blue: 0, alpha: 1 })).toBeNull()
  })

  it('round-trips chromatic and achromatic colors through all HSV sectors', () => {
    for (const text of [
      '#ff0000',
      '#ffff00',
      '#00ff00',
      '#00ffff',
      '#0000ff',
      '#ff00ff',
      '#123456',
      '#000000',
      '#ffffff',
      '#777777'
    ]) {
      const rgba = parseLumenColor(text)
      expect(rgba).not.toBeNull()
      if (rgba === null) throw new Error(`Expected a valid RGBA color for ${text}.`)
      const hsva = lumenRGBAToHSVA(rgba)
      expect(hsva).not.toBeNull()
      if (hsva === null) throw new Error(`Expected a valid HSVA color for ${text}.`)
      expect(lumenHSVAToRGBA(hsva)).toEqual(rgba)
    }
    expect(lumenHSVAToRGBA({ hue: 360, saturation: 1, value: 1, alpha: 1 })).toEqual({
      red: 255,
      green: 0,
      blue: 0,
      alpha: 1
    })
    expect(lumenHSVAToRGBA({ hue: Number.NaN, saturation: 1, value: 1, alpha: 1 })).toBeNull()
  })

  it('requires stable, labeled swatch identities', () => {
    expect(() =>
      lumenColorSwatches([
        { id: 'x', label: 'One', value: '#fff' },
        { id: 'x', label: 'Two', value: '#000' }
      ])
    ).toThrow(RangeError)
    expect(() => lumenColorSwatches([{ id: 'x', label: ' ', value: '#fff' }])).toThrow(RangeError)
  })
})

describe('controlled color acknowledgements', () => {
  it('consumes an emitted red value so later host red updates synchronize after blue', () => {
    const echo = new LumenColorEcho()
    echo.emitted('#ff0000')
    expect(echo.consume('#ff0000', false)).toBe(true)
    expect(echo.consume('#0000ff', false)).toBe(false)
    expect(echo.consume('#ff0000', false)).toBe(false)
  })

  it('consumes a pending acknowledgement on a different host value or alpha policy', () => {
    const echo = new LumenColorEcho()
    echo.emitted('#000000')
    expect(echo.consume('#0000ff', false)).toBe(false)
    expect(echo.consume('#000000', false)).toBe(false)
    echo.emitted('#000000ff')
    expect(echo.consume('#000000ff', true)).toBe(false)
    expect(echo.consume('#000000ff', false)).toBe(false)
  })
})
