export interface RunningLayer {
  frame: (now: number, deadline: number) => boolean
}

interface DotClock {
  add: (layer: RunningLayer) => void
  remove: (layer: RunningLayer) => void
}

const clocks = new WeakMap<Window, DotClock>()

/** One loop per window, however many layers are on the page. */
export const dotClock = (view: Window): DotClock => {
  const existing = clocks.get(view)

  if (existing) return existing

  const layers = new Set<RunningLayer>()
  let isScheduled = false

  const schedule = (): void => {
    if (isScheduled || layers.size === 0) return

    isScheduled = true

    view.requestAnimationFrame(tick)
  }

  const tick = (now: number): void => {
    isScheduled = false

    const deadline = layers.size > 1 ? view.performance.now() + costBudget : Number.POSITIVE_INFINITY
    for (const layer of layers) if (!layer.frame(now, deadline)) layers.delete(layer)

    schedule()
  }

  const clock: DotClock = {
    add: layer => {
      layers.add(layer)

      schedule()
    },
    remove: layer => {
      layers.delete(layer)
    }
  }

  clocks.set(view, clock)

  return clock
}

/** The detail steps a layer moves through. Each keeps at least a third of the dots, so a slow device
 * still shows the scene's pattern and the user's density, only sparser. */
export const minDotDetail = 0.35
const detailLevels = [1, 0.72, 0.5, minDotDetail] as const

/** Dots between the cut and this much past it fade instead of popping in or out. */
const detailBand = 0.12

/** Milliseconds of scene and paint work per frame that a decorative layer may use. */
const costBudget = 6

/** Milliseconds between animation frames beyond which the page is slow, about 20 frames a second. */
const intervalBudget = 50

/** Longer gaps are a paused tab or a layer that was off screen, not a slow frame. */
const sampleGap = 250

/** A step up must keep the projected work under this share of the budget. */
const costHeadroom = 0.5

/** And the page must run comfortably faster than slow. A 30 Hz display, at 33 ms, qualifies. */
const intervalHeadroom = 0.85

/** Frames to read before the first decision. */
const warmupFrames = 12

/** Weight of each new frame in the running averages. */
const smoothing = 0.08

/** Seconds a level holds after a change, so the averages can reflect it. */
const holdSeconds = 1.5

/** Seconds of headroom before a step up. Doubles each time a step up has to be taken back. */
const recoverSeconds = 4
const maxRecoverSeconds = 32

/** How fast the drawn detail follows the chosen level, per second. */
const detailRate = 1.6

/**
 * Chooses how much of a decorative scene to draw from what its frames cost. It steps down quickly
 * when frames run over budget and back up only after a sustained margin at the next level's
 * projected cost, with a growing wait after each reversal so the level can't oscillate. The drawn
 * detail eases toward the chosen level.
 */
export class DotDetail {
  #calm = 0
  #cost = 0
  #detail = 1
  #interval = 0
  #level = 0
  #raised = false
  #samples = 0
  #since = 0
  #wait = recoverSeconds

  /** The share of dots to draw now. */
  get detail(): number {
    return this.#detail
  }

  /** The level the detail is easing toward. */
  get target(): number {
    return detailLevels[this.#level] ?? 1
  }

  /**
   * Records one animated frame: `cost` is the milliseconds the layer spent drawing it, `interval`
   * the milliseconds since the previous animation frame, and `elapsed` the frame's seconds.
   */
  sample(cost: number, interval: number, elapsed: number): void {
    if (!(elapsed > 0) || !(interval > 0) || interval > sampleGap || !(cost >= 0) || !Number.isFinite(cost)) return

    const blend = this.#samples < warmupFrames ? 1 / (this.#samples + 1) : smoothing

    this.#samples += 1

    this.#cost += (cost - this.#cost) * blend

    this.#interval += (interval - this.#interval) * blend

    this.#since += elapsed

    this.#decide(elapsed)

    const target = this.target
    const eased = this.#detail + (target - this.#detail) * (1 - Math.exp(-elapsed * detailRate))

    this.#detail = Math.abs(target - eased) < 0.002 ? target : eased
  }

  #decide(elapsed: number): void {
    if (this.#samples < warmupFrames) return

    const level = this.target

    if (this.#cost > costBudget || this.#interval > intervalBudget) {
      this.#calm = 0

      if (this.#since < holdSeconds || this.#level >= detailLevels.length - 1) return

      // Falling back right after a step up means that level was too much for this device.
      if (this.#raised) this.#wait = Math.min(maxRecoverSeconds, this.#wait * 2)

      this.#raised = false
      this.#level += 1
      this.#since = 0

      return
    }

    const next = detailLevels[this.#level - 1]

    if (next === undefined) return

    const projected = (this.#cost * next) / level

    this.#calm =
      projected < costBudget * costHeadroom && this.#interval < intervalBudget * intervalHeadroom
        ? this.#calm + elapsed
        : 0

    if (this.#calm < this.#wait || this.#since < holdSeconds) return

    this.#raised = true
    this.#level -= 1
    this.#since = 0
    this.#calm = 0
  }
}

/** A stable rank in [0, 1) for a dot's index, spread without visible stripes. */
const detailRank = (index: number): number => {
  let hash = Math.imul(index ^ 0x5bd1e995, 0x2c1b3c6d)

  hash ^= hash >>> 15
  hash = Math.imul(hash, 0x297a2d39)
  hash ^= hash >>> 13

  return (hash >>> 0) / 4_294_967_296
}

/**
 * How much of a decorative dot to draw at a detail: 1 keeps it, 0 skips it and all of its work,
 * and values between fade it. At full detail every dot weighs exactly 1, so still frames and the
 * user's density are unchanged.
 */
export const dotDetailWeight = (detail: number, index: number): number => {
  if (detail >= 1) return 1

  const weight = (detail + detailBand - detailRank(index)) / detailBand

  return weight >= 1 ? 1 : Math.max(0, weight)
}
