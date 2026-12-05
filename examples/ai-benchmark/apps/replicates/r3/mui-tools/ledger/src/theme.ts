import { createTheme } from '@mui/material/styles'

// Same tokens as Fieldnote (comfortable density) so both products share one look.
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data' },
  focusVisible: true,
  spacing: 8,
  breakpoints: { values: { xs: 0, sm: 600, md: 768, lg: 1100, xl: 1536 } },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 700, fontSize: '1.75rem' },
    h6: { fontWeight: 600 }
  },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#1a56c4', contrastText: '#ffffff' },
        error: { main: '#b3261e', contrastText: '#ffffff' },
        warning: { main: '#8a4b00', contrastText: '#ffffff' },
        success: { main: '#1b6b34', contrastText: '#ffffff' },
        info: { main: '#0b5cab', contrastText: '#ffffff' },
        background: { default: '#f4f6fb', paper: '#ffffff' },
        text: { primary: '#14171f', secondary: '#4a4f5c' }
      }
    },
    dark: {
      palette: {
        primary: { main: '#9ec1ff', contrastText: '#0a2a5c' },
        error: { main: '#ffb4ab', contrastText: '#4a0003' },
        warning: { main: '#ffb86b', contrastText: '#3a1d00' },
        success: { main: '#7fd49a', contrastText: '#003919' },
        info: { main: '#8ec5ff', contrastText: '#00315c' },
        background: { default: '#0e1116', paper: '#171b22' },
        text: { primary: '#f1f3f8', secondary: '#b4bac8' }
      }
    }
  },
  components: {
    MuiCardContent: {
      styleOverrides: { root: { padding: 20, '&:last-child': { paddingBottom: 20 } } }
    },
    MuiTableCell: { styleOverrides: { root: { paddingTop: 14, paddingBottom: 14 } } },
    MuiAppBar: { defaultProps: { elevation: 0 } }
  }
})
