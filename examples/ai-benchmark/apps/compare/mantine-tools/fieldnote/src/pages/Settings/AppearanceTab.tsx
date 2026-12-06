import { Radio, SimpleGrid, Stack, isMantineColorScheme, useMantineColorScheme } from '@mantine/core'
import type { Density } from '../../types'
import { SectionTitle } from './SectionTitle'
import classes from './Settings.module.css'

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', description: 'Dark text on a white page.' },
  { value: 'dark', label: 'Dark', description: 'Light text on a dark page.' },
  { value: 'auto', label: 'System', description: 'Follow your device setting.' }
]

const DENSITY_OPTIONS: { value: Density; label: string; description: string }[] = [
  { value: 'comfortable', label: 'Comfortable', description: 'More room between content.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

interface AppearanceTabProps {
  density: Density
  onDensityChange: (density: Density) => void
}

export function AppearanceTab({ density, onDensityChange }: AppearanceTabProps) {
  const { colorScheme, setColorScheme } = useMantineColorScheme()

  return (
    <Stack gap="lg" component="section" aria-labelledby="appearance-heading">
      <SectionTitle
        id="appearance-heading"
        title="Appearance"
        description="Changes apply right away to this session."
      />
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl" className={classes.row}>
        <Radio.Group
          label="Theme"
          value={colorScheme}
          onChange={(value) => {
            if (isMantineColorScheme(value)) setColorScheme(value)
          }}
        >
          <Stack gap="sm" mt="xs">
            {THEME_OPTIONS.map((option) => (
              <Radio key={option.value} value={option.value} label={option.label} description={option.description} />
            ))}
          </Stack>
        </Radio.Group>
        <Radio.Group
          label="Density"
          value={density}
          onChange={(value) => {
            const match = DENSITY_OPTIONS.find((option) => option.value === value)
            if (match) onDensityChange(match.value)
          }}
        >
          <Stack gap="sm" mt="xs">
            {DENSITY_OPTIONS.map((option) => (
              <Radio key={option.value} value={option.value} label={option.label} description={option.description} />
            ))}
          </Stack>
        </Radio.Group>
      </SimpleGrid>
    </Stack>
  )
}
