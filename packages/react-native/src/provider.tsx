import { type ReactNode, useMemo } from 'react'
import { useColorScheme } from 'react-native'

import {
  createLumenTheme,
  type LumenMotionIntensity,
  type LumenTheme,
  type LumenThemeDefinition,
  type LumenThemeFonts,
  type LumenThemePreset,
  resolveLumenThemeMotion
} from './theme.js'
import { LumenThemeContext, useLumenTheme } from './theme-context.js'
import type { LumenColorScheme } from './tokens.generated.js'

export interface LumenProviderProps {
  children: ReactNode
  scheme?: LumenColorScheme | 'system'
  definition?: LumenThemeDefinition
  /**
   * `bundled` renders the font a theme names, which the app registers first with
   * `lumenThemeFontSources` from `@santi020k/lumen-react-native/fonts`. Defaults to `system`.
   */
  fonts?: LumenThemeFonts
  theme?: LumenTheme
  preset?: LumenThemePreset
  /** How much components move: `calm`, `standard` (the default) or `expressive`. Ignored with `theme`. */
  motionIntensity?: LumenMotionIntensity
}

const resolveLumenProviderScheme = (
  scheme: LumenColorScheme | 'system',
  systemScheme: ReturnType<typeof useColorScheme>
): LumenColorScheme => {
  if (scheme !== 'system') return scheme

  return systemScheme === 'dark' ? 'dark' : 'light'
}

export const LumenProvider = ({
  children,
  definition,
  fonts = 'system',
  motionIntensity,
  preset = 'default',
  scheme = 'system',
  theme
}: LumenProviderProps) => {
  const systemScheme = useColorScheme()
  const resolvedScheme = resolveLumenProviderScheme(scheme, systemScheme)

  const value = useMemo(
    () =>
      theme ??
      createLumenTheme(resolvedScheme, {
        ...(definition && { definition }),
        fonts,
        ...(motionIntensity && { motionIntensity }),
        preset
      }),
    [definition, fonts, motionIntensity, preset, resolvedScheme, theme]
  )

  return <LumenThemeContext value={value}>{children}</LumenThemeContext>
}

export interface LumenThemeScopeProps {
  children: ReactNode
  definition: LumenThemeDefinition
  scheme?: LumenColorScheme
}

/** A local appearance. Omit the scheme to follow the surrounding Lumen provider; fonts always follow it. */
export const LumenThemeScope = ({ children, definition, scheme }: LumenThemeScopeProps) => {
  const parent = useLumenTheme()
  const resolvedScheme = scheme ?? parent.scheme
  const fonts = parent.fonts ?? 'system'
  const motionIntensity = resolveLumenThemeMotion(parent).intensity

  const theme = useMemo(
    () => createLumenTheme(resolvedScheme, { definition, fonts, motionIntensity }),
    [definition, fonts, motionIntensity, resolvedScheme]
  )

  return <LumenThemeContext value={theme}>{children}</LumenThemeContext>
}
