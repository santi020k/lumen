import {
  LumenAlert,
  LumenAlertTitle,
  LumenBadge,
  LumenBarChart,
  LumenButton,
  LumenCard,
  LumenCheckbox,
  LumenEmptyState,
  LumenErrorState,
  LumenFieldGroup,
  LumenIcon,
  type LumenIconGraphic,
  LumenLink,
  LumenListRow,
  LumenNavigationBar,
  LumenProvider,
  LumenSectionHeader,
  LumenSegmentedControl,
  LumenSettingsGroup,
  LumenSettingsRow,
  type LumenSettingsRowProps,
  LumenSkeleton,
  LumenSpinner,
  LumenStatusBar,
  LumenSurface,
  LumenTabs,
  LumenText,
  LumenTextarea,
  LumenTextField,
  LumenToast,
  LumenToggle,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenALargeSmallIconGraphic } from '@santi020k/lumen-react-native/icons/a-large-small'
import { LumenBadgeCheckIconGraphic } from '@santi020k/lumen-react-native/icons/badge-check'
import { LumenBlocksIconGraphic } from '@santi020k/lumen-react-native/icons/blocks'
import { LumenBookOpenTextIconGraphic } from '@santi020k/lumen-react-native/icons/book-open-text'
import { LumenBrandGithubIconGraphic } from '@santi020k/lumen-react-native/icons/brand-github'
import { LumenChartLineIconGraphic } from '@santi020k/lumen-react-native/icons/chart-line'
import { LumenCircleCheckIconGraphic } from '@santi020k/lumen-react-native/icons/circle-check'
import { LumenCircleUserIconGraphic } from '@santi020k/lumen-react-native/icons/circle-user'
import { LumenEarIconGraphic } from '@santi020k/lumen-react-native/icons/ear'
import { LumenHashIconGraphic } from '@santi020k/lumen-react-native/icons/hash'
import { LumenHouseIconGraphic } from '@santi020k/lumen-react-native/icons/house'
import { LumenInboxIconGraphic } from '@santi020k/lumen-react-native/icons/inbox'
import { LumenLayersIconGraphic } from '@santi020k/lumen-react-native/icons/layers'
import { LumenLayoutDashboardIconGraphic } from '@santi020k/lumen-react-native/icons/layout-dashboard'
import { LumenLifeBuoyIconGraphic } from '@santi020k/lumen-react-native/icons/life-buoy'
import { LumenSettingsIconGraphic } from '@santi020k/lumen-react-native/icons/settings'
import { LumenShieldCheckIconGraphic } from '@santi020k/lumen-react-native/icons/shield-check'
import { LumenSmartphoneIconGraphic } from '@santi020k/lumen-react-native/icons/smartphone'
import { LumenSparklesIconGraphic } from '@santi020k/lumen-react-native/icons/sparkles'
import { LumenZapOffIconGraphic } from '@santi020k/lumen-react-native/icons/zap-off'
import { StatusBar as ExpoStatusBar } from 'expo-status-bar'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { type ReactElement, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import {
  AccessibilityInfo,
  Linking,
  PixelRatio,
  Platform,
  ScrollView,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  View
} from 'react-native'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { ButtonToneAudit } from './ButtonToneAudit'
import { type ButtonToneAuditState, readButtonToneAuditLink } from './button-tone-audit-link'
import { ComponentsScreen } from './ComponentsScreen'
import { type ExamplePatternOption, HomeScreen } from './HomeScreen'
import { MotionExample } from './MotionExample'
import { isPlaygroundFontLoaded, PlaygroundFontsContext, usePlaygroundFonts } from './playground-fonts'
import {
  type AppDestination,
  type ComponentCategory,
  componentCategories,
  componentNames,
  type ExamplePattern,
  getPlaygroundShellLayout,
  isAppDestination,
  isComponentCategory,
  isExamplePattern,
  playgroundLumenVersion
} from './playground-model'
import {
  createPlaygroundTheme,
  getThemePresetOption,
  isThemePreset,
  type PlaygroundColorScheme,
  type ThemePreset,
  themePresetOptions
} from './playground-theme'
import { GroupedList, IconTile, ScreenHeader, StatGroup } from './playground-ui'
import { PlaygroundContentWidthContext, toFontWeight, useWideLayout } from './playground-ui.internal'
import {
  getInitialComponentQuery,
  getWebQueryParameter,
  isEmbeddedPreview,
  openExternalURL,
  updateWebQueryParameter
} from './playground-web'
import { StudioScreen } from './StudioScreens'
import { type StudioCopy, studioCopy } from './studio-copy'
import {
  isPlaygroundLocale,
  isStudioPage,
  type PlaygroundLocale,
  recordRecentComponent,
  type StudioPage,
  toggleFavoriteComponent
} from './studio-model'
import { ThemeScopePreview } from './ThemeScopePreview'
import { ThemeSwatchPicker } from './ThemeSwatchPicker'
import { WorkspaceExample } from './WorkspaceExample'

type ColorScheme = PlaygroundColorScheme | 'system'

const resolvePlaygroundScheme = (
  preference: ColorScheme,
  systemScheme: ReturnType<typeof useColorScheme>
): PlaygroundColorScheme => {
  if (preference === 'dark' || preference === 'light') return preference

  return systemScheme === 'dark' ? 'dark' : 'light'
}

const getAppNavigationItems = (copy: StudioCopy) =>
  [
    { icon: LumenHouseIconGraphic, label: copy.navigation.home, value: 'home' },
    { icon: LumenLayersIconGraphic, label: copy.navigation.examples, value: 'examples' },
    { icon: LumenBlocksIconGraphic, label: copy.navigation.components, value: 'components' },
    { icon: LumenSettingsIconGraphic, label: copy.navigation.settings, value: 'settings' }
  ] as const

// Product patterns in the shared playground order; Home lists the same patterns.
const examplePatternOptions = [
  {
    description: 'Checklist, validation, and completion states',
    icon: LumenBadgeCheckIconGraphic,
    label: 'Release',
    value: 'release'
  },
  {
    description: 'Catalog metrics, a chart, and recoverable states',
    icon: LumenChartLineIconGraphic,
    label: 'Health',
    value: 'health'
  },
  {
    description: 'Editable contributor details with saved feedback',
    icon: LumenCircleUserIconGraphic,
    label: 'Profile',
    value: 'profile'
  },
  {
    description: 'Search, edit, and chart records in one workspace',
    icon: LumenLayoutDashboardIconGraphic,
    label: 'Workspace',
    value: 'workspace'
  },
  {
    description: 'Purposeful motion that honors reduced motion',
    icon: LumenSparklesIconGraphic,
    label: 'Motion',
    value: 'motion'
  }
] as const satisfies readonly ExamplePatternOption[]

const getInitialColorScheme = (): ColorScheme => {
  const scheme = getWebQueryParameter('scheme')

  return isColorScheme(scheme) ? scheme : 'system'
}

const getInitialThemePreset = (): ThemePreset => {
  const preset = getWebQueryParameter('theme')

  return isThemePreset(preset) ? preset : 'lumen'
}

const getInitialDestination = (): AppDestination => {
  if (isEmbeddedPreview() || getInitialComponentQuery()) return 'components'

  const destination = getWebQueryParameter('destination')

  return isAppDestination(destination) ? destination : 'home'
}

const getInitialExamplePattern = (): ExamplePattern => {
  const pattern = getWebQueryParameter('pattern')

  return isExamplePattern(pattern) ? pattern : 'release'
}

const getInitialComponentCategory = (): ComponentCategory | 'all' => {
  const category = getWebQueryParameter('category')

  return isComponentCategory(category) ? category : 'all'
}

/** Studios open above Home, so `?studio=` only applies when Home is the launch destination. */
const getInitialStudio = (): StudioPage | undefined => {
  const studio = getWebQueryParameter('studio')

  return getInitialDestination() === 'home' && isStudioPage(studio) ? studio : undefined
}

const getInitialLocale = (): PlaygroundLocale => {
  const locale = getWebQueryParameter('locale')

  return isPlaygroundLocale(locale) ? locale : 'en'
}

const platformLabels: Record<string, string> = {
  android: 'Android',
  harmony: 'HarmonyOS',
  ios: 'iOS',
  web: 'Web preview'
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    minHeight: 0
  },
  appBody: {
    flex: 1,
    minHeight: 0,
    minWidth: 0
  },
  appNavigation: {
    alignSelf: 'center',
    flexShrink: 0,
    maxWidth: 760,
    width: '100%'
  },
  railHeading: {
    gap: 4,
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 28
  },
  content: {
    alignSelf: 'center',
    gap: 32,
    maxWidth: 680,
    paddingBottom: 48,
    paddingHorizontal: 20,
    paddingTop: 20,
    width: '100%'
  },
  contentWide: {
    maxWidth: 760,
    paddingHorizontal: 40,
    paddingTop: 32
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
  footnote: {
    paddingHorizontal: 4
  },
  safeArea: {
    flex: 1
  },
  screen: {
    flex: 1,
    minHeight: '100%'
  },
  section: {
    gap: 12
  },
  stack: {
    gap: 12
  },
  patternStack: {
    gap: 32
  }
})

