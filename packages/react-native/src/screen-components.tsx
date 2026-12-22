import type { ReactElement, ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'
import type { LumenViewRef } from './native-ref-types.js'
import type { LumenSafeAreaInsets } from './overlay-components.js'
import { LumenRefreshControl } from './platform-components.js'
import type { LumenRefreshIndicatorTone } from './platform-recipes.js'
import { useLumenSafeAreaInsets } from './safe-area.js'
import { useLumenTheme } from './theme-context.js'

/** The readable content width applied on wide windows unless a screen overrides it. */
const lumenScreenDefaultMaxContentWidth = 720

interface LumenScreenBaseProps extends Omit<ViewProps, 'children'> {
  /** Opt out when a parent navigator already avoids the software keyboard. */
  avoidKeyboard?: boolean
  children?: ReactNode
  /** Extends the width-constrained content container. */
  contentContainerStyle?: StyleProp<ViewStyle>
  /** Pinned below the content and above the home indicator. */
  footer?: ReactNode
  /** Pinned above the content and below the status bar. */
  header?: ReactNode
  keyboardVerticalOffset?: number
  /** Centers content at this width on wide windows. Pass `null` to use the full width. */
  maxContentWidth?: number | null
  /** Applies the theme's large spacing around the content. Defaults to true. */
  padded?: boolean
  ref?: LumenViewRef
  /** Pass insets from the application's existing safe-area provider. */
  safeAreaInsets?: LumenSafeAreaInsets
}

interface LumenScreenScrollProps {
  /** Names the content refreshed by the pull gesture. */
  refreshAccessibilityLabel?: string
  refreshIndicatorTone?: LumenRefreshIndicatorTone
  onRefresh?: () => void
  refreshing?: boolean
  /** Scrolls the body between the pinned header and footer. Defaults to true. */
  scroll?: true
}

interface LumenScreenStaticProps {
  onRefresh?: never
  refreshAccessibilityLabel?: never
  refreshIndicatorTone?: never
  refreshing?: never
  scroll: false
}

export type LumenScreenProps = LumenScreenBaseProps & (LumenScreenScrollProps | LumenScreenStaticProps)

const inset = (value: number | undefined): number => (Number.isFinite(value) ? Math.max(0, value ?? 0) : 0)

const readableWidth = (maxContentWidth: number | null): ViewStyle => {
  if (maxContentWidth === null || !Number.isFinite(maxContentWidth) || maxContentWidth <= 0) {
    return { width: '100%' }
  }

  return { alignSelf: 'center', maxWidth: maxContentWidth, width: '100%' }
}

const hasNode = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false

interface ScreenSlotProps {
  children: ReactNode
  edge: 'bottom' | 'top'
  inset: number
  padding: ViewStyle | null
  width: ViewStyle
}

/** Pins a header or footer outside the scroll region and keeps it clear of the system bars. */
const ScreenSlot = ({ children, edge, inset: edgeInset, padding, width }: ScreenSlotProps): ReactElement => (
  <View style={{ flexShrink: 0, [edge === 'top' ? 'paddingTop' : 'paddingBottom']: edgeInset }}>
    <View style={[width, padding]}>{children}</View>
  </View>
)

interface ScreenBodyProps {
  bottomInset: number
  children: ReactNode
  hasFooter: boolean
  hasHeader: boolean
  onRefresh: (() => void) | undefined
  refreshAccessibilityLabel: string | undefined
  refreshIndicatorTone: LumenRefreshIndicatorTone | undefined
  refreshing: boolean | undefined
  scroll: boolean
  topInset: number
}

const ScreenBody = ({
  bottomInset,
  children,
  hasFooter,
  hasHeader,
  onRefresh,
  refreshAccessibilityLabel = 'Refresh',
  refreshIndicatorTone,
  refreshing = false,
  scroll,
  topInset
}: ScreenBodyProps): ReactElement => {
  // A pinned slot owns the inset on its edge; otherwise the body keeps content clear of it.
  const insets: ViewStyle = {
    paddingBottom: hasFooter ? 0 : bottomInset,
    paddingTop: hasHeader ? 0 : topInset
  }

  if (!scroll) return <View style={[{ flex: 1 }, insets]}>{children}</View>

  const refreshControl = onRefresh ? (
    <LumenRefreshControl
      accessibilityLabel={refreshAccessibilityLabel}
      {...(refreshIndicatorTone ? { indicatorTone: refreshIndicatorTone } : {})}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  ) : undefined

  return (
    <ScrollView
      contentContainerStyle={[{ flexGrow: 1 }, insets]}
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      style={{ flex: 1 }}
    >
      {children}
    </ScrollView>
  )
}

type ScreenFrameProps = Pick<LumenScreenBaseProps, 'avoidKeyboard' | 'keyboardVerticalOffset'> &
  Omit<ViewProps, 'children'> & {
    children: ReactNode
    ref?: LumenViewRef
    safeAreaInsets: LumenSafeAreaInsets
  }

/** Paints the themed canvas, applies horizontal safe areas, and avoids the software keyboard. */
const ScreenFrame = ({
  avoidKeyboard = true,
  children,
  keyboardVerticalOffset = 0,
  ref,
  safeAreaInsets,
  style,
  ...props
}: ScreenFrameProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor: theme.colors.canvas,
          flex: 1,
          paddingLeft: inset(safeAreaInsets.left),
          paddingRight: inset(safeAreaInsets.right)
        },
        style
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        enabled={avoidKeyboard}
        keyboardVerticalOffset={inset(keyboardVerticalOffset)}
        style={{ flex: 1 }}
      >
        {children}
      </KeyboardAvoidingView>
    </View>
  )
}

