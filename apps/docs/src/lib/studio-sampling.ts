import { encodePicture, maxPictureDots, type PictureSample } from '@santi020k/lumen-core/dot-studio'

export const pictureSide = 1024

// Find local highlights before reducing the image. Averaging a whole grid cell
// first would turn the thin rim of a silhouette and isolated lights into mud.
export const sampleDetail = (data: Uint8ClampedArray) => {
  const side = pictureSide
  const area = side * side
  if (data.length !== area * 4) throw new Error('Invalid image dimensions.')
  const light = new Uint8Array(area)
  const scores = new Uint16Array(area)
  const taken = new Uint8Array(area)
  let visible = 0
  for (let i = 0; i < area; i++) {
    const j = i * 4
    const alpha = data[j + 3] ?? 0
    if (alpha < 40) continue
    const peak = Math.max(data[j] ?? 0, data[j + 1] ?? 0, data[j + 2] ?? 0)
    const value = Math.round((peak * alpha) / 255)
    light[i] = value
    // Break ties on flat surfaces without introducing random motion on reload.
    scores[i] = 1 + value * 128 + ((Math.imul(i, 1664525) >>> 11) & 127)
    if (value > 12) visible++
  }

  const samples: PictureSample[] = []
  const spacing = Math.max(3, Math.min(7, Math.sqrt(visible / maxPictureDots) * 0.9))
  const radius = Math.ceil(spacing)
  const reach = Math.max(2, Math.round(spacing / 2))
  const add = (i: number) => {
    const x = i % side
    const y = Math.floor(i / side)
    let weight = 0,
      centerX = 0,
      centerY = 0,
      red = 0,
      green = 0,
      blue = 0
    const high = Math.max(light[i] ?? 0, 1)
    for (let dy = -radius; dy <= radius; dy++) {
      if (y + dy < 0 || y + dy >= side) continue
      for (let dx = -radius; dx <= radius; dx++) {
        if (x + dx < 0 || x + dx >= side) continue
        const j = i + dy * side + dx
        if (dx * dx + dy * dy < spacing * spacing) taken[j] = 1
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue
        const value = light[j] ?? 0
        if (value < high * 0.08) continue
        const w = Math.min(1, value / high)
        weight += w
        centerX += dx * w
        centerY += dy * w
        red += (data[j * 4] ?? 0) * w
        green += (data[j * 4 + 1] ?? 0) * w
        blue += (data[j * 4 + 2] ?? 0) * w
      }
    }
    const total = Math.max(1, weight)
    const channel = (c: number, sum: number) => Math.round(0.62 * (data[i * 4 + c] ?? 0) + (0.38 * sum) / total)
    const coverage = Math.sqrt(total / Math.PI)
    samples.push({
      x: x + centerX / total,
      y: y + centerY / total,
      radius: coverage * (0.52 + 0.56 * Math.sqrt(high / 255)),
      rgb: (channel(0, red) << 16) + (channel(1, green) << 8) + channel(2, blue)
    })
  }
  // Visit the whole frame before spending the remaining budget on flat areas.
  const peaks: number[] = []
  for (let i = 0; i < area; i++) {
    const score = scores[i] ?? 0
    if (score < 12 * 128) continue
    if (
      score < (scores[i - 1] ?? 0) ||
      score < (scores[i + 1] ?? 0) ||
      score < (scores[i - side] ?? 0) ||
      score < (scores[i + side] ?? 0) ||
      score < (scores[i - side - 1] ?? 0) ||
      score < (scores[i + side - 1] ?? 0) ||
      score < (scores[i - side + 1] ?? 0) ||
      score < (scores[i + side + 1] ?? 0)
    )
      continue
    peaks.push(i)
  }
  peaks.sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))
  for (const i of peaks) if (!taken[i]) add(i)
  if (samples.length < maxPictureDots) {
    // The stride is odd, so it visits every pixel in the power-of-two square.
    for (let k = 0; k < area && samples.length < maxPictureDots; k++) {
      const i = (k * 648391) % area
      if (taken[i] || !scores[i] || (visible && (light[i] ?? 0) < 12)) continue
      add(i)
    }
  }
  if (!samples.length) throw new Error('This image contains no visible dots.')
  samples.sort((a, b) => a.y - b.y || a.x - b.x)
  const points =
    samples.length <= maxPictureDots
      ? samples
      : samples.filter(
          (_, i) =>
            Math.floor(((i + 1) * maxPictureDots) / samples.length) > Math.floor((i * maxPictureDots) / samples.length)
        )
  return { pixels: encodePicture(points), density: points.length }
}
