import type { LumenColorPalette } from '../tokens/Tokens.generated'
import {
  clampDot,
  createDotStatusLattice,
  type DotFieldDot,
  type DotFieldLayout,
  type DotFieldRipple,
  type DotMask,
  DotRandom,
  type DotRect,
  type DotShapeDot,
  type DotShapeLayout,
  type DotStatusLattice,
  type DotStatusLatticeDot,
  type DotSurfaceDot,
  type DotSurfaceLayout,
  DotSurfaceMoment,
  DotSurfacePlacement,
  dotFieldAlpha,
  dotFieldHighGap,
  dotFieldLitLift,
  dotFieldLowGap,
  dotFieldMediumGap,
  dotFieldPushDistance,
  dotFieldPushRate,
  dotFieldRadius,
  dotFieldRippleLimit,
  dotFieldRippleSeconds,
  dotShapeFlightSeconds,
  dotShapeLongestDelay,
  dotShapePushRate,
  dotShapeRadius,
  dotShapeResizeRate,
  dotStatusFadeSeconds,
  dotStatusMarkDiameter,
  dotStatusRestDiameter,
  dotStatusRestOpacity,
  dotStatusSettleSeconds,
  dotStatusStepDelay,
  dotSurfaceErrorScatter,
  dotSurfaceFailureRate,
  dotSurfaceLooseRate,
  dotSurfacePendingScatter,
  dotSurfaceReadyScatter,
  dotSurfaceSettledScatter,
  dotSurfaceSettleRate,
  followDot,
  gatherDotShape,
  LumenDotStatusPattern,
  layoutDotField,
  layoutDotShape,
  layoutDotSurface,
  liftDotField,
  moveDotShapeDot,
  nearDotField,
  overshootDot,
  placeDotSurfaceDot,
  pulseDotStatus,
  pushDotShape,
  rampDot,
  shakeDotSurface,
  stillDotStatus,
  stillDotTime
} from './DotModel'

/** Color of the lit dots. */
export enum LumenDotTone {
  Brand,
  Accent,
  Neutral
}

/** Space between the dots of a LumenDotField. */
export enum LumenDotDensity {
  Low,
  Medium,
  High
}

/** Pending scatters the surface, Ready settles it into its content, Error settles it in the danger color. */
export enum LumenDotSurfaceStatus {
  Pending,
  Ready,
  Error
}

/** What a LumenDotStatus shows: the loading pattern, a check or a cross. */
export enum LumenDotStatusState {
  Pending,
  Success,
  Error
}

/** Sm is 20 vp and reads inline, Md is 48 vp and Lg is 96 vp. */
export enum LumenDotStatusSize {
  Sm,
  Md,
  Lg
}

/** Semantic follows the status; Inherit takes `currentColor`, for buttons and other colored surfaces. */
export enum LumenDotStatusTone {
  Semantic,
  Inherit
}

// Decisions

export const lumenDotDensityGap = (density: LumenDotDensity): number => {
  if (density === LumenDotDensity.Low) return dotFieldLowGap
  return density === LumenDotDensity.High ? dotFieldHighGap : dotFieldMediumGap
}

export const lumenDotStatusSize = (size: LumenDotStatusSize): number => {
  if (size === LumenDotStatusSize.Sm) return 20
  return size === LumenDotStatusSize.Lg ? 96 : 48
}

/** An exact number of dots between 40 and 5000, or undefined to let the size decide. */
export const lumenDotCount = (count: number | undefined): number | undefined =>
  count === undefined || !Number.isFinite(count) || count <= 0 ? undefined : clampDot(Math.round(count), 40, 5000)

/** Colors a dot can take, as indexes into the list that `lumenDotInks` returns. */
export enum DotInk {
  Tone,
  Second,
  Spark,
  Quiet,
  Danger
}

/** Theme colors in the order of `DotInk`. Most loose dots take the tone, some its two companions. */
export const lumenDotInks = (colors: LumenColorPalette, tone: LumenDotTone): string[] => {
  if (tone === LumenDotTone.Accent) {
    return [colors.accent, colors.brand, colors.inkSoft, colors.inkMuted, colors.danger]
  }
  if (tone === LumenDotTone.Neutral) {
    return [colors.inkSoft, colors.inkMuted, colors.brand, colors.inkMuted, colors.danger]
  }
  return [colors.brand, colors.accent, colors.inkSoft, colors.inkMuted, colors.danger]
}

