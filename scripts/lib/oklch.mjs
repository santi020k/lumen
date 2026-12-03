// Converts canonical sRGB hex colors to OKLCH (Björn Ottosson's OKLab) so adapters and tooling can
// read perceptual values generated from the same token document instead of a second hand-kept list.

const hexPattern = /^#[\da-f]{6}$/iu

const toLinear = channel => (channel <= 0.040_45 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)

export const hexToOklch = (hex, path = 'color') => {
  if (typeof hex !== 'string' || !hexPattern.test(hex)) {
    throw new TypeError(`Expected a six-digit hex color at ${path}.`)
  }

  const [red, green, blue] = [1, 3, 5].map(start => toLinear(Number.parseInt(hex.slice(start, start + 2), 16) / 255))

  const long = Math.cbrt(0.412_221_470_8 * red + 0.536_332_536_3 * green + 0.051_445_992_9 * blue)
  const medium = Math.cbrt(0.211_903_498_2 * red + 0.680_699_545_1 * green + 0.107_396_956_6 * blue)
  const short = Math.cbrt(0.088_302_461_9 * red + 0.281_718_837_6 * green + 0.629_978_700_5 * blue)

  const lightness = 0.210_454_255_3 * long + 0.793_617_785 * medium - 0.004_072_046_8 * short
  const a = 1.977_998_495_1 * long - 2.428_592_205 * medium + 0.450_593_709_9 * short
  const b = 0.025_904_037_1 * long + 0.782_771_766_2 * medium - 0.808_675_766 * short
  const chroma = Math.hypot(a, b)
  const hue = chroma < 0.0002 ? 0 : (Math.atan2(b, a) * 180) / Math.PI

  return {
    chroma: Number(chroma.toFixed(4)),
    hue: Number((((hue % 360) + 360) % 360).toFixed(2)),
    lightness: Number(Math.min(1, Math.max(0, lightness)).toFixed(4))
  }
}

export const formatOklch = ({ chroma, hue, lightness }) => `oklch(${lightness} ${chroma} ${hue})`
