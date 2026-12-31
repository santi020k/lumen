// cspell:words Capacidad

import {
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
  LumenDivider,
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
  type LumenIconGraphic,
  LumenIllustration,
  LumenImage,
  LumenLineChart,
  LumenLink,
  LumenListRow,
  LumenLollipopChart,
  LumenMenu,
  LumenNavigationAccessory,
  LumenNavigationBar,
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
import { LumenArchiveIconGraphic } from '@santi020k/lumen-react-native/icons/archive'
import { LumenBellIconGraphic } from '@santi020k/lumen-react-native/icons/bell'
import { LumenBlocksIconGraphic } from '@santi020k/lumen-react-native/icons/blocks'
import { LumenBrandGithubIconGraphic } from '@santi020k/lumen-react-native/icons/brand-github'
import { LumenChevronRightIconGraphic } from '@santi020k/lumen-react-native/icons/chevron-right'
import { LumenCircleCheckIconGraphic } from '@santi020k/lumen-react-native/icons/circle-check'
import { LumenEllipsisIconGraphic } from '@santi020k/lumen-react-native/icons/ellipsis'
import { LumenFolderIconGraphic } from '@santi020k/lumen-react-native/icons/folder'
import { LumenMoonIconGraphic } from '@santi020k/lumen-react-native/icons/moon'
import { LumenPackageIconGraphic } from '@santi020k/lumen-react-native/icons/package'
import { LumenPlusIconGraphic } from '@santi020k/lumen-react-native/icons/plus'
import { LumenRefreshCwIconGraphic } from '@santi020k/lumen-react-native/icons/refresh-cw'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'
import { LumenSearchXIconGraphic } from '@santi020k/lumen-react-native/icons/search-x'
import { LumenSettingsIconGraphic } from '@santi020k/lumen-react-native/icons/settings'
import { LumenShareIconGraphic } from '@santi020k/lumen-react-native/icons/share'
import { LumenSparklesIconGraphic } from '@santi020k/lumen-react-native/icons/sparkles'
import { LumenSunIconGraphic } from '@santi020k/lumen-react-native/icons/sun'
import { LumenSunMoonIconGraphic } from '@santi020k/lumen-react-native/icons/sun-moon'
import { LumenTrashIconGraphic } from '@santi020k/lumen-react-native/icons/trash'
import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCountry,
  LumenPhoneInput,
  type LumenPhoneNumber
} from '@santi020k/lumen-react-native/phone'
import {
  LumenColorScale,
  LumenDataLegend,
  LumenGaugeChart,
  LumenMetricComparisonCard,
  LumenProgressRing,
  LumenRadarChart,
  LumenSlopeChart,
  LumenTreemap,
  LumenWaffleChart
} from '@santi020k/lumen-react-native/summary-charts'
import {
  type ComponentRef,
  Fragment,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { BackHandler, Keyboard, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AdvancedInputExamples } from './AdvancedInputExamples'
import { AdaptiveModalExample, EntranceExample, ScreenExample } from './AppStructureExamples'
import { catalogParityExamples } from './CatalogParityExamples'
import { useDemoArt } from './demo-art'
import { EmbeddedShowcase } from './EmbeddedShowcase'
import { GalleryAppearance, GalleryPreview } from './GalleryControls'
import { hasAppearance } from './gallery-appearances'
import { MediaWorkspaceExamples } from './MediaWorkspaceExamples'
import {
  type ComponentCategory,
  type ComponentsBrowseMode,
  componentCategories,
  componentNames,
  getComponentCatalogIndex,
  getComponentCategory,
  getComponentName,
  getComponentSlug,
  getGalleryComponentNames,
  getInitialComponentsView,
  getVisibleComponentNames,
  isComponentCategory,
  isComponentsBrowseMode
} from './playground-model'
import type { PlaygroundColorScheme, ThemePreset } from './playground-theme'
import { AppBar, GroupedList, ScreenHeader } from './playground-ui'
import { focusPlaygroundControl, useWideLayout } from './playground-ui.internal'
import {
  getInitialComponentQuery,
  getWebQueryParameter,
  isEmbeddedPreview,
  openExternalURL,
  updateWebQueryParameter
} from './playground-web'
import type { PlaygroundLocale } from './studio-model'

const defaultPhoneCountry = getLumenPhoneCountry('CO', { locale: 'en-US' })

if (!defaultPhoneCountry) throw new Error('Expected Colombia phone metadata')

const demoNavigationItems = [
  { badge: 3, icon: LumenBlocksIconGraphic, label: 'Components', value: 'components' },
  { badge: true, icon: LumenBellIconGraphic, label: 'Updates', value: 'updates' },
  { disabled: true, icon: LumenSettingsIconGraphic, label: 'Settings', value: 'settings' }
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

const comboMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'] as const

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
  'Combo chart',
  'Waffle chart',
  'Slope chart',
  'Data legend',
  'Radar chart',
  'Treemap',
  'Color scale',
  'Gauge chart',
  'Progress ring',
  'Metric comparison card'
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
  // Sibling choices sit closer than separate fields, but never touch.
  choiceStack: {
    gap: 8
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
    gap: 8
  },
  cardFooter: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between'
  },
  cardHeader: {
    gap: 4
  },
  embeddedContent: {
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 16
  },
  fieldStack: {
    gap: 16
  },
  // Badges, a divider and spinners each keep their own row instead of wrapping into one another.
  feedbackStack: {
    gap: 20
  },
  galleryCard: {
    flexBasis: '100%',
    flexGrow: 1,
    minWidth: 0,
    overflow: 'hidden'
  },
  galleryCardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    minHeight: 44
  },
  galleryCardTwoUp: {
    flexBasis: 320
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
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

const demoAppearanceValues = ['System', 'Light', 'Dark'] as const

const Visibility = ({ children, visible }: { children: ReactNode; visible: boolean }): ReactNode =>
  visible ? children : null

interface ComponentSectionProps {
  children: ReactNode
  description: string
  title: string
}

/** Keep fixture chrome quiet so the demonstrated component owns its surface treatment. */
const ComponentSection = ({ children, description, title }: ComponentSectionProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={styles.section}>
      <LumenSectionHeader subtitle={description} title={title} />
      <LumenSurface padding="lg" style={{ gap: theme.spacing.lg }} tone="muted">
        {children}
      </LumenSurface>
    </View>
  )
}

