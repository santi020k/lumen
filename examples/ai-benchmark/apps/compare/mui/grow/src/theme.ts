import { createTheme } from '@mui/material/styles'
import type { Theme } from '@mui/material/styles'

export type Density = 'comfortable' | 'compact'

/**
 * Palette values are chosen so that text on surfaces, and white/dark text on
 * filled chips and buttons, meets WCAG 2.2 AA (4.5:1) in both color schemes.
 */
export function createAppTheme(density: Density): Theme {
  const compact = density === 'compact'
  const size = compact ? 'small' : 'medium'

  return createTheme({
    cssVariables: { colorSchemeSelector: 'class' },
    focusVisible: true,
    colorSchemes: {
      light: {
        palette: {
          primary: { main: '#00695c', contrastText: '#ffffff' },
          secondary: { main: '#5e35b1', contrastText: '#ffffff' },
          info: { main: '#0369a1', contrastText: '#ffffff' },
          success: { main: '#2e7d32', contrastText: '#ffffff' },
          warning: { main: '#b45309', contrastText: '#ffffff' },
          error: { main: '#c62828', contrastText: '#ffffff' },
          background: { default: '#f4f6f8', paper: '#ffffff' },
          text: { primary: '#1a2027', secondary: '#4b5563' },
          divider: 'rgba(15, 23, 42, 0.12)'
        }
      },
      dark: {
        palette: {
          primary: { main: '#4db6ac', contrastText: '#0b1f1c' },
          secondary: { main: '#b39ddb', contrastText: '#1a1033' },
          info: { main: '#7dd3fc', contrastText: '#082f49' },
          success: { main: '#81c784', contrastText: '#0b2410' },
          warning: { main: '#fbbf24', contrastText: '#2a1a00' },
          error: { main: '#f19999', contrastText: '#2d0707' },
          background: { default: '#0e1215', paper: '#161b20' },
          text: { primary: '#e8edf2', secondary: '#b3bdc7' },
          divider: 'rgba(226, 232, 240, 0.14)'
        }
      }
    },
    spacing: compact ? 6 : 8,
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif',
      h1: { fontSize: '1.75rem', fontWeight: 600, letterSpacing: '-0.01em' },
      h2: { fontSize: '1.25rem', fontWeight: 600 },
      h3: { fontSize: '1rem', fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 }
    },
    components: {
      MuiButton: { defaultProps: { size, disableElevation: true } },
      MuiTextField: { defaultProps: { size, fullWidth: true } },
      MuiFormControl: { defaultProps: { size } },
      MuiTable: { defaultProps: { size } },
      MuiList: { defaultProps: { dense: compact } },
      MuiMenuItem: { defaultProps: { dense: compact } },
      MuiToolbar: { defaultProps: { variant: compact ? 'dense' : 'regular' } },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider })
        }
      },
      MuiCard: { defaultProps: { variant: 'outlined' } },
      // Field borders need 3:1 against the surface (WCAG 1.4.11 non-text contrast).
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            '&:not(.Mui-focused):not(.Mui-error) .MuiOutlinedInput-notchedOutline': {
              borderColor: 'rgba(0, 0, 0, 0.45)',
              ...theme.applyStyles('dark', { borderColor: 'rgba(255, 255, 255, 0.42)' })
            },
            '&:not(.Mui-focused):not(.Mui-error):hover .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.vars.palette.text.primary
            }
          })
        }
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiLinearProgress: {
        styleOverrides: { root: { height: 8, borderRadius: 4 }, bar: { borderRadius: 4 } }
      },
      MuiTableCell: {
        styleOverrides: { head: ({ theme }) => ({ fontWeight: 600, color: theme.vars.palette.text.secondary }) }
      },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } }
    }
  })
}
