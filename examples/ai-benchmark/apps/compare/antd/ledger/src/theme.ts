import { theme } from 'antd'
import type { ThemeConfig } from 'antd'

/*
 * Shared product-family theme. These values mirror Fieldnote's theme so Ledger uses the
 * same colours, typography, radius and component styling.
 *
 * Colour choices are tuned for WCAG 2.2 AA:
 * - primary/error seeds give >= 4.5:1 both as text on the page and behind white button text;
 * - secondary, description and placeholder text are darkened (default alpha 0.45 is ~3.4:1);
 * - control borders and the focus ring (colorPrimaryBorder) reach >= 3:1 against the surface.
 * In dark mode the dark algorithm blends the seed into the background, so buttons get a
 * dedicated deeper fill that keeps white labels readable while text uses the lighter primary.
 */

const FONT_FAMILY =
  "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif"

const lightTokens: ThemeConfig['token'] = {
  colorPrimary: '#0958d9',
  colorInfo: '#0958d9',
  colorError: '#cf1322',
  colorTextTertiary: 'rgba(0, 0, 0, 0.62)',
  colorTextQuaternary: 'rgba(0, 0, 0, 0.55)',
  colorTextDescription: 'rgba(0, 0, 0, 0.62)',
  colorTextPlaceholder: 'rgba(0, 0, 0, 0.55)',
  colorTextDisabled: 'rgba(0, 0, 0, 0.38)',
  colorBorder: '#8c8c8c',
  colorPrimaryBorder: '#0958d9'
}

const darkTokens: ThemeConfig['token'] = {
  colorPrimary: '#5ea0ff',
  colorInfo: '#5ea0ff',
  colorError: '#ff7a7a',
  colorTextTertiary: 'rgba(255, 255, 255, 0.62)',
  colorTextQuaternary: 'rgba(255, 255, 255, 0.5)',
  colorTextDescription: 'rgba(255, 255, 255, 0.62)',
  colorTextPlaceholder: 'rgba(255, 255, 255, 0.55)',
  colorTextDisabled: 'rgba(255, 255, 255, 0.35)',
  colorBorder: '#7a7a7a',
  colorPrimaryBorder: '#7fb2ff'
}

const lightComponents: ThemeConfig['components'] = {
  Button: {
    colorPrimaryHover: '#0b4fc0',
    colorPrimaryActive: '#08439f',
    colorErrorHover: '#b0101d',
    colorErrorActive: '#a8071a',
    defaultHoverColor: '#0b4fc0',
    defaultHoverBorderColor: '#0b4fc0',
    defaultActiveColor: '#08439f',
    defaultActiveBorderColor: '#08439f'
  },
  Layout: { headerBg: '#ffffff', headerPadding: '0 24px' }
}

const darkComponents: ThemeConfig['components'] = {
  Button: {
    colorPrimary: '#1d5fc4',
    colorPrimaryHover: '#1a55b0',
    colorPrimaryActive: '#164a9a',
    colorError: '#c4363a',
    colorErrorHover: '#b02f33',
    colorErrorActive: '#9c292d',
    defaultHoverColor: '#8ab8ff',
    defaultHoverBorderColor: '#8ab8ff',
    defaultActiveColor: '#a8c9ff',
    defaultActiveBorderColor: '#a8c9ff'
  },
  // Hovered danger menu items fill with colorError; a dark label keeps them above 4.5:1.
  Dropdown: { colorTextLightSolid: '#141414' },
  Layout: { headerBg: '#141414', headerPadding: '0 24px' }
}

export const buildTheme = (isDark: boolean): ThemeConfig => ({
  algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: {
    fontFamily: FONT_FAMILY,
    borderRadius: 8,
    fontSizeHeading1: 28,
    fontSizeHeading2: 18,
    fontSizeHeading3: 16,
    ...(isDark ? darkTokens : lightTokens)
  },
  components: {
    ...(isDark ? darkComponents : lightComponents),
    Statistic: { contentFontSize: 28 }
  }
})
