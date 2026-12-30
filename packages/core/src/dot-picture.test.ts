import { expect, test } from 'vitest'
import { normalizeDotComposition, readDotProject } from './dot-composition.js'
import { encodePicture, maxPictureDots, type PictureSample, pictureCount, pictureSample } from './dot-picture.js'
import { projectDot, sampleDotParticles } from './dot-points.js'
import { dotImageSide, sampleDotImage } from './dot-sampling.js'

const samples = [
  { x: 0, y: 1023, radius: 0.5, rgb: 0x102030 },
  { x: 1023, y: 0, radius: 5.5, rgb: 0xff9045 }
]
const pixels = encodePicture(samples)

test('positions, radii and color survive packing without spilling into adjacent fields', () => {
  expect(pictureCount(pixels)).toBe(2)
  expect(samples.map((_, i) => pictureSample(pixels, i))).toEqual(samples)
  const clipped = encodePicture([{ x: -1, y: 1400, radius: 8, rgb: 0xffffff }])
  expect(pictureSample(clipped, 0)).toEqual({ x: 0, y: 1023, radius: 5.5, rgb: 0xffffff })
  expect(pictureCount(`p1_${'AbC-_9xy'.repeat(maxPictureDots)}`)).toBe(maxPictureDots)
  for (const invalid of ['p1_', 'p1_AbC+_9xy', pixels.slice(0, -1), 'p2_AbC-_9xy', `p1_${'x'.repeat(1000000)}`])
    expect(pictureCount(invalid)).toBe(0)
})

test('fine samples pack half-pixel centers, quarter-pixel radii and independent highlights', () => {
  const lights = [
    { x: 0.5, y: 1010.5, radius: 0.25, glint: 3 / 7, rgb: 0x8040ff },
    { x: 1023, y: 1023, radius: 8, glint: 1, rgb: 0xffffff }
  ]
  const packed = encodePicture(lights)
  expect(pixels.startsWith('p1_')).toBe(true)
  expect(packed.startsWith('p2_')).toBe(true)
  expect(pictureCount(packed)).toBe(2)
  expect(pictureCount(packed.slice(0, -1))).toBe(0)
  expect(lights.map((_, i) => pictureSample(packed, i))).toEqual(lights)
  const art = normalizeDotComposition({ pattern: 'image', pixels: packed, brilliance: 0.5 })
  expect(sampleDotParticles(art, 2)[1]?.glint).toBe(0.5)
})

test('separates nearby lights from black without filling the dark gaps', () => {
  const frame = new Uint8ClampedArray(dotImageSide ** 2 * 4)
  expect(() => sampleDotImage(frame.subarray(4))).toThrow('dimensions')
  for (let i = 3; i < frame.length; i += 4) frame[i] = 255
  for (let i = 0; i < 40; i++) {
    const index = 4 * (10 * dotImageSide + 10 + i * 5)
    frame.set([255, 130, 50, 255, 255, 130, 50, 255], index)
  }
  const image = sampleDotImage(frame)
  expect(image.density).toBe(40)
  expect(sampleDotImage(frame, 'afterglow')).toEqual(image)
  expect(pictureSample(image.pixels, 0)).toMatchObject({ x: 10.5, y: 10, rgb: 0xff8232 })
  expect(pictureSample(image.pixels, 39).x).toBe(205.5)
})

test('Afterglow clears a blank image and a plain backdrop without a source file', () => {
  const frame = new Uint8ClampedArray(dotImageSide ** 2 * 4)
  expect(() => sampleDotImage(frame, 'afterglow')).toThrow('no visible dots')
  frame.fill(255)
  expect(sampleDotImage(frame, 'afterglow')).toEqual(sampleDotImage(frame))
})

/** Builds a full-frame fixture once and samples it with Afterglow once, shared by its tests. */
const sharedAfterglow = (build: () => Uint8ClampedArray) => {
  let frame: Uint8ClampedArray | undefined
  let image: ReturnType<typeof sampleDotImage> | undefined
  const source = () => {
    frame ??= build()
    return frame
  }
  return {
    frame: source,
    image: () => {
      image ??= sampleDotImage(source(), 'afterglow')
      return image
    }
  }
}

