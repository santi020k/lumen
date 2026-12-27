import type { LumenSkeletonPattern } from '@santi020k/lumen-core/loading'
import { type ReactElement, type ReactNode, useEffect, useId, useState } from 'react'
import {
  Animated,
  type DimensionValue,
  Easing,
  Platform,
  Pressable,
  Text,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'
import { Circle, Defs, Line, Pattern, Polygon, Polyline, Rect, Svg } from 'react-native-svg'

import {
  type LumenBackdropIntensity,
  type LumenGraphicSize,
  type LumenIllustrationSize,
  lumenDisclosureMetrics,
  lumenSkeletonPulse,
  resolveLumenBackdropOpacity,
  resolveLumenDisclosureIndicatorRotation,
  resolveLumenDisclosureState,
  resolveLumenGraphicSize,
  resolveLumenIllustrationSize,
  resolveLumenSkeletonHeight,
  resolveLumenSkeletonMotion
} from './content-recipes.js'
import { LumenControlContentContext } from './control-content-context.js'
import { LumenExpandableContent } from './expandable-content.js'
import { type LumenIllustrationElement, lumenIllustrations } from './illustrations.generated.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor, resolveLumenFontFamilyStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenRotatingGlyph } from './rotating-glyph.js'
import { resolveLumenDefaultSkeletonPattern } from './shared-recipes.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenGraphicOpacities, lumenGraphicStrokeWidths } from './tokens.generated.js'

export type LumenSkeletonShape = 'circle' | 'rectangle' | 'text'

export interface LumenSkeletonProps extends Omit<ViewProps, 'children'> {
  height?: number
  label?: string
  /**
   * Use dots for a stationary grid that follows the same pulse as the solid fill. Defaults to dots
   * in the Dots theme and solid elsewhere.
   */
  pattern?: LumenSkeletonPattern
  ref?: LumenViewRef
  shape?: LumenSkeletonShape
  width?: DimensionValue
}

// A single tiled SVG avoids measuring the parent or mounting a native view for each dot.
const SkeletonDots = ({ height, ink }: { height: number; ink: string }): ReactElement => {
  const id = `lumen-skeleton-${useId().replaceAll(':', '')}`
  const pitch = height / Math.max(1, Math.round(height / 5))

  return (
    <Svg accessible={false} height="100%" pointerEvents="none" width="100%">
      <Defs>
        <Pattern height={pitch} id={id} patternUnits="userSpaceOnUse" width={5}>
          <Circle cx={2.5} cy={pitch / 2} fill={ink} fillOpacity={0.5} r={1.15} />
        </Pattern>
      </Defs>
      <Rect fill={`url(#${id})`} height="100%" width="100%" />
    </Svg>
  )
}

export const LumenSkeleton = ({
  height = 16,
  label,
  pattern: patternProp,
  ref,
  shape = 'text',
  style,
  width,
  ...props
}: LumenSkeletonProps): ReactElement => {
  const theme = useLumenTheme()
  const pattern = patternProp ?? resolveLumenDefaultSkeletonPattern(theme)
  const reducedMotion = useLumenReducedMotion()
  const [opacity] = useState(() => new Animated.Value(lumenSkeletonPulse.restOpacity))
  const safeHeight = resolveLumenSkeletonHeight(height)
  const resolvedWidth = width ?? (shape === 'circle' ? safeHeight : '100%')
  // Web placeholders share the small radius; circles round fully.
  const borderRadius = shape === 'circle' ? safeHeight / 2 : theme.radii.sm

  useEffect(() => {
    const motion = resolveLumenSkeletonMotion(reducedMotion)

    if (!motion.animated) {
      opacity.setValue(lumenSkeletonPulse.restOpacity)

      return
    }

    const easing = Easing.bezier(...lumenSkeletonPulse.easing)

    const legs = motion.opacities.slice(1).map(toValue =>
      Animated.timing(opacity, {
        duration: motion.legDuration,
        easing,
        toValue,
        useNativeDriver: Platform.OS !== 'web'
      })
    )

    const animation = Animated.loop(Animated.sequence(legs))

    animation.start()

    return () => {
      animation.stop()

      opacity.setValue(lumenSkeletonPulse.restOpacity)
    }
  }, [opacity, reducedMotion])

  return (
    <Animated.View
      ref={ref}
      {...props}
      accessibilityElementsHidden={!label}
      accessibilityLabel={label}
      accessibilityRole={label ? 'progressbar' : undefined}
      aria-busy={label ? true : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={[
        {
          ...(pattern === 'dots' ? { overflow: 'hidden' as const } : { backgroundColor: theme.colors.surfaceStrong }),
          borderRadius,
          height: safeHeight,
          opacity,
          width: resolvedWidth
        },
        style
      ]}
    >
      {pattern === 'dots' ? <SkeletonDots height={safeHeight} ink={theme.colors.inkMuted} /> : null}
    </Animated.View>
  )
}

export type LumenGraphicTone = 'accent' | 'brand' | 'neutral'
export type LumenGraphicVariant = 'glow' | 'grid' | 'orbit'

export interface LumenGraphicProps extends ViewProps {
  children?: ReactNode
  label?: string
  ref?: LumenViewRef
  size?: LumenGraphicSize
  tone?: LumenGraphicTone
  variant?: LumenGraphicVariant
}

const graphicLines = Array.from({ length: 7 }, (_, index) => index)
const backdropDots = Array.from({ length: 48 }, (_, index) => index)

export const LumenGraphic = ({
  children,
  label,
  ref,
  size = 'md',
  style,
  tone = 'brand',
  variant = 'orbit',
  ...props
}: LumenGraphicProps): ReactElement => {
  const theme = useLumenTheme()
  const dimension = resolveLumenGraphicSize(size)

  const color = {
    accent: theme.colors.accent,
    brand: theme.colors.brand,
    neutral: theme.colors.inkMuted
  }[tone]

  return (
    <View
      ref={ref}
      {...props}
      accessible={Boolean(label)}
      accessibilityElementsHidden={!label}
      accessibilityLabel={label}
      accessibilityRole={label ? 'image' : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={[
        {
          alignItems: 'center',
          height: dimension,
          justifyContent: 'center',
          overflow: 'hidden',
          position: 'relative',
          width: dimension
        },
        style
      ]}
    >
      {variant === 'glow' ? (
        <View
          style={{ backgroundColor: color, borderRadius: dimension / 2, height: '72%', opacity: 0.18, width: '72%' }}
        />
      ) : null}
      {variant === 'grid' ? (
        <View style={{ height: '76%', opacity: 0.18, position: 'absolute', width: '76%' }}>
          {graphicLines.map(index => (
            <View
              key={`horizontal-${index}`}
              style={{
                backgroundColor: color,
                height: 1,
                left: 0,
                position: 'absolute',
                right: 0,
                top: `${index * 16.66}%`
              }}
            />
          ))}
          {graphicLines.map(index => (
            <View
              key={`vertical-${index}`}
              style={{
                backgroundColor: color,
                bottom: 0,
                left: `${index * 16.66}%`,
                position: 'absolute',
                top: 0,
                width: 1
              }}
            />
          ))}
        </View>
      ) : null}
      {variant === 'orbit' ? (
        <>
          {[0.9, 0.62, 0.34].map(ratio => (
            <View
              key={ratio}
              style={{
                borderColor: color,
                borderRadius: dimension,
                borderWidth: 1,
                height: dimension * ratio,
                opacity: 0.24,
                position: 'absolute',
                width: dimension * ratio
              }}
            />
          ))}
          <View style={{ backgroundColor: color, height: 1, opacity: 0.18, position: 'absolute', width: '72%' }} />
          <View style={{ backgroundColor: color, height: '72%', opacity: 0.18, position: 'absolute', width: 1 }} />
        </>
      ) : null}
      <View style={{ alignItems: 'center', justifyContent: 'center', position: 'absolute' }}>{children}</View>
    </View>
  )
}

export type LumenBackdropTone = 'accent' | 'brand' | 'neutral'
export type LumenBackdropVariant = 'aurora' | 'dots' | 'grid' | 'rays'

export interface LumenBackdropProps extends ViewProps {
  children?: ReactNode
  intensity?: LumenBackdropIntensity
  ref?: LumenViewRef
  tone?: LumenBackdropTone
  variant?: LumenBackdropVariant
}

export const LumenBackdrop = ({
  children,
  intensity = 'medium',
  ref,
  style,
  tone = 'brand',
  variant = 'aurora',
  ...props
}: LumenBackdropProps): ReactElement => {
  const theme = useLumenTheme()
  const color = { accent: theme.colors.accent, brand: theme.colors.brand, neutral: theme.colors.inkMuted }[tone]
  const secondaryColor = tone === 'neutral' ? theme.colors.surfaceStrong : theme.colors.accent
  const opacity = resolveLumenBackdropOpacity(intensity)

  return (
    <View ref={ref} {...props} style={[{ minHeight: 160, overflow: 'hidden', position: 'relative' }, style]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ bottom: 0, left: 0, opacity, pointerEvents: 'none', position: 'absolute', right: 0, top: 0 }}
      >
        {variant === 'aurora' ? (
          <>
            <View
              style={{
                backgroundColor: color,
                borderRadius: 140,
                height: 280,
                left: -70,
                opacity: 0.22,
                position: 'absolute',
                top: -100,
                width: 280
              }}
            />
            <View
              style={{
                backgroundColor: secondaryColor,
                borderRadius: 120,
                bottom: -110,
                height: 240,
                opacity: 0.18,
                position: 'absolute',
                right: -50,
                width: 240
              }}
            />
          </>
        ) : null}
        {variant === 'grid' ? (
          <>
            {graphicLines.map(index => (
              <View
                key={`backdrop-horizontal-${index}`}
                style={{
                  backgroundColor: color,
                  height: 1,
                  left: 0,
                  opacity: 0.18,
                  position: 'absolute',
                  right: 0,
                  top: `${index * 16.66}%`
                }}
              />
            ))}
            {graphicLines.map(index => (
              <View
                key={`backdrop-vertical-${index}`}
                style={{
                  backgroundColor: color,
                  bottom: 0,
                  left: `${index * 16.66}%`,
                  opacity: 0.18,
                  position: 'absolute',
                  top: 0,
                  width: 1
                }}
              />
            ))}
          </>
        ) : null}
        {variant === 'dots'
          ? backdropDots.map(index => (
              <View
                key={`backdrop-dot-${index}`}
                style={{
                  backgroundColor: color,
                  borderRadius: 2,
                  height: 3,
                  left: `${(index % 8) * 14 + 1}%`,
                  opacity: 0.28,
                  position: 'absolute',
                  top: `${Math.floor(index / 8) * 19 + 2}%`,
                  width: 3
                }}
              />
            ))
          : null}
        {variant === 'rays'
          ? graphicLines.map(index => (
              <View
                key={`backdrop-ray-${index}`}
                style={{
                  backgroundColor: color,
                  height: 1,
                  left: '50%',
                  opacity: 0.2,
                  position: 'absolute',
                  top: '50%',
                  transform: [{ rotate: `${index * 24 - 72}deg` }, { translateX: -240 }],
                  width: 480
                }}
              />
            ))
          : null}
      </View>
      <View style={{ zIndex: 1 }}>{children}</View>
    </View>
  )
}

export type LumenIllustrationTone = 'accent' | 'auto' | 'brand' | 'neutral'
export type LumenIllustrationVariant = 'empty' | 'error' | 'offline' | 'success'

export interface LumenIllustrationProps extends ViewProps {
  label?: string
  ref?: LumenViewRef
  size?: LumenIllustrationSize
  tone?: LumenIllustrationTone
  variant?: LumenIllustrationVariant
}

const illustrationPoints = (points: readonly number[]): string => {
  const pairs: string[] = []

  for (let index = 0; index < points.length; index += 2) {
    pairs.push(`${String(points[index])},${String(points[index + 1])}`)
  }

  return pairs.join(' ')
}

const renderIllustrationElement = (
  element: LumenIllustrationElement,
  color: string,
  index: number,
  strokeWidth: number
): ReactElement => {
  const shared = {
    fill: 'none',
    stroke: color,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeWidth
  }

  if (element.kind === 'circle') {
    return <Circle key={index} {...shared} cx={element.cx} cy={element.cy} r={element.r} />
  }

  if (element.kind === 'rounded-rect') {
    return (
      <Rect
        key={index}
        {...shared}
        height={element.height}
        rx={element.radius}
        transform={`translate(${element.x} ${element.y})`}
        width={element.width}
      />
    )
  }

  const points = illustrationPoints(element.points)

  if (element.kind === 'line') {
    return (
      <Line
        key={index}
        {...shared}
        x1={element.points[0]}
        x2={element.points[2]}
        y1={element.points[1]}
        y2={element.points[3]}
      />
    )
  }

  return element.kind === 'polygon' ? (
    <Polygon key={index} {...shared} points={points} />
  ) : (
    <Polyline key={index} {...shared} points={points} />
  )
}

export const LumenIllustration = ({
  label,
  ref,
  size = 'md',
  style,
  tone = 'auto',
  variant = 'empty',
  ...props
}: LumenIllustrationProps): ReactElement => {
  const theme = useLumenTheme()
  const dimension = resolveLumenIllustrationSize(size)

  const semanticColor = {
    empty: theme.colors.brand,
    error: theme.colors.danger,
    offline: theme.colors.inkMuted,
    success: theme.colors.success
  }[variant]

  const color =
    tone === 'auto'
      ? semanticColor
      : {
          accent: theme.colors.accent,
          brand: theme.colors.brand,
          neutral: theme.colors.inkMuted
        }[tone]

  const strokeWidth = lumenGraphicStrokeWidths.standard
  const artwork = lumenIllustrations[variant]

  return (
    <View
      ref={ref}
      {...props}
      accessible={Boolean(label)}
      accessibilityElementsHidden={!label}
      accessibilityLabel={label}
      accessibilityRole={label ? 'image' : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={[
        { alignItems: 'center', height: dimension, justifyContent: 'center', position: 'relative', width: dimension },
        style
      ]}
    >
      <Svg height={dimension} viewBox="0 0 120 120" width={dimension}>
        <Circle cx="60" cy="60" fill={color} fillOpacity={lumenGraphicOpacities.wash} r="48" />
        {artwork.elements.map((element, index) => renderIllustrationElement(element, color, index, strokeWidth))}
      </Svg>
    </View>
  )
}

export interface LumenDisclosureProps extends Omit<ViewProps, 'children'> {
  children: ReactNode
  description?: string
  disabled?: boolean
  expanded: boolean
  graphic?: ReactNode
  onExpandedChange: (expanded: boolean) => void
  ref?: LumenViewRef
  title: string
}

const LumenDisclosureIndicator = ({ expanded }: { expanded: boolean }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceMuted,
        borderRadius: theme.radii.full,
        height: lumenDisclosureMetrics.indicatorSize,
        justifyContent: 'center',
        width: lumenDisclosureMetrics.indicatorSize
      }}
    >
      <LumenRotatingGlyph
        color={theme.colors.inkSoft}
        degrees={resolveLumenDisclosureIndicatorRotation(expanded)}
        icon={LumenChevronDownIconGraphic}
        size={lumenDisclosureMetrics.indicatorIconSize}
      />
    </View>
  )
}

