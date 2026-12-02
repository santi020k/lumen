import { lumenControlMetrics, lumenGraphicFrameSizes, lumenIllustrationSizes } from './tokens.generated.js'

export interface LumenDisclosureState {
  contentVisible: boolean
  disabled: boolean
  opacity: number
}

export const resolveLumenDisclosureState = (expanded: boolean, disabled: boolean): LumenDisclosureState => ({
  contentVisible: expanded,
  disabled,
  opacity: disabled ? lumenControlMetrics.disabledOpacity : 1
})

/**
 * Disclosure geometry from web `.ui-accordion` and `.ui-collapsible`: a 56pt header with a 16pt
 * inset and a 32pt neutral indicator circle around a 16pt chevron.
 */
export const lumenDisclosureMetrics = {
  headerMinHeight: 56,
  indicatorIconSize: 16,
  indicatorSize: 32,
  inset: 16
} as const

/** Degrees the indicator's chevron-down turns: it flips to point up while the disclosure is open. */
export const resolveLumenDisclosureIndicatorRotation = (expanded: boolean): number => (expanded ? 180 : 0)

export const resolveLumenSkeletonHeight = (height: number): number =>
  Number.isFinite(height) && height > 0 ? height : 16

/**
 * Web `.ui-skeleton--pulse`: the strong surface fades from full opacity to 55% and back over 1.6s with
 * CSS `ease-in-out`. Reduced motion holds it at full opacity.
 */
export const lumenSkeletonPulse = {
  dimOpacity: 0.55,
  duration: 1600,
  easing: [0.42, 0, 0.58, 1],
  restOpacity: 1
} as const

export interface LumenSkeletonMotion {
  /** False when the placeholder holds still at its resting opacity. */
  animated: boolean
  /** Each leg of the pulse, in milliseconds: down to the dim opacity, then back to rest. */
  legDuration: number
  /** The opacities the pulse visits, in order, starting from rest. */
  opacities: readonly number[]
}

export const resolveLumenSkeletonMotion = (reducedMotion: boolean): LumenSkeletonMotion =>
  reducedMotion
    ? { animated: false, legDuration: 0, opacities: [lumenSkeletonPulse.restOpacity] }
    : {
        animated: true,
        legDuration: lumenSkeletonPulse.duration / 2,
        opacities: [lumenSkeletonPulse.restOpacity, lumenSkeletonPulse.dimOpacity, lumenSkeletonPulse.restOpacity]
      }

export type LumenGraphicSize = 'lg' | 'md' | 'sm'

export const resolveLumenGraphicSize = (size: LumenGraphicSize): number =>
  ({
    lg: lumenGraphicFrameSizes.lg,
    md: lumenGraphicFrameSizes.md,
    sm: lumenGraphicFrameSizes.sm
  })[size]

export type LumenBackdropIntensity = 'medium' | 'strong' | 'subtle'

export const resolveLumenBackdropOpacity = (intensity: LumenBackdropIntensity): number =>
  ({ medium: 0.68, strong: 1, subtle: 0.4 })[intensity]

export type LumenIllustrationSize = 'lg' | 'md' | 'sm'

export const resolveLumenIllustrationSize = (size: LumenIllustrationSize): number =>
  ({
    lg: lumenIllustrationSizes.lg,
    md: lumenIllustrationSizes.md,
    sm: lumenIllustrationSizes.sm
  })[size]
