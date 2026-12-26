import { isValidElement, type ReactElement, useMemo } from 'react'
import { type ImageSourcePropType, Platform, View, type ViewProps } from 'react-native'
import { Defs, LinearGradient, Path, RadialGradient, Rect, Stop, Svg, Image as SvgImage } from 'react-native-svg'

import { resolveLumenHiddenSvgProps } from './hidden-svg.js'
import { LumenText } from './primitives.js'
import {
  createLumenQRCodeDrawing,
  type LumenQRCodeCorners,
  type LumenQRCodeCorrection,
  type LumenQRCodeDrawingGradient,
  type LumenQRCodeGradient,
  type LumenQRCodeShape
} from './qrcode-recipes.js'
import { useLumenTheme } from './theme-context.js'

/** An image source or URL drawn into the cleared center, or any element, such as an icon, centered there. */
export type LumenQRCodeLogo = ImageSourcePropType | string | ReactElement

export interface LumenQRCodeProps extends Omit<ViewProps, 'children'> {
  value: string
  label: string
  size?: number
  /** Light margin in modules, from 4 to 32. */
  quietZone?: number
  /** Weakest error correction to accept. A logo raises it to `H`. */
  correction?: LumenQRCodeCorrection
  errorLabel?: string
  showValue?: boolean
  /** Drawing of the data modules. Defaults to `square`. */
  shape?: LumenQRCodeShape
  /** Drawing of the position markers and alignment marks. Defaults to the match for `shape`. */
  corners?: LumenQRCodeCorners
  /** Module color as `#rgb` or `#rrggbb`. Colors too close to the background fall back to black. */
  color?: string
  /** Second color. The modules and corners blend from `color` to it. */
  gradientColor?: string
  /** Direction of the blend. Defaults to `linear`. */
  gradient?: LumenQRCodeGradient
  /** Color of the corners. Defaults to the module color or gradient. */
  cornerColor?: string
  /** Light color behind the code as `#rgb` or `#rrggbb`. Backgrounds too dark to scan fall back to white. */
  background?: string
  /** Drawn in the center. It clears modules and raises the error correction to `H`. */
  logo?: LumenQRCodeLogo
  /** Logo width as a share of the code, from 0.1 to 0.22. */
  logoSize?: number
}

const isQRCodeSize = (size: number): boolean => Number.isFinite(size) && size > 0 && size <= 4096

const hasLogo = (logo: LumenQRCodeLogo | undefined): boolean => logo !== undefined && logo !== ''

const GradientDefinition = ({ gradient }: { gradient: LumenQRCodeDrawingGradient }): ReactElement => {
  const stops = [
    <Stop key="from" offset="0" stopColor={gradient.from} />,
    <Stop key="to" offset="1" stopColor={gradient.to} />
  ]

  return (
    <Defs>
      {gradient.type === 'radial' ? (
        <RadialGradient
          id={gradient.id}
          gradientUnits="userSpaceOnUse"
          cx={gradient.cx}
          cy={gradient.cy}
          r={gradient.r}
        >
          {stops}
        </RadialGradient>
      ) : (
        <LinearGradient
          id={gradient.id}
          gradientUnits="userSpaceOnUse"
          x1={gradient.x1}
          y1={gradient.y1}
          x2={gradient.x2}
          y2={gradient.y2}
        >
          {stops}
        </LinearGradient>
      )}
    </Defs>
  )
}

export const LumenQRCode = ({
  value,
  label,
  size = 160,
  quietZone = 4,
  correction = 'M',
  errorLabel = 'Unable to generate QR code',
  showValue = true,
  shape,
  corners,
  color,
  gradientColor,
  gradient,
  cornerColor,
  background,
  logo,
  logoSize,
  style,
  ...props
}: LumenQRCodeProps): ReactElement => {
  const theme = useLumenTheme()
  const withLogo = hasLogo(logo)

  const result = useMemo(
    () =>
      createLumenQRCodeDrawing(value, {
        background,
        color,
        cornerColor,
        corners,
        correction,
        gradient,
        gradientColor,
        logo: withLogo,
        logoSize,
        quietZone,
        shape
      }),
    [
      value,
      background,
      color,
      cornerColor,
      corners,
      correction,
      gradient,
      gradientColor,
      withLogo,
      logoSize,
      quietZone,
      shape
    ]
  )

  const validSize = isQRCodeSize(size)
  const hidden = resolveLumenHiddenSvgProps(Platform.OS)
  const logoElement = isValidElement(logo) ? logo : undefined
  const logoSource = logo !== undefined && withLogo && !isValidElement(logo) ? logo : undefined

  return (
    <View {...props} style={[{ alignItems: 'flex-start', gap: theme.spacing.xs }, style]}>
      {result.status === 'ready' && validSize ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={label}
          accessibilityValue={{ text: value }}
          style={{ height: size, width: size }}
        >
          {/* The labeled image view names the code; the drawing itself stays hidden on every platform. */}
          <Svg width={size} height={size} viewBox={`0 0 ${result.side} ${result.side}`} {...hidden}>
            {result.gradient && <GradientDefinition gradient={result.gradient} />}
            <Rect width={result.side} height={result.side} fill={result.background} />
            <Path d={result.modules.d} fill={result.modules.fill} />
            <Path d={result.corners.d} fill={result.corners.fill} fillRule="evenodd" />
            {result.logo && logoSource !== undefined && (
              <SvgImage
                href={logoSource}
                x={result.logo.x}
                y={result.logo.y}
                width={result.logo.size}
                height={result.logo.size}
              />
            )}
          </Svg>
          {result.logo && logoElement && (
            <View
              pointerEvents="none"
              {...hidden}
              style={{
                alignItems: 'center',
                height: (result.logo.size / result.side) * size,
                justifyContent: 'center',
                left: (result.logo.x / result.side) * size,
                overflow: 'hidden',
                position: 'absolute',
                top: (result.logo.y / result.side) * size,
                width: (result.logo.size / result.side) * size
              }}
            >
              {logoElement}
            </View>
          )}
        </View>
      ) : (
        <LumenText accessibilityRole="alert">{errorLabel}</LumenText>
      )}
      {showValue && typeof value === 'string' && <LumenText>{value}</LumenText>}
    </View>
  )
}
