/**
 * Data for the quality dashboard: one row per web catalog component, with one evidence cell per quality
 * dimension.
 *
 * Every cell says what kind of evidence exists, and "missing" never means "passed". The inputs are:
 *
 * - Platform availability from the derived parity matrix.
 * - Documented keyboard interactions from the component docs, and native accessibility contracts from
 *   registry/native-components.json. Both describe intended behavior and count as documented, not verified.
 * - Automated checks: tests in the repository, listed below by file and title. The test suite for this module
 *   confirms that each file still contains its title. The dashboard records that a test exists, not the result
 *   of a particular run.
 * - Open checks: device, screen reader and performance checks the open backlog asks for, quoted from
 *   docs/feature-roadmap.md. They have no recorded result.
 * - CSS size, computed at build time from the generated core stylesheets: the component's parts joined in
 *   order, gzip level 9, without the shared foundation and before minification.
 * - JS size: the per-module limits and the measurements recorded in scripts/check-bundle-size.mjs. Those are
 *   module sizes, not page downloads.
 * - Adoption: the direct-import counts in the 7.2 follow-up of docs/archive/lumen-7-consumer-survey.md, parsed
 *   from the Markdown table.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

import consumerSurveySource from '../../../../docs/archive/lumen-7-consumer-survey.md?raw'
import sharedStringsData from '../../../../tokens/lumen.strings.json'

import { type ComponentDoc, componentDocs } from './docs'
import { type ParityAdapterId, type ParityCell, type ParityMatrix, parityMatrix, toContractId } from './parity-matrix'

export const qualityDimensionIds = [
  'keyboard',
  'accessibility',
  'assistiveTech',
  'rtl',
  'translation',
  'cssSize',
  'jsSize',
  'devicePerformance',
  'adoption'
] as const

export type QualityDimensionId = (typeof qualityDimensionIds)[number]

export type QualityEvidenceStatus = 'automated' | 'budgeted' | 'documented' | 'measured' | 'missing' | 'open'

export interface QualityStatusDefinition {
  description: string
  id: QualityEvidenceStatus
  label: string
  /** True only for a repository check or a recorded number. Documented, planned and missing are not verified. */
  verified: boolean
}

/** Strongest evidence first. */
export const qualityEvidenceStatuses: readonly QualityStatusDefinition[] = [
  {
    description:
      'A test in the repository covers this. The dashboard records that the test exists, not the result of one run.',
    id: 'automated',
    label: 'Automated check',
    verified: true
  },
  {
    description: 'A number recorded in the repository or computed from the source when the docs are built.',
    id: 'measured',
    label: 'Measured',
    verified: true
  },
  {
    description: 'CI enforces a size limit, but the repository records no measurement for it.',
    id: 'budgeted',
    label: 'Limit only',
    verified: false
  },
  {
    description: 'The docs or the native contract describe the behavior, but no check verifies it.',
    id: 'documented',
    label: 'Documented',
    verified: false
  },
  {
    description: 'The open backlog asks for this check. No result is recorded yet.',
    id: 'open',
    label: 'Check planned',
    verified: false
  },
  {
    description: 'The repository records nothing for this. Missing evidence is not a pass.',
    id: 'missing',
    label: 'No evidence',
    verified: false
  }
]

export interface QualityDimension {
  description: string
  id: QualityDimensionId
  label: string
}

export const qualityDimensions: readonly QualityDimension[] = [
  {
    description: 'Automated keyboard tests, or keyboard interactions documented on the component page.',
    id: 'keyboard',
    label: 'Keyboard'
  },
  {
    description: 'Automated accessibility tests, or the accessibility text of the matching native contract.',
    id: 'accessibility',
    label: 'Accessibility'
  },
  {
    description: 'Checks with VoiceOver, NVDA or TalkBack. None has a recorded result yet.',
    id: 'assistiveTech',
    label: 'Screen readers'
  },
  { description: 'Automated tests in a right-to-left direction.', id: 'rtl', label: 'RTL' },
  {
    description: 'Automated tests of localized labels, dates or numbers.',
    id: 'translation',
    label: 'Translation'
  },
  {
    description: 'Gzip size of the component stylesheet without the shared foundation, computed at build time.',
    id: 'cssSize',
    label: 'CSS size'
  },
  {
    description: 'Module limits and measurements from the bundle-size check. These are not page downloads.',
    id: 'jsSize',
    label: 'JS size'
  },
  {
    description: 'Frame times or responsiveness measured on phones. None has a recorded result yet.',
    id: 'devicePerformance',
    label: 'Device performance'
  },
  {
    description: 'Sibling repositories that import the component directly, from the 7.2 consumer scan.',
    id: 'adoption',
    label: 'Adoption'
  }
]

export interface QualityEvidenceSource {
  label: string
  /** Repository-relative path. */
  path: string
}

export interface QualityEvidenceCell {
  dimension: QualityDimensionId
  /** Empty only when the status is `missing`. */
  sources: readonly QualityEvidenceSource[]
  status: QualityEvidenceStatus
  summary: string
}

type TestedDimension = Extract<QualityDimensionId, 'accessibility' | 'keyboard' | 'rtl' | 'translation'>

/** A repository test. `title` is the test title, or the literal part of a template title, as written. */
export interface QualityAutomatedCheck {
  components: readonly string[]
  dimensions: readonly TestedDimension[]
  file: string
  scope: string
  title: string
}

type PlannedDimension = Extract<QualityDimensionId, 'assistiveTech' | 'devicePerformance'>

/** An open backlog item. `excerpt` appears in docs/feature-roadmap.md, ignoring line breaks. */
export interface QualityOpenCheck {
  components: readonly string[]
  dimensions: readonly PlannedDimension[]
  excerpt: string
  /** Partial results the backlog item already records. */
  note?: string
  section: string
}