// A grayscale oval lit from the left, with a dark ridge on the right.
const litOval = sharedAfterglow(() => {
  const frame = new Uint8ClampedArray(dotImageSide ** 2 * 4).fill(255)
  for (let y = 0; y < dotImageSide; y++) {
    const row = 1 - ((y - 480) / 410) ** 2
    if (row < 0) continue
    // Only the pixels inside the oval change, so skip the plain backdrop on each row.
    const reach = Math.ceil(300 * Math.sqrt(row))
    for (let x = Math.max(0, 512 - reach); x <= Math.min(dotImageSide - 1, 512 + reach); x++) {
      if (((x - 512) / 300) ** 2 + ((y - 480) / 410) ** 2 > 1) continue
      const tone = Math.round(215 - (x - 212) * 0.32)
      const index = 4 * (y * dotImageSide + x)
      frame[index] = tone
      frame[index + 1] = tone
      frame[index + 2] = tone
    }
  }
  return frame
})

// Tests run in file order, so this test samples the shared oval and the next one reuses it.
test('Afterglow follows the lit subject on a plain backdrop', () => {
  const image = litOval.image()
  expect(image.density).toBeGreaterThan(1000)
  expect(image.density).toBeLessThanOrEqual(maxPictureDots)
  const points = Array.from({ length: image.density }, (_, i) => pictureSample(image.pixels, i))
  expect(points.some(p => p.x < 120 && p.y < 120)).toBe(false)
  expect(points.some(p => p.x < 512 && (p.glint ?? 0) > 0.8 && p.rgb >>> 16 > (p.rgb & 255))).toBe(true)
  expect(points.some(p => p.x > 512 && p.rgb >>> 16 < (p.rgb & 255))).toBe(true)
})

test('Afterglow repeats its result and differs from the photo screen on a plain backdrop', () => {
  const frame = litOval.frame()
  expect(sampleDotImage(frame, 'afterglow')).toEqual(litOval.image())
  expect(litOval.image().pixels).not.toBe(sampleDotImage(frame).pixels)
})

// A feathered grayscale disc lit from the left. It runs off the left and
// bottom edges so the frame stays put, and its right rim falls into a ridge.
const depth = (x: number, y: number) => 520 - Math.hypot(x - 300, y - 560)
const hiddenAlpha = 40
const litCutout = sharedAfterglow(() => {
  const frame = new Uint8ClampedArray(dotImageSide ** 2 * 4)
  for (let y = 0; y < dotImageSide; y++) {
    for (let x = 0; x < dotImageSide; x++) {
      const d = depth(x, y)
      const alpha = Math.round(Math.min(1, Math.max(0, d / 16)) * 255)
      const lit = 225 - 0.24 * x
      const tone = d < 70 && x > 300 ? lit * 0.25 : lit
      const index = 4 * (y * dotImageSide + x)
      // Hidden pixels keep the zero fill, so they hold black with full green.
      if (alpha < hiddenAlpha) frame[index + 1] = 255
      else frame.fill(tone, index, index + 3)
      frame[index + 3] = alpha
    }
  }
  return frame
})

