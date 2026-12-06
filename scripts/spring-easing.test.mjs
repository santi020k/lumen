import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import {
  springDamping,
  springOvershoot,
  springPosition,
  springSettleMs,
  springToCssEasing
} from './lib/spring-easing.mjs'

const source = JSON.parse(await readFile(new URL('../tokens/lumen.tokens.json', import.meta.url), 'utf8'))

const canonicalSprings = Object.entries(source.motion.spring)
  .filter(([name]) => !name.startsWith('$'))
  .map(([name, token]) => [name, token.$value])

const parseStops = easing => {
  const match = /^linear\((?<stops>.+)\)$/u.exec(easing)

  assert.ok(match?.groups, `Expected a linear() easing, received ${easing}`)

  return match.groups.stops.split(', ').map(stop => {
    const [value, position] = stop.split(' ')

    return { position: position === undefined ? undefined : Number.parseFloat(position), value: Number(value) }
  })
}

test('springs start at rest and settle on the target', () => {
  for (const [, spring] of canonicalSprings) {
    assert.equal(springPosition(spring, 0), 0)

    assert.ok(Math.abs(1 - springPosition(spring, springSettleMs(spring) / 1000)) < 0.001)
  }
})

test('canonical springs produce short, ordered linear() easings', () => {
  const durations = {}

  for (const [name, spring] of canonicalSprings) {
    const { durationMs, easing } = springToCssEasing(spring, name)
    const stops = parseStops(easing)

    durations[name] = durationMs

    assert.equal(stops[0].value, 0)

    assert.equal(stops.at(-1).value, 1)

    assert.ok(stops.length <= 32, `${name} keeps the easing compact`)

    const positions = stops.map(stop => stop.position).filter(position => position !== undefined)

    assert.deepEqual(
      positions,
      [...positions].sort((left, right) => left - right),
      `${name} stops are ordered`
    )

    assert.ok(durationMs >= 100 && durationMs <= 800, `${name} settles in a UI-sized duration`)
  }

  assert.ok(durations.fast < durations.standard && durations.standard < durations.slow)
})

test('the bouncy spring overshoots by its analytic peak and calm springs barely do', () => {
  const bouncy = source.motion.spring.bouncy.$value
  const peak = Math.max(...parseStops(springToCssEasing(bouncy).easing).map(stop => stop.value))

  assert.ok(Math.abs(peak - (1 + springOvershoot(bouncy))) < 0.005)

  for (const name of ['fast', 'standard', 'slow']) {
    assert.ok(springOvershoot(source.motion.spring[name].$value) < 0.005, `${name} does not visibly bounce`)
  }
})

test('critically damped and overdamped springs never overshoot', () => {
  for (const dampingRatio of [1, 1.4]) {
    const spring = { dampingRatio, stiffness: 600 }
    const { easing } = springToCssEasing(spring)

    assert.ok(parseStops(easing).every(stop => stop.value <= 1))

    assert.equal(springOvershoot(spring), 0)
  }
})

test('damping matches the native unit-mass coefficient', () => {
  assert.equal(springDamping({ dampingRatio: 0.5, stiffness: 400 }), 20)
})

test('rejects springs outside the supported range', () => {
  for (const spring of [
    { dampingRatio: 0.9, stiffness: 0 },
    { dampingRatio: 0.9, stiffness: Number.NaN },
    { dampingRatio: 0.1, stiffness: 600 },
    { dampingRatio: 3, stiffness: 600 },
    { dampingRatio: 0.9, stiffness: '600' }
  ]) {
    assert.throws(() => springToCssEasing(spring, 'motion.spring.invalid'), /motion\.spring\.invalid/u)
  }
})