const isColorScheme = (value: string): value is ColorScheme =>
  value === 'dark' || value === 'light' || value === 'system'

type ExampleState = 'empty' | 'error' | 'loading' | 'success'

interface AccessibilitySnapshot {
  fontScale: number
  reduceMotion: boolean
  screenReader: boolean
}

interface PlaygroundLocalizedCopy {
  action: string
  description: string
  error: string
  label: string
  success: string
}

const playgroundLocalizedCopy: Record<PlaygroundLocale, PlaygroundLocalizedCopy> = {
  en: {
    action: 'Validate note',
    description: 'Describe what changed for your users.',
    error: 'A release note is required.',
    label: 'Release note',
    success: 'The release note is ready.'
  },
  es: {
    action: 'Validar nota',
    description: 'Describe qué cambió para tus usuarios.',
    error: 'La nota de la versión es obligatoria.',
    label: 'Nota de la versión',
    success: 'La nota de la versión está lista.'
  }
}

const isExampleState = (value: string): value is ExampleState =>
  value === 'empty' || value === 'error' || value === 'loading' || value === 'success'

const useAccessibilitySnapshot = (): AccessibilitySnapshot => {
  const [snapshot, setSnapshot] = useState<AccessibilitySnapshot>({
    fontScale: PixelRatio.getFontScale(),
    reduceMotion: true,
    screenReader: false
  })

  useEffect(() => {
    let active = true

    const readAccessibilitySnapshot = async (): Promise<void> => {
      const [reduceMotion, screenReader] = await Promise.all([
        AccessibilityInfo.isReduceMotionEnabled(),
        AccessibilityInfo.isScreenReaderEnabled()
      ])

      if (active) {
        setSnapshot({
          fontScale: PixelRatio.getFontScale(),
          reduceMotion,
          screenReader
        })
      }
    }

    readAccessibilitySnapshot().catch(() => undefined)

    const reduceMotionSubscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduceMotion => {
      setSnapshot(previous => ({ ...previous, reduceMotion }))
    })

    const screenReaderSubscription = AccessibilityInfo.addEventListener('screenReaderChanged', screenReader => {
      setSnapshot(previous => ({ ...previous, screenReader }))
    })

    return () => {
      active = false

      reduceMotionSubscription.remove()

      screenReaderSubscription.remove()
    }
  }, [])

  return snapshot
}