const getThemeToggleState = (
  scheme: PlaygroundColorScheme
): {
  icon: LumenIconGraphic
  label: string
  scheme: PlaygroundColorScheme
} => {
  const nextScheme = scheme === 'dark' ? 'light' : 'dark'

  return {
    icon: nextScheme === 'dark' ? LumenMoonIconGraphic : LumenSunIconGraphic,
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

/** One traffic scenario keeps the summary charts comparable across examples. */
const trafficSources = [
  { label: 'Search', value: 48, tone: 'series-1' },
  { label: 'Direct', value: 32, tone: 'series-2' },
  { label: 'Referral', value: 20, tone: 'series-3' }
] as const

const formatPercent = (value: number): string => `${value}%`

const SummaryChartExamples = ({ isVisible }: { isVisible: (name: string) => boolean }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <>
      {isVisible('Waffle chart') && (
        <LumenWaffleChart
          testID="component-waffle-chart"
          label="Traffic by source"
          description="Share of weekly visits · each cell is one percent"
          data={trafficSources}
          formatValue={value => `${value} visits`}
        />
      )}
      {isVisible('Slope chart') && (
        <LumenSlopeChart
          testID="component-slope-chart"
          label="Weekly traffic change"
          description="Share of visits · last week to this week"
          formatValue={formatPercent}
          beforeLabel="Last week"
          afterLabel="This week"
          data={[
            { label: 'Search', before: 42, after: 48, tone: 'series-1' },
            { label: 'Direct', before: 35, after: 32, tone: 'series-2' },
            { label: 'Referral', before: 23, after: 20, tone: 'series-3' }
          ]}
        />
      )}
      {isVisible('Data legend') && (
        <LumenDataLegend
          testID="component-data-legend"
          label="Traffic by source"
          data={[...trafficSources, { label: 'Unattributed', value: null, muted: true }]}
          formatValue={formatPercent}
        />
      )}
      {isVisible('Radar chart') && (
        <LumenRadarChart
          testID="component-radar-chart"
          label="Release readiness"
          max={100}
          data={[
            { label: 'Tests', value: 92 },
            { label: 'Docs', value: 74 },
            { label: 'Access', value: 88 },
            { label: 'Speed', value: 66 },
            { label: 'Design', value: 80 }
          ]}
          formatValue={formatPercent}
        />
      )}
      {isVisible('Treemap') && (
        <LumenTreemap
          testID="component-treemap"
          label="Storage by type"
          data={[
            { label: 'Photos', value: 28 },
            { label: 'Video', value: 18 },
            { label: 'Documents', value: 12 },
            { label: 'Apps', value: 6 }
          ]}
          formatValue={value => `${value} GB`}
        />
      )}
      {isVisible('Color scale') && (
        <LumenColorScale
          testID="component-color-scale"
          label="Server load"
          stops={[
            { label: 'Low', color: theme.colors.success },
            { label: 'Moderate', color: theme.colors.warning },
            { label: 'High', color: theme.colors.danger }
          ]}
        />
      )}
      {isVisible('Gauge chart') && (
        <LumenGaugeChart testID="component-gauge-chart" label="Storage used" value={64} formatValue={formatPercent} />
      )}
      {isVisible('Progress ring') && (
        <LumenProgressRing
          testID="component-progress-ring"
          label="Tasks complete"
          value={18}
          max={24}
          formatValue={value => `${value} of 24`}
        />
      )}
      {isVisible('Metric comparison card') && (
        <LumenMetricComparisonCard
          testID="component-metric-comparison-card"
          label="Weekly visits"
          value={1284}
          previous={1190}
          previousLabel="Last week"
          better="higher"
        />
      )}
    </>
  )
}

const ChartExamples = ({ isVisible }: { isVisible: (name: string) => boolean }): ReactElement => (
  <>
    {isVisible('Sparkline') && <LumenSparkline area label="Weekly adoption trend" values={[12, 18, 16, 27, 35]} />}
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
          },
          {
            data: [
              { x: 'Mon', y: 20 },
              { x: 'Tue', y: 28 },
              { x: 'Wed', y: 34 },
              { x: 'Thu', y: 40 },
              { x: 'Fri', y: 46 }
            ],
            id: 'target',
            label: 'Target'
          }
        ]}
      />
    )}
    {isVisible('Bar chart') && (
      <LumenBarChart
        heading="Components by platform"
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
        centerLabel="Issues"
        centerValue="100"
        heading="Issue status"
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
        description="Kilobytes vs. milliseconds · bubble size shows components"
        heading="Bundle size and render time"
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
        description="°C · daily low to high"
        heading="Daily forecast range"
        label="Daily forecast range"
      />
    )}
    {isVisible('Combo chart') && (
      <LumenComboChart
        description="Paid orders · January–August 2026"
        heading="A stronger second half"
        label="Monthly paid orders compared with plan"
        series={[
          {
            // Bars and the plan line share one scale, as in the web combo example.
            data: [128, 146, 138, 192, 176, 218, 246, 274].map((y, index) => ({ x: comboMonths[index] ?? '', y })),
            id: 'orders',
            label: 'Paid orders',
            mark: 'bar',
            tone: 'series-1'
          },
          {
            data: [140, 150, 165, 180, 195, 210, 230, 250].map((y, index) => ({ x: comboMonths[index] ?? '', y })),
            id: 'plan',
            label: 'Monthly plan',
            mark: 'line',
            tone: 'series-3'
          }
        ]}
      />
    )}
    <SummaryChartExamples isVisible={isVisible} />
  </>
)

