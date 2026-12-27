import { clampDot, createDotRandom } from './dot-model.js'
import { encodePicture, maxPictureDots, type PictureSample } from './dot-picture.js'

import { portraitDots } from './dot-portrait.js'

export const dotImageSide = 1024
const side = dotImageSide
const area = side * side

// Compare all three channels. A red channel clipped at 255 can span several
// separate lights, each with its own brighter orange or white center.
const findLights = (brightness: Uint16Array) => {
  const peaks: number[] = []
  let prominent = 0
  for (let i = 0; i < area; i++) {
    const high = brightness[i] ?? 0
    if (high < 30) continue
    const x = i % side
    const y = Math.floor(i / side)
    let peak = true
    for (let dy = -1; dy <= 1 && peak; dy++) {
      if (y + dy < 0 || y + dy >= side) continue
      for (let dx = -1; dx <= 1; dx++) {
        if (x + dx < 0 || x + dx >= side) continue
        const j = i + dy * side + dx
        const neighbor = brightness[j] ?? 0
        if (neighbor > high || (neighbor === high && j < i)) {
          peak = false
          break
        }
      }
    }
    if (!peak) continue
    peaks.push(i)
    if (high < 135 || x < 2 || y < 2 || x >= side - 2 || y >= side - 2) continue
    const rim =
      (brightness[i - 2] ?? 0) +
      (brightness[i + 2] ?? 0) +
      (brightness[i - 2 * side] ?? 0) +
      (brightness[i + 2 * side] ?? 0)
    if (rim < 2.2 * high) prominent++
  }
  // Grain in continuous-tone photographs is also locally bright. Require a
  // field of distinct pinpoints before leaving the gaps between them empty.
  if (prominent < 32 || prominent < peaks.length * 0.2) return []
  peaks.sort((a, b) => (brightness[b] ?? 0) - (brightness[a] ?? 0))
  const blocked = new Uint8Array(area)
  const centers: number[] = []
  for (const i of peaks) {
    if (blocked[i]) continue
    centers.push(i)
    if (centers.length === maxPictureDots) break
    const x = i % side
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (x + dx >= 0 && x + dx < side && dx * dx + dy * dy <= 5) blocked[i + dy * side + dx] = 1
      }
    }
  }
  return centers
}

// Partition the lit pixels between their nearest peaks. Measure each light
// once, including its dim perimeter, without pulling nearby dots together.
const traceLights = (data: Uint8ClampedArray, light: Uint16Array, centers: number[]) => {
  const owner = new Int32Array(area).fill(-1)
  const distance = new Uint8Array(area).fill(255)
  const points = centers.map((i, k) => {
    const x = i % side,
      y = Math.floor(i / side)
    for (let dy = -5; dy <= 5; dy++) {
      if (y + dy < 0 || y + dy >= side) continue
      for (let dx = -5; dx <= 5; dx++) {
        if (x + dx < 0 || x + dx >= side) continue
        const j = i + dy * side + dx
        const d = dx * dx + dy * dy
        if (d > 25 || d >= (distance[j] ?? 0)) continue
        owner[j] = k
        distance[j] = d
      }
    }
    return { i, x, y, weight: 0, sx: 0, sy: 0, r: 0, g: 0, b: 0 }
  })
  for (let i = 0; i < area; i++) {
    const id = owner[i] ?? -1
    if (id < 0) continue
    const p = points[id]
    if (!p) continue
    const value = light[i] ?? 0
    const relative = value / Math.max(1, light[p.i] ?? 0)
    if (relative < 0.1) continue
    const weight = Math.min(1, relative)
    p.weight += weight
    p.sx += ((i % side) - p.x) * weight
    p.sy += (Math.floor(i / side) - p.y) * weight
    // Account for the colored rim just once. Brightness weighting the RGB
    // a second time lets a white center wash out a saturated perimeter.
    const alpha = (data[4 * i + 3] ?? 0) / 255
    p.r += (data[4 * i] ?? 0) * alpha
    p.g += (data[4 * i + 1] ?? 0) * alpha
    p.b += (data[4 * i + 2] ?? 0) * alpha
  }
  return points.map(({ i, x, y, weight, sx, sy, r, g, b }): PictureSample => {
    // If a channel would clip, spread the light over a larger dot instead.
    const coverage = Math.max(weight, r / 255, g / 255, b / 255)
    const channel = (sum: number) => Math.round(sum / coverage)
    const peak = (light[i] ?? 0) / 765
    const white = Math.min(data[4 * i] ?? 0, data[4 * i + 1] ?? 0, data[4 * i + 2] ?? 0) / 255
    return {
      x: x + sx / weight,
      y: y + sy / weight,
      radius: Math.sqrt(coverage / Math.PI) * Math.min(1, Math.sqrt(peak * 3)),
      rgb: (channel(r) << 16) + (channel(g) << 8) + channel(b),
      glint: white
    }
  })
}