export const lumenDotStatusColor = (
  colors: LumenColorPalette,
  status: LumenDotStatusState,
  tone: LumenDotStatusTone,
  currentColor: string
): string => {
  if (tone === LumenDotStatusTone.Inherit) return currentColor.trim() || colors.ink
  if (status === LumenDotStatusState.Success) return colors.success
  return status === LumenDotStatusState.Error ? colors.danger : colors.brand
}

/** A dot graphic is decorative until it has a label. */
export const lumenDotAccessibilityLevel = (label: string): string => (label.trim().length > 0 ? 'yes' : 'no')

/** While the content is hidden, a labeled surface is one element; without a label it is skipped. */
export const lumenDotSurfaceAccessibilityLevel = (shown: boolean, label: string): string => {
  if (shown) return 'auto'
  return label.trim().length > 0 ? 'yes' : 'no-hide-descendants'
}

export const lumenDotSurfaceAccessibilityText = (shown: boolean, label: string): string => (shown ? '' : label.trim())

/** Assistive technology can't reach pending or failed content. */
export const lumenDotContentAccessibilityLevel = (shown: boolean): string => (shown ? 'auto' : 'no-hide-descendants')

/** Content fades in as the last dots land; it never fades out over the dots that replace it. */
export const lumenDotContentFade = (shown: boolean, reducedMotion: boolean): number =>
  shown && !reducedMotion ? 350 : 0

/** The label names the shape; text names itself without one. */
export const lumenDotShapeName = (text: string, label: string): string => label.trim() || text.trim()

export const lumenDotShouldAnnounce = (previous: string, next: string): boolean =>
  next.trim().length > 0 && previous.trim() !== next.trim()

// Canvas geometry

/** Where the canvas of a component lies. All lengths are in vp. */
export class DotCanvasBox {
  /** Room around the component for loose dots. */
  readonly bleed: number
  readonly height: number
  /** Below 1 the canvas is drawn smaller and scaled up. */
  readonly scale: number
  readonly width: number

  constructor(width: number, height: number, bleed: number, scale: number) {
    this.width = width
    this.height = height
    this.bleed = bleed
    this.scale = scale
  }
}

/** The web's limit for one canvas. */
const maxCanvasPixels = 6000000
/** ArkUI draws a canvas slowly past 8000 px and not at all past 10000 px a side. */
const maxCanvasSide = 8000

/** Sizes the canvas of a component; `bleed` is a share of its larger side. An empty component has none. */
export const lumenDotCanvasBox = (width: number, height: number, bleed: number, density: number): DotCanvasBox => {
  if (!(width > 0 && height > 0)) return new DotCanvasBox(0, 0, 0, 1)
  const room = Math.round(Math.max(width, height) * bleed)
  const wide = width + room * 2
  const high = height + room * 2
  const pixels = density > 0 ? density : 1
  const scale = Math.min(
    1,
    Math.sqrt(maxCanvasPixels / (wide * high * pixels * pixels)),
    maxCanvasSide / (Math.max(wide, high) * pixels)
  )
  return new DotCanvasBox(wide * scale, high * scale, room, scale)
}

/** Area, in square vp, up to which a shape is rasterized at its own size. */
const maxMaskArea = 120000

/** How much smaller than the shape its mask is drawn, so reading the pixels back stays cheap. */
export const lumenDotMaskScale = (width: number, height: number): number =>
  width > 0 && height > 0 ? Math.min(1, Math.sqrt(maxMaskArea / (width * height))) : 1

/** Shrinks text that is wider than its box, the way the Text component under the dots does. */
export const lumenDotTextSize = (size: number, textWidth: number, width: number): number =>
  textWidth > width && textWidth > 0 ? (size * width) / textWidth : size

/** Width of a vector shape at a height; 0, which draws nothing, for a view box without an area. */
export const lumenDotVectorWidth = (size: number, viewWidth: number, viewHeight: number): number =>
  size > 0 && viewWidth > 0 && viewHeight > 0 ? (size * viewWidth) / viewHeight : 0

