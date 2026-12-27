import {
  LumenAnimatedNumber,
  LumenBadge,
  LumenButton,
  LumenCard,
  LumenChip,
  LumenDotField,
  type LumenDotFieldProps,
  LumenDotShape,
  LumenDotStatus,
  type LumenDotStatusPattern,
  type LumenDotStatusState,
  LumenEntrance,
  LumenGauge,
  LumenImage,
  LumenImageComparison,
  LumenLineChart,
  LumenListRow,
  LumenMediaViewport,
  LumenProvider,
  LumenSectionHeader,
  LumenSegmentedControl,
  LumenStatusBar,
  LumenSurface,
  LumenText,
  LumenToggle,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ComponentRef, type ReactElement, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useDemoArt } from './demo-art'
import { MotionExample } from './MotionExample'
import type { PlaygroundColorScheme, ThemePreset } from './playground-theme'
import { IconTile, ScreenHeader } from './playground-ui'
import { focusPlaygroundControl, useWideLayout } from './playground-ui.internal'
import { formatStudioCopy, type StudioCopy } from './studio-copy'
import { studioIcons } from './studio-icons'
import {
  createDataSeries,
  getSeriesGaugeValue,
  isStudioTextScale,
  type PlaygroundLocale,
  type StudioPage,
  type StudioTextScale,
  scaleStudioFontSizes,
  stepComparison,
  studioPages,
  studioReleaseMark
} from './studio-model'
import { ThemeSwatchPicker } from './ThemeSwatchPicker'

export type PlaygroundSchemePreference = PlaygroundColorScheme | 'system'

type DotTone = NonNullable<LumenDotFieldProps['tone']>
type DotDensity = NonNullable<LumenDotFieldProps['density']>
type DotShapeKind = 'count' | 'star' | 'word'

/** Path data of a star in a 24 by 24 box. */
const starPath = 'M12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3Z'

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  center: {
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center'
  },
  columns: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 24
  },
  column: {
    flex: 1,
    gap: 24,
    minWidth: 0
  },
  content: {
    alignSelf: 'center',
    gap: 28,
    maxWidth: 680,
    paddingBottom: 48,
    paddingHorizontal: 20,
    paddingTop: 12,
    width: '100%'
  },
  contentWide: {
    maxWidth: 1080,
    paddingHorizontal: 40,
    paddingTop: 24
  },
  contrastBlock: {
    flexBasis: 200,
    flexGrow: 1,
    gap: 4,
    minWidth: 0
  },
  contrastRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  entranceRow: {
    gap: 8
  },
  field: {
    minHeight: 240,
    overflow: 'hidden'
  },
  header: {
    alignItems: 'flex-start',
    gap: 16
  },
  headerTitle: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12
  },
  metricRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16
  },
  screen: {
    flex: 1,
    minHeight: '100%'
  },
  section: {
    gap: 12
  },
  shapeStage: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140
  }
})

/** Narrow a segmented control's string back to one of its own option values. */
const pickOption = <Value extends string>(options: readonly { value: Value }[], value: string): Value | undefined =>
  options.find(option => option.value === value)?.value

const StudioControl = <Value extends string>({
  label,
  onValueChange,
  options,
  value
}: {
  label: string
  onValueChange: (value: Value) => void
  options: readonly { label: string; value: Value }[]
  value: Value
}): ReactElement => (
  <LumenSegmentedControl
    label={label}
    onValueChange={next => {
      const option = pickOption(options, next)

      if (option) onValueChange(option)
    }}
    options={options}
    value={value}
  />
)

const StudioSection = ({
  children,
  subtitle,
  title
}: {
  children: ReactNode
  subtitle?: string
  title: string
}): ReactElement => (
  <View style={styles.section}>
    <LumenSectionHeader subtitle={subtitle} title={title} />
    {children}
  </View>
)

/** Preview and controls side by side on tablets, stacked on phones. */
const StudioLayout = ({ controls, preview }: { controls: ReactNode; preview: ReactNode }): ReactElement => {
  const wide = useWideLayout()

  if (!wide) {
    return (
      <>
        {preview}
        {controls}
      </>
    )
  }

  return (
    <View style={styles.columns}>
      <View style={styles.column}>{preview}</View>
      <View style={styles.column}>{controls}</View>
    </View>
  )
}

