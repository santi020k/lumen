import { type ReactElement, type ReactNode, useState } from 'react'
import {
  Platform,
  Pressable,
  type PressableProps,
  Text,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { useLumenAccessibilityAnnouncement } from './accessibility-announcement.js'
import { LumenIllustration } from './content-components.js'
import { LumenControlContentContext } from './control-content-context.js'
import { LumenCountPill } from './count-pill.js'
import { LumenButton, LumenText } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenFocusRingStyle } from './overlay-recipes.js'
import { LumenPopover } from './popover-components.js'
import { adaptLumenViewKeyDown, useLumenPressableInteraction } from './pressable-interaction.js'
import { LumenIcon } from './primitives.js'
import {
  mixLumenColors,
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenFontFamilyStyle
} from './recipes.js'
import { LumenArrowDownIconGraphic } from './static-icons/arrow-down.generated.js'
import { LumenArrowUpIconGraphic } from './static-icons/arrow-up.generated.js'
import { LumenCircleIconGraphic } from './static-icons/circle.generated.js'
import { LumenCircleCheckIconGraphic } from './static-icons/circle-check.generated.js'
import { LumenInfoIconGraphic } from './static-icons/info.generated.js'
import { LumenOctagonXIconGraphic } from './static-icons/octagon-x.generated.js'
import { LumenTriangleExclamationPointIconGraphic } from './static-icons/triangle-exclamation-point.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import {
  type LumenBannerVariant,
  type LumenErrorStateAnnouncement,
  type LumenErrorStateKind,
  type LumenErrorStateLayout,
  type LumenMetricTone,
  type LumenStatusBarIconName,
  resolveLumenBannerColors,
  resolveLumenBannerTone,
  resolveLumenEmptyStatePanel,
  resolveLumenErrorStateLiveRegion,
  resolveLumenErrorStatePanel,
  resolveLumenErrorStateToneColor,
  resolveLumenListRowBackground,
  resolveLumenMetricColor,
  resolveLumenSectionTitleStyle,
  resolveLumenStatColors,
  resolveLumenStatusBarIconName
} from './structured-recipes.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlHeights, lumenControlMetrics } from './tokens.generated.js'

// Each tone's icon, imported one by one so status bars and banners never load the icon catalog.
const statusBarIcons: Readonly<Record<LumenStatusBarIconName, LumenIconGraphic>> = {
  circle: LumenCircleIconGraphic,
  'circle-check': LumenCircleCheckIconGraphic,
  info: LumenInfoIconGraphic,
  'octagon-x': LumenOctagonXIconGraphic,
  'triangle-exclamation-point': LumenTriangleExclamationPointIconGraphic
}

export interface LumenEmptyStateProps extends ViewProps {
  actions?: ReactNode
  children?: ReactNode
  description?: string
  graphic?: ReactNode
  ref?: LumenViewRef
  title: string
}

// Web `.ui-empty` sets a 15px title at 1.4 and pulls the 14px hint 6px closer, within about 40ch.
const emptyTitleSize = 15
const emptyCopyGap = 6
const emptyDescriptionMaxWidth = 320

export const LumenEmptyState = ({
  actions,
  children,
  description,
  graphic,
  ref,
  style,
  title,
  ...props
}: LumenEmptyStateProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View
      ref={ref}
      {...props}
      accessibilityRole="summary"
      style={[
        resolveLumenEmptyStatePanel(theme),
        { alignItems: 'center', justifyContent: 'center', width: '100%' },
        style
      ]}
    >
      {graphic ? (
        <View style={{ alignItems: 'center' }}>
          <LumenControlContentContext value={theme.colors.inkMuted}>{graphic}</LumenControlContentContext>
        </View>
      ) : null}
      <View style={{ alignItems: 'center', gap: emptyCopyGap }}>
        <Text
          style={{
            color: theme.colors.ink,
            fontSize: emptyTitleSize,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            lineHeight: emptyTitleSize * 1.4,
            textAlign: 'center',
            ...fontFamily
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: theme.fontSizes.sm,
              lineHeight: theme.fontSizes.sm * 1.5,
              maxWidth: emptyDescriptionMaxWidth,
              textAlign: 'center',
              ...fontFamily
            }}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {children}
      {actions ? <View style={{ alignItems: 'center' }}>{actions}</View> : null}
    </View>
  )
}

export interface LumenErrorStateProps extends ViewProps {
  actions?: ReactNode
  announcement?: LumenErrorStateAnnouncement
  description?: string
  graphic?: ReactNode
  kind?: LumenErrorStateKind
  layout?: LumenErrorStateLayout
  reference?: string
  referenceLabel?: string
  ref?: LumenViewRef
  title: string
}

