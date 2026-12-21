import { type ReactNode, useState } from 'react'
import { useWindowDimensions, View, type ViewProps } from 'react-native'
import { LumenSurface } from './foundation-primitives.js'
import { LumenStack } from './layout-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenCard } from './shared-components.js'
import { LumenSectionHeader } from './structured-components.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenWorkspacePanelProps extends ViewProps {
  actions?: ReactNode
  children: ReactNode
  description?: string
  /** A rail moves the header to the leading edge when the panel is wide enough. */
  layout?: 'stack' | 'rail'
  padded?: boolean
  ref?: LumenViewRef
  title: string
}

/** A noninteractive group that keeps its actions and content mounted across layout changes. */
export function LumenWorkspacePanel({
  actions,
  children,
  description,
  layout = 'stack',
  onLayout,
  padded = true,
  ref,
  title,
  ...props
}: LumenWorkspacePanelProps) {
  const { fontScale } = useWindowDimensions()
  const theme = useLumenTheme()
  const [wide, setWide] = useState(false)
  const rail = layout === 'rail' && wide && fontScale < 1.5
  return (
    <View
      {...props}
      ref={ref}
      onLayout={event => {
        const { width } = event.nativeEvent.layout
        setWide(Number.isFinite(width) && width >= 896)
        onLayout?.(event)
      }}
    >
      <LumenCard padding="sm" style={{ flexDirection: rail ? 'row' : 'column', gap: theme.spacing.sm }} variant="muted">
        <LumenSurface padding="lg" style={rail ? { width: 248 } : undefined}>
          <LumenStack gap="sm">
            <LumenSectionHeader title={title} {...(description && { subtitle: description })} />
            {actions}
          </LumenStack>
        </LumenSurface>
        <LumenSurface padding={padded ? 'lg' : 'none'} style={rail ? { flex: 1 } : undefined} tone="canvas">
          <LumenStack gap="lg">{children}</LumenStack>
        </LumenSurface>
      </LumenCard>
    </View>
  )
}
