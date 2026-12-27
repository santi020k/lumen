// Writes reference values from packages/core/src/dot-model.ts for the adapters that port it, so the
// SwiftUI, Compose, ArkUI and GPUI dots are tested against the numbers the browser draws.
//
// Each line is `name|inputs|outputs` with comma-separated numbers, which every platform can parse
// without a JSON library. Run with --check to fail when a file is stale.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const { build } = createRequire(new URL('../packages/elements/package.json', import.meta.url))('esbuild')
const check = process.argv.includes('--check')

const bundle = await build({
  bundle: true,
  entryPoints: [fileURLToPath(new URL('../packages/core/src/dot-model.ts', import.meta.url))],
  format: 'esm',
  logLevel: 'silent',
  platform: 'neutral',
  target: 'es2022',
  write: false
})

const code = bundle.outputFiles[0]?.text

assert.ok(code, 'esbuild produced no dot model.')

const model = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)
const lines = []

const number = value => {
  assert.ok(Number.isFinite(value), 'Reference values must be finite.')

  return String(Number(value.toFixed(6)))
}

const add = (name, inputs, outputs) => {
  lines.push(`${name}|${inputs.map(number).join(',')}|${outputs.map(number).join(',')}`)
}

/** First, last and evenly spread indexes. */
const spread = length => [...new Set([0, 1, Math.floor(length / 3), Math.floor(length / 2), length - 1])]

for (const seed of [7, 11]) {
  const random = model.createDotRandom(seed)

  add(
    'random',
    [seed],
    Array.from({ length: 8 }, () => random())
  )
}

add('follow', [1, 0, 0.016, 2.2], [model.followDot(1, 0, { elapsed: 0.016, still: false }, 2.2)])

add('follow', [0.0005, 0, 0.016, 2.2], [model.followDot(0.0005, 0, { elapsed: 0.016, still: false }, 2.2)])

// Inputs: width, height, density (0 low, 1 medium, 2 high), then left, top, right, bottom of quiet areas.
// Outputs: gap, count, then index, x, y, presence of a few dots.
const densities = ['low', 'medium', 'high']

for (const [width, height, density, ...quiet] of [
  [390, 320, 1],
  [390, 320, 0, 95, 120, 295, 200],
  [1440, 900, 2]
]) {
  const rects = quiet.length === 0 ? [] : [{ bottom: quiet[3], left: quiet[0], right: quiet[2], top: quiet[1] }]
  const { dots, gap } = model.layoutDotField(width, height, densities[density], rects)

  add(
    'field-layout',
    [width, height, density, ...quiet],
    [
      gap,
      dots.length,
      ...spread(dots.length).flatMap(index => [index, dots[index].x, dots[index].y, dots[index].presence])
    ]
  )
}

// Inputs: x, y, time, then age, x, y of ripples. Outputs: lift, alpha, radius for presence 1 and gap 16.
for (const [x, y, time, ...ripple] of [
  [40, 60, 0],
  [180, 120, 6],
  [300, 280, 12.5],
  [180, 120, 6, 0.3, 90, 90],
  [240, 90, 2, 0.8, 20, 200, 0.1, 230, 80]
]) {
  const ripples = []

  for (let index = 0; index < ripple.length; index += 3)
    ripples.push({ age: ripple[index], x: ripple[index + 1], y: ripple[index + 2] })

  const lift = model.liftDotField(x, y, time, ripples)

  add('field-lift', [x, y, time, ...ripple], [lift, model.dotFieldAlpha(lift), model.dotFieldRadius(1, 16, lift)])
}

for (const distance of [0, 40, 120]) add('field-near', [distance], [model.nearDotField(distance)])

// Inputs: width, height, corner radius. Outputs: gap, count, then index and every field of a few dots.
for (const [width, height, radius] of [
  [340, 200, 16],
  [120, 48, 0],
  [1200, 800, 24]
]) {
  const { dots, gap } = model.layoutDotSurface(width, height, radius)

  add(
    'surface-layout',
    [width, height, radius],
    [
      gap,
      dots.length,
      ...spread(dots.length).flatMap(index => {
        const { drift, hue, phase, scale, speed, x, y } = dots[index]

        return [index, x, y, drift, hue, phase, scale, speed]
      })
    ]
  )
}

