import { type LumenCubicBezier, LumenMotion } from '../tokens/Tokens.generated'

/** One animateTo step: a duration in milliseconds and a cubic-bezier easing. */
export interface LumenExpandableStep {
  readonly duration: number
  readonly easing: LumenCubicBezier
}

/** Keep the marker, body fade and layout on the same curve in both directions. */
export const lumenExpandableMotion = (reducedMotion: boolean): LumenExpandableStep => ({
  duration: reducedMotion ? 0 : LumenMotion.standardDurationMillis,
  easing: LumenMotion.standardEasing
})

/** A chevron that points down when collapsed and turns up when expanded. */
export const lumenExpandableChevronRotation = (expanded: boolean): number => (expanded ? 180 : 0)

export interface LumenExpandablePlusState {
  readonly rotation: number
  readonly opacity: number
}

/** Only the vertical stroke moves, turning flat over the minus as it fades. */
export const lumenExpandablePlusState = (expanded: boolean): LumenExpandablePlusState =>
  expanded ? { rotation: 0, opacity: 0 } : { rotation: 90, opacity: 1 }

/** Collapsing bodies leave the accessibility tree before they leave the layout. */
export const lumenExpandableAccessibilityLevel = (expanded: boolean): 'auto' | 'no-hide-descendants' =>
  expanded ? 'auto' : 'no-hide-descendants'
