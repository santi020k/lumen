const circle = Math.PI * 2
const clamp = (n: number) => Math.min(1, Math.max(0, n))

// Sample contour lines on folded slopes. The little ridges follow the fall line.
const ridge = (x: number, layer: number) => {
  const t = x + layer * 0.27
  const peak = Math.min(Math.abs(t + 0.09) * 1.24, 0.09 + Math.abs(t - 0.26) * 0.93, 0.135 + Math.abs(t + 0.46))
  return (
    Math.min(0.31, peak) +
    0.034 * Math.sin(t * 39) +
    0.016 * Math.sin(97 * t) +
    0.007 * Math.cos(239 * t) +
    0.004 * Math.sin(505 * t)
  )
}
export const landscape = (u: number, v: number, part: number, width: number, scale: number) => {
  const x = u - 0.5
  if (part < 0.105) {
    const a = circle * u
    const radius = 0.094 * Math.sqrt(v) * scale
    return {
      x: width * 0.194 + radius * Math.cos(a),
      y: -scale * 0.255 + radius * Math.sin(a),
      size: 0.78 + 0.36 * v,
      sun: true,
      tone: 0.94
    }
  }
  const back = part < 0.25
  const front = part > 0.79
  const depth = Math.floor(v * 36) / 36
  const t = x + depth * 0.06 * Math.sin(15 * x)
  const elevation = ridge(t, back ? 1 : 0)
  const valley = 0.28 - 0.5 * Math.abs(x) + 0.024 * Math.cos(32 * x) + 0.009 * Math.sin(100 * x)
  const crest = front ? valley : elevation - (back ? 0.275 : 0.32)
  const base = back ? ridge(x, 0) - 0.34 : valley - 0.018
  const floor = front ? 0.39 : base
  const y = crest + (floor - crest) * depth
  const shade = clamp(0.51 + 6 * (elevation - ridge(t - 0.024, back ? 1 : 0)) + 0.19 * Math.sin(t * 170 + depth * 5))
  const snow = depth < 0.16 + 0.095 * Math.cos(x * 95) + 0.054 * Math.sin(x * 257)
  let size = 0.62 + shade * 1.36
  if (snow) size *= 0.54
  if (depth === 0) size = 1.62
  if (back) return { x: x * width, y: y * scale, size: floor > crest ? 0.89 : 0, tone: 0.77 }
  if (front) return { x: x * width, y: y * scale, size: 1.74 - depth * 1.38, tone: 0.04 + 0.19 * depth }
  return { x: x * width, y: y * scale, size, tone: 0.65 - 0.47 * shade }
}