// Tests run in file order, so this test samples the shared cutout and the next one reuses it.
test('Afterglow keeps a lit cutout in its silhouette and trails warm and cool sparks past its dark edge', () => {
  const image = litCutout.image()
  expect(image.density).toBeGreaterThan(1000)
  expect(image.density).toBeLessThanOrEqual(maxPictureDots)
  const points = Array.from({ length: image.density }, (_, i) => pictureSample(image.pixels, i))
  // Sparks only travel right, so the transparent upper-left corner stays empty.
  expect(points.some(p => p.x < 200 && depth(p.x, p.y) < -24)).toBe(false)
  const glint = (list: PictureSample[]) => list.reduce((sum, p) => sum + (p.glint ?? 0), 0) / list.length
  const lit = points.filter(p => p.x < 220 && p.y < 700 && depth(p.x, p.y) > 24)
  const shade = points.filter(p => p.x > 480 && p.y < 700 && depth(p.x, p.y) > 100)
  expect(Math.min(lit.length, shade.length)).toBeGreaterThan(0)
  expect(glint(lit)).toBeGreaterThan(glint(shade))
  // The disc never reaches x = 820, so anything further right is a spark.
  const sparks = points.filter(p => p.x > 860)
  expect(sparks.some(p => p.rgb >>> 16 > (p.rgb & 255))).toBe(true)
  expect(sparks.some(p => p.rgb >>> 16 < (p.rgb & 255))).toBe(true)
  expect(new Set(sparks.map(p => p.glint)).size).toBeGreaterThan(2)
})

test('Afterglow ignores colors behind transparent cutout pixels and differs from the photo screen', () => {
  const frame = litCutout.frame()
  // Colors behind transparent pixels must never reach the result.
  const recolored = frame.slice()
  for (let index = 0; index < recolored.length; index += 4) {
    if ((recolored[index + 3] ?? 0) >= hiddenAlpha) continue
    recolored[index] = 255
    recolored[index + 1] = 0
    recolored[index + 2] = 255
  }
  expect(sampleDotImage(recolored, 'afterglow')).toEqual(litCutout.image())
  expect(litCutout.image().pixels).not.toBe(sampleDotImage(frame).pixels)
})

test('Afterglow keeps every edge of a full-frame photo whose border is not a plain backdrop', () => {
  const frame = new Uint8ClampedArray(dotImageSide ** 2 * 4)
  // Smooth color ramps along each edge and a darker center. No pinpoint lights.
  for (let y = 0; y < dotImageSide; y++) {
    for (let x = 0; x < dotImageSide; x++) {
      const out = Math.hypot(x - 512, y - 512) / 724
      const red = 90 + (130 * x) / 1023
      const blue = 200 - (110 * y) / 1023
      frame.set([red, 100 + 90 * out, blue, 255], 4 * (y * dotImageSide + x))
    }
  }
  const image = sampleDotImage(frame, 'afterglow')
  expect(image.pixels).not.toBe(sampleDotImage(frame).pixels)
  expect(image.density).toBeGreaterThan(1000)
  const points = Array.from({ length: image.density }, (_, i) => pictureSample(image.pixels, i))
  const near = (cx: number, cy: number) => points.some(p => Math.abs(p.x - cx) < 64 && Math.abs(p.y - cy) < 64)
  for (const [cx, cy] of [
    [0, 0],
    [1023, 0],
    [0, 1023],
    [1023, 1023]
  ] as const)
    expect(near(cx, cy)).toBe(true)
})

/** A horizontal row of dots across the whole width, so every flow band has samples. */
const row = encodePicture(Array.from({ length: 52 }, (_, i) => ({ x: i * 20, y: 512, radius: 2, rgb: 0xff8040 })))

test('detailed image flow direction clamps and stays separate from the scene transition direction', () => {
  const base = { pattern: 'image', pixels: row, flow: 1 }
  for (const [input, expected] of [
    [-20, 0],
    [400, 360],
    [Number.NaN, 0],
    ['90', 0],
    [135, 135]
  ] as const)
    expect(normalizeDotComposition({ ...base, flowDirection: input }).flowDirection).toBe(expected)
  expect(normalizeDotComposition({ ...base, flow: 3 }).flow).toBe(1)
  expect(normalizeDotComposition({ ...base, flow: -1 }).flow).toBe(0)
  for (const design of [
    { ...base, pixels: '00ff102030' },
    { ...base, pattern: 'icon' }
  ]) {
    const art = normalizeDotComposition({ ...design, flowDirection: 90 })
    expect(art.flowDirection).toBeUndefined()
    expect(art.flow).toBeUndefined()
  }
  const motion = (input: Record<string, unknown>) => {
    const art = normalizeDotComposition({ ...base, ...input })
    return sampleDotParticles(art, 52).map(p => ({
      x: p.x,
      y: p.y,
      radius: p.radius,
      color: p.color,
      at: p.wave?.(0.7)
    }))
  }
  const right = normalizeDotComposition({ ...base, flowDirection: 90, direction: 'right' })
  expect(right).toMatchObject({ flowDirection: 90, direction: 'right' })
  expect(normalizeDotComposition({ ...base, direction: 'center' })).toMatchObject({
    flowDirection: 0,
    direction: 'center'
  })
  expect(motion({ direction: 'right' })).toEqual(motion({ direction: 'left' }))
  expect(motion({ flowDirection: 360 })).toEqual(motion({ flowDirection: 0 }))
  expect(motion({ flowDirection: 90 })).not.toEqual(motion({ flowDirection: 0 }))
})