export interface QualityJsMeasurement {
  gzip: number
  raw: number
  /** The revision the comment in scripts/check-bundle-size.mjs names, when it names one. */
  revision?: string
}

/** One enforced entry in scripts/check-bundle-size.mjs: a file, or a label for a synthetic consumer bundle. */
export interface QualityJsBudget {
  adapter: 'astro' | 'core' | 'elements' | 'react'
  /** Several components when one measurement covers them together. */
  components: readonly string[]
  entry: string
  gzipBudget: number
  /** Recorded only where the script's comments give both raw and gzip bytes. */
  measured?: QualityJsMeasurement
  rawBudget: number
}

export interface QualityCssMeasurement {
  gzipBytes: number
  parts: readonly string[]
  rawBytes: number
  stylesheet: string
}

export interface QualityAdoptionCount {
  /** True when the survey counts this component together with others in one row. */
  combined: boolean
  components: readonly string[]
  label: string
  /** The survey's examples cell, or its caveat when nothing was found. */
  note: string
  repositories: number
  scannedRepositories: number
}

export interface QualityPlatformCoverage {
  /** Adapters with a supported implementation. */
  available: readonly ParityAdapterId[]
  /** Parity cells in the order of `parityMatrix.adapters`; web-only components carry only web and Rust cells. */
  cells: readonly ParityCell[]
  nativeContractId?: string
  /** Single-platform native components registered under the same name. */
  nativeSymbols: readonly { adapterId: ParityAdapterId; symbol: string }[]
  /** Adapters with an experimental or pilot implementation. */
  prerelease: readonly ParityAdapterId[]
}

export interface QualityDashboardRow {
  adoption?: QualityAdoptionCount
  category: string
  css?: QualityCssMeasurement
  evidence: Readonly<Record<QualityDimensionId, QualityEvidenceCell>>
  href?: string
  js: readonly QualityJsBudget[]
  keyboardInteractionCount: number
  name: string
  platforms: QualityPlatformCoverage
}

/** Evidence that applies to the whole catalog rather than one component. */
export interface QualityCatalogNote {
  dimension: QualityDimensionId | 'assets'
  /** Appears in `source.path`, ignoring line breaks. */
  excerpt: string
  id: string
  source: QualityEvidenceSource
  status: QualityEvidenceStatus
  summary: string
}

export interface QualityDimensionSummary {
  counts: Readonly<Record<QualityEvidenceStatus, number>>
  dimension: QualityDimensionId
  /** Rows whose evidence is `automated` or `measured`. */
  verified: number
}

export interface QualityDashboardSummary {
  componentCount: number
  dimensions: readonly QualityDimensionSummary[]
  nativeOnlyContractCount: number
  sharedLabels: { count: number; locales: readonly string[] }
  surveyScannedRepositories: number
}

export interface QualityDashboard {
  catalogNotes: readonly QualityCatalogNote[]
  dimensions: readonly QualityDimension[]
  rows: readonly QualityDashboardRow[]
  statuses: readonly QualityStatusDefinition[]
  summary: QualityDashboardSummary
}

export interface QualityDashboardSources {
  automatedChecks: readonly QualityAutomatedCheck[]
  catalogNotes: readonly QualityCatalogNote[]
  componentDocs: readonly ComponentDoc[]
  /** Generated core component stylesheets by file name without `.css`. */
  componentStyles: ReadonlyMap<string, string>
  consumerSurvey: string
  gzipSize: (text: string) => number
  jsBudgets: readonly QualityJsBudget[]
  openChecks: readonly QualityOpenCheck[]
  parity: ParityMatrix
  sharedStrings: unknown
  /** Generated core style parts by file name without `.css`. */
  styleParts: ReadonlyMap<string, string>
}

const elementsAxe = 'Elements markup in jsdom with axe-core; color contrast is excluded'
const elementsAxeFile = 'packages/elements/src/a11y.test.ts'
const browserScope = 'Playwright on the docs preview'

const axeCheck = (component: string, title: string): QualityAutomatedCheck => ({
  components: [component],
  dimensions: ['accessibility'],
  file: elementsAxeFile,
  scope: elementsAxe,
  title
})

const keyboardCheck = (components: readonly string[], title: string): QualityAutomatedCheck => ({
  components,
  dimensions: ['keyboard'],
  file: 'tests/a11y/component-interactions.spec.ts',
  scope: browserScope,
  title
})

