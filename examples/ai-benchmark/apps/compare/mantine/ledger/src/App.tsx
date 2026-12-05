import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { Shell } from './components/Shell/Shell'
import { createMemoryColorSchemeManager, cssVariablesResolver, theme } from './theme/theme'

const colorSchemeManager = createMemoryColorSchemeManager()

export function App() {
  return (
    <MantineProvider
      theme={theme}
      defaultColorScheme="auto"
      colorSchemeManager={colorSchemeManager}
      cssVariablesResolver={cssVariablesResolver}
    >
      <Notifications position="top-right" />
      <Shell />
    </MantineProvider>
  )
}
