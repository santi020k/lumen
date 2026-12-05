import { createTheme, Drawer, Modal } from '@mantine/core'

export const theme = createTheme({
  primaryColor: 'indigo',
  primaryShade: { light: 7, dark: 7 },
  autoContrast: true,
  defaultRadius: 'md',
  headings: { fontWeight: '700' },
  components: {
    Modal: Modal.extend({ styles: { title: { fontWeight: 700 } } }),
    Drawer: Drawer.extend({ styles: { title: { fontWeight: 700 } } })
  }
})
