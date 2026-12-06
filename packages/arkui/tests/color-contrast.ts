export const contrastRatio = (foreground: string, background: string): number => {
  const luminances = [foreground, background].map(color => {
    const rgb = Number.parseInt(color.slice(1), 16)
    const channels = [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255]
    const weights = [0.2126, 0.7152, 0.0722]

    return channels.reduce((sum, byte, index) => {
      const normalized = byte / 255
      const linear = normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4

      return sum + linear * (weights[index] ?? 0)
    }, 0)
  })

  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05)
}

/** Composite ArkUI's #AARRGGBB fill over an opaque #RRGGBB surface. */
export const compositeColor = (foreground: string, background: string): string => {
  const alpha = Number.parseInt(foreground.slice(1, 3), 16) / 255
  const channels = [0, 2, 4].map(offset => {
    const front = Number.parseInt(foreground.slice(offset + 3, offset + 5), 16)
    const back = Number.parseInt(background.slice(offset + 1, offset + 3), 16)

    return Math.round(front * alpha + back * (1 - alpha))
      .toString(16)
      .padStart(2, '0')
  })

  return `#${channels.join('')}`
}
