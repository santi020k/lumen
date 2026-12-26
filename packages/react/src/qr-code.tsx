import { createLumenQRCode, type LumenQRCodeOptions } from '@santi020k/lumen-core/qr-code'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, type CSSProperties, type ReactNode, useMemo } from 'react'

export interface QRCodeProps extends Omit<ComponentPropsWithoutRef<'figure'>, 'color'>, LumenQRCodeOptions {
  /** Text under the code. It replaces the encoded value. */
  caption?: ReactNode
  /** Shown in the frame when the value is too long for a QR code. `children` replace it. */
  errorLabel?: string
  /** Accessible name. Say what the code does, such as "Join the guest Wi-Fi". */
  label?: string
  /** Whether the encoded value shows under the code. */
  showValue?: boolean
  /** Rendered width and height in pixels. The frame adds its own padding. */
  size?: number
  /** An existing QR image, used instead of encoding `value`. */
  src?: string
  /** Text or web address to encode. */
  value?: string
}

type QRCodeStyle = CSSProperties & { '--ui-qr-code-background'?: string; '--ui-qr-code-size': string }

export const QRCode = ({
  background,
  caption,
  children,
  className,
  color,
  cornerColor,
  corners,
  correction,
  errorLabel = 'Unable to generate QR code',
  gradient,
  gradientColor,
  label,
  logo,
  logoSize,
  quietZone = 1,
  shape,
  showValue = true,
  size = 160,
  src,
  style,
  value,
  ...props
}: QRCodeProps) => {
  const code = useMemo(
    () =>
      value && !src
        ? createLumenQRCode(value, {
            background,
            color,
            cornerColor,
            corners,
            correction,
            gradient,
            gradientColor,
            logo,
            logoSize,
            quietZone,
            shape
          })
        : undefined,
    [
      background,
      color,
      cornerColor,
      corners,
      correction,
      gradient,
      gradientColor,
      logo,
      logoSize,
      quietZone,
      shape,
      src,
      value
    ]
  )

  const ready = code?.status === 'ready' ? code : undefined
  const imageSrc = ready?.src ?? src
  const text = caption ?? (showValue ? value : undefined)

  const figureStyle: QRCodeStyle = {
    '--ui-qr-code-size': `${size}px`,
    ...(background && ready ? { '--ui-qr-code-background': ready.background } : {}),
    ...style
  }

  return (
    <figure className={composeClassName('ui-qr-code', className)} data-ui-qr-code style={figureStyle} {...props}>
      <div className="ui-qr-code__frame">
        {imageSrc ? (
          <>
            <img
              alt={label ?? (value ? `QR code for ${value}` : 'QR code')}
              className="ui-qr-code__image"
              height={size}
              src={imageSrc}
              width={size}
            />
            {ready?.logoWidth && (
              <img alt="" className="ui-qr-code__logo" src={logo} style={{ width: `${ready.logoWidth}%` }} />
            )}
          </>
        ) : (
          (children ?? (code && <span className="ui-qr-code__error">{errorLabel}</span>))
        )}
      </div>
      {text && <figcaption className="ui-qr-code__value">{text}</figcaption>}
    </figure>
  )
}
