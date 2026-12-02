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
