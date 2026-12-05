import { useState } from 'react'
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
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './styles.css'
import { invoices as seedInvoices } from './data'
import type { Invoice } from './data'
import type { InvoiceValues } from './components/InvoiceFormModal'
import { todayIso } from './format'
import { MoonIcon, SunIcon } from './icons'
import { Invoices } from './pages/Invoices'
import { theme } from './theme'

function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light')
  const next = computed === 'dark' ? 'light' : 'dark'
  return (
    <ActionIcon variant="default" size="lg" aria-label={`Switch to ${next} theme`} onClick={() => setColorScheme(next)}>
      {computed === 'dark' ? <SunIcon /> : <MoonIcon />}
    </ActionIcon>
  )
}

function nextNumber(items: Invoice[]): string {
  const highest = items.reduce((max, i) => Math.max(max, Number(i.number.replace(/\D/g, '')) || 0), 1000)
  return `INV-${highest + 1}`
}

function Shell() {
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices)

  const create = (values: InvoiceValues): Invoice => {
    const invoice: Invoice = {
      ...values,
      id: crypto.randomUUID(),
      number: nextNumber(invoices),
      issuedOn: todayIso()
    }
    setInvoices((current) => [invoice, ...current])
    return invoice
  }

  return (
    <AppShell header={{ height: 64 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Text component="span" fw={800} size="xl" c="var(--mantine-color-bright)">
            Ledger
          </Text>
          <ThemeToggle />
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Container size="lg" px={0} py="md">
          <Invoices invoices={invoices} onCreate={create} />
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}

export function App() {
  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <Notifications position="bottom-right" />
      <Shell />
    </MantineProvider>
  )
}
