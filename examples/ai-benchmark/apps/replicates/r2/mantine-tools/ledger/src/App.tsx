import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import { useEffect, useState } from 'react'
import {
  ActionIcon,
  AppShell,
  Container,
  Group,
  MantineProvider,
  Text,
  useComputedColorScheme,
  useMantineColorScheme
} from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { invoices as seedInvoices } from './data'
import type { Invoice } from './data'
import { Invoices } from './Invoices'
import { MoonIcon, SunIcon } from './icons'
import { cssVariablesResolver, theme } from './theme'

function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light', { getInitialValueInEffect: true })
  const next = computed === 'dark' ? 'light' : 'dark'

  return (
    <ActionIcon variant="default" size="lg" aria-label={`Switch to ${next} theme`} onClick={() => setColorScheme(next)}>
      {computed === 'dark' ? <SunIcon /> : <MoonIcon />}
    </ActionIcon>
  )
}

function Shell() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map(invoice => ({ ...invoice })))

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Text component="span" fw={700} fz="xl" c="var(--mantine-color-bright)">
              Ledger
            </Text>
            <ThemeToggle />
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Container size="lg" px={0}>
          <Invoices invoices={invoices} onChange={setInvoices} />
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}

export function App() {
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      <Notifications position="bottom-right" />
      <Shell />
    </MantineProvider>
  )
}
