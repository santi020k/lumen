import type {} from '@mui/material/themeCssVarsAugmentation'
import { createTheme } from '@mui/material/styles'

/**
 * Ledger shares Fieldnote's design tokens so both products read as one family.
 * Palettes are hand-tuned so every `main` color reaches at least 4.5:1 against both
 * the paper surface and its `contrastText` (WCAG 2.2 AA) in each color scheme.
 */
const lightPalette = {
  primary: { main: '#1d4ed8', contrastText: '#ffffff' },
  secondary: { main: '#7e22ce', contrastText: '#ffffff' },
  success: { main: '#1b7a3d', contrastText: '#ffffff' },
  warning: { main: '#b45309', contrastText: '#ffffff' },
  error: { main: '#b91c1c', contrastText: '#ffffff' },
  info: { main: '#475569', contrastText: '#ffffff' },
  background: { default: '#f4f5f7', paper: '#ffffff' }
}

const darkPalette = {
  primary: { main: '#8ab4ff', contrastText: '#0b1220' },
  secondary: { main: '#d8b4fe', contrastText: '#1a0b2e' },
  success: { main: '#4ade80', contrastText: '#052e16' },
  warning: { main: '#fbbf24', contrastText: '#2a1700' },
  error: { main: '#f87171', contrastText: '#2a0606' },
  info: { main: '#94a3b8', contrastText: '#0f172a' },
  background: { default: '#0f1115', paper: '#171a21' }
}

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: lightPalette },
    dark: { palette: darkPalette }
  },
  focusVisible: true,
  spacing: 8,
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif',
    h1: { fontSize: '1.75rem', fontWeight: 600, letterSpacing: '-0.01em' },
    h2: { fontSize: '1.125rem', fontWeight: 600 },
    h3: { fontSize: '1rem', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 }
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiAppBar: { defaultProps: { elevation: 0 } },
    MuiOutlinedInput: {
      styleOverrides: {
        // Default 0.23 alpha border is below the 3:1 non-text contrast minimum.
        root: ({ theme }) => ({
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: `rgba(${theme.vars.palette.common.onBackgroundChannel} / 0.5)`
          }
        })
      }
    },
    MuiTableCell: {
      styleOverrides: { head: { fontWeight: 600 } }
    }
  }
})
