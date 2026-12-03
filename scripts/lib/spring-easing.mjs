// Samples a damped harmonic spring (mass 1, released from rest at 0 toward 1) so the web can use
// the same physical springs as SwiftUI, Compose and React Native through CSS linear() easing.

const settleTolerance = 0.001
const maximumSettleMs = 5000
const sampleStepMs = 1
const simplifyTolerance = 0.002

const assertSpring = ({ dampingRatio, stiffness }, path) => {
  if (typeof stiffness !== 'number' || !Number.isFinite(stiffness) || stiffness <= 0 || stiffness > 10_000) {
    throw new TypeError(`Expected a stiffness between 0 and 10000 at ${path}.`)
  }

  if (typeof dampingRatio !== 'number' || !Number.isFinite(dampingRatio) || dampingRatio < 0.3 || dampingRatio > 2) {
    throw new TypeError(`Expected a damping ratio between 0.3 and 2 at ${path}.`)
  }
}

/** Returns the spring position at `seconds`, starting at 0 with no velocity and resting at 1. */
export const springPosition = ({ dampingRatio, stiffness }, seconds) => {
  const omega = Math.sqrt(stiffness)

  if (dampingRatio < 1) {
    const dampedOmega = omega * Math.sqrt(1 - dampingRatio * dampingRatio)
    const decay = Math.exp(-dampingRatio * omega * seconds)

    return (
      1 -
      decay *
        (Math.cos(dampedOmega * seconds) + ((dampingRatio * omega) / dampedOmega) * Math.sin(dampedOmega * seconds))
    )
  }

  if (dampingRatio === 1) return 1 - Math.exp(-omega * seconds) * (1 + omega * seconds)

  const root = omega * Math.sqrt(dampingRatio * dampingRatio - 1)
  const fast = -dampingRatio * omega - root
  const slow = -dampingRatio * omega + root

  return 1 - (fast * Math.exp(slow * seconds) - slow * Math.exp(fast * seconds)) / (fast - slow)
}

/** Milliseconds until the spring stays within 0.1% of its resting value, rounded up to 10ms. */
export const springSettleMs = (spring, path = 'spring') => {
  assertSpring(spring, path)

  let lastOutside = 0

  for (let ms = 0; ms <= maximumSettleMs; ms += sampleStepMs) {
    if (Math.abs(1 - springPosition(spring, ms / 1000)) >= settleTolerance) lastOutside = ms
  }

  if (lastOutside >= maximumSettleMs) throw new RangeError(`The spring at ${path} does not settle within 5s.`)

  return Math.ceil((lastOutside + sampleStepMs) / 10) * 10
}

const perpendicularDistance = (point, start, end) => {
  const slope = (end.y - start.y) / (end.x - start.x)

  return Math.abs(point.y - (start.y + slope * (point.x - start.x)))
}

// Iterative Ramer–Douglas–Peucker on y error, so the output keeps every overshoot peak while
// dropping points a linear segment already reproduces within the tolerance.
const simplify = points => {
  const keep = new Set([0, points.length - 1])
  const stack = [[0, points.length - 1]]

  while (stack.length > 0) {
    const [first, last] = stack.pop()
    let worst = -1
    let worstDistance = 0

    for (let index = first + 1; index < last; index += 1) {
      const distance = perpendicularDistance(points[index], points[first], points[last])

      if (distance > worstDistance) {
        worst = index
        worstDistance = distance
      }
    }

    if (worst !== -1 && worstDistance > simplifyTolerance) {
      keep.add(worst)
      stack.push([first, worst], [worst, last])
    }
  }

  return [...keep].sort((left, right) => left - right).map(index => points[index])
}

const formatNumber = (value, digits) => {
  const rounded = Number(value.toFixed(digits))

  return Object.is(rounded, -0) ? '0' : String(rounded)
}

/** Converts a spring into a CSS `linear()` easing and the duration that easing expects. */
export const springToCssEasing = (spring, path = 'spring') => {
  const durationMs = springSettleMs(spring, path)
  const points = []

  for (let ms = 0; ms <= durationMs; ms += sampleStepMs) {
    points.push({ x: ms / durationMs, y: ms === durationMs ? 1 : springPosition(spring, ms / 1000) })
  }

  const stops = simplify(points).map((point, index, all) => {
    if (index === 0) return '0'

    if (index === all.length - 1) return '1'

    return `${formatNumber(point.y, 4)} ${formatNumber(point.x * 100, 2)}%`
  })

  return { durationMs, easing: `linear(${stops.join(', ')})` }
}

/** Peak overshoot past the resting value, as a fraction (0 when the spring never overshoots). */
export const springOvershoot = spring => {
  if (spring.dampingRatio >= 1) return 0

  return Math.exp((-spring.dampingRatio * Math.PI) / Math.sqrt(1 - spring.dampingRatio * spring.dampingRatio))
}

/** Physical damping coefficient for a unit-mass spring, as SwiftUI and React Native expect it. */
export const springDamping = ({ dampingRatio, stiffness }) => 2 * dampingRatio * Math.sqrt(stiffness)