export const qualityAutomatedChecks: readonly QualityAutomatedCheck[] = [
  {
    components: ['AmountField'],
    dimensions: ['keyboard'],
    file: 'tests/a11y/consumer-compatibility.spec.ts',
    scope: 'React form with Colombian peso formatting',
    title: 'whole-peso amounts submit canonical digits and reset to the default'
  },
  keyboardCheck(['Combobox'], 'Combobox filters and commits a keyboard selection'),
  keyboardCheck(['Cascader'], 'Cascader keeps parent-first columns, switches branches, and reopens after selection'),
  keyboardCheck(['SpeedDial'], 'SpeedDial supports trigger, menu, and dismissal keyboard behavior'),
  keyboardCheck(['ContextMenu'], 'ContextMenu opens from the keyboard and closes with Escape'),
  keyboardCheck(['DropdownMenu'], 'DropdownMenu closes from Escape and nested menu-item artwork'),
  keyboardCheck(['NavigationMenu'], 'NavigationMenu preserves ordinary link Tab order'),
  keyboardCheck(['RadioGroup'], 'RadioGroup changes selection with arrow keys'),
  keyboardCheck(['Tabs'], 'Tabs switches panels with arrow keys'),
  keyboardCheck(['CodeTabs'], 'CodeTabs switches examples and restores the persisted selection'),
  keyboardCheck(['ToggleGroup'], 'ToggleGroup moves focus and pressed state with arrow keys'),
  keyboardCheck(
    ['Sidebar', 'SidebarTrigger'],
    'SidebarTrigger opens the collapsed Sidebar as a sheet until the viewport keeps it in flow'
  ),
  keyboardCheck(['SiteHeader'], 'SiteHeader collapses its navigation inline or as a sheet until the header widens'),
  keyboardCheck(
    ['SearchDialog', 'SearchDialogTrigger'],
    'SearchDialogTrigger opens a SearchDialog that searches, moves through results, and returns focus'
  ),
  keyboardCheck(['Popover'], 'Popover toggles and dismisses with Escape'),
  keyboardCheck(['Popconfirm'], 'Popconfirm opens its confirmation dialog and dismisses with Escape'),
  keyboardCheck(['HoverCard'], 'HoverCard opens for keyboard focus and closes on Escape'),
  keyboardCheck(['Tooltip'], 'Tooltip opens for keyboard focus and closes on Escape'),
  keyboardCheck(['Select'], 'Select commits a keyboard option to its native form control'),
  keyboardCheck(['Resizable'], 'Resizable changes pane sizes from the keyboard'),
  keyboardCheck(['SeatMap'], 'SeatMap moves by the drawn plan and refuses seats past the maximum'),
  keyboardCheck(['Mentions'], 'Mentions filters suggestions and inserts the selected value'),
  keyboardCheck(['Toolbar'], 'Toolbar provides roving keyboard focus to its controls'),
  keyboardCheck(['DotSurface'], 'DotSurface only exposes controls when the content is ready'),
  keyboardCheck(['DotVeil'], 'DotVeil keeps its content out of reach until someone opens it, and covers it again'),
  keyboardCheck(
    ['InlineEdit'],
    'InlineEdit edits in place, cancels with Escape, keeps an invalid value open, and announces a save'
  ),
  keyboardCheck(['Reasoning'], 'Reasoning opens while streaming, closes once, and keeps a choice the reader made'),
  keyboardCheck(
    ['MessageActions'],
    'MessageActions toggles one rating, requests a retry, and stays inert while streaming'
  ),
  keyboardCheck(
    ['PromptSuggestions'],
    'PromptSuggestions fills the target composer and leaves a canceled choice to the application'
  ),
  keyboardCheck(['KanbanBoard'], 'KanbanBoard requests keyboard movement between columns'),
  keyboardCheck(['DialogClose'], 'Dialog opens a long compound task with reachable actions and restored focus'),
  keyboardCheck(
    ['DialogForm'],
    'DialogForm validates, keeps the dialog open while pending, shows returned errors, and closes on success'
  ),
  axeCheck('Button', 'button markup has no axe violations'),
  axeCheck('Tabs', 'tabs markup has no axe violations'),
  axeCheck('DropdownMenu', 'menu markup has no axe violations'),
  axeCheck('Toast', 'glass toast markup keeps status semantics'),
  axeCheck('Alert', 'alert markup keeps live-region semantics'),
  axeCheck('Breadcrumb', 'breadcrumb markup uses an accessible navigation list'),
  axeCheck('Progress', 'progress markup exposes valuenow bounds'),
  axeCheck('Switch', 'switch markup pairs the control with a label'),
  axeCheck('Dialog', 'dialog markup exposes an accessible name'),
  axeCheck('Collapsible', 'collapsible markup uses native disclosure semantics'),
  axeCheck('Avatar', 'avatar image markup carries alternative text'),
  {
    components: ['LineChart', 'Heatmap'],
    dimensions: ['accessibility'],
    file: elementsAxeFile,
    scope: elementsAxe,
    title: 'chart legends, inspection panels, and source tables have no axe violations'
  },
  {
    components: ['Tabs'],
    dimensions: ['keyboard', 'rtl'],
    file: 'tests/a11y/rtl-navigation.spec.ts',
    scope: browserScope,
    title: 'RTL tabs follow visual arrows and live inherited direction changes'
  },
  {
    components: ['Calendar'],
    dimensions: ['keyboard', 'rtl'],
    file: 'tests/a11y/rtl-navigation.spec.ts',
    scope: browserScope,
    title: 'RTL calendar day navigation follows visual columns'
  },
  {
    components: ['Resizable'],
    dimensions: ['keyboard', 'rtl'],
    file: 'tests/a11y/rtl-navigation.spec.ts',
    scope: browserScope,
    title: 'RTL pane resizing mirrors horizontal deltas'
  },
  {
    components: ['Slider'],
    dimensions: ['keyboard', 'rtl'],
    file: 'tests/a11y/rtl-navigation.spec.ts',
    scope: browserScope,
    title: 'native RTL sliders retain browser-owned keyboard behavior'
  },
  {
    components: ['ImageComparison'],
    dimensions: ['keyboard', 'rtl'],
    file: 'tests/a11y/image-comparison.spec.ts',
    scope: browserScope,
    title: 'image comparison follows native RTL range keys with reduced motion'
  },
  {
    components: ['WorldMap'],
    dimensions: ['rtl'],
    file: 'tests/a11y/world-map.spec.ts',
    scope: browserScope,
    title: 'RTL map zoom preserves viewport and pointer anchors and fits highlighted geometry'
  },
  {
    components: ['WorldMap'],
    dimensions: ['translation'],
    file: 'tests/a11y/world-map.spec.ts',
    scope: browserScope,
    title: 'multiple map instances isolate patterns, localized labels and selections'
  },
  {
    components: ['Calendar'],
    dimensions: ['keyboard'],
    file: 'tests/a11y/date-controls.spec.ts',
    scope: browserScope,
    title: 'Astro calendar moves keyboard focus across months and restores the initial form value'
  },
  {
    components: ['DatePicker'],
    dimensions: ['keyboard', 'translation'],
    file: 'tests/a11y/date-controls.spec.ts',
    scope: `${browserScope}, once per web adapter`,
    title: 'picker preserves label focus, localization, keyboard selection and form state'
  },
  {
    components: ['DatePicker'],
    dimensions: ['translation'],
    file: 'tests/a11y/date-controls.spec.ts',
    scope: `${browserScope}, Astro server rendering`,
    title: 'Astro SSR renders the requested locale, real dates, custom labels and year bounds without JavaScript'
  }
]

