import { createTheme, Drawer, Modal } from '@mantine/core'
import type { CSSVariablesResolver, MantineTheme } from '@mantine/core'

export type Density = 'comfortable' | 'compact'

const SPACING: Record<Density, MantineTheme['spacing']> = {
  comfortable: { xs: '0.625rem', sm: '0.75rem', md: '1rem', lg: '1.5rem', xl: '2.25rem' },
  compact: { xs: '0.25rem', sm: '0.375rem', md: '0.625rem', lg: '0.875rem', xl: '1.25rem' }
}

// Spacing comes from the theme so that every gap, padding and table cell follows the density choice.
export function createFieldnoteTheme(density: Density) {
  return createTheme({
    primaryColor: 'blue',
    primaryShade: { light: 9, dark: 8 },
    autoContrast: true,
    spacing: SPACING[density],
    components: {
      Modal: Modal.extend({ styles: { title: { fontWeight: 700 } } }),
      Drawer: Drawer.extend({ styles: { title: { fontWeight: 700 } } })
    }
  })
}

// Darker secondary text, placeholder, error and border colors keep WCAG 2.2 AA contrast in both schemes.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
    '--mantine-color-placeholder': 'var(--mantine-color-gray-7)',
    '--mantine-color-error': 'var(--mantine-color-red-9)',
    '--mantine-color-red-text': 'var(--mantine-color-red-9)',
    '--mantine-color-default-border': 'var(--mantine-color-gray-6)'
  },
  dark: {
    '--mantine-color-placeholder': 'var(--mantine-color-dark-1)',
    '--mantine-color-error': 'var(--mantine-color-red-4)',
    '--mantine-color-red-text': 'var(--mantine-color-red-4)',
    '--mantine-color-default-border': 'var(--mantine-color-dark-3)'
  }
})
