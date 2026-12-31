import { LumenCard, LumenIcon, LumenText, type LumenTheme, useLumenTheme } from '@santi020k/lumen-react-native'
import { LumenCheckIconGraphic } from '@santi020k/lumen-react-native/icons/check'
import { type ReactElement, use, useMemo } from 'react'
import { Platform, ScrollView, StyleSheet, type TextStyle, View } from 'react-native'

import { isPlaygroundFontLoaded, PlaygroundFontsContext } from './playground-fonts'
import {
  createPlaygroundTheme,
  type PlaygroundColorScheme,
  type ThemePreset,
  type ThemePresetOption,
  themePresetOptions
} from './playground-theme'
import { toFontWeight } from './playground-ui.internal'

const tileWidth = 116

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  gridTile: {
    flexBasis: '30%',
    flexGrow: 1,
    maxWidth: 168,
    minWidth: 96
  },
  name: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'space-between',
    minHeight: 36,
    paddingHorizontal: 10
  },
  preview: {
    gap: 8,
    height: 76,
    justifyContent: 'flex-end',
    padding: 8
  },
  previewDot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  previewLine: {
    borderRadius: 2,
    height: 4
  },
  previewLines: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 2
  },
  previewSample: {
    alignItems: 'center',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  row: {
    gap: 8,
    paddingVertical: 2
  },
  rowTile: {
    width: tileWidth
  },
  sampleSpacer: {
    flex: 1
  }
})

const sampleTypeStyle = (sample: LumenTheme): TextStyle => {
  const themeFontFamily =
    Platform.OS === 'android' ? sample.appearance?.androidFontFamily : sample.appearance?.fontFamily
  const fontFamily = sample.appearance?.serifHeadings
    ? Platform.select({ ios: 'Georgia', default: 'serif' })
    : themeFontFamily

  return {
    color: sample.colors.ink,
    fontSize: 15,
    fontWeight: toFontWeight(sample.appearance?.headingWeight ?? 700),
    lineHeight: 18,
    ...(fontFamily && { fontFamily })
  }
}

interface ThemeSwatchProps {
  checked: boolean
  onPress: () => void
  option: ThemePresetOption
  sample: LumenTheme
  wide: boolean
}

/** A theme tile: the theme's own canvas, surface, type, action and accent colors, then its name. */
const ThemeSwatch = ({ checked, onPress, option, sample, wide }: ThemeSwatchProps): ReactElement => {
  const theme = useLumenTheme()
  const { colors } = sample

  return (
    <LumenCard
      accessibilityHint={option.description}
      accessibilityLabel={option.label}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={onPress}
      padding="none"
      radius="lg"
      style={[
        { gap: 0, overflow: 'hidden' },
        wide ? styles.gridTile : styles.rowTile,
        checked && {
          borderColor: theme.colors.brand,
          outlineColor: theme.colors.brand,
          outlineOffset: 0,
          outlineStyle: 'solid',
          outlineWidth: 1
        }
      ]}
      testID={`theme-swatch-${option.value}`}
    >
      <View style={[styles.preview, { backgroundColor: colors.canvas }]}>
        {/* Heading and body text weights in the theme's ink roles, with its status color. */}
        <View style={styles.previewLines}>
          <View style={[styles.previewLine, { backgroundColor: colors.ink, width: '46%' }]} />
          <View style={[styles.previewLine, { backgroundColor: colors.inkMuted, opacity: 0.7, width: '28%' }]} />
          <View style={styles.sampleSpacer} />
          <View style={[styles.previewDot, { backgroundColor: colors.success }]} />
        </View>
        <View
          style={[
            styles.previewSample,
            {
              backgroundColor: colors.surface,
              borderColor: colors.line,
              borderRadius: Math.min(sample.radii.md, 14)
            }
          ]}
        >
          <LumenText accessible={false} style={sampleTypeStyle(sample)}>
            Aa
          </LumenText>
          <View style={styles.sampleSpacer} />
          <View
            style={{
              backgroundColor: colors.brandSolid,
              borderRadius: sample.appearance?.controlShape === 'pill' ? 6 : Math.min(sample.radii.sm, 4),
              height: 12,
              width: 20
            }}
          />
          <View style={{ backgroundColor: colors.accent, borderRadius: 6, height: 12, width: 12 }} />
        </View>
      </View>
      <View style={styles.name}>
        <LumenText numberOfLines={1} style={{ flexShrink: 1 }} variant="label">
          {option.label}
        </LumenText>
        {checked ? <LumenIcon color={theme.colors.brand} decorative icon={LumenCheckIconGraphic} size="sm" /> : null}
      </View>
    </LumenCard>
  )
}

export interface ThemeSwatchPickerProps {
  /** `row` scrolls horizontally for showcases; `grid` wraps every theme for settings. */
  layout: 'grid' | 'row'
  onValueChange: (preset: ThemePreset) => void
  scheme: PlaygroundColorScheme
  value: ThemePreset
}

/** Every playground appearance as selectable tiles with radio-group semantics. */
export const ThemeSwatchPicker = ({ layout, onValueChange, scheme, value }: ThemeSwatchPickerProps): ReactElement => {
  const fontsLoaded = use(PlaygroundFontsContext)

  const samples = useMemo(
    () =>
      themePresetOptions.map(option =>
        createPlaygroundTheme(option.value, scheme, { fontsLoaded: isPlaygroundFontLoaded(option.value, fontsLoaded) })
      ),
    [fontsLoaded, scheme]
  )

  const tiles = themePresetOptions.map((option, index) => {
    const sample = samples[index]

    if (!sample) return null

    return (
      <ThemeSwatch
        checked={option.value === value}
        key={option.value}
        onPress={() => {
          onValueChange(option.value)
        }}
        option={option}
        sample={sample}
        wide={layout === 'grid'}
      />
    )
  })

  if (layout === 'grid') {
    return (
      <View accessibilityLabel="Playground theme" accessibilityRole="radiogroup" style={styles.grid}>
        {tiles}
      </View>
    )
  }

  return (
    <ScrollView
      accessibilityLabel="Playground theme"
      accessibilityRole="radiogroup"
      contentContainerStyle={styles.row}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {tiles}
    </ScrollView>
  )
}