/** Reads a mask from RGBA pixels, which may be denser than the shape. */
export const lumenDotMask = (
  data: Uint8ClampedArray,
  pixelWidth: number,
  pixelHeight: number,
  width: number,
  height: number
): DotMask => {
  const acrossX = pixelWidth / width
  const acrossY = pixelHeight / height
  return (x: number, y: number): boolean => {
    const column = Math.min(pixelWidth - 1, Math.floor(x * acrossX))
    const row = Math.min(pixelHeight - 1, Math.floor(y * acrossY))
    return (data[(row * pixelWidth + column) * 4 + 3] ?? 0) > 127
  }
}

// Batches

const alphaSteps = 20
/** Numbers per dot in a group: x, y, radius, flatness and angle. */
export const dotStride = 5

/** Dots of one color and opacity, drawn with one fill. */
export class DotGroup {
  readonly alpha: number
  count = 0
  readonly ink: number
  readonly values: number[] = []

  constructor(ink: number, alpha: number) {
    this.ink = ink
    this.alpha = alpha
  }
}

/** Collects dots by color and opacity, so thousands of them take a handful of fills. Groups are reused. */
export class DotBatch {
  /** Groups in drawing order. One without dots has a count of 0. */
  readonly groups: DotGroup[] = []
  /** Opacity of the whole frame. */
  opacity = 1
  private readonly slots: Map<number, DotGroup> = new Map<number, DotGroup>()

  add(ink: number, alpha: number, x: number, y: number, radius: number, flatness = 1, angle = 0): void {
    const step = Math.round(clampDot(alpha) * alphaSteps)
    if (radius < 0.15 || step === 0) return
    const slot = ink * (alphaSteps + 1) + step
    let group = this.slots.get(slot)
    if (group === undefined) {
      group = new DotGroup(ink, step / alphaSteps)
      this.slots.set(slot, group)
      this.groups.push(group)
    }
    const at = group.count * dotStride
    group.values[at] = x
    group.values[at + 1] = y
    group.values[at + 2] = radius
    group.values[at + 3] = flatness
    group.values[at + 4] = angle
    group.count += 1
  }

  clear(): void {
    this.opacity = 1
    for (const group of this.groups) group.count = 0
  }
}

// Frames

/** Rest stops the loop, Drift runs at about 30 frames a second and Move runs at full rate. */
export enum DotPace {
  Rest,
  Drift,
  Move
}

export class DotFrame {
  /** Seconds since the previous frame, capped so a pause doesn't jump. 0 when still. */
  elapsed = 0
  /** Draw the finished state for the current input instead of animating toward it. */
  still = true
  /** Seconds on the display clock. */
  time: number = stillDotTime
}

/** Places the dots of one component. */
export interface DotScene {
  draw(frame: DotFrame, batch: DotBatch): DotPace
  /** Runs instead of `draw` while nobody can see the component, where a change has nothing to animate. */
  leave(): void
}

/** The canvas and the display clock behind a component. */
export interface DotStage {
  /** Runs after every change, so a component can show what the scene reached. */
  changed(): void
  paint(batch: DotBatch): void
  /** Starts the display clock, or changes its rate while it runs. */
  start(drifting: boolean): void
  stop(): void
}

const driftSeconds = 0.03
const longestFrame = 0.05

/**
 * Decides when a component draws. It runs only while the component is on screen, the app is in the
 * foreground and the scene asks for more. With reduced motion it draws one still frame per change.
 */
export class DotLoop {
  private readonly batch: DotBatch = new DotBatch()
  private foreground = true
  private readonly frame: DotFrame = new DotFrame()
  private last = 0
  private pace: DotPace = DotPace.Rest
  private ready = false
  private running = false
  private readonly scene: DotScene
  private readonly stage: DotStage
  private still = true
  private visible = false

  constructor(scene: DotScene, stage: DotStage) {
    this.scene = scene
    this.stage = stage
  }

  /** Runs when the canvas appears and after each resize, which clears it. */
  setReady(): void {
    this.ready = true
    // The next frame may be a while away, so an animating canvas is drawn again right now.
    if (this.running && this.last > 0) this.draw(this.last, 0)
    this.wake()
  }