// Inputs: width, height, corner radius, index, scatter, time. Outputs: x, y, radius, flatness, alpha, loose.
{
  const [width, height, radius] = [340, 200, 16]
  const { dots, gap } = model.layoutDotSurface(width, height, radius)
  const placed = model.createDotSurfacePlacement()
  const stray = dots.findIndex(dot => dot.drift > 0.5)

  for (const index of [0, stray, Math.floor(dots.length / 2), dots.length - 1]) {
    for (const [scatter, time] of [
      [1, 6],
      [0.4, 2.5],
      [0, 1]
    ]) {
      model.placeDotSurfaceDot(dots[index], { gap, height, scatter, time, width }, placed)

      add(
        'surface-dot',
        [width, height, radius, index, scatter, time],
        [placed.x, placed.y, placed.radius, placed.flatness, placed.alpha, placed.loose]
      )
    }
  }
}

for (const [failure, time] of [
  [0.5, 0.2],
  [1, 3]
])
  add('surface-shake', [failure, time], [model.shakeDotSurface(failure, time)])

// The mask is a centered circle. Inputs: width, height, circle radius, count (0 for none), starting gap.
// Outputs: gap, number of points, then index, x, y of a few points.
const circle = (width, height, radius) => (x, y) => Math.hypot(x - width / 2, y - height / 2) <= radius

const shapeCases = [
  [200, 100, 45, 0, 6],
  [200, 100, 45, 100, 6],
  [320, 320, 150, 0, 3.2]
]

const shapePoints = ([width, height, radius, count, gap]) =>
  model.layoutDotShape(circle(width, height, radius), { height, width }, { count: count || undefined, gap })

for (const shape of shapeCases) {
  const { gap, points } = shapePoints(shape)

  add('shape-layout', shape, [
    gap,
    points.length,
    ...spread(points.length).flatMap(index => [index, points[index].x, points[index].y])
  ])
}

// The first gather of a shape, with seed 11. Inputs: a shape-layout case, index, age.
// Outputs: bend, delay, fromX, fromY, x, y.
for (const age of [0, 0.7, 1.2, 3]) {
  const [width, height] = shapeCases[1]
  const dots = model.gatherDotShape(shapePoints(shapeCases[1]).points, [], { height, width }, model.createDotRandom(11))

  for (const index of [0, 50, 99]) {
    const dot = dots[index]

    model.moveDotShapeDot(dot, age)

    add('shape-dot', [...shapeCases[1], index, age], [dot.bend, dot.delay, dot.fromX, dot.fromY, dot.x, dot.y])
  }
}

for (const distance of [0, 48, 120]) add('shape-push', [distance], [model.pushDotShape(distance)])

// Inputs: pattern (0 ripple, 1 orbit, 2 scan), dots per side.
// Outputs: steps, then step and mark (1 check, 2 cross, 3 both) of every dot, row by row.
for (const [pattern, name] of ['ripple', 'orbit', 'scan'].entries()) {
  for (const isSmall of [true, false]) {
    const { dots, grid, steps } = model.createDotStatusLattice(name, isSmall)

    add(
      'status-lattice',
      [pattern, grid],
      [steps, ...dots.flatMap(dot => [dot.step, Number(dot.success) + 2 * Number(dot.error)])]
    )
  }
}

// Inputs: step, steps, time. Outputs: loading diameter, still diameter, both in cells.
for (const [step, steps, time] of [
  [0, 12, 0],
  [0, 12, 0.352],
  [5, 12, 1],
  [11, 16, 2.4],
  [-1, 16, 1]
])
  add('status-pulse', [step, steps, time], [model.pulseDotStatus(step, steps, time), model.stillDotStatus(step, steps)])

const text = `${lines.join('\n')}\n`
const generatedBy = 'Generated by scripts/generate-dot-fixtures.mjs from packages/core/src/dot-model.ts; do not edit.'

const outputs = [
  ['packages/arkui/tests/fixtures/dot-reference.txt', text],
  ['packages/compose/src/test/resources/lumen-dot-reference.txt', text],
  ['packages/gpui/src/dots/reference.txt', text],
  ['packages/gpui-ce/src/dots/reference.txt', text],
  [
    'packages/swift/Tests/LumenUITests/DotReference.generated.swift',
    `// ${generatedBy}\n\nlet lumenDotReference = """\n${text}"""\n`
  ]
]

for (const [path, content] of outputs) {
  const file = new URL(`../${path}`, import.meta.url)

  if (check) {
    const current = await readFile(file, 'utf8').catch(() => '')

    if (current !== content) {
      process.stderr.write(`${path} is stale. Run \`pnpm run generate:dot-fixtures\`.\n`)

      process.exitCode = 1
    }
  } else {
    await mkdir(dirname(fileURLToPath(file)), { recursive: true })

    await writeFile(file, content)
  }
}

process.stdout.write(`${check ? 'Checked' : 'Generated'} ${lines.length} dot reference values.\n`)
