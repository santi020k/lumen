import {
  LumenBadge,
  LumenButton,
  LumenCard,
  LumenCheckbox,
  LumenChip,
  LumenDotField,
  LumenDotShape,
  LumenDotStatus,
  LumenEntrance,
  LumenFieldGroup,
  LumenIcon,
  type LumenIconGraphic,
  LumenImage,
  LumenLink,
  LumenProgress,
  LumenSectionHeader,
  LumenSettingsGroup,
  LumenSettingsRow,
  LumenSparkline,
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
import { LumenSparklesIconGraphic } from '@santi020k/lumen-react-native/icons/sparkles'
import { LumenTextCursorInputIconGraphic } from '@santi020k/lumen-react-native/icons/text-cursor-input'
import { type ComponentRef, type ReactElement, type ReactNode, useEffect, useRef } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'

import { useDemoArt } from './demo-art'
import {
  type ComponentCategory,
  componentCategories,
  componentNames,
  type ExamplePattern,
  playgroundGeneration
} from './playground-model'
import { type PlaygroundColorScheme, type ThemePreset, themePresetOptions } from './playground-theme'
import { AppBar, IconTile } from './playground-ui'
import {
  focusPlaygroundControl,
  headingTextStyle,
  usePlaygroundContentWidth,
  useWideLayout
} from './playground-ui.internal'
import { formatStudioCopy, type StudioCopy } from './studio-copy'
import { studioIcons } from './studio-icons'
import {
  getRecentShortcuts,
  newInReleaseComponents,
  type StudioPage,
  studioPages,
  studioReleaseMark
} from './studio-model'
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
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
    gap: 28,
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
    paddingTop: 4
  },
  heroContent: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 4
  },
  heroField: {
    minHeight: 244,
    overflow: 'hidden'
  },
  heroWide: {
    flex: 1,
    minWidth: 0
  },
  introduction: {
    gap: 28
  },
  introductionWide: {
    alignItems: 'center',
    flexDirection: 'row'
  },
  previewHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between'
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
  shortcutGroup: {
    gap: 8
  },
  studioCard: {
    flexGrow: 1,
    gap: 12,
    minWidth: 0
  },
  studioCardHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10
  },
  studioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  studioPreview: {
    alignItems: 'center',
    height: 64,
    justifyContent: 'center',
    overflow: 'hidden'
  },
  swatch: {
    height: 28,
    width: 28
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6
  }
})

/** The release hero: the product name over an accent dot field that ripples where it is tapped. */
const HeroField = ({ copy, reduceMotion }: { copy: StudioCopy; reduceMotion: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const version = formatStudioCopy(copy.home.releaseMark, { version: studioReleaseMark })

  return (
    <LumenDotField
      calm
      density="high"
      style={[
        styles.heroField,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.lg,
          borderWidth: 1
        }
      ]}
      testID="home-hero"
      tone="accent"
    >
      <View style={styles.heroContent}>
        <LumenDotShape label={version} size={30} text={studioReleaseMark} tone="brand" />
        <LumenText accessibilityRole="header" style={headingTextStyle(theme, 52)} variant="title">
          Lumen
        </LumenText>

        <LumenText style={{ textAlign: 'center' }} tone="muted" variant="caption">
          {reduceMotion ? copy.home.tagline : copy.home.heroHint}
        </LumenText>
      </View>
    </LumenDotField>
  )
}

/** A small working composition, so the first screen demonstrates the current theme in context. */
interface ProjectProps {
  copy: StudioCopy
  draft: { name: string; reviewed: boolean }
  onDraftChange: (draft: ProjectProps['draft']) => void
}

