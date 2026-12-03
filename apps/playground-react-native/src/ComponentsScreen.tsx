// cspell:words Capacidad

import {
  createEmptyLumenPhoneNumber,
  getLumenIconGraphic,
  getLumenPhoneCountry,
  LumenAlert,
  LumenAlertDescription,
  LumenAlertDialog,
  LumenAlertTitle,
  LumenAvatar,
  LumenBackdrop,
  LumenBadge,
  LumenBanner,
  LumenBarChart,
  LumenBoxPlot,
  LumenBulletChart,
  LumenButton,
  LumenButtonGroup,
  LumenCalendarHeatmap,
  LumenCard,
  LumenCheckbox,
  LumenChip,
  LumenCollapsibleNavigationBar,
  LumenComboChart,
  LumenDisclosure,
  LumenDumbbellChart,
  LumenEmptyState,
  LumenErrorState,
  LumenFieldGroup,
  LumenFunnelChart,
  LumenGauge,
  LumenGraphic,
  LumenHeatmap,
  LumenHistogram,
  LumenIcon,
  LumenIconButton,
  LumenIllustration,
  LumenImage,
  LumenLineChart,
  LumenListRow,
  LumenLollipopChart,
  LumenMenu,
  LumenNavigationAccessory,
  LumenNavigationBar,
  LumenPhoneInput,
  type LumenPhoneNumber,
  LumenPicker,
  LumenPieChart,
  LumenProgress,
  LumenRadioGroup,
  LumenRangeChart,
  LumenRangeSlider,
  LumenRefreshControl,
  LumenScatterChart,
  LumenSearchField,
  LumenSectionHeader,
  LumenSegmentedControl,
  LumenSettingsGroup,
  LumenSettingsRow,
  LumenShareButton,
  LumenSheet,
  LumenSkeleton,
  LumenSlider,
  LumenSparkline,
  LumenSpinner,
  LumenStat,
  LumenStatusBar,
  LumenSurface,
  LumenTabs,
  LumenText,
  LumenTextarea,
  LumenTextField,
  LumenToast,
  LumenToggle,
  LumenWaterfallChart,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenDateField, LumenDateRangeField, type LumenDateRangeValue } from '@santi020k/lumen-react-native/datetime'
import { type ReactElement, type ReactNode, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AdvancedInputExamples } from './AdvancedInputExamples'
import { AdaptiveModalExample, EntranceExample, ScreenExample } from './AppStructureExamples'
import { catalogParityExamples } from './CatalogParityExamples'
import { EmbeddedShowcase } from './EmbeddedShowcase'
import { MediaWorkspaceExamples } from './MediaWorkspaceExamples'
import {
  type ComponentCategory,
  componentCategories,
  componentNames,
  getComponentCatalogIndex,
  getComponentCategory,
  getInitialComponentsView,
  getVisibleComponentNames,
  isComponentCategory,
  normalizeComponentQuery
} from './playground-model'
import type { PlaygroundColorScheme, ThemePreset } from './playground-theme'
import { AppBar, ScreenHeader, SectionTitle } from './playground-ui'
import { useWideLayout } from './playground-ui.internal'
import {
  getInitialComponentQuery,
  getWebQueryParameter,
  isEmbeddedPreview,
  openExternalURL,
  updateWebQueryParameter
} from './playground-web'

const componentIcon = getLumenIconGraphic('blocks')
const settingsIcon = getLumenIconGraphic('settings')
const updatesIcon = getLumenIconGraphic('bell')
const defaultPhoneCountry = getLumenPhoneCountry('CO', { locale: 'en-US' })

if (!defaultPhoneCountry) throw new Error('Expected Colombia phone metadata')

const sampleImage = {
  uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFUlEQVR42mNUSX7NgA0wMeAAg1MCACR8AYLZ4VNSAAAAAElFTkSuQmCC'
}

const demoNavigationItems = [
  { badge: 3, icon: componentIcon, label: 'Components', value: 'components' },
  { badge: true, icon: updatesIcon, label: 'Updates', value: 'updates' },
  { disabled: true, icon: settingsIcon, label: 'Settings', value: 'settings' }
] as const

const formFieldNames = [
  'Text field',
  'Textarea',
  'Field group',
  'Toggle',
  'Settings row',
  'Search field',
  'Date field',
  'Date range field',
  'Phone input',
  'Picker',
  'Slider',
  'Range slider',
  'Checkbox',
  'Radio group',
  'Segmented control',
  'Tabs'
] as const

const chartNames = [
  'Calendar heatmap',
  'Funnel chart',
  'Box plot',
  'Sparkline',
  'Line chart',
  'Bar chart',
  'Pie chart',
  'Scatter chart',
  'Waterfall chart',
  'Histogram',
  'Bullet chart',
  'Lollipop chart',
  'Dumbbell chart',
  'Heatmap',
  'Range chart',
  'Combo chart'
] as const

const styles = StyleSheet.create({
  catalogMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 44
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2
  },
  content: {
    alignSelf: 'center',
    gap: 32,
    maxWidth: 760,
    paddingBottom: 48,
    paddingHorizontal: 20,
    paddingTop: 12,
    width: '100%'
  },
  contentWide: {
    maxWidth: 880,
    paddingHorizontal: 40,
    paddingTop: 24
  },
  discovery: {
    gap: 16
  },
  embeddedContent: {
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 16
  },
  focusActions: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  headerRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12
  },
  headerCopy: {
    flex: 1
  },
  indexGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  progressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  screen: {
    flex: 1,
    minHeight: '100%'
  },
  section: {
    gap: 12
  },
  sections: {
    gap: 32
  },
  stack: {
    gap: 12
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  statItem: {
    flexBasis: 180,
    flexGrow: 1
  },
  visualCard: {
    alignItems: 'center',
    flex: 1,
    minWidth: 220,
    overflow: 'hidden'
  },
  visualGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  }
})