export const qualityOpenChecks: readonly QualityOpenCheck[] = [
  {
    components: ['DotField', 'DotSurface', 'DotVeil', 'DotImage', 'DotGlobe', 'WorldMap'],
    dimensions: ['devicePerformance'],
    excerpt: 'Measure the dots on phones.',
    section: 'Lumen 7.1 dots'
  },
  {
    components: ['DotSurface', 'DotVeil', 'DotProgress', 'DotWave'],
    dimensions: ['assistiveTech'],
    excerpt: 'Check the status announcements.',
    section: 'Lumen 7.1 dots'
  },
  {
    components: ['SeatMap'],
    dimensions: ['assistiveTech'],
    excerpt: 'Check `SeatMap` on devices.',
    note: 'Tested in Chromium and WebKit so far; the Dioxus port only in headless tests.',
    section: 'Lumen 7.1 dots'
  },
  {
    components: ['VoiceRecorder'],
    dimensions: ['assistiveTech'],
    excerpt: 'Check recording on devices.',
    section: 'Voice notes'
  },
  {
    components: ['FormActions'],
    dimensions: ['assistiveTech'],
    excerpt: 'listen to `FormActions` status changes in VoiceOver, NVDA and TalkBack',
    section: 'Lumen 7.1 forms'
  },
  {
    components: ['DataTable'],
    dimensions: ['assistiveTech'],
    excerpt: 'Recheck the data-driven Elements `DataTable` with VoiceOver in Safari, NVDA and TalkBack.',
    section: 'Release follow-ups'
  },
  {
    components: ['Combobox'],
    dimensions: ['assistiveTech'],
    excerpt: 'Recheck the Astro `Combobox` with the same screen readers.',
    section: 'Release follow-ups'
  },
  {
    components: ['SiteHeader'],
    dimensions: ['assistiveTech'],
    excerpt: 'Recheck the first Escape after opening the SiteHeader sheet with VoiceOver in macOS Safari.',
    note: 'The panel, Close button, link destination and focus after cancelling the share sheet worked in the device check.',
    section: 'Release follow-ups'
  },
  {
    components: ['SectionHeader'],
    dimensions: ['assistiveTech'],
    excerpt: 'Check localized SectionHeader help in popover and inline modes',
    section: 'Lumen 7 consumer survey'
  }
]

const dots = '226710ff7'

