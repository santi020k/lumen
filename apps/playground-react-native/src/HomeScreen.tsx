import {
  LumenBadge,
  LumenButton,
  LumenCard,
  LumenCheckbox,
  LumenFieldGroup,
  LumenIcon,
  type LumenIconGraphic,
  LumenLink,
  LumenProgress,
  LumenSectionHeader,
  LumenSettingsGroup,
  LumenSettingsRow,
  LumenSurface,
  LumenText,
  LumenTextField,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenBellIconGraphic } from '@santi020k/lumen-react-native/icons/bell'
import { LumenBotMessageSquareIconGraphic } from '@santi020k/lumen-react-native/icons/bot-message-square'
import { LumenChartColumnIconGraphic } from '@santi020k/lumen-react-native/icons/chart-column'
import { LumenCompassIconGraphic } from '@santi020k/lumen-react-native/icons/compass'
import { LumenMousePointerClickIconGraphic } from '@santi020k/lumen-react-native/icons/mouse-pointer-click'
import { LumenPaletteIconGraphic } from '@santi020k/lumen-react-native/icons/palette'
import { LumenTextCursorInputIconGraphic } from '@santi020k/lumen-react-native/icons/text-cursor-input'
import { type ReactElement, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'

import {
  type ComponentCategory,
  componentCategories,
  componentNames,
  type ExamplePattern,
  playgroundGeneration
} from './playground-model'
import { type PlaygroundColorScheme, type ThemePreset, themePresetOptions } from './playground-theme'
import { AppBar, IconTile, ScreenHeader } from './playground-ui'
import { useWideLayout } from './playground-ui.internal'
import { ThemeSwatchPicker } from './ThemeSwatchPicker'

const playgroundPackageName = '@santi020k/lumen-react-native'

export interface ExamplePatternOption {
  description: string
  icon: LumenIconGraphic
  label: string
  value: ExamplePattern
}

const categoryIcons: Record<ComponentCategory, LumenIconGraphic> = {
  actions: LumenMousePointerClickIconGraphic,
  ai: LumenBotMessageSquareIconGraphic,
  data: LumenChartColumnIconGraphic,
  feedback: LumenBellIconGraphic,
  forms: LumenTextCursorInputIconGraphic,
  foundations: LumenPaletteIconGraphic,
  navigation: LumenCompassIconGraphic
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  categoryTile: {
    flexGrow: 1,
    gap: 10
  },
  column: {
    flex: 1,
    gap: 16,
    minWidth: 0
  },
  columns: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 32
  },
  content: {
    alignSelf: 'center',
    gap: 32,
    maxWidth: 680,
    paddingBottom: 40,
    paddingHorizontal: 20,
    paddingTop: 12,
    width: '100%'
  },
  contentWide: {
    maxWidth: 1080,
    paddingHorizontal: 40,
    paddingTop: 24
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    justifyContent: 'center'
  },
  footerLink: {
    paddingHorizontal: 4
  },
  hero: {
    gap: 16,
    paddingTop: 8
  },
  heroWide: {
    flex: 1,
    minWidth: 0
  },
  introduction: {
    gap: 32
  },
  introductionWide: {
    alignItems: 'center',
    flexDirection: 'row'
  },
  previewWide: {
    flexBasis: 400,
    flexGrow: 1,
    flexShrink: 1,
    maxWidth: 440,
    minWidth: 0
  },
  screen: {
    flex: 1,
    minHeight: '100%'
  },
  section: {
    gap: 16
  },
  previewHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between'
  }
})

/** A small working composition, so the first screen demonstrates the current theme in context. */
const ProjectPreview = ({ onOpenExample }: { onOpenExample: () => void }): ReactElement => {
  const theme = useLumenTheme()
  const [projectName, setProjectName] = useState('My next project')
  const [reviewed, setReviewed] = useState(false)
  const named = projectName.trim().length > 0
  const completedSteps = Number(named) + Number(reviewed)
  const ready = completedSteps === 2

  return (
    <LumenCard padding="lg" style={{ gap: theme.spacing.lg }} testID="home-project-preview">
      <View style={styles.previewHeading}>
        <LumenText accessibilityRole="header" variant="label">
          Project preview
        </LumenText>
        <LumenBadge tone={ready ? 'success' : 'accent'}>{ready ? 'Ready' : 'In progress'}</LumenBadge>
      </View>
      <LumenFieldGroup errorMessage={named ? undefined : 'Give your project a name.'} label="Project name">
        <LumenTextField onChangeText={setProjectName} value={projectName} />
      </LumenFieldGroup>
      <LumenCheckbox checked={reviewed} label="Review the details" onCheckedChange={setReviewed} />
      <View style={{ gap: theme.spacing.sm }}>
        <View style={styles.previewHeading}>
          <LumenText tone="soft" variant="caption">
            Project readiness
          </LumenText>
          <LumenText accessibilityLiveRegion="polite" variant="caption">
            {completedSteps} of 2 steps
          </LumenText>
        </View>
        <LumenProgress label="Project readiness" max={2} value={completedSteps} />
      </View>
      <LumenButton intent="secondary" onPress={onOpenExample}>
        Open example
      </LumenButton>
    </LumenCard>
  )
}