const Visibility = ({ children, visible }: { children: ReactNode; visible: boolean }): ReactNode =>
  visible ? children : null

interface ComponentSectionProps {
  children: ReactNode
  description: string
  title: string
}

/** An open header above one contained preview surface. */
const ComponentSection = ({ children, description, title }: ComponentSectionProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.section}>
      <SectionTitle subtitle={description} title={title} />
      <LumenCard padding="lg" style={{ gap: theme.spacing.lg }}>
        {children}
      </LumenCard>
    </View>
  )
}

const getThemeToggleState = (
  scheme: PlaygroundColorScheme
): {
  icon: 'moon' | 'sun'
  label: string
  scheme: PlaygroundColorScheme
} => {
  const nextScheme = scheme === 'dark' ? 'light' : 'dark'

  return {
    icon: nextScheme === 'dark' ? 'moon' : 'sun',
    label: `Use ${nextScheme} theme`,
    scheme: nextScheme
  }
}

const IntervalChartExamples = ({ isVisible }: { isVisible: (name: string) => boolean }): ReactElement => (
  <>
    {isVisible('Calendar heatmap') && (
      <LumenCalendarHeatmap
        testID="component-calendar-heatmap"
        label="Daily activity"
        heading="Daily activity"
        startDate="2026-01-01"
        endDate="2026-03-31"
        data={Array.from({ length: 90 }, (_, index) => ({
          date: new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10),
          value: index % 11 === 0 ? null : (index * 7) % 30
        }))}
      />
    )}
    {isVisible('Funnel chart') && (
      <LumenFunnelChart
        testID="component-funnel-chart"
        label="Signup stages"
        heading="Signup stages"
        data={[
          { id: 'visits', label: 'Visits', value: 1200 },
          { id: 'started', label: 'Started', value: 720 },
          { id: 'completed', label: 'Completed', value: 360 }
        ]}
      />
    )}
    {isVisible('Box plot') && (
      <LumenBoxPlot
        testID="component-box-plot"
        label="Response time distribution"
        heading="Response time distribution"
        description="Milliseconds · supplied five-number summaries"
        data={[
          { id: 'api', label: 'API', min: 12, q1: 24, median: 35, q3: 48, max: 70, outliers: [95] },
          { id: 'worker', label: 'Worker', min: 18, q1: 30, median: 46, q3: 64, max: 90, outliers: [110] }
        ]}
      />
    )}
    {isVisible('Waterfall chart') && (
      <LumenWaterfallChart
        testID="component-waterfall-chart"
        label="Revenue movement"
        heading="Revenue movement"
        description="Opening balance to closing · USD, thousands"
        valueLabel="USD, thousands"
        data={[
          { id: 'opening', label: 'Opening', kind: 'total', value: 120 },
          { id: 'new', label: 'New', value: 85 },
          { id: 'growth', label: 'Growth', value: 35 },
          { id: 'costs', label: 'Costs', value: -45 },
          { id: 'other', label: 'Other', value: -10 },
          { id: 'closing', label: 'Closing', kind: 'total', value: 185 }
        ]}
      />
    )}
    {isVisible('Lollipop chart') && (
      <LumenLollipopChart
        testID="component-lollipop-chart"
        label="Team performance"
        heading="Team performance"
        data={[
          { id: 'design', label: 'Design', reference: 62, value: 88 },
          { id: 'engineering', label: 'Engineering', reference: 76, value: 91 },
          { id: 'support', label: 'Support', reference: 81, value: 74 },
          { id: 'operations', label: 'Operations', reference: 54, value: 83 }
        ]}
        domain={{ min: 0, max: 100 }}
        referenceLabel="Previous"
        valueLabel="Current"
      />
    )}
    {isVisible('Dumbbell chart') && (
      <LumenDumbbellChart
        testID="component-dumbbell-chart"
        label="Progress by team"
        heading="Progress by team"
        data={[
          { id: 'design', label: 'Design', reference: 62, value: 88 },
          { id: 'engineering', label: 'Engineering', reference: 76, value: 91 },
          { id: 'support', label: 'Support', reference: 81, value: 74 },
          { id: 'operations', label: 'Operations', reference: 54, value: 83 }
        ]}
        domain={{ min: 0, max: 100 }}
        referenceLabel="Previous"
        valueLabel="Current"
      />
    )}
    {isVisible('Bullet chart') && (
      <LumenBulletChart
        testID="component-bullet-chart"
        label="Delivery performance"
        heading="On-time delivery"
        description="Actual performance against the service target"
        value={86}
        target={95}
        ranges={[
          { end: 70, label: 'Developing' },
          { end: 90, label: 'Consistent' },
          { end: 100, label: 'Excellent' }
        ]}
        formatValue={value => `${value}%`}
      />
    )}
    {isVisible('Histogram') && (
      <LumenHistogram
        testID="component-histogram"
        label="Response times"
        heading="Response time"
        description="Distribution of requests · milliseconds"
        data={[3, 8, 18, 34, 48, 57, 51, 37, 26, 15, 8, 3].map((count, index) => ({
          start: index * 25,
          end: (index + 1) * 25,
          count
        }))}
      />
    )}
  </>
)

