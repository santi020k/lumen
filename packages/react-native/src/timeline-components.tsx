import type { ReactElement, ReactNode } from 'react'
import { View, type ViewProps } from 'react-native'

import { useLumenTheme } from './theme-context.js'

export interface LumenTimelineProps extends ViewProps {
  label: string
}
export interface LumenTimelineItemProps extends ViewProps {
  dot?: ReactNode
  isLast?: boolean
}

// Web timeline geometry (styles.css `.ui-timeline-item`): a 12pt marker track whose hollow dot sits
// 5pt down to center on the first 14pt line, a 2pt rail on the track center, content 24pt from the
// item start and 20pt between items.
const contentGap = 12
const dotBorderWidth = 2
const dotOffset = 5
const dotSize = 12
const itemSpacing = 20
const railWidth = 2

/** Items retain host content and its accessible controls. */
export const LumenTimeline = ({ label, children, style, ...props }: LumenTimelineProps): ReactElement => (
  // Items own their spacing so each rail meets the next dot without a gap.
  <View {...props} accessibilityLabel={label} style={style}>
    {children}
  </View>
)

export const LumenTimelineItem = ({
  children,
  dot,
  isLast = false,
  style,
  ...props
}: LumenTimelineItemProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View {...props} style={[{ flexDirection: 'row', gap: contentGap }, style]}>
      <View
        accessibilityElementsHidden
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={{ alignItems: 'center', width: dotSize }}
      >
        {isLast ? null : (
          // The rail runs from below this dot to the top of the next item's dot.
          <View
            style={{
              backgroundColor: theme.colors.line,
              bottom: -dotOffset,
              position: 'absolute',
              start: (dotSize - railWidth) / 2,
              top: dotOffset + dotSize,
              width: railWidth
            }}
          />
        )}
        <View style={{ alignItems: 'center', marginTop: dotOffset, minHeight: dotSize, width: dotSize }}>
          {dot ?? (
            <View
              style={{
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.brand,
                borderRadius: theme.radii.full,
                borderWidth: dotBorderWidth,
                height: dotSize,
                width: dotSize
              }}
            />
          )}
        </View>
      </View>
      <View style={{ flex: 1, paddingBottom: isLast ? 0 : itemSpacing }}>{children}</View>
    </View>
  )
}
