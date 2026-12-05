import {
  Drawer,
  Modal,
  Switch,
  Table,
  createTheme,
  rem,
  type CSSVariablesResolver,
  type MantineColorScheme,
  type MantineColorSchemeManager,
  type MantineThemeOverride
} from '@mantine/core'
import type { Density } from '../types'
import classes from './theme.module.css'

const SPACING: Record<Density, Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string>> = {
  comfortable: { xs: rem(10), sm: rem(12), md: rem(16), lg: rem(20), xl: rem(32) },
  compact: { xs: rem(6), sm: rem(8), md: rem(10), lg: rem(14), xl: rem(20) }
}

export function createAppTheme(density: Density): MantineThemeOverride {
  return createTheme({
    primaryColor: 'blue',
    // Shade 8 keeps white text on filled controls and colored text on white above 4.5:1.
    primaryShade: { light: 8, dark: 8 },
    autoContrast: true,
    defaultRadius: 'md',
    cursorType: 'pointer',
    spacing: SPACING[density],
    headings: { fontWeight: '700' },
    components: {
      Modal: Modal.extend({ classNames: { title: classes.dialogTitle } }),
      Drawer: Drawer.extend({ classNames: { title: classes.dialogTitle } }),
      Switch: Switch.extend({ classNames: { track: classes.switchTrack } }),
      Table: Table.extend({ defaultProps: { verticalSpacing: 'sm', horizontalSpacing: 'md' } })
    }
  })
}

// Mantine's default dimmed, placeholder, error and input border colors fall below WCAG AA
// on the page backgrounds; these values keep text at 4.5:1 and control edges at 3:1.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
    '--mantine-color-placeholder': '#6b7178',
    '--mantine-color-error': 'var(--mantine-color-red-9)',
    '--mantine-color-default-border': 'var(--mantine-color-gray-6)'
  },
  dark: {
    '--mantine-color-dimmed': 'var(--mantine-color-dark-1)',
    '--mantine-color-placeholder': '#9a9a9a',
    '--mantine-color-error': 'var(--mantine-color-red-4)',
    '--mantine-color-default-border': 'var(--mantine-color-dark-2)'
  }
})

/** Keeps the color scheme in memory only: the app has no persistence. */
export function memoryColorSchemeManager(): MantineColorSchemeManager {
  let current: MantineColorScheme | null = null
  return {
    get: (defaultValue) => current ?? defaultValue,
    set: (value) => {
      current = value
    },
    subscribe: () => undefined,
    unsubscribe: () => undefined,
    clear: () => {
      current = null
    }
  }
}
