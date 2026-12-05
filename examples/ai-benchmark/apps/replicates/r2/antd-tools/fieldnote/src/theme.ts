import { theme } from 'antd'
import type { ThemeConfig } from 'antd'
import type { Density } from './lib'

// Seed and component tokens tuned so text meets WCAG 2.2 AA (4.5:1) and
// control borders meet 3:1 in both themes.
export function buildTheme(dark: boolean, density: Density): ThemeConfig {
  const algorithm = [dark ? theme.darkAlgorithm : theme.defaultAlgorithm]
  if (density === 'compact') algorithm.push(theme.compactAlgorithm)

  if (dark) {
    return {
      algorithm,
      token: {
        colorPrimary: '#4096ff',
        colorSuccess: '#73d13d',
        colorWarning: '#ffc53d',
        colorError: '#ff7875',
        colorInfo: '#69b1ff',
        colorBorder: '#7a7a7a',
        colorTextTertiary: '#a6a6a6',
        colorTextDescription: '#a6a6a6',
        colorTextPlaceholder: '#9a9a9a',
        borderRadius: 8
      },
      components: {
        Button: { primaryColor: '#000000', dangerColor: '#000000' },
        Layout: { headerBg: '#141414', headerColor: 'rgba(255,255,255,0.88)', bodyBg: '#000000', headerHeight: 64, headerPadding: '0 24px' }
      }
    }
  }

  return {
    algorithm,
    token: {
      colorPrimary: '#0958d9',
      colorSuccess: '#237804',
      colorWarning: '#874d00',
      colorError: '#cf1322',
      colorInfo: '#0958d9',
      colorBorder: '#8c8c8c',
      colorTextTertiary: '#595959',
      colorTextDescription: '#595959',
      colorTextPlaceholder: '#6b6b6b',
      borderRadius: 8
    },
    components: {
      Layout: { headerBg: '#ffffff', headerColor: 'rgba(0,0,0,0.88)', bodyBg: '#f5f5f5', headerHeight: 64, headerPadding: '0 24px' }
    }
  }
}
