import {
  type LumenIconData,
  type LumenLivingIconResolved,
  type LumenLivingIconSource,
  type LumenLivingIconTransition,
  lumenLivingIconClassName
} from '@santi020k/lumen-core'
import type { ComponentPropsWithoutRef, CSSProperties } from 'react'
import { renderCatalogIconSvg } from './icon-svg.js'
import { findLivingIconArtwork, renderLivingIconLayers, resolveLivingIconProps } from './living-icon-helpers.js'

type IconSize = 'default' | 'lg' | 'sm' | 'xl'

const iconSizeClass = (size: IconSize) => (size === 'default' ? undefined : `ui-icon--${size}`)

interface IconAccessibilityOptions {
  ariaHidden: boolean | 'false' | 'true' | undefined
  ariaLabel: string | undefined
  decorative: boolean | undefined
  label: string | undefined
  role: string | undefined
}

const getIconAccessibility = ({ ariaHidden, ariaLabel, decorative, label, role }: IconAccessibilityOptions) => {
  const accessibleLabel = label ?? ariaLabel
  const isDecorative = decorative ?? !accessibleLabel

  if (isDecorative) {
    return {
      ariaHidden: ariaHidden ?? true,
      ariaLabel: undefined,
      role
    }
  }

  return {
    ariaHidden,
    ariaLabel: accessibleLabel,
    role: role ?? 'img'
  }
}

/** The opt-in Living Icon props `Icon` shares across its static and named forms. */
export interface LivingIconProps {
  /**
   * Opts into a Living Icon: a preset (`copy`, `download`, `play`, `bookmark`, `microphone`) or two
   * to four catalog icon names to swap between. CSS animates every state change.
   */
  living?: LumenLivingIconSource | undefined
  /**
   * Artwork for the layers, matched by icon name, such as `[Copy, Check]` from
   * `@santi020k/lumen-react/icons`. The static `Icon` draws only what it receives; the root `Icon`
   * loads any missing layer on demand.
   */
  livingIcons?: readonly LumenIconData[] | undefined
  /** Freezes looping motion, such as the processing spinner, while state changes stay visible. */
  paused?: boolean | undefined
  /** `0` to `100`. The `download` preset draws it as a ring in its `progress` state. */
  progress?: number | undefined
  /** A preset state such as `copied`, or an icon list's index or icon name. */
  state?: number | string | undefined
  /** How an icon list swaps. Presets use their own transitions. */
  transition?: LumenLivingIconTransition | undefined
}

type CustomPropertyStyle = CSSProperties & Record<`--${string}`, string>

const livingIconStyle = (livingIcon: LumenLivingIconResolved | undefined, style: CSSProperties | undefined) => {
  if (livingIcon?.progress === undefined) return style

  const progressStyle: CustomPropertyStyle = { '--ui-living-progress': String(livingIcon.progress) }

  return { ...progressStyle, ...style }
}

export interface IconFrameProps extends ComponentPropsWithoutRef<'span'> {
  decorative?: boolean | undefined
  label?: string | undefined
  livingIcon?: LumenLivingIconResolved | undefined
  size?: IconSize | undefined
}

/** The `ui-icon` wrapper: size, accessible name and, for a Living Icon, its state attributes. */
export const IconFrame = ({
  'aria-hidden': ariaHidden,
  'aria-label': ariaLabel,
  children,
  className,
  decorative,
  label,
  livingIcon,
  role,
  size = 'default',
  style,
  ...props
}: IconFrameProps) => {
  const accessibility = getIconAccessibility({ ariaHidden, ariaLabel, decorative, label, role })

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets role="img" when labelled from a conditional role, which this rule can't resolve.
    <span
      aria-hidden={accessibility.ariaHidden}
      aria-label={accessibility.ariaLabel}
      className={['ui-icon', iconSizeClass(size), livingIcon && lumenLivingIconClassName, className]
        .filter(Boolean)
        .join(' ')}
      role={accessibility.role}
      style={livingIconStyle(livingIcon, style)}
      {...livingIcon?.rootAttributes}
      {...props}
    >
      {children}
    </span>
  )
}

export interface IconViewProps extends ComponentPropsWithoutRef<'span'>, LivingIconProps {
  decorative?: boolean
  icon?: LumenIconData | undefined
  label?: string
  size?: IconSize
}

const renderStaticArtwork = (icon: LumenIconData | undefined) => (icon ? renderCatalogIconSvg(icon) : null)

export const IconView = ({
  children,
  icon,
  living,
  livingIcons,
  paused,
  progress,
  state,
  transition,
  ...props
}: IconViewProps) => {
  const livingIcon = resolveLivingIconProps({ living, paused, progress, state, transition })

  if (livingIcon?.layers.length && livingIcons?.length) {
    return (
      <IconFrame {...props} livingIcon={livingIcon}>
        {renderLivingIconLayers(livingIcon, layer =>
          renderStaticArtwork(findLivingIconArtwork(livingIcons, layer.name))
        )}
      </IconFrame>
    )
  }

  return <IconFrame {...props}>{icon ? renderCatalogIconSvg(icon) : children}</IconFrame>
}
