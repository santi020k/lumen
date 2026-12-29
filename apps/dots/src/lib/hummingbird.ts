import { createDotRandom } from '@santi020k/lumen-core/dot-model'
import type { Point } from './constellation'

// Coordinates are thousandths of the span, with the shoulder at the origin.
// The red channel identifies the plumage color. Only sampled dots reach the page.
type Paint = (tone: number, outline: string) => void

const body = (paint: Paint) => {
  // Forked tail, with shorter inner feathers.
  paint(0, 'M-117 104 Q-224 229 -412 299 Q-350 315 -138 185 Q-259 306 -344 403 Q-278 400 -71 158Z')
  for (let i = 0; i < 5; i++) {
    const x = -396 + i * 26
    const y = 305 + i * 21
    paint(1 + (i % 3), `M-109 134 Q-231 258 ${x} ${y} Q${x + 50} ${y + 12} -86 166Z`)
  }
  // Back, crown, throat and breast share one continuous contour.
  const outline =
    'M-222 246 C-144 133 -163 63 -64 -22 Q-8 -66 44 -91 C82 -178 190 -176 225 -111 L259 -99 L220 -83 Q199 -38 167 -31 C137 17 147 80 67 127 Q-9 182 -222 246Z'
  paint(0, outline)
  paint(2, 'M-204 228 Q-158 158 -139 89 Q-90 -32 46 -82 Q34 15 -13 86 Q-109 150 -204 228Z')
  paint(3, 'M-171 190 Q-116 51 -34 20 Q-55 86 -171 190Z')
  paint(1, 'M-193 229 Q-41 129 -14 59 Q57 -17 132 13 Q116 145 -193 229Z')
  paint(2, 'M-167 217 Q-50 161 3 67 Q59 53 109 50 Q79 138 -167 217Z')
  paint(3, 'M-100 184 Q-7 131 12 79 L85 65 Q44 130 -100 184Z')
  paint(5, 'M-77 175 Q-4 131 28 88 L92 65 Q56 122 -77 175Z')
  paint(2, 'M42 -88 Q104 -199 211 -116 Q149 -135 111 -96 Q90 -80 42 -88Z')
  paint(3, 'M69 -115 Q135 -179 201 -123 Q135 -150 69 -115Z')
  paint(5, 'M49 -66 Q98 -78 138 -62 Q91 -59 49 -37Z')
  paint(
    4,
    'M36 -27 Q93 -60 163 -56 L207 -72 Q168 -30 151 4 L142 0 L128 32 L122 25 L96 60 L96 47 L54 85 L56 70 L26 85 Q55 21 36 -27Z'
  )
  paint(6, 'M67 -19 Q109 -41 169 -45 Q131 12 78 40 Q84 11 67 -19Z')
  paint(5, 'M103 -18 Q130 -30 152 -31 L111 0Z')
  paint(0, 'M186 -111 Q358 -109 503 -133 Q416 -104 204 -89Z')
  paint(1, 'M227 -105 L440 -123 L247 -99Z')
  // Eye ring and reflected light.
  paint(5, 'M125 -95 a27 27 0 1 0 54 0 a27 27 0 1 0 -54 0')
  paint(0, 'M131 -95 a21 21 0 1 0 42 0 a21 21 0 1 0 -42 0')
  paint(3, 'M152 -102 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0')
}

const wing = (paint: Paint, rear: boolean) => {
  // Each primary curves back from the wrist. The shafts converge under the coverts.
  for (let i = 13; i >= 0; i--) {
    const s = i / 13
    const x = -485 + 308 * s ** 1.75
    const y = -324 + 364 * s
    const elbow = -202 + 62 * s
    const bend = -188 + 226 * s
    const width = 24 + 12 * s
    paint(
      i % 3 === 0 ? 0 : 1,
      `M0 0 Q${elbow} ${bend - 65} ${x} ${y} Q${x + 18} ${y + width} ${elbow} ${bend + 8} Q-58 ${bend * 0.5 + 52} 0 0Z`
    )
    paint(rear ? 1 : 2, `M-32 -10 Q${elbow} ${bend - 15} ${x + 20} ${y + 10} Q${elbow} ${bend + 1} -32 -10Z`)
  }
  paint(1, 'M32 6 Q-81 -165 -277 -204 Q-174 -87 -131 30 Q-26 74 32 6Z')
  paint(2, 'M24 -4 Q-61 -133 -249 -188 Q-158 -121 -105 -6 Q-65 46 24 -4Z')
  paint(3, 'M17 -6 Q-91 -135 -192 -152 Q-122 -117 -72 -35 Q-28 4 17 -6Z')
  for (let i = 0; i < 9; i++) {
    const y = i * 14 - 108
    paint(i % 2 === 0 ? 1 : 2, `M6 0 Q-75 ${y} ${-186 + 7 * i} ${y * 1.4} Q-85 ${y + 48} 6 0Z`)
  }
}

export const birdSpan = (width: number, height: number) => Math.min(width * 0.86, height * 0.79)

export const hummingbird = (span: number, count: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = 1040
  canvas.height = 900
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.translate(520, 450)
  const random = createDotRandom(73)
  const result: Point[] = []
  const paint: Paint = (tone, outline) => {
    ctx.fillStyle = `rgb(${tone * 40} 0 0)`
    ctx.fill(new Path2D(outline))
  }
  for (const layer of [-1, 0, 1]) {
    ctx.clearRect(-520, -450, 1040, 900)
    if (layer === 0) body(paint)
    else wing(paint, layer < 0)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let area = 0
    for (let i = 3; i < pixels.length; i += 4) if ((pixels[i] ?? 0) > 128) area++
    const share = layer === 0 ? 0.51 : 0.245
    const step = Math.sqrt(area / (count * share))
    for (let row = 0; row * step < canvas.height; row++) {
      for (let col = (row % 2) * 0.5; col * step < canvas.width; col++) {
        const x = Math.floor((col + random() * 0.31) * step)
        const y = Math.floor((row + random() * 0.31) * step)
        const offset = (y * canvas.width + x) * 4
        if ((pixels[offset + 3] ?? 0) < 128) continue
        const tone = Math.round((pixels[offset] ?? 0) / 40)
        const eye = layer === 0 && Math.hypot(x - 672, y - 355) < 27
        const size = ((step * span) / 1000) * (eye ? 0.68 : 0.38 + random() * 0.15)
        const reach = Math.hypot(x - 520, y - 450) / 600
        result.push({
          x: ((x - 520) * span) / 1000,
          y: ((y - 450) * span) / 1000,
          size,
          tone: (tone + 0.5) / 7,
          wing: layer,
          pupil: eye && tone === 0,
          reach
        })
      }
    }
  }
  // Distribute each layer over the whole flight instead of revealing it in scan order.
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const a = result[i]
    const b = result[j]
    if (a && b) {
      result[i] = b
      result[j] = a
    }
  }
  return result
}
