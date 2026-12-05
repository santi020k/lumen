import { createTheme } from '@mui/material/styles'

export type Density = 'comfortable' | 'compact'

export function buildTheme(density: Density) {
  const compact = density === 'compact'
  return createTheme({
    cssVariables: { colorSchemeSelector: 'class' },
    spacing: compact ? 6 : 8,
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      h1: { fontSize: '1.75rem', fontWeight: 700 },
      h2: { fontSize: '1.25rem', fontWeight: 600 },
      h3: { fontSize: '1.05rem', fontWeight: 600 }
    },
    colorSchemes: {
      light: {
        palette: {
          primary: { main: '#1d4ed8' },
          secondary: { main: '#6d28d9' },
          error: { main: '#c62828' },
          warning: { main: '#9a4a00' },
          success: { main: '#1b6e2f' },
          info: { main: '#01579b' },
          background: { default: '#f5f6fa', paper: '#ffffff' }
        }
      },
      dark: {
        palette: {
          primary: { main: '#9db8ff', contrastText: '#0b1020' },
          secondary: { main: '#c4b0ff', contrastText: '#0b1020' },
          error: { main: '#ff9e9e', contrastText: '#1a0505' },
          warning: { main: '#ffc36b', contrastText: '#1f1300' },
          success: { main: '#8fe0a0', contrastText: '#06190b' },
          info: { main: '#8fd3ff', contrastText: '#021622' },
          background: { default: '#0f1220', paper: '#171b2e' }
        }
      }
    },
    components: {
      MuiButton: {
        defaultProps: { size: compact ? 'small' : 'medium' },
        styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } }
      },
      MuiTextField: { defaultProps: { size: compact ? 'small' : 'medium' } },
      MuiTableCell: {
        styleOverrides: {
          root: { paddingTop: compact ? 6 : 14, paddingBottom: compact ? 6 : 14 }
        }
      },
      MuiCardContent: {
        styleOverrides: { root: { padding: compact ? 12 : 20, '&:last-child': { paddingBottom: compact ? 12 : 20 } } }
      },
      MuiListItem: {
        styleOverrides: { root: { paddingTop: compact ? 4 : 10, paddingBottom: compact ? 4 : 10 } }
      },
      MuiCssBaseline: {
        styleOverrides: {
          ':focus-visible': { outline: '3px solid currentColor', outlineOffset: 2 }
        }
      },
      MuiButtonBase: {
        styleOverrides: {
          root: { '&.Mui-focusVisible': { outline: '3px solid currentColor', outlineOffset: 2 } }
        }
      }
    }
  })
}