/** A destination's scrolling column: one reading width on phones, a wider centered column on tablets. */
const ScreenScroll = ({ children, testID }: { children: ReactNode; testID: string }): ReactElement => {
  const wide = useWideLayout()

  return (
    <LumenSurface padding="none" radius="none" style={styles.screen} tone="canvas">
      <ScrollView
        contentContainerStyle={[styles.content, wide && styles.contentWide]}
        keyboardShouldPersistTaps="handled"
        testID={testID}
      >
        {children}
      </ScrollView>
    </LumenSurface>
  )
}

const ExampleStatePreview = ({
  onStateChange,
  state
}: {
  onStateChange: (state: ExampleState) => void
  state: ExampleState
}): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.section}>
      <LumenSectionHeader
        subtitle="Inspect explicit loading, empty, error, and success outcomes."
        title="State preview"
      />
      <LumenSegmentedControl
        label="Reference state"
        onValueChange={value => {
          if (isExampleState(value)) onStateChange(value)
        }}
        options={[
          { label: 'Loading', value: 'loading' },
          { label: 'Empty', value: 'empty' },
          { label: 'Error', value: 'error' },
          { label: 'Success', value: 'success' }
        ]}
        showLabel={false}
        value={state}
      />
      <LumenCard padding="lg" style={{ gap: theme.spacing.md }}>
        {state === 'loading' && (
          <View accessibilityLiveRegion="polite" style={styles.stack}>
            <LumenSpinner accessibilityLabel="Loading reference data" />
            <LumenSkeleton shape="text" />
            <LumenSkeleton shape="text" width="78%" />
            <LumenStatusBar message="Synchronizing the native catalog" tone="accent" />
          </View>
        )}
        {state === 'empty' && (
          <LumenEmptyState
            actions={
              <LumenButton
                onPress={() => {
                  onStateChange('success')
                }}
              >
                Create sample entry
              </LumenButton>
            }
            description="Add a sample entry to review the completed state."
            graphic={<LumenIcon decorative icon={LumenInboxIconGraphic} size="lg" />}
            title="Nothing needs attention"
          />
        )}
        {state === 'error' && (
          <LumenErrorState
            actions={
              <LumenButton
                onPress={() => {
                  onStateChange('loading')
                }}
              >
                Retry synchronization
              </LumenButton>
            }
            description="The local example could not finish its simulated refresh."
            reference="PLAYGROUND-SYNC"
            title="Catalog synchronization failed"
          />
        )}
        {state === 'success' && (
          <LumenListRow
            leading={<LumenIcon color={theme.colors.success} decorative icon={LumenCircleCheckIconGraphic} size="md" />}
            style={{ paddingHorizontal: 0 }}
            trailing={<LumenBadge tone="success">Ready</LumenBadge>}
          >
            <LumenText variant="label">Reference is current</LumenText>
            <LumenText tone="muted">Local example data is ready to inspect.</LumenText>
          </LumenListRow>
        )}
      </LumenCard>
    </View>
  )
}

