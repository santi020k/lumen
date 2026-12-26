import type { ReactElement, ReactNode } from 'react'
import { Platform, Pressable, type PressableProps, Text, type TextProps, View, type ViewProps } from 'react-native'

import { useLumenFieldCellInset } from './field-frame-hook.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import {
  lumenListBoxMetrics,
  resolveLumenListBoxSurfaceStyle,
  resolveLumenListOptionAppearance
} from './list-box-recipes.js'
import { resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenListBoxPanelProps extends Pick<ViewProps, 'accessibilityLabel' | 'accessibilityRole' | 'style'> {
  children: ReactNode
}

/**
 * The option list surface shared by Picker, Autocomplete and Mentions (web `.ui-select__list`).
 * Internal to the package; callers place it below their trigger.
 */
export const LumenListBoxPanel = ({ children, style, ...props }: LumenListBoxPanelProps): ReactElement => {
  const theme = useLumenTheme()
  const inset = useLumenFieldCellInset()

  return (
    <View {...props} style={[resolveLumenListBoxSurfaceStyle(theme), inset, style]}>
      {children}
    </View>
  )
}

export interface LumenListBoxOptionRowProps extends Omit<PressableProps, 'children' | 'disabled' | 'style'> {
  /** Draws the muted fill without a press, for the keyboard's active suggestion. */
  active?: boolean | undefined
  description?: string | undefined
  disabled: boolean
  label: string
  /** Draws the brand-soft fill, brand label and trailing check. */
  selected: boolean
}

/**
 * One option row: a 44pt quiet row with start-aligned 14pt text and a trailing check when selected.
 * The caller supplies the accessibility role, name and state, so each list keeps its own semantics.
 * Internal to the package.
 */
export const LumenListBoxOptionRow = ({
  active = false,
  description,
  disabled,
  label,
  selected,
  ...props
}: LumenListBoxOptionRowProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const appearance = resolveLumenListOptionAppearance(theme, { active, disabled, selected })

  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: resolveLumenListOptionAppearance(theme, { active: active || pressed, disabled, selected })
          .backgroundColor,
        borderRadius: theme.radii.sm,
        flexDirection: 'row',
        gap: theme.spacing.sm,
        minHeight: lumenListBoxMetrics.optionMinHeight,
        opacity: appearance.opacity,
        paddingHorizontal: lumenListBoxMetrics.optionPaddingHorizontal,
        paddingVertical: lumenListBoxMetrics.optionPaddingVertical
      })}
    >
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text
          style={[
            {
              color: appearance.color,
              fontSize: theme.fontSizes.sm,
              fontWeight: appearance.fontWeight,
              lineHeight: lumenListBoxMetrics.optionLineHeight
            },
            fontFamily
          ]}
        >
          {label}
        </Text>
        {description ? (
          <Text style={[{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }, fontFamily]}>
            {description}
          </Text>
        ) : null}
      </View>
      {appearance.checkColor === null ? null : (
        <LumenGlyphIcon
          color={appearance.checkColor}
          icon={LumenCheckIconGraphic}
          size={lumenListBoxMetrics.checkSize}
          strokeWidth={lumenListBoxMetrics.checkStrokeWidth}
        />
      )}
    </Pressable>
  )
}

export interface LumenListBoxStatusProps
  extends Pick<TextProps, 'accessibilityLiveRegion' | 'accessibilityRole' | 'aria-disabled' | 'role'> {
  children: string
}

/** A muted empty, loading or error row inside the option list. Internal to the package. */
export const LumenListBoxStatus = ({ children, ...props }: LumenListBoxStatusProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <Text
      {...props}
      style={[
        {
          color: theme.colors.inkMuted,
          fontSize: theme.fontSizes.sm,
          paddingHorizontal: lumenListBoxMetrics.statusPaddingHorizontal,
          paddingVertical: lumenListBoxMetrics.statusPaddingVertical
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS)
      ]}
    >
      {children}
    </Text>
  )
}