export const qualityJsBudgets: readonly QualityJsBudget[] = [
  {
    adapter: 'core',
    components: ['Combobox'],
    entry: 'packages/core/dist/combobox.js',
    gzipBudget: 4440,
    measured: { gzip: 4229, raw: 16_395, revision: '4224534fa' },
    rawBudget: 17_200
  },
  {
    adapter: 'react',
    components: ['Combobox'],
    entry: 'packages/react/dist/combobox.js',
    gzipBudget: 3800,
    measured: { gzip: 3602, raw: 12_757, revision: '3e0214748' },
    rawBudget: 13_400
  },
  {
    adapter: 'react',
    components: ['DataTable'],
    entry: 'packages/react/dist/data-table.js',
    gzipBudget: 5300,
    measured: { gzip: 5072, raw: 17_149 },
    rawBudget: 18_000
  },
  {
    adapter: 'astro',
    components: ['DataTable'],
    entry: 'packages/astro/runtime/controllers/data-table.ts',
    gzipBudget: 1450,
    rawBudget: 4500
  },
  {
    adapter: 'elements',
    components: ['WorldMap'],
    entry: 'packages/elements/dist/components/world-map.js',
    gzipBudget: 4700,
    rawBudget: 21_000
  },
  {
    adapter: 'core',
    components: ['DotField'],
    entry: 'packages/core/dist/dot-field.js',
    gzipBudget: 2700,
    measured: { gzip: 2574, raw: 7444, revision: dots },
    rawBudget: 7800
  },
  {
    adapter: 'core',
    components: ['DotSurface'],
    entry: 'packages/core/dist/dot-surface.js',
    gzipBudget: 2050,
    rawBudget: 5950
  },
  {
    adapter: 'core',
    components: ['DotShape'],
    entry: 'packages/core/dist/dot-shape.js',
    gzipBudget: 3260,
    measured: { gzip: 3104, raw: 9239, revision: dots },
    rawBudget: 9700
  },
  {
    adapter: 'core',
    components: ['DotVeil'],
    entry: 'packages/core/dist/dot-veil.js',
    gzipBudget: 2560,
    measured: { gzip: 2439, raw: 7570, revision: dots },
    rawBudget: 7950
  },
  {
    adapter: 'astro',
    components: ['DotVeil'],
    entry: 'packages/astro/runtime/controllers/dot-veil.ts',
    gzipBudget: 1000,
    rawBudget: 2100
  },
  {
    adapter: 'core',
    components: ['DotImage'],
    entry: 'packages/core/dist/dot-image.js',
    gzipBudget: 4150,
    rawBudget: 13_650
  },
  {
    adapter: 'core',
    components: ['DotProgress'],
    entry: 'packages/core/dist/dot-progress.js',
    gzipBudget: 2750,
    rawBudget: 8400
  },
  {
    adapter: 'core',
    components: ['DotGlobe'],
    entry: 'packages/core/dist/dot-globe.js',
    gzipBudget: 5120,
    rawBudget: 17_350
  },
  {
    adapter: 'core',
    components: ['DotFlow'],
    entry: 'packages/core/dist/dot-flow.js',
    gzipBudget: 2900,
    rawBudget: 8550
  },
  {
    adapter: 'core',
    components: ['DotChart'],
    entry: 'packages/core/dist/dot-chart.js',
    gzipBudget: 4700,
    measured: { gzip: 4477, raw: 15_319, revision: dots },
    rawBudget: 16_100
  },
  {
    adapter: 'core',
    components: ['DotWave'],
    entry: 'packages/core/dist/dot-wave.js',
    gzipBudget: 3830,
    measured: { gzip: 3650, raw: 11_307, revision: dots },
    rawBudget: 11_850
  },
  {
    adapter: 'core',
    components: ['DotStatus'],
    entry: 'packages/core/dist/dot-status.js',
    gzipBudget: 750,
    rawBudget: 1750
  },
  {
    adapter: 'react',
    components: ['RichTextEditor'],
    entry: 'packages/react/dist/rich-text-editor.js',
    gzipBudget: 2500,
    rawBudget: 10_000
  },
  {
    adapter: 'react',
    components: ['VirtualList'],
    entry: 'packages/react/dist/virtual-list.js',
    gzipBudget: 1000,
    rawBudget: 3000
  },
  {
    adapter: 'elements',
    components: ['VirtualList'],
    entry: 'Elements VirtualList consumer',
    gzipBudget: 3500,
    rawBudget: 9000
  },
  {
    adapter: 'react',
    components: ['ImageComparison'],
    entry: 'React ImageComparison consumer',
    gzipBudget: 2500,
    rawBudget: 5500
  },
  {
    adapter: 'astro',
    components: ['ImageComparison'],
    entry: 'packages/astro/runtime/controllers/image-comparison.ts',
    gzipBudget: 900,
    rawBudget: 2000
  },
  {
    adapter: 'react',
    components: ['ThemeToggle'],
    entry: 'React ThemeToggle consumer',
    gzipBudget: 4210,
    measured: { gzip: 4007, raw: 10_113 },
    rawBudget: 10_600
  },
  {
    adapter: 'react',
    components: ['Code', 'DatePicker', 'FileUpload', 'PasswordField'],
    entry: 'React Code, DatePicker, FileUpload and PasswordField consumer',
    gzipBudget: 21_380,
    measured: { gzip: 20_358, raw: 57_708 },
    rawBudget: 60_600
  },
  {
    adapter: 'astro',
    components: ['FileUpload'],
    entry: 'packages/astro/runtime/controllers/file-upload.ts',
    gzipBudget: 1100,
    rawBudget: 3300
  },
  {
    adapter: 'astro',
    components: ['BackToTop'],
    entry: 'packages/astro/runtime/controllers/back-to-top.ts',
    gzipBudget: 1400,
    rawBudget: 4000
  },
  {
    adapter: 'astro',
    components: ['Marquee'],
    entry: 'packages/astro/runtime/controllers/marquee.ts',
    gzipBudget: 700,
    rawBudget: 1800
  },
  {
    adapter: 'astro',
    components: ['ShareLinks'],
    entry: 'packages/astro/runtime/controllers/share-links.ts',
    gzipBudget: 900,
    rawBudget: 2400
  }
]

const roadmapPath = 'docs/feature-roadmap.md'
const surveyPath = 'docs/archive/lumen-7-consumer-survey.md'

export const qualityCatalogNotes: readonly QualityCatalogNote[] = [
  {
    dimension: 'devicePerformance',
    excerpt: 'Measure frame times on devices.',
    id: 'component-review-frame-times',
    source: { label: 'Lumen 7.2 component and motion review', path: roadmapPath },
    status: 'open',
    summary: 'The 7.2 review asks for frame times on devices for every animation. None is recorded.'
  },
  {
    dimension: 'devicePerformance',
    excerpt: 'Mobile Lighthouse 13.9.1',
    id: 'docs-route-budgets',
    source: { label: 'Docs performance limits', path: 'scripts/lib/docs-performance.mjs' },
    status: 'budgeted',
    summary:
      'Docs routes have emulated mobile Lighthouse LCP limits and gzip page-weight limits. They cover documentation pages, not components on real devices.'
  },
  {
    dimension: 'assistiveTech',
    excerpt: 'Screenshot inspection is not screen-reader acceptance.',
    id: 'native-screen-readers',
    source: { label: 'V6 rendered design follow-up', path: roadmapPath },
    status: 'open',
    summary: 'Native icon-only labels still need checks with platform assistive technology.'
  },
  {
    dimension: 'assets',
    excerpt: 'Finish the 7.1 docs assets.',
    id: 'docs-assets-7-1',
    source: { label: 'Lumen 7.1 dots and forms', path: roadmapPath },
    status: 'open',
    summary: 'Social images, catalog thumbnails, native captures and visual baselines for 7.1 pages are outstanding.'
  },
  {
    dimension: 'adoption',
    excerpt: 'This misses indirect imports',
    id: 'survey-direct-imports',
    source: { label: 'Lumen 7 consumer survey, 7.2 follow-up', path: surveyPath },
    status: 'measured',
    summary:
      'Adoption counts are direct imports only. Wrappers and re-exports are not counted, and the scan does not show which pages are deployed.'
  }
]

