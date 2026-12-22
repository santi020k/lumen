import {
  LumenButton,
  LumenCard,
  LumenChip,
  LumenFieldGroup,
  LumenLineChart,
  LumenProgress,
  LumenSectionHeader,
  LumenSegmentedControl,
  LumenSurface,
  LumenText,
  LumenTextField,
  LumenToast,
  LumenToggle,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ReactElement, type ReactNode, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'

import { componentNames, playgroundGeneration } from './playground-model'
import type { PlaygroundColorScheme, ThemePreset } from './playground-theme'
import { ScreenHeader, StatGroup } from './playground-ui'
import { ThemeSwatchPicker } from './ThemeSwatchPicker'

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  content: {
    alignSelf: 'center',
    gap: 28,
    maxWidth: 640,
    padding: 16,
    paddingBottom: 24,
    width: '100%'
  },
  progressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  screen: {
    flex: 1,
    minHeight: '100%'
  },
  section: {
    gap: 12
  }
})

const ShowcaseSection = ({
  children,
  subtitle,
  title
}: {
  children: ReactNode
  subtitle: string
  title: string
}): ReactElement => (
  <View style={styles.section}>
    <LumenSectionHeader subtitle={subtitle} title={title} />
    {children}
  </View>
)

const isScheme = (value: string): value is PlaygroundColorScheme => value === 'dark' || value === 'light'

export interface EmbeddedShowcaseProps {
  onBrowseAll: () => void
  onSchemeChange: (scheme: PlaygroundColorScheme) => void
  onThemePresetChange: (preset: ThemePreset) => void
  themePreset: ThemePreset
}

/** The curated first view of the documentation embed: themes first, then a few composed tasks. */
export const EmbeddedShowcase = ({
  onBrowseAll,
  onSchemeChange,
  onThemePresetChange,
  themePreset
}: EmbeddedShowcaseProps): ReactElement => {
  const theme = useLumenTheme()
  const [team, setTeam] = useState<'design' | 'engineering' | 'support'>('design')
  const [workspace, setWorkspace] = useState('Northwind')
  const [density, setDensity] = useState('comfortable')
  const [notifications, setNotifications] = useState(true)
  const [saved, setSaved] = useState(false)

  return (
    <LumenSurface padding="none" radius="none" style={styles.screen} tone="canvas">
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        testID="component-showcase"
      >
        <ScreenHeader
          description="Real components with live state. Pick a theme to restyle every one of them."
          title={`${playgroundGeneration} in React Native`}
        />

        <View style={styles.section}>
          <ThemeSwatchPicker
            layout="row"
            onValueChange={onThemePresetChange}
            scheme={theme.scheme}
            value={themePreset}
          />
          <LumenSegmentedControl
            label="Color scheme"
            onValueChange={value => {
              if (isScheme(value)) onSchemeChange(value)
            }}
            options={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' }
            ]}
            showLabel={false}
            value={theme.scheme}
          />
        </View>

        <ShowcaseSection subtitle="One dominant action, quiet alternatives, and selectable chips." title="Actions">
          <View style={styles.actions}>
            <LumenButton>Publish</LumenButton>
            <LumenButton intent="secondary">Preview</LumenButton>
            <LumenButton intent="quiet">Cancel</LumenButton>
          </View>
          <View style={styles.actions}>
            {(['design', 'engineering', 'support'] as const).map(value => (
              <LumenChip
                key={value}
                label={value.charAt(0).toUpperCase() + value.slice(1)}
                onPress={() => {
                  setTeam(value)
                }}
                selected={team === value}
              />
            ))}
          </View>
        </ShowcaseSection>

        <ShowcaseSection subtitle="Labelled fields, a choice, a switch, and saved feedback." title="Workspace settings">
          <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
            <LumenFieldGroup label="Workspace name">
              <LumenTextField
                accessibilityLabel="Workspace name"
                onChangeText={value => {
                  setWorkspace(value)

                  setSaved(false)
                }}
                value={workspace}
              />
            </LumenFieldGroup>
            <LumenSegmentedControl
              label="Density"
              onValueChange={value => {
                setDensity(value)

                setSaved(false)
              }}
              options={[
                { label: 'Compact', value: 'compact' },
                { label: 'Comfortable', value: 'comfortable' }
              ]}
              value={density}
            />
            <LumenToggle
              description="Example state only."
              label="Weekly summary"
              onValueChange={value => {
                setNotifications(value)

                setSaved(false)
              }}
              value={notifications}
            />
            <LumenButton
              disabled={workspace.trim().length === 0}
              onPress={() => {
                setSaved(true)
              }}
            >
              Save changes
            </LumenButton>
            {saved ? (
              <LumenToast
                description={`${workspace.trim()} uses ${density} density.`}
                onDismiss={() => {
                  setSaved(false)
                }}
                title="Settings saved"
                variant="success"
              />
            ) : null}
          </LumenCard>
        </ShowcaseSection>

        <ShowcaseSection subtitle="Stat tiles above a chart with a readable summary." title="Data">
          <StatGroup
            items={[
              { label: 'Active projects', value: '1,284' },
              { label: 'Weekly growth', value: '+12%' },
              { label: 'Median build', value: '48 s' }
            ]}
          />
          <LumenLineChart
            area
            heading="Weekly adoption"
            label="Weekly adoption chart"
            series={[
              {
                data: [
                  { x: 'Mon', y: 18 },
                  { x: 'Tue', y: 26 },
                  { x: 'Wed', y: 31 },
                  { x: 'Thu', y: 41 },
                  { x: 'Fri', y: 53 }
                ],
                id: 'adoption',
                label: 'Projects'
              }
            ]}
          />
          <View style={styles.progressLabel}>
            <LumenText variant="label">Documentation coverage</LumenText>
            <LumenText tone="muted">86%</LumenText>
          </View>
          <LumenProgress label="Documentation coverage" value={86} />
        </ShowcaseSection>

        <LumenButton intent="secondary" onPress={onBrowseAll}>
          {`Browse all ${componentNames.length} components`}
        </LumenButton>
      </ScrollView>
    </LumenSurface>
  )
}
