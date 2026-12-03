import type { ReactElement } from 'react'
import { Pressable, View, type ViewProps } from 'react-native'
import { LumenText } from './primitives.js'
import { useLumenRadioKeyboard } from './radio-keyboard.js'
import { lumenRatingStarSize, resolveLumenRating, resolveLumenRatingStarColor } from './rating-recipes.js'
import { LumenSolidStarGraphic } from './rating-star.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

export interface LumenRatingProps extends Omit<ViewProps, 'children'> {
  label: string
  value: number
  onValueChange: (value: number) => void
  max?: number
  disabled?: boolean
  readOnly?: boolean
  formatOption?: (value: number, max: number) => string
}

const formatRatingOption = (rating: number, total: number): string => `${rating} / ${total}`

export const LumenRating = ({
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
              <LumenSolidStarGraphic
                color={resolveLumenRatingStarColor(theme.colors, option <= rating.value)}
                size={lumenRatingStarSize}
              />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
