import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data' },
  spacing: 8,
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
        primary: { main: '#1a56b0' },
        success: { main: '#256b2a' },
        warning: { main: '#8a4b00' },
        error: { main: '#b3261e' },
        info: { main: '#0b6395' },
        background: { default: '#f3f5f9', paper: '#ffffff' }
      }
    },
    dark: {
      palette: {
        primary: { main: '#8ab4f8' },
        success: { main: '#81c784' },
        warning: { main: '#ffb74d' },
        error: { main: '#ff8a80' },
        info: { main: '#81d4fa' },
        background: { default: '#0e1217', paper: '#171d25' }
      }
    }
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':focus-visible': {
          outline: '3px solid var(--mui-palette-primary-main)',
          outlineOffset: 2
        }
      }
    },
    MuiButton: { defaultProps: { size: 'medium' } },
    MuiTextField: { defaultProps: { size: 'medium' } },
    MuiTableCell: { defaultProps: { size: 'medium' } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiAppBar: { defaultProps: { elevation: 0 } }
  }
})