const fail = (message: string): never => {
  throw new Error(`Quality dashboard: ${message}`)
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isDigit = (character: string): boolean => character >= '0' && character <= '9'

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`

const generatedBanner = '/* Generated by '

/** The `@layer a, b;` order statement every generated file repeats. */
const isLayerStatement = (line: string): boolean =>
  line.startsWith('@layer ') && line.endsWith(';') && !line.includes('{')

const partPrefix = '@import "../parts/'
const partSuffix = '.css";'

const readPartImports = (stylesheet: string): string[] =>
  stylesheet
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.startsWith(partPrefix) && line.endsWith(partSuffix))
    .map(line => line.slice(partPrefix.length, line.length - partSuffix.length))

const stripPrelude = (css: string): string =>
  css
    .split('\n')
    .filter(line => {
      const trimmed = line.trim()

      return !trimmed.startsWith(generatedBanner) && !isLayerStatement(trimmed)
    })
    .join('\n')
    .trim()

const byteLength = (text: string): number => new TextEncoder().encode(text).byteLength

/**
 * Measures what a bundler serves for one component: its parts joined in order, with the generated banner
 * dropped and the layer order kept once. The shared foundation stylesheet is excluded.
 */
export const measureComponentCss = (
  name: string,
  componentStyles: ReadonlyMap<string, string>,
  styleParts: ReadonlyMap<string, string>,
  gzipSize: (text: string) => number
): QualityCssMeasurement | undefined => {
  const key = toContractId(name)
  const stylesheet = componentStyles.get(key)

  if (stylesheet === undefined) return

  const parts = readPartImports(stylesheet)
  const layerOrder = stylesheet
    .split('\n')
    .map(line => line.trim())
    .find(isLayerStatement)

  const bodies = parts.map(part => stripPrelude(styleParts.get(part) ?? fail(`${name} imports missing part ${part}`)))
  const text = [...(layerOrder === undefined ? [] : [layerOrder]), ...bodies].join('\n')

  return {
    gzipBytes: gzipSize(text),
    parts,
    rawBytes: byteLength(text),
    stylesheet: `styles/components/${key}.css`
  }
}

const surveyHeading = '## 7.2 follow-up'
const scanMarker = 'scan of '

const readTableCells = (line: string): string[] =>
  line
    .split('|')
    .slice(1, -1)
    .map(cell => cell.trim())

/**
 * Reads the direct-import table of the survey's 7.2 follow-up. A linear scan: no regular expressions, so a long
 * or malformed document can't cause backtracking.
 */
export const parseSurveyAdoption = (markdown: string): readonly QualityAdoptionCount[] => {
  const start = markdown.indexOf(surveyHeading)

  if (start < 0) return fail(`the consumer survey has no "${surveyHeading}" section`)

  const nextHeading = markdown.indexOf('\n## ', start + surveyHeading.length)
  const section = markdown.slice(start, nextHeading < 0 ? undefined : nextHeading)
  const markerIndex = section.indexOf(scanMarker)

  if (markerIndex < 0) return fail('the 7.2 survey does not say how many repositories it scanned')

  let digits = ''

  for (let index = markerIndex + scanMarker.length; index < section.length && digits.length < 6; index += 1) {
    const character = section.charAt(index)

    if (!isDigit(character)) break

    digits += character
  }

  const scannedRepositories = Number(digits)

  if (digits.length === 0 || digits.length >= 6) return fail('the 7.2 survey has an unreadable repository count')

  const tableLines: string[] = []

  for (const line of section.split('\n')) {
    const trimmed = line.trim()

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) tableLines.push(trimmed)
    else if (tableLines.length > 0) break
  }

  // The first line is the header and the second the alignment row.
  const rows = tableLines.slice(2)

  if (rows.length === 0) return fail('the 7.2 survey has no direct-import table')

  return rows.map(line => {
    const [label = '', countCell = '', note = ''] = readTableCells(line)
    const repositories = Number(countCell)

    if (label.length === 0) return fail('a 7.2 survey row has no label')

    if (countCell.length === 0 || !Number.isSafeInteger(repositories) || repositories < 0) {
      return fail(`the 7.2 survey count for ${label} is not a whole number`)
    }

    if (repositories > scannedRepositories)
      return fail(`the 7.2 survey counts ${label} in more repositories than it scanned`)

    const components = label
      .split(' or ')
      .map(name => name.trim())
      .filter(name => name.length > 0)

    return { combined: components.length > 1, components, label, note, repositories, scannedRepositories }
  })
}

const readSharedLabels = (value: unknown): QualityDashboardSummary['sharedLabels'] => {
  if (!isRecord(value)) return fail('shared strings must be an object')

  const locales = new Set<string>()

  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry)) return fail(`shared string ${key} must map locales to text`)

    for (const locale of Object.keys(entry)) locales.add(locale)
  }

  return { count: Object.keys(value).length, locales: [...locales].sort() }
}

interface CatalogEntry {
  category: string
  cells: readonly ParityCell[]
  /** The native contract's accessibility text, when a contract matches. */
  contractAccessibility?: string
  href?: string
  nativeContractId?: string
  nativeSymbols: readonly { adapterId: ParityAdapterId; symbol: string }[]
}

const readCatalog = (parity: ParityMatrix, docs: readonly ComponentDoc[]): Map<string, CatalogEntry> => {
  const docCategories = new Map(docs.map(doc => [doc.name, doc.category]))
  const catalog = new Map<string, CatalogEntry>()

  for (const row of parity.contracts) {
    const web = row.web

    if (web === undefined) continue

    catalog.set(web.name, {
      category: docCategories.get(web.name) ?? row.category,
      cells: row.cells,
      contractAccessibility: row.accessibility,
      ...(web.href === undefined ? {} : { href: web.href }),
      nativeContractId: row.id,
      nativeSymbols: []
    })
  }

  for (const row of parity.webOnly) {
    if (catalog.has(row.name)) fail(`${row.name} is both matched and web-only`)

    catalog.set(row.name, {
      category: docCategories.get(row.name) ?? row.category,
      cells: row.cells,
      ...(row.href === undefined ? {} : { href: row.href }),
      nativeSymbols: row.platformSymbols
    })
  }

  if (catalog.size !== parity.summary.webComponentCount) fail('the parity matrix does not cover every web component')

  return catalog
}

const assertKnown = (catalog: ReadonlyMap<string, CatalogEntry>, names: readonly string[], context: string): void => {
  for (const name of names) {
    if (!catalog.has(name)) fail(`${context} names ${name}, which is not a web catalog component`)
  }
}

const missingCell = (dimension: QualityDimensionId, summary: string): QualityEvidenceCell => ({
  dimension,
  sources: [],
  status: 'missing',
  summary
})

interface ReviewedEvidence {
  automated: readonly QualityAutomatedCheck[]
  open: readonly QualityOpenCheck[]
}

const testedCell = (
  dimension: QualityDimensionId,
  evidence: ReviewedEvidence,
  documented: QualityEvidenceCell | undefined,
  missingSummary: string
): QualityEvidenceCell => {
  if (evidence.automated.length > 0) {
    const scopes = [...new Set(evidence.automated.map(check => check.scope))]

    return {
      dimension,
      sources: evidence.automated.map(check => ({ label: check.title, path: check.file })),
      status: 'automated',
      summary: `Covered by ${plural(evidence.automated.length, 'repository test')}: ${scopes.join('; ')}.`
    }
  }

  if (evidence.open.length > 0) {
    return {
      dimension,
      sources: evidence.open.map(check => ({ label: check.section, path: roadmapPath })),
      status: 'open',
      summary: evidence.open
        .map(check => (check.note === undefined ? check.excerpt : `${check.excerpt} ${check.note}`))
        .join(' ')
    }
  }

  return documented ?? missingCell(dimension, missingSummary)
}

const cssCell = (css: QualityCssMeasurement | undefined): QualityEvidenceCell =>
  css === undefined
    ? missingCell('cssSize', 'No generated core stylesheet matches this component name.')
    : {
        dimension: 'cssSize',
        sources: [{ label: 'Generated component stylesheet', path: `packages/core/${css.stylesheet}` }],
        status: 'measured',
        summary: `${css.gzipBytes} gzip bytes (${css.rawBytes} raw) across ${plural(css.parts.length, 'part')}, without the shared foundation.`
      }

const bundleScript = 'scripts/check-bundle-size.mjs'

const jsCell = (budgets: readonly QualityJsBudget[]): QualityEvidenceCell => {
  if (budgets.length === 0) {
    return missingCell(
      'jsSize',
      'No per-component JS limit or measurement. Components without a runtime may ship none, but nothing records it.'
    )
  }

  const measured = budgets.filter(budget => budget.measured !== undefined)
  const sources = [{ label: 'Bundle size limits', path: bundleScript }]

  if (measured.length === 0) {
    return {
      dimension: 'jsSize',
      sources,
      status: 'budgeted',
      summary: `${plural(budgets.length, 'module limit')}. No measurement recorded for those limits.`
    }
  }

  return {
    dimension: 'jsSize',
    sources,
    status: 'measured',
    summary: `${plural(measured.length, 'recorded measurement')} of ${plural(budgets.length, 'enforced module limit')}.`
  }
}

const adoptionCell = (adoption: QualityAdoptionCount | undefined): QualityEvidenceCell => {
  if (adoption === undefined) return missingCell('adoption', 'Not counted by the 7.2 direct-import scan.')

  const together = adoption.combined ? ` (counted together: ${adoption.label})` : ''

  return {
    dimension: 'adoption',
    sources: [{ label: 'Lumen 7 consumer survey, 7.2 follow-up', path: surveyPath }],
    status: 'measured',
    summary: `Imported directly in ${adoption.repositories} of ${adoption.scannedRepositories} scanned repositories${together}. ${adoption.note}`
  }
}

const emptyCounts = (): Record<QualityEvidenceStatus, number> => ({
  automated: 0,
  budgeted: 0,
  documented: 0,
  measured: 0,
  missing: 0,
  open: 0
})

const verifiedStatuses = new Set(qualityEvidenceStatuses.filter(status => status.verified).map(status => status.id))

/** Builds the dashboard. Throws when a reviewed entry names a component outside the catalog. */
export const deriveQualityDashboard = (sources: QualityDashboardSources): QualityDashboard => {
  const catalog = readCatalog(sources.parity, sources.componentDocs)

  for (const check of sources.automatedChecks) assertKnown(catalog, check.components, check.file)
  for (const check of sources.openChecks) assertKnown(catalog, check.components, check.section)
  for (const budget of sources.jsBudgets) assertKnown(catalog, budget.components, budget.entry)

  const adoptionRows = parseSurveyAdoption(sources.consumerSurvey)
  const adoptionByName = new Map<string, QualityAdoptionCount>()

  for (const row of adoptionRows) {
    // The survey also counts deprecated or renamed components; only catalog names reach a row.
    for (const name of row.components) if (catalog.has(name)) adoptionByName.set(name, row)
  }

  const keyboardByName = new Map(sources.componentDocs.map(doc => [doc.name, doc.keyboardInteractions?.length ?? 0]))

  const reviewed = (name: string, dimension: QualityDimensionId): ReviewedEvidence => ({
    automated: sources.automatedChecks.filter(
      check => check.components.includes(name) && check.dimensions.some(entry => entry === dimension)
    ),
    open: sources.openChecks.filter(
      check => check.components.includes(name) && check.dimensions.some(entry => entry === dimension)
    )
  })

  const rows: QualityDashboardRow[] = [...catalog.entries()]
    .map(([name, entry]) => {
      const keyboardInteractionCount = keyboardByName.get(name) ?? 0
      const css = measureComponentCss(name, sources.componentStyles, sources.styleParts, sources.gzipSize)
      const js = sources.jsBudgets.filter(budget => budget.components.includes(name))
      const adoption = adoptionByName.get(name)

      const keyboardDocs: QualityEvidenceCell | undefined =
        keyboardInteractionCount > 0
          ? {
              dimension: 'keyboard',
              sources: [{ label: 'Component keyboard table', path: 'apps/docs/src/data/docs.ts' }],
              status: 'documented',
              summary: `${plural(keyboardInteractionCount, 'keyboard interaction')} documented; no automated keyboard test is listed.`
            }
          : undefined

      const accessibilityDocs: QualityEvidenceCell | undefined =
        entry.contractAccessibility === undefined
          ? undefined
          : {
              dimension: 'accessibility',
              sources: [{ label: 'Native accessibility contract', path: 'registry/native-components.json' }],
              status: 'documented',
              summary: entry.contractAccessibility
            }

      const evidence: Record<QualityDimensionId, QualityEvidenceCell> = {
        accessibility: testedCell(
          'accessibility',
          reviewed(name, 'accessibility'),
          accessibilityDocs,
          'No automated accessibility test or accessibility contract is listed.'
        ),
        adoption: adoptionCell(adoption),
        assistiveTech: testedCell(
          'assistiveTech',
          reviewed(name, 'assistiveTech'),
          undefined,
          'No screen reader result is recorded.'
        ),
        cssSize: cssCell(css),
        devicePerformance: testedCell(
          'devicePerformance',
          reviewed(name, 'devicePerformance'),
          undefined,
          'No device measurement is recorded.'
        ),
        jsSize: jsCell(js),
        keyboard: testedCell(
          'keyboard',
          reviewed(name, 'keyboard'),
          keyboardDocs,
          'No keyboard documentation or test.'
        ),
        rtl: testedCell('rtl', reviewed(name, 'rtl'), undefined, 'No right-to-left test is listed.'),
        translation: testedCell(
          'translation',
          reviewed(name, 'translation'),
          undefined,
          'No localization test is listed. Shared control labels are counted catalog-wide.'
        )
      }

      const available = entry.cells.filter(cell => cell.status === 'available').map(cell => cell.adapterId)
      const prerelease = entry.cells
        .filter(cell => cell.status === 'experimental' || cell.status === 'pilot')
        .map(cell => cell.adapterId)

      return {
        ...(adoption === undefined ? {} : { adoption }),
        category: entry.category,
        ...(css === undefined ? {} : { css }),
        evidence,
        ...(entry.href === undefined ? {} : { href: entry.href }),
        js,
        keyboardInteractionCount,
        name,
        platforms: {
          available,
          cells: entry.cells,
          ...(entry.nativeContractId === undefined ? {} : { nativeContractId: entry.nativeContractId }),
          nativeSymbols: entry.nativeSymbols,
          prerelease
        }
      }
    })
    .sort((left, right) => left.category.localeCompare(right.category) || left.name.localeCompare(right.name))

  const dimensions: QualityDimensionSummary[] = qualityDimensionIds.map(dimension => {
    const counts = emptyCounts()

    for (const row of rows) counts[row.evidence[dimension].status] += 1

    return {
      counts,
      dimension,
      verified: rows.filter(row => verifiedStatuses.has(row.evidence[dimension].status)).length
    }
  })

  return {
    catalogNotes: sources.catalogNotes,
    dimensions: qualityDimensions,
    rows,
    statuses: qualityEvidenceStatuses,
    summary: {
      componentCount: rows.length,
      dimensions,
      nativeOnlyContractCount: sources.parity.summary.nativeOnlyContractCount,
      sharedLabels: readSharedLabels(sources.sharedStrings),
      surveyScannedRepositories: adoptionRows[0]?.scannedRepositories ?? 0
    }
  }
}

// Read server-side so Vite doesn't have to transform hundreds of stylesheets to measure them.
const readStyles = (folder: 'components' | 'parts'): ReadonlyMap<string, string> => {
  const manifest = createRequire(import.meta.url).resolve('@santi020k/lumen-core/package.json')
  const directory = join(dirname(manifest), 'styles', folder)
  const styles = new Map<string, string>()

  for (const name of readdirSync(directory)) {
    if (name.endsWith('.css')) styles.set(name.slice(0, -4), readFileSync(join(directory, name), 'utf8'))
  }

  return styles
}

export const qualityDashboardSources: QualityDashboardSources = {
  automatedChecks: qualityAutomatedChecks,
  catalogNotes: qualityCatalogNotes,
  componentDocs,
  componentStyles: readStyles('components'),
  consumerSurvey: consumerSurveySource,
  gzipSize: text => gzipSync(text, { level: 9 }).byteLength,
  jsBudgets: qualityJsBudgets,
  openChecks: qualityOpenChecks,
  parity: parityMatrix,
  sharedStrings: sharedStringsData,
  styleParts: readStyles('parts')
}

export const qualityDashboard: QualityDashboard = deriveQualityDashboard(qualityDashboardSources)