const LumenErrorStateGraphic = ({
  compact,
  graphic,
  kind
}: {
  compact: boolean
  graphic: ReactNode | undefined
  kind: LumenErrorStateKind
}): ReactNode => {
  const theme = useLumenTheme()

  if (graphic === undefined) return <LumenIllustration size={compact ? 'sm' : 'md'} variant={kind} />

  // Icons in a supplied graphic take the state's tone, as the web tints `.ui-error-state__graphic`.
  return (
    <LumenControlContentContext value={resolveLumenErrorStateToneColor(theme.colors, kind)}>
      {graphic}
    </LumenControlContentContext>
  )
}

// Web error titles track in by 0.01em.
const errorTitleTracking = -0.01

const LumenErrorStateCopy = ({
  description,
  reference,
  referenceLabel,
  title
}: {
  description: string | undefined
  reference: string | undefined
  referenceLabel: string
  title: string
}): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View style={{ alignItems: 'center', gap: theme.spacing.sm }}>
      <Text
        accessibilityRole="header"
        style={{
          color: theme.colors.ink,
          fontSize: theme.fontSizes.md,
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
          letterSpacing: errorTitleTracking * theme.fontSizes.md,
          lineHeight: theme.fontSizes.md * 1.25,
          textAlign: 'center',
          ...fontFamily
        }}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={{
            color: theme.colors.inkSoft,
            fontSize: theme.fontSizes.sm,
            lineHeight: theme.fontSizes.sm * 1.5,
            textAlign: 'center',
            ...fontFamily
          }}
        >
          {description}
        </Text>
      ) : null}
      {reference ? (
        <Text
          selectable
          style={{
            color: theme.colors.inkSoft,
            fontFamily: 'monospace',
            fontSize: theme.fontSizes.xs,
            textAlign: 'center'
          }}
        >
          {`${referenceLabel}: ${reference}`}
        </Text>
      ) : null}
    </View>
  )
}

export const LumenErrorState = ({
  actions,
  announcement = 'polite',
  description,
  graphic,
  kind = 'error',
  layout = 'default',
  reference,
  referenceLabel = 'Reference',
  ref,
  style,
  title,
  ...props
}: LumenErrorStateProps): ReactElement => {
  const theme = useLumenTheme()
  const compact = layout === 'compact'

  useLumenAccessibilityAnnouncement([title, description].filter(Boolean).join('. '), announcement)

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLiveRegion={resolveLumenErrorStateLiveRegion(announcement)}
      accessibilityRole="summary"
      style={[
        resolveLumenErrorStatePanel(theme, layout),
        { alignItems: 'center', flexGrow: layout === 'page' ? 1 : 0, justifyContent: 'center', width: '100%' },
        style
      ]}
    >
      <LumenErrorStateGraphic compact={compact} graphic={graphic} kind={kind} />
      <LumenErrorStateCopy
        description={description}
        reference={reference}
        referenceLabel={referenceLabel}
        title={title}
      />
      {actions ? <View style={{ alignItems: 'center' }}>{actions}</View> : null}
    </View>
  )
}

// Web `.ui-item` pads 0.65rem vertically; native rounds that to 10pt.
const listRowPaddingVertical = 10

export interface LumenListRowProps extends ViewProps {
  children: ReactNode
  leading?: ReactNode
  /**
   * Makes the leading graphic and content one button, named by that content, and runs the same action for a
   * press anywhere else on the row. Controls in `trailing` keep their own presses and semantics. The row
   * fills while pressed or hovered and draws the Lumen focus ring on web. Accessibility props, `ref` and
   * key handlers reach the button; `style` stays on the row.
   */
  onPress?: PressableProps['onPress']
  ref?: LumenViewRef
  /** Fills the row with brand-soft, as web selected rows do, and reports the selected state. */
  selected?: boolean
  trailing?: ReactNode
}

const LumenListRowLeading = ({ leading }: { leading: ReactNode }): ReactNode =>
  leading ? <View style={{ alignItems: 'center', flexShrink: 0, justifyContent: 'center' }}>{leading}</View> : null

const LumenListRowTrailing = ({ trailing }: { trailing: ReactNode }): ReactNode =>
  trailing ? <View style={{ flexShrink: 1, maxWidth: '45%' }}>{trailing}</View> : null

