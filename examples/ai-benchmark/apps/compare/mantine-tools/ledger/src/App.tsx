import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { AppLayout } from './components/AppLayout/AppLayout'
import { InvoicesPage } from './pages/Invoices/InvoicesPage'
import { cssVariablesResolver, memoryColorSchemeManager, theme } from './theme/theme'

const colorSchemeManager = memoryColorSchemeManager()

export function App() {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      colorSchemeManager={colorSchemeManager}
      defaultColorScheme="auto"
    >
      <Notifications />
      <AppLayout>
        <InvoicesPage />
      </AppLayout>
    </MantineProvider>
  )
}
