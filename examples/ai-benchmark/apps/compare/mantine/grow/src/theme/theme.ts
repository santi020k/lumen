import {
  type CSSVariablesResolver,
  type MantineColorScheme,
  type MantineColorSchemeManager,
  Drawer,
  Input,
  Modal,
  NavLink,
  Radio,
  Switch,
  Table,
  createTheme,
  rem
} from '@mantine/core'
import classes from './theme.module.css'

export type Density = 'comfortable' | 'compact'

const comfortableSpacing = {
  xs: rem(10),
  sm: rem(12),
  md: rem(16),
  lg: rem(20),
  xl: rem(32)
}

const compactSpacing = {
  xs: rem(6),
  sm: rem(8),
  md: rem(10),
  lg: rem(12),
  xl: rem(20)
}

export function buildTheme(density: Density) {
  const compact = density === 'compact'

  return createTheme({
    primaryColor: 'indigo',
    // Shade 7 keeps white text on filled indigo above 4.5:1 in the light scheme.
    primaryShade: { light: 7, dark: 8 },
    defaultRadius: 'md',
    cursorType: 'pointer',
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    headings: {
      fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      fontWeight: '700'
    },
    spacing: compact ? compactSpacing : comfortableSpacing,
    components: {
      Modal: Modal.extend({ classNames: { title: classes.dialogTitle } }),
      Drawer: Drawer.extend({ classNames: { title: classes.dialogTitle } }),
      NavLink: NavLink.extend({ defaultProps: { variant: 'filled' } }),
      Input: Input.extend({ classNames: { wrapper: classes.inputWrapper } }),
      Switch: Switch.extend({ classNames: { track: classes.switchTrack } }),
      Radio: Radio.extend({ classNames: { radio: classes.radio } }),
      Table: Table.extend({
        defaultProps: { verticalSpacing: compact ? 'xs' : 'md', horizontalSpacing: compact ? 'sm' : 'md' }
      })
    }
  })
}

/**
 * Raises the contrast of the secondary text tokens so that dimmed text, placeholders,
 * errors and red text meet WCAG 2.2 AA (4.5:1) in both color schemes.
 */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
    '--mantine-color-placeholder': '#6b7178',
    '--mantine-color-error': 'var(--mantine-color-red-9)',
    '--mantine-color-red-text': 'var(--mantine-color-red-9)',
    '--mantine-color-anchor': 'var(--mantine-color-indigo-7)',
    // Input, default button and action icon borders: 3:1 against white.
    '--mantine-color-default-border': 'var(--mantine-color-gray-6)',
    '--fieldnote-progress-color': 'var(--mantine-color-indigo-7)'
  },
  dark: {
    '--mantine-color-dimmed': 'var(--mantine-color-dark-1)',
    '--mantine-color-placeholder': '#9a9a9a',
    '--mantine-color-error': 'var(--mantine-color-red-5)',
    '--mantine-color-red-text': 'var(--mantine-color-red-4)',
    '--mantine-color-anchor': 'var(--mantine-color-indigo-3)',
    '--mantine-color-default-border': 'var(--mantine-color-dark-2)',
    // Bars keep 3:1 against the dark track.
    '--fieldnote-progress-color': 'var(--mantine-color-indigo-4)'
  }
})

/** Keeps the color scheme in memory only: nothing is written to storage. */
export function createMemoryColorSchemeManager(): MantineColorSchemeManager {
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