// A sparse drawing fits without resampling. Keep isolated marks along the
// edges even when a staggered screen would miss or duplicate a corner.
const sparseImage = (data: Uint8ClampedArray, light: Uint16Array) => {
  const points: PictureSample[] = []
  for (let i = 0; i < area; i++) {
    const j = 4 * i
    const alpha = data[j + 3] ?? 0
    if (alpha < 40) continue
    points.push({
      x: i % side,
      y: Math.floor(i / side),
      radius: 0.5 * (alpha / 255),
      rgb: ((data[j] ?? 0) << 16) + ((data[j + 1] ?? 0) << 8) + (data[j + 2] ?? 0),
      glint: (light[i] ?? 0) / 765
    })
  }
  return points
}

// Evenly staggered rows give continuous tones a regular screen. Within
// each cell follow the local contrast so the grid can bend around features.
const screenPhoto = (data: Uint8ClampedArray, light: Uint16Array, visible: number) => {
  if (visible <= maxPictureDots) return sparseImage(data, light)
  const spacing = Math.max(2, Math.sqrt(visible / (maxPictureDots * 0.866)))
  const step = spacing * 0.866
  const half = Math.ceil(spacing / 2)
  const points: PictureSample[] = []
  for (let row = 0; row * step < side; row++) {
    const y = Math.floor((row + 0.5) * step)
    for (let column = 0; column * spacing < side; column++) {
      const x = Math.floor((column + (row % 2 ? 0.75 : 0.25)) * spacing)
      let sx = 0,
        sy = 0,
        weight = 0,
        r = 0,
        g = 0,
        b = 0,
        brightest = -1,
        peak = 0
      for (let dy = -half; dy <= half; dy++) {
        if (y + dy < 0 || y + dy >= side) continue
        for (let dx = -half; dx <= half; dx++) {
          if (x + dx < 0 || x + dx >= side || dx * dx + dy * dy > half * half) continue
          const i = (y + dy) * side + x + dx
          const alpha = data[i * 4 + 3] ?? 0
          if (alpha < 40) continue
          const v = light[i] ?? 0
          if (v > brightest) {
            brightest = v
            peak = i
          }
          const w = (alpha / 255) * (0.25 + v / 765)
          weight += w
          sx += dx * w
          sy += dy * w
          r += (data[i * 4] ?? 0) * w
          g += (data[i * 4 + 1] ?? 0) * w
          b += (data[i * 4 + 2] ?? 0) * w
        }
      }
      if (!weight) continue
      const channel = (offset: number, sum: number) =>
        Math.round((data[peak * 4 + offset] ?? 0) * 0.18 + (0.82 * sum) / weight)
      const brightness = (r * 0.25 + g * 0.65 + b * 0.1) / (weight * 255)
      points.push({
        x: x + sx / weight,
        y: y + sy / weight,
        radius: Math.max(0.5, spacing * (0.12 + 0.48 * Math.sqrt(brightness))),
        rgb: (channel(0, r) << 16) + (channel(1, g) << 8) + channel(2, b),
        glint: clampDot(brightness * 1.2)
      })
    }
  }
  return points
}

/** Sample a centered, square RGBA buffer into editable, resolution-independent image dots. */
export const sampleDotImage = (data: Uint8ClampedArray, style: 'photo' | 'afterglow' = 'photo') => {
  if (data.length !== area * 4) throw new Error('Invalid image dimensions.')
  const light = new Uint16Array(area)
  let visible = 0
  for (let i = 0; i < area; i++) {
    const j = i * 4
    const alpha = data[j + 3] ?? 0
    if (alpha < 40) continue
    visible++
    light[i] = Math.round((((data[j] ?? 0) + (data[j + 1] ?? 0) + (data[j + 2] ?? 0)) * alpha) / 255)
  }
  if (!visible) throw new Error('This image contains no visible dots.')
  const centers = findLights(light)
  let points: PictureSample[]
  if (centers.length) points = traceLights(data, light, centers)
  else {
    points = style === 'afterglow' && visible > maxPictureDots ? portraitDots(data, side) : []
    if (!points.length) points = screenPhoto(data, light, visible)
  }
  if (!points.length) throw new Error('This image contains no visible dots.')
  if (points.length > maxPictureDots) {
    // Remove any surplus evenly across the image, independent of row order.
    const random = createDotRandom(706)
    for (let i = points.length - 1; i >= maxPictureDots; i--) {
      const replacement = points[i]
      if (replacement) points[Math.floor(random() * (i + 1))] = replacement
    }
    points.length = maxPictureDots
  }
  points.sort((a, b) => a.y - b.y || a.x - b.x)
  return { pixels: encodePicture(points), density: points.length }
}