export const LumenDisclosure = ({
  children,
  description,
  disabled = false,
  expanded,
  graphic,
  onExpandedChange,
  ref,
  style,
  title,
  ...props
}: LumenDisclosureProps): ReactElement => {
  const theme = useLumenTheme()
  const state = resolveLumenDisclosureState(expanded, disabled)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenCardBorderColor(theme),
          borderRadius: theme.radii.lg,
          borderWidth: resolveLumenBorderWidth(theme),
          overflow: 'hidden'
        },
        style
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded }}
        aria-disabled={disabled}
        aria-expanded={expanded}
        disabled={disabled}
        onPress={() => {
          onExpandedChange(!expanded)
        }}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: pressed && !disabled ? theme.colors.surfaceMuted : 'transparent',
          flexDirection: 'row',
          gap: theme.spacing.md,
          minHeight: lumenDisclosureMetrics.headerMinHeight,
          opacity: state.opacity,
          padding: lumenDisclosureMetrics.inset
        })}
      >
        {graphic ? <View>{graphic}</View> : null}
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text
            style={[
              {
                color: theme.colors.ink,
                fontSize: theme.fontSizes.md,
                fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
                lineHeight: theme.fontSizes.md * 1.5
              },
              fontFamily
            ]}
          >
            {title}
          </Text>
          {description ? (
            <Text style={[{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }, fontFamily]}>
              {description}
            </Text>
          ) : null}
        </View>
        <LumenDisclosureIndicator expanded={expanded} />
      </Pressable>
      <LumenExpandableContent
        expanded={state.contentVisible}
        contentContainerStyle={{
          paddingBottom: lumenDisclosureMetrics.inset,
          paddingHorizontal: lumenDisclosureMetrics.inset
        }}
      >
        {() => <LumenControlContentContext value={theme.colors.inkSoft}>{children}</LumenControlContentContext>}
      </LumenExpandableContent>
    </View>
  )
}