const ProjectPreview = ({
  copy,
  draft,
  onDraftChange,
  onOpenExample
}: ProjectProps & { onOpenExample: () => void }): ReactElement => {
  const theme = useLumenTheme()
  const { name: projectName, reviewed } = draft
  const named = projectName.trim().length > 0
  const completedSteps = Number(named) + Number(reviewed)
  const ready = completedSteps === 2

  return (
    <LumenCard padding="lg" style={{ gap: theme.spacing.lg }} testID="home-project-preview">
      <View style={styles.previewHeading}>
        <LumenText accessibilityRole="header" variant="label">
          {copy.preview.heading}
        </LumenText>
        <LumenBadge tone={ready ? 'success' : 'accent'}>
          {ready ? copy.preview.ready : copy.preview.inProgress}
        </LumenBadge>
      </View>
      <LumenFieldGroup errorMessage={named ? undefined : copy.preview.nameError} label={copy.preview.nameLabel}>
        <LumenTextField
          onChangeText={name => {
            onDraftChange({ ...draft, name })
          }}
          value={projectName}
        />
      </LumenFieldGroup>
      <LumenCheckbox
        checked={reviewed}
        label={copy.preview.review}
        onCheckedChange={checked => {
          onDraftChange({ ...draft, reviewed: checked })
        }}
      />
      <View style={{ gap: theme.spacing.sm }}>
        <View style={styles.previewHeading}>
          <LumenText tone="soft" variant="caption">
            {copy.preview.progress}
          </LumenText>
          <LumenText accessibilityLiveRegion="polite" variant="caption">
            {formatStudioCopy(copy.preview.steps, { count: completedSteps })}
          </LumenText>
        </View>
        <LumenProgress label={copy.preview.progress} max={2} segments={2} value={completedSteps} />
      </View>
      <LumenButton intent="secondary" onPress={onOpenExample}>
        {copy.preview.open}
      </LumenButton>
    </LumenCard>
  )
}

/** A quiet live glimpse of each studio; the card itself is the one control screen readers meet. */
const StudioGlimpse = ({ copy, page }: { copy: StudioCopy; page: StudioPage }): ReactElement => {
  const theme = useLumenTheme()
  const art = useDemoArt()

  const swatches = [
    ['brand', theme.colors.brand],
    ['accent', theme.colors.accent],
    ['ink', theme.colors.ink],
    ['surface-muted', theme.colors.surfaceMuted]
  ] as const

  const glimpses: Record<StudioPage, () => ReactNode> = {
    appearance: () => (
      <View style={styles.swatchRow}>
        {swatches.map(([role, color]) => (
          <View
            key={role}
            style={[
              styles.swatch,
              { backgroundColor: color, borderColor: theme.colors.line, borderRadius: theme.radii.full, borderWidth: 1 }
            ]}
          />
        ))}
      </View>
    ),
    data: () => <LumenSparkline area label={copy.data.trend} values={[18, 26, 22, 34, 31, 42, 48]} />,
    dots: () => <LumenDotStatus pattern="ripple" status="pending" />,
    motion: () => (
      <View style={styles.swatchRow}>
        {[16, 24, 32, 40].map((size, index) => (
          <LumenEntrance index={index} key={size} stagger={95} variant="pop" style={{ justifyContent: 'center' }}>
            <View
              style={{
                backgroundColor: theme.colors.accent,
                borderRadius: theme.radii.full,
                height: size,
                width: size / 2,
                opacity: (index + 1) / 4,
                transform: [{ rotate: '28deg' }]
              }}
            />
          </LumenEntrance>
        ))}
      </View>
    ),
    photos: () => (
      <LumenImage
        accessibilityIgnoresInvertColors
        decorative
        radius="sm"
        source={art.landscape}
        style={{ aspectRatio: 16 / 9, height: 64 }}
      />
    )
  }

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.studioPreview}>
      {glimpses[page]()}
    </View>
  )
}

interface StudioCardProps {
  restoreFocus: boolean
  copy: StudioCopy
  onPress: () => void
  page: StudioPage
  single: boolean
  wide: boolean
}