test('flowing image dots start in place, move mid loop and return at the end of each loop', () => {
  for (const [seconds, speed] of [
    [4, 1],
    [3, 1.5],
    [10, 0.3]
  ] as const) {
    const art = normalizeDotComposition({ pattern: 'image', pixels: row, flow: 1, seconds, speed })
    const particles = sampleDotParticles(art, 52)
    expect(particles.every(p => p.wave)).toBe(true)
    let moved = 0
    for (const [i, p] of particles.entries()) {
      const start = projectDot(art, p, i, 52, 0, 1)
      expect(start).toEqual({ x: art.scale * p.x, y: art.scale * p.y, z: 0 })
      const end = projectDot(art, p, i, 52, art.seconds, 1)
      expect(end.x).toBeCloseTo(start.x, 9)
      expect(end.y).toBeCloseTo(start.y, 9)
      const middle = projectDot(art, p, i, 52, art.seconds / 2, 1)
      if (Math.hypot(middle.x - start.x, middle.y - start.y) > 1e-4) moved++
    }
    expect(moved).toBeGreaterThan(10)
  }
  const still = normalizeDotComposition({ pattern: 'image', pixels: row })
  expect(sampleDotParticles(still, 52).some(p => p.wave)).toBe(false)
})

test('keeps saturated rims around white peaks and leaves purely colored lights free of white centers', () => {
  const frame = new Uint8ClampedArray(dotImageSide ** 2 * 4)
  for (let i = 3; i < frame.length; i += 4) frame[i] = 255
  for (let i = 0; i < 40; i++) {
    const offset = 4 * (10 * dotImageSide + 10 + i * 10)
    frame.set([255, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255], offset)
  }
  frame.set([0, 0, 255, 255], 4 * (10 * dotImageSide + 500))
  const image = sampleDotImage(frame)
  expect(image.density).toBe(41)
  expect(pictureSample(image.pixels, 0)).toMatchObject({ x: 11, y: 10, rgb: 0xff5555, glint: 1 })
  expect(pictureSample(image.pixels, 40)).toMatchObject({ x: 500, y: 10, rgb: 0x0000ff, glint: 0 })
})

test('only detailed images extend density ranges, including their animation keys', () => {
  const image = {
    pattern: 'image',
    pixels: `p1_${'AbC-_9xy'.repeat(maxPictureDots)}`,
    keyframes: [{ property: 'density', value: 99999, at: 1 }]
  }
  const project = readDotProject(JSON.stringify({ scenes: [image, image, image], layers: [image] }))
  expect(project.scenes[2]?.density).toBe(maxPictureDots)
  expect(project.layers[0]?.keyframes[0]?.value).toBe(maxPictureDots)
  expect(normalizeDotComposition({ ...image, pattern: 'icon' }).pixels).toBe('')
  const legacy = normalizeDotComposition({ ...image, pixels: '00ff102030', density: 5000 })
  expect(legacy.density).toBe(4000)
  expect(sampleDotParticles(legacy, 1)[0]).toMatchObject({ x: -1, y: 1, color: '#102030' })
})

