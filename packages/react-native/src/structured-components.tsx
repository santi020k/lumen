import type { ReactElement, ReactNode } from 'react'
import { Platform, Text, type TextStyle, View, type ViewProps } from 'react-native'

import { useLumenAccessibilityAnnouncement } from './accessibility-announcement.js'
import { LumenIllustration } from './content-components.js'
import { LumenControlContentContext } from './control-content-context.js'
import { LumenCountPill } from './count-pill.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import type { LumenIconName } from './icons.generated.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenIcon } from './primitives.js'
import {
  mixLumenColors,
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenFontFamilyStyle
} from './recipes.js'
import { LumenArrowDownIconGraphic } from './static-icons/arrow-down.generated.js'
import { LumenArrowUpIconGraphic } from './static-icons/arrow-up.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import {
  type LumenBannerVariant,
  type LumenErrorStateAnnouncement,
  type LumenErrorStateKind,
  type LumenErrorStateLayout,
  type LumenMetricTone,
  resolveLumenBannerColors,
  resolveLumenBannerTone,
  resolveLumenEmptyStatePanel,
  resolveLumenErrorStateLiveRegion,
  resolveLumenErrorStatePanel,
  resolveLumenErrorStateToneColor,
  resolveLumenMetricColor,
  resolveLumenStatColors,
  resolveLumenStatusBarIconName
} from './structured-recipes.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlHeights } from './tokens.generated.js'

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
  ref?: LumenViewRef
  trailing?: ReactNode
}

export const LumenListRow = ({
  children,
  leading,
  ref,
  style,
  trailing,
  ...props
}: LumenListRowProps): ReactElement => {
  const theme = useLumenTheme()

  // Web `.ui-item`: a compact, transparent row (about 10×12 padding, 12pt gap) with a centered leading
  // icon or avatar; native keeps the 44pt minimum height for a comfortable touch row.
  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'center',
          backgroundColor: 'transparent',
          borderRadius: theme.radii.md,
          flexDirection: 'row',
          gap: theme.spacing.md,
          minHeight: lumenControlHeights.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: listRowPaddingVertical
        },
        style
      ]}
    >
      {leading ? (
        <View style={{ alignItems: 'center', flexShrink: 0, justifyContent: 'center' }}>{leading}</View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {trailing ? <View style={{ flexShrink: 1, maxWidth: '45%' }}>{trailing}</View> : null}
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
            name={resolveLumenStatusBarIconName(resolveLumenBannerTone(variant))}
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

// Web `.ui-section-header__title`: an 18pt bold title at 1.25 with -0.01em tracking unless the theme sets its own.
const sectionTitleSize = 18
const defaultSectionTitleTracking = -0.01

export interface LumenSectionHeaderProps extends ViewProps {
  actions?: ReactNode
  count?: string
  ref?: LumenViewRef
  subtitle?: string
  title: string
}

export const LumenSectionHeader = ({
  actions,
  count,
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
            style={{
              color: theme.colors.ink,
              flexShrink: 1,
              fontSize: sectionTitleSize,
              fontWeight: String(theme.fontWeights.bold) as TextStyle['fontWeight'],
              letterSpacing: (theme.appearance?.headingTracking ?? defaultSectionTitleTracking) * sectionTitleSize,
              lineHeight: sectionTitleSize * 1.25,
              ...fontFamily
            }}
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
      </View>
      {actions ? <View style={{ flexShrink: 1, maxWidth: '45%' }}>{actions}</View> : null}
    </View>
  )
}

export interface LumenStatusBarProps extends ViewProps {
  iconName?: LumenIconName
  message: string
  ref?: LumenViewRef
  tone?: LumenMetricTone
  trailing?: ReactNode
}

export const LumenStatusBar = ({
  iconName,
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
        name={iconName ?? resolveLumenStatusBarIconName(tone)}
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