interface CategoryTileProps {
  category: (typeof componentCategories)[number]
  onPress: () => void
  wide: boolean
}

const CategoryTile = ({ category, onPress, wide }: CategoryTileProps): ReactElement => {
  const theme = useLumenTheme()
  const count = category.names.length

  return (
    <LumenCard
      accessibilityHint={category.description}
      accessibilityLabel={`${category.label}, ${count} components`}
      onPress={onPress}
      padding="lg"
      style={[styles.categoryTile, { flexBasis: wide ? '30%' : '45%' }]}
      variant="muted"
    >
      <LumenIcon color={theme.colors.brand} decorative icon={categoryIcons[category.value]} size="md" />
      <View>
        <LumenText variant="label">{category.label}</LumenText>
        <LumenText tone="muted" variant="caption">
          {count} components
        </LumenText>
      </View>
    </LumenCard>
  )
}

export interface HomeScreenProps {
  examples: readonly ExamplePatternOption[]
  onBrowse: (category?: ComponentCategory) => void
  onOpenExample: (pattern?: ExamplePattern) => void
  onOpenSettings: () => void
  onThemePresetChange: (preset: ThemePreset) => void
  scheme: PlaygroundColorScheme
  themePreset: ThemePreset
}

export const HomeScreen = ({
  examples,
  onBrowse,
  onOpenExample,
  onOpenSettings,
  onThemePresetChange,
  scheme,
  themePreset
}: HomeScreenProps): ReactElement => {
  const wide = useWideLayout()

  const categories = (
    <View style={styles.section}>
      <LumenSectionHeader title="Browse by category" />
      <View style={styles.categoryGrid}>
        {componentCategories.map(category => (
          <CategoryTile
            category={category}
            key={category.value}
            onPress={() => {
              onBrowse(category.value)
            }}
            wide={wide}
          />
        ))}
      </View>
    </View>
  )

  const productExamples = (
    <View style={styles.section}>
      <LumenSectionHeader title="Product examples" />
      <LumenSettingsGroup>
        {examples.map(example => (
          <LumenSettingsRow
            accessibilityHint={example.description}
            accessibilityLabel={example.label}
            description={example.description}
            graphic={<IconTile icon={example.icon} />}
            key={example.value}
            onPress={() => {
              onOpenExample(example.value)
            }}
            title={example.label}
          />
        ))}
      </LumenSettingsGroup>
    </View>
  )

  return (
    <LumenSurface padding="none" radius="none" style={styles.screen} tone="canvas">
      <ScrollView
        contentContainerStyle={[styles.content, wide && styles.contentWide]}
        keyboardShouldPersistTaps="handled"
        testID="home-screen"
      >
        <AppBar trailing={<LumenBadge>{playgroundGeneration}</LumenBadge>} />

        <View style={[styles.introduction, wide && styles.introductionWide]} testID="home-introduction">
          <View style={[styles.hero, wide && styles.heroWide]}>
            <ScreenHeader description="Native components. Your next idea." size="display" title="Explore Lumen" />
            <LumenText tone="muted" variant="caption">
              React Native · {componentNames.length} components · {themePresetOptions.length} themes
            </LumenText>
            <View style={styles.actions}>
              <LumenButton
                onPress={() => {
                  onBrowse()
                }}
              >
                Browse components
              </LumenButton>
              <LumenButton
                intent="secondary"
                onPress={() => {
                  onOpenExample()
                }}
              >
                Open examples
              </LumenButton>
            </View>
          </View>

          <View style={wide && styles.previewWide}>
            <ProjectPreview
              onOpenExample={() => {
                onOpenExample('release')
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <LumenSectionHeader
            actions={
              <LumenButton intent="quiet" onPress={onOpenSettings} size="sm">
                Appearance
              </LumenButton>
            }
            subtitle="Tap a theme to restyle the whole playground."
            title="Try a theme"
          />
          <ThemeSwatchPicker layout="row" onValueChange={onThemePresetChange} scheme={scheme} value={themePreset} />
        </View>

        {wide ? (
          <View style={styles.columns}>
            <View style={styles.column}>{categories}</View>
            <View style={styles.column}>{productExamples}</View>
          </View>
        ) : (
          <>
            {categories}
            {productExamples}
          </>
        )}

        <View style={styles.footer}>
          <LumenText tone="muted" variant="caption">
            Built with {playgroundPackageName} by
          </LumenText>
          <LumenLink accessibilityHint="Opens santi020k.com" href="https://santi020k.com" style={styles.footerLink}>
            <LumenText variant="caption">santi020k</LumenText>
          </LumenLink>
        </View>
      </ScrollView>
    </LumenSurface>
  )
}
