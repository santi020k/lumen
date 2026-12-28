// Public option types. They are written out here, not re-exported from Lumen core, so the published
// declarations stand alone. `types.test.ts` keeps them equal to the core Dot Studio model.

/** A Dot Studio pattern. */
export type DotsPattern =
  | 'spectrum'
  | 'knot'
  | 'orbit'
  | 'wave'
  | 'ribbon'
  | 'sphere'
  | 'torus'
  | 'galaxy'
  | 'helix'
  | 'terrain'
  | 'heart'
  | 'globe'
  | 'aurora'
  | 'black-hole'
  | 'network'
  | 'liquid'
  | 'starfield'
  | 'fingerprint'
  | 'fireflies'
  | 'rain'
  | 'magnet'
  | 'breathing'
  | 'fireworks'
  | 'audio'
  | 'text'
  | 'image'
  | 'icon'
  | 'svg'
  | 'draw'
  | 'signature'
  | 'dashboard'
  | 'code'
  | 'phone'
  | 'palette'
  | 'book'
  | 'layers'

/** The brush each dot is drawn with. */
export type DotsShape = 'circle' | 'square' | 'diamond' | 'star' | 'cross' | 'ring'

/** How the dots answer a pointer or a tap. */
export type DotsGesture = 'ripple' | 'magnet' | 'repel' | 'explode' | 'swirl' | 'attract' | 'none'

/** How a project with several scenes plays. */
export type DotsPlayback = 'loop' | 'reverse' | 'ping-pong' | 'once'

/** A numeric scene property that keyframes can animate. */
export type DotsProperty =
  | 'size'
  | 'density'
  | 'opacity'
  | 'glow'
  | 'gravity'
  | 'turbulence'
  | 'friction'
  | 'elasticity'
  | 'rotation'
  | 'amplitude'
  | 'speed'
  | 'scale'

/** Moves one property to `value` at `at`, a position from 0 to 1 within the scene. */
export interface DotsKeyframe {
  at: number
  property: DotsProperty
  value: number
}

/**
 * One scene. Every field is optional; Lumen fills in defaults and clamps each value to its range,
 * including for custom scenes.
 */
export interface DotsScene {
  pattern?: DotsPattern
  shape?: DotsShape
  gesture?: DotsGesture
  /** Up to six `#rrggbb` colors. */
  colors?: string[]
  size?: number
  density?: number
  opacity?: number
  glow?: number
  gravity?: number
  turbulence?: number
  friction?: number
  elasticity?: number
  rotation?: number
  amplitude?: number
  speed?: number
  scale?: number
  /** Text drawn by the `text` pattern. */
  text?: string
  font?: string
  weight?: number
  spacing?: number
  align?: 'left' | 'center' | 'right'
  cells?: string
  /** Sampled image, icon or signature data from Dot Studio. */
  pixels?: string
  /** Studio import preference. The packed pixels already contain the sampled artwork. */
  imageStyle?: 'photo' | 'afterglow'
  /** Detailed images support exposure (0.25–3) and contrast (0.5–2). */
  exposure?: number
  contrast?: number
  /** Color strength of detailed images, from 0 (grayscale) through 1 (original) to 2 (deeper colors). */
  saturation?: number
  /** Hide dark samples below this brightness, from 0 to 1. */
  cutoff?: number
  /** Mix in the scene palette, from 0 (original colors) to 1 (fully tinted). */
  tint?: number
  /** Brightness of the pinpoints within the dots (0–1). */
  brilliance?: number
  /** Soft colored light surrounding the brighter dots (0–1). */
  bloom?: number
  /** Bloom color, from 0 (each dot's own color) to 1 (the last palette color). Defaults to 1. */
  bloomTint?: number
  /** Color tolerance for fading a plain background connected to the image edges (0–1). */
  backdrop?: number
  /** Scatter detailed image dots in the flow direction, from 0 to 1. */
  dispersion?: number
  /** Clockwise angle in degrees for dispersion and flow (0–360, default 0 points right). */
  flowDirection?: number
  /** Strength of the traveling wave on a detailed image (0–1, default 0). */
  flow?: number
  levels?: number[]
  /** How long the scene plays before the next one, in seconds. */
  seconds?: number
  keyframes?: DotsKeyframe[]
  /** The transition into this scene. */
  effect?: 'morph' | 'fade' | 'zoom' | 'wipe'
  ease?: 'smooth' | 'linear' | 'spring' | 'out'
  direction?: 'left' | 'right' | 'center' | 'random'
  scatter?: number
  stagger?: number
  duration?: number
}

/** A Dot Studio project: up to six scenes played in turn and up to three background layers. */
export interface DotsProject {
  scenes?: DotsScene[]
  layers?: DotsScene[]
  playback?: DotsPlayback
}

/** A single scene, a Studio project, or either one encoded as JSON. */
export type DotsConfig = DotsScene | DotsProject | string

/** Stops the animation and restores the element. Calling it again does nothing. */
export type DotsCleanup = () => void

/** One reading that `bindDotScroll` sends to its update function. */
export interface DotScrollFrame {
  /** Linear load intro from 0 to 1. Always 1 under reduced motion. */
  intro: number
  /** Interpolated index of the `[data-dot-stop]` at the top of the viewport, clamped to the stops. */
  progress: number
  /** Whether the visitor or the page asks for reduced motion. */
  reduced: boolean
  /** Viewport width in CSS pixels. */
  width: number
  /** Viewport height in CSS pixels. */
  height: number
}

/** Where one transition plays within its interval between two stops, from 0 to 1. */
export interface DotSequenceWindow {
  start: number
  end: number
}

export interface DotSequenceOptions {
  /**
   * One window per interval: the first plays from stop 0 to stop 1, the next from stop 1 to stop 2.
   * Intervals after the last window have no transition. Without this option every interval is one
   * whole transition.
   */
  transitions?: readonly DotSequenceWindow[]
}

/** A transition in progress. */
export interface DotSequenceTransition {
  /** The transition's number, from 1. */
  leg: number
  /** How far it has played, strictly between 0 and 1. */
  t: number
}

/** One reading that `DotSequence` sends to its update function. */
export interface DotSequenceFrame extends DotScrollFrame {
  /** The transition shown, or `undefined` before, between and after them. */
  transition: DotSequenceTransition | undefined
  /** Shown position, from 0 to the number of transitions. Whole numbers are rests between them. */
  position: number
  /** Whether the shown position is still catching up with the scroll or completing a release. */
  settling: boolean
}