const ExamplesScreen = ({
  onPatternChange,
  pattern
}: {
  onPatternChange: (pattern: ExamplePattern) => void
  pattern: ExamplePattern
}): ReactElement => {
  const theme = useLumenTheme()
  const accessibility = useAccessibilitySnapshot()
  const initialState = getWebQueryParameter('state')

  const [exampleState, setExampleState] = useState<ExampleState>(() =>
    isExampleState(initialState) ? initialState : 'success'
  )

  const [approved, setApproved] = useState(false)
  const [profileName, setProfileName] = useState('Lumen Contributor')
  const [profileRole, setProfileRole] = useState('developer')
  const [updatesEnabled, setUpdatesEnabled] = useState(true)
  const [profileSaved, setProfileSaved] = useState(false)

  const updateExampleState = (state: ExampleState): void => {
    setExampleState(state)

    updateWebQueryParameter('state', state)
  }

  if (pattern === 'workspace') {
    return (
      <WorkspaceExample
        onBack={() => {
          onPatternChange('release')
        }}
      />
    )
  }

  return (
    <ScreenScroll testID="examples-screen">
      <ScreenHeader
        description="Complete product patterns built from Lumen components. All state stays local and disposable."
        title="Examples"
      />

      <LumenTabs
        label="Example pattern"
        onValueChange={value => {
          if (isExamplePattern(value)) onPatternChange(value)
        }}
        options={examplePatternOptions.map(({ label, value }) => ({ label, value }))}
        style={{ gap: theme.spacing.xl }}
        value={pattern}
      >
        {pattern === 'motion' && <MotionExample reducedMotion={accessibility.reduceMotion} />}

        {pattern === 'release' && (
          <View style={styles.patternStack}>
            <View style={styles.section}>
              <LumenSectionHeader
                subtitle="Prepare a local package review with explicit validation and completion feedback."
                title="Release checklist"
              />
              <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
                <LumenCheckbox
                  checked={approved}
                  description="Review labels, focus order, touch targets, and status announcements."
                  label="Accessibility review complete"
                  onCheckedChange={setApproved}
                />
                <LumenStatusBar
                  message={approved ? 'Release ready for final review' : 'Accessibility review required'}
                  tone={approved ? 'success' : 'warning'}
                />
                <LumenButton
                  disabled={!approved}
                  onPress={() => {
                    updateExampleState('success')
                  }}
                >
                  Prepare release
                </LumenButton>
              </LumenCard>
            </View>
            <ExampleStatePreview state={exampleState} onStateChange={updateExampleState} />
          </View>
        )}

        {pattern === 'health' && (
          <View style={styles.patternStack}>
            <View style={styles.section}>
              <LumenSectionHeader subtitle="The current public React Native catalog." title="Catalog health" />
              <StatGroup
                items={[
                  { label: 'Components', value: String(componentNames.length) },
                  { label: 'Categories', value: String(componentCategories.length) },
                  { label: 'Themes', value: String(themePresetOptions.length) }
                ]}
              />
              <LumenBarChart
                heading="Catalog distribution"
                label="React Native components by category"
                series={[
                  {
                    data: componentCategories.map(category => ({
                      x: category.label,
                      y: category.names.length
                    })),
                    id: 'catalog',
                    label: 'Components'
                  }
                ]}
              />
            </View>
            <ExampleStatePreview state={exampleState} onStateChange={updateExampleState} />
          </View>
        )}

        {pattern === 'profile' && (
          <View style={styles.section}>
            <LumenSectionHeader
              subtitle="Profile details and local preferences remain editable and recoverable."
              title="Contributor onboarding"
            />
            <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
              <LumenFieldGroup
                errorMessage={profileName.trim().length === 0 ? 'Enter a display name.' : undefined}
                label="Display name"
              >
                <LumenTextField
                  onChangeText={value => {
                    setProfileName(value)

                    setProfileSaved(false)
                  }}
                  value={profileName}
                />
              </LumenFieldGroup>
              <LumenSegmentedControl
                label="Primary role"
                onValueChange={value => {
                  setProfileRole(value)

                  setProfileSaved(false)
                }}
                options={[
                  { label: 'Design', value: 'designer' },
                  { label: 'Develop', value: 'developer' },
                  { label: 'Review', value: 'reviewer' }
                ]}
                value={profileRole}
              />
              <LumenToggle
                description="This changes local demonstration state only."
                label="Show release update examples"
                onValueChange={value => {
                  setUpdatesEnabled(value)

                  setProfileSaved(false)
                }}
                value={updatesEnabled}
              />
              <LumenButton
                disabled={profileName.trim().length === 0}
                onPress={() => {
                  setProfileSaved(true)
                }}
              >
                Save profile
              </LumenButton>
              {profileSaved && (
                <LumenToast
                  description={`${profileName} is ready to ${profileRole}.`}
                  onDismiss={() => {
                    setProfileSaved(false)
                  }}
                  title="Contributor profile saved"
                  variant="success"
                />
              )}
            </LumenCard>
          </View>
        )}
      </LumenTabs>
    </ScreenScroll>
  )
}