const EmptyStateExample = (): ReactElement => {
  const [hasProject, setHasProject] = useState(false)

  if (hasProject) {
    return (
      <LumenCard style={styles.stack} testID="component-empty-state">
        <LumenText variant="label">My first project</LumenText>
        <LumenText tone="muted">Projects you create will show their latest activity here.</LumenText>
        <LumenButton
          intent="quiet"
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
      graphic={<LumenIllustration variant="empty" />}
      testID="component-empty-state"
      title="No projects yet"
    />
  )
}

/** Saves the open component as a Home shortcut; the app owns the list and its labels. */
interface CatalogFavoriteControl {
  active: boolean
  labels: { add: string; remove: string }
  onToggle: () => void
}

interface CatalogFocusPanelProps {
  backFocusRef: Ref<ComponentRef<typeof View>>
  favorite?: CatalogFavoriteControl
  focusedComponent: string | undefined
  onBack: () => void
}

const CatalogFocusPanel = ({
  backFocusRef,
  favorite,
  focusedComponent,
  onBack
}: CatalogFocusPanelProps): ReactElement | null => {
  if (focusedComponent) {
    const focusedCategory = componentCategories.find(
      category => category.value === getComponentCategory(focusedComponent)
    )

    return (
      <View style={styles.focusActions}>
        {focusedCategory ? <LumenBadge tone="accent">{focusedCategory.label}</LumenBadge> : null}
        <LumenButton intent="secondary" onPress={onBack} ref={backFocusRef} size="sm">
          Back to catalog
        </LumenButton>
        {favorite ? (
          <LumenButton
            accessibilityLiveRegion="polite"
            intent={favorite.active ? 'secondary' : 'quiet'}
            onPress={favorite.onToggle}
            size="sm"
          >
            {favorite.active ? favorite.labels.remove : favorite.labels.add}
          </LumenButton>
        ) : null}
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

  return null
}

interface CatalogDiscoveryProps {
  backFocusRef: Ref<ComponentRef<typeof View>>
  browseMode: ComponentsBrowseMode
  favorite?: CatalogFavoriteControl
  focusedComponent: string | undefined
  /** Live examples the gallery shows for the selected category; undefined while search lists names. */
  galleryCount: number | undefined
  onBack: () => void
  onBrowseModeChange: (mode: ComponentsBrowseMode) => void
  onCategoryChange: (category: ComponentCategory | 'all') => void
  onClear: () => void
  onQueryChange: (value: string) => void
  onSchemeChange: (scheme: PlaygroundColorScheme) => void
  query: string
  selectedCategory: ComponentCategory | 'all'
  visibleNames: readonly string[]
}

const CatalogDiscovery = ({
  backFocusRef,
  browseMode,
  favorite,
  focusedComponent,
  galleryCount,
  onBack,
  onBrowseModeChange,
  onCategoryChange,
  onClear,
  onQueryChange,
  onSchemeChange,
  query,
  selectedCategory,
  visibleNames
}: CatalogDiscoveryProps): ReactElement => {
  const theme = useLumenTheme()
  const themeToggle = getThemeToggleState(theme.scheme)

  const filtered = query.trim().length > 0 || selectedCategory !== 'all'

  return (
    <View style={styles.discovery}>
      <AppBar
        trailing={
          <LumenIconButton
            icon={themeToggle.icon}
            label={themeToggle.label}
            onPress={() => {
              onSchemeChange(themeToggle.scheme)
            }}
          />
        }
      />
      {focusedComponent && <ScreenHeader title={focusedComponent} />}

      {focusedComponent ? (
        <CatalogFocusPanel
          backFocusRef={backFocusRef}
          favorite={favorite}
          focusedComponent={focusedComponent}
          onBack={onBack}
        />
      ) : (
        <>
          <View style={styles.catalogMeta}>
            <LumenText variant="title" accessibilityRole="header">
              Library
            </LumenText>
            <LumenSegmentedControl
              label="Browse components as"
              onValueChange={value => {
                if (isComponentsBrowseMode(value)) onBrowseModeChange(value)
              }}
              options={[
                { label: 'List', value: 'list' },
                { label: 'Gallery', value: 'gallery' }
              ]}
              showLabel={false}
              testID="components-browse-mode"
              value={browseMode}
            />
          </View>

          <LumenSearchField onChangeText={onQueryChange} prompt="Search components" value={query} />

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
            <LumenText accessibilityLiveRegion="polite" style={{ flexShrink: 1 }} tone="soft" variant="label">
              {galleryCount === undefined
                ? `${visibleNames.length} ${visibleNames.length === 1 ? 'component' : 'components'}`
                : `${galleryCount} live ${galleryCount === 1 ? 'example' : 'examples'} · ${visibleNames.length} in catalog`}
            </LumenText>
            {filtered && (
              <LumenButton intent="quiet" onPress={onClear} size="sm">
                Reset filters
              </LumenButton>
            )}
            {galleryCount === undefined && !filtered && (
              <LumenText tone="muted" variant="caption">
                Web · iOS · Android
              </LumenText>
            )}
          </View>
        </>
      )}
    </View>
  )
}

/** Browse names first; only the selected detail mounts its interactive demonstrations. */
const CatalogGroups = ({
  originName,
  originRef,
  onSelectComponent,
  visibleNames
}: {
  originName: string | undefined
  originRef: Ref<ComponentRef<typeof View>>
  onSelectComponent: (name: string) => void
  visibleNames: readonly string[]
}): ReactElement => {
  const wide = useWideLayout()
  const { fontScale } = useWindowDimensions()
  const columns = wide && fontScale < 2 ? 2 : 1

  return (
    <View style={styles.sections}>
      {componentCategories.map(category => {
        const names = category.names.filter(name => visibleNames.includes(name))

        if (names.length === 0) return null

        return (
          <View key={category.value} style={styles.section}>
            <LumenSectionHeader subtitle={category.description} title={category.label} />
            <GroupedList
              accessibilityLabel={`${category.label} components`}
              columns={columns}
              rows={names.map(name => ({
                affordance: 'chevron',
                focusRef: name === originName ? originRef : undefined,
                key: name,
                onPress: () => {
                  onSelectComponent(name)
                },
                title: name
              }))}
            />
          </View>
        )
      })}
    </View>
  )
}

interface GalleryCardProps {
  children: ReactNode
  focusRef: Ref<ComponentRef<typeof View>> | undefined
  locale: PlaygroundLocale
  name: string
  onOpen: () => void
  twoUp: boolean
}

/** One live highlight: the interactive example in place, with a route to its full detail page. */
const GalleryCard = ({ children, focusRef, locale, name, onOpen, twoUp }: GalleryCardProps): ReactElement => {
  const theme = useLumenTheme()
  const [expanded, expand] = useState(false)
  const details = (
    <LumenIconButton
      icon={LumenChevronRightIconGraphic}
      label={`Open ${name} details`}
      intent="quiet"
      onPress={onOpen}
      ref={focusRef}
      size="sm"
    />
  )
  return (
    <LumenCard
      padding="md"
      style={[styles.galleryCard, twoUp && !expanded && styles.galleryCardTwoUp, { gap: theme.spacing.sm }]}
      testID={`gallery-card-${getComponentSlug(name)}`}
    >
      {hasAppearance(name) ? (
        <GalleryAppearance name={name} expanded={expanded} expand={expand} details={details} locale={locale} />
      ) : (
        <>
          <View style={styles.galleryCardHeader}>
            <LumenText accessibilityRole="header" style={{ flexShrink: 1 }} variant="label">
              {name}
            </LumenText>
            {details}
          </View>
          {children}
        </>
      )}
    </LumenCard>
  )
}

/**
 * The live gallery: a few interactive highlights per category, mounted in place, each with its detail
 * page, and every group ending in a route to that category's full catalog list.
 */
const CatalogGallery = ({
  category,
  locale,
  onBrowseCategory,
  onOpenComponent,
  originName,
  originRef,
  renderExample
}: {
  category: ComponentCategory | 'all'
  locale: PlaygroundLocale
  onBrowseCategory: (category: ComponentCategory) => void
  onOpenComponent: (name: string) => void
  originName: string | undefined
  originRef: Ref<ComponentRef<typeof View>>
  renderExample: (name: string) => ReactNode
}): ReactElement => {
  const wide = useWideLayout()
  const { fontScale } = useWindowDimensions()
  const twoUp = wide && fontScale < 2

  return (
    <View style={styles.sections} testID="components-gallery">
      <GalleryPreview locale={locale}>
        {componentCategories
          .filter(definition => category === 'all' || definition.value === category)
          .map(definition => {
            const names = getGalleryComponentNames(definition.value)

            if (names.length === 0) return null

            return (
              <View key={definition.value} style={styles.section}>
                {category === 'all' && (
                  <LumenSectionHeader count={String(definition.names.length)} title={definition.label} />
                )}
                <View style={styles.galleryGrid}>
                  {names.map(name => (
                    <GalleryCard
                      focusRef={name === originName ? originRef : undefined}
                      key={name}
                      locale={locale}
                      name={name}
                      onOpen={() => {
                        onOpenComponent(name)
                      }}
                      twoUp={twoUp}
                    >
                      {hasAppearance(name) ? null : renderExample(name)}
                    </GalleryCard>
                  ))}
                </View>
                <LumenButton
                  intent="secondary"
                  onPress={() => {
                    onBrowseCategory(definition.value)
                  }}
                  size="sm"
                  style={{ alignSelf: 'flex-start' }}
                >
                  {`Browse all ${definition.names.length} ${definition.label} components`}
                </LumenButton>
              </View>
            )
          })}
      </GalleryPreview>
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
  /** Names saved as Home shortcuts; with `onToggleFavorite`, a detail page can add or remove itself. */
  favoriteLabels?: CatalogFavoriteControl['labels']
  favorites?: readonly string[]
  initialCategory: ComponentCategory | 'all'
  /** Opens this component's detail on mount, as a Home shortcut does. Web launch links still win. */
  initialComponent?: string
  /** Language of the gallery's style names and sample labels. Defaults to English. */
  locale?: PlaygroundLocale
  onCategoryChange: (category: ComponentCategory | 'all') => void
  /** Called whenever a detail page opens, so the app can list recent components. */
  onOpenComponent?: (name: string) => void
  onSchemeChange: (scheme: PlaygroundColorScheme) => void
  onThemePresetChange: (preset: ThemePreset) => void
  onToggleFavorite?: (name: string) => void
  themePreset: ThemePreset
}

export const ComponentsScreen = ({
  favoriteLabels = { add: 'Add to favorites', remove: 'Remove from favorites' },
  favorites = [],
  initialCategory,
  initialComponent: shortcutComponent = '',
  locale = 'en',
  onCategoryChange,
  onOpenComponent,
  onSchemeChange,
  onThemePresetChange,
  onToggleFavorite,
  themePreset
}: ComponentsScreenProps): ReactElement => {
  const theme = useLumenTheme()
  const art = useDemoArt()
  const wide = useWideLayout()
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const sheetInsets = useSafeAreaInsets()
  const [initialComponent] = useState(() => getInitialComponentQuery() || shortcutComponent)
  const backFocusRef = useRef<ComponentRef<typeof View>>(null)
  const originRef = useRef<ComponentRef<typeof View>>(null)
  const [originName, setOriginName] = useState(() => getComponentName(initialComponent))
  const browseOffsetRef = useRef(0)
  const pendingFocusRef = useRef<'catalog' | 'detail' | null>(null)
  const embedded = isEmbeddedPreview()
  const [email, setEmail] = useState('hello@lumen.dev')
  const [projectSearch, setProjectSearch] = useState('')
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

  const [focusedComponent, setFocusedComponent] = useState(() => getComponentName(initialComponent))
  const [query, setQuery] = useState(() => (getComponentName(initialComponent) ? '' : initialComponent))

  const [selectedCategory, setSelectedCategory] = useState<ComponentCategory | 'all'>(() => {
    const category = getWebQueryParameter('category')

    return isComponentCategory(category) ? category : initialCategory
  })

  const [browseMode, setBrowseMode] = useState<ComponentsBrowseMode>(() => {
    const mode = getWebQueryParameter('mode')

    return isComponentsBrowseMode(mode) ? mode : 'list'
  })

  const [saved, setSaved] = useState(false)
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [releaseNotes, setReleaseNotes] = useState(true)
  const [selectedPlatforms, setSelectedPlatforms] = useState<'all' | 'none' | 'some'>('some')
  const [dismissedToasts, setDismissedToasts] = useState<readonly string[]>([])
  const [profile, setProfile] = useState('balanced')
  const [region, setRegion] = useState('americas')
  const [speedRange, setSpeedRange] = useState<readonly [number, number]>([2_000, 4_000])
  const [minimumSpeed, setMinimumSpeed] = useState(2_400)
  const [density, setDensity] = useState('comfortable')
  const [selectedListRow, setSelectedListRow] = useState('lumen')
  const [appearanceIndex, setAppearanceIndex] = useState(0)
  const [detailsExpanded, setDetailsExpanded] = useState(true)
  const [showBanner, setShowBanner] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [designSelected, setDesignSelected] = useState(true)
  const [linkOpened, setLinkOpened] = useState(false)
  const [dialogVisible, setDialogVisible] = useState(initialComponent === 'Alert dialog')
  const [sheetVisible, setSheetVisible] = useState(initialComponent === 'Sheet')
  const [activeTab, setActiveTab] = useState('overview')
  const [navigationValue, setNavigationValue] = useState('components')
  const [navigationVisible, setNavigationVisible] = useState(true)
  const [lastAction, setLastAction] = useState('No overlay action yet')

  // Capture links remain direct; ordinary search lists matching names until the user opens one.
  const exactQuery =
    embedded &&
    view === 'catalog' &&
    initialComponent.length > 0 &&
    (focusedComponent !== undefined || query === initialComponent)

  const visibleNames = useMemo(
    () => getVisibleComponentNames(query, selectedCategory, exactQuery),
    [exactQuery, query, selectedCategory]
  )

  const isCatalogVisible = (name: string): boolean => {
    if (focusedComponent) return name === focusedComponent

    return embedded && visibleNames.includes(name)
  }

  // Search always lists matching names, so the live gallery shows only while browsing without a query.
  const galleryMode = !embedded && browseMode === 'gallery' && query.trim().length === 0
  const galleryActive = galleryMode && !focusedComponent
  const galleryNames = getGalleryComponentNames(selectedCategory)

  useEffect(() => {
    const destination = pendingFocusRef.current

    if (!destination) return

    const returningToCatalog = destination === 'catalog' && focusedComponent === undefined

    pendingFocusRef.current = null

    scrollRef.current?.scrollTo({ animated: false, y: returningToCatalog ? browseOffsetRef.current : 0 })

    const frame = requestAnimationFrame(() => {
      focusPlaygroundControl(returningToCatalog ? originRef.current : backFocusRef.current)
    })

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [focusedComponent])

  const selectCategory = (category: ComponentCategory | 'all'): void => {
    scrollRef.current?.scrollTo({ animated: false, y: 0 })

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
    setFocusedComponent(undefined)
    setQuery('')

    selectCategory('all')

    updateWebQueryParameter('component', '')
  }

  const backToCatalog = useCallback((): void => {
    pendingFocusRef.current = 'catalog'

    setFocusedComponent(undefined)

    updateWebQueryParameter('component', query)
  }, [query])

  useEffect(() => {
    if (
      Platform.OS !== 'android' ||
      embedded ||
      view !== 'catalog' ||
      !focusedComponent ||
      dialogVisible ||
      sheetVisible
    )
      return

    // Native modals own Back through onRequestClose; later overlay listeners retain priority.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      backToCatalog()

      return true
    })

    return () => {
      subscription.remove()
    }
  }, [backToCatalog, dialogVisible, embedded, focusedComponent, sheetVisible, view])

  const openComponent = (name: string): void => {
    Keyboard.dismiss()

    setOriginName(name)
    pendingFocusRef.current = 'detail'

    setFocusedComponent(name)

    updateWebQueryParameter('component', name)

    onOpenComponent?.(name)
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

  const changeBrowseMode = (mode: ComponentsBrowseMode): void => {
    scrollRef.current?.scrollTo({ animated: false, y: 0 })

    setBrowseMode(mode)

    updateWebQueryParameter('mode', mode === 'gallery' ? 'gallery' : '')
  }

  /**
   * Every demonstration, gated by `isVisible`. The catalog passes one predicate for the open detail or
   * embed; each gallery card passes its own name with `scoped`, so composed sections show only that
   * example instead of their whole group.
   */
  const createSections = (isVisible: (name: string) => boolean, scoped: boolean): DemoSection[] => {
    const isAnyVisible = (...names: readonly string[]): boolean => names.some(isVisible)

    // A focused detail, in the app or an embedded preview, shows only the chosen control; category
    // embeds keep the composed section, and gallery cards keep only their own example.
    const showExample = (...names: readonly string[]): boolean => {
      if (focusedComponent) return names.includes(focusedComponent)

      return !scoped || names.some(isVisible)
    }

    return [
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
            <Visibility visible={showExample('Icon')}>
              <LumenIcon label="Search" icon={LumenSearchIconGraphic} />
              <LumenIcon label="Complete" icon={LumenCircleCheckIconGraphic} />
              <LumenIcon label="GitHub" icon={LumenBrandGithubIconGraphic} />
              <LumenIcon label="Settings" icon={LumenSettingsIconGraphic} size="lg" />
            </Visibility>
            <Visibility visible={showExample('Icon button')}>
              <LumenIconButton label="Search the catalog" icon={LumenSearchIconGraphic} onPress={clearCatalogFocus} />
              <LumenIconButton intent="outline" label="Settings" icon={LumenSettingsIconGraphic} />
              <LumenIconButton intent="secondary" label="Notifications" icon={LumenBellIconGraphic} />
              <LumenIconButton intent="primary" label="Add component" icon={LumenPlusIconGraphic} />
              <LumenIconButton intent="quiet" label="Delete component" icon={LumenTrashIconGraphic} tone="danger" />
              <LumenIconButton disabled label="Share unavailable" icon={LumenShareIconGraphic} />
            </Visibility>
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
            <Visibility visible={showExample('Graphic', 'Backdrop')}>
              <View style={styles.visualGrid}>
                <Visibility visible={showExample('Graphic')}>
                  <LumenCard style={styles.visualCard} variant="muted">
                    <LumenGraphic label="Orbit graphic with a package icon" size="sm" tone="brand" variant="orbit">
                      <LumenIcon decorative icon={LumenPackageIconGraphic} size="lg" />
                    </LumenGraphic>
                    <LumenText variant="label">Graphic</LumenText>
                  </LumenCard>
                </Visibility>
                <Visibility visible={showExample('Backdrop')}>
                  <LumenCard style={styles.visualCard} variant="muted">
                    <LumenBackdrop intensity="strong" style={{ width: '100%' }} tone="accent" variant="dots">
                      <View style={{ alignItems: 'center', gap: theme.spacing.sm, padding: theme.spacing.xl }}>
                        <LumenIcon decorative icon={LumenSparklesIconGraphic} size="lg" />
                        <LumenText variant="label">Backdrop</LumenText>
                      </View>
                    </LumenBackdrop>
                  </LumenCard>
                </Visibility>
              </View>
            </Visibility>
            <Visibility visible={showExample('Illustration')}>
              <View style={styles.row}>
                <LumenIllustration label="Empty inbox" size="sm" variant="empty" />
                <LumenIllustration label="Successful operation" size="sm" variant="success" />
                <LumenIllustration label="Operation failed" size="sm" variant="error" />
                <LumenIllustration label="Device is offline" size="sm" variant="offline" />
              </View>
            </Visibility>
            <Visibility visible={showExample('Image')}>
              <LumenImage
                aspectRatio={16 / 9}
                fit="cover"
                label="Violet hills under a soft sun"
                radius="md"
                source={art.landscape}
              />
            </Visibility>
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
        names: ['Button', 'Button group', 'Chip', 'Text link'],
        title: 'Buttons',
        description: 'Press each intent and inspect disabled and loading states.',
        content: (
          <>
            <Visibility visible={showExample('Button')}>
              <View style={styles.stack} testID="component-button">
                <View style={styles.row}>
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
                  <LumenButton intent="outline">Outline</LumenButton>
                  <LumenButton intent="quiet">Quiet</LumenButton>
                </View>
                <View style={styles.row}>
                  <LumenButton intent="quiet" tone="danger">
                    Remove draft
                  </LumenButton>
                  <LumenButton tone="danger">Delete project</LumenButton>
                  <LumenButton intent="secondary" tone="success">
                    Approve
                  </LumenButton>
                  <LumenButton tone="success">Publish update</LumenButton>
                </View>
                <View style={styles.row}>
                  <LumenButton size="sm">Small</LumenButton>
                  <LumenButton>Default size</LumenButton>
                  <LumenButton size="lg">Large</LumenButton>
                  <LumenIconButton intent="outline" label="Settings" icon={LumenSettingsIconGraphic} />
                </View>
                <View style={styles.row}>
                  <LumenButton loading>Saving</LumenButton>
                  <LumenButton disabled>Disabled</LumenButton>
                  <LumenButton disabled intent="outline">
                    Unavailable
                  </LumenButton>
                </View>
              </View>
            </Visibility>
            <Visibility visible={showExample('Button group')}>
              <LumenButtonGroup style={styles.row}>
                <LumenButton
                  onPress={() => {
                    setSaved(true)
                  }}
                >
                  Publish
                </LumenButton>
                <LumenButton intent="outline">Preview</LumenButton>
                <LumenButton
                  intent="quiet"
                  onPress={() => {
                    setSaved(false)
                  }}
                >
                  Discard
                </LumenButton>
              </LumenButtonGroup>
            </Visibility>
            <Visibility visible={showExample('Chip')}>
              <View style={styles.row}>
                <LumenChip
                  label="Design"
                  onPress={() => {
                    setDesignSelected(previous => !previous)
                  }}
                  selected={designSelected}
                />
                <LumenChip
                  label="Engineering"
                  onPress={() => {
                    setSaved(previous => !previous)
                  }}
                  selected={saved}
                />
                <LumenChip disabled label="Research" onPress={() => undefined} selected={false} />
              </View>
            </Visibility>
            <Visibility visible={showExample('Text link')}>
              <View style={styles.stack} testID="component-text-link">
                <LumenLink href="https://lumen.santi020k.com/docs">Read the documentation</LumenLink>
                <LumenLink
                  onPress={() => {
                    setLinkOpened(true)
                  }}
                >
                  Open release notes
                </LumenLink>
                <LumenLink disabled>Archived guide</LumenLink>
                <LumenText tone="muted" variant="caption">
                  {linkOpened ? 'Opened release notes in the app' : 'No in-app link opened'}
                </LumenText>
              </View>
            </Visibility>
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
              <Visibility visible={showExample('Alert dialog')}>
                <LumenButton
                  intent="outline"
                  onPress={() => {
                    setDialogVisible(true)
                  }}
                >
                  Open alert dialog
                </LumenButton>
              </Visibility>
              <Visibility visible={showExample('Sheet')}>
                <LumenButton
                  intent="outline"
                  onPress={() => {
                    setSheetVisible(true)
                  }}
                >
                  Open sheet
                </LumenButton>
              </Visibility>
              <Visibility visible={showExample('Menu')}>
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
                  trigger={<LumenIcon decorative icon={LumenEllipsisIconGraphic} size="md" />}
                />
              </Visibility>
              <Visibility visible={showExample('Share button')}>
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
              </Visibility>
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
              {/* Field-to-field spacing stays larger than each label-to-field gap. */}
              <View style={styles.fieldStack}>
                <LumenFieldGroup label="Workspace name">
                  <LumenTextField placeholder="Acme design team" />
                </LumenFieldGroup>
                <LumenTextarea label="Workspace notes" onChangeText={setNotes} placeholder="Add notes" value={notes} />
                <LumenToggle
                  description="Show experimental examples in this local gallery."
                  label="Experimental examples"
                  onValueChange={setNotificationsEnabled}
                  value={notificationsEnabled}
                />
              </View>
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
            <Visibility
              visible={showExample(
                'Number field',
                'Time field',
                'Autocomplete',
                'Multi select',
                'Password field',
                'Input OTP',
                'Image comparison'
              )}
            >
              <AdvancedInputExamples isVisible={isVisible} />
            </Visibility>
            <MediaWorkspaceExamples isVisible={isVisible} />
            <Visibility visible={isAnyVisible(...formFieldNames)}>
              <Visibility visible={isVisible('Search field') && (!embedded || focusedComponent === 'Search field')}>
                <View testID="component-search-field">
                  <LumenSearchField onChangeText={setProjectSearch} prompt="Find a project" value={projectSearch} />
                </View>
              </Visibility>
              <Visibility visible={showExample('Text field')}>
                <View style={styles.fieldStack} testID="component-text-field">
                  <LumenFieldGroup label="Email address">
                    <LumenTextField
                      autoCapitalize="none"
                      keyboardType="email-address"
                      onChangeText={setEmail}
                      value={email}
                    />
                  </LumenFieldGroup>
                  <LumenFieldGroup label="Project name">
                    <LumenTextField placeholder="My native project" />
                  </LumenFieldGroup>
                  <LumenFieldGroup errorMessage="Use lowercase letters, numbers and hyphens." label="Project slug">
                    <LumenTextField autoCapitalize="none" value="lumen playground" />
                  </LumenFieldGroup>
                  <LumenFieldGroup label="Workspace ID">
                    <LumenTextField editable={false} value="ws-4f82" />
                  </LumenFieldGroup>
                  <LumenFieldGroup description="Set by your organization." label="Region">
                    <LumenTextField readOnly value="Americas" />
                  </LumenFieldGroup>
                </View>
              </Visibility>
              <Visibility visible={showExample('Textarea')}>
                <LumenTextarea
                  description="Summarize the native release."
                  label="Release notes"
                  onChangeText={setNotes}
                  value={notes}
                />
              </Visibility>
              <Visibility visible={showExample('Date field')}>
                <LumenDateField
                  description="Choose the planned native release date."
                  label="Release date"
                  minimumDate={new Date(2026, 8, 1)}
                  onValueChange={setReleaseDate}
                  value={releaseDate}
                />
              </Visibility>
              <Visibility visible={showExample('Date range field')}>
                <LumenDateRangeField
                  description="The end date cannot precede the start date."
                  label="Reporting period"
                  minimumDate={new Date(2026, 8, 1)}
                  onValueChange={setReportingRange}
                  value={reportingRange}
                />
              </Visibility>
              <Visibility visible={showExample('Phone input')}>
                <LumenPhoneInput
                  description={phoneNumber.e164 ?? 'Add the full hospital or OB number.'}
                  label="Hospital or OB phone number"
                  locale="en-US"
                  onValueChange={setPhoneNumber}
                  value={phoneNumber}
                />
              </Visibility>
              <Visibility visible={showExample('Picker')}>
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
              </Visibility>
              <Visibility visible={showExample('Slider')}>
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
              </Visibility>
              <Visibility visible={showExample('Range slider')}>
                <View style={styles.fieldStack} testID="component-range-slider">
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
                    step={10}
                    startLabel="Mínimo"
                    endLabel="Máximo"
                    formatValue={value => `${value} %`}
                  />
                </View>
              </Visibility>
              <Visibility visible={showExample('Field group')}>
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
              </Visibility>
              <Visibility visible={showExample('Toggle')}>
                <LumenToggle
                  description="Example state only. The playground does not register for notifications."
                  label="Demo notification preference"
                  onValueChange={setNotificationsEnabled}
                  value={notificationsEnabled}
                />
              </Visibility>
              <Visibility visible={showExample('Settings row')}>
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
                    graphic={<LumenIcon decorative icon={LumenRefreshCwIconGraphic} size="md" />}
                    title="Demo automatic updates"
                  />
                  <LumenSettingsRow
                    title="Appearance"
                    description="Navigation row: press to cycle the demo value"
                    control={<LumenText tone="muted">{demoAppearanceValues[appearanceIndex]}</LumenText>}
                    graphic={<LumenIcon decorative icon={LumenSunMoonIconGraphic} size="md" />}
                    onPress={() => {
                      setAppearanceIndex(index => (index + 1) % demoAppearanceValues.length)
                    }}
                  />
                </LumenSettingsGroup>
              </Visibility>
              <Visibility visible={showExample('Checkbox')}>
                <View style={styles.choiceStack} testID="component-checkbox">
                  <LumenCheckbox
                    checked={termsAccepted}
                    description="Required before publishing this native component set."
                    label="Confirm accessibility review"
                    onCheckedChange={setTermsAccepted}
                  />
                  <LumenCheckbox
                    checked={releaseNotes}
                    label="Email me release notes"
                    onCheckedChange={setReleaseNotes}
                  />
                  <LumenCheckbox
                    checked={selectedPlatforms === 'all'}
                    description={selectedPlatforms === 'some' ? '2 of 3 platforms selected' : undefined}
                    indeterminate={selectedPlatforms === 'some'}
                    label="All platforms"
                    onCheckedChange={checked => {
                      setSelectedPlatforms(checked ? 'all' : 'none')
                    }}
                  />
                  <LumenCheckbox
                    checked={false}
                    description="Available on paid workspaces."
                    disabled
                    label="Sync to cloud"
                    onCheckedChange={() => undefined}
                  />
                </View>
              </Visibility>
              <Visibility visible={showExample('Radio group')}>
                <LumenRadioGroup
                  testID="component-radio-group"
                  label="Performance profile"
                  onValueChange={setProfile}
                  options={[
                    { description: 'Reduce background activity.', label: 'Quiet', value: 'quiet' },
                    { description: 'Recommended for most projects.', label: 'Balanced', value: 'balanced' },
                    { description: 'Prioritize responsiveness.', label: 'Performance', value: 'performance' }
                  ]}
                  value={profile}
                />
              </Visibility>
              <Visibility visible={showExample('Segmented control')}>
                <LumenSegmentedControl
                  testID="component-segmented-control"
                  label="Control density"
                  onValueChange={setDensity}
                  options={[
                    { label: 'Compact', value: 'compact' },
                    { label: 'Comfortable', value: 'comfortable' },
                    { disabled: true, label: 'Spacious', value: 'spacious' }
                  ]}
                  value={density}
                />
              </Visibility>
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
          <View style={styles.feedbackStack}>
            <Visibility visible={showExample('Badge')}>
              <View style={styles.stack} testID="component-badge">
                <View style={styles.row}>
                  <LumenBadge>Neutral</LumenBadge>
                  <LumenBadge tone="success">Ready</LumenBadge>
                  <LumenBadge tone="warning">Review</LumenBadge>
                  <LumenBadge tone="danger">Blocked</LumenBadge>
                </View>
                <View style={styles.row}>
                  <LumenBadge variant="solid">New</LumenBadge>
                  <LumenBadge tone="success" variant="solid">
                    Live
                  </LumenBadge>
                  <LumenBadge variant="outline">Draft</LumenBadge>
                  <LumenBadge tone="danger" variant="outline">
                    Overdue
                  </LumenBadge>
                </View>
              </View>
            </Visibility>
            <Visibility visible={isVisible('Divider')}>
              <View style={{ gap: theme.spacing.md, width: '100%' }}>
                <LumenText variant="label">Workspace</LumenText>
                <LumenDivider />
                <LumenText tone="soft">Project settings</LumenText>
              </View>
            </Visibility>
            <Visibility visible={showExample('Spinner')}>
              <View style={styles.row}>
                <LumenSpinner accessibilityLabel="Loading component data" />
                <LumenSpinner accessibilityLabel="Loading the catalog" size="large" />
                <LumenText tone="muted" variant="caption">
                  Loading component data
                </LumenText>
              </View>
            </Visibility>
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
            <Visibility visible={showExample('Alert')}>
              <View style={styles.stack} testID="component-alert">
                <LumenAlert>
                  <LumenAlertTitle>Sync is scheduled</LumenAlertTitle>
                  <LumenAlertDescription>Native catalogs refresh every night at 02:00.</LumenAlertDescription>
                </LumenAlert>
                <LumenAlert variant="success">
                  <LumenAlertTitle>Playground is ready</LumenAlertTitle>
                  <LumenAlertDescription>The same screen can run on web, iOS, and Android.</LumenAlertDescription>
                </LumenAlert>
                <LumenAlert variant="warning">
                  <LumenAlertTitle>Review pending</LumenAlertTitle>
                  <LumenAlertDescription>Two components still need an accessibility check.</LumenAlertDescription>
                </LumenAlert>
                <LumenAlert variant="destructive">
                  <LumenAlertTitle>Publishing failed</LumenAlertTitle>
                  <LumenAlertDescription>The release token expired. Sign in again to retry.</LumenAlertDescription>
                </LumenAlert>
              </View>
            </Visibility>
            <Visibility visible={showExample('Banner')}>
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
                  intent="quiet"
                  onPress={() => {
                    setShowBanner(true)
                  }}
                  size="sm"
                >
                  Restore banner
                </LumenButton>
              )}
            </Visibility>
            <Visibility visible={showExample('Toast')}>
              <View style={styles.stack} testID="component-toast">
                {(
                  [
                    {
                      description: 'All shared native catalogs were updated.',
                      id: 'saved',
                      title: 'Changes saved',
                      variant: 'success'
                    },
                    { description: 'Uploading 3 screenshots to the docs.', id: 'sync', title: 'Syncing captures' },
                    {
                      description: 'Storage is 90% full. Archive old releases soon.',
                      id: 'storage',
                      title: 'Storage almost full',
                      variant: 'warning'
                    },
                    {
                      description: 'Check your connection and try again.',
                      id: 'failed',
                      title: 'Upload failed',
                      variant: 'destructive'
                    }
                  ] as const
                )
                  .filter(toast => !dismissedToasts.includes(toast.id))
                  .map(toast => (
                    <LumenToast
                      description={toast.description}
                      key={toast.id}
                      onDismiss={() => {
                        setDismissedToasts(previous => [...previous, toast.id])
                      }}
                      title={toast.title}
                      {...('variant' in toast ? { variant: toast.variant } : {})}
                    />
                  ))}
                {dismissedToasts.length > 0 ? (
                  <LumenButton
                    intent="quiet"
                    onPress={() => {
                      setDismissedToasts([])
                    }}
                    size="sm"
                  >
                    Restore toasts
                  </LumenButton>
                ) : null}
              </View>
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
          <LumenCard testID="component-card">
            <View style={styles.cardHeader}>
              <LumenText variant="label">Release checklist</LumenText>
              <LumenText tone="muted" variant="caption">
                Native catalog · updated 2 hours ago
              </LumenText>
            </View>
            <LumenText tone="soft">
              Review accessibility, tokens, and screenshots before publishing the native components.
            </LumenText>
            <LumenDivider />
            <View style={styles.cardFooter}>
              <LumenBadge tone={saved ? 'success' : 'neutral'}>{saved ? 'Saved' : 'Draft'}</LumenBadge>
              <View style={styles.row}>
                <LumenButton
                  intent="quiet"
                  onPress={() => {
                    setSaved(false)
                  }}
                  size="sm"
                >
                  Discard
                </LumenButton>
                <LumenButton
                  onPress={() => {
                    setSaved(true)
                  }}
                  size="sm"
                >
                  Save
                </LumenButton>
              </View>
            </View>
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
            <LumenButton disabled={refreshing} intent="quiet" onPress={refreshCatalog} size="sm">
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
            <LumenProgress label="Documentation coverage" segments={8} value={86} />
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
            <Visibility visible={showExample('Skeleton')}>
              <View style={styles.row}>
                <LumenSkeleton height={44} shape="circle" width={44} />
                <View style={{ flex: 1, gap: theme.spacing.sm }}>
                  <LumenSkeleton height={16} label="Loading profile" width="72%" />
                  <LumenSkeleton height={12} width="48%" />
                </View>
              </View>
            </Visibility>
            <Visibility visible={showExample('Disclosure')}>
              <LumenDisclosure
                description="Press the header to verify native expanded state."
                expanded={detailsExpanded}
                onExpandedChange={setDetailsExpanded}
                title="Implementation notes"
              >
                <LumenText tone="soft">Each adapter owns its native rendering and focus behavior.</LumenText>
              </LumenDisclosure>
            </Visibility>
          </>
        )
      },
      {
        key: 'error-state',
        names: ['Error state'],
        title: 'Error state',
        description: 'A recoverable error with application-owned actions and a safe support reference.',
        content: (
          <LumenErrorState
            actions={
              <>
                <LumenButton onPress={clearCatalogFocus}>Try again</LumenButton>
                <LumenButton
                  intent="secondary"
                  onPress={() => {
                    openExternalURL('https://lumen.santi020k.com/docs/react-native')
                  }}
                >
                  Open help
                </LumenButton>
              </>
            }
            description="The project service returned an error. Your changes are safe on this device."
            kind="error"
            reference="REQ-4F82"
            testID="component-error-state"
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
            <Visibility visible={showExample('Section header')}>
              <LumenSectionHeader
                actions={
                  <LumenButton
                    intent="secondary"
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
            </Visibility>
            <Visibility visible={showExample('Stat', 'Gauge')}>
              <View style={styles.statGrid}>
                <Visibility visible={showExample('Stat')}>
                  <LumenStat
                    detail="Across three adapters"
                    label="Shared components"
                    trend={{ label: '+6 this release', direction: 'up', tone: 'success' }}
                    style={styles.statItem}
                    value={String(componentNames.length)}
                  />
                  <LumenStat
                    detail="All repository gates"
                    label="Verification"
                    style={styles.statItem}
                    value="Passing"
                  />
                </Visibility>
                <Visibility visible={showExample('Gauge')}>
                  <View style={styles.statItem} testID="component-gauge">
                    <LumenGauge label="Platform readiness" tone="success" value={57} valueLabel="57 shared" />
                    <LumenGauge
                      label="Segmented readiness"
                      tone="success"
                      value={62.5}
                      valueLabel="62.5%"
                      segments={8}
                    />
                  </View>
                </Visibility>
              </View>
            </Visibility>
            <Visibility visible={showExample('Avatar')}>
              <View style={styles.row} testID="component-avatar">
                <LumenAvatar label="Ana Ruiz" size="lg" source={art.portrait} />
                <LumenAvatar fallback="LU" label="Lumen UI" rounded size="lg" />
                <LumenAvatar label="Sam Lee" rounded source={art.portrait} />
                <LumenAvatar fallback="SM" label="Santiago Molina" />
                <LumenAvatar fallback="AR" label="Ana Ruiz" size="sm" />
              </View>
            </Visibility>
            <Visibility visible={showExample('List row')}>
              <View testID="component-list-row">
                <LumenListRow
                  leading={<LumenIcon decorative icon={LumenFolderIconGraphic} />}
                  onPress={() => {
                    setSelectedListRow('lumen')
                  }}
                  selected={selectedListRow === 'lumen'}
                  trailing={<LumenBadge tone={saved ? 'success' : 'neutral'}>{saved ? 'Saved' : 'Draft'}</LumenBadge>}
                >
                  <LumenText variant="label">Lumen UI</LumenText>
                  <LumenText tone="muted" variant="caption">
                    Native design system
                  </LumenText>
                </LumenListRow>
                <LumenListRow
                  leading={<LumenAvatar label="Ana Ruiz" size="sm" source={art.portrait} />}
                  onPress={() => {
                    setSelectedListRow('ana')
                  }}
                  selected={selectedListRow === 'ana'}
                  trailing={
                    <LumenText tone="muted" variant="caption">
                      2h
                    </LumenText>
                  }
                >
                  <LumenText variant="label">Ana Ruiz</LumenText>
                  <LumenText tone="muted" variant="caption">
                    Reviewed the release checklist
                  </LumenText>
                </LumenListRow>
                <LumenListRow
                  leading={<LumenIcon decorative icon={LumenSettingsIconGraphic} />}
                  onPress={() => {
                    setSelectedListRow('settings')
                  }}
                  selected={selectedListRow === 'settings'}
                  trailing={<LumenIcon decorative icon={LumenChevronRightIconGraphic} />}
                >
                  <LumenText variant="label">Workspace settings</LumenText>
                </LumenListRow>
                <LumenListRow leading={<LumenIcon decorative icon={LumenArchiveIconGraphic} />}>
                  <LumenText variant="label">Archived projects</LumenText>
                  <LumenText tone="muted" variant="caption">
                    Static row: no press action
                  </LumenText>
                </LumenListRow>
              </View>
            </Visibility>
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
            <Visibility visible={showExample('Navigation bar')}>
              <LumenNavigationBar
                items={demoNavigationItems}
                onReselect={value => {
                  setLastAction(`Reselected ${value}`)
                }}
                onValueChange={setNavigationValue}
                value={navigationValue}
              />
            </Visibility>
            <Visibility visible={showExample('Navigation accessory')}>
              <LumenNavigationAccessory>
                <LumenText variant="label">3 components updated</LumenText>
              </LumenNavigationAccessory>
            </Visibility>
            <Visibility visible={showExample('Collapsible navigation bar')}>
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
                intent="quiet"
                onPress={() => {
                  setNavigationVisible(previous => !previous)
                }}
                size="sm"
              >
                {navigationVisible ? 'Hide navigation' : 'Show navigation'}
              </LumenButton>
            </Visibility>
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
  }

  const visibleSections = galleryActive
    ? []
    : createSections(isCatalogVisible, false)
        .filter(section => section.names.some(isCatalogVisible))
        .sort((first, second) => getComponentCatalogIndex(first.names) - getComponentCatalogIndex(second.names))

  const renderGalleryExample = (name: string): ReactNode =>
    createSections(candidate => candidate === name, true)
      .filter(section => section.names.includes(name))
      .map(section => <Fragment key={section.key}>{section.content}</Fragment>)

  return (
    <LumenSurface padding="none" radius="none" style={styles.screen} tone="canvas">
      <ScrollView
        ref={scrollRef}
        onScroll={event => {
          if (!focusedComponent && pendingFocusRef.current !== 'catalog') {
            browseOffsetRef.current = event.nativeEvent.contentOffset.y
          }
        }}
        scrollEventThrottle={16}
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
            backFocusRef={backFocusRef}
            browseMode={browseMode}
            galleryCount={galleryActive ? galleryNames.length : undefined}
            onBrowseModeChange={changeBrowseMode}
            favorite={
              focusedComponent && onToggleFavorite
                ? {
                    active: favorites.includes(focusedComponent),
                    labels: favoriteLabels,
                    onToggle: () => {
                      onToggleFavorite(focusedComponent)
                    }
                  }
                : undefined
            }
            focusedComponent={focusedComponent}
            onBack={backToCatalog}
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
            query={query}
            selectedCategory={selectedCategory}
            visibleNames={visibleNames}
          />
        </Visibility>

        <Visibility visible={!focusedComponent && visibleNames.length === 0}>
          <LumenEmptyState
            actions={
              <LumenButton intent="secondary" onPress={clearCatalogFocus}>
                Reset search
              </LumenButton>
            }
            description="Try another component name, or reset the search and category."
            graphic={<LumenIcon decorative icon={LumenSearchXIconGraphic} size="lg" />}
            title="No matching component"
          />
        </Visibility>

        {/* Keep live values and the previous scroll target while a full demo is open. */}
        {galleryMode && (
          <View
            style={galleryActive ? undefined : { display: 'none' }}
            accessibilityElementsHidden={!galleryActive}
            importantForAccessibility={galleryActive ? 'auto' : 'no-hide-descendants'}
          >
            <CatalogGallery
              category={selectedCategory}
              locale={locale}
              onBrowseCategory={category => {
                changeBrowseMode('list')

                selectCategory(category)
              }}
              onOpenComponent={openComponent}
              originName={originName}
              originRef={originRef}
              renderExample={renderGalleryExample}
            />
          </View>
        )}
        {!galleryActive && !embedded && !focusedComponent && (
          <CatalogGroups
            onSelectComponent={openComponent}
            originName={originName}
            originRef={originRef}
            visibleNames={visibleNames}
          />
        )}
        {(embedded || Boolean(focusedComponent)) && (
          <View style={styles.sections}>
            {visibleSections.map(section => (
              <ComponentSection description={section.description} key={section.key} title={section.title}>
                {section.content}
              </ComponentSection>
            ))}
          </View>
        )}
      </ScrollView>
    </LumenSurface>
  )
}