/**
 * A themed screen scaffold with safe-area padding, keyboard avoidance, optional scrolling and
 * pull-to-refresh, a readable centered content width, and pinned header and footer slots.
 */
export const LumenScreen = ({
  children,
  contentContainerStyle,
  footer,
  header,
  maxContentWidth = lumenScreenDefaultMaxContentWidth,
  onRefresh,
  padded = true,
  refreshAccessibilityLabel,
  refreshIndicatorTone,
  refreshing,
  safeAreaInsets: insetOverrides,
  scroll = true,
  ...frameProps
}: LumenScreenProps): ReactElement => {
  const safeAreaInsets = useLumenSafeAreaInsets(insetOverrides)
  const theme = useLumenTheme()
  const topInset = inset(safeAreaInsets.top)
  const bottomInset = inset(safeAreaInsets.bottom)
  const width = readableWidth(maxContentWidth)
  const hasHeader = hasNode(header)
  const hasFooter = hasNode(footer)
  const slotPadding = padded ? { paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm } : null

  return (
    <ScreenFrame {...frameProps} safeAreaInsets={safeAreaInsets}>
      {hasHeader ? (
        <ScreenSlot edge="top" inset={topInset} padding={slotPadding} width={width}>
          {header}
        </ScreenSlot>
      ) : null}
      <ScreenBody
        bottomInset={bottomInset}
        hasFooter={hasFooter}
        hasHeader={hasHeader}
        refreshAccessibilityLabel={refreshAccessibilityLabel}
        refreshIndicatorTone={refreshIndicatorTone}
        refreshing={refreshing}
        scroll={scroll}
        topInset={topInset}
        onRefresh={onRefresh}
      >
        <View style={[width, { flexGrow: 1 }, padded ? { padding: theme.spacing.lg } : null, contentContainerStyle]}>
          {children}
        </View>
      </ScreenBody>
      {hasFooter ? (
        <ScreenSlot edge="bottom" inset={bottomInset} padding={slotPadding} width={width}>
          {footer}
        </ScreenSlot>
      ) : null}
    </ScreenFrame>
  )
}
