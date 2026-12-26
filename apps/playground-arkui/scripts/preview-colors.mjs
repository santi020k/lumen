// DevEco 6.1.1 on macOS renders RGB channel values as Display P3, including explicit sRGB
// values. Encode only the preview copy of the generated palettes for that display space.
// The linear sRGB → XYZ D65 → Display P3 matrices are combined here. Both use the same
// transfer function. See https://www.w3.org/TR/css-color-4/#color-conversion-code
const decode = hex => {
  const channel = Number.parseInt(hex, 16) / 255

  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

const encode = linear => {
  const channel = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055

  return Math.round(channel * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase()
}

export const encodePreviewColors = source =>
  source.replaceAll(/(["'])#([a-f\d]{6})\1/giu, (_literal, quote, hex) => {
    const red = decode(hex.slice(0, 2))
    const green = decode(hex.slice(2, 4))
    const blue = decode(hex.slice(4))
    const r = encode(0.822461969 * red + 0.177538031 * green)
    const g = encode(0.033194199 * red + 0.966805801 * green)
    const b = encode(0.017082631 * red + 0.07239744 * green + 0.910519929 * blue)

    return `${quote}#${r}${g}${b}${quote}`
  })