test('grading preserves the original colors, hides dark points and tints highlights', () => {
  const original = normalizeDotComposition({ pattern: 'image', pixels })
  const graded = normalizeDotComposition({ ...original, exposure: 9, contrast: -1, cutoff: 0.25, tint: 3 })
  expect(graded).toMatchObject({ pixels, density: 2, exposure: 3, contrast: 0.5, tint: 1 })
  expect(sampleDotParticles(graded, 2)[0]?.radius).toBe(0)
  const palette = Array.from({ length: 101 }, () => '#ff0055')
  expect(sampleDotParticles({ ...original, tint: 1 }, 2, palette)[1]?.color).toBe('#ff0055')
  expect(sampleDotParticles(original, 2)[0]).toMatchObject({ x: -1, y: 1, radius: 0.5, color: '#102030' })
})

test('saturation and bloom tint default to neutral, clamp and exist only on detailed images', () => {
  const fine = encodePicture([{ x: 0.5, y: 4, radius: 0.25, glint: 1, rgb: 0x3080f0 }, ...samples])
  for (const packed of [pixels, fine]) {
    const neutral = normalizeDotComposition({ pattern: 'image', pixels: packed })
    expect(neutral).toMatchObject({ saturation: 1, bloomTint: 1 })
    const explicit = normalizeDotComposition({ ...neutral, saturation: 1, bloomTint: 1 })
    expect(sampleDotParticles(explicit, 3)).toEqual(sampleDotParticles(neutral, 3))
    expect(normalizeDotComposition({ ...neutral, saturation: 5, bloomTint: -3 })).toMatchObject({
      pixels: packed,
      saturation: 2,
      bloomTint: 0
    })
    expect(normalizeDotComposition({ ...neutral, saturation: -1, bloomTint: 4 })).toMatchObject({
      saturation: 0,
      bloomTint: 1
    })
    expect(normalizeDotComposition({ ...neutral, saturation: '2', bloomTint: Number.NaN })).toMatchObject({
      saturation: 1,
      bloomTint: 1
    })
    const gray = normalizeDotComposition({ ...neutral, saturation: 0, bloomTint: 0, tint: 1 })
    expect(gray).toMatchObject({ saturation: 0, bloomTint: 0 })
    for (const { color } of sampleDotParticles(gray, 3, ['#ff0055'])) {
      if (!color) throw new Error('Expected a sampled color')
      expect(color.slice(1, 3)).toBe(color.slice(3, 5))
      expect(color.slice(3, 5)).toBe(color.slice(5, 7))
    }
  }
  for (const design of [
    { pattern: 'image', pixels: '00ff102030', saturation: 0, bloomTint: 0 },
    { pattern: 'icon', pixels, saturation: 0, bloomTint: 0 }
  ]) {
    const art = normalizeDotComposition(design)
    expect(art.saturation).toBeUndefined()
    expect(art.bloomTint).toBeUndefined()
  }
})

test('a connected backdrop fades without erasing a matching highlight inside the subject', () => {
  const points = Array.from({ length: 64 * 64 }, (_, i) => {
    const x = i % 64
    const y = Math.floor(i / 64)
    const border = Math.max(Math.abs(x - 32), Math.abs(y - 32)) === 10
    return { x: x * 16, y: y * 16, radius: 2.5, rgb: border ? 0x331122 : 0xfafafa }
  })
  const art = normalizeDotComposition({ pattern: 'image', pixels: encodePicture(points), backdrop: 0.25 })
  const masked = sampleDotParticles(art, points.length)
  expect(masked[0]?.radius).toBe(0)
  expect(masked[32 * 64 + 32]?.radius).toBe(2.5)
  const restored = sampleDotParticles({ ...art, backdrop: 0 }, points.length)
  expect(restored[0]?.radius).toBe(2.5)
  const wind = sampleDotParticles({ ...art, backdrop: 0, dispersion: 1 }, points.length)
  expect(wind[0]).toEqual(restored[0])
  expect(wind.some((p, i) => p.x > (restored[i]?.x ?? p.x))).toBe(true)
})