// Every row carries a leading icon tile, so settings and resource groups share one text column.
type SettingsGroupRow = Omit<LumenSettingsRowProps, 'graphic'> & { icon: LumenIconGraphic; key: string }

/** One contained group of settings rows; Lumen insets the hairlines between them to the text. */
const SettingsGroup = ({ rows }: { rows: readonly SettingsGroupRow[] }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <LumenSettingsGroup>
      {rows.map(({ icon, key, ...row }) => (
        <LumenSettingsRow
          {...row}
          graphic={<IconTile icon={icon} />}
          key={key}
          // The grouped list rows' icon-to-text gap, so both kinds of group align on screen.
          style={{ gap: theme.spacing.md }}
        />
      ))}
    </LumenSettingsGroup>
  )
}

const SettingsScreen = ({
  locale,
  onLocaleChange,
  onSchemeChange,
  onThemePresetChange,
  scheme,
  themePreset
}: {
  locale: PlaygroundLocale
  onLocaleChange: (locale: PlaygroundLocale) => void
  onSchemeChange: (scheme: ColorScheme) => void
  onThemePresetChange: (preset: ThemePreset) => void
  scheme: ColorScheme
  themePreset: ThemePreset
}): ReactElement => {
  const theme = useLumenTheme()
  const semibold = toFontWeight(theme.fontWeights.semibold)
  const accessibility = useAccessibilitySnapshot()
  const [releaseNote, setReleaseNote] = useState('')
  const [validated, setValidated] = useState(false)
  const localizedCopy = playgroundLocalizedCopy[locale]
  const selectedTheme = getThemePresetOption(themePreset)

  const validationMessage = validated && releaseNote.trim().length === 0 ? localizedCopy.error : undefined

  return (
    <ScreenScroll testID="settings-screen">
      <ScreenHeader
        description="Choose an appearance, inspect live accessibility context, and exercise localized validation."
        title="Settings"
      />

      <View style={styles.section}>
        <LumenSectionHeader subtitle="Applies to the whole playground and stays on this device." title="Appearance" />
        <View style={{ gap: theme.spacing.lg }}>
          <ThemeSwatchPicker
            layout="grid"
            onValueChange={onThemePresetChange}
            scheme={theme.scheme}
            value={themePreset}
          />
          <LumenText accessibilityLiveRegion="polite" tone="soft" variant="caption">
            <LumenText variant="caption" style={{ fontWeight: semibold }}>
              {selectedTheme.label}
            </LumenText>
            {` · ${selectedTheme.description}`}
          </LumenText>
          <LumenSegmentedControl
            label="Playground appearance"
            onValueChange={value => {
              if (isColorScheme(value)) onSchemeChange(value)
            }}
            options={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
              { label: 'System', value: 'system' }
            ]}
            value={scheme}
          />
        </View>
        <ThemeScopePreview />
      </View>

      <View style={styles.section}>
        <LumenSectionHeader
          subtitle="Read-only values from React Native that update when device settings change."
          title="Accessibility"
        />
        <SettingsGroup
          rows={[
            {
              control: (
                <LumenBadge tone={accessibility.screenReader ? 'success' : 'neutral'}>
                  {accessibility.screenReader ? 'On' : 'Off'}
                </LumenBadge>
              ),
              description: 'VoiceOver, TalkBack, or the active web accessibility bridge',
              icon: LumenEarIconGraphic,
              key: 'screen-reader',
              title: 'Screen reader'
            },
            {
              control: (
                <LumenBadge tone={accessibility.reduceMotion ? 'success' : 'neutral'}>
                  {accessibility.reduceMotion ? 'On' : 'Off'}
                </LumenBadge>
              ),
              description: 'System preference for quieter functional transitions',
              icon: LumenZapOffIconGraphic,
              key: 'reduce-motion',
              title: 'Reduce motion'
            },
            {
              control: <LumenBadge>{`${accessibility.fontScale.toFixed(2)}×`}</LumenBadge>,
              description: 'Current React Native font scale',
              icon: LumenALargeSmallIconGraphic,
              key: 'text-scale',
              title: 'Text scale'
            }
          ]}
        />
        <LumenText style={styles.footnote} tone="muted" variant="caption">
          The playground reports native preferences. Use VoiceOver, TalkBack, a keyboard, and the device text-size and
          contrast settings for authoritative testing.
        </LumenText>
      </View>

      <View style={styles.section}>
        <LumenSectionHeader
          subtitle="Switch application-owned copy, including Home and the studios, while the controls remain mounted."
          title="Runtime localization"
        />
        <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
          <LumenSegmentedControl
            label="Language"
            onValueChange={value => {
              if (isPlaygroundLocale(value)) onLocaleChange(value)
            }}
            options={[
              { label: 'English', value: 'en' },
              { label: 'Español', value: 'es' }
            ]}
            value={locale}
          />
          <LumenTextarea
            description={localizedCopy.description}
            errorMessage={validationMessage}
            label={localizedCopy.label}
            onChangeText={value => {
              setReleaseNote(value)

              setValidated(false)
            }}
            value={releaseNote}
          />
          <LumenButton
            onPress={() => {
              setValidated(true)
            }}
          >
            {localizedCopy.action}
          </LumenButton>
          {validated && validationMessage === undefined && (
            <LumenAlert variant="success">
              <LumenAlertTitle>{localizedCopy.success}</LumenAlertTitle>
            </LumenAlert>
          )}
        </LumenCard>
      </View>

      <View style={styles.section}>
        <LumenSectionHeader subtitle="Build details for support and review checks." title="App and platform" />
        <SettingsGroup
          rows={[
            {
              control: <LumenBadge tone="accent">{platformLabels[Platform.OS] ?? Platform.OS}</LumenBadge>,
              description: 'React Native with Expo',
              icon: LumenSmartphoneIconGraphic,
              key: 'platform',
              title: 'Platform'
            },
            {
              control: <LumenBadge>{playgroundLumenVersion}</LumenBadge>,
              description: '@santi020k/lumen-react-native',
              icon: LumenHashIconGraphic,
              key: 'adapter',
              title: 'Adapter'
            },
            {
              control: <LumenBadge>{componentNames.length}</LumenBadge>,
              description: 'Generated playground entries',
              icon: LumenBlocksIconGraphic,
              key: 'catalog',
              title: 'Catalog'
            },
            {
              control: <LumenBadge tone="success">None</LumenBadge>,
              description: 'No account, analytics, or remote storage',
              icon: LumenShieldCheckIconGraphic,
              key: 'data-collection',
              title: 'Data collection'
            }
          ]}
        />
      </View>

      <View style={styles.section}>
        <LumenSectionHeader subtitle="Documentation, source, support, and policies." title="Privacy and resources" />
        <GroupedList
          rows={[
            {
              accessibilityRole: 'link',
              affordance: 'external',
              icon: LumenBookOpenTextIconGraphic,
              key: 'docs',
              onPress: () => {
                openExternalURL('https://lumen.santi020k.com/docs/react-native')
              },
              subtitle: 'Setup, components, and theming',
              title: 'React Native documentation'
            },
            {
              accessibilityRole: 'link',
              affordance: 'external',
              icon: LumenBrandGithubIconGraphic,
              key: 'source',
              onPress: () => {
                openExternalURL('https://github.com/santi020k/lumen')
              },
              subtitle: 'The open-source app and library',
              title: 'View source on GitHub'
            },
            {
              accessibilityRole: 'link',
              affordance: 'external',
              icon: LumenLifeBuoyIconGraphic,
              key: 'support',
              onPress: () => {
                openExternalURL('https://lumen.santi020k.com/support')
              },
              subtitle: 'Report a problem or ask a question',
              title: 'Feedback & support'
            },
            {
              accessibilityRole: 'link',
              affordance: 'external',
              icon: LumenShieldCheckIconGraphic,
              key: 'privacy',
              onPress: () => {
                openExternalURL('https://lumen.santi020k.com/privacy')
              },
              subtitle: 'How the playground handles data',
              title: 'Privacy policy'
            }
          ]}
        />
        <LumenText style={styles.footnote} tone="muted" variant="caption">
          <LumenText style={{ fontWeight: semibold }} tone="soft" variant="caption">
            Private by design.
          </LumenText>
          {
            ' The playground requires no account and does not collect, retain, or share personal data. Interactive examples remain on your device.'
          }
        </LumenText>
      </View>

      <View style={styles.footer}>
        <LumenText tone="muted" variant="caption">
          Lumen UI · React Native playground · Created by
        </LumenText>
        <LumenLink accessibilityHint="Opens santi020k.com" href="https://santi020k.com" style={styles.footerLink}>
          <LumenText variant="caption">Santiago Molina</LumenText>
        </LumenLink>
      </View>
    </ScreenScroll>
  )
}

