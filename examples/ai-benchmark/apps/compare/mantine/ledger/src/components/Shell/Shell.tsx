import { ActionIcon, AppShell, Group, Text, ThemeIcon, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { InvoicesPage } from '../../pages/Invoices/InvoicesPage'
import { IconMoon, IconReceipt, IconSun } from '../icons'
import classes from './Shell.module.css'

function ColorSchemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light', { getInitialValueInEffect: false })
  const next = computed === 'dark' ? 'light' : 'dark'

  return (
    <ActionIcon
      variant="default"
      size="lg"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => setColorScheme(next)}
    >
      {computed === 'dark' ? <IconSun /> : <IconMoon />}
    </ActionIcon>
  )
}

function Brand() {
  return (
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon aria-hidden="true">
        <IconReceipt size={16} />
      </ThemeIcon>
      <Text component="span" fw={700} size="lg" c="var(--mantine-color-bright)">
        Ledger
      </Text>
    </Group>
  )
}

export function Shell() {
  return (
    <AppShell header={{ height: 60 }} padding={{ base: 'md', sm: 'xl' }}>
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Brand />
          <ColorSchemeToggle />
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <div className={classes.content}>
          <InvoicesPage />
        </div>
      </AppShell.Main>
    </AppShell>
  )
}
