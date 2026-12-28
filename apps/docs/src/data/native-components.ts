// cspell:words vararg
import nativeRegistry from '../../../../registry/native-components.json' with { type: 'json' }
import { arkuiComponentExamples } from './arkui-components.generated.ts'
/** Native platforms that have their own documentation section and component routes. */
export type NativePlatformId = 'android' | 'apple' | 'react-native'

/**
 * Every native platform with component usage data. HarmonyOS (ArkUI) is a pilot on ohpm
 * that covers the phone/tablet catalog and has no dedicated documentation routes yet.
 */
export type NativeCatalogPlatformId = NativePlatformId | 'harmonyos'

export type NativeComponentCategory =
  | 'AI'
  | 'Actions'
  | 'Data display'
  | 'Feedback'
  | 'Forms'
  | 'Foundations'
  | 'Layout'
  | 'Navigation'
  | 'WidgetKit'
  | 'macOS utilities'

type AppleEcosystemTargetId = 'ios' | 'ipad' | 'macos' | 'tvos' | 'visionos' | 'watchos'

interface AppleEcosystemTarget {
  id: AppleEcosystemTargetId
  label: string
  minimumVersion: string
}

interface NativeApiRow {
  defaultValue: string
  description: string
  name: string
  values: string
}

type NativeComponentMaturity = 'Experimental' | 'Pilot' | 'Supported'

/** One named, self-contained usage example for a native platform. */
interface NativeExample {
  code: string
  description?: string
  id: string
  label: string
}

/** A single example string, or several named examples, for one platform. */
type NativeExampleSource = string | readonly NativeExample[]

interface NativeComponentImplementation {
  api: NativeApiRow[]
  appleAvailability?: AppleEcosystemTarget[]
  /** The first example's code, kept for consumers that read a single snippet. */
  example: string
  examples: readonly NativeExample[]
  exportName: string
  language: 'arkts' | 'kotlin' | 'swift' | 'tsx'
  maturity: NativeComponentMaturity
  packageName?: 'LumenPhone' | 'LumenUI' | 'LumenWidgetUI'
  platform: NativeCatalogPlatformId
}

export interface NativeComponentDoc {
  accessibility: string
  category: NativeComponentCategory
  guidance: string
  implementations: Partial<Record<NativeCatalogPlatformId, NativeComponentImplementation>>
  name: string
  slug: string
  summary: string
}

type PlatformValue = string | Partial<Record<NativeCatalogPlatformId, string>>

interface ComponentProperty {
  defaultValue: PlatformValue
  description: string
  name: PlatformValue
  values: PlatformValue
}

interface ComponentDefinition {
  accessibility: string
  category: NativeComponentCategory
  examples: Partial<Record<NativeCatalogPlatformId, NativeExampleSource>>
  exports: Partial<Record<NativeCatalogPlatformId, string>>
  guidance: string
  maturity?: Partial<Record<NativeCatalogPlatformId, NativeComponentMaturity>>
  name: string
  properties: ComponentProperty[]
  platformProperties?: Partial<Record<NativeCatalogPlatformId, ComponentProperty[]>>
  slug: string
  summary: string
}

const platformLanguages: Record<NativeCatalogPlatformId, NativeComponentImplementation['language']> = {
  android: 'kotlin',
  apple: 'swift',
  harmonyos: 'arkts',
  'react-native': 'tsx'
}

// The ArkUI adapter is a pilot, so every HarmonyOS implementation reports that status.
const platformDefaultMaturity: Record<NativeCatalogPlatformId, NativeComponentMaturity> = {
  android: 'Supported',
  apple: 'Supported',
  harmonyos: 'Pilot',
  'react-native': 'Supported'
}

const appleEcosystemTargets: Record<AppleEcosystemTargetId, AppleEcosystemTarget> = {
  ios: { id: 'ios', label: 'iPhone', minimumVersion: 'iOS 16+' },
  ipad: { id: 'ipad', label: 'iPad', minimumVersion: 'iPadOS 16+' },
  macos: { id: 'macos', label: 'Mac', minimumVersion: 'macOS 13+' },
  tvos: { id: 'tvos', label: 'Apple TV', minimumVersion: 'tvOS 16+' },
  visionos: { id: 'visionos', label: 'Apple Vision', minimumVersion: 'visionOS 1+' },
  watchos: { id: 'watchos', label: 'Apple Watch', minimumVersion: 'watchOS 9+' }
}

const appleApplicationTargets = [
  appleEcosystemTargets.ios,
  appleEcosystemTargets.ipad,
  appleEcosystemTargets.macos,
  appleEcosystemTargets.tvos,
  appleEcosystemTargets.visionos,
  appleEcosystemTargets.watchos
]

const applePhoneTabletAndMacTargets = [
  appleEcosystemTargets.ios,
  appleEcosystemTargets.ipad,
  appleEcosystemTargets.macos,
  appleEcosystemTargets.visionos
]

const applePhoneAndTabletTargets = [appleEcosystemTargets.ios, appleEcosystemTargets.ipad]

const applePhoneTabletAndMacOnlySlugs = new Set([
  'accordion',
  'popover',
  'toggle-button',
  'toggle-group',
  'checkbox-group',
  'checkbox-card',
  'radio-card',
  'choice-list',
  'tag-group',
  'descriptions',
  'status-dot',
  'backdrop',
  'prompt-composer',
  'reasoning',
  'message-actions',
  'prompt-suggestions',
  'tool-activity',
  'tree',
  'cascader',
  'qr-code',
  'calendar',
  'agenda',
  'schedule',
  'color-picker',
  'tree-select',
  'transfer',
  'tooltip',
  'carousel',
  'command',
  'tree-grid',
  'table',
  'data-table',
  'rating',
  'breadcrumb',
  'stepper',
  'timeline',
  'tour',
  'kanban-board',
  'kanban-column',
  'checkbox',
  'date-field',
  'date-range-field',
  'disclosure',
  'graphic',
  'illustration',
  'link',
  'phone-input',
  'picker',
  'radio-group',
  'search-field',
  'segmented-control',
  'settings-row',
  'skeleton',
  'slider',
  'range-slider',
  'multi-select',
  'time-field',
  'autocomplete',
  'number-field',
  'password-field',
  'input-otp',
  'image-comparison',
  'media-viewport',
  'media-thumbnail',
  'media-filmstrip',
  'tabs',
  'textarea',
  'toggle',
  'input-group',
  'filter-bar',
  'selection-bar',
  'speed-dial',
  'toolbar',
  'list-box'
])

const appleMacOnlySlugs = new Set(['shortcut-recorder', 'symbol-picker'])
const applePhoneOnlySlugs = new Set(['tab-accessory', 'tab-bar-minimization'])

const appleWidgetSlugs = new Set([
  'widget-badge',
  'widget-compact-stat',
  'widget-icon',
  'widget-progress',
  'widget-text'
])

const getAppleAvailability = (slug: string): AppleEcosystemTarget[] => {
  if (slug === 'mentions') {
    return [appleEcosystemTargets.ios, appleEcosystemTargets.ipad, appleEcosystemTargets.visionos]
  }

  if (appleMacOnlySlugs.has(slug)) {
    return [appleEcosystemTargets.macos]
  }

  if (slug.startsWith('wearable-')) {
    return [appleEcosystemTargets.watchos]
  }

  if (appleWidgetSlugs.has(slug)) {
    return [
      appleEcosystemTargets.ios,
      appleEcosystemTargets.ipad,
      appleEcosystemTargets.macos,
      appleEcosystemTargets.watchos
    ]
  }

  if (applePhoneOnlySlugs.has(slug)) {
    return applePhoneAndTabletTargets
  }

  if (applePhoneTabletAndMacOnlySlugs.has(slug)) {
    return applePhoneTabletAndMacTargets
  }

  if (slug === 'menu') {
    return [...applePhoneTabletAndMacTargets, { ...appleEcosystemTargets.tvos, minimumVersion: 'tvOS 17+' }]
  }

  if (slug === 'share-button') {
    return [...applePhoneTabletAndMacTargets, appleEcosystemTargets.watchos]
  }

  return appleApplicationTargets
}

const platformValue = (value: PlatformValue, platform: NativeCatalogPlatformId): string =>
  typeof value === 'string' ? value : (value[platform] ?? '—')

const property = (
  name: PlatformValue,
  values: PlatformValue,
  defaultValue: PlatformValue,
  description: string
): ComponentProperty => ({ defaultValue, description, name, values })

const normalizeExamples = (source: NativeExampleSource | undefined): readonly NativeExample[] => {
  if (source === undefined) return []

  if (typeof source === 'string') return source.trim() ? [{ code: source, id: 'basic', label: 'Basic' }] : []

  return source
}

const createComponent = (definition: ComponentDefinition): NativeComponentDoc => {
  const implementations: NativeComponentDoc['implementations'] = {}

  for (const platform of ['react-native', 'apple', 'android', 'harmonyos'] as const) {
    const arkui = platform === 'harmonyos' ? arkuiComponentExamples[definition.slug] : undefined
    const examples = normalizeExamples(arkui?.code ?? definition.examples[platform])
    const [primaryExample] = examples
    const exportName = arkui?.exportName ?? definition.exports[platform]

    if (!primaryExample || !exportName) continue

    let appleFields:
      | Required<Pick<NativeComponentImplementation, 'appleAvailability' | 'packageName'>>
      | Record<string, never> = {}

    if (platform === 'apple') {
      const appProduct = definition.slug === 'phone-input' ? 'LumenPhone' : 'LumenUI'

      appleFields = {
        appleAvailability: getAppleAvailability(definition.slug),
        packageName: appleWidgetSlugs.has(definition.slug) ? 'LumenWidgetUI' : appProduct
      }
    }

    implementations[platform] = {
      api:
        arkui?.api ??
        (definition.platformProperties?.[platform] ?? definition.properties)
          .filter(item => typeof item.name === 'string' || item.name[platform] !== undefined)
          .map(item => ({
            defaultValue: platformValue(item.defaultValue, platform),
            description: item.description,
            name: platformValue(item.name, platform),
            values: platformValue(item.values, platform)
          })),
      ...appleFields,
      example: primaryExample.code,
      examples,
      exportName,
      language: platformLanguages[platform],
      maturity: definition.maturity?.[platform] ?? platformDefaultMaturity[platform],
      platform
    }
  }

  return {
    accessibility: definition.accessibility,
    category: definition.category,
    guidance: definition.guidance,
    implementations,
    name: definition.name,
    slug: definition.slug,
    summary: definition.summary
  }
}

const chartDefinition = (
  name: string,
  slug: string,
  dataName: 'data' | 'series' | 'values',
  dataExample: string,
  summary: string,
  accessibility: string
): ComponentDefinition => {
  const symbol = `Lumen${name
    .split(' ')
    .map(word => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join('')}`

  return {
    accessibility,
    category: 'Data display',
    examples: {
      android: `${symbol}(\n    ${dataName} = ${dataExample},\n    label = "Quarterly revenue"\n)`,
      apple: `${symbol}(\n    label: "Quarterly revenue",\n    ${dataName}: ${dataExample}\n)`,
      'react-native': `<${symbol}\n  ${dataName}={${dataExample}}\n  label="Quarterly revenue"\n/>`
    },
    exports: {
      android: symbol,
      apple: symbol,
      'react-native': symbol
    },
    guidance:
      'Use canonical visualization tokens and keep the application data model explicit. Provide a concise factual label, and retain the readable native fallback supplied by the component.',
    name,
    properties: [
      property('label', 'String', 'Required', 'Provides the concise accessible name for the visualization.'),
      property(
        dataName,
        'Typed native chart data',
        'Required',
        'Supplies finite values and stable identifiers through the shared chart contract.'
      )
    ],
    slug,
    summary
  }
}

const chartDefinitions: ComponentDefinition[] = [
  chartDefinition(
    'Sparkline',
    'sparkline',
    'values',
    '[12, 18, 15, 24]',
    'Render a compact tokenized trend line with optional area fill.',
    'Presents one concise image label without exposing decorative marks.'
  ),
  chartDefinition(
    'Line chart',
    'line-chart',
    'series',
    'revenueSeries',
    'Compare one or more categorical, numeric, or temporal line series.',
    'Provides a factual summary and navigable fallback data while decorative marks remain hidden.'
  ),
  chartDefinition(
    'Bar chart',
    'bar-chart',
    'series',
    'revenueSeries',
    'Compare grouped or stacked categorical magnitudes.',
    'Provides a factual summary and navigable fallback data while decorative marks remain hidden.'
  ),
  chartDefinition(
    'Pie chart',
    'pie-chart',
    'series',
    'revenueSeries',
    'Show a small positive part-to-whole breakdown as a pie or donut.',
    'Provides a factual summary and navigable fallback data while decorative marks remain hidden.'
  ),
  chartDefinition(
    'Scatter chart',
    'scatter-chart',
    'series',
    'relationshipSeries',
    'Plot numeric scatter and bubble relationships with semantic series tones.',
    'Provides a factual summary and readable fallback data while decorative marks remain hidden.'
  ),
  chartDefinition(
    'Waterfall chart',
    'waterfall-chart',
    'data',
    'balanceChanges',
    'Explain a balance using signed changes and explicit totals.',
    'Provides labeled axes, a factual summary, and expandable source values; invalid changes fail closed.'
  ),
  {
    name: 'Lollipop chart',
    slug: 'lollipop-chart',
    category: 'Data display',
    summary: 'Rank categories using a dot and a zero-based stem.',
    accessibility: 'Keeps category labels and exact values available independently of the decorative stems and dots.',
    guidance:
      'Preserve missing measurements as null and provide a zero-inclusive domain. The application owns row ordering.',
    exports: { android: 'LumenLollipopChart', apple: 'LumenLollipopChart', 'react-native': 'LumenLollipopChart' },
    examples: {
      android: `LumenLollipopChart(
  data = listOf(LumenComparisonDatum("design", "Design", 88.0)),
  label = "Team scores, current quarter",
  domain = 0.0..100.0,
  heading = "Team performance",
  valueLabel = "Score"
)`,
      apple: `LumenLollipopChart(
  data: [.init(id: "design", label: "Design", value: 88)],
  label: "Team scores, current quarter",
  domain: 0...100,
  heading: "Team performance",
  valueLabel: "Score"
)`,
      'react-native': `<LumenLollipopChart
  label="Team scores, current quarter"
  heading="Team performance"
  data={[{ id: 'design', label: 'Design', value: 88 }]}
  domain={{ min: 0, max: 100 }}
  valueLabel="Score"
/>`
    },
    properties: [
      property(
        'data',
        'LumenComparisonDatum[]',
        'Required',
        'Unique id, category label, nullable finite value, optional reference and tone. Input order is preserved.'
      ),
      property(
        'label, heading, description',
        'String',
        'label required',
        'Provides the accessible name and optional visible context.'
      ),
      property(
        'domain',
        'Finite numeric range',
        'Automatic',
        'Includes zero and all displayed measurements. React Native uses { min, max }; SwiftUI and Compose use closed ranges.'
      ),
      property(
        'valueLabel, labels',
        'Localized chart labels',
        'English',
        'Names the measure and localizes empty, missing, invalid, and disclosure text.'
      ),
      property(
        'formatValue / labels.formatValue',
        'Number formatter',
        'Platform default',
        'React Native accepts formatValue; SwiftUI and Compose use labels.formatValue.'
      ),
      property('showData', 'Boolean', 'true', 'Provides the expandable exact values.')
    ]
  },
  {
    name: 'Dumbbell chart',
    slug: 'dumbbell-chart',
    category: 'Data display',
    summary: 'Compare two measurements per category with connected dots.',
    accessibility: 'Keeps exact values available and uses filled and outlined dots for paired measurements.',
    guidance:
      'Preserve missing measurements as null and provide a zero-inclusive domain. The application owns row ordering.',
    exports: { android: 'LumenDumbbellChart', apple: 'LumenDumbbellChart', 'react-native': 'LumenDumbbellChart' },
    examples: {
      android: `LumenDumbbellChart(
  data = listOf(
    LumenComparisonDatum("design", "Design", value = 88.0, reference = 62.0),
    LumenComparisonDatum("support", "Support", value = 74.0, reference = 81.0)
  ),
  label = "Team scores, previous and current quarter",
  domain = 0.0..100.0,
  heading = "Progress by team",
  referenceLabel = "Previous",
  valueLabel = "Current"
)`,
      apple: `LumenDumbbellChart(
  data: [
    .init(id: "design", label: "Design", value: 88, reference: 62),
    .init(id: "support", label: "Support", value: 74, reference: 81)
  ],
  label: "Team scores, previous and current quarter",
  domain: 0...100,
  heading: "Progress by team",
  referenceLabel: "Previous",
  valueLabel: "Current"
)`,
      'react-native': `<LumenDumbbellChart
  label="Team scores, previous and current quarter"
  heading="Progress by team"
  data={[
    { id: 'design', label: 'Design', value: 88, reference: 62 },
    { id: 'support', label: 'Support', value: 74, reference: 81 }
  ]}
  domain={{ min: 0, max: 100 }}
  referenceLabel="Previous"
  valueLabel="Current"
/>`
    },
    properties: [
      property(
        'data',
        'LumenComparisonDatum[]',
        'Required',
        'Unique id, category label, nullable finite value, optional reference and tone. Input order is preserved.'
      ),
      property(
        'label, heading, description',
        'String',
        'label required',
        'Provides the accessible name and optional visible context.'
      ),
      property(
        'domain',
        'Finite numeric range',
        'Automatic',
        'Includes zero and all displayed measurements. React Native uses { min, max }; SwiftUI and Compose use closed ranges.'
      ),
      property(
        'valueLabel, labels',
        'Localized chart labels',
        'English',
        'Names the measure and localizes empty, missing, invalid, and disclosure text. DumbbellChart also accepts referenceLabel (Before).'
      ),
      property(
        'formatValue / labels.formatValue',
        'Number formatter',
        'Platform default',
        'React Native accepts formatValue; SwiftUI and Compose use labels.formatValue.'
      ),
      property('showData', 'Boolean', 'true', 'Provides the expandable exact values.')
    ]
  },
  {
    name: 'Calendar heatmap',
    slug: 'calendar-heatmap',
    category: 'Data display',
    summary: 'Shows daily activity with explicit missing dates and a numeric intensity legend.',
    accessibility: 'Retains exact date and value facts, including when the visible data list is hidden.',
    guidance:
      'Use Gregorian date-only identities and an inclusive range of at most 3660 days. Missing days stay distinct from zero.',
    exports: { android: 'LumenCalendarHeatmap', apple: 'LumenCalendarHeatmap', 'react-native': 'LumenCalendarHeatmap' },
    examples: {
      android:
        'LumenCalendarHeatmap(data = listOf(LumenCalendarHeatmapDatum("2026-08-01", 3.0)), label = "Daily activity", startDate = "2026-08-01", endDate = "2026-08-28")',
      apple:
        'LumenCalendarHeatmap(data: [.init(date: "2026-08-01", value: 3)], label: "Daily activity", startDate: "2026-08-01", endDate: "2026-08-28")',
      'react-native':
        '<LumenCalendarHeatmap label="Daily activity" startDate="2026-08-01" endDate="2026-08-28" data={[{ date: "2026-08-01", value: 3 }]} />'
    },
    properties: [
      property('data', 'LumenCalendarHeatmapDatum[]', 'Required', 'Date-only identity and nullable finite value.'),
      property(
        'startDate, endDate',
        'YYYY-MM-DD',
        'Required',
        'Inclusive range. Duplicate, invalid or out-of-range dates fail closed.'
      ),
      property('weekStartsOn', '0 or 1', '0', 'Sunday or Monday. weekdayLabels is always Sunday-indexed.'),
      property(
        'formatDate, labels',
        'Localized formatters and labels',
        'Platform defaults',
        'Formats dates and exact measurements consistently.'
      ),
      property('showData', 'Boolean', 'true', 'Provides the visible expandable exact values.')
    ]
  },
  {
    name: 'Funnel chart',
    slug: 'funnel-chart',
    category: 'Data display',
    summary: 'Compares ordered nonnegative conversion stages with exact measurements.',
    accessibility: 'Visible values and an expandable data list distinguish missing stages from zero.',
    guidance: 'Preserve input order and use aligned cohorts. Applications own conversion percentages and aggregation.',
    exports: { android: 'LumenFunnelChart', apple: 'LumenFunnelChart', 'react-native': 'LumenFunnelChart' },
    examples: {
      android:
        'LumenFunnelChart(data = listOf(LumenFunnelDatum("visits", "Visits", 4800.0)), label = "Activation funnel")',
      apple: 'LumenFunnelChart(data: [.init(id: "visits", label: "Visits", value: 4800)], label: "Activation funnel")',
      'react-native':
        '<LumenFunnelChart label="Activation funnel" data={[{ id: "visits", label: "Visits", value: 4800 }]} />'
    },
    properties: [
      property(
        'data',
        'LumenFunnelDatum[]',
        'Required',
        'Unique nonempty IDs, labels, nullable nonnegative finite values, and optional tone.'
      ),
      property('labels', 'Localized chart labels', 'English', 'Formats exact values and empty/invalid/missing states.'),
      property('showData', 'Boolean', 'true', 'Provides the visible expandable exact values.')
    ]
  },
  {
    name: 'Box plot',
    slug: 'box-plot',
    category: 'Data display',
    summary: 'Shows precomputed quartiles, whiskers and outliers on one numeric scale.',
    accessibility: 'Provides exact statistics with a contrasting median and outlined outliers.',
    guidance:
      'Supply ordered statistics or five null values for a missing summary. Applications own statistical methods.',
    exports: { android: 'LumenBoxPlot', apple: 'LumenBoxPlot', 'react-native': 'LumenBoxPlot' },
    examples: {
      android:
        'LumenBoxPlot(data = listOf(LumenBoxPlotDatum("north", "North", 12.0, 22.0, 31.0, 44.0, 61.0)), label = "Response distribution")',
      apple:
        'LumenBoxPlot(data: [.init(id: "north", label: "North", min: 12, q1: 22, median: 31, q3: 44, max: 61)], label: "Response distribution")',
      'react-native':
        '<LumenBoxPlot label="Response distribution" data={[{ id: "north", label: "North", min: 12, q1: 22, median: 31, q3: 44, max: 61 }]} />'
    },
    properties: [
      property(
        'data',
        'LumenBoxPlotDatum[]',
        'Required',
        'Precomputed min/q1/median/q3/max plus optional finite outliers. min/max are whisker bounds.'
      ),
      property('domain', 'Finite numeric range', 'Automatic', 'Encloses every statistic and outlier.'),
      property(
        'statisticLabels, labels',
        'Localized statistic names and formatting',
        'English',
        'Names quartiles, median, whiskers and outliers.'
      ),
      property('showData', 'Boolean', 'true', 'Provides the visible expandable exact statistics.')
    ]
  },
  {
    name: 'Bullet chart',
    slug: 'bullet-chart',
    category: 'Data display',
    summary: 'Compare an actual value with a target and labeled performance ranges.',
    accessibility: 'Exposes exact actual, target, and range values; missing values remain distinct from zero.',
    guidance:
      'Use a domain that includes zero and every supplied measurement. Localize targetLabel and labels for the application.',
    exports: { android: 'LumenBulletChart', apple: 'LumenBulletChart', 'react-native': 'LumenBulletChart' },
    examples: {
      android: 'LumenBulletChart(value = 86.0, target = 95.0, label = "On-time delivery", domain = 0.0..100.0)',
      apple: 'LumenBulletChart(label: "On-time delivery", value: 86, target: 95, domain: 0...100)',
      'react-native':
        '<LumenBulletChart label="On-time delivery" value={86} target={95} domain={{ min: 0, max: 100 }} />'
    },
    properties: [
      property(
        'value, target',
        'Nullable measurement, finite target',
        'Required',
        'Null is unavailable; zero is a measured value.'
      ),
      property(
        'ranges',
        'LumenBulletRange[]',
        '[]',
        'Uses labeled finite range ends sorted without changing the source data.'
      ),
      property(
        'domain',
        'Finite numeric range',
        'Automatic',
        'Includes zero, target, actual, and all ranges; invalid input fails closed.'
      ),
      property(
        'labels, targetLabel, valueLabel',
        'Localized chart labels',
        'English',
        'Labels the summary, visible measurements, and exact data list.'
      ),
      property('showData', 'Boolean', 'true', 'Provides the expandable actual, target, and range boundaries.')
    ]
  },
  chartDefinition(
    'Histogram',
    'histogram',
    'data',
    'responseTimeBins',
    'Show a distribution with explicit bins, accurate interval widths, and count or density.',
    'Provides labeled axes and expandable bin boundaries, plotted values, and original counts.'
  ),
  chartDefinition(
    'Heatmap',
    'heatmap',
    'data',
    'activityCells',
    'Encode a matrix with sequential or diverging color scales, labeled axes, and a numeric legend.',
    'Distinguishes missing cells from zero and provides an expandable list of exact measurements.'
  ),
  chartDefinition(
    'Range chart',
    'range-chart',
    'data',
    'forecastRanges',
    'Render ordered low-to-high intervals as a tokenized range band.',
    'Presents a concise summary while applications retain low and high values.'
  ),
  chartDefinition(
    'Combo chart',
    'combo-chart',
    'series',
    'mixedSeries',
    'Combine bar, line, and area series on one shared value domain.',
    'Provides a factual summary and readable fallback data while decorative marks remain hidden.'
  )
]

const sharedDefinitions: ComponentDefinition[] = [
  ...chartDefinitions,
  {
    accessibility:
      'The active color scheme follows the platform environment unless the application chooses an explicit light or dark mode.',
    category: 'Foundations',
    examples: {
      android: `LumenTheme(darkTheme = false) {
    AppContent()
}`,
      apple: `AppContent()
    .lumenTheme(.light)`,
      harmonyos: `LumenTheme({ colorScheme: LumenColorSchemePreference.System }) {
  AppContent()
}`,
      'react-native': `<LumenProvider scheme="system">
  <AppContent />
</LumenProvider>`
    },
    exports: {
      android: 'LumenTheme',
      apple: '.lumenTheme',
      harmonyos: 'LumenTheme',
      'react-native': 'LumenProvider'
    },
    guidance:
      'Mount the theme once near the application root. Read semantic roles from the native theme object instead of copying hexadecimal values into feature code.',
    name: 'Theme',
    properties: [
      property(
        { android: 'darkTheme', apple: 'theme', 'react-native': 'scheme' },
        {
          android: 'Boolean',
          apple: 'LumenTheme',
          'react-native': '"light" | "dark" | "system"'
        },
        {
          android: 'System setting',
          apple: '.light',
          'react-native': '"system"'
        },
        'Selects the active native color scheme.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        {
          android: '@Composable () -> Unit',
          apple: 'View',
          'react-native': 'ReactNode'
        },
        'Required',
        'Provides Lumen theme values to the descendant tree.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property(
          'colorScheme',
          'LumenColorSchemePreference.System · Light · Dark',
          'LumenColorSchemePreference.System',
          'Follows the system color mode or forces light or dark.'
        ),
        property('fillsParent', 'boolean', 'true', 'Fills the parent; pass false to hug the content.'),
        property(
          'lightColors / darkColors',
          'LumenColorPalette',
          'LumenColors.light / LumenColors.dark',
          'Replaces the semantic palette for a color mode. Read once, when the theme appears.'
        ),
        property('content', 'Trailing closure', 'Required', 'Provides Lumen theme values to the descendant tree.')
      ]
    },
    slug: 'theme',
    summary:
      'Provide generated semantic colors, spacing, radii, typography, motion, and elevation to native components.'
  },
  {
    accessibility:
      'Text remains native text, supports platform font scaling, and preserves the semantic meaning supplied by its surrounding view.',
    category: 'Foundations',
    examples: {
      android: `LumenText(
    "Welcome back",
    variant = LumenTextVariant.Title,
    tone = LumenTextTone.Default
)`,
      apple: `LumenText(
    "Welcome back",
    variant: .title,
    tone: .default
)`,
      harmonyos: `LumenTheme() {
  LumenText({
    text: 'Welcome back',
    variant: LumenTextVariant.Title,
    tone: LumenTextTone.Default
  })
}`,
      'react-native': `<LumenText variant="title" tone="default">
  Welcome back
</LumenText>`
    },
    exports: {
      android: 'LumenText',
      apple: 'LumenText',
      harmonyos: 'LumenText',
      'react-native': 'LumenText'
    },
    guidance:
      'Use the title and label roles for hierarchy, not as substitutes for application navigation semantics. Prefer the muted and soft tones for supporting copy.',
    name: 'Text',
    properties: [
      property(
        { android: 'text', apple: 'content', 'react-native': 'children' },
        {
          android: 'String or AnnotatedString',
          apple: 'String / native text content',
          'react-native': 'String / native text content'
        },
        'Required',
        'The text content. On Compose an AnnotatedString keeps inline styles and LinkAnnotation links.'
      ),
      property('variant', 'body · caption · label · title', 'body', 'Selects the shared typography role.'),
      property(
        'tone',
        'default · soft · muted · success · warning · danger',
        'default',
        'Selects a semantic foreground role.'
      ),
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'style'
        },
        'Native layout or text styling',
        '—',
        'Adds platform-native layout and presentation overrides.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('text', 'ResourceStr', 'Empty string', 'The text content.'),
        property(
          'variant',
          'LumenTextVariant.Body · Caption · Label · Title',
          'LumenTextVariant.Body',
          'Selects the shared typography role.'
        ),
        property(
          'tone',
          'LumenTextTone.Default · Soft · Muted · Success · Warning · Danger',
          'LumenTextTone.Default',
          'Selects a semantic foreground role.'
        )
      ]
    },
    slug: 'text',
    summary: 'Render native text with shared typography variants and semantic color tones.'
  },
  {
    accessibility:
      'A surface does not add an accessibility role by itself. Descendant controls and content retain their native semantics.',
    category: 'Layout',
    examples: {
      android: `LumenSurface(
    tone = LumenSurfaceTone.Muted,
    padding = LumenSurfacePadding.Lg
) {
    LumenText("Workspace")
}`,
      apple: `LumenSurface(tone: .muted, padding: .lg) {
    LumenText("Workspace")
}`,
      harmonyos: `LumenTheme() {
  LumenSurface({ tone: LumenSurfaceTone.Muted, inset: LumenSurfacePadding.Lg }) {
    LumenText({ text: 'Workspace' })
  }
}`,
      'react-native': `<LumenSurface tone="muted" padding="lg">
  <LumenText>Workspace</LumenText>
</LumenSurface>`
    },
    exports: {
      android: 'LumenSurface',
      apple: 'LumenSurface',
      harmonyos: 'LumenSurface',
      'react-native': 'LumenSurface'
    },
    guidance:
      'Use surfaces to express hierarchy through semantic canvas, surface, muted, and strong roles. Do not hardcode a parallel set of background colors.',
    name: 'Surface',
    properties: [
      property('tone', 'canvas · surface · muted · strong', 'surface', 'Selects the semantic background role.'),
      property('padding', 'none · sm · md · lg', 'md', 'Applies generated platform spacing.'),
      property('radius', 'none · sm · md · lg', 'md', 'Applies a generated corner radius.'),
      property(
        { android: 'modifier', apple: 'content', 'react-native': 'style' },
        'Native composition API',
        '—',
        'Composes or lays out the surface with native APIs.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property(
          'tone',
          'LumenSurfaceTone.Canvas · Surface · Muted · Strong',
          'LumenSurfaceTone.Surface',
          'Selects the semantic background role.'
        ),
        property(
          'inset',
          'LumenSurfacePadding.None · Sm · Md · Lg · Xl',
          'LumenSurfacePadding.Md',
          'Applies generated spacing as padding.'
        ),
        property(
          'cornerRadius',
          'LumenSurfaceRadius.None · Sm · Md · Lg · Xl · Size2xl · Size3xl',
          'LumenSurfaceRadius.Md',
          'Applies a generated corner radius.'
        ),
        property(
          'fillsWidth',
          'boolean',
          'false',
          'Fills the parent width. ArkUI ignores universal attributes on a trailing-closure component.'
        ),
        property('content', 'Trailing closure', 'Empty', 'Composes the surface body.')
      ]
    },
    slug: 'surface',
    summary: 'Compose content on semantic native backgrounds with shared padding and radius roles.'
  },
  {
    accessibility:
      'Standalone icons are decorative when no label or content description is supplied. Meaningful icons require a concise accessible name.',
    category: 'Data display',
    examples: {
      android: `LumenIcon(
    name = LumenIcons.Search,
    contentDescription = "Search",
    size = LumenIconSize.Md
)

LumenIcon(
    name = LumenIcons.BrandGithub,
    contentDescription = "GitHub"
)`,
      apple: `import LumenIcons

LumenIcon(
    name: .search,
    size: .md,
    label: "Search"
)

LumenIcon(name: .brandGithub, label: "GitHub")`,
      harmonyos: `LumenTheme() {
  Row({ space: 12 }) {
    LumenIcon({ name: LumenIconName.Search, label: 'Search', iconSize: 20 })
    LumenIcon({ name: LumenIconName.BrandGithub, label: 'GitHub' })
  }
}`,
      'react-native': `import { LumenBrandGithubIconGraphic } from '@santi020k/lumen-react-native/icons/brand-github'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'

<LumenIcon
  icon={LumenSearchIconGraphic}
  label="Search"
  size="md"
/>

<LumenIcon icon={LumenBrandGithubIconGraphic} label="GitHub" />`
    },
    exports: {
      android: 'LumenIcon',
      apple: 'LumenIcon',
      harmonyos: 'LumenIcon',
      'react-native': 'LumenIcon'
    },
    guidance:
      'Prefer a generated Lumen icon when an interface or brand icon should remain consistent across platforms. React Native imports each one as a graphic from /icons/<name>, and LumenIcon from /icons draws names chosen at runtime. Use an SF Symbol, ImageVector, or your own React Native graphic component when the operating system or product owns the artwork.',
    name: 'Icon',
    properties: [
      property(
        {
          android: 'name or imageVector',
          apple: 'name or systemName',
          'react-native': 'icon or name'
        },
        {
          android: 'LumenIconResource or ImageVector',
          apple: 'LumenIconName or SF Symbol name',
          'react-native': 'LumenIconGraphic, or LumenIconName from /icons'
        },
        'Exactly one required',
        'Selects a generated catalog icon or a platform-specific custom graphic.'
      ),
      property(
        {
          android: 'contentDescription',
          apple: 'label',
          'react-native': 'label'
        },
        'String?',
        'nil',
        'Names a meaningful icon for assistive technology.'
      ),
      property('size', 'sm · md · lg', 'md', 'Uses a 16, 20, or 24 unit icon size.'),
      property(
        { android: 'tint', apple: 'color', 'react-native': 'color' },
        'Native color',
        'ink',
        'Overrides the semantic icon color.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property(
          'name',
          'LumenIconName',
          'LumenIconName.CircleQuestionMark',
          'Selects canonical shared interface or brand artwork.'
        ),
        property(
          'source',
          'Resource | undefined',
          'undefined',
          'Uses native image artwork instead of the catalog; the resource keeps its own colors.'
        ),
        property('iconSize', 'number', '20', 'Positive finite vp diameter; invalid values fall back to 20.'),
        property(
          'tone',
          'LumenTextTone',
          'LumenTextTone.Default',
          'Selects a semantic foreground for catalog artwork.'
        ),
        property('tint', 'string', "''", 'Overrides the catalog foreground when nonblank.'),
        property('label', 'string', "''", 'Names meaningful artwork; blank labels keep it decorative.')
      ]
    },
    slug: 'icon',
    summary: 'Display the complete shared interface and brand catalog, with platform-native escape hatches.'
  },
  {
    accessibility:
      'The accessible label is required and becomes the native button name. Touch targets remain at least 44 units on mobile.',
    category: 'Actions',
    examples: {
      android: `LumenIconButton(
    name = LumenIcons.Settings,
    contentDescription = "Settings",
    onClick = ::openSettings
)`,
      apple: `import LumenIcons

LumenIconButton(
    name: .settings,
    label: "Settings",
    action: openSettings
)`,
      harmonyos: `LumenTheme() {
  LumenIconButton({
    name: LumenIconName.Settings,
    label: 'Settings',
    onPress: () => this.openSettings()
  })
}`,
      'react-native': `import { LumenSettingsIconGraphic } from '@santi020k/lumen-react-native/icons/settings'

<LumenIconButton
  icon={LumenSettingsIconGraphic}
  label="Settings"
  onPress={openSettings}
/>`
    },
    exports: {
      android: 'LumenIconButton',
      apple: 'LumenIconButton',
      harmonyos: 'LumenIconButton',
      'react-native': 'LumenIconButton'
    },
    guidance:
      'Use for compact, familiar actions. Prefer a text button when the icon alone would make the action difficult to understand. Compose accepts loadingLabel and SwiftUI accepts loadingAccessibilityValue for localized busy copy; React Native exposes its native busy state.',
    name: 'Icon button',
    properties: [
      property(
        'loading',
        'Boolean',
        'false',
        'Shows decorative progress while preserving the action name and preventing activation.'
      ),
      property(
        {
          android: 'name or imageVector',
          apple: 'name or systemName',
          'react-native': 'icon or name'
        },
        {
          android: 'LumenIconResource or ImageVector',
          apple: 'LumenIconName or SF Symbol name',
          'react-native': 'LumenIconGraphic, or LumenIconName from /icons'
        },
        'Exactly one required',
        'Selects a generated catalog icon or a platform-specific custom graphic.'
      ),
      property(
        {
          android: 'contentDescription',
          apple: 'label',
          'react-native': 'label'
        },
        'String',
        'Required',
        'Provides the accessible action name.'
      ),
      property(
        { android: 'onClick', apple: 'action', 'react-native': 'onPress' },
        'Callback',
        'Required',
        'Runs the action.'
      ),
      property('intent', 'primary · secondary · quiet · danger', 'quiet', 'Selects the semantic action treatment.'),
      property('size', 'sm · md · lg', 'md', 'Selects shared icon and control metrics.'),
      property(
        {
          android: 'enabled',
          apple: 'SwiftUI .disabled',
          'react-native': 'disabled'
        },
        'Boolean',
        { android: 'true', apple: 'false', 'react-native': 'false' },
        'Controls native disabled state.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('name', 'LumenIconName', 'LumenIconName.CircleQuestionMark', 'Selects canonical shared artwork.'),
        property(
          'source',
          'Resource | undefined',
          'undefined',
          'Uses application-owned artwork with its own colors instead of the catalog.'
        ),
        property('label', 'string', 'Required nonblank text', 'Names the action; a blank label disables activation.'),
        property('intent', 'LumenButtonIntent', 'LumenButtonIntent.Quiet', 'Reuses the text button action hierarchy.'),
        property(
          'tone',
          'LumenButtonTone | undefined',
          'undefined',
          'Adds semantic danger or success tone independently of intent.'
        ),
        property(
          'controlSize',
          'LumenControlSize',
          'LumenControlSize.Md',
          'Uses 16/20/24-vp artwork within 44/44/52-vp touch targets.'
        ),
        property('loading', 'boolean', 'false', 'Shows decorative native progress and prevents repeat activation.'),
        property('loadingLabel', 'string', 'Loading', 'Describes progress without replacing the action name.'),
        property('isDisabled', 'boolean', 'false', 'Disables the native button and its action callback.'),
        property('onPress', '() => void', 'No-op', 'Runs the enabled, named action.')
      ]
    },
    slug: 'icon-button',
    summary: 'Trigger a native action with a required accessible label and platform icon.'
  },
  {
    accessibility:
      'Disabled and loading buttons expose native state and cannot trigger their action. The visible label supplies the accessible name.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun CheckoutStepsExample() {
    var step by remember { mutableStateOf(1) }

    Column {
        LumenText("Step $step of 3")
        LumenButton(onClick = { step = 1 }, intent = LumenButtonIntent.Secondary) {
            LumenText("Start over")
        }
        LumenButton(onClick = { step = minOf(step + 1, 3) }) { LumenText("Continue") }
    }
}`,
          description: 'Pair one primary action with a secondary alternative.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SaveActionsExample() {
    var saving by remember { mutableStateOf(false) }

    Column {
        LumenButton(onClick = { saving = true }, loading = saving, loadingLabel = "Saving changes") {
            LumenText("Save changes")
        }
        LumenButton(onClick = { saving = false }, intent = LumenButtonIntent.Secondary, enabled = saving) {
            LumenText("Cancel")
        }
    }
}`,
          description: 'loading shows progress and blocks clicks; enabled keeps Cancel inactive until a save starts.',
          id: 'loading-disabled',
          label: 'Loading and disabled'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun NewProjectButtonExample() {
    var projects by remember { mutableStateOf(0) }

    LumenButton(onClick = { projects += 1 }, intent = LumenButtonIntent.Secondary) {
        LumenIcon(LumenIcons.Plus, contentDescription = null, size = LumenIconSize.Sm)
        LumenText("New project")
    }
}`,
          description:
            'The content lambda is a row, so an icon and text sit side by side. A null description keeps the icon decorative.',
          id: 'with-icon',
          label: 'With icon'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct CheckoutStepsExample: View {
    @State private var step = 1

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            LumenText("Step \\(step) of 3")
            HStack {
                LumenButton("Start over", intent: .secondary) { step = 1 }
                LumenButton("Continue") { step = min(step + 1, 3) }
            }
        }
    }
}`,
          description: 'Pair one primary action with a secondary alternative.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct SaveActionsExample: View {
    @State private var isSaving = false

    var body: some View {
        HStack {
            LumenButton("Save changes", loading: isSaving) { isSaving = true }
            LumenButton("Cancel", intent: .secondary, disabled: !isSaving) { isSaving = false }
        }
    }
}`,
          description: 'loading shows progress and blocks taps; disabled keeps Cancel inactive until a save starts.',
          id: 'loading-disabled',
          label: 'Loading and disabled'
        },
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct NewProjectButtonExample: View {
    @State private var projects = 0

    var body: some View {
        LumenButton(intent: .secondary, action: { projects += 1 }) {
            HStack(spacing: 6) {
                LumenIcon(name: .plus, size: .sm)
                Text("New project")
            }
        }
    }
}`,
          description: 'Use the label builder to place a Lumen icon before the text.',
          id: 'with-icon',
          label: 'With icon'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenButton({
    label: 'Save changes',
    intent: LumenButtonIntent.Primary,
    controlSize: LumenControlSize.Md,
    loading: this.saving,
    loadingLabel: 'Saving',
    onPress: () => {
      this.save()
    }
  })
}`,
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenButtonGroup, LumenText } from '@santi020k/lumen-react-native'

export function CheckoutSteps() {
  const [step, setStep] = useState(1)

  return (
    <>
      <LumenText>Step {step} of 3</LumenText>
      <LumenButtonGroup>
        <LumenButton intent="secondary" onPress={() => setStep(1)}>
          Start over
        </LumenButton>
        <LumenButton onPress={() => setStep(current => Math.min(current + 1, 3))}>Continue</LumenButton>
      </LumenButtonGroup>
    </>
  )
}`,
          description: 'Pair one primary action with a secondary alternative.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenButtonGroup } from '@santi020k/lumen-react-native'

export function SaveActions() {
  const [saving, setSaving] = useState(false)

  return (
    <LumenButtonGroup>
      <LumenButton loading={saving} onPress={() => setSaving(true)}>
        Save changes
      </LumenButton>
      <LumenButton disabled={!saving} intent="secondary" onPress={() => setSaving(false)}>
        Cancel
      </LumenButton>
    </LumenButtonGroup>
  )
}`,
          description: 'loading shows progress and blocks presses; disabled keeps Cancel inactive until a save starts.',
          id: 'loading-disabled',
          label: 'Loading and disabled'
        },
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenIcon, LumenText } from '@santi020k/lumen-react-native'
import { LumenPlusIconGraphic } from '@santi020k/lumen-react-native/icons/plus'

export function NewProjectButton() {
  const [projects, setProjects] = useState(0)

  return (
    <>
      <LumenButton intent="secondary" onPress={() => setProjects(count => count + 1)}>
        <LumenIcon decorative icon={LumenPlusIconGraphic} size="sm" /> New project
      </LumenButton>
      <LumenText tone="muted">{projects} projects created</LumenText>
    </>
  )
}`,
          description:
            'Icons in the label inherit the button color. Keep them decorative so the text stays the accessible name.',
          id: 'with-icon',
          label: 'With icon'
        }
      ]
    },
    exports: {
      android: 'LumenButton',
      apple: 'LumenButton',
      harmonyos: 'LumenButton',
      'react-native': 'LumenButton'
    },
    guidance:
      'Use primary sparingly for the main action, secondary for alternatives, quiet for low-emphasis actions, and danger for destructive operations.',
    name: 'Button',
    properties: [
      property(
        { android: 'onClick', apple: 'action', 'react-native': 'onPress' },
        'Callback',
        'Required',
        'Runs the button action.'
      ),
      property('intent', 'primary · secondary · quiet · danger', 'primary', 'Selects semantic emphasis.'),
      property('size', 'sm · md · lg', 'md', 'Selects shared control height and padding.'),
      property('loading', 'Boolean', 'false', 'Shows native progress and prevents activation.'),
      property(
        {
          android: 'enabled',
          apple: 'SwiftUI .disabled',
          'react-native': 'disabled'
        },
        'Boolean',
        { android: 'true', apple: 'false', 'react-native': 'false' },
        'Controls native disabled state.'
      ),
      property(
        { android: 'content', apple: 'label', 'react-native': 'children' },
        'Native content',
        'Required',
        'Provides the visible button label.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('label', 'ResourceStr', 'Empty string', 'Provides the visible button label.'),
        property('onPress', '() => void', 'No action', 'Runs the button action.'),
        property(
          'intent',
          'LumenButtonIntent.Primary · Secondary · Quiet · Success · Danger',
          'LumenButtonIntent.Primary',
          'Selects semantic emphasis.'
        ),
        property(
          'controlSize',
          'LumenControlSize.Sm · Md · Lg',
          'LumenControlSize.Md',
          'Selects shared control height and padding.'
        ),
        property(
          'loading / loadingLabel',
          'boolean / string',
          'false / "Loading"',
          'Shows native progress, announces the loading label, and prevents activation.'
        ),
        property('isDisabled', 'boolean', 'false', 'Controls native disabled state.')
      ]
    },
    slug: 'button',
    summary: 'Run native actions with shared intent, size, loading, and disabled contracts.'
  },
  {
    accessibility:
      'The field remains a native input with platform focus, keyboard, autofill, and screen-reader behavior. Errors use native invalid-state semantics where available.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun EmailFieldExample() {
    var email by remember { mutableStateOf("") }

    LumenTextField(
        value = email,
        onValueChange = { email = it },
        label = "Email address"
    )
}`,
          description: 'The label stays visible above the value.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun EmailFieldWithErrorExample() {
    var email by remember { mutableStateOf("ana.example.com") }
    val errorMessage = if ("@" in email) null else "Enter an address that includes @, such as ana@example.com."

    LumenTextField(
        value = email,
        onValueChange = { email = it },
        label = "Email address",
        errorMessage = errorMessage
    )
}`,
          description: 'errorMessage marks the field invalid and shows the explanation as supporting text.',
          id: 'validation-error',
          label: 'Validation error'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WorkspaceIdFieldExample() {
    var workspaceId by remember { mutableStateOf("ws_4821") }

    LumenTextField(
        value = workspaceId,
        onValueChange = { workspaceId = it },
        label = "Workspace ID",
        enabled = false
    )
}`,
          description:
            'The Compose field has no read-only mode. enabled = false blocks editing and keeps the value visible.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct EmailFieldExample: View {
    @State private var email = ""

    var body: some View {
        LumenTextField("Email address", text: $email)
            .autocorrectionDisabled()
    }
}`,
          description: 'The title names the field and appears as its prompt.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct EmailFieldWithErrorExample: View {
    @State private var email = "ana.example.com"

    private var errorMessage: String? {
        email.contains("@") ? nil : "Enter an address that includes @, such as ana@example.com."
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            LumenTextField("Email address", text: $email, errorMessage: errorMessage)
            if let errorMessage {
                LumenText(.verbatim(errorMessage), variant: .caption, tone: .danger)
            }
        }
    }
}`,
          description:
            'errorMessage marks the field invalid and becomes its accessibility hint. Show the same text visibly below it.',
          id: 'validation-error',
          label: 'Validation error'
        },
        {
          code: `import LumenUI
import SwiftUI

struct WorkspaceIdFieldExample: View {
    @State private var workspaceId = "ws_4821"

    var body: some View {
        LumenTextField("Workspace ID", text: $workspaceId)
            .disabled(true)
    }
}`,
          description:
            'SwiftUI has no read-only mode for this field. Disable editing through the environment to keep the value visible.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenTextField({
    value: this.email,
    label: 'Email address',
    errorMessage: this.emailError,
    inputType: InputType.Email,
    onValueChange: (value: string) => {
      this.email = value
    }
  })
}`,
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenFieldGroup, LumenTextField } from '@santi020k/lumen-react-native'

export function EmailField() {
  const [email, setEmail] = useState('')

  return (
    <LumenFieldGroup description="We send release notes to this address." label="Email address">
      <LumenTextField
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder="ana@example.com"
        value={email}
      />
    </LumenFieldGroup>
  )
}`,
          description: 'The field group supplies a visible label and description to the input it wraps.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenFieldGroup, LumenTextField } from '@santi020k/lumen-react-native'

export function EmailFieldWithError() {
  const [email, setEmail] = useState('ana.example.com')
  const invalid = !email.includes('@')

  return (
    <LumenFieldGroup
      errorMessage={invalid ? 'Enter an address that includes @, such as ana@example.com.' : undefined}
      label="Email address"
      required
    >
      <LumenTextField autoCapitalize="none" keyboardType="email-address" onChangeText={setEmail} value={email} />
    </LumenFieldGroup>
  )
}`,
          description: 'errorMessage shows the explanation and applies the invalid treatment to the wrapped input.',
          id: 'validation-error',
          label: 'Validation error'
        },
        {
          code: `import { LumenFieldGroup, LumenTextField } from '@santi020k/lumen-react-native'

export function WorkspaceIdField() {
  const workspaceId = 'ws_4821'

  return (
    <LumenFieldGroup description="Only an owner can change the workspace ID." label="Workspace ID">
      <LumenTextField editable={false} value={workspaceId} />
    </LumenFieldGroup>
  )
}`,
          description: 'editable={false} keeps the value visible and announced while blocking edits.',
          id: 'read-only',
          label: 'Read-only'
        }
      ]
    },
    exports: {
      android: 'LumenTextField',
      apple: 'LumenTextField',
      harmonyos: 'LumenTextField',
      'react-native': 'LumenTextField'
    },
    guidance:
      'Keep a stable label even when placeholder text is present. Pair error styling with useful explanatory text rather than relying on color alone.',
    name: 'Text field',
    properties: [
      property(
        { android: 'value', apple: 'text', 'react-native': 'value' },
        'Bound String',
        'Required',
        'Stores the current native input value.'
      ),
      property(
        {
          android: 'onValueChange',
          apple: 'Binding',
          'react-native': 'onChangeText'
        },
        'Value callback / binding',
        'Required',
        'Updates application state.'
      ),
      property(
        {
          android: 'label',
          apple: 'title',
          'react-native': 'accessibilityLabel'
        },
        'String',
        'Required',
        'Names the field.'
      ),
      property('size', 'sm · md · lg', 'md', 'Selects shared control metrics.'),
      property('error', 'Boolean', 'false', 'Applies the semantic invalid treatment.'),
      property(
        {
          android: 'enabled',
          apple: 'SwiftUI .disabled',
          'react-native': 'editable'
        },
        'Boolean',
        { android: 'true', apple: 'false', 'react-native': 'true' },
        'Controls native editing state.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('value', 'string', 'Empty string', 'Stores the current native input value.'),
        property('onValueChange', '(value: string) => void', 'No action', 'Updates application state.'),
        property(
          'label / placeholder',
          'string / string',
          'Empty strings',
          'Names the field and supplies optional hint text.'
        ),
        property(
          'controlSize',
          'LumenControlSize.Sm · Md · Lg',
          'LumenControlSize.Md',
          'Selects shared control metrics.'
        ),
        property(
          'invalid / errorMessage',
          'boolean / string',
          'false / empty string',
          'Applies the semantic invalid treatment and adds the error text to the input description.'
        ),
        property('isDisabled', 'boolean', 'false', 'Controls native editing state.'),
        property('inputType', 'ArkUI InputType', 'InputType.Normal', 'Selects the native keyboard and input behavior.')
      ]
    },
    slug: 'text-field',
    summary: 'Collect a single line of text using each platform’s native input and focus behavior.'
  },
  {
    accessibility: 'Badge text remains available to assistive technology. Do not encode status only through tone.',
    category: 'Data display',
    examples: {
      android: `LumenBadge(
    text = "Active",
    tone = LumenBadgeTone.Success
)`,
      apple: 'LumenBadge("Active", tone: .success)',
      harmonyos: `LumenTheme() {
  LumenBadge({ label: 'Active', tone: LumenBadgeTone.Success })
}`,
      'react-native': '<LumenBadge tone="success">Active</LumenBadge>'
    },
    exports: {
      android: 'LumenBadge',
      apple: 'LumenBadge',
      harmonyos: 'LumenBadge',
      'react-native': 'LumenBadge'
    },
    guidance:
      'Use short status or classification labels. Prefer normal text for sentences, instructions, and frequently changing numeric values.',
    name: 'Badge',
    properties: [
      property(
        { android: 'text', apple: 'content', 'react-native': 'children' },
        'String / native text',
        'Required',
        'Provides the visible badge label.'
      ),
      property(
        'tone',
        'neutral · accent · success · warning · danger',
        'neutral',
        'Selects the semantic status treatment.'
      ),
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'style'
        },
        'Native layout API',
        '—',
        'Adds platform-native layout adjustments.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('label', 'ResourceStr', 'Empty string', 'Provides the visible status text.'),
        property('tone', 'LumenBadgeTone', 'LumenBadgeTone.Neutral', 'Selects the semantic foreground and background.')
      ]
    },
    slug: 'badge',
    summary: 'Display compact native status and classification labels using semantic tones.'
  },
  {
    accessibility: 'The divider is decorative and is hidden from assistive technology.',
    category: 'Layout',
    examples: {
      android: 'LumenDivider()',
      apple: 'LumenDivider()',
      harmonyos: `LumenTheme() {
  LumenDivider()
}`,
      'react-native': '<LumenDivider />'
    },
    exports: {
      android: 'LumenDivider',
      apple: 'LumenDivider',
      harmonyos: 'LumenDivider',
      'react-native': 'LumenDivider'
    },
    guidance:
      'Use a divider when spacing alone does not show a boundary. SwiftUI, Compose and React Native support vertical dividers in a bounded row. In SwiftUI, use LumenDivider(orientation: .vertical) and give the row a height. Toolbars orient separators across the direction of the controls. ArkUI draws a horizontal line across its parent.',
    name: 'Divider',
    properties: [
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'style'
        },
        'Native layout API',
        '—',
        'Controls placement and length.'
      ),
      property(
        'orientation',
        { android: 'Orientation', apple: 'Axis', 'react-native': "'horizontal' | 'vertical'" },
        { android: 'Orientation.Horizontal', apple: '.horizontal', 'react-native': "'horizontal'" },
        'Sets the direction of the separator. The theme supplies the line color.'
      )
    ],
    platformProperties: { harmonyos: [] },
    slug: 'divider',
    summary: 'Separate related native content with the shared semantic line role.'
  },
  {
    accessibility: 'The spinner exposes a native progress role and an accessible loading label.',
    category: 'Feedback',
    examples: {
      android: 'LumenSpinner(label = "Loading projects")',
      apple: 'LumenSpinner(label: "Loading projects")',
      harmonyos: `LumenTheme() {
  LumenSpinner({ label: 'Loading projects' })
}`,
      'react-native': '<LumenSpinner accessibilityLabel="Loading projects" />'
    },
    exports: {
      android: 'LumenSpinner',
      apple: 'LumenSpinner',
      harmonyos: 'LumenSpinner',
      'react-native': 'LumenSpinner'
    },
    guidance: 'Use for indeterminate waits. If progress can be measured, prefer Progress and report the current value.',
    name: 'Spinner',
    properties: [
      property(
        {
          android: 'label',
          apple: 'label',
          'react-native': 'accessibilityLabel'
        },
        'String',
        'Loading',
        'Names the operation for assistive technology.'
      ),
      property('color', 'Native color', 'brand', 'Overrides the semantic progress color.'),
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'size'
        },
        'Native presentation API',
        '—',
        'Adjusts native size or layout.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('label', 'string', 'Loading', 'Names the operation for assistive technology.'),
        property(
          'decorative',
          'boolean',
          'false',
          'Hides the spinner from assistive technology when another element describes loading.'
        ),
        property('indicatorSize', 'number', 'LumenSpacing.xl', 'Sets the indicator diameter in vp.'),
        property('tint', 'string', 'Empty string', 'Overrides the brand color.')
      ]
    },
    slug: 'spinner',
    summary: 'Communicate an indeterminate native loading state with a semantic brand treatment.'
  },
  {
    accessibility:
      'Supplying an action gives the card native button semantics. Avoid nesting an interactive card inside another control.',
    category: 'Layout',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WorkspaceCardExample() {
    LumenCard {
        Column {
            LumenText("Team workspace", variant = LumenTextVariant.Title)
            LumenText("12 members · 4 active projects", tone = LumenTextTone.Soft)
        }
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun OpenWorkspaceCardExample() {
    var opens by remember { mutableStateOf(0) }

    LumenCard(variant = LumenCardVariant.Muted, onClick = { opens += 1 }) {
        Column {
            LumenText("Team workspace", variant = LumenTextVariant.Title)
            LumenText("Opened $opens times", tone = LumenTextTone.Soft)
        }
    }
}`,
          description: 'onClick turns the whole card into one button. Do not nest other controls inside it.',
          id: 'clickable',
          label: 'Clickable'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun StorageWarningCardExample() {
    LumenCard(variant = LumenCardVariant.Warning, padding = LumenSurfacePadding.Lg) {
        Column {
            LumenText("Storage almost full", variant = LumenTextVariant.Label)
            LumenText("You have used 90% of your plan.", tone = LumenTextTone.Soft)
        }
    }
}`,
          description: 'Use semantic variants only when the surface reports a real state.',
          id: 'semantic',
          label: 'Semantic variant'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct WorkspaceCardExample: View {
    var body: some View {
        LumenCard {
            VStack(alignment: .leading, spacing: 4) {
                LumenText("Team workspace", variant: .title)
                LumenText("12 members · 4 active projects", tone: .soft)
            }
        }
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct OpenWorkspaceCardExample: View {
    @State private var opens = 0

    var body: some View {
        LumenCard(variant: .muted, action: { opens += 1 }) {
            VStack(alignment: .leading, spacing: 4) {
                LumenText("Team workspace", variant: .title)
                LumenText("Opened \\(opens) times", tone: .soft)
            }
        }
    }
}`,
          description: 'action turns the whole card into one button. Do not nest other controls inside it.',
          id: 'action',
          label: 'Action'
        },
        {
          code: `import LumenUI
import SwiftUI

struct StorageWarningCardExample: View {
    var body: some View {
        LumenCard(variant: .warning, padding: .lg, radius: .xl) {
            VStack(alignment: .leading, spacing: 4) {
                LumenText("Storage almost full", variant: .label)
                LumenText("You have used 90% of your plan.", tone: .soft)
            }
        }
    }
}`,
          description: 'Use semantic variants only when the surface reports a real state.',
          id: 'semantic',
          label: 'Semantic variant'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenCard({ variant: LumenCardVariant.Muted }) {
    LumenText({ text: 'Team workspace' })
  }
}`,
      'react-native': [
        {
          code: `import { LumenCard, LumenText } from '@santi020k/lumen-react-native'

export function WorkspaceCard() {
  return (
    <LumenCard>
      <LumenText variant="title">Team workspace</LumenText>
      <LumenText tone="soft">12 members · 4 active projects</LumenText>
    </LumenCard>
  )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenCard, LumenText } from '@santi020k/lumen-react-native'

export function OpenWorkspaceCard() {
  const [opens, setOpens] = useState(0)

  return (
    <LumenCard accessibilityHint="Opens the workspace" onPress={() => setOpens(count => count + 1)} variant="muted">
      <LumenText variant="title">Team workspace</LumenText>
      <LumenText tone="soft">Opened {opens} times</LumenText>
    </LumenCard>
  )
}`,
          description: 'onPress turns the whole card into one button. Do not nest other controls inside it.',
          id: 'pressable',
          label: 'Pressable'
        },
        {
          code: `import { LumenCard, LumenText } from '@santi020k/lumen-react-native'

export function StorageWarningCard() {
  return (
    <LumenCard padding="lg" radius="xl" variant="warning">
      <LumenText variant="label">Storage almost full</LumenText>
      <LumenText tone="soft">You have used 90% of your plan.</LumenText>
    </LumenCard>
  )
}`,
          description: 'Use semantic variants only when the surface reports a real state.',
          id: 'semantic',
          label: 'Semantic variant'
        }
      ]
    },
    exports: {
      android: 'LumenCard',
      apple: 'LumenCard',
      harmonyos: 'LumenCard',
      'react-native': 'LumenCard'
    },
    guidance:
      'Use default and muted cards for grouped content, and restrained semantic variants when the surface conveys a real state. Provide a card-level action only when the entire card performs one action.',
    name: 'Card',
    properties: [
      property(
        'variant',
        'default · muted · accent · success · warning · destructive',
        'default',
        'Selects the native surface treatment.'
      ),
      property(
        { android: 'onClick', apple: 'action', 'react-native': 'onPress' },
        'Optional callback',
        'nil',
        'Makes the whole card interactive.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        'Native content',
        'Required',
        'Composes the card body.'
      ),
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'style'
        },
        'Native layout API',
        '—',
        'Controls card placement and sizing.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property(
          'variant',
          'LumenCardVariant.Default · Muted · Accent · Success · Warning · Destructive',
          'LumenCardVariant.Default',
          'Selects the native surface treatment.'
        ),
        property(
          'inset',
          'LumenSurfacePadding.None · Sm · Md · Lg · Xl',
          'LumenSurfacePadding.Xl',
          'Applies generated spacing as padding.'
        ),
        property(
          'cornerRadius',
          'LumenSurfaceRadius.None · Sm · Md · Lg · Xl · Size2xl · Size3xl',
          'LumenSurfaceRadius.Lg',
          'Applies a generated corner radius.'
        ),
        property(
          'fillsWidth',
          'boolean',
          'false',
          'Fills the parent width. ArkUI ignores universal attributes on a trailing-closure component.'
        ),
        property(
          'onPress / isDisabled',
          '() => void / boolean',
          'undefined / false',
          'Makes the whole card a native button and controls its disabled state.'
        ),
        property('content', 'Trailing closure', 'Empty', 'Composes the card body.')
      ]
    },
    slug: 'card',
    summary: 'Group related native content on a bordered semantic surface with optional card-level action.'
  },
  {
    accessibility:
      'An alert is a styled container, not an automatic live announcement. Applications decide when asynchronous content needs a platform announcement.',
    category: 'Feedback',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SyncedAlertExample() {
    LumenAlert(variant = LumenAlertVariant.Success) {
        Column {
            LumenText("Profile synced", variant = LumenTextVariant.Label, tone = LumenTextTone.Success)
            LumenText("Your changes are available offline.", tone = LumenTextTone.Soft)
        }
    }
}`,
          description: 'Confirms that an operation finished.',
          id: 'success',
          label: 'Success'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun StorageAlertExample() {
    LumenAlert(variant = LumenAlertVariant.Warning) {
        Column {
            LumenText("Storage almost full", variant = LumenTextVariant.Label, tone = LumenTextTone.Warning)
            LumenText("You have used 90% of your plan.", tone = LumenTextTone.Soft)
        }
    }
}`,
          description: 'Flags a risk the reader can still act on.',
          id: 'warning',
          label: 'Warning'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun PaymentAlertExample() {
    LumenAlert(variant = LumenAlertVariant.Destructive) {
        Column {
            LumenText("Payment failed", variant = LumenTextVariant.Label, tone = LumenTextTone.Danger)
            LumenText("Update your card to keep the workspace active.", tone = LumenTextTone.Soft)
        }
    }
}`,
          description: 'Reports a failure that needs attention.',
          id: 'destructive',
          label: 'Destructive'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct SyncedAlertExample: View {
    var body: some View {
        LumenAlert(variant: .success) {
            VStack(alignment: .leading, spacing: 6) {
                LumenText("Profile synced", variant: .label, tone: .success)
                LumenText("Your changes are available offline.", tone: .soft)
            }
        }
    }
}`,
          description: 'Confirms that an operation finished.',
          id: 'success',
          label: 'Success'
        },
        {
          code: `import LumenUI
import SwiftUI

struct StorageAlertExample: View {
    var body: some View {
        LumenAlert(variant: .warning) {
            VStack(alignment: .leading, spacing: 6) {
                LumenText("Storage almost full", variant: .label, tone: .warning)
                LumenText("You have used 90% of your plan.", tone: .soft)
            }
        }
    }
}`,
          description: 'Flags a risk the reader can still act on.',
          id: 'warning',
          label: 'Warning'
        },
        {
          code: `import LumenUI
import SwiftUI

struct PaymentAlertExample: View {
    var body: some View {
        LumenAlert(variant: .destructive) {
            VStack(alignment: .leading, spacing: 6) {
                LumenText("Payment failed", variant: .label, tone: .danger)
                LumenText("Update your card to keep the workspace active.", tone: .soft)
            }
        }
    }
}`,
          description: 'Reports a failure that needs attention.',
          id: 'destructive',
          label: 'Destructive'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenAlert({
    variant: LumenAlertVariant.Success,
    title: 'Profile synced',
    description: 'Available offline.'
  })
}`,
      'react-native': [
        {
          code: `import { LumenAlert, LumenAlertDescription, LumenAlertTitle } from '@santi020k/lumen-react-native'

export function SyncedAlert() {
  return (
    <LumenAlert variant="success">
      <LumenAlertTitle>Profile synced</LumenAlertTitle>
      <LumenAlertDescription>Your changes are available offline.</LumenAlertDescription>
    </LumenAlert>
  )
}`,
          description: 'Confirms that an operation finished.',
          id: 'success',
          label: 'Success'
        },
        {
          code: `import { LumenAlert, LumenAlertDescription, LumenAlertTitle } from '@santi020k/lumen-react-native'

export function StorageAlert() {
  return (
    <LumenAlert variant="warning">
      <LumenAlertTitle>Storage almost full</LumenAlertTitle>
      <LumenAlertDescription>You have used 90% of your plan.</LumenAlertDescription>
    </LumenAlert>
  )
}`,
          description: 'Flags a risk the reader can still act on.',
          id: 'warning',
          label: 'Warning'
        },
        {
          code: `import { LumenAlert, LumenAlertDescription, LumenAlertTitle } from '@santi020k/lumen-react-native'

export function PaymentAlert() {
  return (
    <LumenAlert variant="destructive">
      <LumenAlertTitle>Payment failed</LumenAlertTitle>
      <LumenAlertDescription>Update your card to keep the workspace active.</LumenAlertDescription>
    </LumenAlert>
  )
}`,
          description: 'Reports a failure that needs attention.',
          id: 'destructive',
          label: 'Destructive'
        }
      ]
    },
    exports: {
      android: 'LumenAlert',
      apple: 'LumenAlert',
      harmonyos: 'LumenAlert',
      'react-native': 'LumenAlert'
    },
    guidance:
      'Use default for neutral notices and semantic variants for outcomes or risk. Keep the message actionable and avoid presenting routine information as an alert.',
    name: 'Alert',
    properties: [
      property(
        'variant',
        'default · destructive · success · warning',
        'default',
        'Selects the semantic foreground, border, and tint.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        'Native content',
        'Required',
        'Provides alert content.'
      ),
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'style'
        },
        'Native layout API',
        '—',
        'Controls placement and sizing.'
      ),
      property(
        {
          android: 'Text',
          apple: 'Text',
          'react-native': 'LumenAlertTitle / LumenAlertDescription'
        },
        'Platform text composition',
        '—',
        'React Native uses explicit text roles because View does not inherit text color.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property(
          'title / description',
          'string / string',
          'Empty strings',
          'Provides the heading and supporting text.'
        ),
        property(
          'variant',
          'LumenAlertVariant',
          'LumenAlertVariant.Default',
          'Selects the neutral, destructive, success, or warning treatment.'
        ),
        property('fillsWidth', 'boolean', 'true', 'Sets the minimum width to the parent width.'),
        property('content', '@BuilderParam () => void', 'Empty builder', 'Adds native content below the message.')
      ]
    },
    slug: 'alert',
    summary: 'Present inline native feedback using shared neutral, destructive, success, and warning treatments.'
  },
  {
    accessibility:
      'Progress exposes normalized minimum, maximum, and current values. Provide a label when surrounding text does not name the operation.',
    category: 'Feedback',
    examples: {
      android: `LumenProgress(
    value = 72f,
    segments = 8,
    label = "Profile completion"
)`,
      apple: `LumenProgress(
    value: 72,
    label: "Profile completion",
    segments: 8
)`,
      harmonyos: `LumenTheme() {
  LumenProgress({ value: 72, max: 100, label: 'Profile completion', segments: 8 })
}`,
      'react-native': `<LumenProgress
  value={72}
  segments={8}
  label="Profile completion"
/>`
    },
    exports: {
      android: 'LumenProgress',
      apple: 'LumenProgress',
      harmonyos: 'LumenProgress',
      'react-native': 'LumenProgress'
    },
    guidance:
      'Use only for determinate progress. Values are clamped into the valid range; invalid maximum values fall back to 100.',
    name: 'Progress',
    properties: [
      property(
        'value',
        { android: 'Float', apple: 'Double', 'react-native': 'number' },
        '0',
        'Provides the current determinate value.'
      ),
      property(
        'max',
        { android: 'Float', apple: 'Double', 'react-native': 'number' },
        '100',
        'Provides the positive maximum value.'
      ),
      property(
        'segments',
        { android: 'Int', apple: 'Int', 'react-native': 'number' },
        '1',
        'Divides the track into 1 to 24 cells. A partial cell shows the remaining fraction.'
      ),
      property('label', 'String?', 'nil', 'Names the progress operation.'),
      property(
        {
          android: 'modifier',
          apple: 'SwiftUI modifiers',
          'react-native': 'color / style'
        },
        'Native presentation API',
        '—',
        'Adjusts native layout or optional indicator color.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('value', 'number', '0', 'Sets the current value within the range from zero to max.'),
        property('max', 'number', '100', 'Sets a finite positive maximum.'),
        property('segments', 'number', '1', 'Divides the track into 1 to 24 cells.'),
        property('label', 'string', 'Progress', 'Names the measured operation.')
      ]
    },
    slug: 'progress',
    summary: 'Show normalized determinate progress with native accessibility semantics.'
  },
  {
    accessibility:
      'The placeholder is decorative by default. A concise label exposes one indeterminate loading state when surrounding content does not already do so.',
    category: 'Feedback',
    examples: {
      android: `LumenSkeleton(
    pattern = LumenSkeletonPattern.Dots,
    height = 16.dp,
    label = "Loading profile"
)`,
      apple: `LumenSkeleton(
    height: 16,
    pattern: .dots,
    label: "Loading profile"
)`,
      harmonyos: `LumenTheme() {
  LumenSkeleton({ blockHeight: 16, pattern: LumenSkeletonPattern.Dots, label: 'Loading profile' })
}`,
      'react-native': `<LumenSkeleton
  height={16}
  pattern="dots"
  label="Loading profile"
/>`
    },
    exports: {
      android: 'LumenSkeleton',
      apple: 'LumenSkeleton',
      harmonyos: 'LumenSkeleton',
      'react-native': 'LumenSkeleton'
    },
    guidance:
      'Use several decorative shapes inside one labeled loading region, or label a single skeleton when it is the only loading indicator. Do not announce every placeholder line.',
    name: 'Skeleton',
    properties: [
      property('shape', 'text · rectangle · circle', 'text', 'Selects the placeholder geometry.'),
      property(
        'pattern',
        'solid · dots',
        'Theme',
        'Defaults to dots in the Dots theme and solid elsewhere. Set a pattern to override the theme.'
      ),
      property(
        'width',
        { android: 'Dp?', apple: 'CGFloat?', 'react-native': 'DimensionValue' },
        { android: 'Fill width', apple: 'Fill width', 'react-native': '100%' },
        'Controls native width; circles use their height when omitted.'
      ),
      property(
        'height',
        { android: 'Dp', apple: 'CGFloat', 'react-native': 'number' },
        '16',
        'Provides a positive finite height; invalid values normalize to 16.'
      ),
      property('label', 'String?', 'nil', 'Exposes an indeterminate loading state instead of decorative content.')
    ],
    platformProperties: {
      harmonyos: [
        property(
          'shape',
          'LumenSkeletonShape',
          'LumenSkeletonShape.Text',
          'Selects text, rectangle, or circle geometry.'
        ),
        property(
          'pattern',
          'LumenSkeletonPattern',
          'LumenSkeletonPattern.Solid',
          'Both solid and dotted fills stay still.'
        ),
        property(
          'blockWidth / blockHeight',
          'number / number',
          '0 / 16',
          'Sets dimensions in vp. Zero width fills the parent. Circles use their height for both dimensions.'
        ),
        property(
          'label / loadingLabel',
          'string / string',
          'Empty string / Loading',
          'A nonblank label exposes the placeholder with its loading description.'
        )
      ]
    },
    slug: 'skeleton',
    summary: 'Represent loading text, rectangles, and circles with quiet semantic placeholders.'
  },
  {
    accessibility:
      'The native trigger exposes expanded or collapsed state. Collapsed content leaves the accessibility and focus trees.',
    category: 'Layout',
    examples: {
      android: `LumenDisclosure(
    title = "Implementation notes",
    expanded = expanded,
    onExpandedChange = ::setExpanded
) {
    LumenText("Native details")
}`,
      apple: `LumenDisclosure(
    "Implementation notes",
    isExpanded: $isExpanded
) {
    LumenText("Native details")
}`,
      'react-native': `<LumenDisclosure
  title="Implementation notes"
  expanded={expanded}
  onExpandedChange={setExpanded}
>
  <LumenText>Native details</LumenText>
</LumenDisclosure>`
    },
    exports: {
      android: 'LumenDisclosure',
      apple: 'LumenDisclosure',
      'react-native': 'LumenDisclosure'
    },
    guidance:
      'Use for optional supporting detail within the current screen. Keep navigation and multi-step application structure in platform navigation containers.',
    name: 'Disclosure',
    properties: [
      property('title', 'String', 'Required', 'Names the disclosure trigger.'),
      property(
        {
          android: 'expanded',
          apple: 'isExpanded',
          'react-native': 'expanded'
        },
        {
          android: 'Boolean',
          apple: 'Binding<Bool>',
          'react-native': 'boolean'
        },
        'Required',
        'Stores the controlled expanded state.'
      ),
      property(
        {
          android: 'onExpandedChange',
          apple: 'Binding setter',
          'react-native': 'onExpandedChange'
        },
        '(Boolean) -> Unit',
        'Required',
        'Updates the controlled state.'
      ),
      property('description', 'String?', 'nil', 'Adds concise supporting copy to the trigger.'),
      property(
        { android: 'enabled', apple: 'isEnabled', 'react-native': 'disabled' },
        'Boolean',
        { android: 'true', apple: 'true', 'react-native': 'false' },
        'Controls native disabled state.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        'Native content',
        'Required',
        'Provides content that is mounted only while expanded.'
      ),
      property(
        { android: 'variant' },
        { android: 'LumenDisclosureVariant' },
        { android: 'Default' },
        'Unframed drops the surface and border so a disclosure can sit inside a card.'
      )
    ],
    slug: 'disclosure',
    summary: 'Reveal optional native content through a controlled, accessible disclosure trigger.'
  },
  {
    accessibility:
      'Supply a label when the avatar conveys identity. Omit it when the same name appears adjacent and the image is decorative.',
    category: 'Data display',
    examples: {
      android: `LumenAvatar(
    fallback = "SM",
    size = LumenAvatarSize.Lg,
    label = "Santiago Molina",
    rounded = true
)`,
      apple: `LumenAvatar(
    fallback: "SM",
    size: .lg,
    label: "Santiago Molina",
    rounded: true
)`,
      'react-native': `<LumenAvatar
  fallback="SM"
  size="lg"
  rounded
  label="Santiago Molina"
/>`
    },
    exports: {
      android: 'LumenAvatar',
      apple: 'LumenAvatar',
      'react-native': 'LumenAvatar'
    },
    guidance: 'Keep image sources native to the platform. Use initials or a short fallback when no image is available.',
    name: 'Avatar',
    properties: [
      property(
        { android: 'painter', apple: 'image', 'react-native': 'source' },
        {
          android: 'Painter?',
          apple: 'Image?',
          'react-native': 'ImageSourcePropType?'
        },
        'nil',
        'Provides the platform-native image source.'
      ),
      property('fallback', 'String', '?', 'Provides fallback text, normally initials.'),
      property('size', 'sm · md · lg', 'md', 'Uses a 32, 40, or 56 unit diameter.'),
      property(
        'rounded',
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'false',
        'Crops the photo or initials to a rounded square.'
      ),
      property('label', 'String?', 'nil', 'Names an identity-bearing avatar.')
    ],
    slug: 'avatar',
    summary: 'Display a native image or fallback identity at shared avatar sizes.'
  },
  {
    accessibility:
      'The native multiline editor keeps platform text-entry behavior, exposes its visible label, and presents supporting or error context without replacing the current value.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ReleaseNotesExample() {
    var notes by remember { mutableStateOf("") }

    LumenTextarea(
        value = notes,
        onValueChange = { notes = it },
        label = "Release notes",
        description = "Summarize what changed for your team."
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ShortBioExample() {
    var bio by remember { mutableStateOf("") }

    LumenTextarea(
        value = bio,
        onValueChange = { bio = it },
        label = "Short bio",
        description = "\${bio.length} of 140 characters",
        errorMessage = if (bio.length > 140) "Shorten your bio to 140 characters or fewer." else null
    )
}`,
          description: 'errorMessage replaces the description and marks the field invalid until the text fits.',
          id: 'validation-error',
          label: 'Validation error'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ApprovalNoteExample() {
    var note by remember { mutableStateOf("Approved by the release council after the accessibility review.") }

    LumenTextarea(
        value = note,
        onValueChange = { note = it },
        label = "Approval note",
        enabled = false
    )
}`,
          description:
            'The Compose field has no read-only mode. enabled = false blocks editing and keeps the text visible.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ReleaseNotesExample: View {
    @State private var notes = ""

    var body: some View {
        LumenTextarea("Release notes", text: $notes, description: "Summarize what changed for your team.")
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ShortBioExample: View {
    @State private var bio = ""

    private var bioError: LocalizedStringKey? {
        bio.count > 140 ? "Shorten your bio to 140 characters or fewer." : nil
    }

    var body: some View {
        LumenTextarea("Short bio", text: $bio, description: "Up to 140 characters.", errorMessage: bioError)
    }
}`,
          description: 'errorMessage replaces the description and marks the field invalid until the text fits.',
          id: 'validation-error',
          label: 'Validation error'
        },
        {
          code: `import LumenUI
import SwiftUI

struct MeetingNotesExample: View {
    @State private var notes = ""

    var body: some View {
        LumenTextarea("Meeting notes", text: $notes, lineLimit: 3...8)
    }
}`,
          description: 'lineLimit grows the editor with its content inside a range of lines.',
          id: 'line-limit',
          label: 'Line limit'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenTextarea({
    value: this.notes,
    label: 'Release notes',
    description: 'Summarize the visible changes.',
    onValueChange: (value: string) => {
      this.notes = value
    }
  })
}`,
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenTextarea } from '@santi020k/lumen-react-native'

export function ReleaseNotes() {
  const [notes, setNotes] = useState('')

  return (
    <LumenTextarea
      description="Summarize what changed for your team."
      label="Release notes"
      onChangeText={setNotes}
      value={notes}
    />
  )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenTextarea } from '@santi020k/lumen-react-native'

const limit = 140

export function ShortBio() {
  const [bio, setBio] = useState('')
  const tooLong = bio.length > limit

  return (
    <LumenTextarea
      description={\`\${bio.length} of \${limit} characters\`}
      errorMessage={tooLong ? \`Shorten your bio to \${limit} characters or fewer.\` : undefined}
      label="Short bio"
      onChangeText={setBio}
      value={bio}
    />
  )
}`,
          description: 'errorMessage replaces the description and marks the field invalid until the text fits.',
          id: 'validation-error',
          label: 'Validation error'
        },
        {
          code: `import { useState } from 'react'
import { LumenTextarea } from '@santi020k/lumen-react-native'

export function ApprovalNote() {
  const [note, setNote] = useState('Approved by the release council after the accessibility review.')

  return <LumenTextarea editable={false} label="Approval note" onChangeText={setNote} value={note} />
}`,
          description: 'editable={false} keeps long text readable while blocking edits.',
          id: 'read-only',
          label: 'Read-only'
        }
      ]
    },
    exports: {
      android: 'LumenTextarea',
      apple: 'LumenTextarea',
      harmonyos: 'LumenTextarea',
      'react-native': 'LumenTextarea'
    },
    guidance:
      'Use for multi-line freeform input. Prefer Text field for short single-line values and keep validation messages concise.',
    name: 'Textarea',
    properties: [
      property('label', 'String', 'Required', 'Provides the visible and accessible label.'),
      property(
        { android: 'value', apple: 'text', 'react-native': 'value' },
        {
          android: 'String',
          apple: 'Binding<String>',
          'react-native': 'string'
        },
        'Required',
        'Stores the controlled text value.'
      ),
      property(
        {
          android: 'onValueChange',
          apple: 'Binding setter',
          'react-native': 'onChangeText'
        },
        '(String) -> Unit',
        'Required',
        'Updates the controlled text value.'
      ),
      property('description', 'String?', 'nil', 'Adds supporting input guidance.'),
      property('errorMessage', 'String?', 'nil', 'Marks and explains an invalid value.')
    ],
    platformProperties: {
      harmonyos: [
        property('value', 'string', 'Empty string', 'Stores the controlled multiline text.'),
        property('onValueChange', '(value: string) => void', 'No action', 'Reports edits to the parent.'),
        property(
          'label / placeholder',
          'string / string',
          'Empty strings',
          'Names the editor and supplies a hint for an empty value.'
        ),
        property(
          'description / errorMessage',
          'string / string',
          'Empty strings',
          'Provides supporting text. A validation message takes precedence.'
        ),
        property('invalid', 'boolean', 'false', 'Applies the invalid border treatment.'),
        property('lines', 'number', '4', 'Sets the minimum editor height using two to twelve lines.'),
        property('isDisabled', 'boolean', 'false', 'Disables native interaction.')
      ]
    },
    slug: 'textarea',
    summary: 'Capture multiline native text with shared labeling, supporting copy, and error treatment.'
  },
  {
    accessibility:
      'The label and messages provide context without merging the semantics of contained native controls or their actions.',
    category: 'Forms',
    examples: {
      android: `LumenFieldGroup(
    label = "Notification channels",
    description = "Choose every channel the team should use.",
    required = true
) {
    NotificationControls()
}`,
      apple: `LumenFieldGroup(
    "Notification channels",
    description: "Choose every channel the team should use.",
    required: true
) {
    NotificationControls()
}`,
      'react-native': `<LumenFieldGroup
  label="Notification channels"
  description="Choose every channel the team should use."
  required
>
  <NotificationControls />
</LumenFieldGroup>`
    },
    exports: {
      android: 'LumenFieldGroup',
      apple: 'LumenFieldGroup',
      'react-native': 'LumenFieldGroup'
    },
    guidance:
      'Use when several controls share one label or validation message. Do not use it to duplicate a label already owned by one Text field or Textarea.',
    name: 'Field group',
    properties: [
      property('label', 'String', 'Required', 'Names the grouped field controls.'),
      property('description', 'String?', 'nil', 'Adds shared supporting guidance.'),
      property('errorMessage', 'String?', 'nil', 'Adds a shared validation message.'),
      property('required', 'Boolean', 'false', 'Shows that the grouped answer is required.'),
      property(
        { android: 'requiredLabel', 'react-native': 'requiredLabel' },
        'String',
        'required',
        'Localizes the spoken required-field description. SwiftUI resolves the Required key through application localization.'
      ),
      property('content', 'Native content', 'Required', 'Provides independently accessible controls.')
    ],
    slug: 'field-group',
    summary: 'Compose related native controls under one label, description, required state, and validation message.'
  },
  {
    accessibility:
      'A selectable chip reports selected and disabled state. Its optional removal action remains separately named and operable.',
    category: 'Actions',
    examples: {
      android: `LumenChip(
    label = "Design",
    selected = selected,
    onClick = { selected = !selected },
    onRemove = ::removeDesign
)`,
      apple: `LumenChip(
    "Design",
    selected: selected,
    removeLabel: "Remove Design",
    onPress: { selected.toggle() },
    onRemove: removeDesign
)`,
      'react-native': `<LumenChip
  label="Design"
  selected={selected}
  onPress={() => setSelected(!selected)}
  onRemove={removeDesign}
/>`
    },
    exports: {
      android: 'LumenChip',
      apple: 'LumenChip',
      'react-native': 'LumenChip'
    },
    guidance:
      'Use for compact filters, assigned values, or removable tokens. Use Badge for display-only status and Segmented control for mutually exclusive peer choices.',
    name: 'Chip',
    properties: [
      property('label', 'String', 'Required', 'Provides visible chip text.'),
      property('selected', 'Boolean', 'false', 'Exposes selected state.'),
      property(
        { android: 'onClick', apple: 'onPress', 'react-native': 'onPress' },
        'Callback?',
        'nil',
        'Makes the chip selectable or actionable.'
      ),
      property('onRemove', 'Callback?', 'nil', 'Adds a separate removal action.'),
      property('removeLabel', 'String', 'Remove label', 'Names the removal action.')
    ],
    slug: 'chip',
    summary: 'Represent compact selected, actionable, or removable values with native interaction semantics.'
  },
  {
    accessibility:
      'The group contains each native button without combining action names or changing activation behavior.',
    category: 'Layout',
    examples: {
      android: `LumenButtonGroup {
    LumenButton(onClick = ::save) { Text("Save") }
    LumenButton(onClick = ::cancel, intent = LumenButtonIntent.Secondary) { Text("Cancel") }
}`,
      apple: `LumenButtonGroup {
    LumenButton("Save", action: save)
    LumenButton("Cancel", intent: .secondary, action: cancel)
}`,
      'react-native': `<LumenButtonGroup>
  <LumenButton onPress={save}>Save</LumenButton>
  <LumenButton intent="secondary" onPress={cancel}>Cancel</LumenButton>
</LumenButtonGroup>`
    },
    exports: {
      android: 'LumenButtonGroup',
      apple: 'LumenButtonGroup',
      'react-native': 'LumenButtonGroup'
    },
    guidance:
      'Use for a small set of related actions. Do not use it for single selection; use Segmented control or Radio group instead.',
    name: 'Button group',
    properties: [
      property(
        'orientation',
        'horizontal · vertical',
        'horizontal',
        'Prefers horizontal or vertical actions. Horizontal groups wrap or stack when space or accessibility text requires it.'
      ),
      property('content', 'Native buttons', 'Required', 'Provides independently operable actions.')
    ],
    slug: 'button-group',
    summary: 'Lay out a small set of related native actions horizontally or vertically.'
  },
  {
    accessibility:
      'The toast announces concise feedback while optional action and dismissal controls keep independent native labels.',
    category: 'Feedback',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SaveToastExample() {
    var showToast by remember { mutableStateOf(false) }

    Column {
        LumenButton(onClick = { showToast = true }) { LumenText("Save") }
        if (showToast) {
            LumenToast(
                title = "Changes saved",
                description = "All changes are stored on this device.",
                variant = LumenBannerVariant.Success,
                onDismiss = { showToast = false }
            )
        }
    }
}`,
          description: 'The host decides when the toast appears. onDismiss adds the close button.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ArchivedToastExample() {
    var archived by remember { mutableStateOf(true) }
    var showToast by remember { mutableStateOf(true) }

    Column {
        LumenText(if (archived) "Atlas is archived" else "Atlas is active")
        if (showToast) {
            LumenToast(title = "Project archived", onDismiss = { showToast = false }) {
                LumenButton(
                    onClick = { archived = false },
                    intent = LumenButtonIntent.Quiet,
                    size = LumenControlSize.Sm
                ) { LumenText("Undo") }
            }
        }
    }
}`,
          description: 'Offer one short action such as Undo, and keep it available elsewhere too.',
          id: 'with-action',
          label: 'With action'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct SaveToastExample: View {
    @State private var showsToast = false

    var body: some View {
        VStack(spacing: 12) {
            LumenButton("Save") { showsToast = true }
            if showsToast {
                LumenToast(
                    "Changes saved",
                    description: "All changes are stored on this device.",
                    variant: .success,
                    onDismiss: { showsToast = false }
                )
            }
        }
    }
}`,
          description: 'The host decides when the toast appears. onDismiss adds the close button.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ArchivedToastExample: View {
    @State private var isArchived = true
    @State private var showsToast = true

    var body: some View {
        VStack(spacing: 12) {
            LumenText(isArchived ? "Atlas is archived" : "Atlas is active")
            if showsToast {
                LumenToast("Project archived", onDismiss: { showsToast = false }) {
                    LumenButton("Undo", intent: .quiet, size: .sm) { isArchived = false }
                }
            }
        }
    }
}`,
          description: 'Offer one short action such as Undo, and keep it available elsewhere too.',
          id: 'with-action',
          label: 'With action'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenToast } from '@santi020k/lumen-react-native'

export function SaveToast() {
  const [visible, setVisible] = useState(false)

  return (
    <>
      <LumenButton onPress={() => setVisible(true)}>Save</LumenButton>
      {visible ? (
        <LumenToast
          description="All changes are stored on this device."
          onDismiss={() => setVisible(false)}
          title="Changes saved"
          variant="success"
        />
      ) : null}
    </>
  )
}`,
          description: 'The host decides when the toast renders. onDismiss adds the close button.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { LumenButton, LumenToast, useToast } from '@santi020k/lumen-react-native'

export function ExportToasts() {
  const { create, getToastProps, toasts } = useToast({ defaultDuration: 4000, maxCount: 3 })
  const startExport = () => create({ description: 'We will notify you when it finishes.', title: 'Export started' })

  return (
    <>
      <LumenButton onPress={startExport}>Export</LumenButton>
      {toasts.map(toast => (
        <LumenToast key={toast.id} {...getToastProps(toast)} />
      ))}
    </>
  )
}`,
          description: 'useToast owns the queue, timers, and dismissal; LumenToast only renders each record.',
          id: 'queue',
          label: 'Queue with useToast'
        },
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenText, LumenToast } from '@santi020k/lumen-react-native'

export function ArchivedToast() {
  const [archived, setArchived] = useState(true)
  const [visible, setVisible] = useState(true)

  return (
    <>
      <LumenText>{archived ? 'Atlas is archived' : 'Atlas is active'}</LumenText>
      {visible ? (
        <LumenToast
          action={<LumenButton intent="quiet" onPress={() => setArchived(false)} size="sm">Undo</LumenButton>}
          onDismiss={() => setVisible(false)}
          title="Project archived"
        />
      ) : null}
    </>
  )
}`,
          description: 'Offer one short action such as Undo, and keep it available elsewhere too.',
          id: 'with-action',
          label: 'With action'
        }
      ]
    },
    exports: {
      android: 'LumenToast',
      apple: 'LumenToast',
      'react-native': 'LumenToast'
    },
    guidance:
      'Use for brief feedback after an operation. Application state owns presentation and timing so navigation and lifecycle behavior remain native.',
    name: 'Toast',
    properties: [
      property('title', 'String', 'Required', 'Provides concise feedback.'),
      property('description', 'String?', 'nil', 'Adds short supporting context.'),
      property('variant', 'default · destructive · success · warning', 'default', 'Selects semantic feedback tone.'),
      property('action', 'Native action content', 'nil', 'Provides one optional recovery action.'),
      property('onDismiss', 'Callback?', 'nil', 'Adds a labeled dismissal action.')
    ],
    slug: 'toast',
    summary: 'Present app-controlled transient native feedback with semantic tone and optional actions.'
  }
]

const additionalDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'The visible label and native switch expose standard platform state and activation behavior.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun NotificationsToggleExample() {
    var enabled by remember { mutableStateOf(true) }

    LumenToggle(
        label = "Push notifications",
        checked = enabled,
        onCheckedChange = { enabled = it },
        onLabel = "On",
        offLabel = "Off"
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun AutoUpdateToggleExample() {
    var autoUpdate by remember { mutableStateOf(false) }

    LumenToggle(
        label = "Automatic updates",
        checked = autoUpdate,
        onCheckedChange = { autoUpdate = it },
        description = "Installs patches overnight while the device charges."
    )
}`,
          description: 'Describe the effect of the setting, not the switch itself.',
          id: 'with-description',
          label: 'With description'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ManagedToggleExample() {
    var backups by remember { mutableStateOf(true) }

    LumenToggle(
        label = "Cloud backups",
        checked = backups,
        onCheckedChange = { backups = it },
        description = "Managed by your organization.",
        enabled = false
    )
}`,
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct NotificationsToggleExample: View {
    @State private var isEnabled = true

    var body: some View {
        LumenToggle("Push notifications", isOn: $isEnabled)
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct AutoUpdateToggleExample: View {
    @State private var autoUpdate = false

    var body: some View {
        LumenToggle(isOn: $autoUpdate) {
            VStack(alignment: .leading, spacing: 2) {
                LumenText("Automatic updates")
                LumenText("Installs patches overnight.", variant: .caption, tone: .muted)
            }
        }
    }
}`,
          description: 'The label builder can add supporting text under the title.',
          id: 'custom-label',
          label: 'Custom label'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ManagedToggleExample: View {
    @State private var backups = true

    var body: some View {
        LumenToggle("Cloud backups", isOn: $backups)
            .disabled(true)
    }
}`,
          description: 'Disable the toggle through the SwiftUI environment.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenToggle({
    label: 'Automatic updates',
    value: this.automaticUpdates,
    onValueChange: (value: boolean) => {
      this.automaticUpdates = value
    }
  })
}`,
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenToggle } from '@santi020k/lumen-react-native'

export function NotificationsToggle() {
  const [enabled, setEnabled] = useState(true)

  return <LumenToggle label="Push notifications" onValueChange={setEnabled} value={enabled} />
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenToggle } from '@santi020k/lumen-react-native'

export function AutoUpdateToggle() {
  const [autoUpdate, setAutoUpdate] = useState(false)

  return (
    <LumenToggle
      description="Installs patches overnight while the device charges."
      label="Automatic updates"
      onValueChange={setAutoUpdate}
      value={autoUpdate}
    />
  )
}`,
          description: 'Describe the effect of the setting, not the switch itself.',
          id: 'with-description',
          label: 'With description'
        },
        {
          code: `import { useState } from 'react'
import { LumenToggle } from '@santi020k/lumen-react-native'

export function ManagedToggle() {
  const [backups, setBackups] = useState(true)

  return (
    <LumenToggle
      description="Managed by your organization."
      disabled
      label="Cloud backups"
      onValueChange={setBackups}
      value={backups}
    />
  )
}`,
          id: 'disabled',
          label: 'Disabled'
        }
      ]
    },
    exports: {
      android: 'LumenToggle',
      apple: 'LumenToggle',
      harmonyos: 'LumenToggle',
      'react-native': 'LumenToggle'
    },
    guidance:
      'Use for an immediately applied Boolean setting. Use a button when an action does not represent persistent on/off state.',
    name: 'Toggle',
    properties: [
      property(
        { android: 'checked', apple: 'isOn', 'react-native': 'value' },
        {
          android: 'Boolean',
          apple: 'Binding<Bool>',
          'react-native': 'boolean'
        },
        'Required',
        'Stores native on/off state.'
      ),
      property(
        'label',
        {
          android: 'String',
          apple: 'LocalizedStringKey or custom View',
          'react-native': 'string'
        },
        'Required',
        'Provides the visible and accessible label.'
      ),
      property(
        {
          android: 'onCheckedChange',
          apple: 'Binding setter',
          'react-native': 'onValueChange'
        },
        '(Boolean) -> Unit',
        'Required',
        'Updates the controlled state.'
      ),
      property(
        {
          android: 'showLabel',
          apple: '.labelsHidden()',
          'react-native': 'showLabel'
        },
        'Boolean',
        'true',
        'Can visually hide a repeated label while preserving its accessible name.'
      ),
      property('enabled', 'Boolean', 'true', 'Controls native disabled state.'),
      property(
        { android: 'onLabel / offLabel' },
        { android: 'String? / String?' },
        { android: 'null' },
        'Localized state text. When set, TalkBack announces each change while the row keeps focus.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('value', 'boolean', 'false', 'Stores the controlled switch state.'),
        property('onValueChange', '(value: boolean) => void', 'No action', 'Reports a change to the parent.'),
        property(
          'label / description',
          'string / string',
          'Empty strings',
          'Names the control and supplies optional supporting text.'
        ),
        property(
          'controlSize',
          'LumenControlSize.Sm · Md · Lg',
          'LumenControlSize.Md',
          'Sets the control density while preserving a 44 vp minimum target.'
        ),
        property('isDisabled', 'boolean', 'false', 'Disables native interaction.')
      ]
    },
    slug: 'toggle',
    summary: 'Present a labeled native switch with Lumen brand tint.'
  },
  {
    accessibility:
      'The explanatory copy and trailing control remain contained while the control preserves independent focus and semantics.',
    category: 'Forms',
    examples: {
      android: [
        {
          id: 'basic',
          label: 'Basic',
          code: `LumenSettingsRow(
    title = "Automatic updates",
    description = "Download stable updates automatically.",
    control = {
        LumenToggle(
            label = "Automatic updates",
            checked = automaticUpdates,
            showLabel = false,
            onCheckedChange = ::setAutomaticUpdates
        )
    }
)`
        },
        {
          id: 'framed-group',
          label: 'Framed group',
          description: 'One frame with hairline separators between visible rows.',
          code: `LumenSettingsGroup(rows = listOf(
    { LumenSettingsRow("Automatic updates") { LumenToggle("Automatic updates", automaticUpdates, ::setAutomaticUpdates) } },
    { LumenSettingsRow("Notifications") { LumenToggle("Notifications", notifications, ::setNotifications) } }
))`
        }
      ],
      apple: [
        {
          id: 'basic',
          label: 'Basic',
          code: `LumenSettingsRow(
    "Automatic updates",
    description: "Download stable updates automatically.",
    icon: .refreshCw
) {
    LumenToggle("Automatic updates", isOn: $automaticUpdates)
        .labelsHidden()
}`
        },
        {
          id: 'framed-group',
          label: 'Framed group',
          description: 'One frame with hairline separators between visible rows.',
          code: `LumenSettingsGroup {
    LumenSettingsRow("Automatic updates") { LumenToggle("Automatic updates", isOn: $automaticUpdates) }
    LumenSettingsRow("Notifications") { LumenToggle("Notifications", isOn: $notifications) }
}`
        }
      ],
      'react-native': [
        {
          id: 'basic',
          label: 'Basic',
          code: `<LumenSettingsRow
  title="Automatic updates"
  description="Download stable updates automatically."
  control={
    <LumenToggle
      label="Automatic updates"
      value={automaticUpdates}
      showLabel={false}
      onValueChange={setAutomaticUpdates}
    />
  }
/>`
        },
        {
          id: 'framed-group',
          label: 'Framed group',
          description: 'One frame with hairline separators between visible rows.',
          code: `<LumenSettingsGroup>
  <LumenSettingsRow title="Automatic updates" control={<LumenToggle label="Automatic updates" value={automaticUpdates} onValueChange={setAutomaticUpdates} />} />
  <LumenSettingsRow title="Notifications" control={<LumenToggle label="Notifications" value={notifications} onValueChange={setNotifications} />} />
</LumenSettingsGroup>`
        }
      ]
    },
    exports: {
      android: 'LumenSettingsRow',
      apple: 'LumenSettingsRow',
      'react-native': 'LumenSettingsRow'
    },
    guidance:
      'Use to align repeated settings rows. The trailing content should be a compact native control rather than unrelated actions. Add a press action for a navigation row: the whole row becomes one button with a trailing chevron.',
    name: 'Settings row',
    properties: [
      property(
        'LumenSettingsGroup',
        {
          android: 'rows: List<@Composable () -> Unit>',
          apple: '@ViewBuilder content',
          'react-native': 'children: ReactNode'
        },
        'Optional wrapper',
        'Frames related rows and separates visible children with hairlines.'
      ),
      property(
        'title',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Names the setting.'
      ),
      property(
        'description',
        {
          android: 'String?',
          apple: 'LocalizedStringKey?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds supporting explanation.'
      ),
      property(
        { android: 'graphic', apple: 'systemName', 'react-native': 'graphic' },
        {
          android: '(@Composable () -> Unit)?',
          apple: 'SF Symbol name?',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds an optional leading graphic.'
      ),
      property(
        'control',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Control',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'Required unless action', 'react-native': 'undefined' },
        'Provides the trailing native control, or a passive value beside the chevron of a navigation row.'
      ),
      property(
        { android: 'onClick', apple: 'action', 'react-native': 'onPress' },
        { android: '(() -> Unit)?', apple: '(() -> Void)?', 'react-native': '() => void' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Makes the row a navigation button with a trailing chevron that mirrors in right-to-left layouts.'
      )
    ],
    slug: 'settings-row',
    summary: 'Align a setting title and explanation with an optional graphic and trailing native control.'
  },
  {
    accessibility:
      'The picker retains native selection semantics, keyboard behavior, and assistive-technology announcements for its selected value.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun RegionPickerExample() {
    var region by remember { mutableStateOf("eu") }

    LumenPicker(
        label = "Data region",
        value = region,
        options = listOf(
            LumenPickerOption("us", "United States"),
            LumenPickerOption("eu", "European Union"),
            LumenPickerOption("apac", "Asia Pacific")
        ),
        onValueChange = { region = it }
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun PlanPickerExample() {
    var plan by remember { mutableStateOf("team") }

    LumenPicker(
        label = "Plan",
        value = plan,
        options = listOf(
            LumenPickerOption("starter", "Starter"),
            LumenPickerOption("team", "Team"),
            LumenPickerOption("enterprise", "Enterprise (contact sales)", enabled = false)
        ),
        onValueChange = { plan = it }
    )
}`,
          description: 'A disabled option stays listed but cannot be chosen.',
          id: 'unavailable-option',
          label: 'Unavailable option'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun LockedRegionPickerExample() {
    var region by remember { mutableStateOf("eu") }

    LumenPicker(
        label = "Data region",
        value = region,
        options = listOf(LumenPickerOption("eu", "European Union"), LumenPickerOption("us", "United States")),
        onValueChange = { region = it },
        enabled = false
    )
}`,
          description: 'enabled = false keeps the current choice visible while preventing changes.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct RegionPickerExample: View {
    @State private var region = "eu"

    var body: some View {
        LumenPicker("Data region", selection: $region) {
            Text("United States").tag("us")
            Text("European Union").tag("eu")
            Text("Asia Pacific").tag("apac")
        }
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct SortPickerExample: View {
    @State private var sort = "recent"

    var body: some View {
        LumenPicker("Sort by", selection: $sort, style: .menu) {
            Text("Most recent").tag("recent")
            Text("Name").tag("name")
            Text("Size").tag("size")
        }
    }
}`,
          description: 'The menu style keeps long option lists compact.',
          id: 'menu',
          label: 'Menu style'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ProfilePickerExample: View {
    @State private var profile = "balanced"

    var body: some View {
        LumenPicker("Performance profile", selection: $profile, style: .segmented) {
            Text("Quiet").tag("quiet")
            Text("Balanced").tag("balanced")
            Text("Fast").tag("fast")
        }
    }
}`,
          description: 'Use the segmented style for two to four short, mutually exclusive options.',
          id: 'segmented',
          label: 'Segmented style'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenPicker } from '@santi020k/lumen-react-native'

const regions = [
  { label: 'United States', value: 'us' },
  { label: 'European Union', value: 'eu' },
  { label: 'Asia Pacific', value: 'apac' }
]

export function RegionPicker() {
  const [region, setRegion] = useState('eu')

  return <LumenPicker label="Data region" onValueChange={setRegion} options={regions} value={region} />
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenPicker } from '@santi020k/lumen-react-native'

const plans = [
  { label: 'Starter', value: 'starter' },
  { label: 'Team', value: 'team' },
  { disabled: true, label: 'Enterprise (contact sales)', value: 'enterprise' }
]

export function PlanPicker() {
  const [plan, setPlan] = useState('team')

  return <LumenPicker label="Plan" onValueChange={setPlan} options={plans} value={plan} />
}`,
          description: 'A disabled option stays listed but cannot be chosen.',
          id: 'unavailable-option',
          label: 'Unavailable option'
        },
        {
          code: `import { useState } from 'react'
import { LumenPicker } from '@santi020k/lumen-react-native'

export function LockedRegionPicker() {
  const [region, setRegion] = useState('eu')

  return (
    <LumenPicker
      enabled={false}
      label="Data region"
      onValueChange={setRegion}
      options={[
        { label: 'European Union', value: 'eu' },
        { label: 'United States', value: 'us' }
      ]}
      value={region}
    />
  )
}`,
          description: 'enabled={false} keeps the current choice visible while preventing changes.',
          id: 'disabled',
          label: 'Disabled'
        }
      ]
    },
    exports: {
      android: 'LumenPicker',
      apple: 'LumenPicker',
      'react-native': 'LumenPicker'
    },
    guidance:
      'Use native menu or picker presentation for a compact single choice. Use Segmented control when a small peer set should remain visible.',
    name: 'Picker',
    properties: [
      property(
        { android: 'value', apple: 'selection', 'react-native': 'value' },
        {
          android: 'T',
          apple: 'Binding<SelectionValue>',
          'react-native': 'Value extends string | number'
        },
        'Required',
        'Stores the selected value.'
      ),
      property(
        { android: 'options', apple: 'content', 'react-native': 'options' },
        {
          android: 'List<LumenPickerOption<T>>',
          apple: '@ViewBuilder () -> Content',
          'react-native': 'readonly LumenPickerOption<Value>[]'
        },
        'Required',
        'Provides labeled native options.'
      ),
      property(
        { android: 'onValueChange', apple: 'Binding setter', 'react-native': 'onValueChange' },
        {
          android: '(T) -> Unit',
          apple: 'Binding setter',
          'react-native': '(value: Value) => void'
        },
        'Required',
        'Updates the selected value.'
      ),
      property(
        { android: 'enabled', apple: 'style', 'react-native': 'enabled' },
        {
          android: 'Boolean',
          apple: 'automatic · menu · segmented',
          'react-native': 'boolean'
        },
        { android: 'true', apple: 'automatic', 'react-native': 'true' },
        'Controls native availability or presentation.'
      )
    ],
    slug: 'picker',
    summary: 'Choose one controlled value through native or accessible menu presentation.'
  },
  {
    accessibility:
      'Keep the label and value available to assistive technology even when the screen supplies its own heading. If color signals a warning or success, include that meaning in the formatted value.',
    category: 'Forms',
    examples: {
      android: `LumenSlider(
    label = "Minimum speed",
    value = minimumSpeed,
    onValueChange = ::setMinimumSpeed,
    valueRange = 1_000f..5_000f,
    steps = 39,
    valueLabel = "\${minimumSpeed.toInt()} RPM"
)`,
      apple: `LumenSlider(
    "Minimum speed",
    value: $minimumSpeed,
    in: 1_000...5_000,
    step: 100,
    valueLabel: "\\(Int(minimumSpeed)) RPM"
)`,
      'react-native': `<LumenSlider
  label="Minimum speed"
  value={minimumSpeed}
  min={1_000}
  max={5_000}
  step={100}
  valueLabel={String(minimumSpeed) + ' RPM'}
  onValueChange={setMinimumSpeed}
/>`
    },
    exports: {
      android: 'LumenSlider',
      apple: 'LumenSlider',
      'react-native': 'LumenSlider'
    },
    guidance:
      'Use for an approximate or continuously adjustable numeric value. Prefer TextField or Picker when exact entry is more important.',
    name: 'Slider',
    properties: [
      property(
        'value',
        { android: 'Float', apple: 'Binding<Double>', 'react-native': 'number' },
        'Required',
        'Stores the current numeric value.'
      ),
      property(
        { android: 'valueRange', apple: 'in', 'react-native': 'min / max' },
        {
          android: 'ClosedFloatingPointRange<Float>',
          apple: 'ClosedRange<Double>',
          'react-native': 'number'
        },
        { android: '0f..1f', apple: 'Required', 'react-native': '0 / 100' },
        'Defines the valid range.'
      ),
      property(
        { android: 'steps', apple: 'step', 'react-native': 'step' },
        { android: 'Int', apple: 'Double?', 'react-native': 'number' },
        { android: '0', apple: 'nil', 'react-native': '1% of range' },
        'Compose counts intermediate positions between the endpoints. SwiftUI and React Native take the distance between values.'
      ),
      property(
        'valueLabel',
        { android: 'String', apple: 'String?', 'react-native': 'string' },
        { android: 'value.toString()', apple: 'nil', 'react-native': 'String(value)' },
        'Shows a formatted current value.'
      ),
      property(
        { android: 'tone', apple: 'tone' },
        'LumenMetricTone',
        { android: 'LumenMetricTone.Brand', apple: '.brand' },
        'Colors the active track and thumb.'
      ),
      property(
        { android: 'showsLabel', apple: 'showsLabel' },
        { android: 'Boolean', apple: 'Bool' },
        'true',
        'Set to false when the screen already displays the label and value. The slider retains its accessible name.'
      )
    ],
    slug: 'slider',
    summary: 'Adjust a continuous or stepped numeric value with a visible formatted label.'
  },
  {
    accessibility: 'The field uses native text input and provides a labeled clear button whenever text is present.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectSearchExample() {
    var query by remember { mutableStateOf("") }
    val projects = listOf("Atlas", "Beacon", "Comet", "Drift")
    val matches = projects.filter { it.contains(query.trim(), ignoreCase = true) }

    Column {
        LumenSearchField(value = query, onValueChange = { query = it }, prompt = "Search projects")
        matches.forEach { LumenText(it) }
    }
}`,
          description: 'The prompt names the field and appears as its placeholder.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun CatalogSearchExample() {
    var query by remember { mutableStateOf("") }

    LumenSearchField(
        value = query,
        onValueChange = { query = it },
        prompt = "Search components",
        clearLabel = "Clear component search"
    ) {
        LumenIcon(LumenIcons.Search, contentDescription = null)
    }
}`,
          description: 'Add a decorative graphic and a specific label for the clear button.',
          id: 'with-icon',
          label: 'With icon'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ProjectSearchExample: View {
    @State private var query = ""
    private let projects = ["Atlas", "Beacon", "Comet", "Drift"]

    private var matches: [String] {
        query.isEmpty ? projects : projects.filter { $0.localizedCaseInsensitiveContains(query) }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            LumenSearchField("Search projects", text: $query)
            ForEach(matches, id: \\.self) { LumenText(.verbatim($0)) }
        }
    }
}`,
          description: 'The prompt names the field and appears as its placeholder.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct CatalogSearchExample: View {
    @State private var query = ""

    var body: some View {
        LumenSearchField("Search components", text: $query, clearLabel: "Clear component search")
    }
}`,
          description: 'Give the clear button a specific accessible name.',
          id: 'clear-label',
          label: 'Clear label'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenSearchField, LumenText } from '@santi020k/lumen-react-native'

const projects = ['Atlas', 'Beacon', 'Comet', 'Drift']

export function ProjectSearch() {
  const [query, setQuery] = useState('')
  const matches = projects.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <>
      <LumenSearchField onChangeText={setQuery} prompt="Search projects" value={query} />
      {matches.map(name => (
        <LumenText key={name}>{name}</LumenText>
      ))}
    </>
  )
}`,
          description: 'The prompt names the field and appears as its placeholder.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenIcon, LumenSearchField } from '@santi020k/lumen-react-native'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'

export function CatalogSearch() {
  const [query, setQuery] = useState('')

  return (
    <LumenSearchField
      clearLabel="Clear component search"
      graphic={<LumenIcon decorative icon={LumenSearchIconGraphic} size="sm" />}
      onChangeText={setQuery}
      prompt="Search components"
      returnKeyType="search"
      value={query}
    />
  )
}`,
          description: 'Add a decorative graphic and a specific label for the clear button.',
          id: 'with-icon',
          label: 'With icon'
        }
      ]
    },
    exports: {
      android: 'LumenSearchField',
      apple: 'LumenSearchField',
      'react-native': 'LumenSearchField'
    },
    guidance:
      'Use for filtering an existing collection. Keep search results and empty states close to the field so focus changes remain understandable.',
    name: 'Search field',
    properties: [
      property('prompt', 'String', 'Search', 'Provides placeholder and field context.'),
      property(
        { android: 'value', apple: 'text', 'react-native': 'value' },
        {
          android: 'String',
          apple: 'Binding<String>',
          'react-native': 'string'
        },
        'Required',
        'Stores the current search query.'
      ),
      property(
        {
          android: 'onValueChange',
          apple: 'Binding setter',
          'react-native': 'onChangeText'
        },
        '(String) -> Unit',
        'Required',
        'Updates the controlled query.'
      ),
      property(
        { android: 'enabled', apple: 'isEnabled', 'react-native': 'editable' },
        'Boolean',
        'true',
        'Controls native disabled presentation.'
      ),
      property('clearLabel', 'String', 'Clear search', 'Names the clear action.')
    ],
    slug: 'search-field',
    summary: 'Filter native content with a density-aware search field and clear action.'
  },
  {
    accessibility:
      'The country selector announces the localized country name and calling code. Flags supplement visible text and are never the only country identifier.',
    category: 'Forms',
    examples: {
      android: `// Requires com.santi020k:lumen-compose-phone.
@Composable
fun CareTeamPhoneField() {
    val defaultCountry = remember {
        requireNotNull(LumenPhoneCountries.forRegion("CO"))
    }
    var phone by remember {
        mutableStateOf(LumenPhoneNumber.empty(defaultCountry))
    }

    LumenPhoneInput(
        label = "Hospital or OB phone number",
        value = phone,
        onValueChange = { phone = it }
    )
}`,
      apple: `import LumenPhone

@State private var phone = LumenPhoneNumber.empty(
    country: LumenPhoneCountry(
        regionCode: "CO",
        callingCode: "+57",
        displayName: "Colombia"
    )
)

LumenPhoneInput(
    "Hospital or OB phone number",
    value: $phone
)`,
      'react-native': `import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCountry,
  LumenPhoneInput
} from '@santi020k/lumen-react-native/phone'

const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })
if (!colombia) throw new Error('Missing Colombia metadata')

const [phone, setPhone] = useState(() =>
  createEmptyLumenPhoneNumber(colombia)
)

<LumenPhoneInput
  label="Hospital or OB phone number"
  value={phone}
  onValueChange={setPhone}
/>`
    },
    exports: {
      android: 'LumenPhoneInput',
      apple: 'LumenPhoneInput',
      'react-native': 'LumenPhoneInput'
    },
    guidance:
      'Use for international phone entry that needs discoverable country selection and a validated E.164 result. Persist or dial e164 only when isValid is true.',
    maturity: {
      android: 'Supported',
      apple: 'Supported',
      'react-native': 'Supported'
    },
    name: 'Phone input',
    properties: [
      property(
        'value / onValueChange',
        'LumenPhoneNumber / callback',
        'Required',
        'Controls the country, editable national number, validity, and normalized E.164 result.'
      ),
      property(
        'countries',
        'Platform country collection',
        'Generated metadata',
        'Populates the searchable country picker.'
      ),
      property(
        'locale',
        'Platform locale',
        'Current locale',
        'Localizes generated country names and international paste resolution.'
      ),
      property(
        'description / errorMessage',
        'String?',
        'null',
        'Provides supporting text or an application-owned validation message.'
      ),
      property(
        'invalidNumberMessage',
        'String',
        'Enter a complete phone number.',
        'Localizes metadata-backed invalid-number feedback.'
      ),
      property(
        'showValidationError',
        'Boolean',
        'true',
        'Lets the application defer invalid-number feedback until its chosen interaction boundary.'
      ),
      property('enabled / required', 'Boolean', 'true / false', 'Controls native disabled and required presentation.')
    ],
    slug: 'phone-input',
    summary:
      'Enter an international phone number with searchable countries, calling codes, formatting, validation, and E.164 output.'
  },
  {
    accessibility:
      'The native checkbox exposes its label, checked state, and disabled state. ArkUI reserves a minimum 44 vp control target next to the label.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun TermsCheckboxExample() {
    var accepted by remember { mutableStateOf(false) }

    LumenCheckbox(
        label = "I accept the terms of service",
        checked = accepted,
        onCheckedChange = { accepted = it }
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun DigestCheckboxExample() {
    var subscribed by remember { mutableStateOf(true) }

    LumenCheckbox(
        label = "Email me the weekly digest",
        checked = subscribed,
        onCheckedChange = { subscribed = it },
        description = "A weekly summary of releases and incidents."
    )
}`,
          description: 'The description is read after the label.',
          id: 'with-description',
          label: 'With description'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ReviewCheckboxExample() {
    var reviewed by remember { mutableStateOf(true) }

    LumenCheckbox(
        label = "Accessibility review",
        checked = reviewed,
        onCheckedChange = { reviewed = it },
        description = "Your organization requires this review for every release.",
        enabled = false
    )
}`,
          description: 'Explain why a disabled choice cannot change.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct TermsCheckboxExample: View {
    @State private var isAccepted = false

    var body: some View {
        LumenCheckbox("I accept the terms of service", isChecked: $isAccepted)
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct DigestCheckboxExample: View {
    @State private var isSubscribed = true

    var body: some View {
        LumenCheckbox(
            "Email me the weekly digest",
            isChecked: $isSubscribed,
            description: "A weekly summary of releases and incidents."
        )
    }
}`,
          description: 'The description is read after the label.',
          id: 'with-description',
          label: 'With description'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ReviewCheckboxExample: View {
    @State private var isReviewed = true

    var body: some View {
        LumenCheckbox(
            "Accessibility review",
            isChecked: $isReviewed,
            description: "Your organization requires this review for every release."
        )
        .disabled(true)
    }
}`,
          description: 'Disable the checkbox through the SwiftUI environment and explain why it cannot change.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenCheckbox({
    label: 'Share analytics',
    checked: this.sharesAnalytics,
    onCheckedChange: (value: boolean) => {
      this.sharesAnalytics = value
    }
  })
}`,
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenCheckbox } from '@santi020k/lumen-react-native'

export function TermsCheckbox() {
  const [accepted, setAccepted] = useState(false)

  return <LumenCheckbox checked={accepted} label="I accept the terms of service" onCheckedChange={setAccepted} />
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenCheckbox } from '@santi020k/lumen-react-native'

export function DigestCheckbox() {
  const [subscribed, setSubscribed] = useState(true)

  return (
    <LumenCheckbox
      checked={subscribed}
      description="A weekly summary of releases and incidents."
      label="Email me the weekly digest"
      onCheckedChange={setSubscribed}
    />
  )
}`,
          description: 'The description is read after the label.',
          id: 'with-description',
          label: 'With description'
        },
        {
          code: `import { useState } from 'react'
import { LumenCheckbox } from '@santi020k/lumen-react-native'

export function ReviewCheckbox() {
  const [reviewed, setReviewed] = useState(true)

  return (
    <LumenCheckbox
      checked={reviewed}
      description="Your organization requires this review for every release."
      disabled
      label="Accessibility review"
      onCheckedChange={setReviewed}
    />
  )
}`,
          description: 'Explain why a disabled choice cannot change.',
          id: 'disabled',
          label: 'Disabled'
        }
      ]
    },
    exports: {
      android: 'LumenCheckbox',
      apple: 'LumenCheckbox',
      harmonyos: 'LumenCheckbox',
      'react-native': 'LumenCheckbox'
    },
    guidance:
      'Use for an independently selectable Boolean choice. Prefer Toggle when changing the value applies immediately as a setting.',
    name: 'Checkbox',
    properties: [
      property('label', 'String', 'Required', 'Provides the visible and accessible label.'),
      property(
        { android: 'checked', apple: 'isChecked', 'react-native': 'checked' },
        {
          android: 'Boolean',
          apple: 'Binding<Bool>',
          'react-native': 'boolean'
        },
        'Required',
        'Stores the controlled checked state.'
      ),
      property(
        {
          android: 'onCheckedChange',
          apple: 'Binding setter',
          'react-native': 'onCheckedChange'
        },
        '(Boolean) -> Unit',
        'Required',
        'Updates the controlled state.'
      ),
      property('description', 'String?', 'nil', 'Adds optional supporting text.'),
      property(
        {
          android: 'enabled',
          apple: '.disabled()',
          'react-native': 'disabled'
        },
        'Boolean',
        { android: 'true', apple: 'false', 'react-native': 'false' },
        'Controls native disabled state.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('checked', 'boolean', 'false', 'Stores the controlled checkbox state.'),
        property('onCheckedChange', '(value: boolean) => void', 'No action', 'Reports a change to the parent.'),
        property(
          'label / description',
          'string / string',
          'Empty strings',
          'Names the control and supplies optional supporting text.'
        ),
        property(
          'controlSize',
          'LumenControlSize.Sm · Md · Lg',
          'LumenControlSize.Md',
          'Sets the control density while preserving a 44 vp minimum target.'
        ),
        property('isDisabled', 'boolean', 'false', 'Disables native interaction.')
      ]
    },
    slug: 'checkbox',
    summary: 'Capture a controlled Boolean choice with a generous native target and supporting text.'
  },
  {
    accessibility:
      'Options expose native radio semantics inside a named single-selection group, including selected and disabled states.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun BillingCycleExample() {
    var cycle by remember { mutableStateOf("monthly") }

    LumenRadioGroup(
        label = "Billing cycle",
        options = listOf(LumenSelectionOption("monthly", "Monthly"), LumenSelectionOption("yearly", "Yearly")),
        value = cycle,
        onValueChange = { cycle = it }
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProfileChoiceExample() {
    var profile by remember { mutableStateOf("balanced") }

    LumenRadioGroup(
        label = "Performance profile",
        options = listOf(
            LumenSelectionOption("quiet", "Quiet", "Reduce background activity."),
            LumenSelectionOption("balanced", "Balanced", "Recommended for most projects."),
            LumenSelectionOption("fast", "Fast", "Prioritize speed over battery.")
        ),
        value = profile,
        onValueChange = { profile = it }
    )
}`,
          description: 'Option descriptions explain the trade-off of each choice.',
          id: 'with-descriptions',
          label: 'With descriptions'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ShippingMethodExample() {
    var method by remember { mutableStateOf("standard") }

    LumenRadioGroup(
        label = "Shipping method",
        options = listOf(
            LumenSelectionOption("standard", "Standard shipping"),
            LumenSelectionOption("express", "Express shipping"),
            LumenSelectionOption("same-day", "Same day", "Not available for this address.", enabled = false)
        ),
        value = method,
        onValueChange = { method = it }
    )
}`,
          description: 'Disable individual options; the group itself stays usable.',
          id: 'disabled-option',
          label: 'Disabled option'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct BillingCycleExample: View {
    @State private var cycle = "monthly"

    var body: some View {
        LumenRadioGroup("Billing cycle", selection: $cycle, options: [
            LumenSelectionOption("Monthly", value: "monthly"),
            LumenSelectionOption("Yearly", value: "yearly")
        ])
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ProfileChoiceExample: View {
    @State private var profile = "balanced"

    var body: some View {
        LumenRadioGroup("Performance profile", selection: $profile, options: [
            LumenSelectionOption("Quiet", value: "quiet", description: "Reduce background activity."),
            LumenSelectionOption("Balanced", value: "balanced", description: "Recommended for most projects."),
            LumenSelectionOption("Fast", value: "fast", description: "Prioritize speed over battery.")
        ])
    }
}`,
          description: 'Option descriptions explain the trade-off of each choice.',
          id: 'with-descriptions',
          label: 'With descriptions'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ShippingMethodExample: View {
    @State private var method = "standard"

    var body: some View {
        LumenRadioGroup("Shipping method", selection: $method, options: [
            LumenSelectionOption("Standard shipping", value: "standard"),
            LumenSelectionOption("Express shipping", value: "express"),
            LumenSelectionOption("Same day", value: "same-day", description: "Not available here.", isDisabled: true)
        ])
    }
}`,
          description: 'Disable individual options; the group itself stays usable.',
          id: 'disabled-option',
          label: 'Disabled option'
        }
      ],
      harmonyos: `LumenTheme() {
  LumenRadioGroup({
    label: 'Density',
    options: [
      { label: 'Comfortable', value: 'comfortable' },
      { label: 'Compact', value: 'compact' }
    ],
    value: this.density,
    onValueChange: (value: string) => {
      this.density = value
    }
  })
}`,
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenRadioGroup } from '@santi020k/lumen-react-native'

const cycles = [
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' }
]

export function BillingCycle() {
  const [cycle, setCycle] = useState('monthly')

  return <LumenRadioGroup label="Billing cycle" onValueChange={setCycle} options={cycles} value={cycle} />
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenRadioGroup } from '@santi020k/lumen-react-native'

const profiles = [
  { description: 'Reduce background activity.', label: 'Quiet', value: 'quiet' },
  { description: 'Recommended for most projects.', label: 'Balanced', value: 'balanced' },
  { description: 'Prioritize speed over battery.', label: 'Fast', value: 'fast' }
]

export function ProfileChoice() {
  const [profile, setProfile] = useState('balanced')

  return <LumenRadioGroup label="Performance profile" onValueChange={setProfile} options={profiles} value={profile} />
}`,
          description: 'Option descriptions explain the trade-off of each choice.',
          id: 'with-descriptions',
          label: 'With descriptions'
        },
        {
          code: `import { useState } from 'react'
import { LumenRadioGroup } from '@santi020k/lumen-react-native'

const methods = [
  { label: 'Standard shipping', value: 'standard' },
  { label: 'Express shipping', value: 'express' },
  { description: 'Not available for this address.', disabled: true, label: 'Same day', value: 'same-day' }
]

export function ShippingMethod() {
  const [method, setMethod] = useState('standard')

  return <LumenRadioGroup label="Shipping method" onValueChange={setMethod} options={methods} value={method} />
}`,
          description: 'Disable individual options; the group itself stays usable.',
          id: 'disabled-option',
          label: 'Disabled option'
        }
      ]
    },
    exports: {
      android: 'LumenRadioGroup',
      apple: 'LumenRadioGroup',
      harmonyos: 'LumenRadioGroup',
      'react-native': 'LumenRadioGroup'
    },
    guidance:
      'Use when every option should remain visible and supporting descriptions help the decision. Use Segmented control for a small compact peer set.',
    name: 'Radio group',
    properties: [
      property('label', 'String', 'Required', 'Names the single-selection group.'),
      property(
        'options',
        {
          android: 'List<LumenSelectionOption>',
          apple: '[LumenSelectionOption<Value>]',
          'react-native': 'readonly LumenSelectionOption[]'
        },
        'Required',
        'Provides labeled values with optional descriptions and disabled state.'
      ),
      property(
        { android: 'value', apple: 'selection', 'react-native': 'value' },
        {
          android: 'String',
          apple: 'Binding<Value>',
          'react-native': 'string'
        },
        'Required',
        'Stores the selected value.'
      ),
      property(
        'onValueChange',
        {
          android: '(String) -> Unit',
          apple: 'Binding setter',
          'react-native': '(string) => void'
        },
        'Required',
        'Updates the selected value.'
      )
    ],
    platformProperties: {
      harmonyos: [
        property('label', 'string', 'Empty string', 'Displays the group heading.'),
        property(
          'groupName',
          'string',
          'Unique per instance',
          'Names the native radio group. A blank value uses the instance fallback.'
        ),
        property(
          'options',
          'LumenRadioOption[]',
          '[]',
          'Supplies unique values and labels with optional description and disabled state.'
        ),
        property('value', 'string', 'Empty string', 'Identifies the selected option.'),
        property('onValueChange', '(value: string) => void', 'No action', 'Reports a newly selected enabled option.'),
        property(
          'controlSize',
          'LumenControlSize.Sm · Md · Lg',
          'LumenControlSize.Md',
          'Sets the control density while preserving a 44 vp minimum target.'
        ),
        property('isDisabled', 'boolean', 'false', 'Disables native interaction.')
      ]
    },
    slug: 'radio-group',
    summary: 'Choose one value from a visible, labeled group of native radio options.'
  },
  {
    accessibility:
      'Segments expose radio-style single-selection semantics inside a named group while retaining selected and disabled state.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ChartRangeExample() {
    var range by remember { mutableStateOf("week") }

    LumenSegmentedControl(
        label = "Chart range",
        options = listOf(
            LumenSelectionOption("day", "Day"),
            LumenSelectionOption("week", "Week"),
            LumenSelectionOption("month", "Month")
        ),
        value = range,
        onValueChange = { range = it }
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun LayoutSwitcherExample() {
    var layout by remember { mutableStateOf("grid") }

    LumenSegmentedControl(
        label = "Layout",
        options = listOf(LumenSelectionOption("grid", "Grid"), LumenSelectionOption("list", "List")),
        value = layout,
        onValueChange = { layout = it },
        showLabel = false
    )
}`,
          description:
            'Hide the visible label when a nearby heading names the control. The label remains its accessible name.',
          id: 'hidden-label',
          label: 'Hidden label'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun DensityControlExample() {
    var density by remember { mutableStateOf("compact") }

    LumenSegmentedControl(
        label = "Density",
        options = listOf(
            LumenSelectionOption("compact", "Compact"),
            LumenSelectionOption("comfortable", "Comfortable"),
            LumenSelectionOption("spacious", "Spacious", enabled = false)
        ),
        value = density,
        onValueChange = { density = it }
    )
}`,
          id: 'disabled-option',
          label: 'Disabled option'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ChartRangeExample: View {
    @State private var range = "week"

    var body: some View {
        LumenSegmentedControl("Chart range", selection: $range, options: [
            LumenSelectionOption("Day", value: "day"),
            LumenSelectionOption("Week", value: "week"),
            LumenSelectionOption("Month", value: "month")
        ])
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct LayoutSwitcherExample: View {
    @State private var layout = "grid"

    var body: some View {
        LumenSegmentedControl(
            "Layout",
            selection: $layout,
            options: [LumenSelectionOption("Grid", value: "grid"), LumenSelectionOption("List", value: "list")],
            showsLabel: false
        )
    }
}`,
          description:
            'Hide the visible label when a nearby heading names the control. The label remains its accessible name.',
          id: 'hidden-label',
          label: 'Hidden label'
        },
        {
          code: `import LumenUI
import SwiftUI

struct DensityControlExample: View {
    @State private var density = "compact"

    var body: some View {
        LumenSegmentedControl("Density", selection: $density, options: [
            LumenSelectionOption("Compact", value: "compact"),
            LumenSelectionOption("Comfortable", value: "comfortable"),
            LumenSelectionOption("Spacious", value: "spacious", isDisabled: true)
        ])
    }
}`,
          id: 'disabled-option',
          label: 'Disabled option'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenSegmentedControl } from '@santi020k/lumen-react-native'

const ranges = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' }
]

export function ChartRange() {
  const [range, setRange] = useState('week')

  return <LumenSegmentedControl label="Chart range" onValueChange={setRange} options={ranges} value={range} />
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenSegmentedControl } from '@santi020k/lumen-react-native'

export function LayoutSwitcher() {
  const [layout, setLayout] = useState('grid')

  return (
    <LumenSegmentedControl
      label="Layout"
      onValueChange={setLayout}
      options={[
        { label: 'Grid', value: 'grid' },
        { label: 'List', value: 'list' }
      ]}
      showLabel={false}
      value={layout}
    />
  )
}`,
          description:
            'Hide the visible label when a nearby heading names the control. The label remains its accessible name.',
          id: 'hidden-label',
          label: 'Hidden label'
        },
        {
          code: `import { useState } from 'react'
import { LumenSegmentedControl } from '@santi020k/lumen-react-native'

const densities = [
  { label: 'Compact', value: 'compact' },
  { label: 'Comfortable', value: 'comfortable' },
  { disabled: true, label: 'Spacious', value: 'spacious' }
]

export function DensityControl() {
  const [density, setDensity] = useState('compact')

  return <LumenSegmentedControl label="Density" onValueChange={setDensity} options={densities} value={density} />
}`,
          id: 'disabled-option',
          label: 'Disabled option'
        }
      ]
    },
    exports: {
      android: 'LumenSegmentedControl',
      apple: 'LumenSegmentedControl',
      'react-native': 'LumenSegmentedControl'
    },
    guidance:
      'Use for two to four short peer options that fit comfortably on one row. Like the web control, it sizes to its segments; stretch it to the available width when a form needs it, and the segments share the width equally. Use Radio group for longer labels, descriptions, or larger sets.',
    name: 'Segmented control',
    properties: [
      property('label', 'String', 'Required', 'Names the single-selection group.'),
      property(
        'options',
        {
          android: 'List<LumenSelectionOption>',
          apple: '[LumenSelectionOption<Value>]',
          'react-native': 'readonly LumenSelectionOption[]'
        },
        'Required',
        'Provides the short labeled segment values.'
      ),
      property(
        { android: 'value', apple: 'selection', 'react-native': 'value' },
        {
          android: 'String',
          apple: 'Binding<Value>',
          'react-native': 'string'
        },
        'Required',
        'Stores the selected value.'
      ),
      property(
        'onValueChange',
        {
          android: '(String) -> Unit',
          apple: 'Binding setter',
          'react-native': '(string) => void'
        },
        'Required',
        'Updates the selected value.'
      ),
      property(
        {
          android: 'showLabel',
          apple: 'showsLabel',
          'react-native': 'showLabel'
        },
        'Boolean',
        'true',
        'Controls visible label presentation while preserving the accessible group name.'
      )
    ],
    slug: 'segmented-control',
    summary: 'Choose one value from a compact row of short peer options.'
  },
  {
    accessibility:
      'Every tab exposes selected and disabled state, the tab list has a readable name, and the active panel is announced when selection changes.',
    category: 'Navigation',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WorkspaceTabsExample() {
    var view by remember { mutableStateOf("overview") }

    LumenTabs(
        label = "Workspace views",
        options = listOf(LumenSelectionOption("overview", "Overview"), LumenSelectionOption("activity", "Activity")),
        value = view,
        onValueChange = { view = it }
    ) { selected ->
        LumenText(if (selected == "overview") "4 active projects and 12 members." else "Atlas 2.4 shipped this week.")
    }
}`,
          description: 'The content lambda receives the selected value and builds its panel.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectTabsExample() {
    var view by remember { mutableStateOf("files") }

    LumenTabs(
        label = "Project sections",
        options = listOf(
            LumenSelectionOption("files", "Files"),
            LumenSelectionOption("members", "Members"),
            LumenSelectionOption("billing", "Billing", enabled = false)
        ),
        value = view,
        onValueChange = { view = it },
        panelAccessibilityLabel = "Project section content"
    ) { selected ->
        LumenText(if (selected == "files") "128 files" else "12 members")
    }
}`,
          description: 'Disable a tab the person cannot open yet instead of hiding it.',
          id: 'disabled-tab',
          label: 'Disabled tab'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct WorkspaceTabsExample: View {
    @State private var view = "overview"

    var body: some View {
        LumenTabs("Workspace views", selection: $view, options: [
            LumenSelectionOption("Overview", value: "overview"),
            LumenSelectionOption("Activity", value: "activity")
        ]) { selected in
            if selected == "overview" {
                LumenText("4 active projects and 12 members.")
            } else {
                LumenText("Atlas 2.4 shipped this week.")
            }
        }
    }
}`,
          description: 'The content closure receives the selected value and builds its panel.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct ProjectTabsExample: View {
    @State private var view = "files"

    var body: some View {
        LumenTabs("Project sections", selection: $view, options: [
            LumenSelectionOption("Files", value: "files"),
            LumenSelectionOption("Members", value: "members"),
            LumenSelectionOption("Billing", value: "billing", isDisabled: true)
        ]) { selected in
            LumenText(selected == "files" ? "128 files" : "12 members")
        }
    }
}`,
          description: 'Disable a tab the person cannot open yet instead of hiding it.',
          id: 'disabled-tab',
          label: 'Disabled tab'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenTabs, LumenText } from '@santi020k/lumen-react-native'

const views = [
  { label: 'Overview', value: 'overview' },
  { label: 'Activity', value: 'activity' }
]

const panels: Record<string, string> = {
  activity: 'Atlas 2.4 shipped this week.',
  overview: '4 active projects and 12 members.'
}

export function WorkspaceTabs() {
  const [view, setView] = useState('overview')

  return (
    <LumenTabs label="Workspace views" onValueChange={setView} options={views} value={view}>
      <LumenText>{panels[view]}</LumenText>
    </LumenTabs>
  )
}`,
          description: 'Children render the panel for the selected value only.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenTabs, LumenText } from '@santi020k/lumen-react-native'

export function ProjectTabs() {
  const [view, setView] = useState('files')

  return (
    <LumenTabs
      label="Project sections"
      onValueChange={setView}
      options={[
        { label: 'Files', value: 'files' },
        { label: 'Members', value: 'members' },
        { disabled: true, label: 'Billing', value: 'billing' }
      ]}
      panelAccessibilityLabel="Project section content"
      value={view}
    >
      <LumenText>{view === 'files' ? '128 files' : '12 members'}</LumenText>
    </LumenTabs>
  )
}`,
          description: 'Disable a tab the person cannot open yet instead of hiding it.',
          id: 'disabled-tab',
          label: 'Disabled tab'
        }
      ]
    },
    exports: {
      android: 'LumenTabs',
      apple: 'LumenTabs',
      'react-native': 'LumenTabs'
    },
    guidance:
      'Use for two to five peer content views whose panel changes in place. Keep URL history and nested destination navigation in the application router; use Navigation bar for top-level app destinations.',
    name: 'Tabs',
    properties: [
      property('label', 'String', 'Required', 'Names the tab list for assistive technology.'),
      property(
        { android: 'panelAccessibilityLabel', 'react-native': 'panelAccessibilityLabel' },
        'String?',
        'Selected tab label',
        'Names the active panel using application-localized text without appending an English role description.'
      ),
      property(
        'options',
        {
          android: 'List<LumenSelectionOption>',
          apple: '[LumenSelectionOption<Value>]',
          'react-native': 'readonly LumenSelectionOption[]'
        },
        'Required',
        'Provides stable tab values, short labels, and optional disabled state.'
      ),
      property(
        { android: 'value', apple: 'selection', 'react-native': 'value' },
        { android: 'String', apple: 'Binding<Value>', 'react-native': 'string' },
        'Required',
        'Stores the active tab.'
      ),
      property(
        'onValueChange',
        {
          android: '(String) -> Unit',
          apple: 'Binding setter',
          'react-native': '(string) => void'
        },
        'Required',
        'Updates controlled tab selection.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        'Native content view',
        'Required',
        'Renders the active panel while Lumen owns the tab list and panel relationship.'
      )
    ],
    slug: 'tabs',
    summary: 'Switch a controlled native content panel from an accessible tab list.'
  },
  {
    accessibility:
      'The group has a readable navigation label and every destination exposes selected and disabled state through native tab semantics.',
    category: 'Navigation',
    examples: {
      android: `LumenNavigationBar(
    items = destinations,
    selectedValue = destination,
    onValueChange = ::setDestination,
    onReselect = ::scrollDestinationToTop
)`,
      apple: `LumenNavigationBar(
    selection: $destination,
    items: destinations,
    onReselect: scrollDestinationToTop
)`,
      'react-native': `<LumenNavigationBar
  items={destinations}
  value={destination}
  onValueChange={setDestination}
  onReselect={scrollDestinationToTop}
/>`
    },
    exports: {
      android: 'LumenNavigationBar',
      apple: 'LumenNavigationBar',
      'react-native': 'LumenNavigationBar'
    },
    guidance:
      'Use for a small set of peer app destinations. Keep hierarchical navigation, history, deep links, restoration, and screen rendering in the application router or native navigation stack.',
    name: 'Navigation bar',
    properties: [
      property(
        'items',
        {
          android: 'List<LumenNavigationItem<Value>>',
          apple: '[LumenNavigationItem<Selection>]',
          'react-native': 'readonly LumenNavigationItem[]'
        },
        'Required',
        'Provides destination values, short labels, native icons, disabled state, and optional dot, text, or capped count badges.'
      ),
      property(
        {
          android: 'selectedValue',
          apple: 'selection',
          'react-native': 'value'
        },
        {
          android: 'Value',
          apple: 'Binding<Selection>',
          'react-native': 'string'
        },
        'Required',
        'Stores the active destination.'
      ),
      property(
        'onValueChange',
        {
          android: '(Value) -> Unit',
          apple: 'Binding setter',
          'react-native': '(string) => void'
        },
        'Required',
        'Requests a destination change without owning navigation history.'
      ),
      property(
        'onReselect',
        {
          android: '((Value) -> Unit)?',
          apple: '((Selection) -> Void)?',
          'react-native': '((value: string) => void)?'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Handles a second activation of the selected destination, such as scrolling to top or popping its stack.'
      ),
      property(
        {
          android: 'accessibilityLabel',
          apple: 'label',
          'react-native': 'accessibilityLabel'
        },
        'String',
        'Primary navigation',
        'Names the destination group for assistive technology.'
      )
    ],
    platformProperties: {
      'react-native': [
        property(
          'layout',
          'bar · rail · adaptive',
          'bar',
          'Switches from a bottom bar to a vertical rail at the chosen window width in adaptive mode.'
        ),
        property('railMinWidth', 'number', '768', 'Sets the minimum window width in points for an adaptive rail.')
      ]
    },
    slug: 'navigation-bar',
    summary: 'Select among peer application destinations with native visuals and controlled state.'
  },
  {
    accessibility: 'The title, description, optional graphic, and recovery actions remain in a readable native order.',
    category: 'Feedback',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun NoProjectsExample() {
    LumenEmptyState(
        title = "No projects yet",
        description = "Projects you create or join appear here.",
        graphic = { LumenIcon(LumenIcons.Folder, contentDescription = null, size = LumenIconSize.Lg) }
    )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun EmptyDraftsExample() {
    var drafts by remember { mutableStateOf(0) }

    if (drafts > 0) {
        LumenText("$drafts draft created")
    } else {
        LumenEmptyState(
            title = "No drafts",
            description = "Drafts you start on any device sync here.",
            graphic = { LumenIcon(LumenIcons.Inbox, contentDescription = null, size = LumenIconSize.Lg) },
            actions = { LumenButton(onClick = { drafts += 1 }) { LumenText("Create a draft") } }
        )
    }
}`,
          description: 'Offer the one action that fills the empty space.',
          id: 'with-action',
          label: 'With action'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun NoResultsExample() {
    LumenEmptyState(
        title = "No matching files",
        description = "Try a shorter search.",
        layout = LumenEmptyStateLayout.Compact,
        graphic = { LumenIcon(LumenIcons.Search, contentDescription = null) }
    )
}`,
          description: 'The compact layout fits inside lists, panels, and search results.',
          id: 'compact',
          label: 'Compact layout'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct NoProjectsExample: View {
    var body: some View {
        LumenEmptyState(
            "No projects yet",
            icon: .folder,
            description: "Projects you create or join appear here."
        )
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct EmptyDraftsExample: View {
    @State private var drafts = 0

    var body: some View {
        if drafts == 0 {
            LumenEmptyState("No drafts", icon: .inbox, description: "Drafts you start on any device sync here.") {
                LumenButton("Create a draft") { drafts += 1 }
            }
        } else {
            LumenText("\\(drafts) draft created")
        }
    }
}`,
          description: 'Offer the one action that fills the empty space.',
          id: 'with-action',
          label: 'With action'
        },
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct NoResultsExample: View {
    var body: some View {
        LumenEmptyState(
            "No matching files",
            icon: .searchX,
            description: "Try a shorter search.",
            layout: .compact
        )
    }
}`,
          description: 'The compact layout fits inside lists, panels, and search results.',
          id: 'compact',
          label: 'Compact layout'
        }
      ],
      'react-native': [
        {
          code: `import { LumenEmptyState, LumenIcon } from '@santi020k/lumen-react-native'
import { LumenFolderIconGraphic } from '@santi020k/lumen-react-native/icons/folder'

export function NoProjects() {
  return (
    <LumenEmptyState
      description="Projects you create or join appear here."
      graphic={<LumenIcon decorative icon={LumenFolderIconGraphic} size="lg" />}
      title="No projects yet"
    />
  )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenEmptyState, LumenIcon, LumenText } from '@santi020k/lumen-react-native'
import { LumenInboxIconGraphic } from '@santi020k/lumen-react-native/icons/inbox'

export function EmptyDrafts() {
  const [drafts, setDrafts] = useState(0)

  if (drafts > 0) return <LumenText>{drafts} draft created</LumenText>

  return (
    <LumenEmptyState
      actions={<LumenButton onPress={() => setDrafts(1)}>Create a draft</LumenButton>}
      description="Drafts you start on any device sync here."
      graphic={<LumenIcon decorative icon={LumenInboxIconGraphic} size="lg" />}
      title="No drafts"
    />
  )
}`,
          description: 'Offer the one action that fills the empty space.',
          id: 'with-action',
          label: 'With action'
        }
      ]
    },
    exports: {
      android: 'LumenEmptyState',
      apple: 'LumenEmptyState',
      'react-native': 'LumenEmptyState'
    },
    guidance:
      'Explain why the state is empty and offer one useful next action when recovery is possible. Do not use for loading or error states.',
    name: 'Empty state',
    properties: [
      property(
        'title',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Names the empty state.'
      ),
      property(
        { android: 'graphic', apple: 'systemName', 'react-native': 'graphic' },
        {
          android: '(@Composable () -> Unit)?',
          apple: 'SF Symbol name',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'Required', 'react-native': 'undefined' },
        'Provides an optional platform-native supporting graphic.'
      ),
      property(
        'description',
        {
          android: 'String?',
          apple: 'LocalizedStringKey?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Explains the state or next step.'
      ),
      property(
        'actions',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Actions',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'EmptyView', 'react-native': 'undefined' },
        'Provides optional recovery actions.'
      )
    ],
    slug: 'empty-state',
    summary: 'Explain missing content with supporting copy, an optional graphic, and a recovery action.'
  },
  {
    accessibility:
      'The title is a heading, recovery actions retain native focus order, and React Native and Compose expose configurable live-region behavior.',
    category: 'Feedback',
    examples: {
      android: `LumenErrorState(
    title = "Could not load projects",
    description = "Check your connection and try again.",
    kind = LumenErrorStateKind.Offline,
    reference = "REQ-4F82",
    actions = { LumenButton(onClick = ::retry) { Text("Try again") } }
)`,
      apple: `LumenErrorState(
    "Could not load projects",
    description: "Check your connection and try again.",
    kind: .offline,
    reference: "REQ-4F82"
) {
    LumenButton("Try again", action: retry)
}`,
      'react-native': `<LumenErrorState
  kind="offline"
  title="Could not load projects"
  description="Check your connection and try again."
  reference="REQ-4F82"
  actions={<LumenButton onPress={retry}>Try again</LumenButton>}
/>`
    },
    exports: {
      android: 'LumenErrorState',
      apple: 'LumenErrorState',
      'react-native': 'LumenErrorState'
    },
    guidance:
      'Use when a region or page cannot show its primary content. Keep retry and request policy in application state; use Banner when existing content remains useful.',
    name: 'Error state',
    properties: [
      property(
        'title',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Names the unavailable content or failed operation.'
      ),
      property(
        'kind',
        {
          android: 'LumenErrorStateKind',
          apple: 'LumenErrorStateKind',
          'react-native': 'error | offline'
        },
        'error',
        'Selects error or offline context and its default illustration.'
      ),
      property(
        'layout',
        {
          android: 'LumenErrorStateLayout',
          apple: 'LumenErrorStateLayout',
          'react-native': 'compact | default | page'
        },
        'default',
        'Adapts spacing and whether the state fills its available page height.'
      ),
      property(
        'reference',
        {
          android: 'String?',
          apple: 'String?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Shows a safe support reference without exposing technical details.'
      ),
      property(
        'actions',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Actions',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'EmptyView', 'react-native': 'undefined' },
        'Provides application-owned recovery actions.'
      )
    ],
    slug: 'error-state',
    summary: 'Explain an unavailable region or page and offer application-owned recovery.'
  },
  {
    accessibility:
      'Leading identity, main content, and trailing actions remain contained while interactive descendants keep their own semantics.',
    category: 'Layout',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun FolderRowExample() {
    LumenListRow(leading = { LumenIcon(LumenIcons.Folder, contentDescription = null) }) {
        Column {
            LumenText("Design assets", variant = LumenTextVariant.Label)
            LumenText("128 files · updated today", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun MemberRowExample() {
    var invited by remember { mutableStateOf(false) }

    LumenListRow(
        leading = { LumenIcon(LumenIcons.User, contentDescription = null) },
        trailing = {
            LumenButton(onClick = { invited = true }, intent = LumenButtonIntent.Secondary, enabled = !invited) {
                LumenText(if (invited) "Invited" else "Invite")
            }
        }
    ) {
        Column {
            LumenText("Ana Torres", variant = LumenTextVariant.Label)
            LumenText("ana@example.com", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}`,
          description: 'Keep one clear trailing action per row.',
          id: 'trailing-action',
          label: 'Trailing action'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct FolderRowExample: View {
    var body: some View {
        LumenListRow {
            LumenIcon(name: .folder)
        } content: {
            VStack(alignment: .leading, spacing: 2) {
                LumenText("Design assets", variant: .label)
                LumenText("128 files · updated today", variant: .caption, tone: .muted)
            }
        }
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct MemberRowExample: View {
    @State private var isInvited = false

    var body: some View {
        LumenListRow {
            LumenIcon(name: .user)
        } content: {
            VStack(alignment: .leading, spacing: 2) {
                LumenText("Ana Torres", variant: .label)
                LumenText("ana@example.com", variant: .caption, tone: .muted)
            }
        } trailing: {
            LumenButton("Invite", intent: .secondary, size: .sm, disabled: isInvited) { isInvited = true }
        }
    }
}`,
          description: 'Keep one clear trailing action per row.',
          id: 'trailing-action',
          label: 'Trailing action'
        }
      ],
      'react-native': [
        {
          code: `import { LumenIcon, LumenListRow, LumenText } from '@santi020k/lumen-react-native'
import { LumenFolderIconGraphic } from '@santi020k/lumen-react-native/icons/folder'

export function FolderRow() {
  return (
    <LumenListRow leading={<LumenIcon decorative icon={LumenFolderIconGraphic} />}>
      <LumenText variant="label">Design assets</LumenText>
      <LumenText tone="muted" variant="caption">
        128 files · updated today
      </LumenText>
    </LumenListRow>
  )
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenIcon, LumenListRow, LumenText } from '@santi020k/lumen-react-native'
import { LumenUserIconGraphic } from '@santi020k/lumen-react-native/icons/user'

export function MemberRow() {
  const [invited, setInvited] = useState(false)

  return (
    <LumenListRow
      leading={<LumenIcon decorative icon={LumenUserIconGraphic} />}
      trailing={
        <LumenButton disabled={invited} intent="secondary" onPress={() => setInvited(true)} size="sm">
          {invited ? 'Invited' : 'Invite'}
        </LumenButton>
      }
    >
      <LumenText variant="label">Ana Torres</LumenText>
      <LumenText tone="muted" variant="caption">ana@example.com</LumenText>
    </LumenListRow>
  )
}`,
          description: 'Keep one clear trailing action per row.',
          id: 'trailing-action',
          label: 'Trailing action'
        }
      ]
    },
    exports: {
      android: 'LumenListRow',
      apple: 'LumenListRow',
      'react-native': 'LumenListRow'
    },
    guidance:
      'Use for repeated rows with a stable leading/content/trailing structure. Add a press action for navigation rows and the selected state for the current item; keep native collection components for scrolling.',
    name: 'List row',
    properties: [
      property(
        { android: 'onClick', apple: 'action', 'react-native': 'onPress' },
        { android: '(() -> Unit)?', apple: '(() -> Void)?', 'react-native': '() => void' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Makes the row one button with pressed, hover and focus fills; trailing controls keep their own actions.'
      ),
      property(
        { android: 'selected', apple: 'isSelected', 'react-native': 'selected' },
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'false',
        'Fills the row with brand-soft and exposes the selected state.'
      ),
      property(
        'leading',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Leading',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'Required', 'react-native': 'undefined' },
        'Provides identity or a leading visual.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        {
          android: '@Composable () -> Unit',
          apple: '@ViewBuilder () -> Content',
          'react-native': 'ReactNode'
        },
        'Required',
        'Provides the primary row content.'
      ),
      property(
        'trailing',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Trailing',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'EmptyView', 'react-native': 'undefined' },
        'Provides status or compact actions.'
      )
    ],
    slug: 'list-row',
    summary: 'Compose a flexible native row with leading identity, content, and trailing actions.'
  },
  {
    accessibility:
      'A banner is inline content, not a live announcement. The application decides whether newly inserted content needs a platform announcement.',
    category: 'Feedback',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun MaintenanceBannerExample() {
    var visible by remember { mutableStateOf(true) }

    if (visible) {
        LumenBanner(
            title = "Scheduled maintenance",
            description = "Sync pauses on Sunday from 02:00 to 03:00 UTC.",
            variant = LumenBannerVariant.Accent,
            dismissLabel = "Dismiss maintenance notice",
            onDismiss = { visible = false }
        )
    }
}`,
          description: 'onDismiss adds a close button; the host removes the banner.',
          id: 'dismissible',
          label: 'Dismissible'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun TrialBannerExample() {
    var requested by remember { mutableStateOf(false) }

    LumenBanner(
        title = "Keep your projects running",
        description = "Your trial ends in 3 days.",
        variant = LumenBannerVariant.Warning,
        graphic = { LumenIcon(LumenIcons.Sparkles, contentDescription = null) },
        actions = {
            LumenButton(onClick = { requested = true }, size = LumenControlSize.Sm, enabled = !requested) {
                LumenText(if (requested) "Upgrade requested" else "Upgrade")
            }
        }
    )
}`,
          description: 'Actions sit below the message; the graphic is decorative.',
          id: 'with-actions',
          label: 'With actions'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct MaintenanceBannerExample: View {
    @State private var isVisible = true

    var body: some View {
        if isVisible {
            LumenBanner(
                "Scheduled maintenance",
                description: "Sync pauses on Sunday from 02:00 to 03:00 UTC.",
                icon: .wrench,
                variant: .accent,
                onDismiss: { isVisible = false }
            )
        }
    }
}`,
          description: 'onDismiss adds a close button; the host removes the banner.',
          id: 'dismissible',
          label: 'Dismissible'
        },
        {
          code: `import LumenUI
import SwiftUI

struct TrialBannerExample: View {
    @State private var isRequested = false

    var body: some View {
        LumenBanner("Keep your projects running", description: "Your trial ends in 3 days.", variant: .warning) {
            LumenButton("Upgrade", size: .sm, disabled: isRequested) { isRequested = true }
        }
    }
}`,
          description: 'Actions sit below the message.',
          id: 'with-actions',
          label: 'With actions'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenBanner } from '@santi020k/lumen-react-native'

export function MaintenanceBanner() {
  const [visible, setVisible] = useState(true)

  if (!visible) return null

  return (
    <LumenBanner
      description="Sync pauses on Sunday from 02:00 to 03:00 UTC."
      dismissLabel="Dismiss maintenance notice"
      onDismiss={() => setVisible(false)}
      title="Scheduled maintenance"
      variant="accent"
    />
  )
}`,
          description: 'onDismiss adds a close button; the host removes the banner.',
          id: 'dismissible',
          label: 'Dismissible'
        },
        {
          code: `import { useState } from 'react'
import { LumenBanner, LumenButton, LumenIcon } from '@santi020k/lumen-react-native'
import { LumenSparklesIconGraphic } from '@santi020k/lumen-react-native/icons/sparkles'

export function TrialBanner() {
  const [requested, setRequested] = useState(false)

  return (
    <LumenBanner
      actions={
        <LumenButton disabled={requested} onPress={() => setRequested(true)} size="sm">
          {requested ? 'Upgrade requested' : 'Upgrade'}
        </LumenButton>
      }
      description="Your trial ends in 3 days."
      graphic={<LumenIcon decorative icon={LumenSparklesIconGraphic} />}
      title="Keep your projects running"
      variant="warning"
    />
  )
}`,
          description: 'Actions sit below the message; the graphic is decorative.',
          id: 'with-actions',
          label: 'With actions'
        }
      ]
    },
    exports: {
      android: 'LumenBanner',
      apple: 'LumenBanner',
      'react-native': 'LumenBanner'
    },
    guidance:
      'Use for persistent inline notices with optional action and dismissal. Prefer Alert for compact semantic content without banner structure.',
    name: 'Banner',
    properties: [
      property(
        'title',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Names the notice.'
      ),
      property(
        'description',
        {
          android: 'String?',
          apple: 'LocalizedStringKey?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds supporting detail.'
      ),
      property(
        'variant',
        'default · accent · destructive · success · warning',
        'default',
        'Selects semantic presentation.'
      ),
      property(
        'onDismiss',
        '(() -> Void)?',
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds a labeled dismiss action.'
      ),
      property(
        'actions',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Actions',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'EmptyView', 'react-native': 'undefined' },
        'Provides optional inline actions.'
      )
    ],
    slug: 'banner',
    summary: 'Present a structured semantic notice with optional actions and dismissal.'
  },
  {
    accessibility:
      'Metric content is combined into a concise readable unit. The value must remain meaningful without relying on color or icon alone.',
    category: 'Data display',
    examples: {
      android: `LumenStat(
    label = "Open windows",
    value = "12",
    detail = "Across 3 workspaces",
    tone = LumenMetricTone.Accent,
    trend = LumenStatTrend("2 more this week", LumenStatTrendDirection.Up, LumenMetricTone.Success)
)`,
      apple: `LumenStat(
    "Open windows",
    value: "12",
    detail: "Across 3 workspaces",
    icon: .appWindowMac,
    tone: .accent,
    trend: LumenStatTrend("2 more this week", direction: .up, tone: .success)
)`,
      'react-native': `<LumenStat
  label="Open windows"
  value="12"
  detail="Across 3 workspaces"
  tone="accent"
  trend={{ label: "2 more this week", direction: "up", tone: "success" }}
/>`
    },
    exports: {
      android: 'LumenStat',
      apple: 'LumenStat',
      'react-native': 'LumenStat'
    },
    guidance:
      'Use for a compact product metric. Avoid decorative dashboard numbers that do not support a decision or task.',
    name: 'Stat',
    properties: [
      property(
        'trend',
        'Optional LumenStatTrend',
        'Absent',
        'Adds a localized trend label with an up/down arrow and semantic tone; direction and tone are independent.'
      ),
      property(
        'label',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Names the metric.'
      ),
      property('value', 'String', 'Required', 'Provides the formatted metric value.'),
      property(
        'detail',
        {
          android: 'String?',
          apple: 'LocalizedStringKey?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds supporting context.'
      ),
      property(
        { android: 'graphic', apple: 'systemName', 'react-native': 'graphic' },
        {
          android: '(@Composable () -> Unit)?',
          apple: 'SF Symbol name?',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds an optional semantic graphic.'
      ),
      property('tone', 'neutral · brand · accent · success · warning · danger', 'neutral', 'Selects semantic emphasis.')
    ],
    slug: 'stat',
    summary: 'Display a compact product metric with semantic tone and optional supporting context.'
  },
  {
    accessibility:
      'The visual ring is replaced by one accessible label and formatted value. Invalid values are normalized into the valid range.',
    category: 'Data display',
    examples: {
      android: `LumenGauge(
    label = "Thermal pressure",
    value = 48f,
    valueLabel = "Fair",
    tone = LumenMetricTone.Warning
)`,
      apple: `LumenGauge(
    "Thermal pressure",
    value: 48,
    valueLabel: "Fair",
    icon: .thermometer,
    tone: .warning
)`,
      'react-native': `<LumenGauge
  label="Thermal pressure"
  value={48}
  valueLabel="Fair"
  tone="warning"
/>`
    },
    exports: {
      android: 'LumenGauge',
      apple: 'LumenGauge',
      'react-native': 'LumenGauge'
    },
    guidance:
      'Use for a current bounded metric, not task completion. Use Progress when the value represents work moving toward completion.',
    name: 'Gauge',
    properties: [
      property(
        'segments',
        'Optional integer from 2 to 24',
        'Absent',
        'Splits the ring into equal sections without rounding the current value. Invalid counts keep the continuous ring.'
      ),
      property(
        'label',
        { android: 'String', apple: 'LocalizedStringKey', 'react-native': 'string' },
        'Required',
        'Names the bounded metric.'
      ),
      property(
        'value',
        { android: 'Float', apple: 'Double', 'react-native': 'number' },
        'Required',
        'Provides the current value.'
      ),
      property(
        'max',
        { android: 'Float', apple: 'Double', 'react-native': 'number' },
        '100',
        'Provides the positive maximum.'
      ),
      property(
        'valueLabel',
        { android: 'String', apple: 'String', 'react-native': 'string' },
        'Required',
        'Provides the visible and accessible formatted value.'
      ),
      property('tone', 'neutral · brand · accent · success · warning · danger', 'brand', 'Selects semantic emphasis.')
    ],
    slug: 'gauge',
    summary: 'Show a normalized circular native metric with a formatted accessible value.'
  },
  {
    accessibility:
      'The section identity, optional count, and actions remain a contained group while actions preserve their own labels.',
    category: 'Layout',
    examples: {
      android: `LumenSectionHeader(
    title = "Workspaces",
    subtitle = "Recently used",
    count = "4"
)`,
      apple: `LumenSectionHeader(
    "Workspaces",
    subtitle: "Recently used",
    count: "4"
) {
    LumenButton("Add", intent: .quiet, size: .sm, action: addWorkspace)
}`,
      'react-native': `<LumenSectionHeader
  title="Workspaces"
  subtitle="Recently used"
  count="4"
/>`
    },
    exports: {
      android: 'LumenSectionHeader',
      apple: 'LumenSectionHeader',
      'react-native': 'LumenSectionHeader'
    },
    guidance: 'Use above a native section or collection. Keep actions compact and directly related to the section.',
    name: 'Section header',
    properties: [
      property(
        'title',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Names the section.'
      ),
      property(
        'subtitle',
        {
          android: 'String?',
          apple: 'LocalizedStringKey?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Adds supporting context.'
      ),
      property(
        'count',
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Shows an optional count badge.'
      ),
      property(
        'actions',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Actions',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'EmptyView', 'react-native': 'undefined' },
        'Provides trailing section actions.'
      )
    ],
    slug: 'section-header',
    summary: 'Identify a native section with optional supporting copy, count, and trailing actions.'
  },
  {
    accessibility:
      'The visible status dot is decorative; the message carries status meaning in text. Trailing controls retain independent semantics.',
    category: 'Feedback',
    examples: {
      android: `LumenStatusBar(
    message = "All changes saved",
    tone = LumenMetricTone.Success
)`,
      apple: `LumenStatusBar("All changes saved", tone: .success) {
    Text("Just now")
}`,
      'react-native': `<LumenStatusBar
  message="All changes saved"
  tone="success"
  trailing={<LumenText variant="caption">Just now</LumenText>}
/>`
    },
    exports: {
      android: 'LumenStatusBar',
      apple: 'LumenStatusBar',
      'react-native': 'LumenStatusBar'
    },
    guidance: 'Use for compact persistent application status. Do not replace system status bars or navigation chrome.',
    name: 'Status bar',
    properties: [
      property(
        'message',
        {
          android: 'String',
          apple: 'LocalizedStringKey',
          'react-native': 'string'
        },
        'Required',
        'Provides the textual status.'
      ),
      property(
        'tone',
        'neutral · brand · accent · success · warning · danger',
        'neutral',
        'Selects the semantic dot color.'
      ),
      property(
        'trailing',
        {
          android: '(@Composable () -> Unit)?',
          apple: '@ViewBuilder () -> Trailing',
          'react-native': 'ReactNode'
        },
        { android: 'null', apple: 'EmptyView', 'react-native': 'undefined' },
        'Provides optional trailing content.'
      )
    ],
    slug: 'status-bar',
    summary: 'Present compact textual application status with optional trailing content.'
  },
  {
    accessibility:
      'Both actions have visible buttons and screen reader actions. The card announces the choice and respects reduced motion.',
    category: 'Actions',
    examples: {
      'react-native': `<LumenSwipeCard
  key={project.id}
  startAction={{ label: 'Skip' }}
  endAction={{ label: 'Save' }}
  onSwipe={direction => review(project.id, direction)}
>
  <LumenText>{project.title}</LumenText>
</LumenSwipeCard>`
    },
    exports: { 'react-native': 'LumenSwipeCard' },
    guidance:
      'Use for two quick choices. Give each new card a stable key and keep links and other controls outside the swipe target.',
    name: 'Swipe card',
    properties: [
      property(
        'startAction / endAction',
        'LumenSwipeCardAction',
        'Required',
        'Names the two actions in reading order. Each accepts a label, tone and announcement.'
      ),
      property(
        'onSwipe',
        '(direction: LumenSwipeCardDirection) => void',
        'undefined',
        'Receives start or end once per card, including button presses.'
      ),
      property('disabled', 'boolean', 'false', 'Blocks swiping, buttons and screen reader actions.'),
      property('children', 'ReactNode', 'Required', 'Provides the content of the card.')
    ],
    slug: 'swipe-card',
    summary: 'Review one item at a time by swiping or choosing a button.'
  },
  {
    accessibility:
      'The toggle reports its expanded state. Covered content stays hidden from screen readers and the keyboard.',
    category: 'Feedback',
    examples: {
      'react-native': `<LumenDotVeil label="the answer">
  <LumenText>Jupiter</LumenText>
</LumenDotVeil>`
    },
    exports: { 'react-native': 'LumenDotVeil' },
    guidance:
      'Cover a spoiler or quiz answer. The app already has the content. Use Secret value to load a sensitive value only on demand.',
    name: 'Dot veil',
    properties: [
      property('label', 'string', 'Required', 'Names the covered content in the show and hide buttons.'),
      property('open / defaultOpen', 'boolean', 'undefined / false', 'Controls the veil or sets its initial state.'),
      property('onOpenChange', '(open: boolean) => void', 'undefined', 'Receives the requested state.'),
      property(
        'labels',
        'Partial<LumenDotVeilLabels>',
        'Show {label} / Hide {label}',
        'Translates the show and hide actions.'
      ),
      property('tone', 'neutral · brand · accent', 'neutral', 'Colors the covering dots.'),
      property(
        'children',
        'ReactNode',
        'undefined',
        'Sets the covered area. Hoist any state that must survive closing.'
      )
    ],
    slug: 'dot-veil',
    summary: 'Cover a spoiler or an answer with dots until the reader reveals it.'
  },
  {
    accessibility:
      'Hidden destinations stop receiving pointer input and are removed from the accessibility tree. The application keeps native list and router ownership.',
    category: 'Navigation',
    examples: {
      'react-native': `const navigation = useLumenNavigationBarVisibility()

<FlatList
  data={items}
  onScroll={navigation.onScroll}
  scrollEventThrottle={16}
  renderItem={renderItem}
/>
<LumenCollapsibleNavigationBar
  items={destinations}
  value={destination}
  visible={navigation.visible}
  onValueChange={setDestination}
/>`
    },
    exports: { 'react-native': 'LumenCollapsibleNavigationBar' },
    guidance:
      'Use with the visibility hook when more content space is valuable during deliberate vertical scrolling. Keep safe areas, virtualization, and routing in application code.',
    name: 'Collapsible navigation bar',
    properties: [
      property('visible', 'boolean', 'Required', 'Controls the animated expanded or collapsed state.'),
      property('items', 'readonly LumenNavigationItem[]', 'Required', 'Defines peer destinations.'),
      property('value', 'string', 'Required', 'Identifies the selected destination.'),
      property('onValueChange', '(value: string) => void', 'Required', 'Requests destination selection.'),
      property(
        'containerStyle',
        'StyleProp<ViewStyle>',
        'undefined',
        'Styles the animated outer container without replacing its collapse dimensions.'
      ),
      property(
        'accessory',
        'ReactNode',
        'undefined',
        'Adds compact application-owned content that collapses with the navigation bar.'
      )
    ],
    platformProperties: {
      'react-native': [
        property(
          'layout',
          'bar · rail · adaptive',
          'bar',
          'Measures bar height with its accessory. A rail stays visible.'
        ),
        property('railMinWidth', 'number', '768', 'Sets the adaptive rail breakpoint in points.')
      ]
    },
    slug: 'collapsible-navigation-bar',
    summary: 'Animate a React Native destination bar in response to native vertical scroll travel.'
  },
  {
    accessibility:
      'The container preserves the semantics of its application-owned status and actions. When supplied to the collapsible bar, it leaves the accessibility tree with navigation.',
    category: 'Navigation',
    examples: {
      'react-native': `<LumenCollapsibleNavigationBar
  accessory={(
    <LumenText variant="label">Uploading 3 files</LumenText>
  )}
  items={destinations}
  value={destination}
  visible={navigation.visible}
  onValueChange={setDestination}
/>`
    },
    exports: { 'react-native': 'LumenNavigationAccessory' },
    guidance:
      'Use for one compact persistent activity such as playback, upload, recording, or an active call. Keep safe-area padding and domain state in the application.',
    name: 'Navigation accessory',
    properties: [
      property('children', 'ReactNode', 'Required', 'Provides compact status or independently accessible actions.'),
      property('style', 'StyleProp<ViewStyle>', 'undefined', 'Styles a container with a minimum height of 48 points.')
    ],
    slug: 'navigation-accessory',
    summary: 'Place compact application status or actions above React Native bottom navigation.'
  },
  {
    accessibility:
      'Header and footer stay outside the scroll region, content stays clear of system bars and the software keyboard, and native scroll and refresh semantics are preserved.',
    category: 'Layout',
    examples: {
      'react-native': `<LumenScreen
  footer={<LumenButton onPress={save}>Save</LumenButton>}
  header={<LumenText variant="title">Projects</LumenText>}
  refreshAccessibilityLabel="Refresh projects"
  refreshing={refreshing}
  safeAreaInsets={insets}
  onRefresh={refreshProjects}
>
  {content}
</LumenScreen>`
    },
    exports: { 'react-native': 'LumenScreen' },
    guidance:
      'Use as the root of a React Native screen. Pass insets from the application safe-area provider, keep refresh state in the application, and set scroll={false} when the body is already a virtualized list.',
    name: 'Screen',
    properties: [
      property(
        'safeAreaInsets',
        'LumenSafeAreaInsets',
        '{}',
        'Keeps the header, body, and footer clear of system bars and the home indicator.'
      ),
      property('scroll', 'boolean', 'true', 'Scrolls the body between the pinned header and footer.'),
      property(
        'maxContentWidth',
        'number · null',
        '720',
        'Centers content at a readable width on tablets; null uses the full width.'
      ),
      property(
        'refreshing / onRefresh',
        'boolean · () => void',
        'undefined',
        'Adds a Lumen pull-to-refresh indicator to the scrolling body.'
      ),
      property('header / footer', 'ReactNode', 'undefined', 'Pins content above and below the body.'),
      property('avoidKeyboard', 'boolean', 'true', 'Keeps focused fields and the footer above the software keyboard.')
    ],
    slug: 'screen',
    summary: 'Scaffold a themed React Native screen with safe areas, keyboard avoidance, refresh, and pinned slots.'
  },
  {
    accessibility:
      'The modal contains focus, is named by its heading, moves focus to the heading on open, and closes through the platform back or Escape request unless dismissal is blocked.',
    category: 'Navigation',
    examples: {
      'react-native': `<LumenAdaptiveModal
  confirmLabel="Rename"
  confirmLoading={saving}
  onConfirm={renameProject}
  onDismiss={() => setRenaming(false)}
  safeAreaInsets={insets}
  title="Rename project"
  visible={renaming}
>
  <LumenTextField accessibilityLabel="Project name" value={name} onChangeText={setName} />
</LumenAdaptiveModal>`
    },
    exports: { 'react-native': 'LumenAdaptiveModal' },
    guidance:
      'Use for short tasks that need confirmation on every window size. Use LumenAlertDialog for a confirmation without content and LumenSheet for sheet-only presentation.',
    name: 'Adaptive modal',
    properties: [
      property('title', 'string', 'Required', 'Names the modal and receives focus when it opens.'),
      property(
        'visible / onDismiss',
        'boolean · () => void',
        'Required',
        'Controls presentation and handles cancel, backdrop, back, and Escape requests.'
      ),
      property(
        'confirmLabel / onConfirm',
        'string · () => void',
        'undefined',
        'Adds a primary or destructive confirm action beside cancel.'
      ),
      property('confirmLoading', 'boolean', 'false', 'Shows progress and blocks dismissal until the work settles.'),
      property('destructive', 'boolean', 'false', 'Uses danger styling for the confirm action.'),
      property('avoidKeyboard', 'boolean', 'true', 'Keeps editable content above the software keyboard.')
    ],
    slug: 'adaptive-modal',
    summary: 'Present a bottom sheet on compact windows and a centered dialog from 768 points.'
  },
  {
    accessibility:
      'Content stays in the accessibility tree during motion. When reduce motion is enabled, the final state renders without animation.',
    category: 'Feedback',
    examples: {
      'react-native': `{projects.map((project, index) => (
  <LumenEntrance key={project.id} index={index}>
    <ProjectCard project={project} />
  </LumenEntrance>
))}`
    },
    exports: { 'react-native': 'LumenEntrance' },
    guidance:
      'Use once when a screen or list first appears. Do not wrap content that updates often or animate information the user is waiting to read.',
    name: 'Entrance',
    properties: [
      property('index', 'number', '0', 'Adds one stagger step of delay per position in a list.'),
      property('stagger', 'number', '40', 'Sets milliseconds added for each index step.'),
      property('delay', 'number', '0', 'Waits before the entrance starts.'),
      property(
        'duration / distance',
        'number',
        'Theme slow duration · medium spacing',
        'Sets the animation length and vertical rise.'
      )
    ],
    slug: 'entrance',
    summary: 'Fade and rise React Native content into place with reduced-motion support.'
  },
  {
    accessibility:
      'The behavior observes but does not consume nested-scroll input. After exit, the Material navigation bar is absent from layout and semantics.',
    category: 'Navigation',
    examples: {
      android: `val navigationScrollState = rememberLumenNavigationBarScrollState()

Scaffold(
    modifier = Modifier.lumenNavigationBarScrollBehavior(navigationScrollState),
    bottomBar = {
        LumenNavigationBar(
            items = destinations,
            selectedValue = destination,
            onValueChange = ::setDestination,
            scrollState = navigationScrollState
        )
    }
) { padding ->
    LazyColumn(contentPadding = padding) { /* application content */ }
}`
    },
    exports: { android: 'LumenNavigationBarScrollState' },
    guidance:
      'Attach the modifier above a vertical lazy or scrollable child and pass the same state to the bottom bar. Keep Scaffold, navigation, and collection state application-owned.',
    name: 'Navigation bar scroll behavior',
    properties: [
      property('initiallyVisible', 'Boolean', 'true', 'Sets the remembered initial visibility.'),
      property('threshold', 'Dp', '16.dp', 'Sets deliberate travel required before visibility changes.'),
      property('show()', 'function', 'Available', 'Reveals navigation for application-owned events.'),
      property('hide()', 'function', 'Available', 'Hides navigation for application-owned events.')
    ],
    slug: 'navigation-bar-scroll-behavior',
    summary: 'Coordinate Material bottom navigation visibility through the Compose nested-scroll chain.'
  },
  {
    accessibility:
      'Application-owned content retains its native semantics and exits the layout together with hidden bottom navigation.',
    category: 'Navigation',
    examples: {
      android: `LumenNavigationBarAccessory(scrollState = navigationScrollState) {
    LumenText("Uploading 3 files", variant = LumenTextVariant.Label)
}`
    },
    exports: { android: 'LumenNavigationBarAccessory' },
    guidance:
      'Place directly above LumenNavigationBar for one compact activity such as playback, upload, recording, or an active call. Keep domain state and actions application-owned.',
    name: 'Navigation bar accessory',
    properties: [
      property(
        'scrollState',
        'LumenNavigationBarScrollState?',
        'null',
        'Coordinates entry and exit with scroll-responsive navigation.'
      ),
      property(
        'content',
        '@Composable () -> Unit',
        'Required',
        'Provides compact status or independently accessible actions.'
      )
    ],
    slug: 'navigation-bar-accessory',
    summary: 'Place compact application status or actions above Material bottom navigation.'
  },
  {
    accessibility:
      'Material supplies navigation bar or rail semantics, selected and disabled state, keyboard traversal, and badge placement while destination content remains application-owned.',
    category: 'Navigation',
    examples: {
      android: `LumenAdaptiveNavigationScaffold(
    items = destinations,
    selectedValue = destination,
    onValueChange = ::setDestination,
    onReselect = ::scrollDestinationToTop
) {
    DestinationContent(destination)
}`
    },
    exports: { android: 'LumenAdaptiveNavigationScaffold' },
    guidance:
      'Use as the primary app surface when navigation should change between a bottom bar and rail across phones, tablets, folding devices, split screen, and desktop windows. Keep routing and destination state controlled.',
    name: 'Adaptive navigation scaffold',
    properties: [
      property(
        'items',
        'List<LumenNavigationItem<Value>>',
        'Required',
        'Provides controlled destinations, badges, icons, and disabled state.'
      ),
      property('selectedValue', 'Value', 'Required', 'Identifies the active application-owned destination.'),
      property(
        'onValueChange / onReselect',
        'callbacks',
        'Application-provided',
        'Separates destination changes from repeated activation.'
      ),
      property(
        'content',
        '@Composable () -> Unit',
        'Required',
        'Renders the selected destination without transferring router ownership.'
      )
    ],
    slug: 'adaptive-navigation-scaffold',
    summary: 'Adapt Material primary navigation between bottom bar and rail as the window changes.'
  },
  {
    accessibility:
      'The native refresh gesture remains owned by the scroll container. Supply an accessibility label that describes the refreshed content.',
    category: 'Feedback',
    examples: {
      'react-native': `<ScrollView
  refreshControl={(
    <LumenRefreshControl
      accessibilityLabel="Refresh projects"
      refreshing={refreshing}
      onRefresh={refreshProjects}
    />
  )}
>
  {content}
</ScrollView>`
    },
    exports: { 'react-native': 'LumenRefreshControl' },
    guidance:
      'Attach to a React Native ScrollView or compatible list. Keep refresh state and completion in application code.',
    name: 'Refresh control',
    properties: [
      property('refreshing', 'boolean', 'Required', 'Reports whether the native indicator is active.'),
      property('onRefresh', '() => void', 'Required', 'Starts the application refresh operation.'),
      property('indicatorTone', 'brand · accent · neutral', 'brand', 'Selects the semantic native indicator color.'),
      property('accessibilityLabel', 'string', 'Application-provided', 'Names the content refreshed by the gesture.')
    ],
    slug: 'refresh-control',
    summary: 'Apply Lumen semantic colors to React Native pull-to-refresh behavior.'
  },
  {
    accessibility:
      'The native picker retains its label and adjustable behavior. Supporting or validation text remains visible in the same contained group.',
    category: 'Forms',
    examples: {
      apple: `LumenDateField(
    "Release date",
    selection: $releaseDate,
    components: .dateAndTime,
    bounds: .from(.now),
    description: "Choose when this version becomes available."
)`,
      android: `LumenDateField(
    label = "Release date",
    value = releaseDateMillis,
    onValueChange = { releaseDateMillis = it },
    minDateMillis = todayUtcMillis,
    description = "Choose when this version becomes available."
)`,
      'react-native': `<LumenDateField
  label="Release date"
  value={releaseDate}
  onValueChange={setReleaseDate}
  minimumDate={new Date()}
  description="Choose when this version becomes available."
/>`
    },
    exports: {
      android: 'LumenDateField',
      apple: 'LumenDateField',
      'react-native': 'LumenDateField'
    },
    guidance:
      'Use for native date input that needs Lumen supporting and validation context. SwiftUI also supports time and combined date-time input; its custom-label initializer requires an explicit accessibilityLabel matching the visible label.',
    name: 'Date field',
    properties: [
      property(
        { android: 'label', apple: 'title', 'react-native': 'label' },
        { android: 'String', apple: 'LocalizedStringKey · LumenTextContent', 'react-native': 'string' },
        'Required',
        'Labels the native date picker.'
      ),
      property(
        { apple: 'accessibilityLabel / label' },
        { apple: 'LumenTextContent / () -> View' },
        { apple: 'Required for custom-label initializer' },
        'Replaces the title with custom visible content and explicitly names the native picker while preserving its control roles and values.'
      ),
      property(
        { android: 'value / onValueChange', apple: 'selection', 'react-native': 'value / onValueChange' },
        { android: 'Long? / (Long) -> Unit', apple: 'Binding<Date>', 'react-native': 'Date | null / callback' },
        'Required',
        'Stores the selected native date value.'
      ),
      property(
        { apple: 'components' },
        { apple: 'date · dateAndTime · time' },
        { apple: 'date' },
        'Chooses the visible date and time parts.'
      ),
      property(
        { android: 'minDateMillis / maxDateMillis', apple: 'bounds', 'react-native': 'minimumDate / maximumDate' },
        {
          android: 'Long?',
          apple: 'unbounded · closed · from · through',
          'react-native': 'Date?'
        },
        { android: 'null', apple: 'unbounded', 'react-native': 'undefined' },
        'Constrains selection using native picker bounds.'
      ),
      property(
        'description / errorMessage',
        { android: 'String?', apple: 'LocalizedStringKey? · LumenTextContent?', 'react-native': 'string?' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Shows supporting text or a semantic danger validation message.'
      )
    ],
    slug: 'date-field',
    summary: 'Select a native date with bounds and validation context.'
  },
  {
    accessibility:
      'The range and each native control remain labeled, and selection prevents an end date from preceding its start.',
    category: 'Forms',
    examples: {
      apple: `LumenDateRangeField(
    "Release window",
    start: $releaseStart,
    end: $releaseEnd,
    bounds: .from(.now),
    description: "Choose when this release is available."
)`,
      android: `LumenDateRangeField(
    label = "Release window",
    value = releaseRange,
    onValueChange = { releaseRange = it },
    minDateMillis = todayUtcMillis,
    description = "Choose when this release is available."
)`,
      'react-native': `<LumenDateRangeField
  label="Release window"
  value={releaseRange}
  onValueChange={setReleaseRange}
  minimumDate={new Date()}
  description="Choose when this release is available."
/>`
    },
    exports: {
      android: 'LumenDateRangeField',
      apple: 'LumenDateRangeField',
      'react-native': 'LumenDateRangeField'
    },
    guidance:
      'Use for an inclusive native date range. Keep values controlled and provide product-specific validation copy when additional rules apply.',
    name: 'Date range field',
    properties: [
      property(
        { android: 'label', apple: 'title', 'react-native': 'label' },
        { android: 'String', apple: 'LocalizedStringKey', 'react-native': 'string' },
        'Required',
        'Labels the inclusive date range.'
      ),
      property(
        { android: 'value / onValueChange', apple: 'start / end', 'react-native': 'value / onValueChange' },
        {
          android: 'LumenDateRangeSelection / callback',
          apple: 'Binding<Date> pair',
          'react-native': 'LumenDateRangeValue / callback'
        },
        'Required',
        'Stores the controlled start and end values.'
      ),
      property(
        { android: 'minDateMillis / maxDateMillis', apple: 'bounds', 'react-native': 'minimumDate / maximumDate' },
        {
          android: 'Long?',
          apple: 'unbounded · closed · from · through',
          'react-native': 'Date?'
        },
        { android: 'null', apple: 'unbounded', 'react-native': 'undefined' },
        'Constrains both dates using the native picker contract.'
      ),
      property(
        'description / errorMessage',
        { android: 'String?', apple: 'LocalizedStringKey?', 'react-native': 'string?' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Shows supporting text or a semantic danger validation message.'
      )
    ],
    slug: 'date-range-field',
    summary: 'Select an inclusive native date range with coordinated bounds and validation context.'
  },
  {
    accessibility:
      'The required content description names the icon-only action while the control preserves native Material button semantics.',
    category: 'Actions',
    examples: {
      android: `LumenFloatingActionButton(
    name = LumenIcons.Plus,
    contentDescription = "Create project",
    onClick = ::createProject,
    scrollState = navigationScrollState,
    navigationBehavior = LumenFloatingActionButtonNavigationBehavior.HideWithNavigation
)`
    },
    exports: { android: 'LumenFloatingActionButton' },
    guidance:
      'Use for one prominent Material screen action. Keep navigation bars and scaffold placement in application code.',
    name: 'Floating action button',
    properties: [
      property('imageVector', 'ImageVector', 'Required', 'Renders the native action glyph.'),
      property('contentDescription', 'String', 'Required', 'Names the icon-only action.'),
      property('onClick', '() -> Unit', 'Required', 'Runs the primary screen action.'),
      property('intent', 'brand · accent · danger', 'brand', 'Selects a semantic action palette.'),
      property('size', 'regular · small', 'regular', 'Selects Material-native FAB geometry.'),
      property(
        'navigationBehavior',
        'alwaysVisible · hideWithNavigation · followNavigation',
        'alwaysVisible',
        'Keeps, hides, or repositions the action as scroll-responsive navigation changes.'
      ),
      property(
        'scrollState',
        'LumenNavigationBarScrollState?',
        'null',
        'Supplies the navigation visibility used by coordinated behavior.'
      )
    ],
    slug: 'floating-action-button',
    summary: 'Present a prominent Material-native action using Lumen semantic intent.'
  },
  {
    accessibility:
      'Localized or verbatim content preserves native Dynamic Type and adapts semantic tone to WidgetKit rendering modes.',
    category: 'WidgetKit',
    examples: {
      apple: `LumenWidgetText(
    .verbatim(statusTitle),
    style: .title,
    tone: .accent
)`
    },
    exports: { apple: 'LumenWidgetText' },
    guidance:
      'Use in WidgetKit extensions that need semantic text without linking the complete LumenUI catalog. Keep family-specific layout in the widget.',
    name: 'Widget text',
    properties: [
      property('content', 'LumenWidgetTextContent', 'Required', 'Preserves localized or verbatim text.'),
      property('style', 'body · caption · label · metric · title', 'body', 'Uses a native semantic font.'),
      property(
        'tone',
        'primary · secondary · accent · success · warning · danger',
        'primary',
        'Adapts color to the WidgetKit rendering mode.'
      )
    ],
    slug: 'widget-text',
    summary: 'Render focused WidgetKit text with native scaling and semantic rendering-mode color.'
  },
  {
    accessibility:
      'The SF Symbol is decorative without a label and exposes the supplied accessible name when it conveys meaning.',
    category: 'WidgetKit',
    examples: {
      apple: `LumenWidgetIcon(
    systemName: "timer",
    label: .verbatim("Active timer"),
    tone: .accent
)`
    },
    exports: { apple: 'LumenWidgetIcon' },
    guidance: 'Use for compact WidgetKit SF Symbols. Keep product artwork and asset catalogs in the application.',
    name: 'Widget icon',
    properties: [
      property('systemName', 'String', 'Required', 'Selects an application-approved SF Symbol.'),
      property('label', 'LumenWidgetTextContent?', 'nil', 'Names a meaningful icon.'),
      property('tone', 'LumenWidgetTone', 'accent', 'Adapts the symbol across rendering modes.'),
      property('size', 'CGFloat', '18', 'Sets the compact symbol dimension.')
    ],
    slug: 'widget-icon',
    summary: 'Render a labeled or decorative WidgetKit SF Symbol with semantic tone.'
  },
  {
    accessibility:
      'Icon and text combine into one concise status, while increased contrast strengthens the visible outline.',
    category: 'WidgetKit',
    examples: {
      apple: `LumenWidgetBadge(
    .verbatim("Ready"),
    iconSystemName: "checkmark.circle.fill",
    tone: .success
)`
    },
    exports: { apple: 'LumenWidgetBadge' },
    guidance:
      'Use for short WidgetKit status. Keep actions as native Button or App Intent interactions outside the badge.',
    name: 'Widget badge',
    properties: [
      property('label', 'LumenWidgetTextContent', 'Required', 'Provides the compact status text.'),
      property('iconSystemName', 'String?', 'nil', 'Adds a decorative SF Symbol.'),
      property('tone', 'LumenWidgetTone', 'accent', 'Selects the semantic status treatment.')
    ],
    slug: 'widget-badge',
    summary: 'Present a compact rendering-mode-aware WidgetKit status badge.'
  },
  {
    accessibility:
      'Label and value combine as one readable metric while native semantic fonts preserve accessibility text scaling.',
    category: 'WidgetKit',
    examples: {
      apple: `LumenWidgetCompactStat(
    label: .verbatim("Duration"),
    value: .verbatim("01:15"),
    iconSystemName: "timer"
)`
    },
    exports: { apple: 'LumenWidgetCompactStat' },
    guidance:
      'Use for one compact label and value pair. Keep charts, timelines, and domain formatting application-owned.',
    name: 'Widget compact stat',
    properties: [
      property('label', 'LumenWidgetTextContent', 'Required', 'Names the metric.'),
      property('value', 'LumenWidgetTextContent', 'Required', 'Provides the formatted metric value.'),
      property('iconSystemName', 'String?', 'nil', 'Adds a decorative semantic symbol.'),
      property('tone', 'LumenWidgetTone', 'accent', 'Selects the value tone.'),
      property('detail', 'LumenWidgetTextContent?', 'nil', 'Adds supporting text below the metric.')
    ],
    slug: 'widget-compact-stat',
    summary: 'Compose a compact WidgetKit label and value with optional semantic icon.'
  },
  {
    accessibility:
      'Exposes one progress label and value, even when the visible value is hidden. Large text stacks the label and value.',
    category: 'WidgetKit',
    examples: {
      apple: `LumenWidgetProgress(
    .verbatim("Session"),
    value: 18,
    maximum: 25,
    valueLabel: .verbatim("18 of 25 minutes")
)`
    },
    exports: { apple: 'LumenWidgetProgress' },
    guidance:
      'Use for determinate snapshots. Keep timeline updates, background work, widget families, and privacy policy in the application.',
    name: 'Widget progress',
    properties: [
      property('label', 'LumenWidgetTextContent', 'Required', 'Names the progress.'),
      property('value', 'Double', 'Required', 'Clamps to the valid range; nonfinite values resolve to zero.'),
      property('maximum', 'Double', '1', 'Sets the upper bound; invalid totals resolve to one.'),
      property('tone', 'LumenWidgetTone', 'accent', 'Adapts progress color to the WidgetKit rendering mode.'),
      property('showsValue', 'Bool', 'true', 'Shows the formatted value without changing accessibility output.'),
      property('valueLabel', 'LumenWidgetTextContent?', 'nil', 'Overrides the locale-formatted percentage.')
    ],
    slug: 'widget-progress',
    summary: 'Present bounded progress with adaptive text and WidgetKit rendering-mode support.'
  },
  {
    accessibility:
      'SwiftUI preserves the native link role, visible label, keyboard focus, disabled state, and URL-opening behavior.',
    category: 'Actions',
    examples: {
      apple: `LumenLink(
    "Read privacy policy",
    destination: privacyPolicyURL,
    showsExternalIndicator: true
)`
    },
    exports: { apple: 'LumenLink' },
    guidance:
      'Use for external or system URL actions that need Lumen semantic treatment. Keep in-app routing and URL policy in application code.',
    name: 'Link',
    properties: [
      property('label', 'LocalizedStringKey or custom View', 'Required', 'Provides visible link content.'),
      property('destination', 'URL', 'Required', 'Provides the native URL destination.'),
      property(
        'showsExternalIndicator',
        'Bool',
        'false',
        'Adds a decorative external-destination symbol without changing the accessible label.'
      )
    ],
    slug: 'link',
    summary: 'Open an Apple URL using native SwiftUI behavior and Lumen semantic styling.'
  },
  {
    accessibility:
      'Exposes the link role, the visible label, a disabled state and a 44-point touch target. React Native Web adds the Lumen focus ring.',
    category: 'Actions',
    examples: {
      'react-native': `<LumenLink href="https://lumen.santi020k.com/docs">
  Read the documentation
</LumenLink>`
    },
    exports: { 'react-native': 'LumenLink' },
    guidance:
      'Use for inline or standalone links. Pass onPress for in-app navigation or an in-app browser; href opens only absolute http or https URLs through Linking.',
    name: 'Text link',
    properties: [
      property('children', 'ReactNode', 'Required', 'Provides the visible label in the theme link color.'),
      property(
        'href',
        'string',
        'None',
        'Opens an absolute http or https URL without credentials; other schemes and relative paths never open.'
      ),
      property('onPress', '(event) => void', 'None', 'Replaces opening href, for example with in-app navigation.'),
      property('disabled', 'boolean', 'false', 'Disables the link; a link without a safe href or onPress is disabled.')
    ],
    slug: 'text-link',
    summary: 'Open a safe URL or run an in-app action from a React Native text link in the theme link color.'
  },
  {
    accessibility:
      'SwiftUI retains native tab focus, safe-area adjustment, animation, and reduced-motion behavior while the application owns selection and navigation state.',
    category: 'Navigation',
    examples: {
      apple: `TabView(selection: $selection) {
    FeedView().tabItem { Label("Feed", systemImage: "rectangle.stack") }
    ProfileView().tabItem { Label("Profile", systemImage: "person") }
}
.lumenTabBarMinimizeBehavior(.onScrollDown)`
    },
    exports: { apple: 'lumenTabBarMinimizeBehavior' },
    guidance:
      'Apply to a native TabView. iOS 26 uses system minimization on iPhone; earlier supported releases retain the normal tab bar without a custom imitation.',
    name: 'Tab bar minimization',
    properties: [
      property(
        'behavior',
        'automatic · never · onScrollDown · onScrollUp',
        'Required',
        'Selects the native minimization policy.'
      ),
      property(
        'availability',
        'iOS 16 or newer',
        'Required',
        'Uses native minimization on iOS 26 and a no-op compatibility fallback before iOS 26.'
      )
    ],
    slug: 'tab-bar-minimization',
    summary: 'Let an iPhone native tab bar minimize and expand in response to scrolling.'
  },
  {
    accessibility:
      'Expanded and compact content preserve their own readable labels, controls, and traversal order while SwiftUI owns placement changes.',
    category: 'Navigation',
    examples: {
      apple: `TabView {
    FeedView().tabItem { Label("Feed", systemImage: "rectangle.stack") }
}
.lumenTabViewBottomAccessory {
    LumenTabAccessory {
        ExpandedUploadStatus()
    } compact: {
        CompactUploadStatus()
    }
}`
    },
    exports: { apple: 'LumenTabAccessory' },
    guidance:
      'Use for a mini player, call, upload, recording, or persistent status. Keep accessory domain state and actions application-owned.',
    name: 'Tab accessory',
    properties: [
      property(
        'expanded',
        '@ViewBuilder () -> View',
        'Required',
        'Provides content displayed above a regular-size tab bar.'
      ),
      property(
        'compact',
        '@ViewBuilder () -> View',
        'Required',
        'Provides reduced content displayed inline with a minimized tab bar.'
      ),
      property('isEnabled', 'Bool', 'true', 'Controls whether the surrounding tab accessory modifier presents content.')
    ],
    slug: 'tab-accessory',
    summary: 'Adapt application-owned accessory content to expanded and inline tab-bar placement.'
  },
  {
    accessibility:
      'Centers readable text that wraps at every Dynamic Type size, and lets people select the version line to copy it.',
    category: 'Layout',
    examples: {
      apple: `LumenAboutHeader(
    story: .verbatim(String(localized: "about.story")),
    version: LumenAppVersion().map { .verbatim($0.formatted()) }
) {
    AppWordmark()
}`
    },
    exports: { apple: 'LumenAboutHeader / LumenAppVersion' },
    guidance: 'Use at the top of an About screen. The app supplies its own mark, localized story and version format.',
    name: 'About header',
    properties: [
      property('story', 'LumenTextContent?', 'nil', 'A short description of the app under its mark.'),
      property('version', 'LumenTextContent?', 'nil', 'The version line, often from LumenAppVersion().formatted().'),
      property('brand', '@ViewBuilder () -> View', 'Required', 'The app mark or wordmark.')
    ],
    slug: 'about-header',
    summary: 'App mark, short story and version line at the top of an About screen.'
  },
  {
    accessibility: 'Reads as one link named by the row title; the external indicator is decorative.',
    category: 'Navigation',
    examples: {
      apple: `LumenSettingsGroup {
    LumenExternalLinkRow(String(localized: "Terms"), destination: termsURL, systemName: "doc.text")
}`
    },
    exports: { apple: 'LumenExternalLinkRow' },
    guidance:
      'Use for the website, terms, privacy policy or support pages in settings. Link LumenIcons to pass a catalog icon with icon:.',
    name: 'External link row',
    properties: [
      property('title', 'String', 'Required', 'The row label and the link name.'),
      property('destination', 'URL', 'Required', 'The page the row opens.'),
      property(
        'systemName',
        'String?',
        'nil',
        'An SF Symbol before the title. LumenIcons adds icon: for catalog icons.'
      )
    ],
    slug: 'external-link-row',
    summary: 'A settings row that opens a web page and shows an external link indicator.'
  },
  {
    accessibility:
      'Both actions are labeled buttons; clearing asks for confirmation and reports a failure in an alert.',
    category: 'Actions',
    examples: {
      apple: `LumenDiagnosticsControls(report: diagnostics.reportText, canClear: !diagnostics.events.isEmpty) {
    diagnostics.clear()
}`
    },
    exports: { apple: 'LumenDiagnosticsControls' },
    guidance:
      'Use on a diagnostics or support screen. The app builds the report text and owns the stored events; the clear closure returns whether it succeeded.',
    name: 'Diagnostics controls',
    properties: [
      property('report', 'String', 'Required', 'The text the export action shares.'),
      property('canClear', 'Bool', 'Required', 'Enables clearing when there is history to remove.'),
      property(
        'labels',
        'LumenDiagnosticsControls.Labels',
        'English defaults',
        'Every button, alert and message label.'
      ),
      property('clear', '() -> Bool', 'Required', 'Removes the stored history and returns whether it succeeded.')
    ],
    slug: 'diagnostics-controls',
    summary: 'Export a diagnostic report and clear stored diagnostic history after confirmation.'
  },
  {
    accessibility:
      'Every field has a visible label, the send button stays disabled until the draft is valid, and the result is announced in an alert.',
    category: 'Forms',
    examples: {
      apple: `LumenFeedbackForm(send: { try await feedbackService.submit($0) }) {
    LumenText(.verbatim(diagnostics.summary), variant: .caption, tone: .muted)
}`
    },
    exports: { apple: 'LumenFeedbackForm / LumenFeedbackDraft / LumenFeedbackSubmission / LumenFeedbackKind' },
    guidance:
      'Use for bug reports and ideas. The app owns delivery in send; the attachment slot shows only for bug reports.',
    name: 'Feedback form',
    properties: [
      property('initialKind', 'LumenFeedbackKind', '.bug', 'Starts the form as a bug report or an idea.'),
      property('labels', 'LumenFeedbackForm.Labels', 'English defaults', 'Every field, button and alert label.'),
      property(
        'failureMessage',
        '(Error) -> String',
        'Try again in a moment.',
        'Turns a send error into the alert message.'
      ),
      property(
        'send',
        '@Sendable (LumenFeedbackSubmission) async throws -> Void',
        'Required',
        'Delivers a valid submission.'
      ),
      property('attachment', '@ViewBuilder () -> View', 'Required', 'Extra context shown with bug reports.')
    ],
    slug: 'feedback-form',
    summary: 'A bug report or idea form with length limits, an optional email and a send state.'
  },
  {
    accessibility:
      'Recording, current shortcut, validation error, cancel, change, and clear states all have visible native labels.',
    category: 'macOS utilities',
    examples: {
      apple: `LumenShortcutRecorder(
    "Quick switch",
    shortcut: $shortcut
) { candidate in
    reserved.contains(candidate) ? "Already in use." : nil
}`
    },
    exports: { apple: 'LumenShortcutRecorder' },
    guidance:
      'Use only on macOS. Applications own conflict validation and command registration; Lumen handles capture and presentation.',
    name: 'Shortcut recorder',
    properties: [
      property('label', 'LocalizedStringKey', 'Required', 'Names the command being configured.'),
      property('shortcut', 'Binding<LumenShortcut?>', 'Required', 'Stores the current keyboard shortcut.'),
      property('validation', '((LumenShortcut) -> String?)?', 'nil', 'Returns an application conflict message or nil.'),
      property('platform', 'macOS', 'Required', 'Uses NSEvent keyboard capture and macOS modifier glyphs.')
    ],
    slug: 'shortcut-recorder',
    summary: 'Capture, validate, change, and clear native macOS keyboard shortcuts.'
  },
  {
    accessibility:
      'Every symbol option has a readable label and selected state. Search and empty states use native controls and focus behavior.',
    category: 'macOS utilities',
    examples: {
      apple: `LumenSymbolPickerButton(
    "Workspace symbol",
    selectedName: $symbolName
)`
    },
    exports: { apple: 'LumenSymbolPicker / LumenSymbolPickerButton' },
    guidance:
      'Use only on macOS. Supply product-specific symbol options when the built-in common set is broader than the task requires.',
    name: 'Symbol picker',
    properties: [
      property('title / label', 'LocalizedStringKey', 'Choose a symbol', 'Names the picker or popover trigger.'),
      property('selectedName', 'Binding<String>', 'Required', 'Stores the selected SF Symbol name.'),
      property('options', '[LumenSymbolOption]', '.common', 'Provides labeled, categorized symbol choices.'),
      property(
        'presentation',
        'Inline picker / popover button',
        'Inline',
        'Selects the full picker or compact popover trigger.'
      )
    ],
    slug: 'symbol-picker',
    summary: 'Search and choose from labeled, categorized SF Symbols in a native macOS picker.'
  },
  {
    accessibility:
      'Decorative graphics stay hidden from assistive technology; an optional label exposes the complete composition as one image.',
    category: 'Data display',
    examples: {
      android: `LumenGraphic(
    variant = LumenGraphicVariant.Orbit,
    label = "Project overview"
) {
    ProjectArtwork()
}`,
      apple: `LumenGraphic(
    variant: .orbit,
    label: "Project overview"
) {
    ProjectArtwork()
}`,
      'react-native': `<LumenGraphic variant="orbit" label="Project overview">
  <ProjectArtwork />
</LumenGraphic>`
    },
    exports: {
      android: 'LumenGraphic',
      apple: 'LumenGraphic',
      'react-native': 'LumenGraphic'
    },
    guidance:
      'Use to frame meaningful application artwork with a restrained token-aware preset. Leave the label absent when the surrounding content already communicates the same meaning.',
    name: 'Graphic',
    properties: [
      property('variant', 'glow · grid · orbit', 'orbit', 'Selects the decorative composition.'),
      property('size', 'sm · md · lg', 'md', 'Selects a shared native dimension.'),
      property('tone', 'brand · accent · neutral', 'brand', 'Selects the semantic decoration color.'),
      property(
        'label',
        {
          android: 'String?',
          apple: 'LocalizedStringKey?',
          'react-native': 'string'
        },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Optionally exposes the composition as one labeled image.'
      )
    ],
    slug: 'graphic',
    summary: 'Frame application-provided artwork with token-aware glow, grid, or orbit decoration.'
  },
  {
    accessibility:
      'The ambient layer has no accessibility semantics; child content keeps its native reading order, names, and controls.',
    category: 'Data display',
    examples: {
      android: `LumenBackdrop(
    intensity = LumenBackdropIntensity.Medium,
    variant = LumenBackdropVariant.Aurora
) {
    ProjectOverview()
}`,
      apple: `LumenBackdrop(
    intensity: .medium,
    variant: .aurora
) {
    ProjectOverview()
}`,
      'react-native': `<LumenBackdrop intensity="medium" variant="aurora">
  <ProjectOverview />
</LumenBackdrop>`
    },
    exports: {
      android: 'LumenBackdrop',
      apple: 'LumenBackdrop',
      'react-native': 'LumenBackdrop'
    },
    guidance:
      'Use behind meaningful hero, empty-state, or highlighted content. Keep child surfaces and text on semantic tokens so contrast does not depend on the decoration.',
    name: 'Backdrop',
    properties: [
      property('variant', 'aurora · dots · grid · rays', 'aurora', 'Selects the ambient pattern.'),
      property('tone', 'brand · accent · neutral', 'brand', 'Selects the semantic decoration color.'),
      property('intensity', 'subtle · medium · strong', 'medium', 'Controls only the decoration opacity.'),
      property('content', 'Native view content', 'Required', 'Renders meaningful content above the decorative layer.')
    ],
    slug: 'backdrop',
    summary: 'Place a token-aware ambient pattern behind native application content.'
  },
  {
    accessibility:
      'Illustrations are decorative by default; an optional label exposes the complete scene as one image.',
    category: 'Feedback',
    examples: {
      android: `LumenIllustration(
    variant = LumenIllustrationVariant.Success,
    label = "Saved successfully"
)`,
      apple: `LumenIllustration(
    variant: .success,
    label: "Saved successfully"
)`,
      'react-native': `<LumenIllustration
  label="Saved successfully"
  variant="success"
/>`
    },
    exports: {
      android: 'LumenIllustration',
      apple: 'LumenIllustration',
      'react-native': 'LumenIllustration'
    },
    guidance:
      'Use the built-in scene when its state matches the product message. Keep it decorative when the adjacent heading and description already communicate the same status.',
    name: 'Illustration',
    properties: [
      property('variant', 'empty · success · error · offline', 'empty', 'Selects the semantic scene.'),
      property(
        'tone',
        'auto · brand · accent · neutral',
        'auto',
        'Uses the state color automatically or an explicit portable tone.'
      ),
      property('size', 'sm · md · lg', 'md', 'Selects the shared 96, 128, or 176 unit dimension.'),
      property(
        { android: 'label', apple: 'label', 'react-native': 'label' },
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Optionally exposes the illustration as one labeled image.'
      )
    ],
    slug: 'illustration',
    summary: 'Render a built-in empty, success, error, or offline semantic scene.'
  },
  {
    accessibility:
      'Images are decorative when their label is absent; a label exposes the complete image as one native accessibility element.',
    category: 'Data display',
    examples: {
      android: `LumenImage(
    painter = painterResource(R.drawable.mountain_valley),
    label = "Mountain valley at sunrise",
    aspectRatio = 16f / 9f,
    fit = LumenImageFit.Cover
)`,
      apple: `LumenImage(
    aspectRatio: 16 / 9,
    fit: .cover,
    label: "Mountain valley at sunrise"
) {
    Image("mountain-valley").resizable()
}`,
      'react-native': `<LumenImage
  aspectRatio={16 / 9}
  fit="cover"
  label="Mountain valley at sunrise"
  source={{ uri: imageUrl }}
/>`
    },
    exports: {
      android: 'LumenImage',
      apple: 'LumenImage',
      'react-native': 'LumenImage'
    },
    guidance:
      'Use for product imagery that needs shared fitting, aspect ratio, radius, and labeling. Keep decoding, caching, network policy, placeholders, retries, and optimizer behavior in the application or platform loader.',
    name: 'Image',
    properties: [
      property(
        { android: 'painter', apple: 'content', 'react-native': 'source' },
        'Native image source or content',
        'Required',
        'Supplies image pixels through the platform-native delivery path.'
      ),
      property(
        'fit',
        { android: 'Contain · Cover', apple: 'contain · cover', 'react-native': 'contain · cover' },
        'cover',
        'Controls how the image fits its available bounds.'
      ),
      property(
        'aspectRatio',
        { android: 'Float?', apple: 'CGFloat?', 'react-native': 'number' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Reserves a positive finite width-to-height ratio when provided.'
      ),
      property(
        'radius',
        {
          android: 'None · Sm · Md · Lg · Full',
          apple: 'none · sm · md · lg · full',
          'react-native': 'none · sm · md · lg · full'
        },
        'lg',
        'Clips the image with a shared semantic corner radius.'
      ),
      property(
        'label',
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Names meaningful imagery; omit only for decorative images.'
      )
    ],
    slug: 'image',
    summary: 'Present native images with shared fit, ratio, radius, and accessibility behavior.'
  },
  {
    accessibility:
      'Native modal focus stays inside the confirmation surface and cancel and confirm remain independently named actions.',
    category: 'Feedback',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun PublishDialogExample() {
    var visible by remember { mutableStateOf(false) }
    var published by remember { mutableStateOf(false) }

    LumenButton(onClick = { visible = true }, enabled = !published) { LumenText("Publish") }
    LumenAlertDialog(
        visible = visible,
        title = "Publish release?",
        closeLabel = "Close confirmation",
        description = "Everyone in the workspace will see this release.",
        confirmLabel = "Publish",
        onConfirm = {
            published = true
            visible = false
        },
        onDismiss = { visible = false }
    )
}`,
          description: 'The host owns visibility: close the dialog in both onConfirm and onDismiss.',
          id: 'confirm',
          label: 'Confirm'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun DeleteProjectDialogExample() {
    var visible by remember { mutableStateOf(false) }
    var deleted by remember { mutableStateOf(false) }

    LumenButton(onClick = { visible = true }, intent = LumenButtonIntent.Danger, enabled = !deleted) {
        LumenText("Delete project")
    }
    LumenAlertDialog(
        visible = visible && !deleted,
        title = "Delete Atlas?",
        description = "This permanently removes Atlas and its history.",
        confirmLabel = "Delete",
        cancelLabel = "Keep project",
        destructive = true,
        onConfirm = { deleted = true },
        onDismiss = { visible = false }
    )
}`,
          description: 'destructive gives the confirm action danger emphasis. Name the outcome in both labels.',
          id: 'destructive',
          label: 'Destructive'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct PublishDialogExample: View {
    @State private var isPresented = false
    @State private var isPublished = false

    var body: some View {
        LumenButton("Publish", disabled: isPublished) { isPresented = true }
            .lumenAlertDialog(
                isPresented: $isPresented,
                title: "Publish release?",
                description: "Everyone in the workspace will see this release.",
                confirmLabel: "Publish"
            ) {
                isPublished = true
            }
    }
}`,
          description: 'Attach the dialog to the view that presents it and bind its presentation state.',
          id: 'confirm',
          label: 'Confirm'
        },
        {
          code: `import LumenUI
import SwiftUI

struct DeleteProjectDialogExample: View {
    @State private var isPresented = false
    @State private var isDeleted = false

    var body: some View {
        LumenButton("Delete project", intent: .danger, disabled: isDeleted) { isPresented = true }
            .lumenAlertDialog(
                isPresented: $isPresented,
                title: "Delete Atlas?",
                description: "This permanently removes Atlas and its history.",
                confirmLabel: "Delete",
                cancelLabel: "Keep project",
                confirmRole: .destructive
            ) {
                isDeleted = true
            }
    }
}`,
          description: 'confirmRole: .destructive gives the confirm action the system destructive treatment.',
          id: 'destructive',
          label: 'Destructive'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenAlertDialog, LumenButton } from '@santi020k/lumen-react-native'

export function PublishDialog() {
  const [visible, setVisible] = useState(false)
  const [status, setStatus] = useState('Draft')

  return (
    <>
      <LumenButton onPress={() => setVisible(true)}>Publish ({status})</LumenButton>
      <LumenAlertDialog
        confirmLabel="Publish"
        description="Everyone in the workspace will see this release."
        onConfirm={() => {
          setStatus('Published')
          setVisible(false)
        }}
        onDismiss={() => setVisible(false)}
        title="Publish release?"
        closeLabel="Close confirmation"
        visible={visible}
      />
    </>
  )
}`,
          description: 'The host owns visibility: close the dialog in both onConfirm and onDismiss.',
          id: 'confirm',
          label: 'Confirm'
        },
        {
          code: `import { useState } from 'react'
import { LumenAlertDialog, LumenButton } from '@santi020k/lumen-react-native'

export function DeleteProjectDialog() {
  const [visible, setVisible] = useState(false)
  const [deleted, setDeleted] = useState(false)

  return (
    <>
      <LumenButton disabled={deleted} intent="danger" onPress={() => setVisible(true)}>Delete project</LumenButton>
      <LumenAlertDialog
        cancelLabel="Keep project"
        confirmLabel="Delete"
        description="This permanently removes Atlas and its history."
        destructive
        onConfirm={() => setDeleted(true)}
        onDismiss={() => setVisible(false)}
        title="Delete Atlas?"
        visible={visible && !deleted}
      />
    </>
  )
}`,
          description: 'destructive gives the confirm action danger emphasis. Name the outcome in both labels.',
          id: 'destructive',
          label: 'Destructive'
        }
      ]
    },
    exports: {
      android: 'LumenAlertDialog',
      apple: 'lumenAlertDialog',
      'react-native': 'LumenAlertDialog'
    },
    guidance:
      'Use for short consequential confirmations. Keep visibility and mutation state in the application and reserve destructive styling for irreversible or difficult-to-recover actions.',
    name: 'Alert dialog',
    properties: [
      property(
        { android: 'closeLabel', 'react-native': 'closeLabel' },
        'Optional localized string',
        'Absent',
        'Adds a labeled x close action. SwiftUI system alerts keep their native cancel action; use lumenSheet for a custom close button.'
      ),
      property(
        { android: 'visible', apple: 'isPresented', 'react-native': 'visible' },
        {
          android: 'Boolean',
          apple: 'Binding<Bool>',
          'react-native': 'boolean'
        },
        'Required',
        'Controls native modal presentation.'
      ),
      property('title / description', 'Native localized text', 'Description optional', 'Explains the decision.'),
      property('confirmLabel / cancelLabel', 'Native localized text', 'Cancel label: Cancel', 'Names both actions.'),
      property(
        {
          android: 'destructive',
          apple: 'confirmRole',
          'react-native': 'destructive'
        },
        { android: 'Boolean', apple: 'ButtonRole?', 'react-native': 'boolean' },
        { android: 'false', apple: 'nil', 'react-native': 'false' },
        'Communicates whether the confirm action is destructive.'
      ),
      property(
        {
          android: 'confirmEnabled',
          apple: 'confirmDisabled',
          'react-native': 'confirmDisabled'
        },
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        { android: 'true', apple: 'false', 'react-native': 'false' },
        'Controls whether the confirm action can be activated.'
      ),
      property(
        'confirmLoading',
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'false',
        'Communicates asynchronous confirmation progress.'
      )
    ],
    slug: 'alert-dialog',
    summary: 'Request a controlled native confirmation with explicit cancel and confirm states.'
  },
  {
    accessibility:
      'The native modal presentation contains focus while preserving the semantics and reading order of application-owned content.',
    category: 'Layout',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ReleaseDetailsSheetExample() {
    var visible by remember { mutableStateOf(false) }

    LumenButton(onClick = { visible = true }) { LumenText("View details") }
    LumenSheet(
        visible = visible,
        onDismiss = { visible = false },
        title = "Release details",
        closeLabel = "Close details",
        description = "Atlas 2.4 · shipped this week"
    ) {
        LumenText("Faster sync and a redesigned activity feed.")
    }
}`,
          description: 'The sheet closes through onDismiss; the host updates visible.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun RenameSheetExample() {
    var visible by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("Atlas") }

    LumenButton(onClick = { visible = true }, intent = LumenButtonIntent.Secondary) { LumenText("Rename") }
    LumenSheet(
        visible = visible,
        onDismiss = { visible = false },
        title = "Rename project",
        actions = {
            LumenButton(onClick = { visible = false }) { LumenText("Save name") }
        }
    ) {
        LumenTextField(value = name, onValueChange = { name = it }, label = "Project name")
    }
}`,
          description: 'actions stay outside the scrolling content.',
          id: 'with-actions',
          label: 'Form with actions'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ReleaseDetailsSheetExample: View {
    @State private var isPresented = false

    var body: some View {
        LumenButton("View details") { isPresented = true }
            .lumenSheet(
                isPresented: $isPresented,
                title: "Release details",
                description: "Atlas 2.4 · shipped this week",
                closeLabel: "Close details"
            ) {
                LumenText("Faster sync and a redesigned activity feed.")
            }
    }
}`,
          description: 'Attach the sheet to the view that presents it and bind its presentation state.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct RenameSheetExample: View {
    @State private var isPresented = false
    @State private var name = "Atlas"

    var body: some View {
        LumenButton("Rename", intent: .secondary) { isPresented = true }
            .lumenSheet(
                isPresented: $isPresented,
                title: "Rename project",
                actions: { LumenButton("Save name") { isPresented = false } }
            ) {
                LumenTextField("Project name", text: $name)
            }
    }
}`,
          description: 'actions stay pinned outside the scrolling content.',
          id: 'with-actions',
          label: 'Form with actions'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenSheet, LumenText } from '@santi020k/lumen-react-native'

export function ReleaseDetailsSheet() {
  const [visible, setVisible] = useState(false)

  return (
    <>
      <LumenButton onPress={() => setVisible(true)}>View details</LumenButton>
      <LumenSheet
        closeLabel="Close details"
        description="Atlas 2.4 · shipped this week"
        onDismiss={() => setVisible(false)}
        title="Release details"
        visible={visible}
      >
        <LumenText>Faster sync and a redesigned activity feed.</LumenText>
      </LumenSheet>
    </>
  )
}`,
          description: 'The sheet closes through onDismiss; the host updates visible.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenButton, LumenFieldGroup, LumenSheet, LumenTextField } from '@santi020k/lumen-react-native'

export function RenameSheet() {
  const [visible, setVisible] = useState(false)
  const [name, setName] = useState('Atlas')

  return (
    <>
      <LumenButton intent="secondary" onPress={() => setVisible(true)}>Rename {name}</LumenButton>
      <LumenSheet
        actions={<LumenButton onPress={() => setVisible(false)}>Save name</LumenButton>}
        avoidKeyboard
        onDismiss={() => setVisible(false)}
        title="Rename project"
        visible={visible}
      >
        <LumenFieldGroup label="Project name">
          <LumenTextField onChangeText={setName} value={name} />
        </LumenFieldGroup>
      </LumenSheet>
    </>
  )
}`,
          description:
            'actions stay outside the scrolling body, and avoidKeyboard keeps the field visible while typing.',
          id: 'with-actions',
          label: 'Form with actions'
        }
      ]
    },
    exports: {
      android: 'LumenSheet',
      apple: 'lumenSheet',
      'react-native': 'LumenSheet'
    },
    guidance:
      'Use for supplemental editing or detail that should not replace the current screen. Keep form state and dismissal decisions application-owned.',
    name: 'Sheet',
    properties: [
      property(
        'closeLabel',
        'Optional localized string',
        'Absent',
        'Shows a labeled x close action. Omit it to retain the existing presentation.'
      ),
      property(
        'dismissible',
        'Boolean',
        'true',
        'Allows platform gestures, back actions, and backdrop dismissal. Set false while application work requires the sheet to remain open.'
      ),
      property(
        'scrollable',
        'Boolean',
        'true',
        'Scrolls content with reachable actions. Short windows and accessibility text sizes may scroll the complete sheet; set false for application-owned lazy or virtualized containers.'
      ),
      property(
        { 'react-native': 'initialFocusRef / returnFocusRef' },
        'RefObject<HostInstance | null>',
        'undefined',
        'Optionally focuses an accessible application-owned control after presentation and restores its trigger after closing.'
      ),
      property(
        { android: 'visible', apple: 'isPresented', 'react-native': 'visible' },
        {
          android: 'Boolean',
          apple: 'Binding<Bool>',
          'react-native': 'boolean'
        },
        'Required',
        'Controls native sheet presentation.'
      ),
      property('title / description', 'Native localized text', 'nil / undefined', 'Provides optional heading context.'),
      property('onDismiss', '() -> Void', 'Required', 'Returns presentation ownership to the application.'),
      property(
        'content / actions',
        'Native view slots',
        'Actions optional',
        'Composes application-owned content and actions.'
      )
    ],
    slug: 'sheet',
    summary: 'Present supplemental application content in a controlled native sheet.'
  },
  {
    accessibility:
      'The trigger exposes expanded state and each native menu action reports its label, disabled state, and destructive role.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectMenuExample() {
    var expanded by remember { mutableStateOf(false) }
    var lastAction by remember { mutableStateOf("None") }

    Box {
        LumenIconButton(LumenIcons.EllipsisVertical, "Project actions", onClick = { expanded = true })
        LumenMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            items = listOf(
                LumenMenuItem("Rename") { lastAction = "Rename"; expanded = false },
                LumenMenuItem("Duplicate") { lastAction = "Duplicate"; expanded = false }
            )
        )
    }
    LumenText("Last action: $lastAction")
}`,
          description: 'Wrap the anchor and menu in a Box so the menu opens next to its trigger.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun FileMenuExample() {
    var expanded by remember { mutableStateOf(false) }
    var deleted by remember { mutableStateOf(false) }

    Box {
        LumenIconButton(LumenIcons.EllipsisVertical, "File actions", onClick = { expanded = true })
        LumenMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            items = listOf(
                LumenMenuItem("Move to shared drive", enabled = false) {},
                LumenMenuItem("Delete file", destructive = true) { deleted = true; expanded = false }
            )
        )
    }
}`,
          description: 'Keep destructive items last and disable items the person cannot use yet.',
          id: 'destructive-disabled',
          label: 'Destructive and disabled items'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct ProjectMenuExample: View {
    @State private var lastAction = "None"

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            LumenMenu(items: [
                LumenMenuItem("Rename", icon: .pencil) { lastAction = "Rename" },
                LumenMenuItem("Duplicate", icon: .copyPlus) { lastAction = "Duplicate" }
            ]) {
                Label("Project actions", systemImage: "ellipsis.circle")
            }
            LumenText("Last action: \\(lastAction)", tone: .muted)
        }
    }
}`,
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct FileMenuExample: View {
    @State private var isDeleted = false

    var body: some View {
        LumenMenu(items: [
            LumenMenuItem("Move to shared drive", disabled: true) {},
            LumenMenuItem("Delete file", icon: .trash, role: .destructive) { isDeleted = true }
        ]) {
            Label(isDeleted ? "File deleted" : "More", systemImage: "ellipsis.circle")
        }
    }
}`,
          description: 'role: .destructive applies the system destructive treatment. Keep it last.',
          id: 'destructive-disabled',
          label: 'Destructive and disabled items'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenIcon, LumenMenu, LumenText } from '@santi020k/lumen-react-native'
import { LumenEllipsisVerticalIconGraphic } from '@santi020k/lumen-react-native/icons/ellipsis-vertical'

export function ProjectMenu() {
  const [lastAction, setLastAction] = useState('None')

  return (
    <>
      <LumenMenu
        accessibilityLabel="Project actions"
        items={[
          { label: 'Rename', onPress: () => setLastAction('Rename') },
          { label: 'Duplicate', onPress: () => setLastAction('Duplicate') }
        ]}
        trigger={<LumenIcon decorative icon={LumenEllipsisVerticalIconGraphic} />}
      />
      <LumenText tone="muted">Last action: {lastAction}</LumenText>
    </>
  )
}`,
          description: 'accessibilityLabel names the trigger, so a decorative icon is enough inside it.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenMenu, LumenText } from '@santi020k/lumen-react-native'

export function FileMenu() {
  const [deleted, setDeleted] = useState(false)

  return (
    <LumenMenu
      accessibilityLabel="File actions"
      items={[
        { disabled: true, label: 'Move to shared drive', onPress: () => setDeleted(false) },
        { separatorBefore: true, destructive: true, label: 'Delete file', onPress: () => setDeleted(true) }
      ]}
      trigger={<LumenText>{deleted ? 'File deleted' : 'More'}</LumenText>}
    />
  )
}`,
          description: 'Keep destructive items last and disable items the person cannot use yet.',
          id: 'destructive-disabled',
          label: 'Destructive and disabled items'
        }
      ]
    },
    exports: {
      android: 'LumenMenu',
      apple: 'LumenMenu',
      'react-native': 'LumenMenu'
    },
    guidance:
      "Use for a short set of contextual actions. Keep labels unique and concise, and do not hide a screen's only primary action inside a menu.",
    name: 'Menu',
    properties: [
      property(
        { 'react-native': 'item.separatorBefore' },
        'boolean',
        'false',
        'Adds a decorative hairline before this action, except the first item.'
      ),
      property('items', 'Native Lumen menu item collection', 'Required', 'Provides labeled actions and states.'),
      property(
        {
          android: 'expanded',
          apple: 'Native Menu state',
          'react-native': 'Internal trigger state'
        },
        { android: 'Boolean', apple: 'Native', 'react-native': 'Native Modal' },
        'Collapsed',
        'Controls or reports native menu presentation.'
      ),
      property('disabled', 'Boolean', 'false', 'Keeps an unavailable item readable but inactive.'),
      property(
        'destructive / role',
        'Destructive action role',
        'false / nil',
        'Marks a destructive action semantically and visually.'
      )
    ],
    slug: 'menu',
    summary: 'Present a native anchored action menu with shared item-state semantics.'
  },
  {
    accessibility:
      'The trigger remains a native labeled button and destination selection is delegated to the operating system share surface.',
    category: 'Actions',
    examples: {
      android: `LumenShareButton(
    payload = LumenSharePayload(text = reportText),
    chooserTitle = "Share report"
)`,
      apple: 'LumenShareButton("Share report", item: reportText)',
      'react-native': `<LumenShareButton
  label="Share report"
  content={{ message: reportText }}
/>`
    },
    exports: {
      android: 'LumenShareButton',
      apple: 'LumenShareButton',
      'react-native': 'LumenShareButton'
    },
    guidance:
      'Use to share application-owned text, URLs, or files through the operating system. Keep content generation, file permissions, completion feedback, and error handling in the application.',
    name: 'Share button',
    properties: [
      property(
        { android: 'payload', apple: 'item', 'react-native': 'content' },
        {
          android: 'LumenSharePayload',
          apple: 'Transferable',
          'react-native': 'ShareContent'
        },
        'Required',
        'Supplies application-owned share content.'
      ),
      property(
        {
          android: 'chooserTitle',
          apple: 'Native share title',
          'react-native': 'options'
        },
        {
          android: 'String',
          apple: 'System-provided',
          'react-native': 'ShareOptions'
        },
        {
          android: 'Required',
          apple: 'System-provided',
          'react-native': 'undefined'
        },
        'Configures the native share presentation.'
      ),
      property('label', 'Native localized text', 'Share', 'Names the trigger action.'),
      property(
        {
          android: 'onFailure',
          apple: 'Native ShareLink result',
          'react-native': 'onError / onShared'
        },
        'Platform callback',
        'No-op',
        'Lets the application report sharing outcomes where the platform exposes them.'
      )
    ],
    slug: 'share-button',
    summary: 'Open the operating system share surface from a token-aware native action.'
  },
  {
    accessibility:
      'The supplied action label owns the accessible name; decorative content is hidden from assistive technology. Loading exposes a localized busy value and blocks activation. Explicitly disabled actions remain unavailable.',
    category: 'Actions',
    examples: {
      android: `LumenWearActionButton(
    accessibilityLabel = "Start contraction",
    onClick = ::startContraction
) { TimerLabel() }`,
      apple: `LumenWatchActionButton("Start contraction", action: startContraction) {
    TimerLabel()
}`
    },
    exports: {
      android: 'LumenWearActionButton',
      apple: 'LumenWatchActionButton'
    },
    guidance:
      'Use for one essential wrist action. Loading preserves the action tone and prevents repeat activation. On watchOS, Reduce Motion or isLuminanceReduced replaces the loading spinner with a static hourglass. Wear OS ambient presentation, haptics, health or safety policy, synchronization, and command handling remain application-owned.',
    name: 'Wearable action',
    properties: [
      property(
        { android: 'accessibilityLabel', apple: '_ accessibilityLabel' },
        { android: 'String', apple: 'LocalizedStringKey or LumenTextContent' },
        'Required',
        'Names the essential action. Localize strings on Android; use LumenTextContent.verbatim for resolved runtime text on watchOS.'
      ),
      property(
        { android: 'onClick', apple: 'action' },
        { android: '() -> Unit', apple: '() -> Void' },
        'Required',
        'Runs application-owned behavior.'
      ),
      property(
        'tone',
        { android: 'LumenWearTone', apple: 'LumenWatchTone' },
        { android: 'LumenWearTone.Brand', apple: '.brand' },
        'Applies brand, accent, success, warning, danger, or neutral intent.'
      ),
      property(
        'dimension',
        { android: 'Dp', apple: 'CGFloat' },
        { android: '120.dp', apple: '120' },
        'Clamps the round target to 48–180 dp on Wear OS or 44–180 points on watchOS. Non-finite input uses 120.'
      ),
      property('enabled', { android: 'Boolean', apple: 'Bool' }, 'true', 'Controls action and disabled presentation.'),
      property(
        'loading',
        { android: 'Boolean', apple: 'Bool' },
        'false',
        'Shows busy feedback and blocks activation. Explicitly disabled actions keep their neutral presentation.'
      ),
      property(
        { android: 'loadingLabel', apple: 'loadingAccessibilityValue' },
        { android: 'String', apple: 'LumenTextContent' },
        { android: '"Loading"', apple: '.localizedKey("Loading")' },
        'Names the busy state using application-localized content.'
      ),
      property(
        { android: 'content', apple: 'label' },
        { android: '@Composable BoxScope.() -> Unit', apple: '@ViewBuilder () -> Label' },
        'Required',
        'Provides the visible action content.'
      )
    ],
    slug: 'wearable-action',
    summary: 'Present one at-a-glance, round primary action on watchOS or Wear OS.'
  },
  {
    accessibility:
      'Wear OS exposes the clamped value and maximum through progressBarRangeInfo and merges center content semantics. watchOS names the element Progress, exposes a percentage value, and preserves the center content as contained children.',
    category: 'Data display',
    examples: {
      android: `LumenWearProgressRing(value = elapsed, maximum = threshold) {
    TimerLabel()
}`,
      apple: `LumenWatchProgressRing(value: elapsed, maximum: threshold) {
    TimerLabel()
}`
    },
    exports: {
      android: 'LumenWearProgressRing',
      apple: 'LumenWatchProgressRing'
    },
    guidance:
      'Use for short at-a-glance progress. On watchOS, isLuminanceReduced hides both ring strokes while preserving center content and its accessibility value. Wear OS ambient presentation, background work, update scheduling, and sensitive-content policy remain application-owned.',
    name: 'Wearable progress',
    properties: [
      property(
        'value',
        { android: 'Float', apple: 'Double' },
        'Required',
        'Clamps current progress to zero through maximum; non-finite values become zero.'
      ),
      property(
        'maximum',
        { android: 'Float', apple: 'Double' },
        { android: '1f', apple: '1' },
        'Defines the upper bound. Non-positive or non-finite values use 1.'
      ),
      property(
        'tone',
        { android: 'LumenWearTone', apple: 'LumenWatchTone' },
        { android: 'LumenWearTone.Brand', apple: '.brand' },
        'Applies brand, accent, success, warning, danger, or neutral progress color.'
      ),
      property(
        'lineWidth',
        { android: 'Dp', apple: 'CGFloat' },
        { android: '4.dp', apple: '4' },
        'Clamps the stroke to 2–12 native display units; non-finite values use 4.'
      ),
      property(
        'content',
        { android: '@Composable BoxScope.() -> Unit', apple: '@ViewBuilder () -> Content' },
        'Required',
        'Provides application-owned center content. Give the content or its container a size for the ring.'
      )
    ],
    slug: 'wearable-progress',
    summary: 'Surround wearable content with clamped semantic circular progress.'
  },
  {
    accessibility: 'Keeps status meaning in concise text instead of relying on semantic color alone.',
    category: 'Feedback',
    examples: {
      android: 'LumenWearStatus(text = "Phone unavailable", tone = LumenWearTone.Warning)',
      apple: 'LumenWatchStatus("5-1-1", systemName: "cross.case.fill", tone: .danger)'
    },
    exports: { android: 'LumenWearStatus', apple: 'LumenWatchStatus' },
    guidance:
      'Use for a short, high-value wrist status. Do not use a badge as the only representation of an urgent notification.',
    name: 'Wearable status',
    properties: [
      property(
        { android: 'text', apple: '_ title' },
        { android: 'String', apple: 'LocalizedStringKey' },
        'Required',
        'Provides concise status meaning.'
      ),
      property(
        'tone',
        { android: 'LumenWearTone', apple: 'LumenWatchTone' },
        { android: 'LumenWearTone.Neutral', apple: '.neutral' },
        'Applies brand, accent, success, warning, danger, or neutral emphasis.'
      ),
      property(
        { android: 'leading', apple: 'systemName' },
        { android: '(@Composable RowScope.() -> Unit)?', apple: 'String?' },
        { android: 'null', apple: 'nil' },
        'Adds a supporting visual slot on Wear OS or an SF Symbol name on watchOS.'
      )
    ],
    slug: 'wearable-status',
    summary: 'Show a compact, text-first semantic status on the wrist.'
  },
  {
    accessibility:
      'Combines label, value, and optional detail into one readable metric on watchOS and Wear OS. Keep the formatted value concise and localize the label and detail.',
    category: 'Data display',
    examples: {
      android: `@Composable
fun DurationMetric(elapsed: String) {
    LumenWearMetric(label = "Duration", value = elapsed, tone = LumenWearTone.Brand)
}`,
      apple: 'LumenWatchMetric("Duration", value: elapsed, tone: .brand)'
    },
    exports: { android: 'LumenWearMetric', apple: 'LumenWatchMetric' },
    guidance:
      'Use for one high-priority value with a short label. Avoid dashboard grids that overload small round screens.',
    maturity: { android: 'Supported' },
    name: 'Wearable metric',
    properties: [
      property(
        { android: 'label', apple: '_ label' },
        { android: 'String', apple: 'LocalizedStringKey' },
        'Required',
        'Names the metric.'
      ),
      property('value', 'String', 'Required', 'Provides the formatted value.'),
      property(
        'detail',
        { android: 'String?', apple: 'LocalizedStringKey?' },
        { android: 'null', apple: 'nil' },
        'Adds brief supporting context. Wear OS omits null, empty, or blank detail.'
      ),
      property(
        'tone',
        { android: 'LumenWearTone', apple: 'LumenWatchTone' },
        { android: 'LumenWearTone.Neutral', apple: '.neutral' },
        'Applies brand, accent, success, warning, danger, or neutral value color.'
      )
    ],
    slug: 'wearable-metric',
    summary: 'Present one at-a-glance wearable label, value, and optional detail.'
  },
  {
    accessibility:
      'Preserves child actions and content in native traversal order without collapsing distinct controls.',
    category: 'Layout',
    examples: {
      android: `@Composable
fun TimerHistoryRow() {
    LumenWearListRow { TimerHistoryLabel() }
}`,
      apple: [
        {
          code: `LumenWatchListRow {
    LumenText("Last timer: 42 seconds")
}`,
          description: 'The content-only initializer supplies EmptyView for both side slots.',
          id: 'content',
          label: 'Content only'
        },
        {
          code: `LumenWatchListRow {
    LumenIcon(systemName: "timer")
} content: {
    LumenText("Last timer")
} trailing: {
    LumenText("42 seconds")
}`,
          description:
            'The three-slot initializer requires leading, content, and trailing. Supply EmptyView() for either unused side slot.',
          id: 'slots',
          label: 'Leading and trailing'
        }
      ]
    },
    exports: { android: 'LumenWearListRow', apple: 'LumenWatchListRow' },
    guidance:
      'Use inside native wearable scrolling containers. Keep list state, selection, navigation, and rotary input in the application. SwiftUI offers content-only and three-slot initializers and stacks slots at accessibility text sizes. Wear OS makes each side slot independently optional and keeps a 48 dp minimum row height.',
    maturity: { android: 'Supported' },
    name: 'Wearable list row',
    properties: [
      property(
        'leading',
        { android: '(@Composable RowScope.() -> Unit)?', apple: '@ViewBuilder () -> Leading' },
        { android: 'null', apple: 'Required in three-slot initializer; EmptyView in content-only initializer' },
        'Provides compact identity.'
      ),
      property(
        'content',
        { android: '@Composable RowScope.() -> Unit', apple: '@ViewBuilder () -> Content' },
        'Required',
        'Provides primary row content.'
      ),
      property(
        'trailing',
        { android: '(@Composable RowScope.() -> Unit)?', apple: '@ViewBuilder () -> Trailing' },
        { android: 'null', apple: 'Required in three-slot initializer; EmptyView in content-only initializer' },
        'Provides short status or actions.'
      )
    ],
    slug: 'wearable-list-row',
    summary: 'Compose a compact wearable row with flexible content slots.'
  }
]

const wearableInputDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'Provides one named button target with wrapping text and an exposed disabled state.',
    category: 'Actions',
    examples: {
      apple: `import LumenUI
import SwiftUI

struct WatchActionExample: View {
    @State private var saved = false

    var body: some View {
        LumenWatchActionRow("Save session", enabled: !saved, action: { saved = true })
    }
}`,
      android: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WearActionExample() {
    var saved by remember { mutableStateOf(false) }
    LumenWearActionRow("Save session", onClick = { saved = true }, enabled = !saved)
}`
    },
    exports: { apple: 'LumenWatchActionRow', android: 'LumenWearActionRow' },
    guidance:
      'Use for a compact text action inside native watch scrolling containers. Keep navigation, persistence, and feedback in the application; leading content must be decorative.',
    name: 'Wearable action row',
    properties: [
      property({ apple: 'title', android: 'label' }, 'Native localized text', 'Required', 'Names the action.'),
      property({ apple: 'action', android: 'onClick' }, 'Action callback', 'Required', 'Runs when enabled.'),
      property('detail', 'Optional native text', 'nil / null', 'Adds wrapping supporting text.'),
      property('enabled', 'Boolean', 'true', 'Disables interaction and exposes disabled state.'),
      property('leading', 'Optional decorative view', 'EmptyView / null', 'Adds a supporting icon.')
    ],
    slug: 'wearable-action-row',
    summary: 'Trigger a compact, full-width action on watchOS and Wear OS.'
  },
  {
    accessibility: 'Exposes the setting name, checked state, and native toggle semantics in one touch target.',
    category: 'Forms',
    examples: {
      apple: `import LumenUI
import SwiftUI

struct WatchToggleExample: View {
    @State private var reminders = true

    var body: some View {
        LumenWatchToggle("Reminders", isOn: $reminders)
    }
}`,
      android: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WearToggleExample() {
    var reminders by remember { mutableStateOf(true) }
    LumenWearToggle(
        "Reminders",
        checked = reminders,
        onCheckedChange = { reminders = it },
        onLabel = "On",
        offLabel = "Off"
    )
}`
    },
    exports: { apple: 'LumenWatchToggle', android: 'LumenWearToggle' },
    guidance:
      'Use for a boolean setting. Keep its value controlled, and persist or synchronize it in the application. Provide a concise label that remains meaningful in either state.',
    name: 'Wearable toggle',
    properties: [
      property({ apple: 'title', android: 'label' }, 'Native localized text', 'Required', 'Names the setting.'),
      property(
        { apple: 'isOn', android: 'checked / onCheckedChange' },
        'Boolean binding / value and callback',
        'Required',
        'Keeps state application-owned.'
      ),
      property('detail', 'Optional native text', 'nil / null', 'Adds supporting setting context.'),
      property('enabled', 'Boolean', 'true', 'Prevents changes while disabled.'),
      property(
        { android: 'onLabel / offLabel' },
        { android: 'String? / String?' },
        { android: 'null' },
        'Localized state text. When set, TalkBack announces each change while the row keeps focus.'
      )
    ],
    slug: 'wearable-toggle',
    summary: 'Change a controlled boolean setting from a wearable-sized row.'
  },
  {
    accessibility:
      'Names the formatted value and increment/decrement actions, exposes adjustable semantics, and disables unavailable changes.',
    category: 'Forms',
    examples: {
      apple: `import LumenUI
import SwiftUI

struct WatchCountExample: View {
    @State private var count = 5

    var body: some View {
        LumenWatchValueStepper("Count", value: $count, minimum: 1, maximum: 20)
    }
}`,
      android: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WearCountExample() {
    var count by remember { mutableIntStateOf(5) }
    LumenWearValueStepper("Count", value = count, onValueChange = { count = it },
        valueRange = 1..20)
}`
    },
    exports: { apple: 'LumenWatchValueStepper', android: 'LumenWearValueStepper' },
    guidance:
      'Use for short integer adjustments such as counts or durations. This is a numeric control; LumenStepper represents workflow progress. Supply localized action labels and a formatter for units. Rotary routing remains host-owned.',
    name: 'Wearable value stepper',
    properties: [
      property({ apple: 'title', android: 'label' }, 'Native localized text', 'Required', 'Names the value.'),
      property(
        { apple: 'value', android: 'value / onValueChange' },
        'Integer binding / value and callback',
        'Required',
        'Publishes changes only after an enabled interaction.'
      ),
      property(
        { apple: 'minimum / maximum', android: 'valueRange' },
        'Inclusive integer bounds',
        '0..100',
        'Normalizes reversed bounds and clamps displayed values.'
      ),
      property('step', 'Integer', '1', 'Uses 1 for nonpositive input and clamps each adjustment to the bounds.'),
      property('enabled', 'Boolean', 'true', 'Disables all adjustment paths.'),
      property(
        'decrementLabel / incrementLabel',
        'Native localized text',
        'Decrease / Increase',
        'Names the adjustment actions.'
      ),
      property('formatValue', 'Integer to String', 'Numeric string', 'Formats the visible and accessible value.')
    ],
    slug: 'wearable-value-stepper',
    summary: 'Adjust a bounded integer safely with large wearable controls.'
  }
]

const advancedInputDefinitions: ComponentDefinition[] = [
  {
    accessibility:
      'Names the selected time and native dialog actions; confirmation publishes the draft, cancellation preserves the value, and disabled or read-only fields cannot open selection.',
    category: 'Forms',
    examples: {
      'react-native': `import { useState } from 'react'
import { LumenTimeField, type LumenTimeSelection } from '@santi020k/lumen-react-native/datetime'

export function MeetingTime() {
  const [time, setTime] = useState<LumenTimeSelection | null>(null)
  return <LumenTimeField label="Meeting time" value={time} onValueChange={setTime}
    minTime={{ hour: 8, minute: 30 }} maxTime={{ hour: 17, minute: 0 }}
    confirmLabel="Confirm" dismissLabel="Cancel" />
}`,
      apple: `import LumenUI
import SwiftUI

struct MeetingTime: View {
    @State private var time: LumenTimeSelection? = nil
    var body: some View {
        LumenTimeField("Meeting time", selection: $time,
            minTime: LumenTimeSelection(hour: 8, minute: 30),
            maxTime: LumenTimeSelection(hour: 17, minute: 0))
    }
}`,
      android: `LumenTimeField(
    label = "Meeting time",
    value = meetingTime,
    onValueChange = { meetingTime = it },
    minTime = LumenTimeSelection(8, 30),
    maxTime = LumenTimeSelection(17, 0)
)`
    },
    exports: { android: 'LumenTimeField', apple: 'LumenTimeField', 'react-native': 'LumenTimeField' },
    guidance:
      'Use a local wall-clock value rather than an epoch timestamp. Keep dates, time zones, overnight scheduling, and translated labels in the application.',
    name: 'Time field',
    platformProperties: {
      'react-native': [
        property('label', 'string', 'Required', 'Names the time field.'),
        property(
          'value / onValueChange',
          'LumenTimeSelection | null / (LumenTimeSelection) => void',
          'Required',
          'Controls confirmed local hour and minute.'
        ),
        property(
          'minTime / maxTime',
          'LumenTimeSelection',
          'undefined',
          'Inclusive same-day bounds; minimum must not exceed maximum.'
        ),
        property(
          'is24Hour / locale',
          'boolean / string',
          'System preference / undefined',
          'Formats the selected time.'
        ),
        property(
          'placeholder / confirmLabel / dismissLabel / rangeErrorLabel',
          'string',
          'Choose a time / Confirm / Cancel / Choose a time within the allowed range',
          'Localizes empty, confirmation, cancellation and validation copy.'
        ),
        property(
          'safeAreaInsets',
          'LumenSafeAreaInsets',
          'Zero insets',
          'Supplies application safe-area insets for the iOS sheet.'
        ),
        property(
          'description / errorMessage',
          'string',
          'undefined',
          'Provides localized supporting copy or host validation.'
        ),
        property('enabled / readOnly', 'boolean', 'true / false', 'Blocks changes without clearing controlled state.')
      ],
      apple: [
        property('_ label', 'String', 'Required', 'Names the time field.'),
        property('selection', 'Binding<LumenTimeSelection?>', 'Required', 'Controls confirmed hour and minute.'),
        property(
          'minTime / maxTime',
          'LumenTimeSelection?',
          'nil',
          'Inclusive same-day bounds; minimum must not exceed maximum.'
        ),
        property(
          'placeholder / confirmLabel / dismissLabel / rangeErrorLabel',
          'String',
          'Choose a time / Confirm / Cancel / Choose a time within the allowed range',
          'Localizes empty, confirmation, cancellation and validation copy.'
        ),
        property(
          '.environment(\\.locale, ...)',
          'Locale',
          'Environment',
          'Formats the selected time with the native locale.'
        ),
        property(
          'description / errorMessage',
          'String?',
          'nil',
          'Provides localized supporting copy or host validation.'
        ),
        property(
          'readOnly / .disabled(...)',
          'Bool',
          'false',
          'Blocks editing; disabled state comes from the SwiftUI environment.'
        )
      ]
    },
    properties: [
      property('label', 'String', 'Required', 'Names the field and selection dialog.'),
      property(
        'value / onValueChange',
        'LumenTimeSelection? / (LumenTimeSelection) -> Unit',
        'Required',
        'Controls the confirmed local hour and minute.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies layout and semantics to the field group.'),
      property(
        'minTime / maxTime',
        'LumenTimeSelection?',
        'null',
        'Inclusive same-day bounds; minimum must not exceed maximum.'
      ),
      property('is24Hour', 'Boolean?', 'null', 'Follows the system preference unless explicitly set.'),
      property('description / errorMessage', 'String?', 'null', 'Shows supporting context or host validation.'),
      property('placeholder', 'String', 'Choose a time', 'Displays the empty state.'),
      property(
        'confirmLabel / dismissLabel',
        'String',
        'Confirm / Cancel',
        'Names the native confirmation and cancellation actions.'
      ),
      property('inputLabel / dialLabel', 'String', 'Use keyboard / Use clock', 'Names the input mode switch.'),
      property(
        'rangeErrorLabel',
        'String',
        'Choose a time within the allowed range',
        'Explains invalid draft selection.'
      ),
      property(
        'enabled / readOnly',
        'Boolean',
        'true / false',
        'Controls editing and dismisses open selection when editing becomes unavailable.'
      )
    ],
    slug: 'time-field',
    summary: 'Choose a local time with native clock or keyboard input and explicit confirmation.'
  },
  {
    accessibility:
      'Preserves native editable dropdown focus, selected and disabled option semantics, and announced loading, empty, and recovery states.',
    category: 'Forms',
    examples: {
      'react-native': `import { useState } from 'react'
import { LumenAutocomplete } from '@santi020k/lumen-react-native'

const projects = [{ value: 'lumen', label: 'Lumen' }, { value: 'studio', label: 'Studio' }]
export function ProjectSearch() {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string>()
  const matches = projects.filter(option => option.label.toLowerCase().includes(query.toLowerCase()))
  return <LumenAutocomplete label="Project" query={query}
    onQueryChange={next => { setQuery(next); setSelected(undefined) }}
    options={matches} value={selected} onValueChange={setSelected}
    emptyLabel="No projects" dismissLabel="Close results" />
}`,
      apple: `import LumenUI
import SwiftUI

struct ProjectSearch: View {
    @State private var query = ""
    @State private var selected: String? = nil
    private let projects = [LumenAutocompleteOption(value: "lumen", label: "Lumen"),
                            LumenAutocompleteOption(value: "studio", label: "Studio")]
    var body: some View {
        LumenAutocomplete("Project", query: $query, selection: $selected,
            options: projects.filter { query.isEmpty || $0.label.localizedCaseInsensitiveContains(query) },
            emptyLabel: "No projects", dismissLabel: "Close results")
    }
}`,
      android: `LumenAutocomplete(
    label = "Project",
    query = query,
    onQueryChange = { query = it; selectedProject = null },
    options = matchingProjects,
    value = selectedProject,
    onValueChange = { selectedProject = it },
    loading = searching,
    resultsErrorMessage = searchError,
    onRetry = ::retrySearch
)`
    },
    exports: { android: 'LumenAutocomplete', apple: 'LumenAutocomplete', 'react-native': 'LumenAutocomplete' },
    guidance:
      'The application supplies filtered results with unique non-null values, owns request cancellation, and clears stale selection after query edits. React Native and Compose selection emit the option label before the selected value; SwiftUI updates bindings directly.',
    name: 'Autocomplete',
    platformProperties: {
      'react-native': [
        property('label', 'string', 'Required', 'Names the search field.'),
        property(
          'query / onQueryChange',
          'string / (string) => void',
          'Required',
          'Controls query text; the host filters results.'
        ),
        property(
          'value / onValueChange',
          'string | undefined / (string) => void',
          'undefined / Required',
          'Controls selection; clear stale selection in the query handler.'
        ),
        property(
          'options',
          'readonly LumenAutocompleteOption[]',
          'Required',
          'Unique string values with label, description and disabled state.'
        ),
        property(
          'loading / resultsErrorMessage / onRetry',
          'boolean / string / () => void',
          'false / undefined / undefined',
          'Hides stale results and offers application-owned recovery.'
        ),
        property(
          'loadingLabel / emptyLabel / retryLabel / dismissLabel',
          'string',
          'Loading results / No results / Retry / Close results',
          'Localizes status and result dismissal.'
        ),
        property(
          'ref / TextInput props',
          'LumenTextInputRef / TextInputProps',
          'undefined',
          'Forwards native input focus and supported input options.'
        ),
        property(
          'description / errorMessage',
          'string',
          'undefined',
          'Provides localized supporting copy or host validation.'
        ),
        property('enabled / readOnly', 'boolean', 'true / false', 'Blocks changes without clearing controlled state.')
      ],
      apple: [
        property('_ label', 'String', 'Required', 'Names the editable search field.'),
        property(
          'query / selection',
          'Binding<String> / Binding<Value?>',
          'Required',
          'Controls query and selected identity; the component clears selection on query edits.'
        ),
        property(
          'options',
          '[LumenAutocompleteOption<Value>]',
          'Required',
          'Unique Hashable values with label, description and disabled state.'
        ),
        property(
          'loading / resultsErrorMessage / onRetry',
          'Bool / String? / (() -> Void)?',
          'false / nil / nil',
          'Hides stale results and offers application-owned recovery.'
        ),
        property(
          'loadingLabel / emptyLabel / retryLabel / dismissLabel',
          'String',
          'Loading results / No results / Retry / Close results',
          'Localizes status and result dismissal.'
        ),
        property(
          'description / errorMessage',
          'String?',
          'nil',
          'Provides localized supporting copy or host validation.'
        ),
        property(
          'readOnly / .disabled(...)',
          'Bool',
          'false',
          'Blocks editing; disabled state comes from the SwiftUI environment.'
        )
      ]
    },
    properties: [
      property('label', 'String', 'Required', 'Names the editable field.'),
      property('query / onQueryChange', 'String / (String) -> Unit', 'Required', 'Controls the editable search text.'),
      property(
        'options',
        'List<LumenAutocompleteOption<T>>',
        'Required',
        'Supplies current results with value, label, optional description, and enabled state.'
      ),
      property(
        'value / onValueChange',
        'T? / (T) -> Unit',
        'null / Required',
        'Controls selected result identity; option values must be unique and non-null.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies layout and semantics to the dropdown container.'),
      property('description / errorMessage', 'String?', 'null', 'Shows supporting text or field validation.'),
      property('loading', 'Boolean', 'false', 'Shows loading feedback instead of stale results.'),
      property(
        'resultsErrorMessage / onRetry',
        'String? / (() -> Unit)?',
        'null',
        'Shows a result failure and optional application-owned retry.'
      ),
      property(
        'loadingLabel / emptyLabel / retryLabel',
        'String',
        'Loading results / No results / Retry',
        'Localizes result status and recovery.'
      ),
      property(
        'enabled / readOnly',
        'Boolean',
        'true / false',
        'Controls query edits and dismisses open results when editing becomes unavailable.'
      )
    ],
    slug: 'autocomplete',
    summary: 'Select from application-provided search results with loading, empty, and retry feedback.'
  },
  {
    accessibility:
      'Labels the editable numeric draft and step actions, exposes invalid or out-of-range context, and disables unavailable or read-only steps.',
    category: 'Forms',
    examples: {
      'react-native': `import { useState } from 'react'
import { LumenNumberField } from '@santi020k/lumen-react-native'

export function Quantity() {
  const [draft, setDraft] = useState('1')
  return <LumenNumberField label="Quantity" value={draft} onValueChange={setDraft}
    min="0" max="10" step="0.5" locale="en-US"
    incrementLabel="Increase quantity" decrementLabel="Decrease quantity" />
}`,
      apple: `import LumenUI
import SwiftUI

struct Quantity: View {
    @State private var draft = "1"
    var body: some View {
        LumenNumberField("Quantity", text: $draft, min: "0", max: "10", step: "0.5",
            incrementLabel: "Increase quantity", decrementLabel: "Decrease quantity")
            .environment(\\.locale, Locale(identifier: "en_US"))
    }
}`,
      android: `LumenNumberField(
    label = "Quantity",
    value = quantityDraft,
    onValueChange = { quantityDraft = it },
    min = java.math.BigDecimal.ZERO,
    max = java.math.BigDecimal.TEN,
    step = java.math.BigDecimal("0.5")
)`
    },
    exports: { android: 'LumenNumberField', apple: 'LumenNumberField', 'react-native': 'LumenNumberField' },
    guidance:
      'Preserve the raw localized String draft, including unfinished sign or decimal input. Grouping and exponent notation are unsupported. Keep currency, units, required validation, and submission parsing application-owned.',
    name: 'Number field',
    platformProperties: {
      'react-native': [
        property('label', 'string', 'Required', 'Names the numeric field.'),
        property(
          'value / onValueChange',
          'string / (string) => void',
          'Required',
          'Retains raw localized drafts; invalid drafts remain editable.'
        ),
        property(
          'min / max / step',
          'string',
          'undefined / undefined / 1',
          'Uses exact decimal strings for inclusive bounds and positive steps.'
        ),
        property('locale', 'string', 'undefined', 'Selects accepted decimal separator and digits.'),
        property('incrementLabel / decrementLabel', 'string', 'Increase value / Decrease value', 'Names step actions.'),
        property(
          'invalidNumberLabel / outOfRangeLabel',
          'string',
          'Enter a valid number / Enter a number within the allowed range',
          'Localizes draft validation.'
        ),
        property('showStepper', 'boolean', 'true', 'Shows step actions.'),
        property(
          'ref / TextInput props',
          'LumenTextInputRef / TextInputProps',
          'undefined',
          'Forwards input focus and supported native options.'
        ),
        property(
          'description / errorMessage',
          'string',
          'undefined',
          'Provides localized supporting copy or host validation.'
        ),
        property('enabled / readOnly', 'boolean', 'true / false', 'Blocks changes without clearing controlled state.')
      ],
      apple: [
        property(
          '_ label / text',
          'String / Binding<String>',
          'Required',
          'Names the field and retains raw localized drafts.'
        ),
        property(
          'min / max / step',
          'String? / String? / String',
          'nil / nil / 1',
          'Uses exact decimal strings; the application owns units and submission parsing.'
        ),
        property('incrementLabel / decrementLabel', 'String', 'Increase value / Decrease value', 'Names step actions.'),
        property(
          'invalidNumberLabel / outOfRangeLabel',
          'String',
          'Enter a valid number / Enter a number within the allowed range',
          'Localizes draft validation.'
        ),
        property('showStepper', 'Bool', 'true', 'Shows step actions.'),
        property('focused', 'FocusState<Bool>.Binding?', 'nil', 'Connects application-owned input focus.'),
        property(
          '.environment(\\.locale, ...)',
          'Locale',
          'Environment',
          'Selects decimal separator and displayed digits.'
        ),
        property(
          'description / errorMessage',
          'String?',
          'nil',
          'Provides localized supporting copy or host validation.'
        ),
        property(
          'readOnly / .disabled(...)',
          'Bool',
          'false',
          'Blocks editing; disabled state comes from the SwiftUI environment.'
        )
      ]
    },
    properties: [
      property('label', 'String', 'Required', 'Names the numeric field.'),
      property(
        'value / onValueChange',
        'String / (String) -> Unit',
        'Required',
        'Controls raw localized ungrouped input; drafts beyond 128 characters are invalid.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies layout to the field and step actions.'),
      property(
        'min / max',
        'java.math.BigDecimal?',
        'null',
        'Inclusive exact decimal bounds; minimum must not exceed maximum.'
      ),
      property(
        'step',
        'java.math.BigDecimal',
        'BigDecimal.ONE',
        'Positive exact increment; precision and scale are bounded to 128.'
      ),
      property(
        'locale',
        'java.util.Locale',
        'Locale.getDefault()',
        'Selects accepted decimal separator and displayed digits.'
      ),
      property(
        'description / errorMessage',
        'String?',
        'null',
        'Shows supporting text; supplied errors take priority over draft validation.'
      ),
      property(
        'invalidNumberLabel / outOfRangeLabel',
        'String',
        'Enter a valid number / Enter a number within the allowed range',
        'Localizes draft and bound errors.'
      ),
      property('incrementLabel / decrementLabel', 'String', 'Increase value / Decrease value', 'Names step actions.'),
      property('showStepper', 'Boolean', 'true', 'Shows optional increment and decrement actions.'),
      property(
        'enabled / readOnly',
        'Boolean',
        'true / false',
        'Controls edits and steps without discarding the current value.'
      )
    ],
    slug: 'number-field',
    summary: 'Edit localized numeric drafts with exact decimal steps and inclusive bounds.'
  },
  {
    accessibility:
      'Provides a named refresh accessibility action alongside the native gesture, announces progress, and removes refresh actions while disabled or busy.',
    category: 'Feedback',
    examples: {
      android: `LumenPullToRefresh(
    isRefreshing = refreshing,
    onRefresh = ::refreshProjects,
    refreshLabel = "Refresh projects",
    refreshingLabel = "Refreshing projects"
) {
    LazyColumn { /* application-owned rows */ }
}`
    },
    exports: { android: 'LumenPullToRefresh' },
    guidance:
      'Wrap the existing scrollable content. Keep requests, cancellation, retry policy, and completion in application code. Disabled state removes gestures while an already-running host operation retains feedback.',
    name: 'Pull to refresh',
    properties: [
      property(
        'isRefreshing / onRefresh',
        'Boolean / () -> Unit',
        'Required',
        'Controls progress and starts application-owned refresh work.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies container layout and accessibility.'),
      property('enabled', 'Boolean', 'true', 'Enables the refresh gesture and accessible action when idle.'),
      property(
        'refreshLabel / refreshingLabel',
        'String',
        'Refresh / Refreshing',
        'Localizes the action and progress state.'
      ),
      property('content', '@Composable BoxScope.() -> Unit', 'Required', 'Renders application-owned scrolling content.')
    ],
    slug: 'pull-to-refresh',
    summary: 'Refresh existing scrollable content with native gestures and accessible progress.'
  }
]

const authenticationAndMediaDefinitions: ComponentDefinition[] = [
  {
    accessibility:
      'Preserves password semantics and native autofill hints; labels visibility actions and hides on blur or disabled state.',
    category: 'Forms',
    examples: {
      'react-native': `import { useState } from 'react'
import { LumenPasswordField } from '@santi020k/lumen-react-native'

export function RegistrationPassword() {
  const [password, setPassword] = useState('')
  return <LumenPasswordField label="Password" value={password} onValueChange={setPassword}
    newPassword showLabel="Show password" hideLabel="Hide password" />
}`,
      apple: `import LumenUI
import SwiftUI

struct RegistrationPassword: View {
    @State private var password = ""
    var body: some View {
        LumenPasswordField("Password", text: $password,
            showLabel: "Show password", hideLabel: "Hide password", newPassword: true)
    }
}`,
      android: `LumenPasswordField(
    label = "Password", value = password,
    onValueChange = { password = it },
    showLabel = "Show password", hideLabel = "Hide password"
)`
    },
    exports: { android: 'LumenPasswordField', apple: 'LumenPasswordField', 'react-native': 'LumenPasswordField' },
    guidance:
      'Keep authentication and credential lifecycle in the application. Visibility is transient and never saved. Use newPassword for registration; provider autofill needs device configuration.',
    name: 'Password field',
    platformProperties: {
      'react-native': [
        property(
          'label / value / onValueChange',
          'string / string / (string) => void',
          'Required',
          'Names and controls secure entry.'
        ),
        property(
          'showLabel / hideLabel',
          'string',
          'Show password / Hide password',
          'Names transient visibility actions.'
        ),
        property('newPassword', 'boolean', 'false', 'Selects registration autofill hints.'),
        property(
          'ref / onSubmitEditing / TextInput props',
          'LumenTextInputRef / TextInputProps',
          'undefined',
          'Forwards input focus and native submission events; the host authenticates.'
        ),
        property(
          'description / errorMessage',
          'string',
          'undefined',
          'Provides localized supporting copy or host validation.'
        ),
        property('enabled / readOnly', 'boolean', 'true / false', 'Blocks changes without clearing controlled state.')
      ],
      apple: [
        property('_ label / text', 'String / Binding<String>', 'Required', 'Names and controls secure entry.'),
        property(
          'showLabel / hideLabel',
          'String',
          'Show password / Hide password',
          'Names visibility actions; visibility clears on blur or editing becoming unavailable.'
        ),
        property('newPassword', 'Bool', 'false', 'Selects native registration autofill hints where supported.'),
        property(
          'description / errorMessage',
          'String?',
          'nil',
          'Provides localized supporting copy or host validation.'
        ),
        property(
          'readOnly / .disabled(...)',
          'Bool',
          'false',
          'Blocks editing; disabled state comes from the SwiftUI environment.'
        )
      ]
    },
    properties: [
      property(
        'label / value / onValueChange',
        'String / String / (String) -> Unit',
        'Required',
        'Names the native field and controls its value.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies layout and semantics.'),
      property('description / errorMessage', 'String?', 'null', 'Provides translated help or validation.'),
      property('showLabel / hideLabel', 'String', 'Show password / Hide password', 'Names the visibility action.'),
      property(
        'newPassword',
        'Boolean',
        'false',
        'Uses Android new-password instead of existing-password autofill hints.'
      ),
      property('onSubmit', '(() -> Unit)?', 'null', 'Handles the IME Done action without automatic authentication.'),
      property('enabled / readOnly', 'Boolean', 'true / false', 'Controls editing and visibility actions.')
    ],
    slug: 'password-field',
    summary: 'Enter passwords with transient visibility and native credential autofill hints.'
  },
  {
    accessibility:
      'Uses one native input for paste, selection, deletion, and SMS code autofill; supports errors and optional masking.',
    category: 'Forms',
    examples: {
      'react-native': `import { useState } from 'react'
import { LumenInputOTP } from '@santi020k/lumen-react-native'

export function VerificationCode() {
  const [code, setCode] = useState('')
  return <LumenInputOTP label="Verification code" value={code} onValueChange={setCode}
    length={6} description="Enter or paste six digits" />
}`,
      apple: `import LumenUI
import SwiftUI

struct VerificationCode: View {
    @State private var code = ""
    var body: some View {
        LumenInputOTP("Verification code", text: $code, length: 6,
            description: "Enter or paste six digits")
    }
}`,
      android: `LumenInputOTP(
    label = "Verification code", value = code,
    onValueChange = { code = it }, length = 6,
    description = "Enter or paste six digits"
)`
    },
    exports: { android: 'LumenInputOTP', apple: 'LumenInputOTP', 'react-native': 'LumenInputOTP' },
    guidance:
      'The application verifies codes and owns submission. Normalize localized digit input into ASCII; reject invalid or excess input without truncating. Never send or persist credentials from the component.',
    name: 'Input OTP',
    platformProperties: {
      'react-native': [
        property(
          'label / value / onValueChange',
          'string / string / (string) => void',
          'Required',
          'Controls at most length ASCII digits; localized edits normalize to ASCII.'
        ),
        property('length', 'number', '6', 'Accepts code lengths from one through twelve.'),
        property('masked', 'boolean', 'false', 'Hides displayed digits.'),
        property(
          'onComplete',
          '(string) => void',
          'undefined',
          'Reports a newly completed edit; the host verifies and submits.'
        ),
        property(
          'ref / TextInput props',
          'LumenTextInputRef / TextInputProps',
          'undefined',
          'Preserves native paste, selection and focus.'
        ),
        property(
          'description / errorMessage',
          'string',
          'undefined',
          'Provides localized supporting copy or host validation.'
        ),
        property('enabled / readOnly', 'boolean', 'true / false', 'Blocks changes without clearing controlled state.')
      ],
      apple: [
        property(
          '_ label / text',
          'String / Binding<String>',
          'Required',
          'Controls at most length ASCII digits; localized edits normalize to ASCII.'
        ),
        property('length', 'Int', '6', 'Accepts code lengths from one through twelve.'),
        property('masked', 'Bool', 'false', 'Hides displayed digits.'),
        property(
          'onComplete',
          '(String) -> Void',
          'Empty closure',
          'Reports a newly completed edit; the host verifies and submits.'
        ),
        property(
          'description / errorMessage',
          'String?',
          'nil',
          'Provides localized supporting copy or host validation.'
        ),
        property(
          'readOnly / .disabled(...)',
          'Bool',
          'false',
          'Blocks editing; disabled state comes from the SwiftUI environment.'
        )
      ]
    },
    properties: [
      property(
        'label / value / onValueChange',
        'String / String / (String) -> Unit',
        'Required',
        'Names the field and controls an ASCII digit value.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies layout and semantics.'),
      property('length', 'Int', '6', 'Sets a bounded code length from one through twelve.'),
      property('description / errorMessage', 'String?', 'null', 'Provides translated help or validation.'),
      property('masked', 'Boolean', 'false', 'Hides displayed digits and applies password semantics.'),
      property(
        'onComplete',
        '((String) -> Unit)?',
        'null',
        'Reports a newly completed edit without verifying or submitting.'
      ),
      property('enabled / readOnly', 'Boolean', 'true / false', 'Controls native editing.')
    ],
    slug: 'input-otp',
    summary: 'Enter numeric verification codes with native paste and autofill integration.'
  },
  {
    accessibility:
      'Give the trigger its own accessible name. On Apple platforms, closing an icon tooltip returns focus to the trigger.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SaveHelpExample() {
    var saved by remember { mutableStateOf(false) }

    LumenTooltip("Save this project to your bookmarks") {
        LumenIconButton(LumenIcons.Bookmark, if (saved) "Saved" else "Save project", onClick = { saved = !saved })
    }
}`,
          description: 'Long-press or hover shows the help. The anchor keeps its own accessible name.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*
import kotlinx.coroutines.launch

@Composable
fun PrivacyHelpExample() {
    val state = rememberLumenTooltipState(isPersistent = true)
    val scope = rememberCoroutineScope()

    LumenTooltip("Only members of this workspace can open the project.", state = state) {
        LumenButton(onClick = { scope.launch { state.show() } }, intent = LumenButtonIntent.Secondary) {
            LumenText("Project privacy help")
        }
    }
}`,
          description: 'A persistent LumenTooltipState lets a tap show the help until it is dismissed.',
          id: 'explicit',
          label: 'Explicit show'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct PrivacyHelpExample: View {
    @State private var isPresented = false

    var body: some View {
        LumenTooltip(
            "Project privacy help",
            text: "Only members of this workspace can open the project.",
            isPresented: $isPresented
        )
    }
}`,
          description: 'The tooltip renders its own button anchor, named by the first argument.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct ProjectRolesHelp: View {
    @State private var showingRoles = false

    var body: some View {
        LumenTooltip("About project roles", topics: [
            .init(title: "Viewers", text: "Can read notes and comments.", icon: .eye),
            .init(title: "Editors", text: "Can also edit notes and reply to comments.", icon: .pencil)
        ], isPresented: $showingRoles, dismissLabel: "Close project roles")
    }
}`,
          description: 'One info button opens both sections. Its accessible name stays separate from their headings.',
          id: 'topics',
          label: 'Icon and topics'
        },
        {
          code: `import LumenUI
import SwiftUI

struct OptionalHelpExample: View {
    @State private var isPresented = false
    @State private var isHelpEnabled = true

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            LumenToggle("Show inline help", isOn: $isHelpEnabled)
            LumenTooltip(
                "Sharing help",
                text: "Links expire after seven days.",
                isPresented: $isPresented,
                disabled: !isHelpEnabled,
                dismissLabel: "Close sharing help"
            )
        }
    }
}`,
          description: 'disabled dismisses the help without removing the anchor.',
          id: 'disabled',
          label: 'Disabled'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenTooltip } from '@santi020k/lumen-react-native'

export function PrivacyHelp() {
  const [visible, setVisible] = useState(false)

  return (
    <LumenTooltip
      label="Project privacy help"
      onVisibleChange={setVisible}
      text="Only members of this workspace can open the project."
      visible={visible}
    />
  )
}`,
          description: 'The tooltip renders its own button anchor, named by label.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { useState } from 'react'
import { LumenIcon, LumenTooltip } from '@santi020k/lumen-react-native'
import { LumenInfoIconGraphic } from '@santi020k/lumen-react-native/icons/info'

export function StorageHelp() {
  const [visible, setVisible] = useState(false)

  return (
    <LumenTooltip
      dismissLabel="Close storage help"
      label="Storage help"
      onVisibleChange={setVisible}
      text="Files in the trash still count toward your storage."
      visible={visible}
    >
      <LumenIcon decorative icon={LumenInfoIconGraphic} size="sm" />
    </LumenTooltip>
  )
}`,
          description: 'Children replace the visible anchor content; label still names the anchor.',
          id: 'custom-anchor',
          label: 'Custom anchor'
        },
        {
          code: `import { useState } from 'react'
import { LumenCheckbox, LumenTooltip } from '@santi020k/lumen-react-native'

export function OptionalHelp() {
  const [visible, setVisible] = useState(false)
  const [helpEnabled, setHelpEnabled] = useState(true)

  return (
    <>
      <LumenCheckbox checked={helpEnabled} label="Show inline help" onCheckedChange={setHelpEnabled} />
      <LumenTooltip
        disabled={!helpEnabled}
        label="Sharing help"
        onVisibleChange={setVisible}
        text="Links expire after seven days."
        visible={visible}
      />
    </>
  )
}`,
          description: 'disabled dismisses the help without removing the anchor.',
          id: 'disabled',
          label: 'Disabled'
        }
      ]
    },
    exports: { android: 'LumenTooltip', apple: 'LumenTooltip', 'react-native': 'LumenTooltip' },
    guidance:
      'Use brief supplemental help. Essential instructions belong in visible content. Pass LumenTooltipState for explicit Compose show/dismiss controls; React Native uses visible/onVisibleChange and SwiftUI uses isPresented binding. Disabling dismisses help without removing the anchor.',
    name: 'Tooltip',
    properties: [
      property('text', 'String', 'Required', 'Provides non-empty translated contextual help.'),
      property('modifier', 'Modifier', 'Modifier', 'Applies anchor-container layout.'),
      property(
        'state',
        'LumenTooltipState',
        'rememberLumenTooltipState()',
        'Supports application-controlled visibility with Lumen state backed by Material.'
      ),
      property('enabled', 'Boolean', 'true', 'Enables help and dismisses it when disabled.'),
      property('content', '@Composable () -> Unit', 'Required', 'Provides an independently labeled native anchor.')
    ],
    platformProperties: {
      apple: [
        property('_ label', 'String', 'Required', 'Names the button even when only its icon is visible.'),
        property('text', 'String', 'Required without topics', 'Provides a single localized explanation.'),
        property(
          'topics',
          '[LumenTooltipTopic]',
          'Required without text',
          'Groups explanations with optional titles and icons. Sections with blank text are omitted.'
        ),
        property('icon', 'LumenIconName', 'Text button for text, .info for topics', 'Shows an icon button.'),
        property('isPresented', 'Binding<Bool>', 'Required', 'Controls the popover and receives dismissals.'),
        property('disabled', 'Bool', 'false', 'Disables the trigger and suppresses the popover.'),
        property('dismissLabel', 'String', '"Dismiss help"', 'Names the close button for assistive technology.')
      ]
    },
    slug: 'tooltip',
    summary: 'Show native contextual help around an independently accessible anchor.'
  },
  {
    accessibility:
      'Exposes a named native slider with localized percentage state for touch, keyboard, and screen-reader adjustment.',
    category: 'Data display',
    examples: {
      'react-native': `import { useState } from 'react'
import { LumenImageComparison } from '@santi020k/lumen-react-native'

export function CompareEdits() {
  const [position, setPosition] = useState(0.5)
  return <LumenImageComparison label="Compare edits"
    before={require('./before.png')} after={require('./after.png')}
    value={position} onValueChange={setPosition}
    beforeLabel="Before" afterLabel="After" />
}`,
      apple: `import LumenUI
import SwiftUI

struct CompareEdits: View {
    @State private var position = 0.5
    var body: some View {
        LumenImageComparison("Compare edits", value: $position,
            beforeLabel: "Before", afterLabel: "After") {
            Image("before").resizable().scaledToFill()
        } after: {
            Image("after").resizable().scaledToFill()
        }
    }
}`,
      android: `LumenImageComparison(
    label = "Compare edits", before = beforePainter, after = afterPainter,
    value = position, onValueChange = { position = it },
    beforeLabel = "Before", afterLabel = "After"
)`
    },
    exports: { android: 'LumenImageComparison', apple: 'LumenImageComparison', 'react-native': 'LumenImageComparison' },
    guidance:
      'The value is the visible after fraction, clamped to zero through one; nonfinite input falls back to one half. The application owns image loading, errors, cache, fit and descriptions; provide React Native sources, SwiftUI content builders or Compose painters.',
    name: 'Image comparison',
    platformProperties: {
      'react-native': [
        property('label', 'string', 'Required', 'Names the adjustable reveal.'),
        property(
          'before / after',
          'ImageSourcePropType',
          'Required',
          'Application-owned sources; provide assets and loading policy.'
        ),
        property(
          'value / onValueChange',
          'number / (number) => void',
          'Required',
          'Controls the visible after fraction, zero through one.'
        ),
        property(
          'beforeLabel / afterLabel',
          'string',
          'Before / After',
          'Localizes image labels and adjustment state.'
        ),
        property('aspectRatio', 'number', '16 / 9', 'Accepts 0.1 through 10; otherwise uses 16:9.'),
        property('fit', 'LumenImageFit', 'cover', 'Chooses cover or contain image behavior.'),
        property('locale', 'string', 'undefined', 'Formats the percentage.'),
        property('enabled', 'boolean', 'true', 'Disables adjustment while preserving images.'),
        property('style / View props', 'ViewProps', 'undefined', 'Applies native layout and accessibility props.')
      ],
      apple: [
        property('_ label', 'String', 'Required', 'Names the adjustable reveal.'),
        property('value', 'Binding<Double>', 'Required', 'Controls the visible after fraction, zero through one.'),
        property(
          'before / after',
          '@ViewBuilder closures',
          'Required',
          'Provides application-owned SwiftUI image content and image fit modifiers.'
        ),
        property(
          'beforeLabel / afterLabel',
          'String',
          'Before / After',
          'Localizes image labels and adjustment state.'
        ),
        property('aspectRatio', 'CGFloat', '16 / 9', 'Accepts 0.1 through 10; otherwise uses 16:9.'),
        property('.environment(\\.locale, ...)', 'Locale', 'Environment', 'Formats the percentage.'),
        property('.disabled(...)', 'Bool', 'false', 'Disables the native slider while preserving images.')
      ]
    },
    properties: [
      property('label', 'String', 'Required', 'Names the comparison adjustment.'),
      property('before / after', 'Painter', 'Required', 'Provides native images with application-owned loading.'),
      property(
        'value / onValueChange',
        'Float / (Float) -> Unit',
        'Required',
        'Controls the visible after fraction from zero through one.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies layout.'),
      property(
        'beforeLabel / afterLabel',
        'String',
        'Before / After',
        'Describes each image and the adjustment state.'
      ),
      property('aspectRatio', 'Float', '16f / 9f', 'Uses ratios from 0.1 through 10; other input falls back to 16:9.'),
      property('fit', 'LumenImageFit', 'Cover', 'Chooses crop or contain behavior for both images.'),
      property('locale', 'Locale', 'Locale.getDefault()', 'Formats the visible fraction as a localized percentage.'),
      property('enabled', 'Boolean', 'true', 'Disables adjustment while retaining both images.')
    ],
    slug: 'image-comparison',
    summary: 'Compare two images with a controlled reveal and native adjustable slider.'
  },
  {
    accessibility: 'Localized zoom and visible actions complement native gestures.',
    category: 'Data display',
    examples: {
      'react-native':
        '<LumenMediaViewport label="Inspect photo" value={viewport} onValueChange={setViewport}><Image source={photo} /></LumenMediaViewport>',
      apple: 'LumenMediaViewport("Inspect photo", value: $viewport) { Image("photo").resizable().scaledToFill() }',
      android:
        'LumenMediaViewport("Inspect photo", value = viewport, onValueChange = { viewport = it }) { Image(painter = photo, contentDescription = "Photo") }'
    },
    exports: { android: 'LumenMediaViewport', apple: 'LumenMediaViewport', 'react-native': 'LumenMediaViewport' },
    guidance:
      'Applications own media loading, edits, selection, persistence and task lifetimes. Compose localized LumenButton move actions beside thumbnails. See the Studio media workspace guide for exact adapter contracts and supported Apple form factors.',
    name: 'Media viewport',
    properties: [
      property(
        'label / content',
        'String / native content',
        'Required',
        'Names the media surface and provides application-owned content.'
      )
    ],
    slug: 'media-viewport',
    summary: 'Inspect media with controlled bounded zoom, pan and fit.'
  },
  {
    accessibility: 'Selected and disabled state accompanies a visible media label.',
    category: 'Data display',
    examples: {
      'react-native':
        '<LumenMediaThumbnail label="Landscape" selected={selected} onSelectionChange={setSelected}><Image source={photo} /></LumenMediaThumbnail>',
      apple:
        'LumenMediaThumbnail("Landscape", selected: selected, onSelectionChange: { selected = $0 }) { Image("photo").resizable().scaledToFit() }',
      android:
        'LumenMediaThumbnail("Landscape", selected = selected, onSelectionChange = { selected = it }) { Image(painter = photo, contentDescription = null) }'
    },
    exports: { android: 'LumenMediaThumbnail', apple: 'LumenMediaThumbnail', 'react-native': 'LumenMediaThumbnail' },
    guidance:
      'Applications own media loading, edits, selection, persistence and task lifetimes. Compose localized LumenButton move actions beside thumbnails. See the Studio media workspace guide for exact adapter contracts and supported Apple form factors.',
    name: 'Media thumbnail',
    properties: [
      property(
        'label / content',
        'String / native content',
        'Required',
        'Names the media surface and provides application-owned content.'
      )
    ],
    slug: 'media-thumbnail',
    summary: 'Select media with a named button, order and explicit loading/error state.'
  },
  {
    accessibility: 'The collection label and selection status describe host-controlled media.',
    category: 'Data display',
    examples: {
      'react-native':
        '<LumenMediaFilmstrip label="Photos" selectionLabel="1 photo selected">{thumbnails}</LumenMediaFilmstrip>',
      apple: 'LumenMediaFilmstrip("Photos", selectionLabel: "1 photo selected") { thumbnails }',
      android: 'LumenMediaFilmstrip("Photos", selectionLabel = "1 photo selected") { thumbnails() }'
    },
    exports: { android: 'LumenMediaFilmstrip', apple: 'LumenMediaFilmstrip', 'react-native': 'LumenMediaFilmstrip' },
    guidance:
      'Applications own media loading, edits, selection, persistence and task lifetimes. Compose localized LumenButton move actions beside thumbnails. See the Studio media workspace guide for exact adapter contracts and supported Apple form factors.',
    name: 'Media filmstrip',
    properties: [
      property(
        'label / content',
        'String / native content',
        'Required',
        'Names the media surface and provides application-owned content.'
      )
    ],
    slug: 'media-filmstrip',
    summary: 'Browse ordered media with host-formatted selected count and sibling move actions.'
  }
]

const composeProductDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'Exposes a screen heading and preserves native navigation, action, and window-inset semantics.',
    category: 'Navigation',
    examples: {
      android: `val behavior = rememberLumenTopAppBarScrollBehavior(LumenTopAppBarScrollMode.EnterAlways)
// Attach Modifier.nestedScroll(behavior.nestedScrollConnection) to the screen container.
LumenTopAppBar("Projects", scrollBehavior = behavior,
    navigationIcon = { LumenIconButton(LumenIcons.ArrowLeft, "Back", onClick = ::goBack) })`
    },
    exports: { android: 'LumenTopAppBar' },
    guidance:
      'Use a remembered scrolling behavior and attach its nested-scroll connection above native scroll content. The application owns routing and Scaffold content padding.',
    name: 'Top app bar',
    properties: [
      property('title', 'String', 'Required', 'Provides the visible screen heading.'),
      property('size', 'LumenTopAppBarSize', 'Small', 'Selects Small, Medium, or Large native geometry.'),
      property(
        'scrollBehavior',
        'LumenTopAppBarScrollBehavior?',
        'null',
        'Coordinates Pinned, EnterAlways, or ExitUntilCollapsed behavior.'
      ),
      property(
        'navigationIcon / actions',
        '@Composable slots',
        'Empty',
        'Provides independently named application actions.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies bar layout.')
    ],
    slug: 'top-app-bar',
    summary: 'Present native screen titles, navigation, and scrolling app bars.'
  },
  {
    accessibility:
      'Provides RTL-aware gestures, named custom accessibility actions, and visible keyboard-usable action buttons.',
    category: 'Actions',
    examples: {
      android: `LumenSwipeActions(
    startAction = LumenSwipeAction("Favorite", ::favorite),
    endAction = LumenSwipeAction("Delete", ::requestDeleteConfirmation, destructive = true)
) { LumenText("Quarterly report") }`
    },
    exports: { android: 'LumenSwipeActions' },
    guidance:
      'Use stable record keys. Transient gesture state resets before callbacks and never restores an operation. The application owns confirmation, undo, removal, and persistence.',
    name: 'Swipe actions',
    properties: [
      property(
        'startAction / endAction',
        'LumenSwipeAction?',
        'null',
        'Provides a non-empty label, callback, enabled flag, and optional destructive intent.'
      ),
      property('enabled', 'Boolean', 'true', 'Disables gestures, buttons, and custom actions while busy.'),
      property('modifier', 'Modifier', 'Modifier', 'Applies outer layout.'),
      property('content', '@Composable () -> Unit', 'Required', 'Provides native record content.')
    ],
    slug: 'swipe-actions',
    summary: 'Expose logical start and end row actions with gesture alternatives.'
  },
  {
    accessibility:
      'Uses a native dialog with named checkbox options, removal actions, validation, and read-only or disabled behavior.',
    category: 'Forms',
    examples: {
      apple: 'LumenMultiSelect("Teams", values: $teams, query: $query, options: matchingTeams)',
      'react-native': `<LumenMultiSelect label="Teams" values={teams} onValuesChange={setTeams}
  query={query} onQueryChange={setQuery} options={matchingTeams} />`,
      android: `LumenMultiSelect(
    label = "Teams", options = matchingTeams, values = selectedTeams,
    onValuesChange = { selectedTeams = it }, query = query, onQueryChange = { query = it },
    loading = searching, resultsErrorMessage = searchError, onRetry = ::retrySearch
)`
    },
    exports: { android: 'LumenMultiSelect', apple: 'LumenMultiSelect', 'react-native': 'LumenMultiSelect' },
    guidance:
      'Selection applies immediately. The host owns search, asynchronous results, cancellation, and persistence. Missing selected options retain their raw value as a chip label. Localize every string and count/removal formatter.',
    name: 'Multi select',
    properties: [
      property(
        'label / options',
        {
          android: 'String / List<LumenSelectionOption>',
          apple: 'String / [LumenAutocompleteOption<String>]',
          'react-native': 'string / readonly LumenAutocompleteOption[]'
        },
        'Required',
        'Names the field and supplies uniquely identified, readable results.'
      ),
      property(
        { android: 'values / onValuesChange', apple: 'values', 'react-native': 'values / onValuesChange' },
        {
          android: 'Set<String> / (Set<String>) -> Unit',
          apple: 'Binding<Set<String>>',
          'react-native': 'ReadonlySet<string> / (values: Set<string>) => void'
        },
        'Required',
        'Controls selection independently from visible results.'
      ),
      property(
        { android: 'query / onQueryChange', apple: 'query', 'react-native': 'query / onQueryChange' },
        { android: 'String / (String) -> Unit', apple: 'Binding<String>', 'react-native': 'string / callback' },
        'Required',
        'Controls caller-owned search.'
      ),
      property(
        'loading / resultsErrorMessage / onRetry',
        {
          android: 'Boolean / String? / (() -> Unit)?',
          apple: 'Bool / String? / (() -> Void)?',
          'react-native': 'boolean / string / callback'
        },
        'false / null / null',
        'Provides loading, safe error, and recovery states.'
      ),
      property(
        'description / errorMessage',
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        'None',
        'Provides help and separate form validation.'
      ),
      property(
        { android: 'enabled / readOnly', apple: 'disabled / readOnly', 'react-native': 'enabled / readOnly' },
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'true / false',
        'Blocks editing and dismisses selection.'
      ),
      property(
        'chooseLabel / searchLabel / clearSearchLabel / doneLabel',
        { android: 'String', apple: 'String', 'react-native': 'string' },
        'English defaults',
        'Localizes selection and dialog actions.'
      ),
      property(
        'emptyLabel / loadingLabel / retryLabel',
        { android: 'String', apple: 'String', 'react-native': 'string' },
        'English defaults',
        'Localizes result states.'
      ),
      property(
        'selectionLabel / removeLabel',
        {
          android: '(Int) -> String / (String) -> String',
          apple: '(Int) -> String / (String) -> String',
          'react-native': '(count: number) => string / (label: string) => string'
        },
        'English formatters',
        'Localizes counts and chip removal.'
      ),
      property(
        { 'react-native': 'safeAreaInsets' },
        { 'react-native': 'LumenSafeAreaInsets' },
        'None',
        'Passes the application safe-area provider insets into the native sheet.'
      ),
      property({ android: 'modifier' }, { android: 'Modifier' }, { android: 'Modifier' }, 'Applies field layout.')
    ],
    slug: 'multi-select',
    summary: 'Select multiple searchable options with controlled values and result states.'
  },
  {
    accessibility:
      'Exposes separately named lower and upper native thumbs with formatted spoken values and keyboard adjustment.',
    category: 'Forms',
    examples: {
      apple: `LumenRangeSlider("Capacity", value: $capacity, in: 0...100, step: 10,
    formatValue: { "\\(Int($0))%" })`,
      'react-native': `<LumenRangeSlider label="Capacity" value={capacity} onValueChange={setCapacity}
  min={0} max={100} step={10} formatValue={value => String(value) + '%'} />`,
      android: `LumenRangeSlider("Capacity", capacity, { capacity = it },
    valueRange = 0f..100f, steps = 9, startLabel = "Minimum", endLabel = "Maximum",
    formatValue = { "\${it.toInt()}%" })`
    },
    exports: { android: 'LumenRangeSlider', apple: 'LumenRangeSlider', 'react-native': 'LumenRangeSlider' },
    guidance:
      'Bounds must be finite, increasing, and have a finite span. Nonfinite values fall back to bounds; reversed endpoints reorder for display without changing host state. Keep exact financial arithmetic in the application.',
    name: 'Range slider',
    properties: [
      property(
        {
          android: 'label / value / onValueChange',
          apple: 'label / value',
          'react-native': 'label / value / onValueChange'
        },
        {
          android: 'String / ClosedFloatingPointRange<Float> / callback',
          apple: 'LocalizedStringKey / Binding<ClosedRange<Double>>',
          'react-native': 'string / readonly [number, number] / callback'
        },
        'Required',
        'Names and controls the numeric interval.'
      ),
      property(
        { android: 'valueRange', apple: 'in', 'react-native': 'min / max' },
        { android: 'ClosedFloatingPointRange<Float>', apple: 'ClosedRange<Double>', 'react-native': 'number' },
        { android: '0f..1f', apple: '0...100', 'react-native': '0 / 100' },
        'Provides valid inclusive bounds.'
      ),
      property(
        { android: 'steps', apple: 'step', 'react-native': 'step' },
        { android: 'Int', apple: 'Double?', 'react-native': 'number' },
        { android: '0', apple: 'nil', 'react-native': 'span / 100' },
        'Compose counts intermediate stops; Swift and React Native use positive increments.'
      ),
      property(
        'startLabel / endLabel / formatValue',
        {
          android: 'String / String / (Float) -> String',
          apple: 'LocalizedStringKey / LocalizedStringKey / (Double) -> String',
          'react-native': 'string / string / (number) => string'
        },
        'Minimum / Maximum / numeric text',
        'Localizes both endpoint names and values.'
      ),
      property(
        { android: 'enabled / readOnly', apple: 'disabled / readOnly', 'react-native': 'enabled / readOnly' },
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'Enabled / editable',
        'Blocks adjustment while retaining values.'
      ),
      property(
        { android: 'onValueChangeFinished' },
        { android: '(() -> Unit)?' },
        { android: 'null' },
        'Reports the end of native adjustment.'
      ),
      property(
        { android: 'modifier', 'react-native': 'style' },
        { android: 'Modifier', 'react-native': 'StyleProp<ViewStyle>' },
        'None',
        'Applies control layout.'
      )
    ],
    slug: 'range-slider',
    summary: 'Choose bounded numeric intervals with independently adjustable native endpoints.'
  },
  {
    accessibility:
      'Names both panes and exposes compact back navigation without owning application routing or selection.',
    category: 'Layout',
    examples: {
      android: `LumenAdaptiveListDetailScaffold(
    selectedKey = selectedKey, onBack = { selectedKey = null },
    listLabel = "Projects", detailLabel = "Project details",
    listPane = { ProjectList(onSelect = { selectedKey = it }) },
    emptyDetail = { LumenEmptyState("Choose a project") }
) { key, detailOnly ->
    BackHandler(enabled = detailOnly) { selectedKey = null }
    ProjectDetails(key)
}`
    },
    exports: { android: 'LumenAdaptiveListDetailScaffold' },
    guidance:
      'Use as a full-window layout. Material adapts to window size and separating hinges. Save selection and pane state in the host; wire system BackHandler through detailOnly and apply screen content insets outside the scaffold.',
    name: 'Adaptive list detail scaffold',
    properties: [
      property(
        'selectedKey / onBack',
        'String? / () -> Unit',
        'Required',
        'Controls selection; null prioritizes the list.'
      ),
      property(
        'listLabel / detailLabel / backLabel',
        'String',
        'Required / Required / Back',
        'Names panes and compact navigation.'
      ),
      property(
        'listPane / emptyDetail',
        '@Composable () -> Unit',
        'Required',
        'Provides native lists and wide-window empty detail.'
      ),
      property(
        'detailPane',
        '@Composable (String, Boolean) -> Unit',
        'Required',
        'Receives the selected key and whether detail is the only visible pane.'
      ),
      property('modifier', 'Modifier', 'Modifier', 'Applies full-window layout.')
    ],
    slug: 'adaptive-list-detail-scaffold',
    summary: 'Arrange application-owned lists and details across phones, tablets, and foldable devices.'
  }
]

const catalogParityDefinitions: ComponentDefinition[] = [
  {
    accessibility:
      'One named timer exposes its current value. Ticking digits are not a live region; opt into polite completion or minute announcements.',
    category: 'Feedback',
    examples: {
      android: `val deadline = remember { System.currentTimeMillis() + 65_000L }
LumenTimer(
    label = "Time remaining",
    to = deadline,
    units = listOf(LumenTimerUnit.Minutes, LumenTimerUnit.Seconds),
    announce = LumenTimerAnnounce.Complete,
    completeLabel = "Countdown finished"
)`,
      apple: `struct CountdownExample: View {
    @State private var deadline = Date().addingTimeInterval(65)
    var body: some View {
        LumenTimer("Time remaining", to: deadline,
                   units: [.minutes, .seconds], announce: .complete,
                   completeLabel: "Countdown finished")
    }
}`,
      'react-native': `const [deadline] = useState(() => Date.now() + 65_000)
return <LumenTimer label="Time remaining" to={deadline}
  units={['minutes', 'seconds']} announce="complete"
  completeLabel="Countdown finished" />`
    },
    exports: { android: 'LumenTimer', apple: 'LumenTimer', 'react-native': 'LumenTimer' },
    guidance:
      'Keep the target instant in host state. Backgrounding pauses updates while absolute time continues. Invalid targets show a placeholder; countdowns stop at zero and report completion once after running. The timer uses no animation.',
    name: 'Timer',
    properties: [
      property('label', 'Localized string', 'Required', 'Names the timer independently of its changing digits.'),
      property('mode', 'countdown · elapsed', 'countdown', 'Counts toward to or from the elapsed start.'),
      property(
        'to / from',
        { android: 'Long? epoch milliseconds', apple: 'Date?', 'react-native': 'Date | number | string' },
        'Absent',
        'Supplies an absolute instant. Missing or invalid targets show --:--.'
      ),
      property('format', 'clock · units', 'clock', 'Selects a clock or localized duration units.'),
      property(
        'units',
        'days · hours · minutes · seconds',
        'Countdown: all; elapsed: hours/minutes/seconds',
        'The largest selected unit absorbs larger values.'
      ),
      property(
        'announce',
        'off · complete · minute',
        'off',
        'Limits polite announcements to completion or minute changes.'
      ),
      property('completeLabel', 'String', 'Timer complete', 'Application-localized completion copy.'),
      property(
        'onComplete',
        'Optional callback',
        'Absent',
        'Reports one running-to-complete transition per target; an already-expired target is silent.'
      )
    ],
    slug: 'timer',
    summary: 'Display absolute-clock countdowns and elapsed time with controlled announcement frequency.'
  },
  {
    accessibility: 'Named multiline input and enabled suggestion actions with controlled selection.',
    category: 'Forms',
    examples: {
      apple: 'LumenMentions("Message", value: $value, options: options)',
      android: 'LumenMentions("Message", value, onValueChange, options)',
      'react-native': '<LumenMentions label="Message" value={value} onValueChange={setValue} options={options} />'
    },
    exports: { apple: 'LumenMentions', android: 'LumenMentions', 'react-native': 'LumenMentions' },
    guidance:
      'Hosts control text and UTF-16 selection atomically. Native iOS and Android composition is preserved; React Native hosts supply isComposing when available. ASCII mention values use literal filtering and safe token boundaries.',
    name: 'Mentions',
    slug: 'mentions',
    summary: 'Insert literal mention suggestions into controlled native multiline text.',
    properties: [
      property(
        'value / options / trigger',
        'Controlled text and selection / stable suggestions / literal trigger',
        'Required / required / @',
        'Preserves host state and inserts enabled validated suggestions.'
      )
    ]
  },
  {
    accessibility: 'Named native guidance with measured target highlights and always usable dismissal.',
    category: 'Navigation',
    examples: {
      apple:
        'LumenTour("Guide", steps: steps, anchors: anchors, open: $open, index: $index, onFinish: finish) { content }',
      android: 'LumenTour("Guide", steps, anchors, open, onOpenChange, index, onIndexChange, finish) { content() }',
      'react-native':
        '<LumenTour label="Guide" steps={steps} anchors={anchors} open={open} onOpenChange={setOpen} index={index} onIndexChange={setIndex} onFinish={finish}>{content}</LumenTour>'
    },
    exports: { apple: 'LumenTour', android: 'LumenTour', 'react-native': 'LumenTour' },
    guidance:
      'Hosts measure targets relative to the native Tour container. Missing or offscreen targets retain dismissible guidance. Controlled indices and host data are never rewritten.',
    name: 'Tour',
    slug: 'tour',
    summary: 'Guide users through controlled steps around measured native targets.',
    properties: [
      property(
        'steps / anchors / open / index',
        'Stable steps / measured rectangles / controlled state',
        'Required',
        'Controls guidance around host-native layout targets.'
      )
    ]
  },
  {
    accessibility: 'Host-formatted stable records in phone-friendly labeled cells.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

private val projectColumns = listOf(LumenTableColumn("owner", "Owner"), LumenTableColumn("status", "Status"))
private val projectRows = listOf(
    LumenTableRow("atlas", "Atlas", mapOf("owner" to LumenTableCell("Ana"), "status" to LumenTableCell("In review"))),
    LumenTableRow("beacon", "Beacon", mapOf("owner" to LumenTableCell("Ben"), "status" to LumenTableCell("Shipped")))
)

@Composable
fun ProjectTableExample() {
    LumenTable(label = "Projects", columns = projectColumns, rows = projectRows)
}`,
          description: 'The records layout stacks labeled cells for each row on narrow screens.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

private fun cells(vararg values: Pair<String, String>) = values.associate { (key, text) -> key to LumenTableCell(text) }

private val regionColumns = listOf("City", "Latency", "Uptime").map { LumenTableColumn(it.lowercase(), it) }
private val regionRows = listOf(
    LumenTableRow("eu", "Europe", cells("city" to "Frankfurt", "latency" to "42 ms", "uptime" to "99.98%")),
    LumenTableRow("us", "United States", cells("city" to "Virginia", "latency" to "38 ms", "uptime" to "99.95%"))
)

@Composable
fun RegionTableExample() {
    LumenTable(label = "Regions", columns = regionColumns, rows = regionRows, layout = LumenTableLayout.Scroll)
}`,
          description: 'The scroll layout keeps a grid that scrolls sideways when columns do not fit.',
          id: 'scroll',
          label: 'Scroll layout'
        },
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun FilteredProjectTableExample() {
    LumenTable(
        label = "Projects",
        columns = listOf(LumenTableColumn("owner", "Owner")),
        rows = emptyList(),
        emptyLabel = "No projects match these filters."
    )
}`,
          description: 'emptyLabel explains why there are no rows.',
          id: 'empty',
          label: 'Empty'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ProjectTableExample: View {
    private let columns = [
        LumenTableColumn(key: "owner", label: "Owner"),
        LumenTableColumn(key: "status", label: "Status")
    ]
    private let rows = [
        LumenTableRow(id: "atlas", label: "Atlas", cells: ["owner": .init("Ana"), "status": .init("In review")]),
        LumenTableRow(id: "beacon", label: "Beacon", cells: ["owner": .init("Ben"), "status": .init("Shipped")])
    ]

    var body: some View {
        LumenTable("Projects", columns: columns, rows: rows)
    }
}`,
          description: 'The records layout stacks labeled cells for each row on narrow screens.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import LumenUI
import SwiftUI

struct RegionTableExample: View {
    private let columns = ["City", "Latency", "Uptime"].map { LumenTableColumn(key: $0.lowercased(), label: $0) }
    private let rows = [
        LumenTableRow(id: "eu", label: "Europe", cells: [
            "city": .init("Frankfurt"), "latency": .init("42 ms"), "uptime": .init("99.98%")
        ]),
        LumenTableRow(id: "us", label: "United States", cells: [
            "city": .init("Virginia"), "latency": .init("38 ms"), "uptime": .init("99.95%")
        ])
    ]

    var body: some View {
        LumenTable("Regions", columns: columns, rows: rows, layout: .scroll)
    }
}`,
          description: 'The scroll layout keeps a grid that scrolls sideways when columns do not fit.',
          id: 'scroll',
          label: 'Scroll layout'
        },
        {
          code: `import LumenUI
import SwiftUI

struct FilteredProjectTableExample: View {
    var body: some View {
        LumenTable(
            "Projects",
            columns: [LumenTableColumn(key: "owner", label: "Owner")],
            rows: [],
            emptyLabel: "No projects match these filters."
        )
    }
}`,
          description: 'emptyLabel explains why there are no rows.',
          id: 'empty',
          label: 'Empty'
        }
      ],
      'react-native': [
        {
          code: `import { LumenTable, type LumenTableColumn, type LumenTableRow } from '@santi020k/lumen-react-native'

const columns: LumenTableColumn[] = [
  { key: 'owner', label: 'Owner' },
  { key: 'status', label: 'Status' }
]

const rows: LumenTableRow[] = [
  { cells: { owner: { text: 'Ana' }, status: { text: 'In review' } }, id: 'atlas', label: 'Atlas' },
  { cells: { owner: { text: 'Ben' }, status: { text: 'Shipped' } }, id: 'beacon', label: 'Beacon' }
]

export function ProjectTable() {
  return <LumenTable columns={columns} label="Projects" rows={rows} />
}`,
          description: 'The records layout stacks labeled cells for each row on narrow screens.',
          id: 'basic',
          label: 'Basic'
        },
        {
          code: `import { LumenTable, type LumenTableColumn, type LumenTableRow } from '@santi020k/lumen-react-native'

const columns: LumenTableColumn[] = [
  { key: 'city', label: 'City' },
  { key: 'latency', label: 'Latency' },
  { key: 'uptime', label: 'Uptime' }
]

const cells = (city: string, latency: string, uptime: string) => ({
  city: { text: city },
  latency: { text: latency },
  uptime: { text: uptime }
})

const rows: LumenTableRow[] = [
  { cells: cells('Frankfurt', '42 ms', '99.98%'), id: 'eu', label: 'Europe' },
  { cells: cells('Virginia', '38 ms', '99.95%'), id: 'us', label: 'United States' }
]

export function RegionTable() {
  return <LumenTable columns={columns} label="Regions" layout="scroll" rows={rows} />
}`,
          description: 'The scroll layout keeps a grid that scrolls sideways when columns do not fit.',
          id: 'scroll',
          label: 'Scroll layout'
        },
        {
          code: `import { LumenTable, type LumenTableColumn, type LumenTableRow } from '@santi020k/lumen-react-native'

const columns: LumenTableColumn[] = [{ key: 'owner', label: 'Owner' }]
const rows: LumenTableRow[] = []

export function FilteredProjectTable() {
  return <LumenTable columns={columns} emptyLabel="No projects match these filters." label="Projects" rows={rows} />
}`,
          description: 'emptyLabel explains why there are no rows.',
          id: 'empty',
          label: 'Empty'
        }
      ]
    },
    exports: { apple: 'LumenTable', android: 'LumenTable', 'react-native': 'LumenTable' },
    guidance:
      'Host-formatted stable records in phone-friendly labeled cells. Hosts own application state and business actions.',
    name: 'Table',
    properties: [
      property(
        'host content and state',
        'Adapter-specific public contract',
        'Required',
        'Keeps application data and behavior in the host.'
      )
    ],
    slug: 'table',
    summary: 'Host-formatted stable records in phone-friendly labeled cells.'
  },
  {
    accessibility: 'Controlled sorting and selection retain hidden IDs and respect disabled rows.',
    category: 'Data display',
    examples: {
      apple: 'LumenDataTable("Packages", columns: columns, rows: rows, sort: $sort, selection: $selectedIds)',
      android:
        'LumenDataTable("Packages", columns, rows, sort = sort, onSortChange = onSortChange, selectedIds = selectedIds, onSelectionChange = onSelectionChange)',
      'react-native':
        '<LumenDataTable label="Packages" columns={columns} rows={rows} sort={sort} onSortChange={setSort} selectedIds={selectedIds} onSelectionChange={setSelectedIds} />'
    },
    exports: { apple: 'LumenDataTable', android: 'LumenDataTable', 'react-native': 'LumenDataTable' },
    guidance:
      'Controlled sorting and selection retain hidden IDs and respect disabled rows. Hosts own application state and business actions.',
    name: 'Data table',
    properties: [
      property(
        'host content and state',
        'Adapter-specific public contract',
        'Required',
        'Keeps application data and behavior in the host.'
      )
    ],
    slug: 'data-table',
    summary: 'Controlled sorting and selection retain hidden IDs and respect disabled rows.'
  },
  {
    accessibility: 'Named whole-number rating options with controlled values and read-only support.',
    category: 'Forms',
    examples: {
      apple: 'LumenRating("Rating", value: $rating)',
      android: 'LumenRating("Rating", rating, onValueChange)',
      'react-native': '<LumenRating label="Rating" value={rating} onValueChange={setRating} />'
    },
    exports: { apple: 'LumenRating', android: 'LumenRating', 'react-native': 'LumenRating' },
    guidance:
      'Named whole-number rating options with controlled values and read-only support. Hosts own application state and business actions.',
    name: 'Rating',
    properties: [
      property(
        'host content and state',
        'Adapter-specific public contract',
        'Required',
        'Keeps application data and behavior in the host.'
      )
    ],
    slug: 'rating',
    summary: 'Named whole-number rating options with controlled values and read-only support.'
  },
  {
    accessibility: 'Named ancestor navigation with a noninteractive current destination.',
    category: 'Navigation',
    examples: {
      apple: 'LumenBreadcrumb("Path", items: items, onNavigate: navigate)',
      android: 'LumenBreadcrumb("Path", items, navigate)',
      'react-native': '<LumenBreadcrumb label="Path" items={items} onNavigate={navigate} />'
    },
    exports: { apple: 'LumenBreadcrumb', android: 'LumenBreadcrumb', 'react-native': 'LumenBreadcrumb' },
    guidance:
      'Named ancestor navigation with a noninteractive current destination. Hosts own application state and business actions.',
    name: 'Breadcrumb',
    properties: [
      property(
        'host content and state',
        'Adapter-specific public contract',
        'Required',
        'Keeps application data and behavior in the host.'
      )
    ],
    slug: 'breadcrumb',
    summary: 'Named ancestor navigation with a noninteractive current destination.'
  },
  {
    accessibility: 'Host-owned step progress with localized complete, current and upcoming states.',
    category: 'Feedback',
    examples: {
      apple: 'LumenStepper("Progress", steps: steps, currentStep: currentStep)',
      android: 'LumenStepper("Progress", steps, currentStep)',
      'react-native': '<LumenStepper label="Progress" steps={steps} currentStep={currentStep} />'
    },
    exports: { apple: 'LumenStepper', android: 'LumenStepper', 'react-native': 'LumenStepper' },
    guidance:
      'Host-owned step progress with localized complete, current and upcoming states. Hosts own application state and business actions.',
    name: 'Stepper',
    properties: [
      property(
        'host content and state',
        'Adapter-specific public contract',
        'Required',
        'Keeps application data and behavior in the host.'
      )
    ],
    slug: 'stepper',
    summary: 'Host-owned step progress with localized complete, current and upcoming states.'
  },
  {
    accessibility: 'Named chronological content retaining host controls and decorative connectors.',
    category: 'Data display',
    examples: {
      apple: 'LumenTimeline("Activity") { LumenTimelineItem { LumenText("Created") } }',
      android: 'LumenTimeline("Activity") { LumenTimelineItem { LumenText("Created") } }',
      'react-native':
        '<LumenTimeline label="Activity"><LumenTimelineItem><LumenText>Created</LumenText></LumenTimelineItem></LumenTimeline>'
    },
    exports: { apple: 'LumenTimeline', android: 'LumenTimeline', 'react-native': 'LumenTimeline' },
    guidance:
      'Named chronological content retaining host controls and decorative connectors. Hosts own application state and business actions.',
    name: 'Timeline',
    properties: [
      property(
        'host content and state',
        'Adapter-specific public contract',
        'Required',
        'Keeps application data and behavior in the host.'
      )
    ],
    slug: 'timeline',
    summary: 'Named chronological content retaining host controls and decorative connectors.'
  },
  {
    accessibility: 'Named command search, enabled highlight navigation and a usable close path.',
    category: 'Actions',
    examples: {
      apple: 'LumenCommand("Commands", groups: groups, open: $open, query: $query, activeId: $activeId, onSelect: run)',
      android:
        'LumenCommand("Commands", groups, open, onOpenChange, query, onQueryChange, activeId, onActiveIdChange, run)',
      'react-native':
        '<LumenCommand label="Commands" groups={groups} open={open} query={query} activeId={activeId} onOpenChange={setOpen} onQueryChange={setQuery} onActiveIdChange={setActiveId} onSelect={run} />'
    },
    exports: { apple: 'LumenCommand', android: 'LumenCommand', 'react-native': 'LumenCommand' },
    guidance:
      'Hosts own execution and modal presentation. Grouped literal search retains controlled query and highlight; disabled or stale commands cannot execute.',
    name: 'Command',
    properties: [
      property(
        'controlled state',
        'Stable records and host state',
        'Required',
        'Retains host values and emits intentional user changes.'
      )
    ],
    slug: 'command',
    summary: 'Named command search, enabled highlight navigation and a usable close path.'
  },
  {
    accessibility: 'Named hierarchical disclosures and labeled cells with inherited disabled state.',
    category: 'Data display',
    examples: {
      apple: 'LumenTreeGrid("Status", columns: columns, records: records, expandedIds: $expandedIds)',
      android: 'LumenTreeGrid("Status", columns, records, expandedIds, onExpandedChange)',
      'react-native':
        '<LumenTreeGrid label="Status" columns={columns} records={records} expandedIds={expandedIds} onExpandedChange={setExpandedIds} />'
    },
    exports: { apple: 'LumenTreeGrid', android: 'LumenTreeGrid', 'react-native': 'LumenTreeGrid' },
    guidance:
      'Hosts format cells and control expansion. Unknown and hidden expansion IDs are retained. Custom interactive cells must honor disabled/read-only context.',
    name: 'Tree grid',
    properties: [
      property(
        'controlled state',
        'Stable records and host state',
        'Required',
        'Retains host values and emits intentional user changes.'
      )
    ],
    slug: 'tree-grid',
    summary: 'Named hierarchical disclosures and labeled cells with inherited disabled state.'
  },
  {
    accessibility: 'Localized slide positions, named previous/next and selected indicators with native paging.',
    category: 'Data display',
    examples: {
      apple:
        'LumenCarousel("Project slides", slides: slides, index: $index) { slide, _ in LumenText(.verbatim(slide.label)) }',
      android: 'LumenCarousel("Project slides", slides, index, { index = it }) { slide, _ -> LumenText(slide.label) }',
      'react-native':
        '<LumenCarousel label="Project slides" slides={slides} index={index} onIndexChange={setIndex} renderSlide={slide => <LumenText>{slide.label}</LumenText>} />'
    },
    exports: { apple: 'LumenCarousel', android: 'LumenCarousel', 'react-native': 'LumenCarousel' },
    guidance:
      'Hosts own stable slide identities and rich content. Native paging requests bounded index changes; there is no autoplay or wrapping. Invalid host indices show recovery without rewriting state.',
    name: 'Carousel',
    properties: [
      property(
        'slides / index',
        'Stable LumenCarouselSlide records / controlled integer',
        'Required',
        'Controls the dataset and current visible page.'
      ),
      property(
        'height / disabled / status',
        'Numeric height / boolean / ready-loading-error',
        '200 / false / ready',
        'Bounds the viewport and guards native paging and result states.'
      )
    ],
    slug: 'carousel',
    summary: 'Page through controlled native slides with accessible navigation.'
  },
  {
    accessibility:
      'Localized selected/checked and disabled controls with guarded native actions and safe status presentation.',
    category: 'Forms',
    examples: {
      apple: 'LumenTransfer("Project access", items: items, value: $value)',
      android: 'LumenTransfer("Project access", items, value, { value = it })',
      'react-native': '<LumenTransfer label="Project access" items={items} value={value} onValueChange={setValue} />'
    },
    exports: { apple: 'LumenTransfer', android: 'LumenTransfer', 'react-native': 'LumenTransfer' },
    guidance:
      'The host controls membership and staged checks atomically. Moves preserve unknown and disabled IDs and clear only moved checks. The reference provides bidirectional selection and moves.',
    name: 'Transfer',
    properties: [
      property(
        'value',
        'LumenTransferValue',
        'Required controlled value',
        'Retains host state and emits intentional user changes.'
      )
    ],
    slug: 'transfer',
    summary: 'Select controlled native transfer values with stable identities.'
  },
  {
    accessibility:
      'Localized selected/checked and disabled controls with guarded native actions and safe status presentation.',
    category: 'Forms',
    examples: {
      apple: 'LumenTreeSelect("Destination", nodes: nodes, value: $value)',
      android: 'LumenTreeSelect("Destination", nodes, value, { value = it })',
      'react-native': '<LumenTreeSelect label="Destination" nodes={nodes} value={value} onValueChange={setValue} />'
    },
    exports: { apple: 'LumenTreeSelect', android: 'LumenTreeSelect', 'react-native': 'LumenTreeSelect' },
    guidance:
      'All hierarchy levels are selectable when enabled. The host retains unknown values; read-only permits browsing. Use the existing validated Tree graph and localize option paths.',
    name: 'Tree select',
    properties: [
      property(
        'value',
        'Nullable stable ID',
        'Required controlled value',
        'Retains host state and emits intentional user changes.'
      )
    ],
    slug: 'tree-select',
    summary: 'Select controlled native tree select values with stable identities.'
  },
  {
    accessibility: 'Localized channel and palette names, validation feedback and native disabled/read-only controls.',
    category: 'Forms',
    examples: {
      apple: 'LumenColorPicker("Accent color", value: $color)',
      android: 'LumenColorPicker("Accent color", color, { color = it })',
      'react-native': '<LumenColorPicker label="Accent color" value={color} onValueChange={setColor} />'
    },
    exports: { apple: 'LumenColorPicker', android: 'LumenColorPicker', 'react-native': 'LumenColorPicker' },
    guidance:
      'Use bounded hex or rgba values; unsupported CSS strings remain visible as invalid drafts. Hosts own the value and optional named palette. Enable alpha explicitly; latent hue survives black or gray channel edits.',
    name: 'Color picker',
    properties: [
      property(
        'value / onValueChange',
        'Controlled color text / native binding or callback',
        'Required',
        'Requests canonical color changes without replacing invalid host input.'
      ),
      property(
        'allowAlpha / palette / labels',
        'Boolean / named swatches / localized labels',
        'false / empty / English',
        'Controls opacity support and accessible channel names.'
      )
    ],
    slug: 'color-picker',
    summary: 'Edit controlled native colors with validated text, channels and optional alpha.'
  },
  {
    accessibility: 'Localized event day/time names, collision-safe native targets and accessible move controls.',
    category: 'Data display',
    examples: {
      apple:
        'LumenSchedule("Project schedule", selectedDay: $day, events: events, now: LumenScheduleNow(day: day, minute: 630, label: "Now · 10:30"))',
      android:
        'LumenSchedule("Project schedule", day, { day = it }, events, now = LumenScheduleNow(day, 630, "Now · 10:30"))',
      'react-native':
        '<LumenSchedule label="Project schedule" selectedDay={day} onSelectedDayChange={setDay} events={events} now={{ day, minute: 630, label: "Now · 10:30" }} />'
    },
    exports: { apple: 'LumenSchedule', android: 'LumenSchedule', 'react-native': 'LumenSchedule' },
    guidance:
      'Hosts own civil-day conversion and rescheduling. Timed overlaps occupy lanes with minimum touch rectangles; dense days scroll horizontally. Accessible move requests are available; pointer drag rescheduling is absent.',
    name: 'Schedule',
    properties: [
      property(
        'now',
        { android: 'LumenScheduleNow?', apple: 'LumenScheduleNow?', 'react-native': '{ day; minute; label }' },
        'Absent',
        'Draws a labeled current-time marker only in its visible day/time window. The host owns timezone conversion and clock updates.'
      ),
      property(
        'selectedDay / events',
        'Controlled civil day / LumenAgendaEvent records',
        'Required',
        'Controls the first day and host event dataset.'
      ),
      property(
        'dayCount / startHour / endHour',
        'Bounded integers',
        '7 / 8 / 18',
        'Sets a one-to-seven-day civil wall-clock window.'
      ),
      property(
        'onEventPress / onEventMove',
        'Optional callbacks',
        'Static presentation',
        'Requests host detail or rescheduling actions without dataset mutation.'
      )
    ],
    slug: 'schedule',
    summary: 'Present timed native day columns with all-day bands and overlap lanes.'
  },
  {
    accessibility:
      'Localized labels, native controls, selected or disabled state and safe loading/error/empty presentation.',
    category: 'Forms',
    examples: {
      apple: 'LumenCalendar("Project calendar", visibleMonth: $month, selectedDay: $day)',
      android:
        'LumenCalendar("Project calendar", month, { month = it }, selectedDay = day, onSelectedDayChange = { day = it })',
      'react-native':
        '<LumenCalendar label="Project calendar" visibleMonth={month} onVisibleMonthChange={setMonth} selectedDay={day} onSelectedDayChange={setDay} />'
    },
    exports: { apple: 'LumenCalendar', android: 'LumenCalendar', 'react-native': 'LumenCalendar' },
    guidance:
      'Hosts control visibleMonth and selectedDay. Civil date models avoid guessed timezone conversion; localize every date formatter.',
    name: 'Calendar',
    properties: [
      property(
        'visibleMonth / selectedDay',
        'Controlled civil day / optional civil day',
        'Required',
        'Retains host ownership of stable values and callbacks.'
      )
    ],
    slug: 'calendar',
    summary: 'Select bounded Gregorian civil dates in a controlled month grid.'
  },
  {
    accessibility:
      'Localized labels, native controls, selected or disabled state and safe loading/error/empty presentation.',
    category: 'Data display',
    examples: {
      apple: 'LumenAgenda("Project agenda", selectedDay: $day, events: events)',
      android: 'LumenAgenda("Project agenda", day, { day = it }, events)',
      'react-native':
        '<LumenAgenda label="Project agenda" selectedDay={day} onSelectedDayChange={setDay} events={events} />'
    },
    exports: { apple: 'LumenAgenda', android: 'LumenAgenda', 'react-native': 'LumenAgenda' },
    guidance:
      'Hosts control the first selectedDay, event dataset and timezone conversion. Timed interval ends are exclusive; all-day civil endpoints are inclusive.',
    name: 'Agenda',
    properties: [
      property(
        'selectedDay / events',
        'Controlled civil day / LumenAgendaEvent records',
        'Required',
        'Retains host ownership of stable values and callbacks.'
      )
    ],
    slug: 'agenda',
    summary: 'Present chronological timed and all-day events under civil-day headings.'
  },
  {
    accessibility:
      'Localized labels, native controls, selected or disabled state and safe loading/error/empty presentation.',
    category: 'Data display',
    examples: {
      apple: `import LumenUI
import SwiftUI

struct ProjectBoardExample: View {
    @State private var columns = [
        LumenKanbanColumnData(id: "todo", label: "To do", cards: [
            LumenKanbanCard(id: "design", label: "Review design", meta: "Sofia · Due Friday")
        ]),
        LumenKanbanColumnData(id: "done", label: "Done", cards: [])
    ]

    var body: some View {
        LumenKanbanBoard("Project board", columns: $columns)
    }
}`,
      android: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectBoardExample() {
    var columns by remember {
        mutableStateOf(listOf(
            LumenKanbanColumnData(id = "todo", label = "To do", cards = listOf(
                LumenKanbanCard(id = "design", label = "Review design", meta = "Sofia · Due Friday")
            )),
            LumenKanbanColumnData(id = "done", label = "Done", cards = emptyList())
        ))
    }
    LumenKanbanBoard("Project board", columns, { columns = it })
}`,
      'react-native': `import { useState } from 'react'
import { LumenKanbanBoard, type LumenKanbanColumnData } from '@santi020k/lumen-react-native'

export function ProjectBoardExample() {
  const [columns, setColumns] = useState<readonly LumenKanbanColumnData[]>([
    { id: 'todo', label: 'To do', cards: [
      { id: 'design', label: 'Review design', meta: 'Sofia · Due Friday' }
    ] },
    { id: 'done', label: 'Done', cards: [] }
  ])
  return <LumenKanbanBoard label="Project board" columns={columns} onColumnsChange={setColumns} />
}`
    },
    exports: { apple: 'LumenKanbanBoard', android: 'LumenKanbanBoard', 'react-native': 'LumenKanbanBoard' },
    guidance:
      'Hosts own immutable columns and persistence. Invalid IDs and full targets reject moves. Accessible move controls reach columns outside the viewport; drag auto-scrolling is unavailable.',
    name: 'Kanban board',
    properties: [
      property(
        'onMove',
        'Optional LumenKanbanMoveDetail callback',
        'Absent',
        'Reports the card, source/target column IDs and zero-based indices after an accepted local move. Persistence remains application-owned.'
      ),
      property(
        'card.meta',
        'Optional localized string',
        'Absent',
        'Adds a secondary card metadata line without changing card movement or persistence.'
      ),
      property(
        'columns',
        'Controlled LumenKanbanColumnData records',
        'Required',
        'Retains host ownership of stable values and callbacks.'
      )
    ],
    slug: 'kanban-board',
    summary: 'Move controlled cards between capacity-limited native board columns.'
  },
  {
    accessibility:
      'Localized labels, native controls, selected or disabled state and safe loading/error/empty presentation.',
    category: 'Data display',
    examples: {
      apple: `import LumenUI
import SwiftUI

struct ProjectColumnExample: View {
    @State private var column = LumenKanbanColumnData(id: "todo", label: "To do", cards: [
        LumenKanbanCard(id: "design", label: "Review design", meta: "Sofia · Due Friday")
    ])

    var body: some View {
        LumenKanbanColumn(column: $column)
    }
}`,
      android: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectColumnExample() {
    var column by remember {
        mutableStateOf(LumenKanbanColumnData(id = "todo", label = "To do", cards = listOf(
            LumenKanbanCard(id = "design", label = "Review design", meta = "Sofia · Due Friday")
        )))
    }
    LumenKanbanColumn(column, { column = it })
}`,
      'react-native': `import { useState } from 'react'
import { LumenKanbanColumn, type LumenKanbanColumnData } from '@santi020k/lumen-react-native'

export function ProjectColumnExample() {
  const [column, setColumn] = useState<LumenKanbanColumnData>({
    id: 'todo', label: 'To do', cards: [
      { id: 'design', label: 'Review design', meta: 'Sofia · Due Friday' }
    ]
  })
  return <LumenKanbanColumn column={column} onColumnChange={setColumn} />
}`
    },
    exports: { apple: 'LumenKanbanColumn', android: 'LumenKanbanColumn', 'react-native': 'LumenKanbanColumn' },
    guidance:
      'Use stable card identities and capacity. Native dragging and localized reorder actions request host state changes. Read-only blocks mutations while allowing details.',
    name: 'Kanban column',
    properties: [
      property(
        'onMove',
        'Optional LumenKanbanMoveDetail callback',
        'Absent',
        'Reports the card, source/target column IDs and zero-based indices after an accepted local move. Persistence remains application-owned.'
      ),
      property(
        'card.meta',
        'Optional localized string',
        'Absent',
        'Adds a secondary card metadata line without changing card movement or persistence.'
      ),
      property(
        'column',
        'Controlled LumenKanbanColumnData',
        'Required',
        'Retains host ownership of stable values and callbacks.'
      )
    ],
    slug: 'kanban-column',
    summary: 'Reorder rich native cards within a controlled standalone column.'
  },
  {
    accessibility: 'Named image value, visible caption and localized error recovery with scanner-safe contrast.',
    category: 'Data display',
    examples: {
      apple: 'LumenQRCode("Project link", value: "https://lumen.santi020k.com")',
      android: `// Requires com.santi020k:lumen-compose-qr.
LumenQRCode(value = "https://lumen.santi020k.com", label = "Project link")`,
      'react-native': '<LumenQRCode label="Project link" value="https://lumen.santi020k.com" />'
    },
    exports: { android: 'LumenQRCode', apple: 'LumenQRCode', 'react-native': 'LumenQRCode' },
    guidance:
      'Encoding stays offline. Keep the four-module quiet zone and high contrast; hosts own navigation and scanning. Capacity errors retain the input value. See the native QRCode contract for correction levels and matrix APIs.',
    name: 'QR code',
    properties: [
      property('label / value', 'String / string', 'Required', 'Names and controls the locally encoded value.'),
      property(
        'size / quietZone',
        'Numeric size / integer modules',
        '160 / 4',
        'Keeps a bounded image size and standards-compatible border.'
      ),
      property(
        'correction / errorLabel / showValue',
        'Platform correction enum / text / boolean',
        'M / English error / true',
        'Controls error correction and accessible recovery.'
      )
    ],
    platformProperties: {
      'react-native': [
        property(
          'shape',
          'square · rounded · dots · fluid · bars · leaf',
          'square',
          'Draws each data module in the chosen shape.'
        ),
        property(
          'corners',
          'square · rounded · circle · leaf',
          'Matches shape',
          'Styles the position and alignment markers.'
        ),
        property(
          'color / cornerColor / background',
          'Hex colors',
          'Black on white',
          'Sets module, marker and background colors with a contrast fallback.'
        ),
        property(
          'gradient / gradientColor',
          'linear · radial / hex color',
          'linear / undefined',
          'Blends the module color into the second color when supplied.'
        ),
        property(
          'logo / logoSize',
          'Image source, URL or React element / number',
          'undefined / 0.2',
          'Reserves the center for a logo and raises correction to H. The logo spans 10% to 22% of the code.'
        )
      ]
    },
    slug: 'qr-code',
    summary: 'Render accessible offline QR codes from controlled Unicode values.'
  },
  {
    accessibility: 'Localized disclosure and depth with native selection controls and inherited disabled state.',
    category: 'Data display',
    examples: {
      apple: 'LumenTree("Files", nodes: nodes, expandedIds: $expanded, selectedIds: $selected)',
      android:
        'LumenTree("Files", nodes, expanded, { expanded = it }, selectedIds = selected, onSelectionChange = { selected = it })',
      'react-native':
        '<LumenTree label="Files" nodes={nodes} expandedIds={expanded} onExpandedChange={setExpanded} selectedIds={selected} onSelectionChange={setSelected} />'
    },
    exports: { android: 'LumenTree', apple: 'LumenTree', 'react-native': 'LumenTree' },
    guidance:
      'Use stable flat graph identities. Invalid graphs fail closed; state edits retain unknown host IDs. Read-only selection still permits disclosure. Localize depth and disclosure formatters.',
    name: 'Tree',
    properties: [
      property(
        'nodes',
        'LumenTreeNode records',
        'Required',
        'Defines stable identity, parent, label and disabled/selectable state.'
      ),
      property(
        'expandedIds / selectedIds',
        'Controlled sets',
        'Required expansion / optional selection',
        'Preserves host state through hidden and unavailable nodes.'
      ),
      property(
        'loading / error / readOnly',
        'Platform state values',
        'Ready / no error / editable',
        'Hides stale controls during result states and guards mutations.'
      )
    ],
    slug: 'tree',
    summary: 'Browse hierarchical records with controlled disclosure and selection.'
  },
  {
    accessibility: 'Localized branch and back navigation with controlled leaf selection and safe status states.',
    category: 'Forms',
    examples: {
      apple: 'LumenCascader("Destination", nodes: nodes, selectedPath: $path)',
      android: 'LumenCascader("Destination", nodes, path, { path = it })',
      'react-native':
        '<LumenCascader label="Destination" nodes={nodes} selectedPath={path} onSelectionChange={setPath} />'
    },
    exports: { android: 'LumenCascader', apple: 'LumenCascader', 'react-native': 'LumenCascader' },
    guidance:
      'Branches browse and enabled selectable leaves emit full canonical paths. Retain unknown paths until the host replaces them. Read-only selection permits browsing; app routing stays in the host.',
    name: 'Cascader',
    properties: [
      property(
        'nodes / selectedPath',
        'LumenTreeNode records / controlled ordered IDs',
        'Required',
        'Controls a canonical path over the validated shared tree model.'
      ),
      property(
        'readOnly / loading / error',
        'Platform state values',
        'Editable / ready / no error',
        'Guards selection and hides stale result controls.'
      ),
      property(
        'backLabel / formatDisclosure',
        'Localized text / formatter',
        'English defaults',
        'Names native drill-down navigation.'
      )
    ],
    slug: 'cascader',
    summary: 'Select a stable leaf path through native branch drill-down.'
  }
]

const aiDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'Content stays in reading order; nested links and actions remain reachable.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ConversationExample() {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenMessage(avatar = { LumenAvatar(fallback = "AI", size = LumenAvatarSize.Sm) }) {
            Text("Hi! I can summarize documents and draft replies.")
        }
        LumenMessage(from = LumenMessageSender.User) {
            Text("Summarize the release notes in two sentences.")
        }
    }
}`,
          description:
            'One chat bubble, muted for the assistant on the leading edge and brand-tinted for the person on the trailing edge, with an optional avatar on the outer side.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ConversationExample: View {
    var body: some View {
        VStack(spacing: 12) {
            LumenMessage("Can you summarize the release?", from: .user)
            LumenMessage(from: .assistant) {
                Text("Lumen 6 adds AI surfaces and native parity.")
            } avatar: {
                LumenAvatar(fallback: "AI", size: .sm)
            }
        }
    }
}`,
          description: 'One chat message row aligned to its sender, with an optional avatar on the outer side.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenAvatar, LumenMessage } from '@santi020k/lumen-react-native'
import { View } from 'react-native'

export function Conversation() {
  return (
    <View style={{ gap: 12 }}>
      <LumenMessage avatar={<LumenAvatar fallback="AI" size="sm" />}>
        Hi! I can help you plan the launch checklist.
      </LumenMessage>
      <LumenMessage from="user">Start with the release notes, then the migration guide.</LumenMessage>
    </View>
  )
}`,
          description:
            'A short exchange where the assistant bubble carries an avatar and the user bubble sits at the trailing edge.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenMessage', apple: 'LumenMessage', 'react-native': 'LumenMessage' },
    guidance:
      'Assistant messages sit on surface-muted at the leading edge; user messages sit on brand-soft at the trailing edge. Pass an avatar for multi-person threads.',
    name: 'Message',
    slug: 'message',
    summary: 'Show one assistant or user chat message aligned to its sender.',
    properties: [
      property(
        'from / avatar',
        'sender / optional leading content',
        'assistant / none',
        'Assistant messages sit on surface-muted at the leading edge; user messages sit on brand-soft at the trailing edge.'
      )
    ]
  },
  {
    accessibility: 'Announces the status label once per change; streamed text never announces.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun StreamedAnswerExample(answer: String, streaming: Boolean) {
    var feedback by remember { mutableStateOf<LumenMessageFeedback?>(null) }

    LumenStreamMessage(
        statusLabel = if (streaming) "Writing…" else "Answered in 4 seconds",
        status = if (streaming) LumenStreamStatus.Streaming else LumenStreamStatus.Complete,
        actions = {
            LumenMessageActions(
                messageId = "answer-1",
                copyValue = answer,
                feedback = feedback,
                onFeedback = { _, next -> feedback = next },
                enabled = !streaming
            )
        },
        sources = { LumenSourceCitation("Lumen docs", "https://lumen.santi020k.com/docs") }
    ) {
        Text(answer)
    }
}`,
          description:
            'An assistant reply without a bubble, followed by a status line that announces changes politely, optional actions, and optional sources.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ReplyExample: View {
    let text: String
    let isStreaming: Bool

    var body: some View {
        LumenStreamMessage(status: isStreaming ? .streaming : .complete,
                           statusLabel: isStreaming ? "Writing a response…" : "Response complete") {
            Text(verbatim: text)
        } sources: {
            LumenSourceCitation("Release notes", href: "https://lumen.santi020k.com/docs")
        }
    }
}`,
          description: 'An assistant reply without a bubble, with a polite status line, optional actions and sources.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import * as Clipboard from 'expo-clipboard'
import {
  LumenMessageActions,
  LumenSourceCitation,
  LumenStreamMessage,
  type LumenStreamStatus
} from '@santi020k/lumen-react-native'
import { View } from 'react-native'

export function AssistantReply({ status, text }: { status: LumenStreamStatus; text: string }) {
  return (
    <LumenStreamMessage
      actions={
        <LumenMessageActions copyValue={text} messageId="answer-1" onCopy={({ value }) => Clipboard.setStringAsync(value)} />
      }
      sources={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <LumenSourceCitation href="https://lumen.santi020k.com/docs" label="Lumen docs" />
        </View>
      }
      status={status}
      statusLabel={status === 'streaming' ? 'Writing…' : 'Done'}
    >
      {text}
    </LumenStreamMessage>
  )
}`,
          description: 'A reply with its stream status, copy and rating actions, and a source chip.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenStreamMessage', apple: 'LumenStreamMessage', 'react-native': 'LumenStreamMessage' },
    guidance:
      'Update statusLabel with the status, such as "Writing…" then "Done". Put message actions in actions and source citations in sources.',
    name: 'Stream message',
    slug: 'stream-message',
    summary: 'Show an assistant reply with one concise status announcement.',
    properties: [
      property(
        'status / statusLabel / label',
        'stream status / announced text / accessible name',
        'idle / required / Assistant',
        'Update statusLabel with the status, such as "Writing…" then "Done".'
      )
    ]
  },
  {
    accessibility: 'Visible label, named send and stop buttons, busy while pending.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun AskExample(send: (String) -> Unit, cancel: () -> Unit) {
    var prompt by remember { mutableStateOf("") }
    var pending by remember { mutableStateOf(false) }

    LumenPromptComposer(
        value = prompt,
        onValueChange = { prompt = it },
        onSubmit = { text -> send(text); prompt = ""; pending = true },
        label = "Ask Lumen",
        pending = pending,
        onStop = { cancel(); pending = false },
        actions = {
            LumenIconButton(
                name = LumenIcons.Paperclip,
                contentDescription = "Attach a file",
                onClick = {},
                size = LumenControlSize.Sm
            )
        }
    )
}`,
          description:
            'A controlled multiline prompt field with send and stop inside its frame; the host clears the text after `onSubmit` receives the trimmed prompt.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ComposerExample: View {
    @State private var draft = ""
    @State private var pending = false

    var body: some View {
        LumenPromptComposer(text: $draft, pending: pending, submitOnEnter: true, onSubmit: { prompt in
            print("Send", prompt)
            draft = ""
            pending = true
        }, onStop: {
            pending = false
        })
    }
}`,
          description: 'A labelled chat prompt field with send and stop actions, controlled through a text binding.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenPromptComposer } from '@santi020k/lumen-react-native'

export function ChatInput({ onSend }: { onSend: (prompt: string) => Promise<void> }) {
  const [value, setValue] = useState('')
  const [pending, setPending] = useState(false)

  return (
    <LumenPromptComposer
      onStop={() => setPending(false)}
      onSubmit={text => {
        setValue('')
        setPending(true)
        onSend(text).finally(() => setPending(false))
      }}
      onValueChange={setValue}
      pending={pending}
      placeholder="Ask anything"
      submitOnEnter
      value={value}
    />
  )
}`,
          description:
            'A controlled composer that hands the trimmed prompt to the host, shows Stop while the answer is pending, and submits on Return.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenPromptComposer', apple: 'LumenPromptComposer', 'react-native': 'LumenPromptComposer' },
    guidance:
      'The host owns the text and clears it after submit. Send is disabled until the trimmed prompt fits maxLength; Stop appears only while pending.',
    name: 'Prompt composer',
    slug: 'prompt-composer',
    summary: 'Collect a prompt with send and stop actions.',
    properties: [
      property(
        'value / maxLength / pending',
        'controlled text / character limit / show stop',
        'required / 4000 / false',
        'The host owns the text and clears it after submit.'
      )
    ]
  },
  {
    accessibility: 'Header button with expanded state; reasoning text is never a live region.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.material3.Text
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ReasoningExample(thinking: Boolean) {
    LumenReasoning(
        label = if (thinking) "Thinking…" else "Thought for 12 seconds",
        status = if (thinking) LumenStreamStatus.Streaming else LumenStreamStatus.Complete
    ) {
        Text("The person wants a short summary, so I'll lead with the new components.")
    }
}`,
          description:
            "A disclosure for the model's reasoning that opens while streaming, closes once when streaming ends, and leaves the person's own choice alone.",
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ReasoningExample: View {
    let isThinking: Bool

    var body: some View {
        LumenReasoning(isThinking ? "Thinking…" : "Thought for 12 seconds",
                       status: isThinking ? .streaming : .complete) {
            Text("Checked each platform adapter before answering.")
        }
    }
}`,
          description: 'A disclosure for model reasoning that opens while streaming and closes once when it finishes.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenReasoning, type LumenStreamStatus } from '@santi020k/lumen-react-native'

export function ModelThoughts({ status, seconds, text }: { status: LumenStreamStatus; seconds: number; text: string }) {
  return (
    <LumenReasoning label={status === 'streaming' ? 'Thinking…' : \`Thought for \${seconds} seconds\`} status={status}>
      {text}
    </LumenReasoning>
  )
}`,
          description:
            'Reasoning that opens while the model thinks and closes once the answer starts, unless the person toggled it.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenReasoning', apple: 'LumenReasoning', 'react-native': 'LumenReasoning' },
    guidance:
      "Set status to streaming while reasoning arrives and complete once the answer starts. A person's toggle always wins.",
    name: 'Reasoning',
    slug: 'reasoning',
    summary: 'Disclose model reasoning above the answer.',
    properties: [
      property(
        'label / status / collapseOnComplete',
        'header text / stream status / close after streaming',
        'required / complete / true',
        'Set status to streaming while reasoning arrives and complete once the answer starts.'
      )
    ]
  },
  {
    accessibility: 'Named group; rating buttons expose selected state; copy results announce politely.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun AnswerActionsExample(answer: String, regenerate: (String) -> Unit) {
    var feedback by remember { mutableStateOf<LumenMessageFeedback?>(null) }

    LumenMessageActions(
        messageId = "answer-1",
        copyValue = answer,
        retry = true,
        onRetry = regenerate,
        feedback = feedback,
        onFeedback = { _, next -> feedback = next }
    )
}`,
          description:
            'Copy, retry, and a good or bad rating under an assistant reply; pressing the current rating clears it.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct AnswerActionsExample: View {
    @State private var rating: LumenMessageFeedback?

    var body: some View {
        LumenMessageActions(messageId: "answer-1", copyValue: "Install the package first.", retry: true,
                            onRetry: { id in print("Retry", id) }, feedback: $rating,
                            onFeedback: { id, value in print(id, value?.rawValue ?? "cleared") })
    }
}`,
          description: 'Copy, retry and a good or bad rating under an assistant answer.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { LumenMessageActions, type LumenMessageFeedback } from '@santi020k/lumen-react-native'

export function AnswerActions({ id, text, onRetry }: { id: string; text: string; onRetry: (id: string) => void }) {
  const [feedback, setFeedback] = useState<LumenMessageFeedback | null>(null)

  return (
    <LumenMessageActions
      copyValue={text}
      feedback={feedback}
      messageId={id}
      onCopy={({ value }) => Clipboard.setStringAsync(value)}
      onFeedback={(_, value) => setFeedback(value)}
      onRetry={onRetry}
      retry
    />
  )
}`,
          description: 'Copy through `expo-clipboard`, retry, and the good/bad rating pair under an answer.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenMessageActions', apple: 'LumenMessageActions', 'react-native': 'LumenMessageActions' },
    guidance: 'Pass disabled while streaming; Copy stays available. Retry and rating only report intent.',
    name: 'Message actions',
    slug: 'message-actions',
    summary: 'Copy, retry, and rate one message.',
    properties: [
      property(
        'messageId / retry / showFeedback',
        'owning message / show retry / show rating',
        'required / false / true',
        'Pass disabled while streaming; Copy stays available.'
      )
    ]
  },
  {
    accessibility: 'Named group of buttons; renders nothing without suggestions.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun StarterPromptsExample(onPrompt: (String) -> Unit) {
    LumenPromptSuggestions(
        suggestions = listOf(
            LumenPromptSuggestion("Summarize this page"),
            LumenPromptSuggestion("Draft a reply", "Draft a short, friendly reply to this message.")
        ),
        onSuggestionSelect = onPrompt
    )
}`,
          description:
            'Starter prompts as wrapping pills; selecting one hands its value to the host so it can fill or send the composer.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct SuggestionsExample: View {
    @State private var draft = ""

    var body: some View {
        LumenPromptSuggestions([
            LumenPromptSuggestion("Summarize this thread"),
            LumenPromptSuggestion("Translate", value: "Translate the last answer to Spanish")
        ]) { prompt in
            draft = prompt
        }
    }
}`,
          description: 'Starter prompts as wrapping pill buttons; choosing one hands its value to the host.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenPromptComposer, LumenPromptSuggestions } from '@santi020k/lumen-react-native'
import { View } from 'react-native'

export function EmptyChat({ onSend }: { onSend: (prompt: string) => void }) {
  const [value, setValue] = useState('')

  return (
    <View style={{ gap: 16 }}>
      <LumenPromptSuggestions
        onSuggestionSelect={setValue}
        suggestions={[
          { label: 'Summarize this thread' },
          { label: 'Draft a reply', value: 'Draft a friendly reply that confirms Thursday' }
        ]}
      />
      <LumenPromptComposer onSubmit={onSend} onValueChange={setValue} value={value} />
    </View>
  )
}`,
          description: "Starter prompts that fill the host's composer when chosen.",
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: {
      android: 'LumenPromptSuggestions',
      apple: 'LumenPromptSuggestions',
      'react-native': 'LumenPromptSuggestions'
    },
    guidance: 'Fill your composer with the chosen value so people can edit before sending.',
    name: 'Prompt suggestions',
    slug: 'prompt-suggestions',
    summary: 'Offer starter prompts for an empty conversation.',
    properties: [
      property(
        'suggestions / label / disabled',
        'label and optional value / group name / disable all',
        'required / Suggested prompts / false',
        'Fill your composer with the chosen value so people can edit before sending.'
      )
    ]
  },
  {
    accessibility: 'Summary button with expanded state; status label announced politely.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.material3.Text
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SearchToolExample(running: Boolean) {
    LumenToolActivity(
        label = "Search the documentation",
        statusLabel = if (running) "Searching 3 sources…" else "Found 3 results",
        status = if (running) LumenToolStatus.Running else LumenToolStatus.Success
    ) {
        Text("Query: \\"prompt composer accessibility\\"")
    }
}`,
          description:
            'A framed, collapsed-by-default record of one tool call whose body shows the politely announced status label and details.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ToolActivityExample: View {
    let isRunning: Bool

    var body: some View {
        LumenToolActivity("Search documentation", status: isRunning ? .running : .success,
                          statusLabel: isRunning ? "Searching…" : "Found 3 pages") {
            Text("Query: prompt composer keyboard")
        }
    }
}`,
          description: 'A collapsible record of one tool call whose status text is announced politely when it changes.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenToolActivity, type LumenToolStatus } from '@santi020k/lumen-react-native'

export function SearchStep({ status, found }: { status: LumenToolStatus; found: number }) {
  return (
    <LumenToolActivity
      label="Search the web"
      status={status}
      statusLabel={status === 'running' ? 'Searching…' : \`Found \${found} sources\`}
    >
      lumen.santi020k.com, reactnative.dev and developer.apple.com
    </LumenToolActivity>
  )
}`,
          description: 'A running web search shown as a collapsible card with its live status.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenToolActivity', apple: 'LumenToolActivity', 'react-native': 'LumenToolActivity' },
    guidance:
      'The host runs the tool and updates status and statusLabel. Keep it collapsed unless the result needs attention.',
    name: 'Tool activity',
    slug: 'tool-activity',
    summary: 'Disclose tool status and results.',
    properties: [
      property(
        'label / status / statusLabel',
        'summary / tool status / status text',
        'required / queued / required',
        'The host runs the tool and updates status and statusLabel.'
      )
    ]
  },
  {
    accessibility: 'Card named by its label; decision status announced politely.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.material3.Text
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun DeleteApprovalExample(deleteProjects: () -> Unit) {
    var status by remember { mutableStateOf(LumenApprovalStatus.Pending) }

    LumenApprovalCard(
        label = "Delete 3 archived projects?",
        requestId = "request-42",
        statusLabel = when (status) {
            LumenApprovalStatus.Pending -> "Waiting for your decision"
            LumenApprovalStatus.Approved -> "Approved"
            LumenApprovalStatus.Rejected -> "Rejected. Nothing was deleted."
        },
        status = status,
        onResponse = { _, response ->
            if (response == LumenApprovalResponse.Approve) {
                deleteProjects()
                status = LumenApprovalStatus.Approved
            } else {
                status = LumenApprovalStatus.Rejected
            }
        }
    ) {
        Text("The assistant wants to permanently delete Atlas, Beacon, and Comet.")
    }
}`,
          description:
            'A card asking for a decision whose approve and reject buttons answer only a pending request with an ID; the host authorizes the action and updates the status.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct DeployApprovalExample: View {
    @State private var status = LumenApprovalStatus.pending

    var body: some View {
        LumenApprovalCard("Deploy release 6.0.0", requestId: "deploy-6-0-0", status: status,
                          statusLabel: status == .pending ? "Waiting for your decision" : "Decision recorded",
                          onResponse: { _, response in
                              status = response == .approve ? .approved : .rejected
                          }) {
            Text("The assistant wants to publish the docs preview.")
        }
    }
}`,
          description: 'A card that asks a person to approve or reject an action the host then authorizes.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenApprovalCard, type LumenApprovalStatus } from '@santi020k/lumen-react-native'

export function SendReportApproval() {
  const [status, setStatus] = useState<LumenApprovalStatus>('pending')

  return (
    <LumenApprovalCard
      label="Send the weekly report?"
      onResponse={(_, response) => setStatus(response === 'approve' ? 'approved' : 'rejected')}
      requestId="request-1"
      status={status}
      statusLabel={status === 'pending' ? 'Waiting for your approval' : \`Request \${status}\`}
    >
      The agent will email the report to 4 people on the launch team.
    </LumenApprovalCard>
  )
}`,
          description: 'Ask before the agent sends an email; the host updates the status after deciding.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenApprovalCard', apple: 'LumenApprovalCard', 'react-native': 'LumenApprovalCard' },
    guidance: 'The host authorizes and runs the operation, then updates status. Both buttons disable once decided.',
    name: 'Approval card',
    slug: 'approval-card',
    summary: 'Ask for an approve or reject decision on an application-owned request.',
    properties: [
      property(
        'requestId / status / onResponse',
        'request identity / decision / response callback',
        'required / pending / required',
        'The host authorizes and runs the operation, then updates status.'
      )
    ]
  },
  {
    accessibility: 'Link role only for safe http and https URLs.',
    category: 'AI',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SourcesExample() {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenSourceCitation("Lumen docs", "https://lumen.santi020k.com/docs")
        LumenSourceCitation("Offline source", null)
    }
}`,
          description:
            'A compact source chip that opens only safe absolute http or https URLs and otherwise renders as inert text.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct SourcesExample: View {
    var body: some View {
        HStack(spacing: 8) {
            LumenSourceCitation("Lumen docs", href: "https://lumen.santi020k.com/docs")
            LumenSourceCitation("Internal note", href: nil)
        }
    }
}`,
          description: 'A compact source chip that links only to safe web destinations and stays inert otherwise.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenSourceCitation } from '@santi020k/lumen-react-native'
import { View } from 'react-native'

export function Sources() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <LumenSourceCitation href="https://lumen.santi020k.com/docs" label="Lumen docs" />
      <LumenSourceCitation href="https://reactnative.dev/docs/accessibility" label="React Native" />
      <LumenSourceCitation href="/notes/launch" label="Local notes" />
    </View>
  )
}`,
          description: 'Source chips under an answer; the local path stays an inert chip.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenSourceCitation', apple: 'LumenSourceCitation', 'react-native': 'LumenSourceCitation' },
    guidance: 'Unsafe or relative links render inert text. Route in-app links yourself.',
    name: 'Source citation',
    slug: 'source-citation',
    summary: 'Link a named source under an answer.',
    properties: [
      property(
        'label / href',
        'source name / absolute URL',
        'required / required',
        'Unsafe or relative links render inert text.'
      )
    ]
  }
]

const everydayDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'Each header is a button with expanded state; collapsed content is hidden.',
    category: 'Layout',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun AccountAccordion() {
    var expanded by remember { mutableStateOf(setOf("account")) }
    LumenAccordion(
        items = listOf(
            LumenAccordionItem("account", "Account details", "Your workspace profile"),
            LumenAccordionItem("billing", "Billing and invoices"),
            LumenAccordionItem("locked", "Managed by your organization", disabled = true)
        ),
        expanded = expanded,
        onExpandedChange = { expanded = it },
        type = LumenAccordionType.Single
    ) { item ->
        LumenText(
            if (item.value == "account") "Update your display name and contact preferences in Settings."
            else "Your next invoice is available at the start of each month."
        )
    }
}`,
          description:
            'A single-open accordion that keeps one section expanded, with a disabled section the organization manages.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct AccordionExample: View {
    @State private var expanded: Set<String> = ["platforms"]

    private let items: [LumenAccordionItem] = [
        .init(id: "platforms", title: "Where can I use Lumen?"),
        .init(id: "themes", title: "Can I customize the theme?"),
        .init(id: "archive", title: "Archived guidance", isDisabled: true)
    ]

    var body: some View {
        LumenAccordion(items: items, expanded: $expanded, mode: .single) { item in
            LumenText(.verbatim(item.id == "platforms"
                ? "Use the same component vocabulary on web, iPhone, iPad and Mac."
                : "Adjust the semantic tokens to match your product."))
        }
    }
}`,
          description:
            'A single-expansion FAQ accordion with one disabled section, controlled through a bound set of expanded IDs.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenAccordion } from '@santi020k/lumen-react-native'
import { useState } from 'react'

const answers: Record<string, string> = {
  shipping: 'Orders arrive within three business days.',
  returns: 'Return an unused item within 30 days for a full refund.',
  warranty: 'Every device includes a two-year limited warranty.'
}

export function OrderFaq() {
  const [open, setOpen] = useState<string[]>(['shipping'])

  return (
    <LumenAccordion
      type="single"
      value={open}
      onValueChange={setOpen}
      items={[
        { value: 'shipping', title: 'Shipping', description: 'When your order arrives' },
        { value: 'returns', title: 'Returns' },
        { value: 'warranty', title: 'Warranty' }
      ]}
      renderContent={item => answers[item.value]}
    />
  )
}`,
          description: 'A controlled single-mode FAQ accordion that keeps one answer open at a time.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenAccordion', apple: 'LumenAccordion', 'react-native': 'LumenAccordion' },
    guidance: 'Use single mode for one open section at a time. Keep titles short and put detail in the body.',
    name: 'Accordion',
    slug: 'accordion',
    summary: 'Stack disclosure sections with single or multiple expansion.',
    properties: [
      property(
        {
          android: 'items / type / variant',
          apple: 'items / mode / variant',
          'react-native': 'items / type / variant'
        },
        'sections / single or multiple / card, flush, or hairline',
        'required / multiple / default',
        'Use single mode for one open section at a time.'
      )
    ]
  },
  {
    accessibility:
      'The trigger reports expanded state; focus moves into the panel and back to the trigger. React Native uses native modal interaction and accessibility semantics.',
    category: 'Layout',
    examples: {
      android:
        'var open by remember { mutableStateOf(false) }\nLumenPopover(\n    expanded = open, onDismissRequest = { open = false },\n    anchor = { anchorModifier ->\n        LumenButton(onClick = { open = true }, modifier = anchorModifier) { LumenText("Details") }\n    }, label = "Workspace details"\n) { LumenText("Three members can view this workspace.") }',
      apple:
        'LumenButton("Options") { presented = true }\n    .lumenPopover(isPresented: $presented, placement: .bottomStart) {\n        LumenCheckbox("Email updates", isChecked: $subscribed)\n        LumenButton("Done") { presented = false }\n    }',
      'react-native':
        '<LumenPopover label="Preferences" open={open} onOpenChange={setOpen} trigger={<LumenText>Preferences</LumenText>}><LumenButton onPress={() => setOpen(false)}>Done</LumenButton></LumenPopover>'
    },
    exports: { android: 'LumenPopover', apple: 'lumenPopover', 'react-native': 'LumenPopover' },
    guidance:
      'Use it for short forms or option panels. React Native uses a native Modal that preserves surrounding React contexts; background interaction follows modal semantics. Supply non-interactive trigger content and an initialFocusRef for the first panel control. SwiftUI uses system popover presentation, Compose uses a focusable Popup, and ArkUI uses non-modal bindPopup without a mask. Use a sheet for long tasks.',
    name: 'Popover',
    slug: 'popover',
    summary:
      'Show anchored interactive content with platform-native presentation, including a native Modal in React Native.',
    properties: [
      property(
        {
          android: 'expanded / placement / content',
          apple: 'isPresented / placement / content',
          'react-native': 'open / placement / children'
        },
        'controlled visibility / logical side and alignment / interactive panel content',
        'required / bottom-start / required',
        'Use it for short forms or option panels.'
      )
    ]
  },
  {
    accessibility: 'Exposes pressed state; icon-only buttons keep the label as their name.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun FavoriteToggle() {
    var favorite by remember { mutableStateOf(false) }
    LumenToggleButton(
        label = "Favorite",
        pressed = favorite,
        onPressedChange = { favorite = it },
        icon = LumenIcons.Star
    )
}`,
          description: 'A pressed-state Favorite button with a star icon that reports its new pressed value.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct ToggleButtonExample: View {
    @State private var isBold = true
    @State private var isItalic = false

    var body: some View {
        HStack {
            LumenToggleButton("Bold", isPressed: $isBold)
            LumenToggleButton("Italic", isPressed: $isItalic, icon: .italic, iconOnly: true)
            LumenToggleButton("Unavailable", isPressed: .constant(false), disabled: true)
        }
    }
}`,
          description:
            'A text toggle, an icon-only toggle with an accessible name, and a disabled toggle in one toolbar row.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenToggleButton } from '@santi020k/lumen-react-native'
import { LumenItalicIconGraphic } from '@santi020k/lumen-react-native/icons/italic'
import { LumenUnderlineIconGraphic } from '@santi020k/lumen-react-native/icons/underline'
import { useState } from 'react'
import { View } from 'react-native'

export function FormattingToolbar() {
  const [italic, setItalic] = useState(false)
  const [underline, setUnderline] = useState(true)

  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <LumenToggleButton label="Italic" icon={LumenItalicIconGraphic} pressed={italic} onPressedChange={setItalic} />
      <LumenToggleButton
        label="Underline"
        icon={LumenUnderlineIconGraphic}
        iconOnly
        pressed={underline}
        onPressedChange={setUnderline}
      />
    </View>
  )
}`,
          description:
            'Two controlled formatting toggles, one with a visible label and one icon-only button that keeps its label as the accessible name.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenToggleButton', apple: 'LumenToggleButton', 'react-native': 'LumenToggleButton' },
    guidance: 'Use it for formatting or view options. Use a toggle switch for settings.',
    name: 'Toggle button',
    slug: 'toggle-button',
    summary: 'Turn one option on or off with a pressed-state button.',
    properties: [
      property(
        {
          android: 'pressed / label / icon',
          apple: 'isPressed / label / icon',
          'react-native': 'pressed / label / icon'
        },
        'controlled state / name / leading icon',
        'required / required / none',
        'Use it for formatting or view options.'
      )
    ]
  },
  {
    accessibility: 'Named group; each item exposes pressed state.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun FormattingToolbar() {
    var pressed by remember { mutableStateOf(setOf("italic")) }
    LumenToggleGroup(
        label = "Text formatting",
        items = listOf(
            LumenToggleOption("italic", "Italic", LumenIcons.Italic),
            LumenToggleOption("underline", "Underline", LumenIcons.Underline),
            LumenToggleOption("strikethrough", "Strikethrough", LumenIcons.Strikethrough)
        ),
        pressed = pressed,
        onPressedChange = { pressed = it }
    )
}`,
          description: 'A text-formatting toolbar whose buttons stay pressed independently.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct ToggleGroupExample: View {
    @State private var formatting: Set<String> = ["bold"]

    var body: some View {
        LumenToggleGroup("Text formatting", selection: $formatting, items: [
            .init(id: "bold", label: "Bold"),
            .init(id: "italic", label: "Italic", icon: .italic),
            .init(id: "underline", label: "Underline", icon: .underline),
            .init(id: "locked", label: "Locked", isDisabled: true)
        ])
    }
}`,
          description: 'A framed formatting group whose buttons toggle independently, with one disabled option.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenToggleGroup } from '@santi020k/lumen-react-native'
import { LumenItalicIconGraphic } from '@santi020k/lumen-react-native/icons/italic'
import { LumenStrikethroughIconGraphic } from '@santi020k/lumen-react-native/icons/strikethrough'
import { LumenUnderlineIconGraphic } from '@santi020k/lumen-react-native/icons/underline'
import { useState } from 'react'

export function TextFormatting() {
  const [formats, setFormats] = useState<string[]>(['italic'])

  return (
    <LumenToggleGroup
      label="Text formatting"
      value={formats}
      onValueChange={setFormats}
      items={[
        { value: 'italic', label: 'Italic', icon: LumenItalicIconGraphic },
        { value: 'underline', label: 'Underline', icon: LumenUnderlineIconGraphic },
        { value: 'strikethrough', label: 'Strikethrough', icon: LumenStrikethroughIconGraphic }
      ]}
    />
  )
}`,
          description: 'A controlled toolbar of independent text-formatting toggles inside one labelled group.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenToggleGroup', apple: 'LumenToggleGroup', 'react-native': 'LumenToggleGroup' },
    guidance: 'Items are independent. Use a segmented control when exactly one option must be chosen.',
    name: 'Toggle group',
    slug: 'toggle-group',
    summary: 'Group related pressed-state buttons in one frame.',
    properties: [
      property(
        {
          android: 'items / pressed / label',
          apple: 'items / selection / label',
          'react-native': 'items / value / label'
        },
        'buttons / pressed values / group name',
        'required / none pressed / required',
        'Items are independent.'
      )
    ]
  },
  {
    accessibility:
      'The group has a visible label and error hint; each checkbox also reads the group name, requirement, and error alongside its own description.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun DeliveryMethods() {
    var selected by remember { mutableStateOf(setOf("email")) }
    LumenCheckboxGroup(
        label = "Delivery methods",
        options = listOf(
            LumenSelectionOption("email", "Email", "A daily summary"),
            LumenSelectionOption("push", "Push notifications"),
            LumenSelectionOption("sms", "SMS", enabled = false)
        ),
        selected = selected,
        onSelectedChange = { selected = it },
        description = "Choose every channel you want to use.",
        required = true,
        errorMessage = if (selected.isEmpty()) "Choose at least one delivery method." else null
    )
}`,
          description: 'A required group of delivery channels that shows an error when nothing is selected.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct CheckboxGroupExample: View {
    @State private var channels: Set<String> = ["email"]

    var body: some View {
        LumenCheckboxGroup("Release channels", selection: $channels, options: [
            .init("Email", value: "email", description: "A concise release summary."),
            .init("Community", value: "community", description: "Discussion and examples."),
            .init("Archived channel", value: "archived", isDisabled: true)
        ], description: "Choose how you hear about changes.",
           errorMessage: channels.isEmpty ? "Choose at least one channel." : nil,
           required: true)
    }
}`,
          description: 'A required group of release channels that shows its error when nothing is selected.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenCheckboxGroup } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function NotificationChannels() {
  const [channels, setChannels] = useState<string[]>(['email'])

  return (
    <LumenCheckboxGroup
      label="Notifications"
      description="Choose where to receive updates."
      required
      value={channels}
      onValueChange={setChannels}
      options={[
        { value: 'email', label: 'Email', description: 'A daily summary' },
        { value: 'push', label: 'Push', description: 'Time-sensitive updates' },
        { value: 'sms', label: 'SMS', disabled: true }
      ]}
      {...(channels.length === 0 ? { errorMessage: 'Choose at least one channel.' } : {})}
    />
  )
}`,
          description:
            'A required notification-channel group with descriptions, a disabled option, and a host-owned validation message when nothing is selected.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenCheckboxGroup', apple: 'LumenCheckboxGroup', 'react-native': 'LumenCheckboxGroup' },
    guidance: 'Use it for several choices from a short list. Show the error on the group, not on each option.',
    name: 'Checkbox group',
    slug: 'checkbox-group',
    summary: 'Choose any number of related options under one label.',
    properties: [
      property(
        {
          android: 'options / selected / orientation',
          apple: 'options / selection / orientation',
          'react-native': 'options / value / orientation'
        },
        'choices / selected values / layout',
        'required / required / vertical',
        'Use it for several choices from a short list.'
      )
    ]
  },
  {
    accessibility: 'The whole card is one checkbox, and its description is the hint.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

@Composable
fun ActivitySummariesCard() {
    var checked by remember { mutableStateOf(true) }
    LumenCheckboxCard(
        label = "Activity summaries",
        checked = checked,
        onCheckedChange = { checked = it },
        modifier = Modifier.fillMaxWidth(),
        description = "Receive a digest of your team's updates.",
        icon = LumenIcons.Bell
    )
}`,
          description: 'A full-width checkbox card with an icon and description for an optional notification digest.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct CheckboxCardExample: View {
    @State private var notify = true
    @State private var preview = false

    var body: some View {
        VStack(spacing: LumenSpacing.md) {
            LumenCheckboxCard("Release notifications", isOn: $notify,
                              description: "Send the team a summary when a release is ready.", icon: .bell) {
                LumenText("Delivered by email", variant: .caption, tone: .muted)
            }
            LumenCheckboxCard("Private preview", isOn: $preview,
                              description: "Available to the review team.", variant: .soft)
        }
    }
}`,
          description: 'An outline checkbox card with an icon and caption add-on above a soft card without one.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenCheckboxCard, LumenText } from '@santi020k/lumen-react-native'
import { LumenHeadphonesIconGraphic } from '@santi020k/lumen-react-native/icons/headphones'
import { useState } from 'react'

export function PrioritySupportOption() {
  const [checked, setChecked] = useState(true)

  return (
    <LumenCheckboxCard
      label="Priority support"
      description="Get help from our team within one business day."
      icon={LumenHeadphonesIconGraphic}
      checked={checked}
      onCheckedChange={setChecked}
      addon={<LumenText tone="muted">$9/mo</LumenText>}
    />
  )
}`,
          description:
            'A controlled add-on card with an icon, supporting description, and a non-interactive price addon.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenCheckboxCard', apple: 'LumenCheckboxCard', 'react-native': 'LumenCheckboxCard' },
    guidance: 'Use it when each choice needs a description or an icon.',
    name: 'Checkbox card',
    slug: 'checkbox-card',
    summary: 'Present a checkbox as a selectable card with supporting text.',
    properties: [
      property(
        {
          android: 'checked / label / variant',
          apple: 'isOn / label / variant',
          'react-native': 'checked / label / variant'
        },
        'controlled state / name / outline, soft, tile or chip',
        'required / required / outline',
        'Use it when each choice needs a description or an icon.'
      )
    ]
  },
  {
    accessibility: 'Named radio group; each card exposes selected state.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WorkspacePlanPicker() {
    var plan by remember { mutableStateOf<String?>("team") }
    LumenRadioCardGroup(
        label = "Workspace plan",
        options = listOf(
            LumenSelectionCardOption("personal", "Personal", "For individual projects"),
            LumenSelectionCardOption("team", "Team", "For a shared workspace"),
            LumenSelectionCardOption("enterprise", "Enterprise", "Contact your administrator", disabled = true)
        ),
        value = plan,
        onValueChange = { plan = it }
    )
}`,
          description: 'A workspace plan picker built from radio cards, with one plan unavailable.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct RadioCardExample: View {
    @State private var plan = "team"

    var body: some View {
        LumenRadioCardGroup("Workspace plan", selection: $plan, options: [
            .init(id: "personal", label: "Personal", description: "A focused space for one creator.", icon: .user),
            .init(id: "team", label: "Team", description: "Shared work and review for your team.", icon: .users),
            .init(id: "enterprise", label: "Enterprise", description: "Contact the workspace owner.", isDisabled: true)
        ])
    }
}`,
          description: 'A workspace plan picker with one selected card and one disabled card.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenRadioCardGroup } from '@santi020k/lumen-react-native'
import { LumenPackageIconGraphic } from '@santi020k/lumen-react-native/icons/package'
import { LumenTruckIconGraphic } from '@santi020k/lumen-react-native/icons/truck'
import { useState } from 'react'

export function ShippingMethod() {
  const [method, setMethod] = useState('standard')

  return (
    <LumenRadioCardGroup
      label="Shipping"
      value={method}
      onValueChange={setMethod}
      options={[
        { value: 'standard', label: 'Standard', description: '3–5 business days · Free', icon: LumenPackageIconGraphic },
        { value: 'express', label: 'Express', description: '1–2 business days · $12', icon: LumenTruckIconGraphic },
        { value: 'same-day', label: 'Same day', description: 'Not available in your area', disabled: true }
      ]}
    />
  )
}`,
          description: 'A controlled shipping-method picker with icon cards, descriptions, and one unavailable option.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenRadioCardGroup', apple: 'LumenRadioCardGroup', 'react-native': 'LumenRadioCardGroup' },
    guidance: 'Use it when options need descriptions or icons. Use a radio group for short labels.',
    name: 'Radio card',
    slug: 'radio-card',
    summary: 'Choose one option from selectable cards.',
    properties: [
      property(
        {
          android: 'options / value / variant',
          apple: 'options / selection / variant',
          'react-native': 'options / value / variant'
        },
        'choices / selected value / outline, soft, tile or chip',
        'required / required / outline',
        'Use it when options need descriptions or icons.'
      )
    ]
  },
  {
    accessibility: 'Group named by its legend; each field keeps its own name, focus ring and error.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

@Composable
fun DeliveryAddress() {
    var street by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var postcode by remember { mutableStateOf("") }
    LumenFieldSet(legend = "Delivery address") {
        LumenTextField(value = street, onValueChange = { street = it }, label = "Street")
        LumenTextField(value = city, onValueChange = { city = it }, label = "City",
            modifier = Modifier.lumenFieldSpan(LumenFieldSpan.Half))
        LumenTextField(value = postcode, onValueChange = { postcode = it }, label = "Postcode",
            modifier = Modifier.lumenFieldSpan(LumenFieldSpan.Half))
    }
}`,
          description: 'Address fields in one frame, with two short fields sharing a row.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct DeliveryAddress: View {
    @State private var street = ""
    @State private var city = ""
    @State private var postcode = ""

    var body: some View {
        LumenFieldSet(legend: "Delivery address") {
            LumenFieldGroup("Street") { LumenTextField("Street and number", text: $street) }
            LumenFieldGroup("City") { LumenTextField("City", text: $city) }
                .lumenFieldSpan(.half)
            LumenFieldGroup("Postcode") { LumenTextField("Postcode", text: $postcode) }
                .lumenFieldSpan(.half)
        }
    }
}`,
          description: 'Address fields in one frame, with two short fields sharing a row.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenFieldGroup, LumenFieldSet, LumenFieldSetItem, LumenTextField } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function DeliveryAddress() {
  const [city, setCity] = useState('')
  const [postcode, setPostcode] = useState('')

  return (
    <LumenFieldSet legend="Delivery address">
      <LumenFieldSetItem span="half">
        <LumenFieldGroup label="City">
          <LumenTextField accessibilityLabel="City" value={city} onChangeText={setCity} />
        </LumenFieldGroup>
      </LumenFieldSetItem>
      <LumenFieldSetItem span="half">
        <LumenFieldGroup label="Postcode">
          <LumenTextField accessibilityLabel="Postcode" value={postcode} onChangeText={setPostcode} />
        </LumenFieldGroup>
      </LumenFieldSetItem>
    </LumenFieldSet>
  )
}`,
          description: 'Address fields in one frame, with two short fields sharing a row.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenFieldSet', apple: 'LumenFieldSet', 'react-native': 'LumenFieldSet' },
    guidance: 'Use it for short fields that people fill in together. Use a field group to label one control.',
    name: 'Field set',
    slug: 'field-set',
    summary: 'Join related fields, such as an address, in one frame.',
    properties: [
      property(
        { android: 'legend', apple: 'legend', 'react-native': 'legend' },
        'String',
        'None',
        'Names the group and is drawn above the frame.'
      ),
      property(
        {
          android: 'Modifier.lumenFieldSpan(span)',
          apple: 'lumenFieldSpan(_:)',
          'react-native': 'LumenFieldSetItem span'
        },
        'full, half or third',
        'full',
        'Sets the share of a row. Narrow frames and large text give every field its own row.'
      )
    ]
  },
  {
    accessibility: 'Group named by its title, which is a heading.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

@Composable
fun ContactSection() {
    var email by remember { mutableStateOf("") }
    LumenFormAppearance(fieldVariant = LumenFieldVariant.Filled, labelPlacement = LumenLabelPlacement.Inside) {
        LumenFormSection(
            title = "Contact",
            description = "We only use this for order updates.",
            showDivider = false
        ) {
            LumenTextField(
                value = email,
                onValueChange = { email = it },
                label = "Email",
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}`,
          description: 'A titled section whose field uses the filled look with its label inside.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ContactSection: View {
    @State private var email = ""

    var body: some View {
        LumenFormSection("Contact", description: "We only use this for order updates.", showsDivider: false) {
            LumenFieldGroup("Email") { LumenTextField("name@example.com", text: $email) }
        }
        .lumenFieldVariant(.filled)
        .lumenLabelPlacement(.inside)
    }
}`,
          description: 'A titled section whose field uses the filled look with its label inside.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenFieldGroup, LumenFormAppearance, LumenFormSection, LumenTextField } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function ContactSection() {
  const [email, setEmail] = useState('')

  return (
    <LumenFormAppearance fieldVariant="filled" labelPlacement="inside">
      <LumenFormSection title="Contact" description="We only use this for order updates." divider={false}>
        <LumenFieldGroup label="Email">
          <LumenTextField accessibilityLabel="Email" value={email} onChangeText={setEmail} />
        </LumenFieldGroup>
      </LumenFormSection>
    </LumenFormAppearance>
  )
}`,
          description: 'A titled section whose field uses the filled look with its label inside.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenFormSection', apple: 'LumenFormSection', 'react-native': 'LumenFormSection' },
    guidance: 'Use it when a form has two or more parts. Turn the divider off for the last one.',
    name: 'Form section',
    slug: 'form-section',
    summary: 'Title one part of a longer form and place its fields beside or below the text.',
    properties: [
      property(
        { android: 'title', apple: 'title', 'react-native': 'title' },
        'String',
        'Required',
        'Heading that names the section.'
      ),
      property(
        { android: 'description', apple: 'description', 'react-native': 'description' },
        'String',
        'None',
        'Supporting sentence under the title.'
      ),
      property(
        { android: 'showDivider', apple: 'showsDivider', 'react-native': 'divider' },
        'Boolean',
        'true',
        'Draws a hairline under the section.'
      ),
      property(
        {
          android: 'LumenFormAppearance',
          apple: 'lumenFieldVariant(_:) / lumenLabelPlacement(_:)',
          'react-native': 'LumenFormAppearance'
        },
        'field look and label position',
        'outline / top',
        'Set on any container to change every field inside it.'
      )
    ]
  },
  {
    accessibility: 'Announces status changes politely and keeps the buttons in reading order.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProfileActions() {
    var status by remember { mutableStateOf("Unsaved changes") }
    LumenFormActions(status = status) {
        LumenButton(onClick = { status = "" }, intent = LumenButtonIntent.Quiet) { LumenText("Discard") }
        LumenButton(onClick = { status = "Saved" }) { LumenText("Save") }
    }
}`,
          description: 'A status that changes when the form is saved, with its two buttons.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ProfileActions: View {
    @State private var status: String? = "Unsaved changes"

    var body: some View {
        LumenFormActions(status: status) {
            LumenButton("Discard", intent: .quiet) { status = nil }
            LumenButton("Save") { status = "Saved" }
        }
    }
}`,
          description: 'A status that changes when the form is saved, with its two buttons.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenButton, LumenFormActions } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function ProfileActions() {
  const [status, setStatus] = useState('Unsaved changes')

  return (
    <LumenFormActions status={status}>
      <LumenButton intent="quiet" onPress={() => setStatus('')}>Discard</LumenButton>
      <LumenButton onPress={() => setStatus('Saved')}>Save</LumenButton>
    </LumenFormActions>
  )
}`,
          description: 'A status that changes when the form is saved, with its two buttons.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenFormActions', apple: 'LumenFormActions', 'react-native': 'LumenFormActions' },
    guidance: 'Use it once at the end of a form. The host decides where a sticky bar goes.',
    name: 'Form actions',
    slug: 'form-actions',
    summary: 'End a form with its buttons and an optional status.',
    properties: [
      property(
        { android: 'status', apple: 'status', 'react-native': 'status' },
        'String',
        'None',
        'Short state before the buttons, such as Saved.'
      ),
      property(
        { android: 'sticky', apple: 'sticky', 'react-native': 'sticky' },
        'Boolean',
        'false',
        'Draws the background and hairline of a bottom bar. The host places the bar.'
      )
    ]
  },
  {
    accessibility: 'Group named by its legend; each row keeps its checkbox or radio semantics.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun DeliveryUpdates() {
    var email by remember { mutableStateOf(true) }
    var sms by remember { mutableStateOf(false) }
    LumenChoiceList(legend = "Delivery updates") {
        LumenCheckboxCard(label = "Email", checked = email, onCheckedChange = { email = it },
            description = "A summary when your order ships")
        LumenCheckboxCard(label = "Text message", checked = sms, onCheckedChange = { sms = it },
            description = "A short note on delivery day")
    }
}`,
          description: 'Two notification choices joined in one frame.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct DeliveryUpdates: View {
    @State private var email = true
    @State private var sms = false

    var body: some View {
        LumenChoiceList(legend: "Delivery updates") {
            LumenCheckboxCard("Email", isOn: $email, description: "A summary when your order ships")
            LumenCheckboxCard("Text message", isOn: $sms, description: "A short note on delivery day")
        }
    }
}`,
          description: 'Two notification choices joined in one frame.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenCheckboxCard, LumenChoiceList } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function DeliveryUpdates() {
  const [email, setEmail] = useState(true)
  const [sms, setSms] = useState(false)

  return (
    <LumenChoiceList legend="Delivery updates">
      <LumenCheckboxCard
        label="Email"
        description="A summary when your order ships"
        checked={email}
        onCheckedChange={setEmail}
      />
      <LumenCheckboxCard
        label="Text message"
        description="A short note on delivery day"
        checked={sms}
        onCheckedChange={setSms}
      />
    </LumenChoiceList>
  )
}`,
          description: 'Two notification choices joined in one frame.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenChoiceList', apple: 'LumenChoiceList', 'react-native': 'LumenChoiceList' },
    guidance: 'Use it for several choices with descriptions. Use separate cards when each choice needs more room.',
    name: 'Choice list',
    slug: 'choice-list',
    summary: 'Show checkbox or radio cards as rows in one frame.',
    properties: [
      property(
        { android: 'legend', apple: 'legend', 'react-native': 'legend' },
        'String',
        'None',
        'Names the group and is drawn above the frame.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        'checkbox cards or one radio card group',
        'Required',
        'Each card becomes a row with its mark at the end.'
      )
    ]
  },
  {
    accessibility:
      'Named group; remove buttons are named, and focus moves to a remaining removable tag or the group after removal.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectFilters() {
    var tags by remember {
        mutableStateOf(listOf(LumenTag("design", "Design"), LumenTag("mobile", "Mobile"), LumenTag("planned", "Planned")))
    }
    LumenTagGroup(
        label = "Project filters",
        tags = tags,
        onRemove = { value -> tags = tags.filterNot { it.value == value } }
    )
}`,
          description: 'Removable project filter tags that the host removes from its own list.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct TagGroupExample: View {
    @State private var tags: [LumenTagItem] = [
        .init(id: "swift", label: "SwiftUI"),
        .init(id: "design", label: "Design systems"),
        .init(id: "native", label: "Native", removable: false),
        .init(id: "archived", label: "Archived", isDisabled: true)
    ]

    var body: some View {
        LumenTagGroup("Project topics", tags: tags, onRemove: { id in
            tags.removeAll { $0.id == id }
        })
    }
}`,
          description:
            'Host-owned topic tags: removing a tag deletes it from state, while the fixed and disabled tags stay.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { type LumenTag, LumenTagGroup } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function TopicTags() {
  const [tags, setTags] = useState<LumenTag[]>([
    { value: 'design', label: 'Design' },
    { value: 'native', label: 'Native' },
    { value: 'release', label: 'Release', removable: false }
  ])

  return (
    <LumenTagGroup
      label="Topics"
      tags={tags}
      onRemove={value => {
        setTags(current => current.filter(tag => tag.value !== value))
      }}
    />
  )
}`,
          description:
            'A host-owned list of topic tags where removable tags drop out of state and one tag stays pinned.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenTagGroup', apple: 'LumenTagGroup', 'react-native': 'LumenTagGroup' },
    guidance: 'The host owns the tags and removes them in onRemove (value in React Native/Compose, id in SwiftUI).',
    name: 'Tag group',
    slug: 'tag-group',
    summary: 'Show removable tags in a wrapping list.',
    properties: [
      property(
        'tags / onRemove / removeLabel',
        'tags / removal callback / remove button name',
        'required / none / Remove {label}',
        'The host owns the tags and removes them in onRemove (value in React Native/Compose, id in SwiftUI).'
      )
    ]
  },
  {
    accessibility: 'Each item reads its term before its detail.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun WorkspaceDetails() {
    val details = remember {
        listOf(
            LumenDescriptionItem("Workspace", "Atlas"),
            LumenDescriptionItem("Plan", "Team"),
            LumenDescriptionItem("Region", "Colombia"),
            LumenDescriptionItem("Billing", "Monthly")
        )
    }
    LumenDescriptions(details, columns = 2, label = "Workspace details")
}`,
          description: 'A two-column list of workspace details that pairs each term with its value.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct DescriptionsExample: View {
    var body: some View {
        LumenDescriptions(items: [
            .init("Project", value: "Lumen UI"),
            .init("Owner", value: "Design systems"),
            .init("Release", value: "6.0.0"),
            .init("Status", value: "In review")
        ], columns: 2, label: "Project details")
    }
}`,
          description: 'Four project details laid out as term and value pairs in a framed two-column grid.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenDescriptions } from '@santi020k/lumen-react-native'

export function OrderSummary({ orderId, delivery }: { orderId: string; delivery: string }) {
  return (
    <LumenDescriptions
      label="Order details"
      columns={2}
      items={[
        { label: 'Order', value: \`#\${orderId}\` },
        { label: 'Status', value: 'Processing' },
        { label: 'Delivery', value: delivery },
        { label: 'Payment', value: 'Visa · 4242' }
      ]}
    />
  )
}`,
          description: 'A two-column order summary that pairs each term with its value.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenDescriptions', apple: 'LumenDescriptions', 'react-native': 'LumenDescriptions' },
    guidance: 'Use it for read-only record facts. Use a table for comparable rows.',
    name: 'Descriptions',
    slug: 'descriptions',
    summary: 'Show term and detail pairs in a framed grid.',
    properties: [
      property(
        'items / columns / label',
        'pairs / grid columns / list name',
        'required / 1 / none',
        'Use it for read-only record facts. React Native items use id ?? label as stable identity; provide unique IDs for repeated or changing labels. Duplicate identities are rejected.'
      )
    ]
  },
  {
    accessibility: 'Decorative unless labeled.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import com.santi020k.lumen.*

@Composable
fun SyncStatus() {
    var live by remember { mutableStateOf(true) }
    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
        LumenStatusDot(tone = if (live) LumenStatusDotTone.Success else LumenStatusDotTone.Warning, pulse = live)
        LumenText(if (live) "Syncing live" else "Sync paused")
        LumenButton(onClick = { live = !live }, intent = LumenButtonIntent.Secondary) {
            LumenText(if (live) "Pause" else "Resume")
        }
    }
}`,
          description:
            'A decorative status dot beside visible status text that pulses while sync is live and turns amber when paused.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct StatusDotExample: View {
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            HStack(spacing: LumenSpacing.sm) {
                // No label: the visible text names the status, so the dot stays decorative.
                LumenStatusDot(tone: .success, pulse: true)
                LumenText("Deploys available")
            }
            HStack(spacing: LumenSpacing.lg) {
                LumenStatusDot(tone: .warning, label: "Degraded")
                LumenStatusDot(tone: .danger, label: "Offline")
            }
        }
    }
}`,
          description:
            'A decorative pulsing success dot beside visible status text, then standalone labeled warning and danger dots.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenStatusDot, LumenText } from '@santi020k/lumen-react-native'
import { View } from 'react-native'

type SyncState = 'synced' | 'syncing' | 'offline'

const tones = { synced: 'success', syncing: 'brand', offline: 'danger' } as const
const labels = { synced: 'All changes saved', syncing: 'Syncing…', offline: 'Offline' }

export function SyncStatus({ state }: { state: SyncState }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <LumenStatusDot tone={tones[state]} pulse={state === 'syncing'} />
      <LumenText>{labels[state]}</LumenText>
    </View>
  )
}`,
          description:
            'A sync indicator whose dot tone follows the state and pulses while syncing, with the visible text carrying the meaning.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenStatusDot', apple: 'LumenStatusDot', 'react-native': 'LumenStatusDot' },
    guidance: 'Pair it with visible text, or give it a label when it stands alone.',
    name: 'Status dot',
    slug: 'status-dot',
    summary: 'Mark status with a small toned dot.',
    properties: [
      property(
        'tone / pulse / label',
        'color / animated ring / accessible name',
        'current / false / none',
        'Pair it with visible text, or give it a label when it stands alone.'
      )
    ]
  }
]

const dotDefinitions: ComponentDefinition[] = [
  {
    accessibility:
      'The dots are decoration and assistive technology skips them. The content keeps its own names, reading order and controls.',
    category: 'Data display',
    examples: {
      android: `LumenDotField(
    modifier = Modifier.fillMaxWidth(),
    density = LumenDotDensity.Low
) {
    LumenText("Plan your next trip", variant = LumenTextVariant.Title)
}`,
      apple: `LumenDotField(density: .low) {
    LumenText("Plan your next trip", variant: .title)
}`,
      'react-native': `<LumenDotField density="low">
  <LumenText variant="title">Plan your next trip</LumenText>
</LumenDotField>`
    },
    exports: { android: 'LumenDotField', apple: 'LumenDotField', 'react-native': 'LumenDotField' },
    guidance:
      'Use one behind a hero or an empty area. Give the content its own size: with calm on, content that fills the field leaves no room for dots.',
    name: 'Dot field',
    properties: [
      property(
        'density',
        'low · medium · high',
        { android: 'LumenDotDensity.Medium', apple: '.medium', 'react-native': 'medium' },
        'Sets the space between dots: 22, 16 or 12 units.'
      ),
      property(
        'tone',
        'brand · accent · neutral',
        { android: 'LumenDotTone.Brand', apple: '.brand', 'react-native': 'brand' },
        'Colors the dots the wave lifts.'
      ),
      property(
        'calm',
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'true',
        'Thins the dots out around the content so it stays easy to read.'
      ),
      property(
        'interactive',
        { android: 'Boolean', apple: 'Bool', 'react-native': 'boolean' },
        'true',
        'Sends a ripple from each tap. On SwiftUI and Compose a pointer also pushes dots apart.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        { android: '(@Composable BoxScope.() -> Unit)?', apple: '@ViewBuilder content', 'react-native': 'ReactNode' },
        'None',
        'Renders above the dots. Without it the field is a plain background.'
      )
    ],
    slug: 'dot-field',
    summary: 'Put a lattice of dots with a slow wave behind a hero or an empty area.'
  },
  {
    accessibility:
      "Content that is not ready can't be seen, pressed or read. The label describes the surface and is announced when it changes.",
    category: 'Feedback',
    examples: {
      android: `LumenDotSurface(
    status = if (added) LumenDotSurfaceStatus.Ready else LumenDotSurfaceStatus.Pending,
    label = if (added) "Card added" else "Adding your card"
) {
    PaymentCard(card)
}`,
      apple: `LumenDotSurface(
    status: added ? .ready : .pending,
    label: added ? "Card added" : "Adding your card"
) {
    PaymentCard(card: card)
}`,
      'react-native': `<LumenDotSurface
  label={added ? 'Card added' : 'Adding your card'}
  status={added ? 'ready' : 'pending'}
>
  <PaymentCard card={card} />
</LumenDotSurface>`
    },
    exports: { android: 'LumenDotSurface', apple: 'LumenDotSurface', 'react-native': 'LumenDotSurface' },
    guidance:
      'Use for content that arrives after a wait, such as a card being added to a wallet. Render the content at its final size and set the status from the real request. After an error, put the reason and a retry button beside the surface.',
    name: 'Dot surface',
    properties: [
      property(
        'status',
        'pending · ready · error',
        { android: 'LumenDotSurfaceStatus.Pending', apple: '.pending', 'react-native': 'pending' },
        'Scatters the dots, settles them into the content, or holds them in the danger color.'
      ),
      property(
        'label',
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Says what the surface is doing. Change it together with the status.'
      ),
      property(
        'tone',
        'brand · accent · neutral',
        { android: 'LumenDotTone.Brand', apple: '.brand', 'react-native': 'brand' },
        'Colors most of the dots.'
      ),
      property(
        { android: 'cornerRadius', apple: 'radius', 'react-native': 'cornerRadius' },
        { android: 'Dp?', apple: 'LumenSurfaceRadius', 'react-native': 'number' },
        { android: 'Large theme radius', apple: '.lg', 'react-native': 'Large theme radius' },
        'Matches the corners of the content, so no dot sits outside them.'
      ),
      property(
        { android: 'content', apple: 'content', 'react-native': 'children' },
        { android: '@Composable BoxScope.() -> Unit', apple: '@ViewBuilder content', 'react-native': 'ReactNode' },
        { android: 'Required', apple: 'Required', 'react-native': 'None' },
        'Gives the surface its size, also while it is hidden.'
      )
    ],
    slug: 'dot-surface',
    summary: 'Hold a place with loose dots that settle into the content when it arrives.'
  },
  {
    accessibility:
      'Decorative next to visible text. A label names the current status and is announced when it changes.',
    category: 'Feedback',
    examples: {
      android: `LumenDotStatus(
    status = if (saved) LumenDotStatusState.Success else LumenDotStatusState.Pending,
    label = if (saved) "Saved" else "Saving"
)`,
      apple: `LumenDotStatus(
    status: saved ? .success : .pending,
    label: saved ? "Saved" : "Saving"
)`,
      'react-native': `<LumenDotStatus
  label={saved ? 'Saved' : 'Saving'}
  status={saved ? 'success' : 'pending'}
/>`
    },
    exports: { android: 'LumenDotStatus', apple: 'LumenDotStatus', 'react-native': 'LumenDotStatus' },
    guidance:
      'Use the small size inside a button or beside text, with the inherit tone on colored controls. Prefer Progress when you know how much is done.',
    name: 'Dot status',
    properties: [
      property(
        'status',
        'pending · success · error',
        { android: 'LumenDotStatusState.Pending', apple: '.pending', 'react-native': 'pending' },
        'Loops, settles into a check, or settles into a cross.'
      ),
      property(
        'label',
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Names the current status for assistive technology.'
      ),
      property(
        'pattern',
        'ripple · orbit · scan',
        { android: 'LumenDotStatusPattern.Ripple', apple: '.ripple', 'react-native': 'ripple' },
        'Sets the order in which the loading dots light up.'
      ),
      property(
        'size',
        'sm · md · lg',
        { android: 'LumenDotStatusSize.Md', apple: '.md', 'react-native': 'md' },
        'Draws at 20, 48 or 96 units. The small size has fewer dots.'
      ),
      property(
        'tone',
        'semantic · inherit',
        { android: 'LumenDotStatusTone.Semantic', apple: '.semantic', 'react-native': 'semantic' },
        'Uses the status colors, or the content color of the control around it.'
      )
    ],
    slug: 'dot-status',
    summary: 'Show a small loader whose dots settle into a check or a cross.'
  },
  {
    accessibility: 'Text is read as ordinary text. A drawing is decoration unless it has a label.',
    category: 'Data display',
    examples: {
      android: `LumenDotShape(visitors.toString())
LumenDotShape(
    painter = painterResource(LumenIcons.Star.id),
    label = "Favorite",
    height = 120.dp
)`,
      apple: `LumenDotShape(text: visitors.formatted())
LumenDotShape(shape: Star(), label: "Favorite")
    .frame(width: 120, height: 120)`,
      'react-native': `<LumenDotShape text={String(visitors)} />
<LumenDotShape
  label="Favorite"
  path="M12 2 15 9h7l-6 4 2 8-6-4-6 4 2-8-6-4h7Z"
  size={120}
/>`
    },
    exports: { android: 'LumenDotShape', apple: 'LumenDotShape', 'react-native': 'LumenDotShape' },
    guidance:
      'Use for one number, word or mark that matters on the screen. Keep the text short, because it stays on one line.',
    name: 'Dot shape',
    properties: [
      property(
        { android: 'text / painter', apple: 'text / shape', 'react-native': 'text / path' },
        { android: 'String / Painter', apple: 'String / Shape', 'react-native': 'string / SVG path data' },
        'Required',
        'Selects what the dots draw. Pass one of them.'
      ),
      property(
        'label',
        { android: 'String?', apple: 'String?', 'react-native': 'string' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Names a drawing. Without it, the drawing is decoration.'
      ),
      property(
        { android: 'fontSize / height', apple: 'Font and frame modifiers', 'react-native': 'size' },
        { android: 'TextUnit / Dp', apple: 'SwiftUI modifiers', 'react-native': 'number' },
        { android: '64.sp / 64.dp', apple: 'Bold theme font at 64 points', 'react-native': '64' },
        'Sets the size of the text or the drawing.'
      ),
      property(
        'count',
        { android: 'Int?', apple: 'Int?', 'react-native': 'number' },
        { android: 'null', apple: 'nil', 'react-native': 'undefined' },
        'Fixes the number of dots, from 40 to 5,000. By default the size decides.'
      ),
      property(
        'tone',
        'brand · accent · neutral',
        { android: 'LumenDotTone.Brand', apple: '.brand', 'react-native': 'brand' },
        'Colors the dots.'
      ),
      property(
        { android: 'interactive', apple: 'interactive' },
        { android: 'Boolean', apple: 'Bool' },
        { android: 'true', apple: 'true' },
        'Lets a pointer push the dots apart.'
      )
    ],
    slug: 'dot-shape',
    summary: 'Draw a number, a word or a mark in dots that move to the next value.'
  }
]

const workflowDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'The field keeps its own name; addon buttons keep their own names.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

@Composable
fun WebsiteField() {
    var site by remember { mutableStateOf("lumen") }
    LumenFieldGroup("Website") {
        LumenInputGroup(
            value = site,
            onValueChange = { site = it },
            label = "Website",
            modifier = Modifier.fillMaxWidth(),
            leadingText = "https://",
            trailingText = ".com"
        )
    }
}`,
          description:
            'A website field joined with muted `https://` and `.com` addons, named by its visible field group label.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct InputGroupExample: View {
    @State private var site = "lumen"
    @State private var query = ""

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenInputGroup("Website", text: $site, placeholder: "your-site",
                            leadingText: "https://", trailingText: ".com")
            LumenInputGroup("Search projects", text: $query, placeholder: "Search projects", leading: {
                LumenIcon(name: .search, size: .sm)
            })
        }
    }
}`,
          description:
            'A website field with `https://` and `.com` text addons, and a search field with a leading icon.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenFieldGroup, LumenInputGroup } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function WorkspaceAddress() {
  const [site, setSite] = useState('lumen')

  return (
    <LumenFieldGroup label="Website" description="Your public workspace address.">
      <LumenInputGroup
        autoCapitalize="none"
        label="Website"
        leadingText="https://"
        trailingText=".app"
        value={site}
        onValueChange={setSite}
      />
    </LumenFieldGroup>
  )
}`,
          description:
            'A website field that joins a muted `https://` prefix and `.app` suffix to the text in one frame.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenInputGroup', apple: 'LumenInputGroup', 'react-native': 'LumenInputGroup' },
    guidance: 'Use it for units, domains, and inline actions. Keep addon text short.',
    name: 'Input group',
    slug: 'input-group',
    summary: 'Join a text field with prefix or suffix text, an icon, or a button in one frame.',
    properties: [
      property(
        'leading / trailing / invalid',
        'leading addon / trailing addon / error frame',
        'none / none / false',
        'Use it for units, domains, and inline actions.'
      )
    ]
  },
  {
    accessibility: 'Counts graphemes and announces only at thresholds and at the limit.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun BioField() {
    var bio by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenTextarea(value = bio, onValueChange = { bio = it }, label = "Bio", minLines = 3)
        LumenCharacterCount(text = bio, max = 160)
    }
}`,
          description:
            'A bio field with a grapheme-aware counter that warns near the limit and announces only threshold crossings.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct CharacterCountExample: View {
    @State private var bio = "Design systems engineer building calm interfaces."

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            LumenTextField("Short bio", text: $bio)
            LumenCharacterCount(text: bio, max: 80)
        }
    }
}`,
          description: 'A bio field with a counter that warns near the 80-character limit and turns danger over it.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenCharacterCount, LumenTextarea } from '@santi020k/lumen-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export function BioField() {
  const [bio, setBio] = useState('')

  return (
    <View style={{ gap: 6 }}>
      <LumenTextarea label="Bio" value={bio} onChangeText={setBio} />
      <LumenCharacterCount text={bio} max={160} />
    </View>
  )
}`,
          description:
            'A bio field with a counter that turns warning near the limit and announces thresholds while typing.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenCharacterCount', apple: 'LumenCharacterCount', 'react-native': 'LumenCharacterCount' },
    guidance: 'It never truncates; validate the limit on submit.',
    name: 'Character count',
    slug: 'character-count',
    summary: 'Show how many characters remain for a text field.',
    properties: [
      property(
        'max / value / announceAt',
        'limit / current text / thresholds',
        'required / required / 20, 10, 0',
        'It never truncates; validate the limit on submit.'
      )
    ]
  },
  {
    accessibility: 'A heading names the summary, and each entry focuses its field.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import com.santi020k.lumen.*

@Composable
fun SignUpErrors() {
    var email by remember { mutableStateOf("") }
    val emailFocus = remember { FocusRequester() }
    Column {
        LumenErrorSummary(
            errors = listOf(LumenFieldError("email", "Enter an email address")),
            onSelectError = { emailFocus.requestFocus() }
        )
        LumenTextField(email, { email = it }, label = "Email",
            modifier = Modifier.focusRequester(emailFocus), errorMessage = "Enter an email address")
    }
}`,
          description:
            'A form-level summary that takes focus when errors appear, with a link that moves focus to the email field.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ErrorSummaryExample: View {
    enum Field: String { case email, password }
    @FocusState private var focused: Field?

    private let errors = LumenFormErrors(
        fields: [.init(name: "email", message: "Enter an email address."),
                 .init(name: "password", message: "Use at least 12 characters.")],
        form: ["We couldn't create your account."]
    )

    var body: some View {
        LumenErrorSummary(errors: errors) { error in
            focused = Field(rawValue: error.name)
        }
    }
}`,
          description: 'A form-level summary whose field errors move focus to the matching field.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenErrorSummary, type LumenErrorSummaryProps, LumenTextField } from '@santi020k/lumen-react-native'
import { type ComponentRef, useRef } from 'react'
import { type TextInput, View } from 'react-native'

export function SignUpErrors({ errors }: Pick<LumenErrorSummaryProps, 'errors'>) {
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null)
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null)

  return (
    <View style={{ gap: 16 }}>
      <LumenErrorSummary
        errors={errors}
        onSelectError={error => {
          const field = error.name === 'email' ? emailRef.current : passwordRef.current

          field?.focus()
        }}
      />
      <LumenTextField ref={emailRef} accessibilityLabel="Email" autoComplete="email" />
      <LumenTextField ref={passwordRef} accessibilityLabel="Password" secureTextEntry />
    </View>
  )
}`,
          description:
            'A summary of sign-up errors above the form whose entries move focus to the field that needs attention.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenErrorSummary', apple: 'LumenErrorSummary', 'react-native': 'LumenErrorSummary' },
    guidance: 'Show it after a failed submit and focus it so people hear the problem first.',
    name: 'Error summary',
    slug: 'error-summary',
    summary: 'List form errors and move focus to the field that needs attention.',
    properties: [
      property(
        'errors / heading / onSelectError',
        'messages / title / focus callback',
        'required / There is a problem / required',
        'Show it after a failed submit and focus it so people hear the problem first.'
      )
    ]
  },
  {
    accessibility: 'The summary exposes expanded state; the result count is announced politely.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun IssueFilters() {
    var query by remember { mutableStateOf("") }
    var filters by remember {
        mutableStateOf(listOf(LumenActiveFilter("status", "Status", "Open"), LumenActiveFilter("owner", "Owner", "Ana")))
    }
    LumenFilterBar(
        filters = filters,
        onRemoveFilter = { id -> filters = filters.filter { it.id != id } },
        onReset = { filters = emptyList() },
        resultLabel = "24 results"
    ) {
        LumenSearchField(query, { query = it }, prompt = "Search issues")
    }
}`,
          description:
            'A collapsible filter area with a search control, removable active filters, a reset action, and a result count.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct FilterBarExample: View {
    @State private var query = ""
    @State private var filters: [LumenActiveFilter] = [
        .init(id: "status", label: "Status", value: "Active"),
        .init(id: "owner", label: "Owner", value: "Ana Torres")
    ]

    var body: some View {
        LumenFilterBar(filters: filters, resultLabel: "24 projects",
                       onRemoveFilter: { id in filters.removeAll { $0.id == id } },
                       onReset: { filters.removeAll() }) {
            LumenTextField("Search projects", text: $query)
        }
    }
}`,
          description: 'Collapsible project filters with removable active filters, a reset action and a result count.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenFilterBar, type LumenFilterBarFilter, LumenSearchField } from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function ProjectFilters({ results }: { results: number }) {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<LumenFilterBarFilter[]>([{ id: 'status', label: 'Status', value: 'Active' }])

  return (
    <LumenFilterBar
      filters={filters}
      resultLabel={\`\${results} results\`}
      onRemoveFilter={id => setFilters(current => current.filter(filter => filter.id !== id))}
      onReset={() => setFilters([])}
    >
      <LumenSearchField prompt="Search projects" value={query} onChangeText={setQuery} />
    </LumenFilterBar>
  )
}`,
          description: 'Collapsible project filters with removable active filters, a reset action, and a result count.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenFilterBar', apple: 'LumenFilterBar', 'react-native': 'LumenFilterBar' },
    guidance: 'The host owns filter values and the result count text.',
    name: 'Filter bar',
    slug: 'filter-bar',
    summary: 'Group filter controls with removable active filters and a result count.',
    properties: [
      property(
        'filters / onRemoveFilter / resultLabel',
        'active filters / removal callback / result text',
        'required / required / none',
        'The host owns filter values and the result count text.'
      )
    ]
  },
  {
    accessibility: 'Hidden at zero; count changes are announced politely.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun FileSelectionBar() {
    var selected by remember { mutableStateOf(setOf("report", "notes", "logo")) }
    LumenSelectionBar(
        count = selected.size,
        onClear = { selected = emptySet() }
    ) {
        LumenButton(
            onClick = { selected = emptySet() },
            intent = LumenButtonIntent.Secondary,
            size = LumenControlSize.Sm
        ) { LumenText("Archive") }
    }
}`,
          description:
            'A bulk-action bar that shows the selected count with archive and clear actions and hides at zero.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct SelectionBarExample: View {
    @State private var selected: Set<String> = ["brief", "notes", "photo"]

    var body: some View {
        List(["brief", "notes", "photo"], id: \\.self) { Text(verbatim: $0) }
            .safeAreaInset(edge: .bottom) {
                LumenSelectionBar(count: selected.count, onClear: { selected.removeAll() }) {
                    LumenButton("Archive", intent: .secondary, size: .sm) {}
                    LumenButton("Delete", intent: .quiet, tone: .danger, size: .sm) {}
                }
                .padding(.horizontal, LumenSpacing.lg)
            }
    }
}`,
          description:
            'A bulk-action bar pinned above the bottom safe area that counts selected files and clears them.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenButton, LumenSelectionBar } from '@santi020k/lumen-react-native'

interface FileSelectionBarProps {
  selected: number
  onArchive: () => void
  onClear: () => void
}

export function FileSelectionBar({ selected, onArchive, onClear }: FileSelectionBarProps) {
  return (
    <LumenSelectionBar
      count={selected}
      label={{ one: '{count} file selected', other: '{count} files selected' }}
      onClear={onClear}
      actions={
        <LumenButton intent="secondary" size="sm" onPress={onArchive}>
          Archive
        </LumenButton>
      }
    />
  )
}`,
          description: 'Bulk file actions that appear while files are selected and announce the count politely.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenSelectionBar', apple: 'LumenSelectionBar', 'react-native': 'LumenSelectionBar' },
    guidance: 'Pin it to the bottom of the list screen while items are selected.',
    name: 'Selection bar',
    slug: 'selection-bar',
    summary: 'Show bulk actions for selected items.',
    properties: [
      property(
        'count / onClear / label',
        'selected items / clear callback / count text',
        'required / none / {count} selected',
        'Pin it to the bottom of the list screen while items are selected.'
      )
    ]
  },
  {
    accessibility: 'Filename and metadata read as one element; busy state is exposed.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ReportAttachment() {
    var uploading by remember { mutableStateOf(true) }
    LumenAttachment(
        name = "Quarterly report.pdf",
        meta = if (uploading) "Uploading · 68%" else "2.4 MB · PDF",
        icon = LumenIcons.FileText,
        busy = uploading,
        onClick = { uploading = false },
        trailing = {
            LumenIconButton(LumenIcons.Download, "Download Quarterly report.pdf", onClick = {}, size = LumenControlSize.Sm)
        }
    )
}`,
          description: 'A file row with a leading file icon, its size, a download action, and a busy upload sweep.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct AttachmentExample: View {
    var body: some View {
        VStack(spacing: LumenSpacing.md) {
            LumenAttachment("Quarterly report.pdf", meta: "PDF · 2.4 MB", action: {}) {
                LumenIconButton(name: .download, label: "Download Quarterly report.pdf", size: .sm) {}
            }
            LumenAttachment("Launch photo.heic", meta: "Uploading · 64%", icon: .image, busy: true) {
                LumenIconButton(name: .x, label: "Cancel upload", size: .sm) {}
            }
        }
    }
}`,
          description: 'A pressable file row with a download action and an image upload in progress.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenAttachment, LumenIconButton } from '@santi020k/lumen-react-native'
import { LumenDownloadIconGraphic } from '@santi020k/lumen-react-native/icons/download'

export function ReportAttachment({ onOpen, onDownload }: { onOpen: () => void; onDownload: () => void }) {
  return (
    <LumenAttachment
      name="Quarterly-report-2026.pdf"
      meta="PDF · 2.4 MB"
      onPress={onOpen}
      trailing={
        <LumenIconButton label="Download Quarterly-report-2026.pdf" icon={LumenDownloadIconGraphic} size="sm" onPress={onDownload} />
      }
    />
  )
}`,
          description: 'A pressable PDF attachment with its size and a separate download action.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenAttachment', apple: 'LumenAttachment', 'react-native': 'LumenAttachment' },
    guidance: 'Use a pressable attachment to open the file with the platform viewer.',
    name: 'Attachment',
    slug: 'attachment',
    summary: 'Show a file with its name, metadata, and actions.',
    properties: [
      property(
        'name / meta / busy',
        'filename / size or type / upload state',
        'required / none / false',
        'Use a pressable attachment to open the file with the platform viewer.'
      )
    ]
  },
  {
    accessibility: 'Named list; each row keeps its own actions.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun ProjectFiles() {
    var files by remember { mutableStateOf(listOf("Brand guidelines.pdf", "Interview notes.md")) }
    LumenAttachmentList(label = "Project files") {
        files.forEach { file ->
            key(file) {
                LumenAttachment(
                    name = file,
                    meta = "Added today",
                    trailing = { LumenIconButton(LumenIcons.X, "Remove $file", onClick = { files = files - file }, size = LumenControlSize.Sm) }
                )
            }
        }
    }
}`,
          description: 'A named, framed list of attachments separated by hairlines, each with its own remove action.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct AttachmentListExample: View {
    var body: some View {
        LumenAttachmentList("Project files") {
            LumenAttachment("Brand guidelines.pdf", meta: "PDF · 8.1 MB", action: {}) {
                LumenIconButton(name: .download, label: "Download Brand guidelines.pdf", size: .sm) {}
            }
            LumenAttachment("Hero image.png", meta: "Uploading · 32%", icon: .image, busy: true)
            LumenAttachment("Release notes.md", meta: "Markdown · 12 KB", icon: .fileText)
        }
    }
}`,
          description: 'Three project files in one framed list separated by hairline dividers.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenAttachment, LumenAttachmentList } from '@santi020k/lumen-react-native'
import { LumenFileTextIconGraphic } from '@santi020k/lumen-react-native/icons/file-text'
import { LumenImageIconGraphic } from '@santi020k/lumen-react-native/icons/image'

export function ProjectFiles() {
  return (
    <LumenAttachmentList label="Project files">
      <LumenAttachment name="Design-system.fig" meta="Figma · 8.1 MB" />
      <LumenAttachment busy icon={LumenImageIconGraphic} name="Onboarding-flow.png" meta="Uploading · 32%" />
      <LumenAttachment icon={LumenFileTextIconGraphic} name="Release-notes.md" meta="Text · 4 KB" />
    </LumenAttachmentList>
  )
}`,
          description: 'Project files in one framed list, with one image still uploading.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenAttachmentList', apple: 'LumenAttachmentList', 'react-native': 'LumenAttachmentList' },
    guidance: 'Use it for message or form attachments.',
    name: 'Attachment list',
    slug: 'attachment-list',
    summary: 'Group attachments in one framed list.',
    properties: [
      property(
        'label / attachments',
        'list name / rows',
        'required / required',
        'Use it for message or form attachments.'
      )
    ]
  },
  {
    accessibility: "Decorative by default; put the count in the anchor's name.",
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun NotificationsButton() {
    var unread by remember { mutableIntStateOf(3) }
    LumenFloatingBadge(count = unread) {
        LumenIconButton(
            name = LumenIcons.Bell,
            contentDescription = "Notifications, $unread unread",
            onClick = { unread = 0 },
            intent = LumenButtonIntent.Outline
        )
    }
}`,
          description: 'A decorative unread count on a notifications button whose accessible name carries the count.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct FloatingBadgeExample: View {
    var body: some View {
        HStack(spacing: LumenSpacing.xl) {
            LumenFloatingBadge(count: 12) {
                LumenIconButton(name: .mail, label: "Inbox, 12 unread", intent: .outline) {}
            }
            LumenFloatingBadge(count: 120) {
                LumenIconButton(name: .bell, label: "Alerts, more than 99", intent: .outline) {}
            }
        }
    }
}`,
          description: 'An inbox button with an unread count and an alerts button whose count caps at 99+.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenFloatingBadge, LumenIconButton } from '@santi020k/lumen-react-native'
import { LumenBellIconGraphic } from '@santi020k/lumen-react-native/icons/bell'

export function NotificationsButton({ unread, onPress }: { unread: number; onPress: () => void }) {
  return (
    <LumenFloatingBadge count={unread}>
      <LumenIconButton
        intent="outline"
        label={\`Notifications, \${unread} unread\`}
        icon={LumenBellIconGraphic}
        onPress={onPress}
      />
    </LumenFloatingBadge>
  )
}`,
          description: 'A notification button with an unread count over its corner, capped at 99+.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenFloatingBadge', apple: 'LumenFloatingBadge', 'react-native': 'LumenFloatingBadge' },
    guidance: 'Cap large counts, such as 99+.',
    name: 'Floating badge',
    slug: 'floating-badge',
    summary: 'Overlay a count on an icon button or avatar.',
    properties: [
      property(
        'count / max / content',
        'number / cap / anchor',
        'required / 99 / required',
        'Cap large counts, such as 99+.'
      )
    ]
  },
  {
    accessibility: 'Named group; each stat keeps its own summary.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun StorePerformance() {
    LumenStatGroup(label = "Store performance") {
        LumenStat(
            label = "Revenue",
            value = "$48.2K",
            trend = LumenStatTrend("12%", LumenStatTrendDirection.Up, LumenMetricTone.Success)
        )
        LumenStat(label = "Orders", value = "1,204")
        LumenStat(label = "Refund rate", value = "1.4%")
    }
}`,
          description: 'A named group of store metrics that fits as many 160 dp columns as the width allows.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct StatGroupExample: View {
    var body: some View {
        LumenStatGroup("Workspace usage", dividers: true) {
            LumenStat("Projects", value: "42")
            LumenStat("Members", value: "18")
            LumenStat("Storage", value: "64%")
            LumenStat("Builds", value: "312")
        }
    }
}`,
          description: 'Four workspace stats on one framed surface divided by hairlines.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenStat, LumenStatGroup } from '@santi020k/lumen-react-native'

export function SupportStats() {
  return (
    <LumenStatGroup dividers label="Support">
      <LumenStat label="Open tickets" value="38" detail="Last 7 days" />
      <LumenStat label="Median reply" value="1h 12m" trend={{ direction: 'down', label: '8 min', tone: 'success' }} />
      <LumenStat label="Satisfaction" value="96%" />
      <LumenStat label="Escalations" value="5" trend={{ direction: 'up', label: '2', tone: 'danger' }} />
    </LumenStatGroup>
  )
}`,
          description: 'Four support metrics in one divided frame that adapts its columns to the width.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenStatGroup', apple: 'LumenStatGroup', 'react-native': 'LumenStatGroup' },
    guidance: 'Use dividers to join the stats into one frame.',
    name: 'Stat group',
    slug: 'stat-group',
    summary: 'Lay out related stats in an adaptive grid.',
    properties: [
      property(
        'label / dividers / minimumWidth',
        'group name / joined frame / column width',
        'required / false / 160',
        'Use dividers to join the stats into one frame.'
      )
    ]
  },
  {
    accessibility: 'Ordered list; markers are decorative and titles are headings.',
    category: 'Layout',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun SetupSteps() {
    LumenSteps(
        steps = listOf(
            LumenStepsItem("Install the package", "Add com.santi020k:lumen-compose to your app module."),
            LumenStepsItem("Wrap your app", "Call LumenTheme at the root of your content."),
            LumenStepsItem("Compose your screens", "Build every screen from Lumen components.")
        ),
        layout = LumenStepsLayout.Rail
    )
}`,
          description: 'An ordered setup guide with headings, body text, and a rail joining each numbered marker.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct StepsExample: View {
    private let steps = [
        LumenStep(title: "Add the package", body: "Add LumenUI with Swift Package Manager."),
        LumenStep(title: "Apply a theme", body: "Wrap your root view with a Lumen theme."),
        LumenStep(title: "Ship it")
    ]

    var body: some View {
        LumenSteps(steps, layout: .rail)
    }
}`,
          description: 'Three quick-start steps joined by a rail, numbered from 1.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenSteps } from '@santi020k/lumen-react-native'

const setupSteps = [
  { id: 'install', title: 'Install Lumen', body: 'Run the installer for your package manager.' },
  { id: 'provider', title: 'Add the provider', body: 'Wrap the app in LumenProvider and choose a theme.' },
  { id: 'build', title: 'Build your first screen', body: 'Import components from the root entry point.' }
]

export function GetStarted() {
  return <LumenSteps label="Get started" layout="rail" steps={setupSteps} />
}`,
          description: 'Three numbered setup steps joined by a rail.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenSteps', apple: 'LumenSteps', 'react-native': 'LumenSteps' },
    guidance: 'Use it for setup guides. Use a stepper for a stateful workflow.',
    name: 'Steps',
    slug: 'steps',
    summary: 'Show numbered instructions with titles and bodies.',
    properties: [
      property(
        'steps / start / layout',
        'items / first number / list or rail',
        'required / 1 / list',
        'Use it for setup guides.'
      )
    ]
  },
  {
    accessibility: 'The trigger exposes expanded state; actions are named and close the menu.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun CreateSpeedDial() {
    var last by remember { mutableStateOf<String?>(null) }
    LumenSpeedDial(
        actions = listOf(
            LumenSpeedDialAction("New note", LumenIcons.Pencil, "note"),
            LumenSpeedDialAction("Upload file", LumenIcons.Upload, "upload"),
            LumenSpeedDialAction("Invite people", LumenIcons.UserPlus, "invite")
        ),
        onAction = { value -> last = value },
        label = "Create"
    )
}`,
          description: 'A create button that expands upward into labeled actions and closes after one is chosen.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct SpeedDialExample: View {
    @State private var lastAction = "None"

    var body: some View {
        LumenSpeedDial("Create", actions: [
            LumenSpeedDialAction("New project", value: "project", icon: .folder),
            LumenSpeedDialAction("Upload file", value: "upload", icon: .upload),
            LumenSpeedDialAction("Invite member", value: "invite", icon: .userPlus)
        ]) { value in
            lastAction = value
        }
        .padding(LumenSpacing.lg)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
    }
}`,
          description: 'A create button in the bottom-trailing corner that opens three labelled actions upward.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenSpeedDial } from '@santi020k/lumen-react-native'
import { LumenFileTextIconGraphic } from '@santi020k/lumen-react-native/icons/file-text'
import { LumenFolderIconGraphic } from '@santi020k/lumen-react-native/icons/folder'
import { LumenUploadIconGraphic } from '@santi020k/lumen-react-native/icons/upload'

export function CreateMenu({ onCreate }: { onCreate: (kind: string) => void }) {
  return (
    <LumenSpeedDial
      label="Create"
      actions={[
        { icon: LumenFileTextIconGraphic, label: 'New document', value: 'document' },
        { icon: LumenFolderIconGraphic, label: 'New folder', value: 'folder' },
        { icon: LumenUploadIconGraphic, label: 'Upload file', value: 'upload' }
      ]}
      onAction={onCreate}
    />
  )
}`,
          description: 'A floating create button that expands three labeled actions upward and closes after a choice.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenSpeedDial', apple: 'LumenSpeedDial', 'react-native': 'LumenSpeedDial' },
    guidance: 'Keep it to a few related create actions.',
    name: 'Speed dial',
    slug: 'speed-dial',
    summary: 'Expand a floating action button into labeled actions.',
    properties: [
      property(
        'actions / onAction / direction',
        'items / selection callback / expansion side',
        'required / required / up',
        'Keep it to a few related create actions.'
      )
    ]
  }
]

const utilityDefinitions: ComponentDefinition[] = [
  {
    accessibility: 'Assistive technology reads only the final formatted value.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `@Composable
fun UsageFigures(revenue: Double, requests: Long) {
    val figure = TextStyle(fontSize = 32.sp, fontWeight = FontWeight.SemiBold)
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenText("Monthly revenue", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenAnimatedNumber(value = revenue, prefix = "$", style = figure)
        LumenText("API requests", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenAnimatedNumber(
            value = requests.toDouble(),
            variant = LumenAnimatedNumberVariant.Odometer,
            style = figure
        )
    }
}`,
          description:
            'A revenue figure that counts up and a request total that rolls each digit on an odometer reel, both easing from the shown value when the data changes.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct RevenueMetrics: View {
    var body: some View {
        HStack(spacing: LumenSpacing.xl) {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                LumenText("Monthly revenue", variant: .caption, tone: .muted)
                LumenAnimatedNumber(48_250, prefix: "$")
                    .font(.title.weight(.semibold))
            }
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                LumenText("Shipping since", variant: .caption, tone: .muted)
                LumenAnimatedNumber(2014, grouping: false, variant: .odometer)
                    .font(.title.weight(.semibold))
            }
        }
    }
}`,
          description:
            'Two dashboard metrics: a revenue figure that counts up from zero and a founding year that rolls in on odometer reels.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenAnimatedNumber, LumenCard, LumenText } from '@santi020k/lumen-react-native'

export const DeploySuccess = ({ rate }: { rate: number }) => (
  <LumenCard padding="lg">
    <LumenText tone="muted" variant="caption">
      Deploy success
    </LumenText>
    <LumenAnimatedNumber decimals={1} suffix="%" textVariant="title" value={rate} />
    <LumenAnimatedNumber grouping={false} value={2014} variant="odometer" />
  </LumenCard>
)`,
          description:
            'Counts a formatted metric up, or rolls odometer reels, while assistive technology reads only the final value.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenAnimatedNumber', apple: 'LumenAnimatedNumber', 'react-native': 'LumenAnimatedNumber' },
    guidance:
      'Use it for headline metrics. Keep the final value meaningful on its own, because reduced motion shows it at once.',
    name: 'Animated number',
    slug: 'animated-number',
    summary: 'Count a formatted number up, or roll odometer reels, the first time it appears.',
    properties: [
      property(
        'value / variant / duration',
        'final number / count or odometer / motion length',
        'required / count / slow (count), scene (odometer)',
        'Use it for headline metrics.'
      )
    ]
  },
  {
    accessibility: 'A titled section whose rows read the field, its state, and both values in order.',
    category: 'Data display',
    examples: {
      android: [
        {
          code: `@Composable
fun PlanChangeReview(onConfirm: () -> Unit, onEdit: () -> Unit) {
    LumenChangeSummary(
        items = listOf(
            LumenChangeSummaryItem("plan", "Plan", before = "Starter", after = "Team", changed = true),
            LumenChangeSummaryItem("seats", "Seats", before = "5", after = "12", changed = true),
            LumenChangeSummaryItem("billing", "Billing cycle", before = "Monthly", after = "Monthly", changed = false)
        ),
        label = "Review changes",
        summary = "2 of 3 fields changed"
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenButton(onClick = onConfirm, size = LumenControlSize.Sm) { LumenText("Confirm changes") }
            LumenButton(onClick = onEdit, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) { LumenText("Edit") }
        }
    }
}`,
          description:
            'A review step that lists each edited field with a Changed or Unchanged pill and its before and after values, followed by confirm and edit actions.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct PlanChangeReview: View {
    var body: some View {
        LumenChangeSummary("Review changes", items: [
            LumenChangeSummaryItem(id: "owner", label: "Owner", before: "Alice", after: "Bob", changed: true),
            LumenChangeSummaryItem(id: "status", label: "Status", before: "Active", after: "Active", changed: false),
            LumenChangeSummaryItem(id: "renewal", label: "Renewal", before: "Monthly", after: "Yearly", changed: true)
        ], summary: "2 changed fields")
    }
}`,
          description:
            'A plan change review that strikes through the old owner and renewal values and keeps the unchanged status muted.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { LumenChangeSummary } from '@santi020k/lumen-react-native'

export const ReviewChanges = () => (
  <LumenChangeSummary
    items={[
      { after: 'Bob', before: 'Alice', changed: true, id: 'owner', label: 'Owner' },
      { after: 'Active', before: 'Active', changed: false, id: 'status', label: 'Status' }
    ]}
    label="Review changes"
    summary="1 changed field"
  />
)`,
          description:
            'Lists the before and after values of the fields the host reports, striking changed values and muting unchanged ones.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenChangeSummary', apple: 'LumenChangeSummary', 'react-native': 'LumenChangeSummary' },
    guidance: 'The host decides what changed and writes the summary text. Use it on confirmation and audit screens.',
    name: 'Change summary',
    slug: 'change-summary',
    summary: 'Review before and after values for the changes the host reports.',
    properties: [
      property(
        'items / label / summary',
        'changed fields / heading / count text',
        'required / Changes / none',
        'The host decides what changed and writes the summary text.'
      )
    ]
  },
  {
    accessibility: 'A named toolbar; each control keeps its own name and pressed state.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `@Composable
fun EditorToolbars(onUndo: () -> Unit, onRedo: () -> Unit, onPublish: () -> Unit) {
    var italic by remember { mutableStateOf(false) }
    var underline by remember { mutableStateOf(false) }
    var lists by remember { mutableStateOf(setOf("bullets")) }

    LumenToolbar(label = "Text formatting") {
        LumenToggleButton("Italic", italic, { italic = it }, icon = LumenIcons.Italic, iconOnly = true)
        LumenToggleButton("Underline", underline, { underline = it }, icon = LumenIcons.Underline, iconOnly = true)
        LumenDivider()
        LumenToggleGroup(
            label = "Lists",
            items = listOf(
                LumenToggleOption("bullets", "Bullets", LumenIcons.List),
                LumenToggleOption("numbers", "Numbers", LumenIcons.ListOrdered)
            ),
            pressed = lists,
            onPressedChange = { lists = it }
        )
    }
    LumenToolbar(label = "Draft") {
        LumenIconButton(LumenIcons.Undo2, "Undo", onClick = onUndo)
        LumenIconButton(LumenIcons.Redo2, "Redo", onClick = onRedo)
        LumenDivider()
        LumenButton(onClick = onPublish) { LumenText("Publish") }
    }
}`,
          description:
            'A text formatting toolbar with compact icon toggles, a separator, and a list toggle group, plus a draft toolbar with undo, redo, and labeled actions.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenIcons
import LumenUI
import SwiftUI

struct FormattingToolbar: View {
    @State private var italic = true
    @State private var strikethrough = false
    @State private var code = false

    var body: some View {
        LumenToolbar("Text formatting") {
            LumenButtonGroup {
                LumenToggleButton("Italic", isPressed: $italic, icon: .italic, iconOnly: true)
                LumenToggleButton("Strikethrough", isPressed: $strikethrough, icon: .strikethrough, iconOnly: true)
                LumenToggleButton("Inline code", isPressed: $code, icon: .code, iconOnly: true)
            }
            LumenDivider()
            LumenIconButton(name: .link, label: "Insert link") {}
            LumenDivider()
            LumenButton(intent: .quiet, action: {}) {
                HStack(spacing: 6) {
                    LumenIcon(name: .messageSquarePlus, size: .sm)
                    Text("Comment")
                }
            }
        }
    }
}`,
          description:
            'A text formatting toolbar with grouped style toggles, a hairline separator, a link button and a labelled Comment action.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import {
  LumenButton,
  LumenDivider,
  LumenIconButton,
  LumenToggleButton,
  LumenToolbar
} from '@santi020k/lumen-react-native'
import { LumenItalicIconGraphic } from '@santi020k/lumen-react-native/icons/italic'
import { LumenLetterBIconGraphic } from '@santi020k/lumen-react-native/icons/letter-b'
import { LumenLinkIconGraphic } from '@santi020k/lumen-react-native/icons/link'

export const FormattingToolbar = ({ onComment, onLink }: { onComment: () => void; onLink: () => void }) => {
  const [bold, setBold] = useState(false)
  const [italic, setItalic] = useState(false)

  return (
    <LumenToolbar label="Text formatting">
      <LumenToggleButton icon={LumenLetterBIconGraphic} iconOnly label="Bold" onPressedChange={setBold} pressed={bold} />
      <LumenToggleButton icon={LumenItalicIconGraphic} iconOnly label="Italic" onPressedChange={setItalic} pressed={italic} />
      <LumenDivider />
      <LumenIconButton label="Insert link" icon={LumenLinkIconGraphic} onPress={onLink} />
      <LumenDivider />
      <LumenButton intent="quiet" onPress={onComment}>
        Comment
      </LumenButton>
    </LumenToolbar>
  )
}`,
          description: 'Frames compact buttons and toggles in one named row or column, split by dividers.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenToolbar', apple: 'LumenToolbar', 'react-native': 'LumenToolbar' },
    guidance:
      'Split related controls with separators. Keep labels short, and use icon buttons with names for dense editors.',
    name: 'Toolbar',
    slug: 'toolbar',
    summary: 'Group compact buttons and toggles in one framed row or column.',
    properties: [
      property(
        'label / orientation / content',
        'accessible name / row or column / controls',
        'Toolbar / horizontal / required',
        'Split related controls with separators.'
      )
    ]
  },
  {
    accessibility: 'Named Toggle color theme; the dark scheme reads as pressed.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `@Composable
fun App() {
    val systemDark = isSystemInDarkTheme()
    var darkTheme by rememberSaveable { mutableStateOf(systemDark) }
    LumenTheme(darkTheme = darkTheme) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            LumenText("Appearance", variant = LumenTextVariant.Label)
            LumenThemeToggle(darkTheme = darkTheme, onDarkThemeChange = { darkTheme = it })
        }
    }
}`,
          description: 'A round sun and moon button that switches the app between its light and dark Lumen themes.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct AppearanceSetting: View {
    @State private var scheme: LumenColorScheme = .light

    var body: some View {
        HStack(spacing: LumenSpacing.md) {
            LumenThemeToggle(scheme: $scheme)
            LumenText("Change the site theme", tone: .soft)
        }
        .lumenTheme(scheme == .dark ? .dark : .light)
    }
}`,
          description: 'A round sun and moon button that switches the app between the light and dark Lumen themes.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenProvider, LumenThemeToggle } from '@santi020k/lumen-react-native'

export const AppearanceSwitch = () => {
  const [scheme, setScheme] = useState<'dark' | 'light'>('light')

  return (
    <LumenProvider scheme={scheme}>
      <LumenThemeToggle onSchemeChange={setScheme} scheme={scheme} />
    </LumenProvider>
  )
}`,
          description: 'A round button that asks the host to switch between the light and dark scheme.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenThemeToggle', apple: 'LumenThemeToggle', 'react-native': 'LumenThemeToggle' },
    guidance: 'The host owns the scheme and applies it. Use a segmented control when people also need a system option.',
    name: 'Theme toggle',
    slug: 'theme-toggle',
    summary: 'Switch between the light and dark scheme with one round button.',
    properties: [
      property(
        'scheme / onSchemeChange / label',
        'current scheme / change callback / accessible name',
        'required / required / Toggle color theme',
        'The host owns the scheme and applies it.'
      )
    ]
  },
  {
    accessibility: 'The label reads the current and the next language.',
    category: 'Actions',
    examples: {
      android: [
        {
          code: `private val appLocales = listOf(
    LumenLocaleOption("English", "en"),
    LumenLocaleOption("Español", "es"),
    LumenLocaleOption("Français", "fr")
)

@Composable
fun LanguageSwitcher(language: String, onLanguageChange: (String) -> Unit) {
    LumenLanguageToggle(
        value = language,
        onValueChange = onLanguageChange,
        locales = appLocales
    )
}`,
          description:
            'A pill that shows the next language and switches the app to it, cycling through English, Español, and Français.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct LanguageSetting: View {
    @State private var language = "en"

    var body: some View {
        LumenLanguageToggle(value: $language, locales: [
            LumenLocaleOption("English", value: "en"),
            LumenLocaleOption("Español", value: "es")
        ])
        .environment(\\.locale, Locale(identifier: language))
    }
}`,
          description:
            'A pill that shows the next language, tagged with its language identifier, and cycles the app between English and Spanish.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenLanguageToggle } from '@santi020k/lumen-react-native'

export const LanguageSwitch = () => {
  const [locale, setLocale] = useState('en')

  return (
    <LumenLanguageToggle
      locales={[
        { label: 'English', value: 'en' },
        { label: 'Español', value: 'es' }
      ]}
      onValueChange={setLocale}
      value={locale}
    />
  )
}`,
          description:
            'A pill that cycles to the next locale, shows it, and names the change for assistive technology.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenLanguageToggle', apple: 'LumenLanguageToggle', 'react-native': 'LumenLanguageToggle' },
    guidance: 'Use it for two or three locales. The host applies the locale; use a select for longer lists.',
    name: 'Language toggle',
    slug: 'language-toggle',
    summary: 'Cycle to the next locale with a pill that shows that locale.',
    properties: [
      property(
        'value / locales / labelTemplate',
        'current locale / label and value pairs / accessible name template',
        'first locale / English, Español / Change language from {current} to {next}',
        'Use it for two or three locales.'
      )
    ]
  },
  {
    accessibility: 'The toggle exposes expanded state, and loading, hiding, and copy results are announced.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `@Composable
fun DeveloperCredentials(apiKey: String, repository: CredentialsRepository) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        LumenSecretValue(label = "API key", value = apiKey)
        LumenSecretValue(
            label = "Webhook signing secret",
            loadValue = { repository.revealWebhookSecret() },
            autoHideAfterMillis = 30_000L,
            maskLength = 12
        )
    }
}`,
          description:
            'A masked API key the user can reveal and copy, and a webhook secret fetched on demand that hides again after 30 seconds.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ApiKeyField: View {
    let loadKey: @MainActor () async throws -> String
    @State private var loadFailed = false

    var body: some View {
        LumenSecretValue("Sandbox API key", loadValue: loadKey, autoHideAfter: 30,
                         onLoadError: { _ in loadFailed = true })
    }
}`,
          description:
            'A sandbox API key that loads on reveal, hides itself after 30 seconds and copies to a concealed pasteboard item.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import * as Clipboard from 'expo-clipboard'
import { LumenSecretValue } from '@santi020k/lumen-react-native'

export const ApiKeyField = ({ fetchKey }: { fetchKey: () => Promise<string> }) => (
  <LumenSecretValue
    autoHideAfter={30_000}
    label="Sandbox API key"
    loadValue={fetchKey}
    onCopy={Clipboard.setStringAsync}
  />
)`,
          description:
            'Masks a value such as an API key behind show, hide, and copy actions, loading it on demand and hiding it again.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenSecretValue', apple: 'LumenSecretValue', 'react-native': 'LumenSecretValue' },
    guidance:
      'Load secrets on demand with loadValue and hide them after a delay. The mask never shows the value length.',
    name: 'Secret value',
    slug: 'secret-value',
    summary: 'Show a masked value, such as an API key, with show, hide, and copy actions.',
    properties: [
      property(
        'label / value or loadValue / autoHideAfter',
        'field name / secret or loader / auto-hide delay',
        'required / required / never',
        'Load secrets on demand with loadValue and hide them after a delay.'
      )
    ]
  },
  {
    accessibility: 'A named list whose options expose selected and disabled states.',
    category: 'Forms',
    examples: {
      android: [
        {
          code: `private val channels = listOf(
    LumenListBoxOption("Email", "email", section = "Messaging", description = "Daily digest at 9:00"),
    LumenListBoxOption("Push notification", "push", section = "Messaging"),
    LumenListBoxOption("SMS", "sms", disabled = true, section = "Messaging", description = "Needs a verified number"),
    LumenListBoxOption("Slack", "slack", section = "Integrations")
)

@Composable
fun NotificationChannelPicker() {
    var channel by rememberSaveable { mutableStateOf(listOf("push")) }
    LumenListBox(
        label = "Notification channel",
        options = channels,
        value = channel,
        onValueChange = { channel = it }
    )
}`,
          description:
            'An always-visible notification channel list grouped into sections, with one selected option and a disabled option that explains why.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct ReviewerPicker: View {
    @State private var reviewers: Set<String> = ["amina"]

    var body: some View {
        LumenListBox("Reviewers", selection: $reviewers, options: [
            LumenListBoxOption("Amina", value: "amina", section: "Design"),
            LumenListBoxOption("Luca", value: "luca", section: "Design"),
            LumenListBoxOption("Theo", value: "theo", section: "Engineering", description: "Engineering lead"),
            LumenListBoxOption("Priya", value: "priya", disabled: true, section: "Engineering",
                               description: "Out until Monday")
        ])
    }
}`,
          description:
            'An always-visible reviewer list grouped into Design and Engineering sections with one member selected.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import { useState } from 'react'
import { LumenListBox } from '@santi020k/lumen-react-native'

export const TeamPicker = () => {
  const [members, setMembers] = useState<string[]>(['amina'])

  return (
    <LumenListBox
      label="Team members"
      multiple
      onValueChange={setMembers}
      options={[
        { label: 'Amina', section: 'Design', value: 'amina' },
        { label: 'Luca', section: 'Design', value: 'luca' },
        { label: 'Theo', section: 'Engineering', value: 'theo' }
      ]}
      value={members}
    />
  )
}`,
          description:
            'Keeps options visible in a scrolling list for single or multiple selection, with optional sections.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenListBox', apple: 'LumenListBox', 'react-native': 'LumenListBox' },
    guidance: 'Use it when options should stay visible. Use a select for long lists in tight space.',
    name: 'List box',
    slug: 'list-box',
    summary: 'Pick one or more options from an always-visible list.',
    properties: [
      property(
        'options / value / multiple',
        'options and sections / selected values / multiple selection',
        'required / none / false',
        'Use it when options should stay visible.'
      )
    ]
  },
  {
    accessibility: 'Toasts announce by tone, pause while touched, and keep a named dismiss button.',
    category: 'Feedback',
    examples: {
      android: [
        {
          code: `@Composable
fun UploadScreen(upload: suspend () -> Unit) {
    val toasts = rememberLumenToastViewportState()
    val scope = rememberCoroutineScope()

    fun startUpload() {
        scope.launch {
            try {
                upload()
                toasts.show("Upload complete", "Your files are ready to share.", LumenBannerVariant.Success)
            } catch (failure: IOException) {
                toasts.show(
                    title = "Upload failed",
                    description = "Check your connection and try again.",
                    variant = LumenBannerVariant.Destructive,
                    action = LumenToastAction("Retry") { startUpload() }
                )
            }
        }
    }

    Box(Modifier.fillMaxSize()) {
        LumenButton(onClick = { startUpload() }, modifier = Modifier.padding(LumenSpacing.Lg)) {
            LumenText("Upload files")
        }
        LumenToastViewport(toasts)
    }
}`,
          description:
            'A screen-level toast stack that shows a success toast after saving and a destructive toast with a Retry action when an upload fails.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      apple: [
        {
          code: `import LumenUI
import SwiftUI

struct SyncScreen: View {
    @StateObject private var toasts = LumenToastQueue()

    var body: some View {
        VStack(spacing: LumenSpacing.md) {
            LumenButton("Save") {
                toasts.show("Changes saved", description: "Your edits are live.", variant: .success)
            }
            LumenButton("Pause sync", intent: .outline) {
                toasts.show("Sync paused", variant: .warning, duration: 0,
                            action: LumenToastAction("Resume") {
                                toasts.show("Sync resumed", variant: .success)
                            })
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .lumenToastViewport(toasts, placement: .bottomRight)
    }
}`,
          description:
            'An app-wide toast queue shown in the bottom-right corner, with a success toast and a persistent warning that offers a Resume action.',
          id: 'basic',
          label: 'Basic'
        }
      ],
      'react-native': [
        {
          code: `import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LumenButton, LumenToastViewport, useToast } from '@santi020k/lumen-react-native'

export const AppShell = ({ children }: { children: ReactNode }) => {
  const toast = useToast()
  const insets = useSafeAreaInsets()

  return (
    <View style={{ flex: 1 }}>
      {children}
      <LumenButton
        onPress={() =>
          toast.create({
            action: { label: 'Undo', onPress: () => undefined },
            description: 'Three files moved to the archive.',
            title: 'Archived'
          })
        }
      >
        Archive
      </LumenButton>
      <LumenToastViewport insets={insets} toast={toast} />
    </View>
  )
}`,
          description:
            'Stacks the `useToast` queue over the app inside the safe area, pausing toasts while they are touched or focused.',
          id: 'basic',
          label: 'Basic'
        }
      ]
    },
    exports: { android: 'LumenToastViewport', apple: 'LumenToastViewport', 'react-native': 'LumenToastViewport' },
    guidance:
      'Render one viewport at the app root and show toasts through its queue. Keep messages short and actions optional.',
    name: 'Toast viewport',
    slug: 'toast-viewport',
    summary: 'Stack timed notifications above the app inside the safe area.',
    properties: [
      property(
        'placement / maxCount / duration',
        'screen edge / visible toasts / auto-dismiss',
        'bottom-center / 3 / 5000 ms',
        'Render one viewport at the app root and show toasts through its queue.'
      )
    ]
  }
]

const nativeDefinitions: ComponentDefinition[] = [
  ...sharedDefinitions,
  ...additionalDefinitions,
  ...wearableInputDefinitions,
  ...advancedInputDefinitions,
  ...authenticationAndMediaDefinitions,
  ...composeProductDefinitions,
  ...catalogParityDefinitions,
  ...aiDefinitions,
  ...everydayDefinitions,
  ...dotDefinitions,
  ...workflowDefinitions,
  ...utilityDefinitions
]

const definedSlugs = new Set(nativeDefinitions.map(definition => definition.slug))
const arkuiAdditionalCategories: Record<string, NativeComponentCategory> = {
  accordion: 'Data display',
  popover: 'Actions',
  'toggle-button': 'Actions',
  'toggle-group': 'Actions',
  'checkbox-group': 'Forms',
  'checkbox-card': 'Forms',
  'radio-card': 'Forms',
  'field-set': 'Forms',
  'form-section': 'Forms',
  'form-actions': 'Forms',
  'choice-list': 'Forms',
  'tag-group': 'Data display',
  descriptions: 'Data display',
  'status-dot': 'Feedback',
  timer: 'Data display'
}
// Release integration can add another adapter's definition without duplicating the ArkUI entry.
for (const contract of nativeRegistry.components) {
  const example = arkuiComponentExamples[contract.id]
  if (example === undefined || definedSlugs.has(contract.id)) continue
  nativeDefinitions.push({
    accessibility: contract.accessibility,
    category: arkuiAdditionalCategories[contract.id] ?? 'Data display',
    examples: { harmonyos: example.code },
    exports: { harmonyos: example.exportName },
    guidance: contract.contract,
    name: example.exportName.slice('Lumen'.length).replace(/([a-z])([A-Z])/g, '$1 $2'),
    slug: contract.id,
    summary: contract.contract,
    properties: []
  })
}
export const nativeComponentDocs = nativeDefinitions.map(createComponent)

export const nativeComponentCategories: NativeComponentCategory[] = [
  'Foundations',
  'Actions',
  'Forms',
  'Layout',
  'Navigation',
  'Data display',
  'Feedback',
  'AI',
  'WidgetKit',
  'macOS utilities'
]

export const getNativeComponentsForPlatform = (platform: NativeCatalogPlatformId): NativeComponentDoc[] =>
  nativeComponentDocs.filter(component => component.implementations[platform])
