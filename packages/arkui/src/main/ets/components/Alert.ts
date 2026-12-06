import type { LumenColorPalette } from '../tokens/Tokens.generated'

import { lumenColorWithAlpha } from './Styles'

export enum LumenAlertVariant {
  Default,
  Destructive,
  Success,
  Warning
}

export interface LumenAlertPalette {
  readonly background: string
  readonly border: string
  readonly description: string
  readonly foreground: string
}

const alertAccent = (colors: LumenColorPalette, variant: LumenAlertVariant): string => {
  switch (variant) {
    case LumenAlertVariant.Destructive:
      return colors.danger

    case LumenAlertVariant.Success:
      return colors.success

    default:
      return colors.warning
  }
}

/** Resolve foreground, description, border, and tinted surface colors for an inline alert. */
export const lumenAlertPalette = (colors: LumenColorPalette, variant: LumenAlertVariant): LumenAlertPalette => {
  if (variant === LumenAlertVariant.Default) {
    return {
      background: colors.surface,
      border: colors.line,
      description: colors.inkSoft,
      foreground: colors.ink
    }
  }

  const accent = alertAccent(colors, variant)
  const isWarning = variant === LumenAlertVariant.Warning

  return {
    background: lumenColorWithAlpha(accent, isWarning ? 0.1 : 0.08),
    border: lumenColorWithAlpha(accent, isWarning ? 0.42 : 0.36),
    description: isWarning ? colors.inkSoft : accent,
    foreground: isWarning ? colors.ink : accent
  }
}