// Web `.ui-item`: a compact, transparent row (about 10×12 padding, 12pt gap) with a centered leading
// icon or avatar; native keeps the 44pt minimum height for a comfortable touch row.
const resolveListRowFrame = (theme: LumenTheme): ViewStyle => ({
  alignItems: 'center',
  borderRadius: theme.radii.md,
  flexDirection: 'row',
  gap: theme.spacing.md,
  minHeight: lumenControlHeights.md,
  paddingHorizontal: theme.spacing.md,
  paddingVertical: listRowPaddingVertical
})

type LumenPressableListRowProps = Omit<LumenListRowProps, 'onPress' | 'ref' | 'selected'> & {
  onPress: NonNullable<PressableProps['onPress']>
  ref: LumenViewRef | undefined
  selected: boolean
}

const LumenPressableListRow = ({
  accessibilityRole = 'button',
  accessibilityState,
  children,
  leading,
  onBlur,
  onFocus,
  onKeyDown,
  onPress,
  ref,
  selected,
  style,
  trailing,
  ...props
}: LumenPressableListRowProps): ReactElement => {
  const theme = useLumenTheme()
  const interaction = useLumenPressableInteraction({ onBlur, onFocus }, false)
  const [buttonPressed, setButtonPressed] = useState(false)
  // react-native-web contains hover within nested Pressable elements, so the button reports its own hover.
  const [buttonHovered, setButtonHovered] = useState(false)

  // The row surface runs the action for a press outside the button and its trailing controls. It is neither
  // an accessibility element nor a tab stop: the inner button carries the role, name and state, and the
  // nested responders keep a press on the button or a trailing control from reaching the surface.
  return (
    <Pressable
      accessible={false}
      focusable={false}
      onHoverIn={interaction.onHoverIn}
      onHoverOut={interaction.onHoverOut}
      onPress={onPress}
      tabIndex={-1}
      style={({ pressed }) => [
        resolveListRowFrame(theme),
        {
          backgroundColor: resolveLumenListRowBackground(theme.colors, {
            active: pressed || buttonPressed || buttonHovered || interaction.hovered,
            selected
          })
        },
        // The ring wraps the whole row, inside its edge as on web list options, so a clipping list frame
        // keeps it visible.
        resolveLumenFocusRingStyle(theme, interaction.focusVisible, -lumenControlMetrics.focusRingWidth),
        style
      ]}
    >
      <Pressable
        ref={ref}
        {...props}
        {...adaptLumenViewKeyDown(onKeyDown)}
        accessibilityRole={accessibilityRole}
        accessibilityState={{ ...accessibilityState, selected }}
        // `aria-selected` is not valid on a button, so react-native-web reports the selected row as current.
        aria-current={selected || undefined}
        onBlur={interaction.onBlur}
        onFocus={interaction.onFocus}
        onHoverIn={() => {
          setButtonHovered(true)
        }}
        onHoverOut={() => {
          setButtonHovered(false)
        }}
        onPress={onPress}
        onPressIn={() => {
          setButtonPressed(true)
        }}
        onPressOut={() => {
          setButtonPressed(false)
        }}
        style={[
          { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.md, minWidth: 0 },
          // The row draws the ring, so the button suppresses the browser's own outline.
          resolveLumenFocusRingStyle(theme, false)
        ]}
      >
        <LumenListRowLeading leading={leading} />
        <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      </Pressable>
      <LumenListRowTrailing trailing={trailing} />
    </Pressable>
  )
}

export const LumenListRow = ({
  accessibilityState,
  children,
  leading,
  onPress,
  ref,
  selected = false,
  style,
  trailing,
  ...props
}: LumenListRowProps): ReactElement => {
  const theme = useLumenTheme()

  if (onPress) {
    return (
      <LumenPressableListRow
        ref={ref}
        {...props}
        {...(accessibilityState && { accessibilityState })}
        leading={leading}
        onPress={onPress}
        selected={selected}
        style={style}
        trailing={trailing}
      >
        {children}
      </LumenPressableListRow>
    )
  }

  return (
    <View
      ref={ref}
      {...props}
      accessibilityState={selected ? { ...accessibilityState, selected } : accessibilityState}
      aria-current={selected || undefined}
      style={[
        resolveListRowFrame(theme),
        { backgroundColor: resolveLumenListRowBackground(theme.colors, { active: false, selected }) },
        style
      ]}
    >
      <LumenListRowLeading leading={leading} />
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      <LumenListRowTrailing trailing={trailing} />
    </View>
  )
}

export interface LumenBannerProps extends ViewProps {
  actions?: ReactNode
  description?: string
  dismissLabel?: string
  graphic?: ReactNode
  onDismiss?: () => void
  ref?: LumenViewRef
  title: string
  variant?: LumenBannerVariant
}