  setForeground(foreground: boolean): void {
    if (this.foreground === foreground) return
    this.foreground = foreground
    this.wake()
  }

  setStill(still: boolean): void {
    if (this.still === still) return
    this.still = still
    this.wake()
  }

  setVisible(visible: boolean): void {
    if (this.visible === visible) return
    this.visible = visible
    this.wake()
  }

  /** Draws the next frame after an input changed. */
  wake(): void {
    if (!this.visible || !this.foreground) {
      this.halt()
      this.scene.leave()
      this.stage.changed()
      return
    }
    if (!this.ready) return
    if (this.still) {
      this.halt()
      this.draw(stillDotTime, 0)
      return
    }
    if (this.running && this.pace === DotPace.Move) return
    // A component that rested has no previous frame to measure from.
    if (!this.running) this.last = 0
    this.running = true
    this.pace = DotPace.Move
    this.stage.start(false)
  }

  /** Runs on every display frame. `now` is in seconds. */
  tick(now: number): void {
    if (!this.running) return
    if (this.pace === DotPace.Drift && now - this.last < driftSeconds) return
    const elapsed = this.last === 0 ? 0 : clampDot(now - this.last, 0, longestFrame)
    this.last = now
    const previous = this.pace
    this.pace = this.draw(now, elapsed)
    if (this.pace === DotPace.Rest) this.halt()
    else if (this.pace !== previous) this.stage.start(this.pace === DotPace.Drift)
  }

  dispose(): void {
    this.halt()
    this.ready = false
    this.visible = false
  }

  private draw(time: number, elapsed: number): DotPace {
    this.frame.elapsed = elapsed
    this.frame.still = this.still
    this.frame.time = time
    this.batch.clear()
    const pace = this.scene.draw(this.frame, this.batch)
    this.stage.paint(this.batch)
    this.stage.changed()
    return pace
  }

  private halt(): void {
    this.pace = DotPace.Rest
    if (!this.running) return
    this.running = false
    this.stage.stop()
  }
}

// Touch

/** Farther than this, in vp, a touch is a scroll or a drag. */
const pressSlop = 10

/** Tells a press from a scroll by watching touches, without taking them from the content or a parent. */
export class DotPress {
  private active = false
  private x = 0
  private y = 0

  cancel(): void {
    this.active = false
  }

  down(x: number, y: number): void {
    this.active = true
    this.x = x
    this.y = y
  }

  move(x: number, y: number): void {
    if (Math.hypot(x - this.x, y - this.y) > pressSlop) this.active = false
  }

  /** Whether the touch that ends here was a press. */
  up(x: number, y: number): boolean {
    this.move(x, y)
    const pressed = this.active
    this.active = false
    return pressed
  }
}

// Scenes

/** Half the web's limit, since every dot here is a call into the native canvas. */
const fieldLimit = 3000
/** Two thirds of the web's limit, for the same reason. */
const surfaceLimit = 2400

/** The lattice of a LumenDotField. */
export class DotFieldScene implements DotScene {
  private dots: DotFieldDot[] = []
  private gap: number = dotFieldMediumGap
  private hovering = false
  private pointerX = 0
  private pointerY = 0
  private ripples: DotFieldRipple[] = []

  get rippleCount(): number {
    return this.ripples.length
  }

  layout(width: number, height: number, density: LumenDotDensity, quiet: DotRect[]): void {
    const layout: DotFieldLayout = layoutDotField(width, height, lumenDotDensityGap(density), quiet, fieldLimit)
    this.dots = layout.dots
    this.gap = layout.gap
  }

  hover(x: number, y: number): void {
    this.hovering = true
    this.pointerX = x
    this.pointerY = y
  }

  stopHover(): void {
    this.hovering = false
  }

  press(x: number, y: number): void {
    const ripple: DotFieldRipple = { age: 0, x, y }
    this.ripples = [...this.ripples.slice(1 - dotFieldRippleLimit), ripple]
  }