const StudioCard = ({ restoreFocus, copy, onPress, page, single, wide }: StudioCardProps): ReactElement => {
  const theme = useLumenTheme()
  const studio = copy.studios[page]
  const columnBasis = wide ? '30%' : '45%'
  const card = useRef<ComponentRef<typeof View>>(null)
  useEffect(() => {
    if (!restoreFocus) return
    const frame = requestAnimationFrame(() => {
      focusPlaygroundControl(card.current)
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [restoreFocus])

  return (
    <LumenCard
      ref={card}
      accessibilityHint={studio.summary}
      accessibilityLabel={studio.title}
      onPress={onPress}
      padding="lg"
      style={[styles.studioCard, { flexBasis: single ? '100%' : columnBasis }]}
      testID={`home-studio-${page}`}
    >
      <StudioGlimpse copy={copy} page={page} />
      <View style={styles.studioCardHeading}>
        <LumenIcon color={theme.colors.brand} decorative icon={studioIcons[page]} size="sm" />
        <LumenText style={{ flexShrink: 1 }} variant="label">
          {studio.title}
        </LumenText>
      </View>
      <LumenText tone="muted" variant="caption">
        {studio.summary}
      </LumenText>
    </LumenCard>
  )
}

interface CategoryTileProps {
  category: (typeof componentCategories)[number]
  copy: StudioCopy
  onPress: () => void
  wide: boolean
}

const CategoryTile = ({ category, copy, onPress, wide }: CategoryTileProps): ReactElement => {
  const theme = useLumenTheme()
  const count = formatStudioCopy(copy.home.categoryCount, { count: category.names.length })

  return (
    <LumenCard
      accessibilityHint={category.description}
      accessibilityLabel={`${category.label}, ${count}`}
      onPress={onPress}
      padding="lg"
      style={[styles.categoryTile, { flexBasis: wide ? '30%' : '45%' }]}
      variant="muted"
    >
      <LumenIcon color={theme.colors.brand} decorative icon={categoryIcons[category.value]} size="md" />
      <View>
        <LumenText variant="label">{category.label}</LumenText>
        <LumenText tone="muted" variant="caption">
          {count}
        </LumenText>
      </View>
    </LumenCard>
  )
}

const ShortcutChips = ({
  label,
  names,
  onOpen
}: {
  label: string
  names: readonly string[]
  onOpen: (name: string) => void
}): ReactElement | null =>
  names.length === 0 ? null : (
    <View style={styles.shortcutGroup}>
      <LumenText tone="soft" variant="caption">
        {label}
      </LumenText>
      <View style={styles.chipRow}>
        {names.map(name => (
          <LumenChip
            key={name}
            label={name}
            onPress={() => {
              onOpen(name)
            }}
          />
        ))}
      </View>
    </View>
  )

export interface HomeScreenProps extends ProjectProps {
  reduceMotion: boolean
  returnPage: StudioPage | undefined
  examples: readonly ExamplePatternOption[]
  favorites: readonly string[]
  onBrowse: (category?: ComponentCategory) => void
  onOpenComponent: (name: string) => void
  onOpenExample: (pattern?: ExamplePattern) => void
  onOpenSettings: () => void
  onOpenStudio: (page: StudioPage) => void
  onThemePresetChange: (preset: ThemePreset) => void
  recent: readonly string[]
  scheme: PlaygroundColorScheme
  themePreset: ThemePreset
}

export const HomeScreen = ({
  copy,
  draft,
  onDraftChange,
  returnPage,
  reduceMotion,
  examples,
  favorites,
  onBrowse,
  onOpenComponent,
  onOpenExample,
  onOpenSettings,
  onOpenStudio,
  onThemePresetChange,
  recent,
  scheme,
  themePreset
}: HomeScreenProps): ReactElement => {
  const theme = useLumenTheme()
  const wide = useWideLayout()
  const contentWidth = usePlaygroundContentWidth()
  const { fontScale } = useWindowDimensions()
  // Large text or a very narrow phone stacks the studio cards so their copy never squeezes.
  const singleStudioColumn = !wide && (contentWidth < 360 || fontScale >= 1.35)
  const recentShortcuts = getRecentShortcuts(recent, favorites)

  const categories = (
    <View style={styles.section}>
      <LumenSectionHeader title={copy.home.categories} />
      <View style={styles.categoryGrid}>
        {componentCategories.map(category => (
          <CategoryTile
            category={category}
            copy={copy}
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
      <LumenSectionHeader title={copy.home.productExamples} />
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

  const newIn = (
    <View style={styles.section} testID="home-new-in">
      <LumenSectionHeader
        subtitle={copy.newIn.subtitle}
        title={formatStudioCopy(copy.newIn.title, { version: studioReleaseMark })}
      />
      <LumenSettingsGroup>
        {newInReleaseComponents.map(name => (
          <LumenSettingsRow
            accessibilityHint={copy.newIn.items[name]}
            accessibilityLabel={name}
            description={copy.newIn.items[name]}
            graphic={<IconTile icon={LumenSparklesIconGraphic} />}
            key={name}
            onPress={() => {
              onOpenComponent(name)
            }}
            title={name}
          />
        ))}
      </LumenSettingsGroup>
    </View>
  )

  const shortcuts = (
    <View style={styles.section} testID="home-shortcuts">
      <LumenSectionHeader subtitle={copy.home.shortcutsSubtitle} title={copy.home.shortcuts} />
      {favorites.length === 0 && recentShortcuts.length === 0 ? (
        <LumenText tone="muted" variant="caption">
          {copy.home.shortcutsEmpty}
        </LumenText>
      ) : (
        <>
          <ShortcutChips label={copy.home.favorites} names={favorites} onOpen={onOpenComponent} />
          <ShortcutChips label={copy.home.recent} names={recentShortcuts} onOpen={onOpenComponent} />
        </>
      )}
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
            <HeroField copy={copy} reduceMotion={reduceMotion} />
          </View>
          <View style={[styles.hero, wide && styles.previewWide]}>
            {wide && (
              <LumenText style={headingTextStyle(theme, 34)} variant="title">
                {copy.home.tagline}
              </LumenText>
            )}
            <LumenText tone="muted" variant="caption">
              React Native · {formatStudioCopy(copy.home.categoryCount, { count: componentNames.length })} ·{' '}
              {formatStudioCopy(copy.home.themeCount, { count: themePresetOptions.length })}
            </LumenText>
            <View style={styles.actions}>
              <LumenButton
                onPress={() => {
                  onBrowse()
                }}
              >
                {copy.home.browse}
              </LumenButton>
              <LumenButton
                intent="secondary"
                onPress={() => {
                  onOpenExample()
                }}
              >
                {copy.home.examples}
              </LumenButton>
            </View>
          </View>
        </View>

        <View style={styles.section} testID="home-studios">
          <LumenSectionHeader subtitle={copy.home.studiosSubtitle} title={copy.home.studios} />
          <View style={styles.studioGrid}>
            {studioPages.map(page => (
              <StudioCard
                restoreFocus={returnPage === page}
                copy={copy}
                key={page}
                onPress={() => {
                  onOpenStudio(page)
                }}
                page={page}
                single={singleStudioColumn}
                wide={wide}
              />
            ))}
          </View>
        </View>

        <View style={wide ? styles.columns : styles.section}>
          <View style={wide && styles.column}>{newIn}</View>
          <View style={wide ? styles.column : styles.section}>
            {shortcuts}
            <ProjectPreview
              draft={draft}
              onDraftChange={onDraftChange}
              copy={copy}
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
                {copy.home.appearance}
              </LumenButton>
            }
            subtitle={copy.home.themeSubtitle}
            title={copy.home.themeTitle}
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