export const LumenBanner = ({
  actions,
  description,
  dismissLabel = 'Dismiss',
  graphic,
  onDismiss,
  ref,
  style,
  title,
  variant = 'default',
  ...props
}: LumenBannerProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenBannerColors(theme.colors, variant)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  // Status tones honor a theme's legible status text; brand and accent keep their own color.
  const iconColor =
    variant === 'default' || variant === 'accent'
      ? colors.accentColor
      : (theme.appearance?.statusText ?? colors.accentColor)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'center',
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md
        },
        style
      ]}
    >
      <View>
        {graphic ?? (
          <LumenIcon
            color={iconColor}
            decorative
            icon={statusBarIcons[resolveLumenStatusBarIconName(resolveLumenBannerTone(variant))]}
            size="md"
          />
        )}
      </View>
      <View style={{ flex: 1, gap: theme.spacing.xs, minWidth: 0 }}>
        <Text
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...fontFamily
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text
            style={{
              color: theme.colors.inkSoft,
              fontSize: theme.fontSizes.xs,
              ...fontFamily
            }}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {actions}
      {onDismiss ? (
        <LumenStaticIconButton icon={LumenXIconGraphic} label={dismissLabel} onPress={onDismiss} size="sm" />
      ) : null}
    </View>
  )
}

export interface LumenStatTrend {
  /** Localized text, including the direction when it matters to assistive technology. */
  label: string
  direction: 'up' | 'down'
  tone?: 'neutral' | 'success' | 'warning' | 'danger'
}

export interface LumenStatProps extends ViewProps {
  detail?: string
  /** An icon drawn in a tile at the end of the label row; Lumen icons inside take the tone color. */
  graphic?: ReactNode
  label: string
  ref?: LumenViewRef
  trend?: LumenStatTrend
  /** Colors the value and icon tile. The default, `neutral`, draws an ink value and a brand icon. */
  tone?: LumenMetricTone
  value: string
}

const StatTrend = ({ trend }: { trend: LumenStatTrend }): ReactElement => {
  const theme = useLumenTheme()
  const tone = trend.tone ?? 'neutral'
  const raw = tone === 'neutral' ? theme.colors.inkMuted : theme.colors[tone]
  const color = tone === 'neutral' ? raw : (theme.appearance?.statusText ?? mixLumenColors(raw, theme.colors.ink, 0.6))

  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: mixLumenColors(theme.colors.surface, raw, tone === 'neutral' ? 0.92 : 0.88),
        borderRadius: theme.radii.full,
        flexDirection: 'row',
        flexShrink: 1,
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 2
      }}
    >
      <LumenGlyphIcon
        icon={trend.direction === 'up' ? LumenArrowUpIconGraphic : LumenArrowDownIconGraphic}
        color={color}
        size={12}
      />
      <Text
        style={{
          color,
          flexShrink: 1,
          fontSize: 12,
          fontWeight: '600',
          lineHeight: 16,
          ...resolveLumenFontFamilyStyle(theme, Platform.OS)
        }}
      >
        {trend.label}
      </Text>
    </View>
  )
}

// Web `.ui-stat`: 13px medium labels and descriptions on a 20px line, a 28px value at 1.2 with a
// little extra air below it, and a 32px icon tile with the small radius.
const statMetrics = {
  captionLineHeight: 20,
  captionSize: 13,
  gap: 4,
  iconTileSize: 32,
  padding: 20,
  valueSize: 28,
  valueSpacing: 4
} as const

const defaultStatValueTracking = -0.02