  draw(frame: DotFrame, batch: DotBatch): DotPace {
    const still = frame.still
    for (const ripple of this.ripples) ripple.age += frame.elapsed
    if (this.ripples.length > 0) {
      this.ripples = still ? [] : this.ripples.filter((ripple: DotFieldRipple) => ripple.age < dotFieldRippleSeconds)
    }
    const hovering = this.hovering && !still
    const settle = still ? 1 : 1 - Math.exp(-frame.elapsed * dotFieldPushRate)
    let moving = hovering || this.ripples.length > 0
    for (const dot of this.dots) {
      let lift = liftDotField(dot.x, dot.y, frame.time, this.ripples)
      const awayX = hovering ? dot.x - this.pointerX : 0
      const awayY = hovering ? dot.y - this.pointerY : 0
      const reach = Math.hypot(awayX, awayY) || 1
      const near = hovering ? nearDotField(reach) : 0
      dot.pushX += ((awayX / reach) * near * dotFieldPushDistance - dot.pushX) * settle
      dot.pushY += ((awayY / reach) * near * dotFieldPushDistance - dot.pushY) * settle
      lift += near * 0.7
      if (Math.abs(dot.pushX) + Math.abs(dot.pushY) > 0.2) moving = true
      batch.add(
        lift > dotFieldLitLift ? DotInk.Tone : DotInk.Quiet,
        dotFieldAlpha(lift),
        dot.x + dot.pushX,
        dot.y + dot.pushY,
        dotFieldRadius(dot.presence, this.gap, lift)
      )
    }
    return moving ? DotPace.Move : DotPace.Drift
  }

  leave(): void {
    this.ripples = []
    this.hovering = false
  }
}

const surfaceScatter = (status: LumenDotSurfaceStatus): number => {
  if (status === LumenDotSurfaceStatus.Ready) return dotSurfaceReadyScatter
  return status === LumenDotSurfaceStatus.Error ? dotSurfaceErrorScatter : dotSurfacePendingScatter
}

/** The dots a LumenDotSurface comes apart into. */
export class DotSurfaceScene implements DotScene {
  private dots: DotSurfaceDot[] = []
  private failure = 0
  /** Whether the dots stand for finished content, so the ones in place share one color. */
  private hasContent = true
  private readonly moment: DotSurfaceMoment = new DotSurfaceMoment()
  private readonly placed: DotSurfacePlacement = new DotSurfacePlacement()
  private scatter = 0
  private shown = true
  private status: LumenDotSurfaceStatus = LumenDotSurfaceStatus.Ready

  /** Whether the content is visible. Only a ready surface shows it, once its dots are nearly in place. */
  get showsContent(): boolean {
    return this.shown
  }

  /** Takes the first status, which has nothing to animate from. */
  begin(status: LumenDotSurfaceStatus): void {
    this.status = status
    this.scatter = surfaceScatter(status)
    this.failure = status === LumenDotSurfaceStatus.Error ? 1 : 0
    this.hasContent = status === LumenDotSurfaceStatus.Ready
    this.shown = this.hasContent
  }

  setStatus(status: LumenDotSurfaceStatus): void {
    if (status === this.status) return
    this.status = status
    this.hasContent =
      status === LumenDotSurfaceStatus.Ready || (this.hasContent && status === LumenDotSurfaceStatus.Pending)
    this.shown = false
  }

  layout(width: number, height: number, radius: number): void {
    const layout: DotSurfaceLayout = layoutDotSurface(width, height, radius, surfaceLimit)
    this.dots = width > 0 && height > 0 ? layout.dots : []
    this.moment.gap = layout.gap
    this.moment.width = width
    this.moment.height = height
  }

