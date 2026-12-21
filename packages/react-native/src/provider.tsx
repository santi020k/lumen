import { createContext, type ReactNode, use, useMemo } from 'react'
import { useColorScheme } from 'react-native'
import type { LumenSafeAreaInsets } from './overlay-components.js'
import { SafeAreaContext, useLumenSafeAreaInsets } from './safe-area.js'

import {
  createLumenTheme,
  type LumenMotionIntensity,
  type LumenTheme,
  type LumenThemeDefinition,
  type LumenThemeFonts,
  type LumenThemePreset
} from './theme.js'
import { LumenThemeContext, useLumenTheme } from './theme-context.js'
import type { LumenColorScheme } from './tokens.generated.js'

// Only an explicit choice should survive a change of named theme, including an explicit standard.
const MotionOverrideContext = createContext<LumenMotionIntensity | undefined>(undefined)

export interface LumenProviderProps {
  children: ReactNode
  /** Insets supplied by the host safe-area provider, in logical pixels. */
  safeAreaInsets?: LumenSafeAreaInsets
  scheme?: LumenColorScheme | 'system'
  definition?: LumenThemeDefinition
  /**
   * `bundled` renders the font a theme names, which the app registers first with
   * `lumenThemeFontSources` from `@santi020k/lumen-react-native/fonts`. Defaults to `system`.
   */
  fonts?: LumenThemeFonts
  theme?: LumenTheme
  preset?: LumenThemePreset
  /** Overrides motion in this provider and its scopes. A supplied `theme` takes precedence. */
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
  safeAreaInsets,
  definition,
  fonts = 'system',
  motionIntensity,
  preset = 'default',
  scheme = 'system',
  theme
}: LumenProviderProps) => {
  const insets = useLumenSafeAreaInsets(safeAreaInsets)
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

  return (
    <MotionOverrideContext value={theme ? theme.motion?.intensity : motionIntensity}>
      <SafeAreaContext value={insets}>
        <LumenThemeContext value={value}>{children}</LumenThemeContext>
      </SafeAreaContext>
    </MotionOverrideContext>
  )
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
  const motionIntensity = use(MotionOverrideContext)

  const theme = useMemo(
    () => createLumenTheme(resolvedScheme, { definition, fonts, ...(motionIntensity && { motionIntensity }) }),
    [definition, fonts, motionIntensity, resolvedScheme]
  )

  return <LumenThemeContext value={theme}>{children}</LumenThemeContext>
}