export const LumenStat = ({
  detail,
  graphic,
  label,
  ref,
  style,
  tone = 'neutral',
  trend,
  value,
  ...props
}: LumenStatProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenStatColors(theme, tone)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const accessibilityLabel = [label, value, trend?.label, detail].filter(Boolean).join(', ')
  const caption = {
    color: theme.colors.inkMuted,
    fontSize: statMetrics.captionSize,
    lineHeight: statMetrics.captionLineHeight
  } satisfies TextStyle

  return (
    <View
      ref={ref}
      {...props}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenCardBorderColor(theme),
          borderRadius: theme.radii.lg,
          borderWidth: resolveLumenBorderWidth(theme),
          gap: statMetrics.gap,
          padding: statMetrics.padding
        },
        style
      ]}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm }}>
        <Text
          style={[
            caption,
            { flex: 1, fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'] },
            fontFamily
          ]}
        >
          {label}
        </Text>
        {graphic ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.tileColor,
              borderRadius: theme.radii.sm,
              height: statMetrics.iconTileSize,
              justifyContent: 'center',
              // The tile closes the label row without heightening it.
              marginVertical: -statMetrics.gap,
              width: statMetrics.iconTileSize
            }}
          >
            <LumenControlContentContext value={colors.iconColor}>{graphic}</LumenControlContentContext>
          </View>
        ) : null}
      </View>
      <Text
        style={{
          color: colors.valueColor,
          fontSize: statMetrics.valueSize,
          fontVariant: ['tabular-nums'],
          fontWeight: String(theme.appearance?.headingWeight ?? theme.fontWeights.semibold) as TextStyle['fontWeight'],
          letterSpacing: (theme.appearance?.headingTracking ?? defaultStatValueTracking) * statMetrics.valueSize,
          lineHeight: statMetrics.valueSize * 1.2,
          marginBottom: detail ? statMetrics.valueSpacing : 0,
          ...fontFamily
        }}
      >
        {value}
      </Text>
      {trend || detail ? (
        <View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: theme.spacing.sm }}>
          {trend ? <StatTrend trend={trend} /> : null}
          {detail ? <Text style={[caption, fontFamily, { flex: 1 }]}>{detail}</Text> : null}
        </View>
      ) : null}
    </View>
  )
}

export interface LumenSectionHeaderProps extends ViewProps {
  actions?: ReactNode
  count?: string
  /** A localized help action. By default it opens a dismissible popover. */
  help?: { label: string; message: string; mode?: 'inline' | 'popover' }
  ref?: LumenViewRef
  subtitle?: string
  title: string
}

function SectionHelp({ label, message, mode }: NonNullable<LumenSectionHeaderProps['help']>) {
  const [open, setOpen] = useState(false)
  if (mode !== 'inline') {
    return (
      <LumenPopover label={label} onOpenChange={setOpen} open={open} trigger={label}>
        <LumenText tone="soft">{message}</LumenText>
      </LumenPopover>
    )
  }
  return (
    <>
      <LumenButton
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        intent="quiet"
        onPress={() => {
          setOpen(previous => !previous)
        }}
        size="sm"
        style={{ alignSelf: 'flex-start' }}
      >
        {label}
      </LumenButton>
      {open && <LumenText tone="soft">{message}</LumenText>}
    </>
  )
}

export const LumenSectionHeader = ({
  actions,
  count,
  help,
  ref,
  style,
  subtitle,
  title,
  ...props
}: LumenSectionHeaderProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.lg
        },
        style
      ]}
    >
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: theme.spacing.sm
          }}
        >
          <Text
            accessibilityRole="header"
            style={[resolveLumenSectionTitleStyle(theme, Platform.OS), { flexShrink: 1 }]}
          >
            {title}
          </Text>
          {count ? <LumenCountPill>{count}</LumenCountPill> : null}
        </View>
        {subtitle ? (
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: theme.fontSizes.sm,
              lineHeight: theme.fontSizes.sm * 1.5,
              ...fontFamily
            }}
          >
            {subtitle}
          </Text>
        ) : null}
        {help?.label.trim() && help.message.trim() ? <SectionHelp key={help.label} {...help} /> : null}
      </View>
      {actions ? <View style={{ flexShrink: 1, maxWidth: '45%' }}>{actions}</View> : null}
    </View>
  )
}

export interface LumenStatusBarProps extends ViewProps {
  /** Replaces the tone's icon with a graphic such as `LumenWifiOffIconGraphic` from `/icons/wifi-off`. */
  icon?: LumenIconGraphic
  message: string
  ref?: LumenViewRef
  tone?: LumenMetricTone
  trailing?: ReactNode
}

export const LumenStatusBar = ({
  icon,
  message,
  ref,
  style,
  tone = 'neutral',
  trailing,
  ...props
}: LumenStatusBarProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceMuted,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          minHeight: 36,
          paddingHorizontal: theme.spacing.lg
        },
        style
      ]}
    >
      <LumenIcon
        color={resolveLumenMetricColor(theme.colors, tone)}
        decorative
        icon={icon ?? statusBarIcons[resolveLumenStatusBarIconName(tone)]}
        size="sm"
      />
      <Text
        style={{
          color: theme.colors.inkSoft,
          flex: 1,
          flexShrink: 1,
          fontSize: theme.fontSizes.xs,
          ...resolveLumenFontFamilyStyle(theme, Platform.OS)
        }}
      >
        {message}
      </Text>
      {trailing == null ? null : <View style={{ flexShrink: 0 }}>{trailing}</View>}
    </View>
  )
}