  draw(frame: DotFrame, batch: DotBatch): DotPace {
    const isPending = this.status === LumenDotSurfaceStatus.Pending
    const isReady = this.status === LumenDotSurfaceStatus.Ready
    const target = surfaceScatter(this.status)
    const failed = this.status === LumenDotSurfaceStatus.Error ? 1 : 0
    const rate = isPending ? dotSurfaceLooseRate : dotSurfaceSettleRate
    this.scatter = followDot(this.scatter, target, frame.elapsed, frame.still, rate)
    this.failure = followDot(this.failure, failed, frame.elapsed, frame.still, dotSurfaceFailureRate)
    // The content fades in as the last dots reach their places.
    this.shown = isReady && this.scatter < dotSurfaceSettledScatter
    if (isReady && this.scatter === 0) return DotPace.Rest
    const placed = this.placed
    const shake = frame.still ? 0 : shakeDotSurface(this.failure, frame.time)
    this.moment.scatter = this.scatter
    this.moment.time = frame.time
    for (const dot of this.dots) {
      placeDotSurfaceDot(dot, this.moment, placed)
      let ink = DotInk.Tone
      let alpha = placed.alpha
      if (this.failure > 0.5) {
        ink = DotInk.Danger
        alpha = 0.85
      } else if (!this.hasContent || placed.loose >= 0.45) {
        if (dot.hue >= 0.78) ink = DotInk.Spark
        else if (dot.hue >= 0.5) ink = DotInk.Second
      }
      batch.add(ink, alpha, placed.x + shake, placed.y, placed.radius, placed.flatness, dot.phase)
    }
    if (isReady) batch.opacity = clampDot(this.scatter * 6)
    if (isPending) {
      if (this.scatter > 0.9) this.hasContent = false
      return this.scatter > 0.98 ? DotPace.Drift : DotPace.Move
    }
    return this.scatter === target && this.failure === failed ? DotPace.Rest : DotPace.Move
  }

  /** Finished content must not wait for someone to scroll to it: a screen reader can read it from here. */
  leave(): void {
    if (this.status !== LumenDotSurfaceStatus.Ready) return
    this.scatter = 0
    this.failure = 0
    this.shown = true
  }
}

/** The lattice of a LumenDotStatus, drawn with the first ink. */
export class DotStatusScene implements DotScene {
  private cell = 0
  private diameters: number[] = []
  private fromDiameters: number[] = []
  private fromOpacities: number[] = []
  private lattice: DotStatusLattice = createDotStatusLattice(LumenDotStatusPattern.Ripple, false)
  private opacities: number[] = []
  /** Seconds since the status changed; the first status has nothing to animate from. */
  private since: number = Number.POSITIVE_INFINITY
  private status: LumenDotStatusState = LumenDotStatusState.Pending

  layout(pattern: LumenDotStatusPattern, size: LumenDotStatusSize): void {
    this.lattice = createDotStatusLattice(pattern, size === LumenDotStatusSize.Sm)
    this.cell = lumenDotStatusSize(size) / this.lattice.grid
    this.diameters = []
    this.opacities = []
    this.since = Number.POSITIVE_INFINITY
  }

  /** Takes the first status, which has nothing to animate from. */
  begin(status: LumenDotStatusState): void {
    this.status = status
    this.since = Number.POSITIVE_INFINITY
  }

  setStatus(status: LumenDotStatusState): void {
    if (status === this.status) return
    this.status = status
    this.fromDiameters = [...this.diameters]
    this.fromOpacities = [...this.opacities]
    this.since = this.diameters.length === this.lattice.dots.length ? 0 : Number.POSITIVE_INFINITY
  }

  draw(frame: DotFrame, batch: DotBatch): DotPace {
    const isPending = this.status === LumenDotStatusState.Pending
    const steps = this.lattice.steps
    this.since = frame.still ? Number.POSITIVE_INFINITY : this.since + frame.elapsed
    let moving = false
    for (let index = 0; index < this.lattice.dots.length; index += 1) {
      const dot: DotStatusLatticeDot | undefined = this.lattice.dots[index]
      if (dot === undefined) continue
      const age = isPending ? this.since : this.since - Math.max(0, dot.step) * dotStatusStepDelay
      let diameter = this.restingDiameter(dot)
      let opacity = isPending || diameter === dotStatusMarkDiameter ? 1 : dotStatusRestOpacity
      if (isPending) {
        diameter = frame.still ? stillDotStatus(dot.step, steps) : pulseDotStatus(dot.step, steps, frame.time)
      }
      if (age < dotStatusSettleSeconds) {
        const from = this.fromDiameters[index] ?? diameter
        const faded = this.fromOpacities[index] ?? opacity
        const progress = age / dotStatusSettleSeconds
        // A result settles with a slight overshoot; the loading pattern takes over smoothly.
        diameter = from + (diameter - from) * (isPending ? rampDot(0, 1, progress) : overshootDot(progress))
        opacity = faded + (opacity - faded) * rampDot(0, dotStatusFadeSeconds, age)
        moving = true
      }
      this.diameters[index] = diameter
      this.opacities[index] = opacity
      batch.add(0, opacity, (dot.column + 0.5) * this.cell, (dot.row + 0.5) * this.cell, (diameter * this.cell) / 2)
    }
    if (moving) return DotPace.Move
    return isPending ? DotPace.Drift : DotPace.Rest
  }

