import type { BoxShadowValue } from 'react-native'

import { withLumenAlpha } from './recipes.js'
import type { LumenTheme } from './theme.js'

export type LumenStepState = 'complete' | 'current' | 'upcoming'

/** The final index (length) means every step is complete. */
export const resolveLumenStepState = (index: number, currentStep: number, count: number): LumenStepState => {
  const current = Number.isFinite(currentStep) ? Math.min(count, Math.max(0, Math.trunc(currentStep))) : 0

  if (index < current) return 'complete'

  return index === current ? 'current' : 'upcoming'
}

const isStepItem = (input: unknown): input is { readonly id: string } => {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false

  if (!Object.hasOwn(input, 'title') || typeof Reflect.get(input, 'title') !== 'string') return false

  return (
    'id' in input &&
    typeof input.id === 'string' &&
    (!('description' in input) || input.description === undefined || typeof input.description === 'string')
  )
}

/** Stable IDs must be nonempty and unique within the displayed progression. */
export const isLumenStepItemsValid = (steps: readonly { readonly id: string }[]): boolean => {
  if (!Array.isArray(steps)) return false

  const ids = new Set<string>()
  const inputs: readonly unknown[] = steps

  for (const input of inputs) {
    if (!isStepItem(input) || !input.id.trim() || ids.has(input.id)) return false

    ids.add(input.id)
  }

  return true
}

/** Web stepper geometry (styles.css `.ui-stepper`): a 28pt marker with a 2pt edge and a 2pt connector. */
export const lumenStepperMetrics = {
  connectorInset: 10,
  connectorWidth: 2,
  markerBorderWidth: 2,
  markerSize: 28,
  ringOpacity: 0.1,
  ringWidth: 3
} as const

export interface LumenStepAppearance {
  marker: { backgroundColor: string; borderColor: string; boxShadow: BoxShadowValue[] }
  /** The step number color; complete steps draw a check in `checkColor` instead of the number. */
  numberColor: string
  showCheck: boolean
  checkColor: string
  titleColor: string
  /** The connector that follows this step: brand once the step is complete. */
  connectorColor: string
}

/**
 * Marker, title and connector colors for one step. Upcoming steps sit on the surface with a line
 * edge, the current step fills with the soft brand inside a faint brand ring, and complete steps
 * fill with the solid brand and show a check (styles.css `.ui-stepper__step[data-state]`). The
 * solid brand keeps the onBrand check legible where `brand` is too light behind it (Classic dark).
 */
export const resolveLumenStepAppearance = (theme: LumenTheme, state: LumenStepState): LumenStepAppearance => {
  const { colors } = theme

  if (state === 'complete') {
    return {
      marker: { backgroundColor: colors.brandSolid, borderColor: colors.brandSolid, boxShadow: [] },
      numberColor: colors.onBrand,
      showCheck: true,
      checkColor: colors.onBrand,
      titleColor: colors.inkSoft,
      connectorColor: colors.brand
    }
  }

  if (state === 'current') {
    return {
      marker: {
        backgroundColor: colors.brandSoft,
        borderColor: colors.brand,
        boxShadow: [
          {
            offsetX: 0,
            offsetY: 0,
            blurRadius: 0,
            spreadDistance: lumenStepperMetrics.ringWidth,
            color: withLumenAlpha(colors.brand, lumenStepperMetrics.ringOpacity)
          }
        ]
      },
      numberColor: colors.brand,
      showCheck: false,
      checkColor: colors.onBrand,
      titleColor: colors.ink,
      connectorColor: colors.line
    }
  }

  return {
    marker: { backgroundColor: colors.surface, borderColor: colors.line, boxShadow: [] },
    numberColor: colors.inkMuted,
    showCheck: false,
    checkColor: colors.onBrand,
    titleColor: colors.inkMuted,
    connectorColor: colors.line
  }
}