const ChartExamples = ({ isVisible }: { isVisible: (name: string) => boolean }): ReactElement => (
  <>
    {isVisible('Sparkline') && <LumenSparkline label="Weekly adoption trend" values={[12, 18, 16, 27, 35]} />}
    {isVisible('Line chart') && (
      <LumenLineChart
        area
        heading="Weekly adoption"
        label="Weekly adoption chart"
        series={[
          {
            data: [
              { x: 'Mon', y: 18 },
              { x: 'Tue', y: 26 },
              { x: 'Wed', y: null },
              { x: 'Thu', y: 41 },
              { x: 'Fri', y: 53 }
            ],
            id: 'adoption',
            label: 'Projects'
          }
        ]}
      />
    )}
    {isVisible('Bar chart') && (
      <LumenBarChart
        label="Components by platform"
        series={[
          {
            data: [
              { x: 'Web', y: 82 },
              { x: 'iOS', y: 61 },
              { x: 'Android', y: 58 }
            ],
            id: 'components',
            label: 'Components'
          }
        ]}
      />
    )}
    {isVisible('Pie chart') && (
      <LumenPieChart
        label="Issue status distribution"
        series={{
          data: [
            { x: 'Complete', y: 68 },
            { x: 'Active', y: 22 },
            { x: 'Blocked', y: 10 }
          ],
          id: 'issues',
          label: 'Issues'
        }}
      />
    )}
    {isVisible('Scatter chart') && (
      <LumenScatterChart
        label="Bundle size and render time"
        series={[
          {
            data: [
              { x: 12, y: 28, size: 12 },
              { x: 20, y: 41, size: 20 },
              { x: 31, y: 54, size: 28 }
            ],
            id: 'releases',
            label: 'Releases'
          }
        ]}
      />
    )}
    <IntervalChartExamples isVisible={isVisible} />
    {isVisible('Heatmap') && (
      <View testID="component-heatmap">
        <LumenHeatmap
          colorScale="diverging"
          heading="Weekly activity"
          description="Change from typical activity · by day and hour"
          data={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].flatMap((day, row) =>
            Array.from({ length: 12 }, (_, column) => {
              const typical = Math.round(Math.sin((column - 3) / 2) * 14 + Math.cos(row) * 6)
              const value = row === 0 && column === 0 ? 0 : typical

              return { value: row === 4 && column === 6 ? null : value, x: `${column + 8}:00`, y: day }
            })
          )}
          label="Change in activity by day and hour"
        />
      </View>
    )}
    {isVisible('Range chart') && (
      <LumenRangeChart
        data={[
          { high: 28, low: 16, x: 'Mon' },
          { high: 35, low: 21, x: 'Tue' },
          { high: 42, low: 27, x: 'Wed' }
        ]}
        label="Daily forecast range"
      />
    )}
    {isVisible('Combo chart') && (
      <LumenComboChart
        label="Deployments and reliability"
        series={[
          {
            data: [
              { x: 'Apr', y: 24 },
              { x: 'May', y: 31 },
              { x: 'Jun', y: 38 }
            ],
            id: 'deployments',
            label: 'Deployments',
            mark: 'bar'
          },
          {
            data: [
              { x: 'Apr', y: 94 },
              { x: 'May', y: 97 },
              { x: 'Jun', y: 99 }
            ],
            id: 'reliability',
            label: 'Reliability',
            mark: 'line'
          }
        ]}
      />
    )}
  </>
)

const EmptyStateExample = (): ReactElement => {
  const [hasProject, setHasProject] = useState(false)

  if (hasProject) {
    return (
      <LumenCard style={styles.stack} testID="component-empty-state" variant="muted">
        <LumenText variant="label">My first project</LumenText>
        <LumenText tone="muted">Projects you create will show their latest activity here.</LumenText>
        <LumenButton
          intent="secondary"
          onPress={() => {
            setHasProject(false)
          }}
        >
          Reset example
        </LumenButton>
      </LumenCard>
    )
  }

  return (
    <LumenEmptyState
      actions={
        <LumenButton
          intent="primary"
          onPress={() => {
            setHasProject(true)
          }}
        >
          Create project
        </LumenButton>
      }
      description="Projects you create will appear here with their latest activity."
      graphic={<LumenIcon decorative name="folder-plus" size="lg" />}
      testID="component-empty-state"
      title="No projects yet"
    />
  )
}

interface CatalogFocusPanelProps {
  focusedComponent: string | undefined
  onClear: () => void
  onSelectComponent: (name: string) => void
  showComponentIndex: boolean
  visibleNames: readonly string[]
}

const CatalogFocusPanel = ({
  focusedComponent,
  onClear,
  onSelectComponent,
  showComponentIndex,
  visibleNames
}: CatalogFocusPanelProps): ReactElement | null => {
  if (visibleNames.length === 0) return null

  if (focusedComponent) {
    const focusedCategory = componentCategories.find(
      category => category.value === getComponentCategory(focusedComponent)
    )

    return (
      <View style={styles.focusActions}>
        {focusedCategory ? <LumenBadge tone="accent">{focusedCategory.label}</LumenBadge> : null}
        <LumenButton intent="secondary" onPress={onClear} size="sm">
          Back to catalog
        </LumenButton>
        <LumenButton
          intent="quiet"
          onPress={() => {
            openExternalURL('https://lumen.santi020k.com/docs/react-native')
          }}
          size="sm"
        >
          React Native guidance
        </LumenButton>
      </View>
    )
  }

  if (!showComponentIndex) return null

  return (
    <View accessibilityLabel="Jump to a component" style={styles.indexGrid}>
      {visibleNames.map(name => (
        <LumenChip
          key={name}
          label={name}
          onPress={() => {
            onSelectComponent(name)
          }}
        />
      ))}
    </View>
  )
}

interface CatalogDiscoveryProps {
  onCategoryChange: (category: ComponentCategory | 'all') => void
  onClear: () => void
  onQueryChange: (value: string) => void
  onSchemeChange: (scheme: PlaygroundColorScheme) => void
  onSelectComponent: (name: string) => void
  query: string
  selectedCategory: ComponentCategory | 'all'
  visibleNames: readonly string[]
}

