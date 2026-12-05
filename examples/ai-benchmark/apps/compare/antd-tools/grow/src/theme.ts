import { theme } from 'antd'
import type { ThemeConfig } from 'antd'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type Density = 'comfortable' | 'compact'

// Seed/map overrides chosen so that text and controls meet WCAG 2.2 AA contrast
// against antd's default light (#fff / #f5f5f5) and dark (#141414 / #1f1f1f / #000) surfaces.
const lightToken: ThemeConfig['token'] = {
  colorPrimary: '#1d4ed8',
  colorPrimaryHover: '#2f5fe0',
  colorPrimaryActive: '#1a42b8',
  colorInfo: '#1d4ed8',
  colorLink: '#1d4ed8',
  colorLinkHover: '#2f5fe0',
  colorLinkActive: '#1a42b8',
  colorPrimaryText: '#1d4ed8',
  colorError: '#cf1322',
  colorErrorHover: '#e0282f',
  colorErrorActive: '#a8071a',
  colorErrorText: '#cf1322',
  colorSuccess: '#237804',
  colorWarning: '#ad6800',
  colorWarningText: '#874d00',
  colorTextTertiary: 'rgba(0, 0, 0, 0.62)',
  colorTextDescription: 'rgba(0, 0, 0, 0.62)',
  colorTextPlaceholder: 'rgba(0, 0, 0, 0.58)',
  // antd draws its focus-visible outlines with colorPrimaryBorder; make them clearly visible.
  colorPrimaryBorder: '#1d4ed8',
  borderRadius: 8
}

const darkToken: ThemeConfig['token'] = {
  colorPrimary: '#69a1ff',
  colorPrimaryHover: '#8cb8ff',
  colorPrimaryActive: '#4f8ef7',
  colorInfo: '#69a1ff',
  colorLink: '#69a1ff',
  colorLinkHover: '#8cb8ff',
  colorLinkActive: '#4f8ef7',
  colorPrimaryText: '#8cb8ff',
  colorError: '#ff7875',
  colorErrorHover: '#ff9c99',
  colorErrorActive: '#f2605c',
  colorErrorText: '#ff8f8c',
  colorSuccess: '#73d13d',
  colorWarning: '#faad14',
  colorWarningText: '#ffc53d',
  colorTextTertiary: 'rgba(255, 255, 255, 0.62)',
  colorTextDescription: 'rgba(255, 255, 255, 0.62)',
  colorTextPlaceholder: 'rgba(255, 255, 255, 0.58)',
  colorPrimaryBorder: '#8cb8ff',
  borderRadius: 8
}

export function buildTheme(mode: ResolvedTheme, density: Density): ThemeConfig {
  const isDark = mode === 'dark'
  const algorithm = [isDark ? theme.darkAlgorithm : theme.defaultAlgorithm]
  if (density === 'compact') algorithm.push(theme.compactAlgorithm)

  return {
    algorithm,
    token: isDark ? darkToken : lightToken,
    components: {
      Layout: {
        headerBg: isDark ? '#141414' : '#ffffff',
        bodyBg: isDark ? '#000000' : '#f5f5f5',
        headerPadding: '0 24px'
      },
      Button: isDark
        ? { primaryColor: '#0b1220', dangerColor: '#1f0707' }
        : {},
      Menu: {
        itemBg: 'transparent'
      }
    }
  }
}