const AppShell = ({
  onSchemeChange,
  onThemePresetChange,
  scheme,
  themePreset
}: {
  onSchemeChange: (scheme: ColorScheme) => void
  onThemePresetChange: (preset: ThemePreset) => void
  scheme: ColorScheme
  themePreset: ThemePreset
}): ReactElement => {
  const theme = useLumenTheme()
  const embedded = isEmbeddedPreview()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const shellLayout = getPlaygroundShellLayout(width - insets.left - insets.right)
  const rail = !embedded && shellLayout.layout === 'rail'
  const [contentWidth, setContentWidth] = useState<number | undefined>(undefined)
  const [destination, setDestination] = useState<AppDestination>(getInitialDestination)
  const [examplePattern, setExamplePattern] = useState<ExamplePattern>(getInitialExamplePattern)
  const [componentCategory, setComponentCategory] = useState<ComponentCategory | 'all'>(getInitialComponentCategory)
  const [draft, setDraft] = useState({ name: 'My next project', reviewed: false })
  const [returnPage, setReturnPage] = useState<StudioPage>()
  const [studio, setStudio] = useState<StudioPage | undefined>(getInitialStudio)
  const [locale, setLocale] = useState<PlaygroundLocale>(getInitialLocale)
  // Shortcuts live for the session only: the playground keeps no storage and collects no data.
  const [favorites, setFavorites] = useState<readonly string[]>([])
  const [recent, setRecent] = useState<readonly string[]>([])
  const [shortcutComponent, setShortcutComponent] = useState('')
  const accessibility = useAccessibilitySnapshot()
  const copy = studioCopy[locale]
  const navigationItems = useMemo(() => getAppNavigationItems(copy), [copy])

  const changeLocale = (value: PlaygroundLocale): void => {
    setLocale(value)

    updateWebQueryParameter('locale', value === 'en' ? '' : value)
  }

  const openStudio = (page: StudioPage): void => {
    setStudio(page)

    updateWebQueryParameter('studio', page)
  }

  const closeStudio = useCallback((): void => {
    setReturnPage(studio)
    setStudio(undefined)

    updateWebQueryParameter('studio', '')
  }, [studio])

  const recordRecent = (name: string): void => {
    setRecent(current => recordRecentComponent(current, name))
  }

  const navigate = (value: AppDestination, component = ''): void => {
    setDestination(value)

    setShortcutComponent(component)

    closeStudio()

    updateWebQueryParameter('destination', value)

    if (value !== 'components') {
      updateWebQueryParameter('component', '')

      updateWebQueryParameter('category', '')
    }

    if (value !== 'examples') updateWebQueryParameter('state', '')
  }

  const openComponent = (name: string): void => {
    recordRecent(name)

    navigate('components', name)

    updateWebQueryParameter('component', name)
  }

  const changeExamplePattern = (pattern: ExamplePattern): void => {
    setExamplePattern(pattern)

    updateWebQueryParameter('pattern', pattern)
  }

  return (
    <>
      <ExpoStatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      {/* Only the phone bar owns the home-indicator inset; rail content keeps the full safe area. */}
      <SafeAreaView
        edges={embedded || rail ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'left']}
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      >
        <LumenSurface
          padding="none"
          radius="none"
          style={[styles.app, { flexDirection: rail ? 'row' : 'column-reverse' }]}
          tone="canvas"
        >
          {!embedded && (
            <View
              style={{
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.line,
                borderRightWidth: rail ? 1 : 0,
                flexShrink: 0,
                minHeight: 0,
                paddingBottom: rail ? 0 : insets.bottom,
                width: rail ? shellLayout.railWidth : '100%'
              }}
            >
              <ScrollView
                contentContainerStyle={{ flexGrow: 1, width: '100%' }}
                horizontal={!rail}
                keyboardShouldPersistTaps="handled"
                style={{ flexGrow: rail ? 1 : 0, flexShrink: rail ? 1 : 0 }}
              >
                <View style={{ flexGrow: 1, minWidth: 0 }}>
                  <View style={[styles.railHeading, { display: rail ? 'flex' : 'none' }]}>
                    <LumenText variant="title">Lumen</LumenText>
                    <LumenText tone="muted" variant="caption">
                      React Native playground
                    </LumenText>
                  </View>
                  <LumenNavigationBar
                    accessibilityLabel={copy.navigation.label}
                    items={navigationItems}
                    layout="adaptive"
                    onValueChange={value => {
                      if (isAppDestination(value)) navigate(value)
                    }}
                    style={styles.appNavigation}
                    value={destination}
                  />
                </View>
              </ScrollView>
            </View>
          )}
          <View
            onLayout={event => {
              setContentWidth(event.nativeEvent.layout.width)
            }}
            style={styles.appBody}
          >
            <PlaygroundContentWidthContext.Provider
              value={
                contentWidth ?? Math.max(0, width - insets.left - insets.right - (rail ? shellLayout.railWidth : 0))
              }
            >
              {destination === 'home' && studio !== undefined && (
                <StudioScreen
                  key={studio}
                  onOpenStudio={openStudio}
                  copy={copy}
                  locale={locale}
                  onBack={closeStudio}
                  onOpenHealthExample={() => {
                    changeExamplePattern('health')

                    navigate('examples')
                  }}
                  onOpenSettings={() => {
                    navigate('settings')
                  }}
                  onSchemeChange={onSchemeChange}
                  onThemePresetChange={onThemePresetChange}
                  page={studio}
                  reduceMotion={accessibility.reduceMotion}
                  scheme={scheme}
                  themePreset={themePreset}
                />
              )}
              {destination === 'home' && studio === undefined && (
                <HomeScreen
                  draft={draft}
                  onDraftChange={setDraft}
                  returnPage={returnPage}
                  reduceMotion={accessibility.reduceMotion}
                  copy={copy}
                  examples={examplePatternOptions}
                  favorites={favorites}
                  onOpenComponent={openComponent}
                  onOpenStudio={openStudio}
                  recent={recent}
                  onBrowse={category => {
                    setComponentCategory(category ?? 'all')

                    navigate('components')

                    updateWebQueryParameter('category', category ?? '')
                  }}
                  onOpenExample={pattern => {
                    if (pattern) changeExamplePattern(pattern)

                    navigate('examples')
                  }}
                  onOpenSettings={() => {
                    navigate('settings')
                  }}
                  onThemePresetChange={onThemePresetChange}
                  scheme={theme.scheme}
                  themePreset={themePreset}
                />
              )}
              {destination === 'examples' && (
                <ExamplesScreen onPatternChange={changeExamplePattern} pattern={examplePattern} />
              )}
              {destination === 'components' && (
                <ComponentsScreen
                  favoriteLabels={copy.favorite}
                  favorites={favorites}
                  initialCategory={componentCategory}
                  initialComponent={shortcutComponent}
                  onCategoryChange={setComponentCategory}
                  onOpenComponent={recordRecent}
                  onSchemeChange={onSchemeChange}
                  onThemePresetChange={onThemePresetChange}
                  onToggleFavorite={name => {
                    setFavorites(current => toggleFavoriteComponent(current, name))
                  }}
                  themePreset={themePreset}
                />
              )}
              {destination === 'settings' && (
                <SettingsScreen
                  locale={locale}
                  onLocaleChange={changeLocale}
                  onSchemeChange={onSchemeChange}
                  onThemePresetChange={onThemePresetChange}
                  scheme={scheme}
                  themePreset={themePreset}
                />
              )}
            </PlaygroundContentWidthContext.Provider>
          </View>
        </LumenSurface>
      </SafeAreaView>
    </>
  )
}

