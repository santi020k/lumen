const circle = Math.PI * 2
const clamp = (n: number) => Math.min(1, Math.max(0, n))

// A hovering hummingbird. Only the two fans of flight feathers pivot at the shoulder.
export const hummingbird = (u: number, v: number, part: number, scale: number) => {
  const dot = (x: number, y: number, size: number, tone: number, wing = 0) => ({
    x: x * scale,
    y: y * scale,
    size,
    tone,
    wing
  })
  const angle = circle * u
  const radius = Math.sqrt(v)
  if (part < 0.5) {
    const rear = part < 0.135
    const count = rear ? 9 : 15
    const feather = Math.floor(u * count)
    const along = v ** 0.72
    const spread = feather / (count - 1)
    const across = u * count - feather - 0.5
    const bend = 0.075 * Math.sin(along * Math.PI)
    const taper = Math.sin(along * Math.PI) ** 0.55
    const tipX = rear ? -0.23 + spread * 0.32 : -0.51 + spread ** 1.7 * 0.29
    const tipY = rear ? -0.46 + spread ** 2 * 0.26 : -0.36 + spread * 0.385
    const edge = Math.abs(across)
    const vane = across * taper * (rear ? 0.038 : 0.033)
    const x = -0.018 + along * (tipX + 0.018) + bend + vane * tipY * 2
    const y = -0.008 + along * (tipY + 0.008) - bend * 0.58 - vane * tipX * 2
    const shaft = edge < 0.06
    return dot(
      x,
      y,
      shaft ? 1.32 : 0.54 + edge * 0.94,
      rear ? 0.12 + spread * 0.24 : 0.24 + 0.68 * along + across * 0.13,
      rear ? -1 : 1
    )
  }
  if (part < 0.615) {
    const plume = Math.floor(u * 7)
    const s = plume / 6
    const width = (u * 7 - plume - 0.5) * 0.052 * Math.sin(Math.PI * v)
    return dot(
      -0.13 - v * (0.32 - 0.22 * s) + width,
      0.14 + v * (0.07 + 0.19 * s) + width,
      0.72 + 0.48 * v,
      0.12 + s * 0.36
    )
  }
  if (part < 0.83) {
    const length = 0.245 * radius * Math.cos(angle)
    const girth = 0.106 * radius * Math.sin(angle) * (1 + length * 1.8)
    const x = -0.035 + length * 0.79 + girth * 0.61
    const y = 0.058 - length * 0.61 + girth * 0.79
    const fleck = Math.sin(130 * length + 2 * Math.cos(85 * girth))
    return dot(x, y, 0.94 + 0.26 * fleck + 0.24 * radius, clamp(0.49 + girth * 4 + 0.12 * fleck))
  }
  if (part < 0.866) {
    return dot(0.202 + u * 0.293, -0.103 - 0.04 * u + (v - 0.5) * 0.025 * (1 - u), 0.84 - 0.35 * u, 0.15)
  }
  const eyeX = 0.158
  const eyeY = -0.109
  if (part < 0.876) {
    const glint = v < 0.14
    const size = glint ? 0.003 : 0.016
    return dot(
      eyeX + size * Math.cos(angle) + (glint ? 0.005 : 0),
      eyeY + size * Math.sin(angle) - (glint ? 0.005 : 0),
      0.96,
      0.04
    )
  }
  const x = 0.135 + radius * 0.093 * Math.cos(angle)
  const y = -0.085 + radius * 0.086 * Math.sin(angle)
  if (Math.hypot(x - eyeX, y - eyeY) < 0.015) return dot(x, y, 0, 0)
  const bib = y > -0.079 + 0.014 * Math.sin(50 * x)
  return dot(x, y, 0.92 + 0.24 * radius, bib ? 0.62 + 0.27 * v : 0.09 + 0.18 * radius)
}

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