const CatalogDiscovery = ({
  onCategoryChange,
  onClear,
  onQueryChange,
  onSchemeChange,
  onSelectComponent,
  query,
  selectedCategory,
  visibleNames
}: CatalogDiscoveryProps): ReactElement => {
  const theme = useLumenTheme()
  const themeToggle = getThemeToggleState(theme.scheme)

  const focusedComponent = componentNames.find(
    name => visibleNames.includes(name) && normalizeComponentQuery(name) === normalizeComponentQuery(query)
  )

  const filtered = query.trim().length > 0 || selectedCategory !== 'all'

  return (
    <View style={styles.discovery}>
      <AppBar
        trailing={
          <LumenIconButton
            name={themeToggle.icon}
            label={themeToggle.label}
            onPress={() => {
              onSchemeChange(themeToggle.scheme)
            }}
          />
        }
      />
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <ScreenHeader
            description="Every public React Native primitive, with real state and behavior. Search by name or filter by family."
            title="Components"
          />
        </View>
      </View>

      <LumenSearchField
        graphic={<LumenIcon decorative name="search" size="sm" />}
        onChangeText={onQueryChange}
        prompt="Search components"
        value={query}
      />

      <ScrollView
        accessibilityLabel="Component categories"
        contentContainerStyle={styles.chipRow}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <LumenChip label="All" onPress={onClear} selected={selectedCategory === 'all'} />
        {componentCategories.map(category => (
          <LumenChip
            key={category.value}
            label={category.label}
            onPress={() => {
              onCategoryChange(category.value)
            }}
            selected={selectedCategory === category.value}
          />
        ))}
      </ScrollView>

      <View style={styles.catalogMeta}>
        <LumenText accessibilityLiveRegion="polite" tone="soft" variant="label">
          {visibleNames.length} {visibleNames.length === 1 ? 'component' : 'components'}
        </LumenText>
        {filtered ? (
          <LumenButton intent="quiet" onPress={onClear} size="sm">
            Reset filters
          </LumenButton>
        ) : (
          <LumenText tone="muted" variant="caption">
            Web · iOS · Android
          </LumenText>
        )}
      </View>

      <CatalogFocusPanel
        focusedComponent={focusedComponent}
        onClear={onClear}
        onSelectComponent={onSelectComponent}
        showComponentIndex={filtered}
        visibleNames={visibleNames}
      />
    </View>
  )
}

interface DemoSection {
  content: ReactNode
  description: string
  key: string
  names: readonly string[]
  title: string
}

export interface ComponentsScreenProps {
  initialCategory: ComponentCategory | 'all'
  onCategoryChange: (category: ComponentCategory | 'all') => void
  onSchemeChange: (scheme: PlaygroundColorScheme) => void
  onThemePresetChange: (preset: ThemePreset) => void
  themePreset: ThemePreset
}

