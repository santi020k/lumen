/** One dot sampled from a portrait photo. */
export interface PortraitDot {
  /** Horizontal position, from -0.5 at the left edge to 0.5 at the right edge. */
  x: number
  /** Vertical position, from -0.5 at the top edge to 0.5 at the bottom edge. */
  y: number
  /** Radius as a fraction of the grid spacing, from 0.12 to 0.6. */
  size: number
  /** Brightness, from 0 in the deepest shadow to 1 in the brightest highlight. */
  tone: number
}

const minSize = 0.12
const maxSize = 0.6
// Bright pixels that are no warmer than they are blue read as the studio backdrop.
const backdropLight = 0.48
const backdropWarmth = 8
// A cell needs this share of subject pixels to earn a dot, which keeps stray specks out.
const minCoverage = 0.3
// The smallest luminance step between neighbors that counts as a full edge.
const edgeFloor = 0.1
// How far a dot leans from its cell's centroid toward the cell's sharpest pixel.
const edgePull = 0.6

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

const percentile = (values: Float32Array, share: number) => {
  if (!values.length) return 0
  const sorted = values.slice().sort()
  return sorted[Math.round(share * (sorted.length - 1))] ?? 0
}

// Cell boundaries for a grid centered on the image, clipped to its edges.
const gridEdges = (side: number, step: number) => {
  const cells = Math.ceil(side / step - 1e-9)
  const offset = (side - cells * step) / 2
  const edges: number[] = []
  for (let i = 0; i <= cells; i++) edges.push(Math.min(side, Math.max(0, Math.round(offset + i * step))))
  return edges
}

type Cell = [x0: number, y0: number, x1: number, y1: number, filled: number]

/**
 * Samples a square RGBA portrait into evenly spaced dots, at most `count` of them.
 *
 * Neutral bright backdrop and transparent pixels are dropped. Each grid cell that is mostly subject
 * becomes one dot, which leans toward the cell's strongest luminance edge and takes its tone, so
 * eyes, lips and outlines stay crisp. The output is deterministic and has no repeated positions.
 */
export const samplePortrait = (pixels: Uint8ClampedArray, side: number, count: number): PortraitDot[] => {
  const n = Math.floor(side)
  const target = Math.floor(count)
  if (!(n > 0) || !(target > 0) || pixels.length < n * n * 4) return []
  const area = n * n
  const light = new Float32Array(area)
  const solid = new Uint8Array(area)
  for (let i = 0; i < area; i++) {
    const r = pixels[i * 4] ?? 0
    const g = pixels[i * 4 + 1] ?? 0
    const b = pixels[i * 4 + 2] ?? 0
    const a = pixels[i * 4 + 3] ?? 0
    light[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    const backdrop = r - b < backdropWarmth && g / 255 > backdropLight
    solid[i] = a >= 128 && !backdrop ? 1 : 0
  }

  // A summed-area table counts the subject pixels of any cell in constant time.
  const stride = n + 1
  const integral = new Uint32Array(stride * stride)
  for (let y = 0; y < n; y++) {
    let row = 0
    for (let x = 0; x < n; x++) {
      row += solid[y * n + x] ?? 0
      integral[(y + 1) * stride + x + 1] = (integral[y * stride + x + 1] ?? 0) + row
    }
  }
  const total = integral[stride * stride - 1] ?? 0
  if (!total) return []
  const filled = (x0: number, y0: number, x1: number, y1: number) =>
    (integral[y1 * stride + x1] ?? 0) -
    (integral[y0 * stride + x1] ?? 0) -
    (integral[y1 * stride + x0] ?? 0) +
    (integral[y0 * stride + x0] ?? 0)

  const cellsFor = (step: number) => {
    const edges = gridEdges(n, step)
    const threshold = Math.max(1, minCoverage * step * step)
    const cells: Cell[] = []
    for (let row = 0; row < edges.length - 1; row++) {
      const y0 = edges[row] ?? 0
      const y1 = edges[row + 1] ?? 0
      if (y1 <= y0) continue
      for (let column = 0; column < edges.length - 1; column++) {
        const x0 = edges[column] ?? 0
        const x1 = edges[column + 1] ?? 0
        if (x1 <= x0) continue
        const inside = filled(x0, y0, x1, y1)
        if (inside >= threshold) cells.push([x0, y0, x1, y1, inside])
      }
    }
    return cells
  }

  // Find the grid spacing whose cell count comes closest to the target without passing it.
  let step = 1
  let cells: Cell[] = []
  if (total <= target) cells = cellsFor(1)
  else {
    const fits = (candidate: number) => {
      const next = cellsFor(candidate)
      if (next.length > target) return false
      if (next.length > cells.length) {
        cells = next
        step = candidate
      }
      return true
    }
    let low = 1
    let high = Math.max(1, Math.sqrt(total / target))
    while (!fits(high)) {
      low = high
      high *= 1.25
    }
    for (let i = 0; i < 12 && high - low > 0.0001; i++) {
      const middle = (low + high) / 2
      if (fits(middle)) high = middle
      else low = middle
    }
  }

  // Measure edge strength over the subject. Backdrop neighbors borrow the center value, so the
  // silhouette itself doesn't pull every rim dot outward.
  const edge = new Float32Array(area)
  const subjectLight = new Float32Array(total)
  const subjectEdge = new Float32Array(total)
  let seen = 0
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      if (!solid[i]) continue
      const center = light[i] ?? 0
      const at = (dx: number, dy: number) => {
        const j = Math.min(n - 1, Math.max(0, y + dy)) * n + Math.min(n - 1, Math.max(0, x + dx))
        return solid[j] ? (light[j] ?? center) : center
      }
      const gx = at(1, -1) + 2 * at(1, 0) + at(1, 1) - at(-1, -1) - 2 * at(-1, 0) - at(-1, 1)
      const gy = at(-1, 1) + 2 * at(0, 1) + at(1, 1) - at(-1, -1) - 2 * at(0, -1) - at(1, -1)
      const strength = Math.hypot(gx, gy) / 4
      edge[i] = strength
      subjectLight[seen] = center
      subjectEdge[seen] = strength
      seen++
    }
  }

  // Stretch the subject's own tonal range, ignoring the extreme 2% at either end.
  const low = percentile(subjectLight, 0.02)
  const span = percentile(subjectLight, 0.98) - low
  const reference = Math.max(edgeFloor, percentile(subjectEdge, 0.9))
  const spacing = step * step

  return cells.map(([x0, y0, x1, y1, inside]) => {
    let sumX = 0
    let sumY = 0
    let sumLight = 0
    let peak = -1
    let peakX = x0
    let peakY = y0
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * n + x
        if (!solid[i]) continue
        sumX += x
        sumY += y
        sumLight += light[i] ?? 0
        const strength = edge[i] ?? 0
        if (strength > peak) {
          peak = strength
          peakX = x
          peakY = y
        }
      }
    }
    const centerX = sumX / inside
    const centerY = sumY / inside
    const mean = sumLight / inside
    const sharpness = clamp01(peak / reference)
    const pull = sharpness * edgePull
    const x = centerX + (peakX - centerX) * pull
    const y = centerY + (peakY - centerY) * pull
    const raw = mean + ((light[peakY * n + peakX] ?? mean) - mean) * sharpness
    const tone = span > 1e-6 ? clamp01((raw - low) / span) : clamp01(raw)
    const coverage = Math.min(1, inside / spacing)
    return {
      x: (x + 0.5) / n - 0.5,
      y: (y + 0.5) / n - 0.5,
      size: minSize + (maxSize - minSize) * tone * Math.sqrt(coverage),
      tone
    }
  })
}