const App = (): ReactElement => {
  const [auditState, setAuditState] = useState<ButtonToneAuditState | null>(null)

  useEffect(() => {
    if (!__DEV__ || Platform.OS === 'web') return

    const receive = ({ url }: { url: string }): void => {
      setAuditState(readButtonToneAuditLink(url))
    }

    Linking.getInitialURL()
      .then(url => {
        if (url) receive({ url })

        return url
      })
      .catch(() => undefined)

    const subscription = Linking.addEventListener('url', receive)

    return () => {
      subscription.remove()
    }
  }, [])

  const [scheme, setScheme] = useState<ColorScheme>(getInitialColorScheme)
  const [themePreset, setThemePreset] = useState<ThemePreset>(getInitialThemePreset)
  const systemScheme = useColorScheme()
  const resolvedScheme = resolvePlaygroundScheme(scheme, systemScheme)
  const fontsLoaded = usePlaygroundFonts()

  const theme = useMemo(
    () =>
      createPlaygroundTheme(themePreset, resolvedScheme, {
        fontsLoaded: isPlaygroundFontLoaded(themePreset, fontsLoaded)
      }),
    [fontsLoaded, resolvedScheme, themePreset]
  )

  // The native root view shows behind keyboards, rotation and launch; keep it on the active canvas.
  useEffect(() => {
    setBackgroundColorAsync(theme.colors.canvas).catch(() => undefined)
  }, [theme.colors.canvas])

  return (
    <SafeAreaProvider>
      <PlaygroundFontsContext value={fontsLoaded}>
        <LumenProvider theme={theme}>
          {auditState ? (
            <ButtonToneAudit state={auditState} />
          ) : (
            <AppShell
              onSchemeChange={setScheme}
              onThemePresetChange={setThemePreset}
              scheme={scheme}
              themePreset={themePreset}
            />
          )}
        </LumenProvider>
      </PlaygroundFontsContext>
    </SafeAreaProvider>
  )
}

export default App