export const ComponentsScreen = ({
  initialCategory,
  onCategoryChange,
  onSchemeChange,
  onThemePresetChange,
  themePreset
}: ComponentsScreenProps): ReactElement => {
  const theme = useLumenTheme()
  const wide = useWideLayout()
  const sheetInsets = useSafeAreaInsets()
  const initialComponent = getInitialComponentQuery()
  const embedded = isEmbeddedPreview()
  const [email, setEmail] = useState('hello@lumen.dev')
  const [notes, setNotes] = useState('Native components now share one documented contract.')
  const [releaseDate, setReleaseDate] = useState<Date | null>(() => new Date(2026, 8, 15))

  const [view, setView] = useState(() =>
    getInitialComponentsView({ category: getWebQueryParameter('category'), component: initialComponent, embedded })
  )

  const [reportingRange, setReportingRange] = useState<LumenDateRangeValue>(() => ({
    end: new Date(2026, 8, 30),
    start: new Date(2026, 8, 15)
  }))

  const [phoneNumber, setPhoneNumber] = useState<LumenPhoneNumber>(() =>
    createEmptyLumenPhoneNumber(defaultPhoneCountry)
  )

  const [query, setQuery] = useState(initialComponent)

  const [selectedCategory, setSelectedCategory] = useState<ComponentCategory | 'all'>(() => {
    const category = getWebQueryParameter('category')

    return isComponentCategory(category) ? category : initialCategory
  })

  const [saved, setSaved] = useState(false)
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [profile, setProfile] = useState('balanced')
  const [region, setRegion] = useState('americas')
  const [speedRange, setSpeedRange] = useState<readonly [number, number]>([2_000, 4_000])
  const [minimumSpeed, setMinimumSpeed] = useState(2_400)
  const [density, setDensity] = useState('comfortable')
  const [detailsExpanded, setDetailsExpanded] = useState(true)
  const [showBanner, setShowBanner] = useState(true)
  const [showToast, setShowToast] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [designSelected, setDesignSelected] = useState(true)
  const [dialogVisible, setDialogVisible] = useState(initialComponent === 'Alert dialog')
  const [sheetVisible, setSheetVisible] = useState(initialComponent === 'Sheet')
  const [activeTab, setActiveTab] = useState('overview')
  const [navigationValue, setNavigationValue] = useState('components')
  const [navigationVisible, setNavigationVisible] = useState(true)
  const [lastAction, setLastAction] = useState('No overlay action yet')

  // A deterministic `?component=` embed matches one name exactly; browsing the catalog searches.
  const exactQuery = embedded && view === 'catalog' && initialComponent.length > 0 && query === initialComponent

  const visibleNames = useMemo(
    () => getVisibleComponentNames(query, selectedCategory, exactQuery),
    [exactQuery, query, selectedCategory]
  )

  const isVisible = (name: string) => visibleNames.includes(name)
  const isAnyVisible = (...names: readonly string[]) => names.some(isVisible)

  const selectCategory = (category: ComponentCategory | 'all'): void => {
    setSelectedCategory(category)

    onCategoryChange(category)

    updateWebQueryParameter('category', category === 'all' ? '' : category)
  }

  const refreshCatalog = (): void => {
    setRefreshing(true)

    globalThis.setTimeout(() => {
      setRefreshing(false)
    }, 800)
  }

  const clearCatalogFocus = (): void => {
    setQuery('')

    selectCategory('all')

    updateWebQueryParameter('component', '')
  }

  if (view === 'showcase') {
    return (
      <EmbeddedShowcase
        onBrowseAll={() => {
          setView('catalog')
        }}
        onSchemeChange={onSchemeChange}
        onThemePresetChange={onThemePresetChange}
        themePreset={themePreset}
      />
    )
  }

  const showDiscovery = !exactQuery

  const sections: DemoSection[] = [
    {
      key: 'foundations',
      names: ['Theme', 'Text', 'Surface'],
      title: 'Theme, text, and surfaces',
      description: 'Semantic roles adapt to the selected theme and color scheme.',
      content: (
        <LumenSurface padding="lg" tone="muted">
          <LumenText variant="title">Shared foundations</LumenText>
          <LumenText tone="soft">Canvas, surfaces, type, spacing, and radii come from Lumen.</LumenText>
        </LumenSurface>
      )
    },
    {
      key: 'icons',
      names: ['Icon', 'Icon button'],
      title: 'Icons',
      description: 'Shared names render the same Lumen artwork on every platform.',
      content: (
        <View style={styles.row}>
          <LumenIcon label="Search" name="search" />
          <LumenIcon label="Complete" name="check" size="lg" />
          <LumenIcon label="GitHub" name="brand:github" size="lg" />
          <LumenIconButton label="Search the catalog" name="search" onPress={clearCatalogFocus} />
        </View>
      )
    },
    {
      key: 'visual-content',
      names: ['Graphic', 'Backdrop', 'Illustration', 'Image'],
      title: 'Visual content',
      description: 'Token-aware decorative foundations and semantic empty, success, error, and offline artwork.',
      content: (
        <>
          <View style={styles.visualGrid}>
            <LumenCard style={styles.visualCard} variant="muted">
              <LumenGraphic label="Orbit graphic with a package icon" size="sm" tone="brand" variant="orbit">
                <LumenIcon decorative name="package" size="lg" />
              </LumenGraphic>
              <LumenText variant="label">Graphic</LumenText>
            </LumenCard>
            <LumenCard style={styles.visualCard} variant="muted">
              <LumenBackdrop intensity="strong" style={{ width: '100%' }} tone="accent" variant="dots">
                <View style={{ alignItems: 'center', gap: theme.spacing.sm, padding: theme.spacing.xl }}>
                  <LumenIcon decorative name="sparkles" size="lg" />
                  <LumenText variant="label">Backdrop</LumenText>
                </View>
              </LumenBackdrop>
            </LumenCard>
          </View>
          <View style={styles.row}>
            <LumenIllustration label="Empty inbox" size="sm" variant="empty" />
            <LumenIllustration label="Successful operation" size="sm" variant="success" />
            <LumenIllustration label="Operation failed" size="sm" variant="error" />
            <LumenIllustration label="Device is offline" size="sm" variant="offline" />
          </View>
          <LumenImage
            aspectRatio={16 / 9}
            fit="cover"
            label="Blue Lumen sample artwork"
            radius="md"
            source={sampleImage}
          />
        </>
      )
    },
    {
      key: 'app-structure',
      names: ['Screen', 'Entrance', 'Adaptive modal'],
      title: 'App structure',
      description:
        'A safe-area screen scaffold, staggered entrance motion, and a modal that adapts from sheet to dialog.',
      content: (
        <>
          <Visibility visible={isVisible('Screen')}>
            <ScreenExample />
          </Visibility>
          <Visibility visible={isVisible('Entrance')}>
            <EntranceExample />
          </Visibility>
          <Visibility visible={isVisible('Adaptive modal')}>
            <AdaptiveModalExample initiallyVisible={initialComponent === 'Adaptive modal'} />
          </Visibility>
        </>
      )
    },
    {
      key: 'buttons',
      names: ['Button', 'Button group', 'Chip'],
      title: 'Buttons',
      description: 'Press each intent and inspect disabled and loading states.',
      content: (
        <>
          <LumenButtonGroup style={styles.row}>
            <LumenButton
              onPress={() => {
                setSaved(true)
              }}
            >
              Primary
            </LumenButton>
            <LumenButton
              intent="secondary"
              onPress={() => {
                setSaved(false)
              }}
            >
              Secondary
            </LumenButton>
            <LumenButton
              intent="danger"
              onPress={() => {
                setSaved(false)
              }}
            >
              Danger
            </LumenButton>
          </LumenButtonGroup>
          <View style={styles.row}>
            <LumenButton disabled>Disabled</LumenButton>
            <LumenButton loading>Saving</LumenButton>
            <LumenChip
              label="Design"
              onPress={() => {
                setDesignSelected(previous => !previous)
              }}
              selected={designSelected}
            />
          </View>
        </>
      )
    },
    {
      key: 'overlays',
      names: ['Alert dialog', 'Sheet', 'Menu', 'Share button'],
      title: 'Overlays and system actions',
      description: 'Controlled modal surfaces, anchored actions, and the operating-system share sheet.',
      content: (
        <>
          <View style={styles.row}>
            <LumenButton
              onPress={() => {
                setDialogVisible(true)
              }}
            >
              Open alert dialog
            </LumenButton>
            <LumenButton
              intent="secondary"
              onPress={() => {
                setSheetVisible(true)
              }}
            >
              Open sheet
            </LumenButton>
            <LumenMenu
              accessibilityLabel="Component actions"
              items={[
                {
                  label: 'Duplicate example',
                  onPress: () => {
                    setLastAction('Duplicated the example')
                  }
                },
                {
                  disabled: true,
                  label: 'Archive example',
                  onPress: () => {
                    setLastAction('Archived the example')
                  }
                },
                {
                  destructive: true,
                  separatorBefore: true,
                  label: 'Delete example',
                  onPress: () => {
                    setLastAction('Deleted the example')
                  }
                }
              ]}
              trigger={<LumenIcon name="ellipsis" size="md" />}
            />
            <LumenShareButton
              content={{ message: 'Explore Lumen UI at https://lumen.santi020k.com' }}
              label="Share Lumen"
              onError={() => {
                setLastAction('Sharing is unavailable on this target')
              }}
              onShared={() => {
                setLastAction('Opened the system share flow')
              }}
            />
          </View>
          <LumenText tone="muted" variant="caption">
            {lastAction}
          </LumenText>
          <LumenAlertDialog
            closeLabel="Close dialog"
            confirmLabel="Delete example"
            description="This gallery keeps the operation local so the destructive flow is safe to test."
            destructive
            onConfirm={() => {
              setDialogVisible(false)

              setLastAction('Confirmed the destructive dialog')
            }}
            onDismiss={() => {
              setDialogVisible(false)
            }}
            title="Delete this example?"
            visible={dialogVisible}
          />
          <LumenSheet
            closeLabel="Close settings"
            actions={
              <LumenButton
                onPress={() => {
                  setSheetVisible(false)

                  setLastAction('Saved sheet settings')
                }}
              >
                Save settings
              </LumenButton>
            }
            avoidKeyboard
            presentation="adaptive"
            safeAreaInsets={sheetInsets}
            scrollable
            description="A native modal surface for focused supplemental work."
            onDismiss={() => {
              setSheetVisible(false)
            }}
            title="Component settings"
            visible={sheetVisible}
          >
            <LumenTextField accessibilityLabel="Workspace name" placeholder="Workspace name" />
            <LumenTextarea label="Workspace notes" onChangeText={setNotes} placeholder="Add notes" value={notes} />
            <LumenToggle
              description="Show experimental examples in this local gallery."
              label="Experimental examples"
              onValueChange={setNotificationsEnabled}
              value={notificationsEnabled}
            />
          </LumenSheet>
        </>
      )
    },
    {
      key: 'forms',
      names: [
        'Number field',
        'Time field',
        'Autocomplete',
        'Multi select',
        'Password field',
        'Input OTP',
        'Image comparison',
        'Media viewport',
        'Media thumbnail',
        'Media filmstrip',
        ...formFieldNames
      ],
      title: 'Forms',
      description: 'Edit controls to exercise native focus, switch, and clear behavior.',
      content: (
        <>
          <AdvancedInputExamples isVisible={isVisible} />
          <MediaWorkspaceExamples isVisible={isVisible} />
          <Visibility visible={isAnyVisible(...formFieldNames)}>
            <LumenTextField
              accessibilityLabel="Email address"
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
              value={email}
            />
            <LumenTextField
              accessibilityLabel="Invalid project slug"
              error
              placeholder="Invalid value"
              value="lumen playground"
            />
            <LumenTextarea
              description="Summarize the native release."
              label="Release notes"
              onChangeText={setNotes}
              value={notes}
            />
            <LumenDateField
              description="Choose the planned native release date."
              label="Release date"
              minimumDate={new Date(2026, 8, 1)}
              onValueChange={setReleaseDate}
              value={releaseDate}
            />
            <LumenDateRangeField
              description="The end date cannot precede the start date."
              label="Reporting period"
              minimumDate={new Date(2026, 8, 1)}
              onValueChange={setReportingRange}
              value={reportingRange}
            />
            <LumenPhoneInput
              description={phoneNumber.e164 ?? 'Add the full hospital or OB number.'}
              label="Hospital or OB phone number"
              locale="en-US"
              onValueChange={setPhoneNumber}
              value={phoneNumber}
            />
            <View testID="component-picker">
              <LumenPicker
                label="Deployment region"
                onValueChange={setRegion}
                options={[
                  { label: 'Americas', value: 'americas' },
                  { label: 'Europe', value: 'europe' },
                  { disabled: true, label: 'Asia Pacific (coming soon)', value: 'asia-pacific' }
                ]}
                value={region}
              />
            </View>
            <View testID="component-slider">
              <LumenSlider
                label="Minimum speed"
                max={5_000}
                min={1_000}
                onValueChange={setMinimumSpeed}
                step={100}
                value={minimumSpeed}
                valueLabel={`${minimumSpeed} RPM`}
              />
            </View>
            <View testID="component-range-slider">
              <LumenRangeSlider
                label="Speed range"
                value={speedRange}
                onValueChange={setSpeedRange}
                min={1_000}
                max={5_000}
                step={100}
                formatValue={value => `${value} RPM`}
              />
              <LumenRangeSlider
                label="Capacidad"
                value={[20, 80]}
                onValueChange={() => undefined}
                readOnly
                startLabel="Mínimo"
                endLabel="Máximo"
                formatValue={value => `${value} %`}
              />
            </View>
            <LumenFieldGroup
              description="These controls retain independent focus and labels."
              label="Publication checks"
              required
            >
              <LumenCheckbox
                checked={termsAccepted}
                label="Confirm accessibility review"
                onCheckedChange={setTermsAccepted}
              />
            </LumenFieldGroup>
            <LumenToggle
              description="Example state only. The playground does not register for notifications."
              label="Demo notification preference"
              onValueChange={setNotificationsEnabled}
              value={notificationsEnabled}
            />
            <LumenSettingsGroup testID="component-settings-row">
              <LumenSettingsRow
                control={
                  <LumenToggle
                    label="Demo automatic updates"
                    onValueChange={setNotificationsEnabled}
                    showLabel={false}
                    value={notificationsEnabled}
                  />
                }
                description="Example state only. The playground does not download updates."
                graphic={<LumenIcon decorative name="check" size="sm" />}
                title="Demo automatic updates"
              />
              <LumenSettingsRow
                title="Appearance"
                description="Follows the device setting"
                control={<LumenText tone="muted">System</LumenText>}
              />
            </LumenSettingsGroup>
            <LumenCheckbox
              checked={termsAccepted}
              description="Required before publishing this native component set."
              label="Confirm accessibility review"
              onCheckedChange={setTermsAccepted}
            />
            <LumenRadioGroup
              label="Performance profile"
              onValueChange={setProfile}
              options={[
                { description: 'Reduce background activity.', label: 'Quiet', value: 'quiet' },
                { description: 'Recommended for most projects.', label: 'Balanced', value: 'balanced' },
                { description: 'Prioritize responsiveness.', label: 'Performance', value: 'performance' }
              ]}
              value={profile}
            />
            <LumenSegmentedControl
              label="Control density"
              onValueChange={setDensity}
              options={[
                { label: 'Compact', value: 'compact' },
                { label: 'Comfortable', value: 'comfortable' },
                { disabled: true, label: 'Spacious', value: 'spacious' }
              ]}
              value={density}
            />
            <Visibility visible={isVisible('Tabs')}>
              <LumenTabs
                label="Workspace views"
                onValueChange={setActiveTab}
                options={[
                  { label: 'Overview', value: 'overview' },
                  { label: 'Activity', value: 'activity' },
                  { disabled: true, label: 'Billing', value: 'billing' }
                ]}
                value={activeTab}
              >
                <LumenSurface padding="md" tone="muted">
                  <LumenText variant="label">
                    {activeTab === 'overview' ? 'Workspace health is ready.' : 'Three components updated today.'}
                  </LumenText>
                </LumenSurface>
              </LumenTabs>
            </Visibility>
          </Visibility>
        </>
      )
    },
    {
      key: 'feedback',
      names: ['Badge', 'Divider', 'Spinner'],
      title: 'Feedback primitives',
      description: 'Compact status, separation, and progress primitives.',
      content: (
        <View style={styles.row}>
          <LumenBadge>Neutral</LumenBadge>
          <LumenBadge tone="success">Ready</LumenBadge>
          <LumenBadge tone="warning">Review</LumenBadge>
          <LumenBadge tone="danger">Blocked</LumenBadge>
          <LumenSpinner accessibilityLabel="Loading component data" />
        </View>
      )
    },
    {
      key: 'alerts',
      names: ['Alert', 'Banner', 'Toast'],
      title: 'Alerts',
      description: 'Alerts, banners, and toasts keep readable titles and descriptions across tones.',
      content: (
        <>
          <LumenAlert variant="success">
            <LumenAlertTitle>Playground is ready</LumenAlertTitle>
            <LumenAlertDescription>The same screen can run on web, iOS, and Android.</LumenAlertDescription>
          </LumenAlert>
          {showBanner ? (
            <LumenBanner
              description="Dismiss this notice to exercise local state."
              onDismiss={() => {
                setShowBanner(false)
              }}
              title="Native structured feedback"
              variant="accent"
            />
          ) : (
            <LumenButton
              intent="secondary"
              onPress={() => {
                setShowBanner(true)
              }}
              size="sm"
            >
              Restore banner
            </LumenButton>
          )}
          <Visibility visible={showToast}>
            <LumenToast
              description="All shared native catalogs were updated."
              onDismiss={() => {
                setShowToast(false)
              }}
              title="Changes saved"
              variant="success"
            />
          </Visibility>
        </>
      )
    },
    {
      key: 'card',
      names: ['Card'],
      title: 'Card',
      description: 'Cards support neutral, semantic, and interactive presentations.',
      content: (
        <LumenCard
          onPress={() => {
            setSaved(previous => !previous)
          }}
          variant="muted"
        >
          <LumenText variant="label">Interactive workspace</LumenText>
          <LumenText tone="soft">Press to toggle the saved state.</LumenText>
          <LumenBadge tone={saved ? 'success' : 'neutral'}>{saved ? 'Saved' : 'Draft'}</LumenBadge>
        </LumenCard>
      )
    },
    {
      key: 'status',
      names: ['Status bar', 'Refresh control'],
      title: 'Status and refresh',
      description: 'A persistent status line, and the pull-to-refresh control this catalog uses.',
      content: (
        <>
          <LumenStatusBar
            message={refreshing ? 'Refreshing the catalog' : 'The catalog is up to date'}
            tone={refreshing ? 'accent' : 'success'}
            trailing={
              <LumenText tone="muted" variant="caption">
                {componentNames.length} shared
              </LumenText>
            }
          />
          <LumenButton disabled={refreshing} intent="secondary" onPress={refreshCatalog} size="sm">
            Simulate refresh
          </LumenButton>
        </>
      )
    },
    {
      key: 'progress',
      names: ['Progress'],
      title: 'Progress',
      description: 'Progress exposes its value to assistive technology.',
      content: (
        <>
          <View style={styles.progressLabel}>
            <LumenText variant="label">Documentation coverage</LumenText>
            <LumenText tone="muted">86%</LumenText>
          </View>
          <LumenProgress label="Documentation coverage" value={86} />
        </>
      )
    },
    {
      key: 'content-states',
      names: ['Skeleton', 'Disclosure'],
      title: 'Content states',
      description: 'Loading placeholders stay quiet, while disclosures expose controlled expanded state.',
      content: (
        <>
          <View style={styles.row}>
            <LumenSkeleton height={44} shape="circle" width={44} />
            <View style={{ flex: 1, gap: theme.spacing.sm }}>
              <LumenSkeleton height={16} label="Loading profile" width="72%" />
              <LumenSkeleton height={12} width="48%" />
            </View>
          </View>
          <LumenDisclosure
            description="Press the header to verify native expanded state."
            expanded={detailsExpanded}
            onExpandedChange={setDetailsExpanded}
            title="Implementation notes"
          >
            <LumenText tone="soft">Each adapter owns its native rendering and focus behavior.</LumenText>
          </LumenDisclosure>
        </>
      )
    },
    {
      key: 'error-state',
      names: ['Error state'],
      title: 'Error state',
      description: 'A recoverable offline state with an application-owned action and safe support reference.',
      content: (
        <LumenErrorState
          actions={
            <LumenButton intent="secondary" onPress={clearCatalogFocus}>
              Try again
            </LumenButton>
          }
          description="Check your connection and try again."
          kind="offline"
          reference="REQ-4F82"
          title="Could not load projects"
        />
      )
    },
    {
      key: 'empty-state',
      names: ['Empty state'],
      title: 'Empty state',
      description: 'A recoverable empty collection that fills with a sample result and resets on demand.',
      content: <EmptyStateExample />
    },
    {
      key: 'charts',
      names: chartNames,
      title: 'Data visualization',
      description: 'Tokenized plots include a factual accessibility summary and readable fallback data.',
      content: <ChartExamples isVisible={isVisible} />
    },
    {
      key: 'data-display',
      names: ['Avatar', 'List row', 'Stat', 'Section header', 'Gauge'],
      title: 'Data display',
      description: 'Identity, metrics, and structured rows compose into product content.',
      content: (
        <>
          <LumenSectionHeader
            actions={
              <LumenButton
                intent="quiet"
                onPress={() => {
                  setSaved(false)
                }}
                size="sm"
              >
                Refresh
              </LumenButton>
            }
            count={String(componentNames.length)}
            subtitle="Shared native contracts"
            title="Workspace"
          />
          <View style={styles.statGrid}>
            <LumenStat
              detail="Across three adapters"
              label="Shared components"
              trend={{ label: '+6 this release', direction: 'up', tone: 'success' }}
              style={styles.statItem}
              tone="accent"
              value={String(componentNames.length)}
            />
            <LumenStat
              detail="All repository gates"
              label="Verification"
              style={styles.statItem}
              tone="success"
              value="Passing"
            />
            <View style={styles.statItem} testID="component-gauge">
              <LumenGauge label="Platform readiness" tone="success" value={57} valueLabel="57 shared" />
            </View>
          </View>
          <LumenCard variant={saved ? 'success' : 'muted'}>
            <LumenListRow
              leading={<LumenAvatar fallback="LU" label="Lumen UI" size="lg" />}
              trailing={<LumenBadge tone={saved ? 'success' : 'neutral'}>{saved ? 'Saved' : 'Draft'}</LumenBadge>}
            >
              <LumenText variant="label">Lumen UI</LumenText>
              <LumenText tone="muted">Native design system</LumenText>
            </LumenListRow>
          </LumenCard>
        </>
      )
    },
    {
      key: 'native-navigation',
      names: ['Navigation bar', 'Navigation accessory', 'Collapsible navigation bar'],
      title: 'Native navigation',
      description:
        'Controlled destinations, compact accessories, and optional animated visibility for scrolling layouts.',
      content: (
        <>
          <LumenNavigationBar
            items={demoNavigationItems}
            onReselect={value => {
              setLastAction(`Reselected ${value}`)
            }}
            onValueChange={setNavigationValue}
            value={navigationValue}
          />
          <LumenNavigationAccessory>
            <LumenText variant="label">3 components updated</LumenText>
          </LumenNavigationAccessory>
          <LumenCollapsibleNavigationBar
            accessory={<LumenText variant="caption">Gallery sync complete</LumenText>}
            items={demoNavigationItems}
            onReselect={value => {
              setLastAction(`Reselected ${value}`)
            }}
            onValueChange={setNavigationValue}
            value={navigationValue}
            visible={navigationVisible}
          />
          <LumenButton
            intent="secondary"
            onPress={() => {
              setNavigationVisible(previous => !previous)
            }}
            size="sm"
          >
            {navigationVisible ? 'Hide navigation' : 'Show navigation'}
          </LumenButton>
        </>
      )
    },
    ...catalogParityExamples.map(({ Component, description, name, slug }) => ({
      content: (
        <View testID={`component-${slug}`}>
          <Component />
        </View>
      ),
      description,
      key: slug,
      names: [name],
      title: name
    }))
  ]

  const visibleSections = sections
    .filter(section => isAnyVisible(...section.names))
    .sort((first, second) => getComponentCatalogIndex(first.names) - getComponentCatalogIndex(second.names))

  return (
    <LumenSurface padding="none" radius="none" style={styles.screen} tone="canvas">
      <ScrollView
        testID="component-preview"
        contentContainerStyle={[styles.content, wide && styles.contentWide, embedded && styles.embeddedContent]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <LumenRefreshControl
            accessibilityLabel="Refresh component catalog"
            onRefresh={refreshCatalog}
            refreshing={refreshing}
          />
        }
      >
        <Visibility visible={showDiscovery}>
          <CatalogDiscovery
            onCategoryChange={category => {
              setQuery('')

              selectCategory(category)

              updateWebQueryParameter('component', '')
            }}
            onClear={clearCatalogFocus}
            onQueryChange={value => {
              setQuery(value)

              selectCategory('all')

              updateWebQueryParameter('component', value)
            }}
            onSchemeChange={onSchemeChange}
            onSelectComponent={name => {
              setQuery(name)

              updateWebQueryParameter('component', name)
            }}
            query={query}
            selectedCategory={selectedCategory}
            visibleNames={visibleNames}
          />
        </Visibility>

        <Visibility visible={visibleNames.length === 0}>
          <LumenEmptyState
            actions={
              <LumenButton intent="secondary" onPress={clearCatalogFocus}>
                Reset search
              </LumenButton>
            }
            description="Try another component name, or reset the search and category."
            graphic={<LumenIcon decorative name="search" size="lg" />}
            title="No matching component"
          />
        </Visibility>

        <View style={styles.sections}>
          {visibleSections.map(section => (
            <ComponentSection description={section.description} key={section.key} title={section.title}>
              {section.content}
            </ComponentSection>
          ))}
        </View>
      </ScrollView>
    </LumenSurface>
  )
}
