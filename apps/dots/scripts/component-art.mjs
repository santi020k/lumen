import { createDotRandom } from '@santi020k/lumen-core/dot-model'
import sharp from 'sharp'

// Small editorial illustrations, independent of browser animation timing, fonts and WebGL.
const { cos, sin, hypot, abs, PI } = Math
const tau = PI * 2
const palette = ['#ffbd82', '#ff794d', '#ff5168', '#de4ca7', '#a573ff', '#8277ff']
const glyphs = {
  4: [2, 6, 10, 18, 31, 2, 2],
  2: [14, 17, 1, 2, 4, 8, 31],
  D: [30, 17, 17, 17, 17, 17, 30],
  O: [14, 17, 17, 17, 17, 17, 14],
  T: [31, 4, 4, 4, 4, 4, 4],
  S: [15, 16, 16, 14, 1, 1, 30],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30]
}

export const componentArt = async slug => {
  const random = createDotRandom(71)
  const marks = []
  const dot = (x, y, r = 5, opacity = 1, shade = (x + y + 420) / 840) => {
    const fill = palette[Math.max(0, Math.min(5, Math.floor(6 * shade)))]
    marks.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" opacity="${opacity.toFixed(2)}"/>`
    )
  }
  const curve = (count, sample) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1)
      sample(t, t * tau)
    }
  }
  const grid = sample => {
    for (let x = -224; x <= 224; x += 14) for (let y = -224; y <= 224; y += 14) sample(x, y, hypot(x, y))
  }
  const word = (text, gap, offset = 0, transform = dot) => {
    for (const [i, char] of [...text].entries()) {
      for (const [row, bits] of glyphs[char].entries()) {
        for (let col = 0; col < 5; col++)
          if (bits & (16 >> col)) {
            transform((6 * i + col + 1 - 3 * text.length) * gap, (row - 3) * gap + offset, gap * 0.4)
          }
      }
    }
  }
  const words = {
    counter: () => word('42', 36),
    text: () => word('DOT', 26),
    typography: () => {
      word('DO', 28, -116)
      word('TS', 28, 116)
    },
    ticker: () => word('DOTS', 20, 0, (x, y, r) => dot(x, y - x * 0.32, r, 1 - abs(x) / 360)),
    magnet: () => word('DOT', 25, 0, (x, y, r) => dot(x, y - 120 * Math.exp(-hypot(x - 42, y + 80) / 65), r)),
    scramble: () =>
      word('DOTS', 19, 0, (x, y, r) => dot(x, y + (x > 40 ? Math.round((random() - 0.5) * 10) * 19 : 0), r)),
    'page-transition': () => {
      word('A', 30, -105, (x, y, r) => dot(x - 96, y, r, 0.65))
      word('B', 30, 105, (x, y, r) => dot(x + 96, y, r))
    }
  }
  const patterns = {
    ...words,
    border: () =>
      grid((x, y) => {
        if ((abs(x) === 224 && abs(y) <= 140) || abs(y) === 140) dot(x, y, 5 + 2 * sin(x / 42))
      }),
    chart: () =>
      grid((x, y) => {
        if (y >= -170 * cos(Math.floor((x + 224) / 84) * 1.4) && y < 200 && x % 84) dot(x, y)
      }),
    progress: () =>
      grid((x, y, d) => {
        if (d < 222) dot(x, y, 5, y > -70 ? 1 : 0.14)
      }),
    status: () => curve(36, t => dot(380 * t - 190, 96 - abs(t - 0.36) * 470, 10)),
    'reading-progress': () => curve(17, t => dot(t * 448 - 224, 0, 10, t < 0.68 ? 1 : 0.2)),
    gradient: () =>
      grid((x, y, d) => {
        if (d < 230) dot(x, y, 6 - d / 56, 1, (sin(x / 83 + y / 120) + 1) / 2)
      }),
    reveal: () => grid((x, y, d) => dot(x, y, Math.max(0.4, 7 - d / 42))),
    transition: () => grid((x, y, d) => dot(x, y, 3 + 2.7 * sin(d / 20))),
    surface: () =>
      grid((x, y) => {
        if (abs(y) < 154) dot(x, y + random() * 80 - 40, 2 + random() * 4, 0.4 + random() * 0.6)
      }),
    dissolve: () =>
      grid((x, y) => {
        if (abs(y) < 140) dot(x, y + (random() - 0.5) * (x + 224) * 0.94, 5 - x / 70)
      }),
    veil: () => grid((x, y) => dot(x + random() * 12, y + random() * 12, random() * 6, random())),
    field: () => grid((x, y, d) => dot(x, y + 24 * sin(d / 30), 4 + 2 * cos(d / 30))),
    physics: () =>
      grid((x, y, d) => {
        const a = 2 * Math.exp(-d / 140)
        dot(x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), 3 + random() * 3)
      }),
    burst: () =>
      curve(42, (_, a) => {
        const length = 130 + random() * 118
        curve(14, t => dot(cos(a) * length * t, sin(a) * length * t, t * 6, t))
      }),
    constellation: () => {
      const points = [
        [-210, 74],
        [-115, -112],
        [46, -196],
        [198, -32],
        [92, 172],
        [-42, 116],
        [24, -26]
      ]
      for (const [x, y] of points) {
        for (const [u, v] of points)
          if (hypot(x - u, y - v) < 240 && x < u) curve(20, t => dot(x + t * (u - x), y + t * (v - y), 2))
        dot(x, y, 12)
      }
    },
    trail: () => curve(76, (t, a) => dot(224 * cos(a * 0.88), 150 * sin(2 * a * 0.88), 2 + 7 * t, 0.2 + 0.8 * t)),
    cursor: () => curve(42, (t, a) => dot(420 * t - 210, 90 * sin(a) - 150 * t + 75, 1 + 10 * t, t)),
    drawing: () => curve(150, (_, a) => dot(210 * sin(2 * a), 165 * cos(3 * a), 4)),
    signature: () =>
      curve(160, (t, a) => dot(400 * t - 200 + 58 * cos(a * 4), 140 * sin(a * 4) * (1 - t) - 90 * t + 60, 4)),
    shape: () =>
      grid((x, y) => {
        if (abs(x) + abs(y) < 232) dot(x, y)
      }),
    illustration: () =>
      curve(125, (_, a) =>
        dot(215 * sin(a) ** 3, -13 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)), 6)
      ),
    geometry: () => curve(540, (_, a) => dot((152 + 68 * cos(9 * a)) * cos(a), (152 + 68 * cos(9 * a)) * sin(a), 4)),
    globe: () =>
      grid((x, y, d) => {
        if (d < 221) dot(x, y, 2 + 3 * Math.sqrt(1 - (d / 221) ** 2), 0.7 + 0.3 * sin(x / 26 + y / 48))
      }),
    scene: () => {
      grid((x, y, d) => {
        if (d < 130) dot(x, y)
      })
      curve(106, (_, a) => dot(227 * cos(a), 85 * sin(a) - 110 * cos(a), 5))
    },
    sequence: () => {
      for (const x of [-154, 0, 154]) curve(32, (_, a) => dot(x + 62 * cos(a), x * 0.62 + 62 * sin(a), 5))
    },
    scroll: () => {
      for (const y of [-122, 0, 122]) curve(31, t => dot(340 * t - 170, y + 56 - abs(t - 0.5) * 218, 6, 0.65 + y / 360))
    },
    morph: () =>
      grid((x, y, d) => {
        if (d < 200 + 36 * sin(x / 50) && abs(y) < 168) dot(x, y)
      }),
    audio: () =>
      grid((x, y) => {
        if (abs(y) < 24 + 180 * abs(sin(x / 53) * cos(x / 24))) dot(x, y)
      }),
    wave: () =>
      grid((x, y) => {
        if (abs(y) < 24 + 160 * abs(cos(x / 64) * sin(x / 18))) dot(x, y, 5, x < 40 ? 1 : 0.22)
      }),
    flow: () => grid((x, y) => dot(x, y * 0.4 + Math.sign(y) * 110 * (x / 448 + 0.5) ** 2, 3)),
    spectrum: () => grid((x, y) => dot(x, y * 0.32 + 100 * sin(x / 88), 3, 1, (x + 224) / 448)),
    poster: () => grid((x, y) => dot(x, y * 0.5 * cos(x / 76) + 116 * sin(x / 82), 3)),
    image: () =>
      grid((x, y) => {
        if (y > abs(x + 70) * 0.88 - 115 || hypot(x - 110, y + 112) < 60) dot(x, y)
      })
  }
  const draw = patterns[slug]
  if (!Object.hasOwn(patterns, slug)) throw new Error(`Missing Dots card illustration for ${slug}`)
  draw()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="540" viewBox="-270 -270 540 540">${marks.join('')}</svg>`
  return `data:image/png;base64,${(await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64')}`
}