const DotsStudio = ({ copy, reduceMotion }: { copy: StudioCopy; reduceMotion: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const text = copy.dots
  const [density, setDensity] = useState<DotDensity>('medium')
  const [pattern, setPattern] = useState<LumenDotStatusPattern>('ripple')
  const [status, setStatus] = useState<LumenDotStatusState>('pending')
  const [shape, setShape] = useState<DotShapeKind>('word')
  const [tone, setTone] = useState<DotTone>('accent')
  const [calm, setCalm] = useState(true)
  const [count, setCount] = useState(128)

  const preview = (
    <StudioSection title={text.preview}>
      <LumenDotField calm={calm} density={density} style={styles.field} testID="studio-dots-field" tone={tone}>
        <View style={styles.center}>
          <LumenDotStatus label={text.statusLabels[status]} pattern={pattern} size="lg" status={status} />
          <LumenText variant="label">{text.statusLabels[status]}</LumenText>
          <LumenText tone="muted" variant="caption">
            {text.fieldHint}
          </LumenText>
        </View>
      </LumenDotField>
      <LumenCard padding="lg" style={styles.shapeStage}>
        {shape === 'word' && <LumenDotShape label="Lumen" size={56} text="Lumen" tone={tone} />}
        {shape === 'star' && <LumenDotShape label={text.shapes.star} path={starPath} size={96} tone={tone} />}
        {shape === 'count' && (
          <View style={styles.center}>
            <LumenDotShape count={count} label={String(count)} size={56} text={String(count)} tone={tone} />
            <LumenButton
              intent="secondary"
              onPress={() => {
                setCount(current => (current >= 900 ? 128 : current + 157))
              }}
              size="sm"
            >
              +157
            </LumenButton>
          </View>
        )}
      </LumenCard>
      <LumenStatusBar
        message={reduceMotion ? text.reducedMotionOn : text.reducedMotionOff}
        tone={reduceMotion ? 'accent' : 'neutral'}
      />
    </StudioSection>
  )

  const controls = (
    <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
      <StudioControl
        label={text.density}
        onValueChange={setDensity}
        options={[
          { label: text.densities.low, value: 'low' },
          { label: text.densities.medium, value: 'medium' },
          { label: text.densities.high, value: 'high' }
        ]}
        value={density}
      />
      <StudioControl
        label={text.pattern}
        onValueChange={setPattern}
        options={[
          { label: text.patterns.ripple, value: 'ripple' },
          { label: text.patterns.orbit, value: 'orbit' },
          { label: text.patterns.scan, value: 'scan' }
        ]}
        value={pattern}
      />
      <StudioControl
        label={text.state}
        onValueChange={setStatus}
        options={[
          { label: text.states.pending, value: 'pending' },
          { label: text.states.success, value: 'success' },
          { label: text.states.error, value: 'error' }
        ]}
        value={status}
      />
      <StudioControl
        label={text.shape}
        onValueChange={setShape}
        options={[
          { label: text.shapes.word, value: 'word' },
          { label: text.shapes.star, value: 'star' },
          { label: text.shapes.count, value: 'count' }
        ]}
        value={shape}
      />
      <StudioControl
        label={text.tone}
        onValueChange={setTone}
        options={[
          { label: text.tones.brand, value: 'brand' },
          { label: text.tones.accent, value: 'accent' },
          { label: text.tones.neutral, value: 'neutral' }
        ]}
        value={tone}
      />
      <LumenToggle label={text.calm} onValueChange={setCalm} value={calm} />
    </LumenCard>
  )

  return <StudioLayout controls={controls} preview={preview} />
}

const MotionStudio = ({ copy, reduceMotion }: { copy: StudioCopy; reduceMotion: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const text = copy.motion
  const [replay, setReplay] = useState(0)
  const rows = [copy.studios.dots, copy.studios.photos, copy.studios.data]

  return (
    <>
      <StudioSection subtitle={text.entranceBody} title={text.entrance}>
        <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
          {/* A new key remounts the entrances, so each replay runs from the first frame. */}
          <View key={replay} style={styles.entranceRow} testID="studio-motion-entrances">
            {rows.map((row, index) => (
              <LumenEntrance index={index} key={row.title} stagger={90}>
                <LumenListRow style={{ paddingHorizontal: 0 }}>
                  <LumenText variant="label">{row.title}</LumenText>
                  <LumenText tone="muted" variant="caption">
                    {row.summary}
                  </LumenText>
                </LumenListRow>
              </LumenEntrance>
            ))}
            <LumenEntrance delay={320} variant="pop">
              <LumenBadge tone="accent">
                {formatStudioCopy(copy.newIn.title, { version: studioReleaseMark })}
              </LumenBadge>
            </LumenEntrance>
          </View>
          <LumenButton
            onPress={() => {
              setReplay(current => current + 1)
            }}
          >
            {text.replay}
          </LumenButton>
          <LumenListRow
            style={{ paddingHorizontal: 0 }}
            trailing={
              <LumenBadge tone={reduceMotion ? 'success' : 'neutral'}>{reduceMotion ? text.on : text.off}</LumenBadge>
            }
          >
            <LumenText variant="label">{text.systemPreference}</LumenText>
            <LumenText accessibilityLiveRegion="polite" tone="muted" variant="caption">
              {reduceMotion ? text.reducedOn : text.reducedOff}
            </LumenText>
          </LumenListRow>
        </LumenCard>
      </StudioSection>
      <MotionExample reducedMotion={reduceMotion} />
    </>
  )
}

const PhotosStudio = ({ copy, locale }: { copy: StudioCopy; locale: PlaygroundLocale }): ReactElement => {
  const art = useDemoArt()
  const text = copy.photos
  const [comparison, setComparison] = useState(0.5)
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 })

  return (
    <>
      <StudioSection title={text.compare}>
        <View testID="studio-photos-comparison">
          <LumenImageComparison
            after={art.landscape}
            afterLabel={text.after}
            before={art.landscapeMuted}
            beforeLabel={text.before}
            label={text.compare}
            locale={locale}
            onValueChange={setComparison}
            value={comparison}
          />
        </View>
        <View style={styles.actions}>
          <LumenButton
            intent="secondary"
            onPress={() => {
              setComparison(current => stepComparison(current, -1))
            }}
            size="sm"
          >
            {text.nudgeLeft}
          </LumenButton>
          <LumenButton
            intent="secondary"
            onPress={() => {
              setComparison(current => stepComparison(current, 1))
            }}
            size="sm"
          >
            {text.nudgeRight}
          </LumenButton>
        </View>
        <LumenText accessibilityLiveRegion="polite" tone="muted" variant="caption">
          {formatStudioCopy(text.position, { value: Math.round(comparison * 100) })}
        </LumenText>
      </StudioSection>

      <StudioSection subtitle={text.editHint} title={text.edit}>
        <View testID="studio-photos-viewport">
          <LumenMediaViewport label={text.viewport} locale={locale} onValueChange={setViewport} value={viewport}>
            <LumenImage
              accessibilityIgnoresInvertColors
              decorative
              radius="none"
              source={art.landscape}
              style={{ height: '100%', width: '100%' }}
            />
          </LumenMediaViewport>
        </View>
        <LumenButton
          intent="quiet"
          onPress={() => {
            setComparison(0.5)

            setViewport({ x: 0, y: 0, zoom: 1 })
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          {text.reset}
        </LumenButton>
      </StudioSection>
    </>
  )
}

const DataStudio = ({
  copy,
  locale,
  onOpenHealthExample
}: {
  copy: StudioCopy
  locale: PlaygroundLocale
  onOpenHealthExample: () => void
}): ReactElement => {
  const theme = useLumenTheme()
  const text = copy.data
  const [week, setWeek] = useState(1)
  const series = useMemo(() => createDataSeries(week), [week])
  const gauge = getSeriesGaugeValue(series)
  const total = series.reduce((sum, value) => sum + value, 0)

  const preview = (
    <LumenCard padding="lg" style={{ gap: theme.spacing.lg }} testID="studio-data-preview">
      <View style={styles.metricRow}>
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
          <LumenText tone="soft" variant="caption">
            {formatStudioCopy(text.week, { week })}
          </LumenText>
          <LumenAnimatedNumber
            accessibilityLabel={`${text.series}: ${total}`}
            locale={locale}
            showDelta
            textVariant="title"
            value={total}
          />
          <LumenText tone="muted" variant="caption">
            {text.series}
          </LumenText>
        </View>
        <LumenGauge
          label={text.gauge}
          tone={gauge >= 70 ? 'success' : 'brand'}
          value={gauge}
          valueLabel={formatStudioCopy(text.gaugeValue, { value: gauge })}
        />
      </View>
      <LumenLineChart
        area
        heading={text.trend}
        label={text.trend}
        series={[
          {
            data: series.map((value, index) => ({ x: text.weekDays[index] ?? String(index + 1), y: value })),
            id: 'sessions',
            label: text.series
          }
        ]}
      />
    </LumenCard>
  )

  const controls = (
    <View style={styles.section}>
      <LumenButton
        onPress={() => {
          setWeek(current => current + 1)
        }}
      >
        {text.replay}
      </LumenButton>
      <LumenButton intent="secondary" onPress={onOpenHealthExample}>
        {text.healthExample}
      </LumenButton>
    </View>
  )

  return <StudioLayout controls={controls} preview={preview} />
}

const nextScale: Record<StudioTextScale, StudioTextScale> = { default: 'large', large: 'largest', largest: 'default' }

const AppearanceStudio = ({
  copy,
  onOpenSettings,
  onSchemeChange,
  onThemePresetChange,
  scheme,
  themePreset
}: {
  copy: StudioCopy
  onOpenSettings: () => void
  onSchemeChange: (scheme: PlaygroundSchemePreference) => void
  onThemePresetChange: (preset: ThemePreset) => void
  scheme: PlaygroundSchemePreference
  themePreset: ThemePreset
}): ReactElement => {
  const theme = useLumenTheme()
  const insets = useSafeAreaInsets()
  const text = copy.appearance
  const [textScale, setTextScale] = useState<StudioTextScale>('default')

  const previewTheme = useMemo(
    () => ({ ...theme, fontSizes: { ...theme.fontSizes, ...scaleStudioFontSizes(theme.fontSizes, textScale) } }),
    [textScale, theme]
  )

  return (
    <>
      <StudioSection title={text.themes}>
        <ThemeSwatchPicker
          layout="grid"
          onValueChange={onThemePresetChange}
          scheme={theme.scheme}
          value={themePreset}
        />
        <StudioControl
          label={text.scheme}
          onValueChange={onSchemeChange}
          options={[
            { label: text.schemes.light, value: 'light' },
            { label: text.schemes.dark, value: 'dark' },
            { label: text.schemes.system, value: 'system' }
          ]}
          value={scheme}
        />
      </StudioSection>

      <StudioSection title={text.largeText}>
        <LumenSegmentedControl
          label={text.textSize}
          onValueChange={value => {
            if (isStudioTextScale(value)) setTextScale(value)
          }}
          options={[
            { label: text.textSizes.default, value: 'default' },
            { label: text.textSizes.large, value: 'large' },
            { label: text.textSizes.largest, value: 'largest' }
          ]}
          value={textScale}
        />
        <LumenProvider safeAreaInsets={insets} theme={previewTheme}>
          <LumenCard padding="lg" style={{ gap: theme.spacing.md }} testID="studio-appearance-text-preview">
            <LumenText variant="title">{text.previewTitle}</LumenText>
            <LumenText tone="soft">{text.previewBody}</LumenText>
            <LumenButton
              intent="secondary"
              onPress={() => {
                setTextScale(nextScale[textScale])
              }}
              style={{ alignSelf: 'flex-start' }}
            >
              {text.preview}
            </LumenButton>
          </LumenCard>
        </LumenProvider>
      </StudioSection>

      <StudioSection subtitle={text.contrastHint} title={text.contrast}>
        <View style={styles.contrastRow}>
          {(['canvas', 'surface'] as const).map(tone => (
            <LumenSurface
              key={tone}
              padding="lg"
              style={[styles.contrastBlock, { borderColor: theme.colors.line, borderWidth: 1 }]}
              tone={tone}
            >
              <LumenText variant="label">Aa · ink</LumenText>
              <LumenText tone="soft">Aa · ink-soft</LumenText>
              <LumenText tone="muted">Aa · ink-muted</LumenText>
            </LumenSurface>
          ))}
        </View>
      </StudioSection>

      <LumenButton intent="quiet" onPress={onOpenSettings} style={{ alignSelf: 'flex-start' }}>
        {text.settings}
      </LumenButton>
    </>
  )
}

export interface StudioScreenProps {
  copy: StudioCopy
  locale: PlaygroundLocale
  onOpenStudio: (page: StudioPage) => void
  onBack: () => void
  onOpenHealthExample: () => void
  onOpenSettings: () => void
  onSchemeChange: (scheme: PlaygroundSchemePreference) => void
  onThemePresetChange: (preset: ThemePreset) => void
  page: StudioPage
  reduceMotion: boolean
  scheme: PlaygroundSchemePreference
  themePreset: ThemePreset
}

/** One named studio page with its own title and a back button to Home, like a pushed native screen. */
export const StudioScreen = ({
  copy,
  locale,
  onOpenStudio,
  onBack,
  onOpenHealthExample,
  onOpenSettings,
  onSchemeChange,
  onThemePresetChange,
  page,
  reduceMotion,
  scheme,
  themePreset
}: StudioScreenProps): ReactElement => {
  const wide = useWideLayout()
  const backRef = useRef<ComponentRef<typeof View>>(null)
  const studio = copy.studios[page]

  // Move focus to the back button on arrival, so keyboards and screen readers start on the new page.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      focusPlaygroundControl(backRef.current)
    })

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (Platform.OS === 'web') return

    // Overlays inside a studio register later, so their own Back handling keeps priority.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack()

      return true
    })

    return () => {
      subscription.remove()
    }
  }, [onBack])

  return (
    <LumenSurface padding="none" radius="none" style={styles.screen} tone="canvas">
      <ScrollView
        contentContainerStyle={[styles.content, wide && styles.contentWide]}
        keyboardShouldPersistTaps="handled"
        testID={`studio-${page}`}
      >
        <View style={styles.header}>
          <LumenButton intent="secondary" onPress={onBack} ref={backRef} size="sm">
            {`‹ ${copy.back}`}
          </LumenButton>
          <View style={styles.headerTitle}>
            <IconTile icon={studioIcons[page]} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <ScreenHeader description={studio.summary} title={studio.title} />
            </View>
          </View>
        </View>

        {page === 'dots' && <DotsStudio copy={copy} reduceMotion={reduceMotion} />}
        {page === 'motion' && <MotionStudio copy={copy} reduceMotion={reduceMotion} />}
        {page === 'photos' && <PhotosStudio copy={copy} locale={locale} />}
        {page === 'data' && <DataStudio copy={copy} locale={locale} onOpenHealthExample={onOpenHealthExample} />}
        {page === 'appearance' && (
          <AppearanceStudio
            copy={copy}
            onOpenSettings={onOpenSettings}
            onSchemeChange={onSchemeChange}
            onThemePresetChange={onThemePresetChange}
            scheme={scheme}
            themePreset={themePreset}
          />
        )}
        <StudioSection title={copy.home.studios}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {studioPages
              .filter(next => next !== page)
              .map(next => (
                <LumenChip
                  key={next}
                  label={copy.studios[next].title}
                  onPress={() => {
                    onOpenStudio(next)
                  }}
                />
              ))}
          </View>
        </StudioSection>
      </ScrollView>
    </LumenSurface>
  )
}