  leave(): void {
    this.since = Number.POSITIVE_INFINITY
  }

  private restingDiameter(dot: DotStatusLatticeDot): number {
    const isMark =
      (this.status === LumenDotStatusState.Success && dot.success) ||
      (this.status === LumenDotStatusState.Error && dot.error)
    return isMark ? dotStatusMarkDiameter : dotStatusRestDiameter
  }
}

/** The dots of a LumenDotShape, drawn with the first ink. */
export class DotShapeScene implements DotScene {
  private age = 0
  private dots: DotShapeDot[] = []
  private gap = 6
  private hovering = false
  private pointerX = 0
  private pointerY = 0
  private radius = 0
  private readonly random: DotRandom = new DotRandom(11)
  private source = ''

  get dotCount(): number {
    return this.dots.length
  }

  /**
   * Fills a shape with dots. A new `source` sends the same dots to the new shape. The same one at
   * another size places dots that have landed at once, and gathers dots that are still in flight
   * from where they are.
   */
  place(
    mask: DotMask,
    width: number,
    height: number,
    count: number | undefined,
    startGap: number,
    source: string
  ): void {
    const layout: DotShapeLayout = layoutDotShape(mask, width, height, count, startGap)
    const isNew = source !== this.source || this.dots.length === 0
    this.age = isNew || this.isFlying() ? 0 : Number.POSITIVE_INFINITY
    this.dots = gatherDotShape(layout.points, this.dots, width, height, this.random)
    this.gap = layout.gap
    this.source = source
  }

  clear(): void {
    this.dots = []
    this.source = ''
  }

  hover(x: number, y: number): void {
    this.hovering = true
    this.pointerX = x
    this.pointerY = y
  }

  stopHover(): void {
    this.hovering = false
  }

  draw(frame: DotFrame, batch: DotBatch): DotPace {
    const still = frame.still
    const hovering = this.hovering && !still
    const settle = still ? 1 : 1 - Math.exp(-frame.elapsed * dotShapePushRate)
    let moving = hovering
    this.age = still ? Number.POSITIVE_INFINITY : this.age + frame.elapsed
    const resize = still || this.radius === 0 ? 1 : 1 - Math.exp(-frame.elapsed * dotShapeResizeRate)
    const radius = this.gap * dotShapeRadius
    this.radius += (radius - this.radius) * resize
    // Landed dots still grow or shrink after a resize, so the clock waits for them.
    if (Math.abs(radius - this.radius) > 0.01) moving = true
    for (const dot of this.dots) {
      moveDotShapeDot(dot, this.age)
      const awayX = hovering ? dot.homeX - this.pointerX : 0
      const awayY = hovering ? dot.homeY - this.pointerY : 0
      const distance = Math.hypot(awayX, awayY) || 1
      const push = hovering ? pushDotShape(distance) : 0
      dot.pushX += ((awayX / distance) * push - dot.pushX) * settle
      dot.pushY += ((awayY / distance) * push - dot.pushY) * settle
      if (Math.abs(dot.pushX) + Math.abs(dot.pushY) > 0.1) moving = true
      batch.add(0, dot.opacity, dot.x + dot.pushX, dot.y + dot.pushY, this.radius)
    }
    return moving || this.isFlying() ? DotPace.Move : DotPace.Rest
  }

  /** The dots wait, so a shape that changes out of sight still gathers when it is seen. */
  leave(): void {
    this.hovering = false
  }

  private isFlying(): boolean {
    return this.age < dotShapeFlightSeconds + dotShapeLongestDelay
  }
}
