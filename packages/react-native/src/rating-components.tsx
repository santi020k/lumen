import type { ReactElement } from 'react'
import { Pressable, View, type ViewProps } from 'react-native'
import { LumenText } from './primitives.js'
import { useLumenRadioKeyboard } from './radio-keyboard.js'
import {
  type LumenRatingAppearance,
  lumenRatingStarSize,
  resolveLumenRating,
  resolveLumenRatingGlyphColor,
  resolveLumenRatingNumber
} from './rating-recipes.js'
import { LumenSolidHeartGraphic, LumenSolidStarGraphic } from './rating-star.js'
import { resolveLumenControlBorderWidth } from './recipes.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

// Numbered chips are 36pt inside their 44pt targets.
const ratingNumberSize = 36

export interface LumenRatingProps extends Omit<ViewProps, 'children'> {
  /** Scale style: `stars` (default), `hearts` or `numbers`. Each option keeps its `formatOption` name. */
  appearance?: LumenRatingAppearance
  label: string
  value: number
  onValueChange: (value: number) => void
  max?: number
  disabled?: boolean
  readOnly?: boolean
  formatOption?: (value: number, max: number) => string
}

const formatRatingOption = (rating: number, total: number): string => `${rating} / ${total}`

const RatingNumber = ({ option, selected }: { option: number; selected: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const chip = resolveLumenRatingNumber(theme, selected)

  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: chip.backgroundColor,
        borderColor: chip.borderColor,
        borderRadius: theme.radii.sm,
        borderWidth: Math.max(1, resolveLumenControlBorderWidth(theme)),
        height: ratingNumberSize,
        justifyContent: 'center',
        minWidth: ratingNumberSize,
        paddingHorizontal: theme.spacing.xs
      }}
    >
      <LumenText style={{ color: chip.color, fontSize: theme.fontSizes.sm, fontWeight: '600' }}>
        {String(option)}
      </LumenText>
    </View>
  )
}

export const LumenRating = ({
  appearance = 'stars',
  label,
  value,
  onValueChange,
  max = 5,
  disabled = false,
  readOnly = false,
  formatOption = formatRatingOption,
  style,
  ...props
}: LumenRatingProps): ReactElement => {
  const theme = useLumenTheme()
  const rating = resolveLumenRating(value, max)
  const Glyph = appearance === 'hearts' ? LumenSolidHeartGraphic : LumenSolidStarGraphic

  const keyboard = useLumenRadioKeyboard(
    Array.from({ length: rating.max }, () => disabled || readOnly),
    index => {
      if (!disabled && !readOnly) onValueChange(index + 1)
    }
  )

  return (
    <View {...props} style={[{ gap: theme.spacing.xs }, style]}>
      <LumenText variant="label">{label}</LumenText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        // Each 44pt target touches the next, so no gap separates the stars, as on the web.
        style={{ flexDirection: 'row', flexWrap: 'wrap' }}
      >
        {Array.from({ length: rating.max }, (_, index) => index + 1).map(option => (
          <Pressable
            key={option}
            ref={node => {
              keyboard.setRef(option - 1, node)
            }}
            accessibilityRole="radio"
            accessibilityLabel={formatOption(option, rating.max)}
            aria-checked={rating.value === option}
            aria-disabled={disabled || readOnly}
            accessibilityState={{
              checked: rating.value === option,
              disabled: disabled || readOnly,
              selected: rating.value === option
            }}
            disabled={disabled || readOnly}
            onKeyDown={event => {
              keyboard.onKeyDown(option - 1, event)
            }}
            onPress={() => {
              if (!disabled && !readOnly) onValueChange(option)
            }}
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 44,
              minWidth: 44,
              opacity: disabled ? lumenControlMetrics.disabledOpacity : 1
            }}
          >
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {appearance === 'numbers' ? (
                <RatingNumber option={option} selected={rating.value === option} />
              ) : (
                <Glyph
                  color={resolveLumenRatingGlyphColor(theme.colors, appearance, option <= rating.value)}
                  size={lumenRatingStarSize}
                />
              )}
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
