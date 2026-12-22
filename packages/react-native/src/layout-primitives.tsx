import type { ReactNode } from 'react'
import { View, type ViewProps, type ViewStyle } from 'react-native'
import { LumenButton, LumenText } from './foundation-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenStackGap } from './recipes.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenStackProps extends ViewProps {
  align?: ViewStyle['alignItems']
  direction?: 'row' | 'column'
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number
  justify?: ViewStyle['justifyContent']
  ref?: LumenViewRef
  wrap?: boolean
}

export function LumenStack({
  align,
  direction = 'column',
  gap,
  justify,
  ref,
  style,
  wrap = false,
  ...props
}: LumenStackProps) {
  const theme = useLumenTheme()
  let spacing: number
  if (typeof gap === 'number') {
    spacing = Number.isFinite(gap) ? Math.max(0, gap) : 0
  } else {
    spacing = gap ? theme.spacing[gap] : resolveLumenStackGap(theme)
  }
  return (
    <View
      {...props}
      ref={ref}
      style={[
        {
          alignItems: align,
          flexDirection: direction,
          flexWrap: wrap ? 'wrap' : 'nowrap',
          gap: spacing,
          justifyContent: justify
        },
        style
      ]}
    />
  )
}

export interface LumenPageHeaderProps extends Omit<ViewProps, 'children'> {
  actions?: ReactNode
  back?: { label: string; onPress: () => void }
  description?: string
  title: string
}

/** A wrapping page title and actions for the header slot of LumenScreen. */
export function LumenPageHeader({ actions, back, description, title, ...props }: LumenPageHeaderProps) {
  return (
    <LumenStack gap="sm" {...props}>
      {back && (
        <LumenStack direction="row">
          <LumenButton intent="quiet" onPress={back.onPress} size="sm">
            {back.label}
          </LumenButton>
        </LumenStack>
      )}
      <LumenText variant="headline">{title}</LumenText>
      {description ? <LumenText tone="soft">{description}</LumenText> : null}
      {actions != null && (
        <LumenStack align="center" direction="row" gap="sm" wrap>
          {actions}
        </LumenStack>
      )}
    </LumenStack>
  )
}
