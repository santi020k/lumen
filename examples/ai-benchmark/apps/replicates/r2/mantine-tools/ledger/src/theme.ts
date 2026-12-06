import { createTheme, Drawer, Modal } from '@mantine/core'
import type { CSSVariablesResolver } from '@mantine/core'

export const theme = createTheme({
  primaryColor: 'blue',
  primaryShade: { light: 9, dark: 8 },
  autoContrast: true,
  spacing: { xs: '0.625rem', sm: '0.75rem', md: '1rem', lg: '1.5rem', xl: '2.25rem' },
  components: {
    Modal: Modal.extend({ styles: { title: { fontWeight: 700 } } }),
    Drawer: Drawer.extend({ styles: { title: { fontWeight: 700 } } })
  }
})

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
