import { LumenIllustrationVariant } from '../graphics/Illustrations.generated'
import { type LumenColorPalette, LumenGraphics } from '../tokens/Tokens.generated'

export enum LumenArtworkSize {
  Sm,
  Md,
  Lg
}
export enum LumenArtworkTone {
  Auto,
  Brand,
  Accent,
  Neutral
}
export enum LumenGraphicVariant {
  Glow,
  Grid,
  Orbit
}
export enum LumenBackdropVariant {
  Aurora,
  Dots,
  Grid,
  Rays
}
export enum LumenBackdropIntensity {
  Subtle,
  Medium,
  Strong
}

export interface LumenArtworkPath {
  readonly commands: string
  readonly filled: boolean
  readonly opacity: number
}

export const lumenArtworkColor = (
  colors: LumenColorPalette,
  tone: LumenArtworkTone,
  variant: LumenIllustrationVariant = LumenIllustrationVariant.Empty
): string => {
  if (tone === LumenArtworkTone.Neutral) return colors.inkMuted
  if (tone === LumenArtworkTone.Accent) return colors.accent
  if (tone === LumenArtworkTone.Brand) return colors.brand
  if (variant === LumenIllustrationVariant.Error) return colors.danger
  if (variant === LumenIllustrationVariant.Success) return colors.success
  if (variant === LumenIllustrationVariant.Offline) return colors.inkMuted

  return colors.brand
}

export const lumenGraphicDimension = (size: LumenArtworkSize): number => {
  if (size === LumenArtworkSize.Sm) return LumenGraphics.smFrameSize
  if (size === LumenArtworkSize.Lg) return LumenGraphics.lgFrameSize
  return LumenGraphics.mdFrameSize
}

export const lumenIllustrationDimension = (size: LumenArtworkSize): number => {
  if (size === LumenArtworkSize.Sm) return LumenGraphics.smIllustrationSize
  if (size === LumenArtworkSize.Lg) return LumenGraphics.lgIllustrationSize
  return LumenGraphics.mdIllustrationSize
}

export const lumenBackdropOpacity = (intensity: LumenBackdropIntensity): number => {
  if (intensity === LumenBackdropIntensity.Subtle) return 0.4
  if (intensity === LumenBackdropIntensity.Strong) return 1
  return 0.68
}

export const lumenArtworkCircle = (x: number, y: number, radius: number): string =>
  `M${x - radius} ${y} a${radius} ${radius} 0 1 0 ${radius * 2} 0 a${radius} ${radius} 0 1 0 ${-radius * 2} 0`

const gridPaths = (): LumenArtworkPath[] => {
  const paths: LumenArtworkPath[] = []

  for (let index = 0; index <= 6; index += 1) {
    const coordinate = 12 + (index * 76) / 6
    paths.push({ commands: `M12 ${coordinate} H88`, filled: false, opacity: LumenGraphics.gridOpacity })
    paths.push({ commands: `M${coordinate} 12 V88`, filled: false, opacity: LumenGraphics.gridOpacity })
  }

  return paths
}

/** Static geometry matches the shared native presets; no animation ignores reduced-motion settings. */
export const lumenGraphicPaths = (variant: LumenGraphicVariant): LumenArtworkPath[] => {
  if (variant === LumenGraphicVariant.Grid) return gridPaths()
  if (variant === LumenGraphicVariant.Glow) {
    return [{ commands: lumenArtworkCircle(50, 50, 36), filled: true, opacity: 0.18 }]
  }

  const paths: LumenArtworkPath[] = []
  for (const radius of [45, 31, 17]) {
    paths.push({ commands: lumenArtworkCircle(50, 50, radius), filled: false, opacity: LumenGraphics.orbitOpacity })
  }
  paths.push({ commands: 'M14 50 H86 M50 14 V86', filled: false, opacity: LumenGraphics.gridOpacity })
  return paths
}

export const lumenBackdropPaths = (variant: LumenBackdropVariant): LumenArtworkPath[] => {
  if (variant === LumenBackdropVariant.Grid) return gridPaths()
  if (variant === LumenBackdropVariant.Aurora) {
    return [
      { commands: lumenArtworkCircle(15, 15, 48), filled: true, opacity: 0.22 },
      { commands: lumenArtworkCircle(85, 85, 42), filled: true, opacity: 0.18 }
    ]
  }
  const paths: LumenArtworkPath[] = []
  if (variant === LumenBackdropVariant.Dots) {
    for (let row = 0; row < 6; row += 1) {
      for (let column = 0; column < 8; column += 1) {
        paths.push({
          commands: lumenArtworkCircle(5 + (column * 90) / 7, 8 + (row * 84) / 5, 0.7),
          filled: true,
          opacity: 0.4
        })
      }
    }
  } else {
    for (let index = 0; index < 9; index += 1) {
      paths.push({ commands: `M50 110 L${index * 12.5} 0`, filled: false, opacity: 0.18 })
    }
  }
  return paths
}
