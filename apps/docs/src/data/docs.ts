import {
  formatLumenInstallCommand,
  type LumenComponentName,
  type LumenPackageManager,
  lumenPackageManagers
} from '@santi020k/lumen-core'

export interface ComponentDoc {
  adapterNotes?: readonly FrameworkUsageNote[]
  apiReference: ComponentApiRow[]
  name: string
  category: 'Actions' | 'Brand' | 'Data display' | 'Feedback' | 'Forms' | 'Layout' | 'Media' | 'Navigation' | 'Overlays'
  figmaNodeId: string | undefined
  glass?: boolean
  guidance?: ComponentGuidance
  keyboardInteractions?: KeyboardInteractionRow[]
  runtimeEvents?: RuntimeEventRow[]
  summary: string
  example: string
}

interface FrameworkUsageNote {
  framework: 'Elements' | 'React'
  text: string
}

interface ComponentGuidance {
  distinction?: string
  when: string
}

interface ComponentApiRow {
  frameworks?: readonly ('astro' | 'elements' | 'react')[]
  attribute: string
  defaultValue: string
  description: string
  values: string
}

interface KeyboardInteractionRow {
  action: string
  key: string
}

export interface RuntimeEventRow {
  detail: string
  name: string
  target: string
  when: string
}

type ComponentDocTuple = readonly [name: string, category: ComponentDoc['category'], summary: string, example: string]

interface InstallCommand {
  command: string
  label: LumenPackageManager
}

export interface FrameworkSetup {
  id: 'astro' | 'elements' | 'react'
  installCommands: InstallCommand[]
  label: string
  lang: 'astro' | 'html' | 'tsx'
  note: string
  packageName: string
  usage: string
}

export interface GlobalStyleSetup {
  code: string
  description: string
  label: string
  lang: 'astro' | 'css' | 'ts'
}

export interface GlassSurfaceExample {
  code: string
  description: string
  label: string
  lang: 'astro' | 'html' | 'tsx'
}

export interface ThemeSetup {
  code: string
  description: string
  label: string
  lang: 'css' | 'html' | 'ts'
}

const buildInstallCommands = (...packages: string[]): InstallCommand[] =>
  lumenPackageManagers.map(label => ({ command: formatLumenInstallCommand(packages.join(' '), label), label }))

const installCommands = buildInstallCommands('@santi020k/lumen-astro')

const astroUsage = `---
import { Button, Card, Input, Label } from '@santi020k/lumen-astro'
---

<Card>
  <Label for="email">Email</Label>
  <Input id="email" type="email" placeholder="you@example.com" />
  <Button>Subscribe</Button>
</Card>`

const reactUsage = `import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/card.css'
import '@santi020k/lumen-react/styles/components/input.css'
import '@santi020k/lumen-react/styles/components/label.css'
import '@santi020k/lumen-react/styles/components/button.css'
import { Button, Card, Input, Label } from '@santi020k/lumen-react'

export function SubscribeForm() {
  return (
    <Card>
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" placeholder="you@example.com" />
      <Button>Subscribe</Button>
    </Card>
  )
}`

const elementsUsage = `<script type="module">
  import '@santi020k/lumen-elements/styles/foundation.css'
  import '@santi020k/lumen-elements/styles/components/card.css'
  import '@santi020k/lumen-elements/styles/components/label.css'
  import '@santi020k/lumen-elements/styles/components/input.css'
  import '@santi020k/lumen-elements/styles/components/button.css'
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements(['Card', 'Label', 'Input', 'Button'])
</script>

<lumen-card>
  <lumen-label id="email-label">Email</lumen-label>
  <lumen-input aria-labelledby="email-label" id="email" type="email" placeholder="you@example.com"></lumen-input>
  <lumen-button>Subscribe</lumen-button>
</lumen-card>`

export const globalStyleSetups: GlobalStyleSetup[] = [
  {
    code: `@import "@santi020k/lumen-astro/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen-astro/styles/foundation.css";
@import "@santi020k/lumen-astro/tailwind.css";`,
    description:
      'Astro components import their own CSS. Keep the layer order, the shared foundation, and the optional Tailwind bridge in one global entry.',
    label: 'Astro + Tailwind',
    lang: 'css'
  },
  {
    code: `import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import { Button } from '@santi020k/lumen-react/components/button'`,
    description:
      'Load the foundation once and each used component stylesheet. Include conditional and compound content. Elements exposes the same CSS paths.',
    label: 'Selective component CSS',
    lang: 'ts'
  },
  {
    code: "import '@santi020k/lumen-react/styles.css'",
    description:
      'Full styles.css remains a supported convenience option in every adapter. Retain it during migration until every route has equivalent coverage.',
    label: 'Full CSS alternative',
    lang: 'ts'
  }
]

export const themeSetups: ThemeSetup[] = [
  {
    code: `<html data-theme="light">
  <body>...</body>
</html>

<html data-theme="dark">
  <body>...</body>
</html>`,
    description:
      'Omit data-theme or set data-theme="light" for the default light theme; set data-theme="dark" for the built-in dark theme.',
    label: 'Default themes',
    lang: 'html'
  },
  {
    code: `const nextTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light'

document.documentElement.dataset.theme = nextTheme`,
    description:
      'Switch themes by updating document.documentElement.dataset.theme; components read the CSS variables from the root element.',
    label: 'Runtime switch',
    lang: 'ts'
  },
  {
    code: '@import "@santi020k/lumen-astro/styles/themes/santi020k.css";',
    description:
      'Import the website appearance once, then set data-theme="santi020k-light" or data-theme="santi020k-dark" on html for the violet palette, or santi020k-mono-light and santi020k-mono-dark for the monochrome palette. Switch the docs theme family to Santi020k or Santi020k Mono to see the same card change.',
    label: 'santi020k website theme',
    lang: 'css'
  }
]

export const glassSurfaceExamples: GlassSurfaceExample[] = [
  {
    code: `<Card glass>
  <h2>Launch window</h2>
  <p>Shared glass tokens.</p>
</Card>`,
    description: 'Use the glass prop for standalone content surfaces.',
    label: 'Astro card',
    lang: 'astro'
  },
  {
    code: `<Popover glass>
  <Button data-ui-trigger>
    Invite
  </Button>
  <div>
    <Input type="email" />
  </div>
</Popover>`,
    description: 'Use the same glass prop for overlays without changing their semantics.',
    label: 'Overlay surface',
    lang: 'astro'
  },
  {
    code: `<lumen-card glass>
  <h2>Production</h2>
  <p>Same class contract.</p>
</lumen-card>`,
    description: 'Elements support glass with a boolean attribute.',
    label: 'Elements',
    lang: 'html'
  }
]

export const glassComponentNames = [
  'Alert',
  'AlertDialog',
  'Agenda',
  'Attachment',
  'BarChart',
  'Bubble',
  'Calendar',
  'Card',
  'Carousel',
  'Chart',
  'Command',
  'ContextMenu',
  'DataTable',
  'DatePicker',
  'Dialog',
  'Drawer',
  'DropdownMenu',
  'Empty',
  'Field',
  'HoverCard',
  'Item',
  'LineChart',
  'Menubar',
  'MessageScroller',
  'NavigationMenu',
  'PieChart',
  'Popover',
  'RichTextEditor',
  'ScrollArea',
  'Schedule',
  'Select',
  'Sheet',
  'Sidebar',
  'Table',
  'Tabs',
  'ThemeBuilder',
  'Toast',
  'Tree',
  'TreeGrid',
  'VirtualList'
] as const

const glassComponentNameSet = new Set<string>(glassComponentNames)
const glassApiComponentNameSet = new Set<string>(glassComponentNames)

export const figmaLibraryUrl = 'https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9'

const figmaNodeIdByComponent = {
  Accordion: '461:51',
  Affix: '288:27',
  Agenda: '53:76',
  Alert: '14:44',
  AlertDialog: '45:23',
  AmountField: '610:3326',
  Anchor: '293:64',
  AnimatedLogo: '286:33',
  AnimatedNumber: '438:72',
  AnimatedPortrait: '300:36',
  AppHeader: undefined,
  ApprovalCard: '608:118',
  AspectRatio: '41:51',
  Attachment: '41:68',
  AttachmentList: '610:10',
  AttachmentPreview: '610:133',
  Autocomplete: '48:45',
  Avatar: '14:30',
  BackToTop: '274:15',
  Backdrop: '610:1609',
  Badge: '14:14',
  Banner: undefined,
  BarChart: '492:73',
  BoxPlot: '610:5966',
  Breadcrumb: '67:67',
  Bubble: '41:29',
  BulletChart: '610:6067',
  Button: '6:69',
  ButtonGroup: '67:43',
  ButtonLink: '280:39',
  Calendar: '48:261',
  CalendarHeatmap: '610:4557',
  Callout: '281:4',
  Card: '14:27',
  CardContent: '506:29',
  CardDescription: '505:29',
  CardFooter: '507:29',
  CardHeader: '504:29',
  CardTitle: '504:32',
  Carousel: '53:56',
  Cascader: '304:48',
  ChangeSummary: '610:3391',
  CharacterCount: undefined,
  Chart: '53:53',
  ChartMotion: '610:6634',
  Checkbox: '15:6',
  CheckboxCard: undefined,
  CheckboxGroup: '512:213',
  ChoiceList: undefined,
  Code: '53:28',
  CodeTabs: '472:2',
  Collapsible: '67:36',
  ColorPicker: '42:15',
  ComboChart: '610:4424',
  Combobox: '48:42',
  Command: '48:51',
  Container: '513:262',
  ContextMenu: '45:92',
  ContextNavigation: '610:3055',
  CopyButton: '610:3019',
  CoverImage: '299:48',
  DataTable: '44:68',
  DatePicker: '48:264',
  DateRangePicker: '48:270',
  DescriptionDetail: '610:3383',
  DescriptionItem: '610:3366',
  DescriptionTerm: '610:3377',
  Descriptions: '297:97',
  DeviceFrame: '610:773',
  Dialog: '45:12',
  DialogBody: '610:3093',
  DialogClose: '610:3121',
  DialogFooter: '610:3104',
  DialogForm: undefined,
  DialogHeader: '610:3078',
  DialogTitle: '610:3087',
  Direction: '51:127',
  DotChart: undefined,
  DotBorder: undefined,
  DotBurst: undefined,
  DotConstellation: undefined,
  DotDrawing: undefined,
  DotScroll: undefined,
  DotCounter: undefined,
  DotDissolve: undefined,
  DotMagnet: undefined,
  DotPageTransition: undefined,
  DotPoster: undefined,
  DotReadingProgress: undefined,
  DotReveal: undefined,
  DotScramble: undefined,
  DotTicker: undefined,
  DotTypography: undefined,
  DotScene: undefined,
  DotSequence: undefined,
  DotGeometry: undefined,
  DotAudio: undefined,
  DotPhysics: undefined,
  DotIllustration: undefined,
  DotGradient: undefined,
  DotSignature: undefined,
  AnimationTimeline: undefined,
  KeyframeEditor: undefined,
  GradientEditor: undefined,
  CanvasToolbar: undefined,
  PresetGallery: undefined,
  DotSpectrum: undefined,
  DotTrail: undefined,
  DotTransition: undefined,
  DotCursor: undefined,
  DotField: undefined,
  DotFlow: undefined,
  DotGlobe: undefined,
  DotImage: undefined,
  DotMorph: undefined,
  DotProgress: undefined,
  DotShape: undefined,
  DotStatus: undefined,
  DotSurface: undefined,
  DotText: undefined,
  DotVeil: undefined,
  DotWave: undefined,
  Drawer: '45:34',
  DropdownMenu: '45:82',
  DumbbellChart: '610:6237',
  Empty: '41:40',
  ErrorState: '610:3245',
  ErrorSummary: '509:5',
  Eyebrow: '253:6',
  FeatureGrid: undefined,
  Field: '14:22',
  FieldError: '508:5',
  FieldGroup: undefined,
  FileUpload: '290:22',
  FilterBar: '610:3427',
  FloatingBadge: '272:39',
  Form: '513:30',
  FormActions: undefined,
  FormattedDate: '259:6',
  FormattedNumber: undefined,
  FormSection: undefined,
  FunnelChart: '610:5903',
  GradientDivider: '250:7',
  Graphic: '610:1670',
  Grid: '513:350',
  HeadingAnchor: undefined,
  Heatmap: '610:3764',
  Hero: undefined,
  Histogram: '610:6338',
  HoverCard: '45:67',
  Icon: '236:21',
  Illustration: '610:1696',
  Image: '261:7',
  ImageComparison: '610:930',
  InlineEdit: undefined,
  Input: '14:21',
  InputGroup: '42:6',
  InputOTP: '40:76',
  InstallCommand: undefined,
  Item: '44:12',
  KanbanBoard: '610:3249',
  KanbanColumn: '610:3287',
  Kbd: '69:23',
  Label: '69:18',
  LanguageToggle: '279:23',
  LineChart: '493:67',
  Link: '256:15',
  ListBox: '513:98',
  LoadMore: undefined,
  LollipopChart: '610:6156',
  Marker: '41:20',
  Marquee: undefined,
  MediaFilmstrip: '610:1223',
  MediaThumbnail: '610:1219',
  MediaViewport: '610:1145',
  Mentions: '306:22',
  Menubar: '45:100',
  Message: '51:53',
  MessageActions: undefined,
  MessageScroller: '51:56',
  Meter: '267:28',
  MotionGroup: '610:6696',
  MotionToggle: undefined,
  NativeSelect: '40:36',
  NavigationMenu: '45:109',
  Note: '282:23',
  NumberField: '42:11',
  PageHeader: undefined,
  PageNav: undefined,
  Pagination: '67:75',
  Parallax: undefined,
  Particles: '284:74',
  PasswordField: '513:55',
  PhoneInput: '289:22',
  PieChart: '495:18',
  Pill: '271:36',
  Popconfirm: '302:22',
  Popover: '45:61',
  Progress: '264:18',
  PromptComposer: '608:176',
  PromptSuggestions: undefined,
  Prose: '295:4',
  QRCode: '298:619',
  RadioCard: undefined,
  RadioGroup: '48:284',
  RangeChart: '610:4321',
  Rating: '269:72',
  Reasoning: undefined,
  ReorderableList: undefined,
  Resizable: '51:118',
  RevealGroup: '439:179',
  RichTextEditor: '53:114',
  RouteProgress: undefined,
  ScatterChart: '610:3484',
  Schedule: '53:91',
  ScrollArea: '44:17',
  ScrollProgress: '496:32',
  ScrollReveal: '285:44',
  SearchDialog: undefined,
  SearchDialogTrigger: undefined,
  SearchField: '40:18',
  SeatMap: undefined,
  SecretValue: undefined,
  SectionHeader: undefined,
  Segmented: '291:28',
  Select: '48:24',
  SelectionBar: undefined,
  Separator: '69:15',
  SettingsRow: undefined,
  ShareLinks: undefined,
  Sheet: '45:45',
  Sidebar: '51:99',
  SidebarItem: undefined,
  SidebarTrigger: undefined,
  SiteFooter: undefined,
  SiteFooterGroup: undefined,
  SiteHeader: undefined,
  Skeleton: '69:36',
  SkipLink: '276:13',
  Slider: '42:17',
  SourceCitation: '608:180',
  Sparkline: '490:46',
  SpeedDial: '294:84',
  Spinner: '69:64',
  StatusDot: undefined,
  SwipeCard: undefined,
  SplitText: undefined,
  Stack: '513:303',
  Stat: '513:161',
  StatDescription: '513:139',
  StatGroup: undefined,
  StatIcon: '513:141',
  StatLabel: '513:135',
  StatTrend: '513:151',
  StatValue: '513:137',
  Stepper: '292:76',
  Steps: undefined,
  StreamMessage: '608:231',
  Switch: '15:11',
  Table: '44:39',
  Tabs: '355:43',
  TagGroup: '48:298',
  Terminal: undefined,
  Testimonial: undefined,
  TestimonialGroup: undefined,
  TextRoll: undefined,
  Textarea: '40:16',
  ThemeBuilder: '53:126',
  ThemeToggle: '278:33',
  TimeField: '42:13',
  Thread: undefined,
  Timeline: '296:4',
  Timer: undefined,
  Toast: '51:30',
  ToastViewport: '610:3312',
  Toggle: '40:11',
  ToggleGroup: '67:52',
  ToolActivity: '608:285',
  Toolbar: '291:80',
  Tooltip: '45:73',
  Tour: '301:26',
  Transfer: '303:4',
  Tree: '51:130',
  TreeGrid: '51:143',
  TreeSelect: '305:40',
  Typography: '53:10',
  ViewProgress: undefined,
  VoiceRecorder: undefined,
  VirtualList: '44:24',
  VisualEffect: '610:2971',
  VisuallyHidden: '513:374',
  WaterfallChart: '610:6492',
  Watermark: '287:19',
  WorkspacePanel: undefined,
  WorldMap: '611:389'
} as const satisfies Record<LumenComponentName, string | undefined>

export const getFigmaComponentUrl = (nodeId?: string) =>
  nodeId ? `${figmaLibraryUrl}?node-id=${nodeId.replace(':', '-')}` : figmaLibraryUrl

export interface ComponentCollection {
  description: string
  names: readonly string[]
  title: string
}

export const componentCollections: ComponentCollection[] = [
  {
    title: 'Buttons and actions',
    description: 'Choose navigation, action, grouped, or compact floating controls.',
    names: ['Button', 'ButtonLink', 'ButtonGroup', 'Toggle', 'ToggleGroup', 'Toolbar', 'SpeedDial']
  },
  {
    title: 'Text entry',
    description: 'Start with Input, then choose a purpose-built field only when the data needs it.',
    names: [
      'Input',
      'Textarea',
      'SearchField',
      'NumberField',
      'AmountField',
      'PhoneInput',
      'InputOTP',
      'Mentions',
      'CharacterCount',
      'SecretValue',
      'InlineEdit'
    ]
  },
  {
    title: 'Selection controls',
    description: 'Compare native, custom, binary, grouped, and hierarchical selection patterns.',
    names: [
      'NativeSelect',
      'Select',
      'Combobox',
      'Autocomplete',
      'Cascader',
      'TreeSelect',
      'Checkbox',
      'RadioGroup',
      'Switch',
      'Segmented',
      'SeatMap'
    ]
  },
  {
    title: 'Dates and time',
    description: 'Pick dates and times, display a fixed instant, or follow a live countdown.',
    names: ['Calendar', 'DatePicker', 'DateRangePicker', 'TimeField', 'FormattedDate', 'Timer']
  },
  {
    title: 'Dialogs and contextual layers',
    description: 'Match the layer to the task: blocking, edge-mounted, anchored, or explanatory.',
    names: [
      'Dialog',
      'DialogHeader',
      'DialogTitle',
      'DialogBody',
      'DialogFooter',
      'DialogClose',
      'DialogForm',
      'AlertDialog',
      'Sheet',
      'Drawer',
      'Popover',
      'HoverCard',
      'Tooltip',
      'Popconfirm',
      'Tour'
    ]
  },
  {
    title: 'Menus and commands',
    description: 'Use application menus, contextual actions, navigation, searchable commands, or site search.',
    names: [
      'DropdownMenu',
      'ContextMenu',
      'Menubar',
      'NavigationMenu',
      'ContextNavigation',
      'Command',
      'SearchDialog',
      'SearchDialogTrigger'
    ]
  },
  {
    title: 'Status and messaging',
    description: 'Separate persistent guidance, inline status, empty states, and transient notifications.',
    names: ['Alert', 'Banner', 'Callout', 'Note', 'Empty', 'Message', 'StatusDot', 'ScrollProgress', 'Toast']
  },
  {
    title: 'Structured data',
    description: 'Choose the lightest structure that supports the required hierarchy and interaction.',
    names: [
      'Descriptions',
      'DescriptionItem',
      'DescriptionTerm',
      'DescriptionDetail',
      'Table',
      'DataTable',
      'Tree',
      'TreeGrid',
      'VirtualList'
    ]
  },
  {
    title: 'Data visualization',
    description:
      'Match compact metrics, custom plots, categorical comparisons, ordered trends, relationships, matrices, ranges, mixed marks, and part-to-whole breakdowns to the question.',
    names: [
      'Stat',
      'StatGroup',
      'Meter',
      'FormattedNumber',
      'Sparkline',
      'Chart',
      'BarChart',
      'LineChart',
      'PieChart',
      'ScatterChart',
      'Heatmap',
      'RangeChart',
      'ComboChart',
      'Histogram',
      'BulletChart',
      'LollipopChart',
      'DumbbellChart',
      'WaterfallChart',
      'CalendarHeatmap',
      'FunnelChart',
      'BoxPlot'
    ]
  },
  {
    title: 'Disclosure and navigation',
    description: 'Organize related content with progressive disclosure or local navigation.',
    names: [
      'Accordion',
      'Collapsible',
      'Tabs',
      'Breadcrumb',
      'Pagination',
      'Stepper',
      'Anchor',
      'PageNav',
      'HeadingAnchor',
      'RouteProgress',
      'LoadMore'
    ]
  },
  {
    title: 'Page structure and settings',
    description: 'Build website chrome, application navigation, page introductions, and preference rows.',
    names: [
      'SiteHeader',
      'SiteFooter',
      'SiteFooterGroup',
      'AppHeader',
      'Sidebar',
      'SidebarItem',
      'SidebarTrigger',
      'PageHeader',
      'SectionHeader',
      'Hero',
      'WorkspacePanel',
      'SettingsRow'
    ]
  },
  {
    title: 'Lists and bulk actions',
    description: 'Choose explicit selection, accessible reordering, or two-action card triage.',
    names: ['ReorderableList', 'SelectionBar', 'SwipeCard', 'DataTable', 'Transfer']
  },
  {
    title: 'Developer documentation',
    description: 'Compose quick starts, copyable commands, shell output, and feature explanations.',
    names: ['Steps', 'FeatureGrid', 'InstallCommand', 'Terminal', 'Code', 'CodeTabs', 'CopyButton']
  },
  {
    title: 'Editorial content and motion',
    description:
      'Add testimonials, sharing, entrances, rolling text, and scroll-linked presentation with reduced-motion fallbacks.',
    names: [
      'Testimonial',
      'TestimonialGroup',
      'ShareLinks',
      'Marquee',
      'SplitText',
      'TextRoll',
      'AnimatedNumber',
      'ScrollReveal',
      'RevealGroup',
      'Parallax',
      'ViewProgress'
    ]
  },
  {
    title: 'Form layout',
    description: 'Give a form its own look, group related fields, split long forms and present choices.',
    names: ['Form', 'FieldGroup', 'FormSection', 'FormActions', 'ChoiceList', 'RadioCard', 'CheckboxCard']
  },
  {
    title: 'Dots',
    description:
      'Use one dot style for backgrounds, waiting, covered content, pictures, amounts, routes and sound, with a control that pauses the page’s motion.',
    names: [
      'DotField',
      'DotText',
      'DotMorph',
      'DotBorder',
      'DotBurst',
      'DotConstellation',
      'DotDrawing',
      'DotScroll',
      'DotCounter',
      'DotDissolve',
      'DotMagnet',
      'DotPageTransition',
      'DotPoster',
      'DotReadingProgress',
      'DotReveal',
      'DotScramble',
      'DotTicker',
      'DotTypography',
      'DotScene',
      'DotSequence',
      'DotGeometry',
      'DotAudio',
      'DotPhysics',
      'DotIllustration',
      'DotGradient',
      'DotSignature',
      'AnimationTimeline',
      'KeyframeEditor',
      'GradientEditor',
      'CanvasToolbar',
      'PresetGallery',
      'DotSpectrum',
      'DotTrail',
      'DotTransition',
      'DotCursor',
      'DotSurface',
      'DotVeil',
      'DotStatus',
      'DotShape',
      'DotImage',
      'DotProgress',
      'DotGlobe',
      'DotFlow',
      'DotChart',
      'DotWave',
      'MotionToggle'
    ]
  },
  {
    title: 'Assistant conversations',
    description: 'Compose prompts, streaming answers, reasoning summaries, tools, approvals, and response actions.',
    names: [
      'PromptComposer',
      'VoiceRecorder',
      'PromptSuggestions',
      'StreamMessage',
      'Reasoning',
      'ToolActivity',
      'SourceCitation',
      'ApprovalCard',
      'MessageActions'
    ]
  }
]

export const frameworkSetups: FrameworkSetup[] = [
  {
    id: 'astro',
    installCommands,
    label: 'Astro',
    lang: 'astro',
    note: 'Astro components import their own CSS. Install @santi020k/lumen separately as a development dependency for CLI commands. Mount UIPrimitives once in your root layout only if you use interactive primitives; do not add it beside every component.',
    packageName: '@santi020k/lumen-astro',
    usage: astroUsage
  },
  {
    id: 'react',
    installCommands: buildInstallCommands('@santi020k/lumen-react'),
    label: 'React',
    lang: 'tsx',
    note: 'Install the runtime adapter; add @santi020k/lumen separately for the optional CLI. Load foundation and component CSS, or retain full styles.css. React ships the same styled markup and data contract, including data-display, overlay, form, rich text, and schedule attributes; use hooks for behavior-heavy primitives.',
    packageName: '@santi020k/lumen-react',
    usage: reactUsage
  },
  {
    id: 'elements',
    installCommands: buildInstallCommands('@santi020k/lumen-elements'),
    label: 'Elements',
    lang: 'html',
    note: 'Install the runtime adapter; add @santi020k/lumen separately for the optional CLI. Load foundation and component CSS and register each used element. This example imports the registration catalog and registers only the listed elements. Use public components/<name> registrations where available to reduce the dependency graph; registration scope alone does not prove selective JavaScript delivery.',
    packageName: '@santi020k/lumen-elements',
    usage: elementsUsage
  }
]

export const frameworkPackages = [
  [
    'Astro',
    '@santi020k/lumen-astro',
    'Reference',
    'Reference implementation of the full primitive catalog, shared CSS, and progressive-enhancement runtime.'
  ],
  [
    'React',
    '@santi020k/lumen-react',
    'Full catalog',
    'React implementation of the full primitive catalog using the shared class, token, and data contract.'
  ],
  [
    'Elements',
    '@santi020k/lumen-elements',
    'Full catalog',
    'Standards-based implementation of the full primitive catalog using the shared class, token, and data contract.'
  ],
  [
    'Core',
    '@santi020k/lumen-core',
    'Shared foundation',
    'Design tokens, component metadata, and utilities shared by every framework implementation.'
  ]
] as const

export const frameworkGuides = [
  {
    body: [
      'Reference implementation for markup, props, automatic component CSS, and selective progressive enhancement.',
      'Await LumenInitUiPrimitives(scope) for markup you add later; ui:ready follows completion and ui:runtime-error reports failed enhancement.',
      'Mount UIPrimitives once in the root layout for interactive primitives and CustomEvents.',
      'Use lumen add Component or lumen add recipe-name --target astro when you want local .astro starter files.'
    ],
    code: `---
import { Button, Card } from '@santi020k/lumen-astro'
import UIPrimitives from '@santi020k/lumen-astro/runtime'
---

<UIPrimitives />
<Card><Button>Save</Button></Card>`,
    id: 'astro',
    lang: 'astro',
    packageName: '@santi020k/lumen-astro',
    title: 'Astro'
  },
  {
    body: [
      'React components mirror the same ui-* classes, data attributes, and prop names where React naming allows it.',
      'DataTable renders the same structured row contract and VirtualList provides built-in fixed-height windowing.',
      'Use React hooks such as useDialog, usePopover, useDropdownMenu, useContextMenu, useTabs, useSelect, useFormValidation, useCalendar, useInputOTP, useDateRangePicker, useRichTextEditor, useSchedule, useKanban, useResizable, useThemeBuilder, useThemeToggle, useToast, and useTooltip for behavior-heavy primitives.',
      'Use lumen add Component --target react or lumen add recipe-name --target react when you want local .tsx starter files.'
    ],
    code: `import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import { Button } from '@santi020k/lumen-react/components/button'

export function Actions() {
  return <Button type="submit">Save</Button>
}`,
    id: 'react',
    lang: 'tsx',
    packageName: '@santi020k/lumen-react',
    title: 'React'
  },
  {
    body: [
      'Custom elements expose the shared class and data contract through lumen-* tags that work in plain HTML or any framework.',
      'Call defineLumenElements once before using the tags; behavior-backed elements include DataTable selection/sort, form validation, calendar grids, OTP segmentation, date range syncing, rich text commands, context menu triggers, schedule drag/drop and file drag/drop, tours, anchor scroll spy, transfer, mentions, cascader and tree selection, resizable pane sizing, ThemeBuilder export, VirtualList range events, overlays, tabs, tooltip, and toast.',
      'For Badge, Button, and Card-only surfaces, use their @santi020k/lumen-elements/components/* entrypoints to avoid bundling the complete catalog.',
      'Use lumen add Component --target elements or lumen add recipe-name --target elements when you want local Elements starter files.'
    ],
    code: `<script type="module">
  import '@santi020k/lumen-elements/styles/foundation.css'
  import '@santi020k/lumen-elements/styles/components/card.css'
  import '@santi020k/lumen-elements/styles/components/button.css'
  import { defineLumenCard } from '@santi020k/lumen-elements/components/card'
  import { defineLumenButton } from '@santi020k/lumen-elements/components/button'

  defineLumenCard()
  defineLumenButton()
</script>

<lumen-card><lumen-button>Save</lumen-button></lumen-card>`,
    id: 'elements',
    lang: 'html',
    packageName: '@santi020k/lumen-elements',
    title: 'Elements'
  }
] as const

export const runtimeFeatures = [
  ['Dialogs and sheets', 'Trigger, dismiss, escape-key, and focus behavior for modal surfaces.'],
  ['Menus and popovers', 'Lightweight disclosure patterns for contextual actions and floating content.'],
  ['Tabs and command lists', 'Progressively enhanced keyboard navigation and client-side filtering.'],
  ['Toasts and carousel controls', 'Document-level behavior for transient feedback and slide navigation.']
] as const

const apiRow = (
  attribute: string,
  values: string,
  defaultValue: string,
  description: string,
  frameworks?: ComponentApiRow['frameworks']
): ComponentApiRow => ({
  ...(frameworks ? { frameworks } : {}),
  attribute,
  defaultValue,
  description,
  values
})

const chartDatumApiRows = [
  apiRow(
    'drilldown',
    'boolean (Astro / Elements attribute)',
    'false',
    'Enables plotted datum actions and an equivalent native button disclosure, including with hidden tables. Astro requires UIPrimitives; Elements owns its lifecycle.'
  ),
  apiRow(
    'onDatumActivate',
    '(detail: LumenChartDatumActivationDetail) => void (React)',
    '-',
    'Enables React datum actions and receives validated values with raw identities. Navigation and filtering remain application owned.',
    ['react']
  ),
  apiRow(
    'explore-data-label, datum-action-prefix, datumActionFormatter',
    'string attributes, (context: string) => string property (Elements)',
    'English labels',
    'Localizes the Elements disclosure and datum actions.'
  ),
  apiRow(
    'labels.exploreData, labels.formatDatumAction',
    'string, (context: string) => string',
    'English labels',
    'Localizes the actions disclosure and each contextual datum button.'
  )
] as const

const commonApiRows = [
  apiRow('class, className', 'string', '""', 'Merges custom classes with the generated ui-* root classes.'),
  apiRow(
    '...native attributes',
    'HTML attributes',
    '-',
    'Forwards standard attributes to the root element unless the component consumes them.'
  )
] as const

const glassApiRow = apiRow(
  'glass',
  'boolean | "subtle" | "strong"',
  'false',
  'Applies the tokenized liquid-glass surface treatment with backdrop-filter fallbacks; "subtle" and "strong" adjust the fill intensity.'
)

const transitionNameApiRow = apiRow(
  'transitionName',
  'string',
  '-',
  'Names the element for shared-element view transitions: the element with the same name on the next page or view morphs from this one with the motion move spring. Names must be unique on a page; characters outside letters, digits, - and _ become -. Cross-document navigation needs styles/page-transitions.css. In Elements, set view-transition-name and view-transition-class: ui-shared in the style attribute.',
  ['astro', 'react']
)

const disclosureTriggerApiRow = apiRow(
  'data-ui-trigger',
  'boolean attribute',
  '-',
  'Marks the child trigger that opens and closes the adjacent disclosure panel.'
)

const dialogTriggerApiRows = (name: string) =>
  [
    apiRow('id', 'string', '-', 'Connects the dialog surface to a matching trigger attribute value.'),
    apiRow(`data-ui-${name}-trigger`, 'target id', '-', 'Marks an external trigger and points it at the dialog id.'),
    apiRow(`data-ui-${name}-close`, 'boolean attribute', '-', 'Marks a child control that closes the nearest dialog.')
  ] as const

const keyboardRows = (...rows: [key: string, action: string][]): KeyboardInteractionRow[] =>
  rows.map(([key, action]) => ({ action, key }))

const disclosureKeyboardInteractions = keyboardRows(
  ['ArrowDown, Enter, Space on trigger', 'Open the panel and move focus to the first focusable item.'],
  ['Escape in panel', 'Close the panel and return focus to the trigger.'],
  ['ArrowDown, ArrowUp in panel', 'Move focus through focusable panel items, wrapping at the ends.'],
  ['Home, End in panel', 'Move focus to the first or last focusable panel item.']
)

const rovingGroupKeyboardInteractions = keyboardRows(
  ['ArrowRight, ArrowDown', 'Move roving focus to the next item, wrapping at the end.'],
  ['ArrowLeft, ArrowUp', 'Move roving focus to the previous item, wrapping at the start.'],
  ['Home, End', 'Move roving focus to the first or last item.']
)

// Dialog, AlertDialog, Drawer and Sheet open a native modal <dialog> with showModal(), so the browser
// places initial focus and keeps Tab inside; Lumen closes on Escape and returns focus to the opener.
const modalDialogKeyboardInteractions = keyboardRows(
  [
    'Enter, Space on the trigger',
    'Open the modal dialog. Focus moves to the control with autofocus, or else the first focusable control.'
  ],
  ['Tab, Shift+Tab', 'Move focus within the open dialog; the rest of the page is inert until it closes.'],
  ['Escape', 'Close the dialog and return focus to the control that opened it.']
)

const keyboardInteractionsByComponent: Partial<Record<string, readonly KeyboardInteractionRow[]>> = {
  AlertDialog: modalDialogKeyboardInteractions,
  BarChart: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  LineChart: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  PieChart: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  ScatterChart: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  ComboChart: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  Heatmap: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  RangeChart: keyboardRows(
    ['Tab', 'Focus the actions disclosure and its native buttons in document order.'],
    [
      'Enter, Space',
      'Toggle the disclosure or activate the focused datum button. Actions remain available when the data table is hidden.'
    ]
  ),
  DataTable: keyboardRows(
    [
      'Enter, Space on a sortable header',
      'Sort by that column. Single-sort mode cycles ascending, descending, and original order; multi-sort mode replaces the active criteria with this column.'
    ],
    [
      'Shift+Enter, Shift+click on a sortable header',
      'With multiSort (multi-sort in Elements), add the column as the next criterion or reverse it while preserving earlier criteria. React requires sorting or defaultSorting.'
    ],
    ['Space on a row checkbox', 'Select or clear that record when the table is selectable.']
  ),
  Dialog: modalDialogKeyboardInteractions,
  DialogForm: keyboardRows(
    [
      'Enter in a text field',
      'Submit the form. If a field is invalid, the dialog stays open and focus moves to the first error.'
    ],
    ['Escape', 'Close the dialog as usual and clear the errors. While a submission is pending, Escape does nothing.']
  ),
  SwipeCard: keyboardRows(
    [
      'ArrowLeft, ArrowRight on the focused card',
      'Choose the action on that side. Start and end follow the writing direction, so ArrowLeft chooses the end action in RTL.'
    ],
    ['Tab', 'Move to the visible action buttons below the card.'],
    ['Enter, Space on an action button', 'Choose that action, the same as swiping.']
  ),
  SearchDialog: keyboardRows(
    [
      'Ctrl+K, Command+K',
      'Open the dialog outside text fields and other dialogs. Press again to focus its field, or to close it with shortcut="toggle" in Astro.'
    ],
    ['Type in the search field', 'Search for the query. A newer query cancels the previous request.'],
    [
      'ArrowDown, ArrowUp',
      'Move between results, wrapping at the ends. Astro listbox mode keeps focus in the field while changing the active option.'
    ],
    ['Enter in the field', 'Follow the active option in listbox mode or the first link otherwise.'],
    ['Enter on a result', 'Follow the link and close the dialog.'],
    ['Escape', 'Close the dialog and return focus to the trigger, or to where it was before the shortcut.']
  ),
  SearchDialogTrigger: keyboardRows(
    ['Enter, Space on the trigger', 'Open the search dialog. Before the dialog is ready, Enter follows the link.'],
    ['Escape in the dialog', 'Close the dialog and return focus to the trigger.']
  ),
  Sheet: modalDialogKeyboardInteractions,
  SidebarTrigger: keyboardRows(
    ['Enter, Space on the trigger', 'Open or close the collapsed sidebar below 48rem.'],
    ['Escape in the sidebar', 'Close the sidebar and return focus to the trigger.'],
    ['Enter on a sidebar link', 'Follow the link and close the sidebar.'],
    ['Tab out of the sidebar', 'Close the sidebar once focus leaves it.']
  ),
  SiteHeader: keyboardRows(
    [
      'Enter, Space on menu toggle',
      'Open or close the collapsed navigation on narrow widths. A sheet moves focus to its close button.'
    ],
    ['Escape in header', 'Close the open menu or sheet and return focus to the toggle.'],
    ['Enter, Space on the sheet close button', 'Close the sheet and return focus to the toggle.'],
    ['Enter on a menu link', 'Follow the link and close the menu.'],
    ['Tab out of the sheet', 'Close the sheet once focus leaves it.']
  ),
  HeadingAnchor: keyboardRows(
    ['Tab', 'Reach the permalink, then the copy button; both stay visible while focused.'],
    ['Enter on the permalink', 'Follow the fragment link to the section.'],
    ['Enter, Space on copy', 'Copy the absolute section URL and announce the result.']
  ),
  LoadMore: keyboardRows(
    ['Enter, Space', 'Request more items, or retry after an error. Focus stays on the button while loading.'],
    ['Tab', 'After a load with focusNewItems, focus starts at the first new item.']
  ),
  DotDrawing: keyboardRows(
    ['Arrow keys', 'Move the cursor. Hold Shift to draw while moving.'],
    ['Space, Enter', 'Toggle the current point.'],
    ['Delete', 'Clear the drawing.']
  ),
  DotConstellation: keyboardRows(
    ['Arrow keys', 'Move to the next or previous visible item.'],
    ['Enter', 'Activate the focused link or button.']
  ),
  DotVeil: keyboardRows(
    ['Tab', 'Focus the button. While the veil is closed, links and controls under it are skipped.'],
    ['Enter, Space', 'Show or hide the content. Focus stays on the button.']
  ),
  MotionToggle: keyboardRows(['Enter, Space', 'Pause or resume every Lumen animation on the page.']),
  DotGlobe: keyboardRows(
    ['Tab', 'Focus the globe when interactive is on.'],
    ['Arrow keys', 'Turn the globe a step in that direction.']
  ),
  DotFlow: keyboardRows(
    ['Tab', 'Reach each outgoing amount when interactive is on.'],
    ['Enter, Space', 'Follow the stream of that amount, or show every stream again.']
  ),
  VoiceRecorder: keyboardRows(
    ['Tab', 'Move between recording, playback and trimming controls.'],
    ['Enter, Space', 'Activate the focused control. Recording starts only when you ask for it.'],
    ['Arrow keys', 'Seek in the preview or adjust where the clip starts and ends.']
  ),
  DotWave: keyboardRows(
    ['Enter, Space on the button', 'Play or pause the sound.'],
    ['Arrow keys on the position', 'Move one second backward or forward.'],
    ['Home, End on the position', 'Go to the start or the end.']
  ),
  WorldMap: keyboardRows(
    ['Tab', 'Focus the country picker.'],
    [
      'ArrowDown, ArrowUp',
      'Move through countries. Astro opens its themed picker; the native select in React and Web Components changes the country.'
    ],
    ['Enter, Space', 'In Astro, choose the focused country and close the picker.'],
    ['Escape', 'In Astro, close the picker and return focus to its trigger.']
  ),
  MediaViewport: keyboardRows(
    ['+ / -', 'Zoom in or out while the viewport is focused.'],
    ['Arrow keys', 'Pan the zoomed media.'],
    ['Home', 'Fit the media and reset pan.']
  ),
  MediaThumbnail: keyboardRows(['Enter / Space', 'Request selection using the named native button.']),
  ImageComparison: keyboardRows(
    ['Arrow keys', 'Adjust the reveal using the native range control; horizontal direction follows writing direction.'],
    ['Home / End', 'Reveal the full before / after image.']
  ),
  Calendar: keyboardRows(
    [
      'Enter, Space on a day',
      'Select the focused day, update the hidden input, and dispatch native input and change events from that input.'
    ],
    ['ArrowRight, ArrowLeft', 'Move day focus by one day.'],
    ['ArrowDown, ArrowUp', 'Move day focus by one week.'],
    ['Home, End', 'Move focus to the first or last day in the current week row.'],
    ['PageDown, PageUp', 'Move focus to the same date in the next or previous month.']
  ),
  CodeTabs: keyboardRows(
    ['ArrowRight', 'Activate and focus the next code example, wrapping at the end.'],
    ['ArrowLeft', 'Activate and focus the previous code example, wrapping at the start.'],
    ['Home, End', 'Activate and focus the first or last code example.']
  ),
  Combobox: keyboardRows(
    ['Escape in input', 'Close the listbox and clear the active option while keeping focus in the input.'],
    [
      'ArrowDown, ArrowUp in input',
      'Open the listbox and move the active option through enabled visible choices, wrapping at the ends. Focus stays in the input through aria-activedescendant.'
    ],
    [
      'Enter in input',
      'Select the active option and close the listbox. With no active option, leave native input behavior unchanged.'
    ],
    ['Type characters', 'Filter the options while retaining native text editing in the input.']
  ),
  ContextMenu: keyboardRows(
    [
      'ContextMenu, Shift+F10 on trigger',
      'Open the linked menu near the trigger and focus the first focusable menu item.'
    ],
    ['Escape in menu', 'Close the menu and return focus to the trigger.'],
    ['ArrowDown, ArrowUp in menu', 'Move focus through focusable menu items, wrapping at the ends.'],
    ['Home, End in menu', 'Move focus to the first or last focusable menu item.']
  ),
  DatePicker: keyboardRows(
    ['Enter, Space on trigger', 'Open the calendar popover.'],
    ['ArrowDown on trigger', 'Open the calendar and move focus to the selected day, today, or first available day.'],
    ['Arrow keys in calendar', 'Move focus by day or week without opening a browser-native date picker.'],
    ['PageDown, PageUp in calendar', 'Move to the same date in the next or previous month.'],
    ['Enter, Space on a day', 'Select the focused date, close the popover, and return focus to the trigger.'],
    ['Escape', 'Close the calendar without changing the value and return focus to the trigger.']
  ),
  Drawer: modalDialogKeyboardInteractions,
  DropdownMenu: disclosureKeyboardInteractions,
  InputOTP: keyboardRows(
    [
      'ArrowLeft, ArrowRight',
      'Move the native input selection one position left or right and sync the visible segments.'
    ],
    [
      'Home, End',
      'Move the native input selection to the start or end of the current value and sync the visible segments.'
    ]
  ),
  SeatMap: keyboardRows(
    [
      'Tab',
      'Move to the scrolling plan, then to the first selected seat or the first free one. The seats are one tab stop.'
    ],
    [
      'Arrow keys',
      'Move to the next free seat in that direction, as the plan is drawn. At an edge, focus stays and the page does not scroll.'
    ],
    ['Home, End', 'Move to the first or last free seat of the row or table.'],
    ['Space', 'Select or clear the focused seat.']
  ),
  ListBox: keyboardRows(
    ['Arrow Down / Arrow Up', 'Moves the active option, skipping disabled options.'],
    ['Home / End', 'Moves to the first or last enabled option.'],
    ['Space / Enter', 'Selects or toggles the active option.'],
    ['Type characters', 'Moves to the first enabled option whose label matches the typed prefix.']
  ),
  Menubar: rovingGroupKeyboardInteractions,
  NavigationMenu: rovingGroupKeyboardInteractions,
  CheckboxCard: keyboardRows(['Tab', 'Focus the native checkbox.'], ['Space', 'Toggle the focused choice.']),
  Marquee: keyboardRows(
    [
      'Tab',
      'Reaches focusable children in the visible list once, which pauses the loop; the clone is inert. Then reaches the pause control.'
    ],
    ['Space', 'Toggles the native pause control.']
  ),
  SecretValue: keyboardRows(
    ['Tab', 'Move between the Show or Hide toggle, the Copy action after reveal, and Try again after a failure.'],
    ['Enter / Space', 'Reveal or hide the value, copy it, or retry loading it.']
  ),
  InlineEdit: keyboardRows(
    [
      'Enter, Space on Edit',
      'Open the editor and focus the field. A single-line field selects its text; a multiline field puts the caret at the end.'
    ],
    ['Tab', 'Move between the field, Save, and Cancel.'],
    ['Enter in a single-line field', 'Save the value.'],
    ['Control+Enter, Command+Enter in a multiline field', 'Save the value. Enter alone adds a new line.'],
    ['Escape in the editor', 'Cancel, restore the saved value, and return focus to Edit.']
  ),
  MessageActions: keyboardRows(
    ['Tab', 'Move between Copy, Retry, and the two rating buttons.'],
    ['Enter / Space', 'Copy the message, request a retry, or press a rating. Pressing the selected rating clears it.']
  ),
  PromptSuggestions: keyboardRows(
    ['Tab', 'Move between suggestions.'],
    ['Enter / Space', 'Put the suggestion into the target composer and move focus to its text.']
  ),
  Reasoning: keyboardRows(
    ['Tab', 'Focus the summary.'],
    ['Enter / Space', 'Show or hide the reasoning. Once you choose, a status change no longer opens or closes it.']
  ),
  RadioCard: keyboardRows(
    ['Tab', 'Enter or leave the native radio group.'],
    ['Arrow keys', 'Move and select within enabled choices sharing a name.'],
    ['Space', 'Select the focused choice.']
  ),
  RadioGroup: rovingGroupKeyboardInteractions,
  Rating: keyboardRows(
    ['Tab', 'Move to the selected star, or to the first star while nothing is selected.'],
    ['Arrow keys', 'Select the next or previous star, wrapping at the ends and following the reading direction.'],
    ['Home, End', 'Select the lowest or highest score.'],
    ['Enter, Space', 'Select the focused star.']
  ),
  ReorderableList: keyboardRows(
    ['Enter, Space on a handle', 'Grab the item, or drop a grabbed item at its current position.'],
    ['Arrow Up, Arrow Down', 'Move the grabbed item one position. Home and End move it to the first or last position.'],
    ['Escape', 'Cancel the move and return the item to where it started.'],
    ['Enter, Space on Move up or Move down', 'Move the item one position immediately when move buttons are shown.']
  ),
  SelectionBar: keyboardRows(
    ['Tab', 'Move through the actions and the clear button.'],
    ['Escape in the bar', 'Clear the selection when clearOnEscape is set.']
  ),
  Resizable: keyboardRows(
    [
      'ArrowLeft, ArrowRight on a horizontal handle',
      'Resize the leading panel by 2 percentage points, or 10 with Shift held.'
    ],
    [
      'ArrowUp, ArrowDown on a vertical handle',
      'Resize the leading panel by 2 percentage points, or 10 with Shift held.'
    ],
    ['Home, End on a handle', 'Resize the leading panel to its configured minimum or maximum size.']
  ),
  Select: keyboardRows(
    [
      'Printable key on trigger or option',
      'Open the listbox and focus the next enabled option whose text starts with the typed buffer.'
    ],
    ['Escape on trigger or option', 'Close the listbox. Escape on an option also returns focus to the trigger.'],
    ['ArrowDown, ArrowUp on trigger', 'Open the listbox and focus the next or previous enabled option.'],
    ['Home, End on trigger', 'Open the listbox and focus the first or last enabled option.'],
    ['Enter, Space on trigger', 'Open the listbox and focus the selected option, or the first enabled option.'],
    [
      'Enter, Space on an option',
      'Select the focused option, sync the native select, and dispatch native input and change events from the select.'
    ],
    ['ArrowDown, ArrowUp on an option', 'Move focus through enabled options, wrapping at the ends.'],
    ['Home, End on an option', 'Move focus to the first or last enabled option.']
  ),
  SpeedDial: keyboardRows(
    ['Enter, Space on trigger', 'Open or close the action menu.'],
    ['Arrow keys on trigger', 'Open the menu and move focus to its first or last action.'],
    ['Arrow keys in menu', 'Move focus through actions, wrapping at either end.'],
    ['Home, End in menu', 'Move focus to the first or last action.'],
    ['Escape', 'Close the action menu and return focus to the trigger.']
  ),
  Tabs: keyboardRows(
    ['ArrowRight', 'Activate and focus the next tab, wrapping at the end.'],
    ['ArrowLeft', 'Activate and focus the previous tab, wrapping at the start.'],
    ['Home, End', 'Activate and focus the first or last tab.']
  ),
  Toast: keyboardRows(['Escape in a toast', 'Dismiss the focused toast.']),
  ToggleGroup: rovingGroupKeyboardInteractions
}

export const runtimeEvents: RuntimeEventRow[] = [
  {
    name: 'ui:chart-cursor-change',
    target: 'LineChart',
    when: 'An interactive chart cursor changes through keyboard, pointer, or touch.',
    detail: '{ x: number | string | null }'
  },
  {
    detail:
      'LumenChartDatumActivationDetail: series { seriesId, x, y, datumId? }, heatmap { x, y, value, datumId? }, range { x, low, high, datumId? }',
    name: 'ui:chart-datum-activate',
    target: 'Astro chart figure or Elements data chart host',
    when: 'Fires once after a plotted datum or its native action button is activated. Requires drilldown. Astro uses UIPrimitives, Elements owns its lifecycle, and React uses onDatumActivate instead.'
  },
  {
    detail: '{ state: "error" | "loading" | "ready" | "unavailable" }',
    name: 'ui:attachment-preview-change',
    target: 'AttachmentPreview root',
    when: 'Fires after a preview state changes. The event never includes the file URL.'
  },
  {
    detail: '{ zoom: number, x: number, y: number }',
    name: 'ui:media-viewport-change',
    target: 'MediaViewport root',
    when: 'Reports an accepted zoom, pan or fit interaction.'
  },
  {
    detail: '{ id: string, selected: boolean }',
    name: 'ui:media-selection-request',
    target: 'MediaThumbnail root',
    when: 'Requests host-owned selection; the host reflects accepted state.'
  },
  {
    detail: '{ value: number }',
    name: 'ui:image-comparison-change',
    target: 'ImageComparison root',
    when: 'Fires as the native range changes the percentage of the after image revealed.'
  },
  {
    detail: '{ value: string }',
    name: 'ui:copy-success',
    target: 'CopyButton',
    when: 'Fires after arbitrary text is written to the clipboard.'
  },
  {
    detail: '{ error: unknown }',
    name: 'ui:copy-error',
    target: 'CopyButton',
    when: 'Fires when the Clipboard API is unavailable or rejects the write.'
  },
  {
    detail:
      'LumenSearchDialogRequestDetail: { query: string, signal: AbortSignal, respondWith(results: LumenSearchResults | Promise<LumenSearchResults>): void }',
    name: 'ui:search-dialog-request',
    target: 'SearchDialog dialog ([data-ui-search-dialog]) or lumen-search-dialog host',
    when: 'Cancelable. Bubbles for each query when the dialog has no search provider; bindLumenSearchDialog answers it for you. Call respondWith synchronously; only the first response counts. A newer query, closing, or removing the dialog aborts signal. Without a response the dialog shows the failure status; preventDefault leaves it idle. React and Elements can pass a search provider instead.'
  },
  {
    detail: 'LumenSecretValueRequestDetail: { respondWith(value: Promise<string> | string): void }',
    name: 'ui:secret-value-request',
    target: 'SecretValue root ([data-ui-secret-value] or lumen-secret-value)',
    when: 'Fires on reveal when no value is cached or embedded. Call respondWith synchronously with the value or a Promise; call preventDefault to cancel the reveal. React uses loadValue instead.'
  },
  {
    detail: '{ state: "error" | "hidden" | "loading" | "revealed" }',
    name: 'ui:secret-value-change',
    target: 'SecretValue root',
    when: 'Fires after the reveal state changes. The event never includes the value.'
  },
  {
    detail: 'LumenDotDrawingChangeDetail: { value: string, path: string }',
    name: 'ui:dot-drawing-change',
    target: 'DotDrawing root',
    when: 'Bubbles after a pointer stroke or keyboard edit changes the grid. React also accepts onDrawingChange.'
  },
  {
    detail: 'LumenDotVeilChangeDetail: { open: boolean }',
    name: 'ui:dot-veil-change',
    target: 'DotVeil root ([data-ui-dot-veil] or lumen-dot-veil)',
    when: 'Bubbles after the button, or a press on the dots, shows or hides the content. Opening the veil from code does not fire it. React uses onOpenChange instead.'
  },
  {
    detail: 'LumenInlineEditChangeDetail: { name: string, previousValue: string, value: string, revert(): void }',
    name: 'ui:inline-edit-change',
    target: 'InlineEdit root ([data-ui-inline-edit] or lumen-inline-edit)',
    when: 'Cancelable. Bubbles when Save or Enter commits a valid value that differs from the saved one. Call preventDefault to keep the editor open. Otherwise the new value shows, focus returns to Edit, and the status announces it. Save detail.value in the application and call detail.revert() if that request fails. React uses onValueChange instead.'
  },
  {
    detail: 'LumenMessageRetryDetail: { messageId: string }',
    name: 'ui:message-retry',
    target: 'MessageActions root ([data-ui-message-actions] or lumen-message-actions)',
    when: 'Bubbles when Retry is pressed. It only requests a new response; the application regenerates it. React uses onRetry instead.'
  },
  {
    detail: 'LumenMessageFeedbackDetail: { messageId: string, value: "positive" | "negative" | null }',
    name: 'ui:message-feedback',
    target: 'MessageActions root ([data-ui-message-actions] or lumen-message-actions)',
    when: 'Cancelable. Bubbles when a rating is pressed; null clears the earlier choice. Unless canceled, the root updates data-feedback. The application stores the rating. React uses onFeedback instead.'
  },
  {
    detail: 'LumenPromptSuggestionDetail: { value: string }',
    name: 'ui:prompt-suggestion',
    target: 'PromptSuggestions root ([data-ui-prompt-suggestions] or lumen-prompt-suggestions)',
    when: 'Cancelable. Bubbles when a suggestion is chosen. Unless canceled, the prompt fills the target composer and submits it with submitOnSelect. React also calls onSuggestionSelect.'
  },
  {
    detail: 'null',
    name: 'ui:popconfirm-confirm',
    target: 'Astro or Elements Popconfirm root ([data-ui-popconfirm])',
    when: 'Bubbles when the enabled Confirm action is activated, before the panel closes. Handle the confirmed operation in this listener; Popconfirm does not perform it. Call preventDefault() synchronously to keep the panel open.'
  },
  {
    detail: 'null',
    name: 'ui:popconfirm-cancel',
    target: 'Astro or Elements Popconfirm root ([data-ui-popconfirm])',
    when: 'Bubbles when the enabled Cancel action is activated, before the panel closes. Call preventDefault() synchronously to keep the panel open. Escape and outside dismissal do not emit this event.'
  },
  {
    detail: '{ value: number }',
    name: 'change',
    target: 'Astro or Elements Rating root ([data-ui-rating] or lumen-rating)',
    when: 'Bubbles after someone selects a different star. React uses onValueChange instead.'
  },
  {
    detail: '{ from: string, to: string, values: string[] }',
    name: 'ui:transfer-change',
    target: 'Transfer root ([data-ui-transfer])',
    when: 'Fires after checked items move between the source and target collections.'
  },
  {
    detail: '{ value: string }',
    name: 'ui:cascader-change',
    target: 'Cascader root ([data-ui-cascader])',
    when: 'Fires after a leaf option is selected and committed to the hidden input.'
  },
  {
    detail: '{ value: string }',
    name: 'ui:tree-select-change',
    target: 'TreeSelect root ([data-ui-tree-select])',
    when: 'Fires after a tree item is selected and committed to the hidden input.'
  },
  {
    detail: '{ file: File | null, duration: number, peaks: number[] }',
    name: 'ui:voice-recorder-change',
    target: 'VoiceRecorder root ([data-slot="voice-recorder"])',
    when: 'Fires when a voice note is ready or trimmed. Discarding it clears the file.'
  },
  {
    detail: '{ selected: string[] }',
    name: 'ui:seat-map-change',
    target: 'SeatMap root ([data-ui-seat-map])',
    when: 'Fires after the selection changes: a seat is selected, cleared or replaced, or a selected seat is no longer available. A refused press and a form reset do not fire it.'
  },
  {
    detail: '{ values: string[] }',
    name: 'ui:data-table-selection-change',
    target: 'DataTable root ([data-ui-datatable])',
    when: 'Fires after a selectable DataTable row checkbox, select-all checkbox, or form reset changes the selected row values.'
  },
  {
    detail: '{ value: string, expanded: boolean, values: string[] }',
    name: 'ui:data-table-expansion-change',
    target: 'DataTable root ([data-ui-datatable])',
    when: 'Fires after a DataTable disclosure button shows or hides its detail row.'
  },
  {
    detail: '{ eventId: string | undefined, slot: string | undefined }',
    name: 'ui:schedule-change',
    target: 'Schedule root ([data-ui-schedule])',
    when: 'Fires after a draggable schedule event is dropped on a [data-ui-schedule-slot] drop zone.'
  },
  {
    detail: '{ startIndex: number, endIndex: number }',
    name: 'ui:virtual-list-range',
    target: 'VirtualList root ([data-ui-virtual-list])',
    when: 'Fires when the virtual list calculates its visible range on initialization or scroll.'
  },
  {
    detail: '{ value: string | undefined }',
    name: 'ui:tag-remove',
    target: 'TagGroup root (.ui-tag-group or [data-ui-tag-group])',
    when: 'Fires after a [data-ui-tag-remove] control removes its closest tag or list item.'
  },
  {
    detail: '{ command: string, executed: boolean, value?: string }',
    name: 'ui:editor-command-request',
    target: 'RichTextEditor root ([data-ui-rich-text-editor])',
    when: 'Cancelable request before execution. Prevent default and set detail.executed for external engine ownership.'
  },
  {
    detail: '{ command: string, executed: boolean, value?: string }',
    name: 'ui:editor-command',
    target: 'RichTextEditor root ([data-ui-rich-text-editor])',
    when: 'Fires after a toolbar control or keyboard shortcut runs an editor command.'
  },
  {
    detail: '{ html: string, text: string }',
    name: 'ui:editor-change',
    target: 'RichTextEditor root ([data-ui-rich-text-editor])',
    when: 'Fires after editable content changes or an editor command runs.'
  },
  {
    detail: '{ storageKey?: string, value: string }',
    name: 'ui:tabs-change',
    target: 'Tabs root ([data-ui-tabs])',
    when: 'Fires after pointer or keyboard activation changes the selected tab.'
  },
  {
    detail: '{ paused: boolean, storageKey: string }',
    name: 'ui:motion-change',
    target: 'MotionToggle control ([data-ui-motion-toggle] or lumen-motion-toggle), or the button in React',
    when: 'Fires after a visitor pauses or resumes motion and the choice is saved. It bubbles to window; restoring a saved pause on load does not fire it.'
  },
  {
    detail: '{ followsSystem?: boolean, previousTheme?: string, storageKey: string, theme: string }',
    name: 'ui:theme-change',
    target:
      'ThemeToggle control ([data-ui-theme-toggle] or lumen-theme-toggle), or the root for React setTheme and ThemeScript',
    when: 'Fires after a ThemeToggle in any adapter applies and saves a theme the visitor picked, and after ThemeScript follows a system preference change. followsSystem is true when the page follows the system instead of a saved choice. It bubbles to window; restoring a saved theme on load does not fire it.'
  },
  {
    detail:
      "{ hue: number, accentHue: number, mode: 'generated' | 'manual', scheme: 'dark' | 'light', tokens: Record<string, string> }",
    name: 'ui:theme-change',
    target: 'ThemeBuilder root ([data-ui-theme-builder])',
    when: 'Fires after ThemeBuilder hue, manual color, mode, or scheme controls update theme tokens on the target element.'
  },
  {
    detail:
      "{ css?: string, format: 'css' | 'figma' | 'tokens', tokens: Record<string, string> | null, value: string }",
    name: 'ui:theme-export',
    target: 'ThemeBuilder root ([data-ui-theme-builder])',
    when: 'Fires after a [data-ui-theme-export] control writes the selected CSS, Figma, or design-token export to the output and clipboard when available.'
  },
  {
    detail:
      '{ control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, form: HTMLFormElement, value: string }',
    name: 'ui:validate',
    target: 'Form ([data-ui-form])',
    when: 'Fires before the runtime reads native validity so custom validators can call control.setCustomValidity(message).'
  },
  {
    detail: '{ control?: HTMLElement, controls?: HTMLElement[], form: HTMLFormElement }',
    name: 'ui:invalid',
    target: 'Form ([data-ui-form])',
    when: 'Fires after blur or submit validation finds one or more invalid controls.'
  },
  {
    detail: '{ control?: HTMLElement, controls?: HTMLElement[], form: HTMLFormElement }',
    name: 'ui:valid',
    target: 'Form ([data-ui-form])',
    when: 'Fires after blur or submit validation finds the checked control or form valid.'
  },
  {
    detail:
      'LumenFormSubmitDetail: { form: HTMLFormElement, submitter: HTMLElement | null, values: FormData, waitUntil(promise: PromiseLike<LumenFormErrorInput>): void }',
    name: 'ui:form-submit',
    target: 'Form ([data-ui-form])',
    when: 'Cancelable. Bubbles after a valid submit. Call waitUntil synchronously: the promise resolves to field or form errors, or undefined for success, and a rejection shows failureMessage. Without waitUntil the form submits natively; preventDefault cancels that. React uses submit instead.'
  },
  {
    detail:
      'LumenDialogFormSubmitDetail: { form: HTMLFormElement, submitter: HTMLElement | null, values: FormData, waitUntil(promise: PromiseLike<LumenFormErrorInput>): void }',
    name: 'ui:dialog-form-submit',
    target: 'DialogForm form ([data-ui-dialog-form])',
    when: 'Cancelable. Bubbles after a valid submit. Call waitUntil synchronously: the promise resolves to field or form errors, or undefined to close the dialog, and a rejection shows failureMessage. Without waitUntil the form submits natively; preventDefault cancels that. React uses submit instead.'
  },
  {
    detail:
      '{ id?: string, title?: string, description?: string, variant?: string, duration?: number, placement?: string, action?: { label: string } }',
    name: 'ui:toast',
    target: 'Document',
    when: 'Creates a programmatic toast in the matching notification viewport.'
  },
  {
    detail: '{ id: string, title?: string, description?: string, variant?: string, duration?: number }',
    name: 'ui:toast-update',
    target: 'Document',
    when: 'Updates a programmatic toast created by ui:toast or window.LumenToast.create(detail).'
  },
  {
    detail: '{ id?: string }',
    name: 'ui:toast-dismiss',
    target: 'Document',
    when: 'Dismisses one programmatic toast by id, or all runtime toasts when id is omitted.'
  },
  {
    detail: '{ id: string, value?: unknown }',
    name: 'ui:toast-action',
    target: 'Toast ([data-ui-toast])',
    when: 'Fires after a programmatic toast action button is pressed unless the action specifies a custom event name.'
  }
]

const runtimeEventsByComponent: Partial<Record<string, readonly RuntimeEventRow[]>> = {
  BarChart: runtimeEvents.filter(event => event.name === 'ui:chart-datum-activate'),
  LineChart: runtimeEvents.filter(
    event => event.name === 'ui:chart-datum-activate' || event.name === 'ui:chart-cursor-change'
  ),
  PieChart: runtimeEvents.filter(event => event.name === 'ui:chart-datum-activate'),
  ScatterChart: runtimeEvents.filter(event => event.name === 'ui:chart-datum-activate'),
  ComboChart: runtimeEvents.filter(event => event.name === 'ui:chart-datum-activate'),
  Heatmap: runtimeEvents.filter(event => event.name === 'ui:chart-datum-activate'),
  RangeChart: runtimeEvents.filter(event => event.name === 'ui:chart-datum-activate'),
  AttachmentPreview: runtimeEvents.filter(event => event.name === 'ui:attachment-preview-change'),
  DotDrawing: runtimeEvents.filter(event => event.name === 'ui:dot-drawing-change'),
  DotVeil: runtimeEvents.filter(event => event.name === 'ui:dot-veil-change'),
  MotionToggle: runtimeEvents.filter(event => event.name === 'ui:motion-change'),
  WorldMap: [
    {
      name: 'ui:world-map-select',
      target: 'WorldMap root',
      detail: '{ countryId: string, highlighted: boolean, label: string }',
      when: 'A different country is selected by pointer or country picker.'
    }
  ],
  MediaViewport: runtimeEvents.filter(event => event.name === 'ui:media-viewport-change'),
  MediaThumbnail: runtimeEvents.filter(event => event.name === 'ui:media-selection-request'),
  ImageComparison: runtimeEvents.filter(event => event.name === 'ui:image-comparison-change'),
  Cascader: runtimeEvents.filter(event => event.name === 'ui:cascader-change'),
  CopyButton: runtimeEvents.filter(event => event.name.startsWith('ui:copy-')),
  Popconfirm: runtimeEvents.filter(event => event.name.startsWith('ui:popconfirm-')),
  SecretValue: runtimeEvents.filter(event => event.name.startsWith('ui:secret-value-')),
  InlineEdit: runtimeEvents.filter(event => event.name === 'ui:inline-edit-change'),
  SearchDialog: runtimeEvents.filter(event => event.name === 'ui:search-dialog-request'),
  MessageActions: runtimeEvents.filter(event => event.name.startsWith('ui:message-')),
  PromptSuggestions: runtimeEvents.filter(event => event.name === 'ui:prompt-suggestion'),
  ReorderableList: [
    {
      name: 'ui:reorder',
      target: 'ReorderableList root ([data-ui-reorderable-list])',
      detail: '{ id: string, from: number, to: number, order: string[] }',
      when: 'An item is dropped at a new position or moved with a Move up or Move down button. Call preventDefault to put the previous order back.'
    }
  ],
  LoadMore: [
    {
      name: 'ui:load-more',
      target: 'LoadMore root ([data-ui-load-more])',
      detail: '{ retry: boolean }',
      when: 'The button is pressed, or the sentinel nears the viewport in auto mode. The root is already marked loading; append items, then clear data-loading and set data-has-more="false" or data-error. Call preventDefault to cancel the request.'
    }
  ],
  RouteProgress: [
    {
      name: 'ui:route-progress-start',
      target: 'RouteProgress root ([data-ui-route-progress]) or document',
      detail: 'none',
      when: 'Dispatch to start the bar for loading that does not use the Astro router. On a bar it drives only that bar; on document it drives every bar.'
    },
    {
      name: 'ui:route-progress-done',
      target: 'RouteProgress root ([data-ui-route-progress]) or document',
      detail: 'none',
      when: 'Dispatch to complete the bar, or to cancel it silently before it shows.'
    }
  ],
  SelectionBar: [
    {
      name: 'ui:selection-clear',
      target: 'SelectionBar root ([data-ui-selection-bar])',
      detail: '{ count: number }',
      when: 'The clear button is pressed, or Escape is pressed inside the bar with clear-on-escape. Clear your selection and set the count to 0.'
    }
  ],
  DataTable: runtimeEvents.filter(
    event => event.name === 'ui:data-table-selection-change' || event.name === 'ui:data-table-expansion-change'
  ),
  DialogForm: runtimeEvents.filter(event => event.name === 'ui:dialog-form-submit'),
  Field: runtimeEvents.filter(
    event => event.name === 'ui:validate' || event.name === 'ui:invalid' || event.name === 'ui:valid'
  ),
  Form: runtimeEvents.filter(event => event.target === 'Form ([data-ui-form])'),
  RichTextEditor: runtimeEvents.filter(event => event.name.startsWith('ui:editor-')),
  Schedule: runtimeEvents.filter(event => event.name === 'ui:schedule-change'),
  VoiceRecorder: runtimeEvents.filter(event => event.name === 'ui:voice-recorder-change'),
  SeatMap: runtimeEvents.filter(event => event.name === 'ui:seat-map-change'),
  TagGroup: runtimeEvents.filter(event => event.name === 'ui:tag-remove'),
  Tabs: runtimeEvents.filter(event => event.name === 'ui:tabs-change'),
  ThemeBuilder: runtimeEvents.filter(
    event =>
      (event.name === 'ui:theme-change' && event.target.startsWith('ThemeBuilder')) || event.name === 'ui:theme-export'
  ),
  ThemeToggle: runtimeEvents.filter(
    event => event.name === 'ui:theme-change' && event.target.startsWith('ThemeToggle')
  ),
  Rating: runtimeEvents.filter(event => event.name === 'change'),
  Transfer: runtimeEvents.filter(event => event.name === 'ui:transfer-change'),
  TreeSelect: runtimeEvents.filter(event => event.name === 'ui:tree-select-change'),
  Toast: runtimeEvents.filter(
    event =>
      event.name === 'ui:toast' ||
      event.name === 'ui:toast-update' ||
      event.name === 'ui:toast-dismiss' ||
      event.name === 'ui:toast-action'
  ),
  VirtualList: runtimeEvents.filter(event => event.name === 'ui:virtual-list-range')
}

const apiReferenceByComponent = {
  DeviceFrame: [
    apiRow(
      'device',
      '"macbook-pro" | "macbook-air" | "imac" | "iphone" | "pixel" | "ipad-pro" | "laptop" | "desktop" | "android" | "tablet"',
      '"laptop"',
      'Selects a decorative device silhouette and default screen dimensions.'
    ),
    apiRow(
      'orientation',
      '"portrait" | "landscape"',
      'device default',
      'Orders the screen dimensions for the requested orientation.'
    ),
    apiRow('tone', '"light" | "dark"', '"dark"', 'Sets the shell tone independently of the content theme.'),
    apiRow(
      'color',
      '"white" | "black" | hex color',
      'tone',
      'Overrides the hardware finish. Accepts 3-, 4-, 6-, or 8-digit hex colors. Content keeps its own theme; invalid colors fall back to tone. CSS can override --ui-device-color.'
    ),
    apiRow(
      'screenWidth / screenHeight',
      'number',
      'device preset',
      'Sets the iframe layout viewport in CSS pixels; scales it to the available frame width. Elements uses screen-width and screen-height.'
    ),
    apiRow('scroll', 'boolean', 'true', 'Allows screen HTML to scroll. An iframe owns its own scrolling.'),
    apiRow(
      'children',
      'Astro slot | ReactNode | child nodes',
      'required',
      'Provide an Image, titled iframe, or HTML. HTML shares the host viewport; iframe media queries use the screen viewport.'
    )
  ],
  Accordion: [
    apiRow(
      'variant',
      '"default" | "flush" | "hairline"',
      '"default"',
      'Uses bordered cards by default, a compact divider-led list with hover feedback and an open accent with flush, or plain top and bottom rules with aligned padding and no summary bleed with hairline.'
    ),
    apiRow(
      'icon',
      '"chevron" | "plus" | "none"',
      '"chevron"',
      'Sets the disclosure indicator for every item. The plus turns into a minus when an item opens; none removes the indicator and its reserved space. A Collapsible item with its own icon overrides it.'
    ),
    apiRow(
      'CSS variables',
      '--ui-disclosure-icon-size / --ui-disclosure-icon-stroke / --ui-disclosure-icon-color / --ui-disclosure-icon-color-hover / --ui-disclosure-icon-color-open',
      'icon defaults',
      'Theme the indicator glyph without overriding internal selectors. Size defaults to 0.5rem for the chevron and 0.875rem for the plus.'
    ),
    apiRow(
      'CSS variables',
      '--ui-disclosure-indicator-display / --ui-disclosure-indicator-size / --ui-disclosure-indicator-radius / --ui-disclosure-indicator-background / --ui-disclosure-indicator-background-open / --ui-disclosure-indicator-border-width / --ui-disclosure-indicator-border-color / --ui-disclosure-indicator-border-color-open',
      'circle on, 2rem',
      'Theme the container behind the glyph. Set the display to none to remove the circle, or to block to show it in the hairline variant, where it is off by default.'
    ),
    apiRow(
      'CSS variables',
      '--ui-disclosure-padding-block',
      'var(--ui-space-lg)',
      'Sets the summary block padding in the hairline variant; the indicator stays centered on the first line.'
    )
  ],
  Agenda: [
    apiRow(
      'children',
      'Astro slot | ReactNode | child nodes',
      'required',
      'Provides the chronological headings and semantic event list rendered inside the agenda surface.'
    )
  ],
  Alert: [
    apiRow('variant', '"default" | "destructive" | "success" | "warning"', '"default"', 'Controls the alert tone.')
  ],
  AlertDialog: [...dialogTriggerApiRows('alert-dialog')],
  AppHeader: [
    apiRow(
      'children / default slot',
      'Astro slot | ReactNode | child nodes',
      '-',
      'Title or context, such as a heading or Breadcrumb. Long titles truncate with an ellipsis.'
    ),
    apiRow(
      'leading',
      'Astro slot | ReactNode | data-slot="app-header-leading"',
      '-',
      'Leading control, usually a SidebarTrigger for a Sidebar with collapse="sheet".'
    ),
    apiRow(
      'status',
      'Astro slot | ReactNode | data-slot="app-header-status"',
      '-',
      'Badges, StatusDot, or metadata. Wraps below the title when the bar is narrower than 40rem.'
    ),
    apiRow(
      'actions',
      'Astro slot | ReactNode | data-slot="app-header-actions"',
      '-',
      'Trailing controls such as search, notifications, or the account menu.'
    ),
    apiRow('sticky', 'boolean', 'false', 'Pins the bar to the top of its scroll container.'),
    apiRow(
      'role (Elements)',
      '"banner" | none',
      'banner outside sectioning content',
      'Like a native header, lumen-app-header is a banner landmark only when it is not inside article, aside, main, nav, or section. An authored role wins.'
    )
  ],
  AspectRatio: [
    apiRow(
      'children / default slot',
      'media content',
      '-',
      'Frames image, picture, or video content and owns its corner clipping. Keep interactive cards outside the clipped frame.'
    ),
    apiRow(
      'ratio',
      'number | string',
      '"16 / 9"',
      'Sets the preferred CSS aspect-ratio value; invalid values fall back to 16 / 9.'
    )
  ],
  Attachment: [
    apiRow('href', 'string', '-', 'Renders the root as a link when provided; otherwise renders an article.')
  ],
  AttachmentList: [
    apiRow(
      'children / default slot',
      'native li children',
      '-',
      'Composes file rows with independent actions. Use Attachment without href when a row contains controls.'
    )
  ],
  AttachmentPreview: [
    apiRow('src', 'string', '-', 'Browser-owned image URL; the application owns authorization and object URL cleanup.'),
    apiRow('alt', 'string', 'required', 'Accessible description of the image.'),
    apiRow(
      'contentType / content-type',
      'string',
      '-',
      'Non-image MIME types use a fallback instead of rendering an image.'
    ),
    apiRow(
      'state',
      '"ready" | "loading" | "error" | "unavailable"',
      'derived',
      'Explicit loading, error and unavailable states override automatic image status.'
    ),
    apiRow(
      'labels',
      'Partial<LumenAttachmentPreviewLabels>',
      'English labels',
      'Localizes fallback messages. Elements uses error-label, loading-label and unavailable-label.'
    ),
    apiRow(
      'retryKey / retry-key',
      'string | number',
      '-',
      'Changes the retry identity for the current image. Retry remains application controlled.'
    ),
    apiRow(
      'caption / actions',
      'React nodes / Astro named slots',
      '-',
      'Composes a caption and independent download, replace or remove actions.'
    ),
    apiRow(
      'onStateChange',
      '(state) => void',
      '-',
      'React callback for transitions after the initial render; DOM adapters emit ui:attachment-preview-change with { state }.',
      ['react']
    )
  ],
  Autocomplete: [
    apiRow('list', 'string', 'required', 'Connects the search input to a datalist id.'),
    apiRow('type', 'HTML input type', '"search"', 'Sets the native input type.')
  ],
  Avatar: [
    transitionNameApiRow,
    apiRow('src', 'string', '-', 'Shows an image when present.'),
    apiRow('alt', 'string', '""', 'Accessible text for the image.'),
    apiRow('fallback', 'string', '-', 'Fallback text shown when no image source is provided.'),
    apiRow(
      'size',
      '"sm" | "md" | "lg"',
      '"md"',
      'Sets the diameter: 2rem, 2.5rem or 3rem. Initials scale with it. Inside a table, md (set or by default) drops to 2rem to sit beside a name; sm and lg keep their sizes.'
    ),
    apiRow(
      '--ui-avatar-size',
      'CSS length',
      '2.5rem',
      'Sets a custom diameter on the avatar or a container; initials scale with it. Table sets it to 2rem for avatars in its rows.'
    )
  ],
  Backdrop: [
    apiRow('variant', '"aurora" | "dots" | "grid" | "rays"', '"aurora"', 'Selects the ambient background pattern.'),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Uses a semantic Lumen color for the pattern.'),
    apiRow(
      'intensity',
      '"subtle" | "medium" | "strong"',
      '"medium"',
      'Controls decoration opacity without fading child content.'
    ),
    apiRow('children', 'rendered content', 'required', 'Keeps meaningful content above the decorative layer.')
  ],
  AnimatedLogo: [
    apiRow(
      'children',
      'inline SVG',
      'required',
      'Wraps any inline SVG logo and applies the reveal animation without changing its artwork.'
    ),
    apiRow(
      'animation',
      '"reveal" | "sequence"',
      '"reveal"',
      'Uses a whole-logo reveal, or enables opt-in pop, draw, and reveal hooks inside the SVG.'
    ),
    apiRow(
      'data-ui-logo-pop, data-ui-logo-draw, data-ui-logo-reveal',
      'SVG attributes',
      '-',
      'Marks SVG layers for the matching effect when animation="sequence".'
    ),
    apiRow('--ui-animated-logo-duration', 'CSS time', '"700ms"', 'Customizes the reveal duration.'),
    apiRow('--ui-animated-logo-delay', 'CSS time', '"0ms"', 'Delays the reveal for coordinated compositions.')
  ],
  AnimatedPortrait: [
    apiRow(
      'src',
      'ImageMetadata | string',
      'required',
      'Sets the portrait image source. A URL string that Astro cannot transform, such as a public/ file, is served unchanged as a plain img.'
    ),
    apiRow('alt', 'string', 'required', 'Provides the portrait image accessible text.'),
    apiRow(
      'showFloatingBadges',
      'boolean',
      'false',
      'Shows the optional experience and location facts around the portrait.'
    ),
    apiRow(
      'badgeProps',
      '{ experience?, location? }',
      '-',
      'Customizes the labels and values used by the floating facts.'
    ),
    apiRow(
      'widths, sizes',
      'number[]; string',
      'responsive defaults',
      'Controls responsive image candidate generation and selection.'
    )
  ],
  BackToTop: [
    apiRow('type', '"button" | "submit" | "reset"', '"button"', 'Sets the native button type.'),
    apiRow(
      'revealAfter / reveal-after',
      'number (px)',
      '-',
      'Starts hidden and inert, then appears in the bottom end corner past this scroll distance. Set position and inset to move it.'
    ),
    apiRow(
      'focusTarget / focus-target',
      'CSS selector',
      '-',
      'Moves focus to this element after activation and before a focused button hides; non-focusable targets get a temporary tabindex="-1".'
    ),
    apiRow(
      'data-ui-back-to-top',
      'boolean attribute',
      'generated',
      'Marks the button for scroll-to-top behavior from the UIPrimitives runtime. Scrolling is instant under reduced motion.',
      ['astro']
    )
  ],
  Badge: [
    apiRow(
      'variant',
      '"default" | "secondary" | "outline" | "destructive" | "success" | "warning" | "info"',
      '"default"',
      'Controls the badge tone. info is a soft brand tone for neutral states such as Scheduled or Sent.'
    ),
    apiRow(
      'dot',
      'boolean',
      'false',
      "Leads the label with a decorative status dot in the badge's tone. The dot is hidden from assistive technology, so the label carries the meaning."
    )
  ],
  Banner: [
    apiRow(
      'sticky',
      'boolean',
      'false',
      'Keep the notice above sticky SiteHeader navigation. Include the Astro runtime to measure wrapped text.'
    )
  ],
  BarChart: [
    ...chartDatumApiRows,
    apiRow(
      'series',
      'LumenChartSeries[]',
      'required',
      'Provides already-aggregated categorical values and stable series metadata.'
    ),
    apiRow(
      'orientation',
      '"horizontal" | "vertical"',
      '"vertical"',
      'Controls whether values extend across the x or y axis.'
    ),
    apiRow(
      'layout',
      '"grouped" | "stacked"',
      '"grouped"',
      'Places series beside one another or combines their positive and negative totals.'
    ),
    apiRow('categoryWidth', 'number', '160', 'Reserves 64–240 SVG units for horizontal category labels.'),
    apiRow(
      'formatCategory, formatValue',
      'formatter functions',
      'String',
      'Formats axes, SVG titles, and the accessible data table without changing data identity.'
    ),
    apiRow(
      'emptyLabel',
      'string',
      '"No chart data available."',
      'Provides actionable, source-specific empty-state guidance.'
    ),
    apiRow('showLegend', 'boolean', 'true for multiple series', 'Shows the color-independent series key.'),
    apiRow('showTable', 'boolean', 'true', 'Provides a revealable semantic table containing every plotted value.'),
    apiRow(
      'heading, description, caption',
      'string',
      '-',
      'Adds visible chart context without replacing the accessible name.'
    )
  ],
  Bubble: [
    apiRow('from', '"assistant" | "user"', '"assistant"', 'Aligns and styles the bubble for the message author.')
  ],
  Breadcrumb: [
    apiRow(
      'items',
      '{ label, href?, current? }[]',
      'undefined',
      'Renders the ordered trail. The first item marked current, otherwise the last item, gets aria-current="page" and no link. Elements accepts the items property or a JSON items attribute.'
    ),
    apiRow(
      'children',
      '<ol><li>...</li></ol>',
      'required without items',
      'Use an ordered list inside the nav and set aria-current="page" on the final item. Ignored when items is set.'
    )
  ],
  Button: [
    apiRow('liquid', 'boolean', 'false', 'Sends a wave from the press location or the center for keyboard activation.'),
    apiRow(
      'tone',
      '"danger" | "success"',
      'undefined',
      'Optional semantic color independent of variant emphasis. Explicit tone takes precedence over the legacy destructive color; it does not change behavior or accessible naming.'
    ),
    apiRow(
      'variant',
      '"default" | "secondary" | "outline" | "ghost" | "link" | "destructive" | "soft" | "dashed" | "raised" | "wave" | "iris" | "orbit" | "shine" | "launch"',
      '"default"',
      'Soft adds a tint, dashed suggests adding an item, and raised adds depth. On hover or keyboard focus, wave and iris change the fill, orbit rotates the border, shine sweeps a highlight across the button, and launch moves the final Icon.'
    ),
    apiRow(
      'orbit',
      'boolean',
      'false',
      'Adds the rotating gradient border to any variant. Combines with shine, launch, tone, shape and liquid.'
    ),
    apiRow(
      'shine',
      'boolean',
      'false',
      'Adds the diagonal highlight to any variant. Combines with orbit, launch, tone, shape and liquid.'
    ),
    apiRow(
      'launch',
      'boolean',
      'false',
      'Moves the final Icon on any variant. Place the icon after the label. Wrap the label in TextRoll to animate both.'
    ),
    apiRow('shape', '"pill"', 'undefined', 'Rounds both ends. Omit to use the theme radius.'),
    apiRow(
      'size',
      '"default" | "sm" | "lg" | "icon"',
      '"default"',
      'Controls button height, padding, and icon-only sizing.'
    ),
    apiRow(
      'loading',
      'boolean',
      'false',
      'Shows a spinner and sets aria-busy and aria-disabled instead of disabled, so a focused button keeps keyboard focus while pending. Activation, including form submission, is blocked. In Astro the UIPrimitives runtime blocks it; scripts toggle the state with setLumenButtonLoading from @santi020k/lumen-core.'
    ),
    apiRow(
      'disabled',
      'boolean',
      'false',
      'Sets the native disabled attribute, which also removes the button from the tab order. Use loading for a pending action.'
    ),
    apiRow('type', '"button" | "submit" | "reset"', '"button"', 'Sets the native button type.')
  ],
  ButtonGroup: [
    apiRow(
      'children',
      'button controls',
      'required',
      'Groups related actions while preserving each child button’s native semantics.'
    )
  ],
  ButtonLink: [
    apiRow('href', 'string', '-', 'Sets the link destination. For Elements, put href on the child anchor.', [
      'astro',
      'react'
    ]),
    apiRow(
      'variant',
      '"primary" | "secondary" | "outline" | "ghost" | "inline" | "unstyled"',
      '"primary"',
      'Controls the link emphasis, matching Button variants, or removes presentation for migration use. An unsupported value renders as "primary".'
    ),
    apiRow('shape', '"default" | "icon"', '"default"', 'Renders a round icon-only link when set to "icon".'),
    apiRow('showArrow', 'boolean', 'false', 'Appends a directional arrow icon.', ['astro', 'react']),
    apiRow('newTab', 'boolean', 'false', 'Opens the link in a new tab with safe rel attributes.', ['astro', 'react'])
  ],
  Card: [
    transitionNameApiRow,
    apiRow(
      'density',
      '"compact" | "comfortable" | "spacious"',
      '"comfortable"',
      'Controls surface inset and part spacing while preserving control sizes.'
    ),
    apiRow('as', '"div" | "article" | "section"', '"div"', 'Changes the rendered HTML element.'),
    apiRow(
      'variant',
      '"default" | "muted" | "interactive" | "unstyled"',
      '"default"',
      'Controls the card surface and affordance; unstyled keeps only semantics and hooks.'
    )
  ],
  CardContent: [
    apiRow(
      'as',
      '"div" | "section"',
      '"div"',
      'Changes the content wrapper without imposing section semantics by default.'
    ),
    apiRow('data-slot', '"card-content"', 'generated', 'Provides the stable public styling hook for the card body.')
  ],
  CardDescription: [
    apiRow('as', '"div" | "p"', '"div"', 'Uses a paragraph only when the supplied content is phrasing content.'),
    apiRow(
      'data-slot',
      '"card-description"',
      'generated',
      'Provides the stable public styling hook for supporting copy.'
    )
  ],
  CardFooter: [
    apiRow(
      'as',
      '"div" | "footer"',
      '"div"',
      'Uses a footer landmark only when the card content has matching sectioning semantics.'
    ),
    apiRow('data-slot', '"card-footer"', 'generated', 'Provides the stable public styling hook for card actions.')
  ],
  CardHeader: [
    apiRow(
      'as',
      '"div" | "header"',
      '"div"',
      'Uses a header only when the card content has matching sectioning semantics.'
    ),
    apiRow(
      'data-slot',
      '"card-header"',
      'generated',
      'Provides the stable public styling hook for introductory content.'
    )
  ],
  CardTitle: [
    transitionNameApiRow,
    apiRow(
      'as',
      '"div" | "h2" | "h3" | "h4"',
      '"div"',
      'Lets the consumer choose the heading level that matches the page hierarchy.'
    ),
    apiRow('data-slot', '"card-title"', 'generated', 'Provides the stable public styling hook for the card title.')
  ],
  Calendar: [
    apiRow('disabled', 'boolean', 'false', 'Disables month navigation, date selection, and the hidden form input.'),
    apiRow('max', 'YYYY-MM-DD string', '-', 'Disables dates after the inclusive maximum date.'),
    apiRow('min', 'YYYY-MM-DD string', '-', 'Disables dates before the inclusive minimum date.'),
    apiRow('month', 'YYYY-MM string', 'current or selected month', 'Sets the initially visible month.'),
    apiRow('name', 'string', '-', 'Sets the name of the hidden input that stores the selected ISO date.'),
    apiRow('value', 'YYYY-MM-DD string', '""', 'Sets the selected date and hidden input value.')
  ],
  Callout: [
    apiRow('label', 'string', '-', 'Adds an emphasized label above the content.', ['astro', 'react']),
    apiRow(
      'children',
      'phrasing or flow content',
      'required',
      'Provides the emphasized explanation, caveat, or instruction.'
    )
  ],
  CharacterCount: [
    apiRow(
      'max',
      'number',
      'required',
      'Maximum user-perceived characters (grapheme clusters; code points without Intl.Segmenter). Input is never truncated: validate the limit in the form. A missing or invalid limit renders no text.'
    ),
    apiRow(
      'controlId',
      'string',
      'enclosing Field control',
      "ID of the paired input or textarea. Elements uses for. The counter adds its text to the control's aria-describedby and removes it on unmount."
    ),
    apiRow(
      'remainingLabel, overLabel',
      'string | { one?, few?, many?, other, ... }',
      '"{count} characters left", "{count} characters over the limit"',
      'Templates with {count}, picked by Intl.PluralRules. Elements uses remaining-label and over-label and accepts a JSON object for plural forms.'
    ),
    apiRow(
      'announceAt',
      'number[]',
      '[20, 10, 0]',
      'Remaining counts that update a polite live region when typing crosses them. Going over or back within the limit also announces; other keystrokes stay silent. Elements uses announce-at="20 10 0".'
    ),
    apiRow(
      'locale',
      'string',
      'runtime default',
      'Formats the count and selects plural forms through Intl. Malformed tags fall back to the default.'
    ),
    apiRow(
      'value',
      'string',
      '""',
      'Astro and React: the server-rendered or controlled value. Without it React reads the control on mount and on input.'
    ),
    apiRow(
      'data-state',
      '"within" | "near" | "over"',
      '-',
      'near starts at the highest announceAt value below max; over adds data-ui-character-count-over="true" to the control for styling.'
    )
  ],
  Carousel: [
    apiRow('data-ui-carousel-viewport', 'boolean attribute', '-', 'Marks the scrollable slide viewport.'),
    apiRow(
      'data-ui-carousel-prev, data-ui-carousel-next',
      'boolean attribute',
      '-',
      'Marks child controls that move the viewport backward or forward.'
    )
  ],
  Chart: [
    apiRow(
      'presentation',
      '"default" | "bare"',
      '"default"',
      'Removes the frame, background, shadow, and padding when a chart is composed inside Card.'
    ),
    apiRow(
      'children',
      'custom SVG, canvas, HTML plot, and optional table',
      'required',
      'Composes a specialized visualization while the consumer owns its data and accessible description.'
    ),
    apiRow(
      'heading, description, value',
      'string',
      '-',
      'Builds the standard visible chart header without consuming the native title attribute.'
    ),
    apiRow('caption', 'string', '-', 'Adds a semantic figcaption after the custom plot.')
  ],
  CheckboxCard: [
    apiRow(
      'label, description',
      'string / ReactNode',
      'label required',
      'Provides the visible label and optional associated description.',
      ['astro', 'react']
    ),
    apiRow(
      'variant',
      '"outline" | "soft" | "tile" | "chip"',
      '"outline"',
      'outline and soft set the unselected surface. tile stacks a large icon over the text. chip is a compact pill for a label and an icon, whose fill shows the selection. All of them keep the native checkbox.'
    ),
    apiRow(
      'icon / icon slot',
      'ReactNode / Astro named slot',
      '-',
      'Adds decorative content before the label. Keep children and icons non-interactive.',
      ['astro', 'react']
    ),
    apiRow('children / default slot', 'phrasing content', '-', 'Adds supplementary metadata below the description.', [
      'astro',
      'react'
    ]),
    apiRow(
      'invalid',
      'boolean',
      'false',
      'Sets aria-invalid on the input. Associate error text using aria-describedby.',
      ['astro', 'react']
    ),
    apiRow(
      'name, value, checked, disabled, required, form',
      'native input attributes',
      '-',
      'Passes native form attributes to the checkbox input. React also accepts defaultChecked.'
    ),
    apiRow(
      'label > input',
      'native child contract',
      'required',
      'Provide a direct label containing a checkbox input and selection-card content slots. Set input state and ARIA on that native control.',
      ['elements']
    )
  ],
  RadioCard: [
    apiRow(
      'label, description',
      'string / ReactNode',
      'label required',
      'Provides the visible label and optional associated description.',
      ['astro', 'react']
    ),
    apiRow(
      'variant',
      '"outline" | "soft" | "tile" | "chip"',
      '"outline"',
      'outline and soft set the unselected surface. tile stacks a large icon over the text. chip is a compact pill for a label and an icon, whose fill shows the selection. All of them keep the native radio.'
    ),
    apiRow(
      'icon / icon slot',
      'ReactNode / Astro named slot',
      '-',
      'Adds decorative content before the label. Keep children and icons non-interactive.',
      ['astro', 'react']
    ),
    apiRow('children / default slot', 'phrasing content', '-', 'Adds supplementary metadata below the description.', [
      'astro',
      'react'
    ]),
    apiRow(
      'invalid',
      'boolean',
      'false',
      'Sets aria-invalid on the input. Associate error text using aria-describedby.',
      ['astro', 'react']
    ),
    apiRow(
      'name, value, checked, disabled, required, form',
      'native input attributes',
      '-',
      'Use the same name within a labelled fieldset for mutually exclusive options. React also accepts defaultChecked.'
    ),
    apiRow(
      'label > input',
      'native child contract',
      'required',
      'Provide a direct label containing a radio input and selection-card content slots. Set input state and ARIA on that native control.',
      ['elements']
    )
  ],
  Checkbox: [
    apiRow('checked, defaultChecked', 'boolean', '-', 'Uses the native checkbox checked state.'),
    apiRow('type', '"checkbox"', '"checkbox"', 'Fixed by the component.')
  ],
  Code: [
    apiRow(
      'recoveryLabel',
      'string',
      '-',
      'Opts into a visibly labelled, read-only field with the complete source after clipboard failure. Focusing it selects the text; retrying successfully removes it.'
    ),
    apiRow(
      'appearance',
      '"default" | "editorial"',
      '"default"',
      'Editorial blocks use a code icon and visible localized copy feedback. Both appearances wrap metadata at narrow widths.'
    ),
    apiRow('variant', '"inline" | "block"', '"inline"', 'Switches between inline code and a framed code block.'),
    apiRow('code', 'string', '-', 'Renders normalized multiline code with semantic, theme-token-based syntax colors.'),
    apiRow(
      'language',
      'string',
      '-',
      'Labels and highlights JavaScript, TypeScript, JSON, YAML, Bash, Astro/HTML, Markdown, Lua, and SQL families. Unsupported languages remain readable plaintext.'
    ),
    apiRow('label', 'string', '-', 'Adds a compact filename or title to the block header.'),
    apiRow('copy', 'boolean', 'false', 'Shows a copy button when UIPrimitives is mounted.'),
    apiRow(
      'highlighted',
      'boolean',
      'false',
      'Allows a pre-highlighted pre/code tree, such as Shiki output, to render directly.'
    ),
    apiRow('theme', '"auto" | "lumen" | "santi020k"', '"auto"', 'Selects the code palette family.'),
    apiRow(
      'wrap',
      'boolean',
      'false',
      'Wraps long block-code lines instead of requiring horizontal scrolling; code blocks also stay within their flex or grid container.'
    ),
    apiRow(
      'CSS variables',
      '--ui-code-dots-display',
      'none',
      'Set to flex to show window dots in the block header; the default header shows only the filename, language, and copy button.'
    )
  ],
  CodeTabs: [
    apiRow(
      'recoveryLabel',
      'string',
      '-',
      'Forwards manual-copy recovery to each code example and clears stale recovery when changing tabs. Elements uses recovery-label on lumen-code-tabs.'
    ),
    apiRow(
      'items',
      'Array<{ code, label, language?, value }>',
      'required',
      'Defines the labelled code examples and their stable selection values.'
    ),
    apiRow('ariaLabel', 'string', '"Code examples"', 'Names the tab list for assistive technology.'),
    apiRow('initialValue', 'string', 'first item value', 'Selects the matching code example before interaction.'),
    apiRow('storageKey', 'string', '-', 'Persists selection and synchronizes CodeTabs instances that share this key.'),
    apiRow('copy', 'boolean', 'true', 'Shows a copy button for each code example.'),
    apiRow('theme', '"auto" | "lumen" | "santi020k"', '"auto"', 'Selects the code palette family.'),
    apiRow('wrap', 'boolean', 'true', 'Wraps long code lines instead of requiring horizontal scrolling.')
  ],
  CopyButton: [
    apiRow(
      'recoveryLabel',
      'string',
      '-',
      'Opts into a labelled, read-only manual copy field after clipboard failure. Recovery remains after feedback resets; a successful retry clears it. Elements uses recovery-label.'
    ),
    apiRow('value', 'string', '-', 'Copies the supplied arbitrary text without requiring code semantics.'),
    apiRow('target', 'CSS selector', '-', 'Copies text content or a form control value from the referenced element.'),
    apiRow(
      'label, copiedLabel, errorLabel',
      'string',
      'localized defaults',
      'Sets the accessible idle, success, and failure feedback.'
    ),
    apiRow('resetAfter', 'number', '2000', 'Sets how long the copied or error state remains active in milliseconds.'),
    apiRow('toast', 'boolean', 'false', 'Also dispatches a Lumen Toast notification for copy success or failure.'),
    apiRow(
      'variant',
      'Button variant',
      '"outline"',
      'Uses the same default, destructive, ghost, link, outline, and secondary treatments as Button.'
    ),
    apiRow(
      'size',
      '"default" | "sm" | "lg" | "icon"',
      '"default"',
      'Uses the shared Button sizing and touch-target contract.'
    ),
    apiRow(
      'copiedContent, errorContent',
      'ReactNode',
      'localized labels',
      'Customizes visible React feedback while label props remain the accessible announcement.',
      ['react']
    )
  ],
  Collapsible: [
    apiRow('open', 'boolean', 'false', 'Uses the native details open state to show the collapsible content.'),
    apiRow(
      'icon',
      '"chevron" | "plus" | "none"',
      'inherited, else "chevron"',
      'Sets the disclosure indicator. Omit it to inherit the parent Accordion icon. Accepts the same --ui-disclosure-* CSS variables as Accordion.'
    ),
    apiRow(
      'children',
      'summary and flow content',
      'required',
      'Requires a summary trigger followed by the content controlled by native details behavior.'
    )
  ],
  CoverImage: [
    apiRow(
      'image',
      'ImageMetadata | string',
      'required',
      'Sets the source image. Imported images are processed by astro:assets. A URL string is optimized when Astro can transform it and is otherwise served unchanged as a plain img.'
    ),
    apiRow(
      'imageWidth / imageHeight',
      'number',
      'required with a string image',
      'Gives the intrinsic size of a URL string image so the frame keeps its aspect ratio and orientation.'
    ),
    apiRow('alt', 'string', 'required', 'Sets the alt text, or pass ariaHidden for decorative covers.'),
    apiRow('mode', '"card" | "detail"', '"card"', 'Switches between the card crop and the contained detail frame.'),
    apiRow('hover', 'boolean', 'false', 'Lifts the cover on hover (respects reduced motion).'),
    apiRow('showBottomGradient', 'boolean', 'false', 'Overlays a bottom-to-top fade for legible captions.')
  ],
  Combobox: [
    apiRow(
      'nativeSelect',
      'select props',
      '-',
      'Delegate submission and validation to a native select. Set name and required on Combobox. Empty, disabled and missing choices leave the required field invalid.',
      ['react']
    ),
    apiRow(
      'commitExact',
      'boolean | matcher',
      'false',
      'In select mode, accept one enabled exact match on Enter or blur. Supply a matcher for localized comparison.',
      ['react']
    ),
    apiRow(
      'filterOption',
      '(option, query) => boolean',
      '-',
      'React calls this predicate for each option when a query is present.',
      ['react']
    ),
    apiRow('noOptionsMessage', 'ReactNode', '-', 'Show separate copy for an empty catalog.', ['react']),
    apiRow(
      'list',
      'string',
      'required',
      'Sets the id for the generated listbox and connects it to the combobox input.'
    ),
    apiRow('label', 'string', '-', 'Adds a visible label above the input.'),
    apiRow(
      'options',
      'Array<string | { label, value, disabled? }>',
      '[]',
      'Creates selectable listbox options from strings or value/label objects. Choosing one writes its value into the input; disabled options are skipped. React exports the object type as ComboboxOption.'
    ),
    apiRow(
      'mode',
      '"text" | "select"',
      '"text"',
      'Text mode submits the typed text. Select mode shows the label and submits its value through a hidden input or React’s nativeSelect. The value and defaultValue props hold the option value. Closing reverts unmatched text. Emptying the field clears the choice.'
    ),
    apiRow(
      'onValueChange',
      '(value: string) => void',
      '-',
      'Reports the new text in text mode and the chosen value in select mode. In select mode onChange reports only typing.',
      ['react']
    ),
    apiRow(
      'clearLabel',
      'string',
      '-',
      'Names the clear button and returns focus to the input after clearing. React reports a cleared choice through onValueChange in select mode and a cleared input through onChange in text mode. Astro shows the button once the client runtime runs.'
    ),
    apiRow(
      'emptyMessage',
      'string (ReactNode in React)',
      '-',
      'Replaces the list with a polite status while a typed query matches no option.'
    ),
    apiRow('type', 'HTML input type', '"text"', 'Sets the native input type.')
  ],
  ComboChart: [
    ...chartDatumApiRows,
    apiRow('series', 'LumenComboSeries[]', '[]', 'Combines bar and line series over one ordered category domain.'),
    apiRow(
      'formatValue',
      '(value: number) => string',
      'String',
      'Formats visible values and the accessible summary without changing source data.'
    ),
    apiRow('showLegend', 'boolean', 'true', 'Shows the color-independent series key.'),
    apiRow('showTable', 'boolean', 'true', 'Provides a revealable semantic table containing every plotted value.')
  ],
  Command: [
    apiRow('data-ui-command-item', 'boolean attribute', '-', 'Marks filterable command items for the runtime.')
  ],
  ContextMenu: [],
  ContextNavigation: [
    apiRow(
      'context / slot="context"',
      'rendered content',
      '-',
      'Provides a stable leading region for a scope label, selector, or product identity.'
    ),
    apiRow(
      'variant',
      '"default" | "unstyled"',
      '"default"',
      'Keeps the responsive layout while allowing an application-owned surface to remove the default border, background, and padding.'
    ),
    apiRow(
      'children',
      'NavigationMenu',
      'required',
      'Provides the related links as one independently named navigation group.'
    )
  ],
  ColorPicker: [apiRow('type', 'HTML input type', '"color"', 'Sets the native input type.')],
  DataTable: [
    apiRow(
      'layout',
      '"scroll" | "records" | "condensed"',
      '"scroll"',
      "records stacks rows into labeled cards, and condensed keeps a table but hides secondary columns, while the table is narrower than 48rem. Generated cells take their card position from each column's record option. Authored Table children keep the same contract."
    ),
    apiRow(
      'column.record',
      '"title" | "trailing" | "actions" | "meta" | "wide"',
      'first column is the title',
      'Places the column in a stacked card, as the Table ui-table__cell--* classes do. Only the first record: "title" column is the title; later ones act as if they had no record. Without a title column, the first non-secondary column with no record of its own is the title, and a title column is never hidden. The expand toggle of row details sits in the title cell. React also accepts wide: true as an alias of record: "wide"; record wins.'
    ),
    apiRow(
      'column.secondary',
      'boolean',
      'false',
      'Hides the column while a records or condensed table is narrow, and repeats its non-empty values on a muted line under the title. Without a title column nothing repeats them, so the column stays visible.'
    ),
    apiRow(
      'column.numeric',
      'boolean',
      'true for sort: "number"',
      'End-aligns the column with tabular figures, independent of sorting. Set false to keep a number-sorted column start-aligned.'
    ),
    apiRow(
      'stickyHeader / sticky-header',
      'boolean',
      'false; true in a React or Dioxus DataTableView',
      'Keeps the header row visible while rows scroll inside the table, up to --ui-table-max-height (32rem). The scrolling root becomes a focusable region named "Table" unless you set role, tabindex, aria-label or aria-labelledby. On viewports 40rem wide or narrower, or 48rem for a records table, the page scrolls instead. A records table that stacks inside a narrow container on a wider screen keeps the cap, because a container cannot query its own width.'
    ),
    apiRow(
      'loading, loadingLabel, loadingRows',
      'boolean, string, number',
      'false, "Loading rows", 3',
      "Sets aria-busy on the generated table and announces loadingLabel through an adjacent status. With no rows yet, loadingRows placeholder rows hold the table's shape. Existing rows stay and dim. Elements uses loading, loading-label and loading-rows attributes."
    ),
    apiRow(
      'emptyLabel, empty slot',
      'string; slotted content',
      '"No records"',
      'With no rows and no loading, one centered row spanning every column shows emptyLabel, or the empty slot when you supply one. Select-all is disabled while there are no rows.',
      ['astro']
    ),
    apiRow(
      'empty',
      'ReactNode',
      '"No records"',
      'Content of the single row shown when there are no rows and the table is not loading.',
      ['react']
    ),
    apiRow(
      'empty-label',
      'string attribute',
      '"No records"',
      'Text of the single row shown when a data-driven table has no rows and is not loading.',
      ['elements']
    ),
    apiRow(
      'sortMode',
      '"client" | "manual"',
      '"client"',
      'Manual mode requests host sorting and preserves supplied server order.'
    ),
    apiRow(
      'column.render, renderDetails',
      'React render callbacks',
      '-',
      'Renders rich cells and stable record details without changing sort values.',
      ['react']
    ),
    apiRow(
      'expandedRowIds, onExpandedRowIdsChange',
      'controlled React expansion',
      '-',
      'Preserves expansion by stable record ID across pages. defaultExpandedRowIds starts uncontrolled expansion.',
      ['react']
    ),
    apiRow(
      'detailsKey, expandedRowIds',
      'row field, string[]',
      '-',
      'Astro: renders that field as a full-width detail row behind a disclosure button. Without JavaScript every detail stays visible.',
      ['astro']
    ),
    apiRow(
      'expandLabel, collapseLabel, detailsLabel',
      'string',
      '"Expand record", "Collapse record", "Record details"',
      'Localized disclosure and detail-region names; each is followed by the record label.',
      ['astro', 'react']
    ),
    apiRow(
      'data-ui-datatable-expand, data-ui-datatable-detail',
      'authored markup',
      '-',
      'A button in a record row reveals the following full-width detail row, which moves with its record during sorting.',
      ['astro', 'elements']
    ),
    apiRow(
      'sorting, defaultSorting, onSortingChange',
      'DataTableSort[]',
      '-',
      'Ordered multi-column criteria; the first entry is primary and also reaches onSortChange.',
      ['react']
    ),
    apiRow(
      'multiSort, sortPriorityLabel',
      'boolean, (priority, direction) => string',
      'false',
      'Shift+click or Shift+Enter on a header adds or reverses a secondary criterion with a named priority. Pair it with sorting or defaultSorting: a controlled sort holds one criterion, so Shift additions collapse back to the primary column.',
      ['react']
    ),
    apiRow(
      'multiSort, defaultSorting, sortPriorityLabel, sortAscendingLabel, sortDescendingLabel',
      'boolean, LumenDataTableSort[], string templates',
      'false, []',
      'Astro initializes ordered criteria. Shift activation adds criteria; sortPriorityLabel supports {priority} and {direction}. Update data-ui-datatable-sorting to synchronize application state.',
      ['astro']
    ),
    apiRow(
      'multi-sort, sorting, sort-priority-label, sort-ascending-label, sort-descending-label',
      'attributes; sorting also accepts a typed array property',
      'single-sort gestures',
      'Elements exposes ordered criteria as a JSON sorting attribute or array property. Supply data-ui-datatable-sort-key on sortable headers for stable keys.',
      ['elements']
    ),
    apiRow(
      'ui:data-table-sort-change',
      'CustomEvent<LumenDataTableSortChangeDetail>',
      '-',
      'Includes ordered sorting criteria and the activated key, columnIndex, and direction. Manual sort mode emits state without reordering rows.',
      ['astro', 'elements']
    ),
    apiRow(
      'selectedRowIds, defaultSelectedRowIds, onSelectedRowIdsChange',
      'string[]',
      '-',
      'Controlled or uncontrolled selection for the selectable checkbox column, by stable row value.',
      ['react']
    ),
    apiRow(
      'selectAllLabel, selectRowLabel, getRowLabel',
      'string, string, (row) => string',
      '"Select all rows", "Select row", first column',
      'Names the select-all, row checkbox and disclosure controls after the record.',
      ['react']
    ),
    apiRow(
      'DataTableSortControls',
      'React component',
      '-',
      'Shares controlled sort state with headers for a visible mobile sort path.',
      ['react']
    ),
    apiRow(
      'columns',
      'DataTableColumn[]',
      '[]',
      'Generates table headers and maps row cells by column key when rows are provided.'
    ),
    apiRow('rows', 'DataTableRow[]', '[]', 'Generates table body rows from structured data.'),
    apiRow(
      'name',
      'string',
      '-',
      'Scopes selectable row checkbox names for form submission and runtime selection state.'
    ),
    apiRow(
      'selectable',
      'boolean',
      'false',
      'Adds a leading checkbox column: rendered by React, or inserted by the Astro and Elements runtime.'
    )
  ],
  DateRangePicker: [
    apiRow(
      'children',
      'two DatePicker controls',
      'required',
      'Composes the start and end fields from the custom Calendar-backed DatePicker component.'
    ),
    apiRow(
      'onRangeChange',
      '(range) => void',
      '-',
      'React only: receives the synchronized start and end ISO date values.',
      ['react']
    ),
    apiRow(
      'data-range-state',
      '"empty" | "selecting-end" | "complete"',
      'runtime-managed',
      'Exposes the current range progress for styling and product feedback.'
    ),
    apiRow(
      'data-ui-date-range-picker',
      'boolean attribute',
      '-',
      'Marks the container so min/max constraints stay synchronized between its DatePicker children.'
    )
  ],
  DatePicker: [
    apiRow(
      'editable',
      'boolean',
      'false',
      'React keeps the native date input visible for keyboard entry next to the calendar button. Submitted values use YYYY-MM-DD.',
      ['react']
    ),
    apiRow(
      'aria-invalid, aria-describedby, aria-errormessage',
      'native input ARIA attributes',
      '-',
      'Mirrored to the visible trigger. Application errors retain precedence. Elements consumers put these attributes on the authored data-ui-date-picker-native input, not the custom-element host.',
      ['astro', 'react']
    ),
    apiRow(
      'value, defaultValue',
      'ISO date string (YYYY-MM-DD)',
      '-',
      'Sets the selected date while the trigger shows a localized, human-readable value. React reopens the calendar on the selected month.'
    ),
    apiRow(
      'min, max',
      'ISO date string (YYYY-MM-DD)',
      '-',
      'Disables dates and month navigation outside the allowed range.'
    ),
    apiRow('placeholder', 'string', '"Choose a date"', 'Labels the trigger before a date is selected.'),
    apiRow(
      'UIPrimitives',
      'Astro runtime',
      'required',
      'Enhances the form-backed input into a floating Calendar popover that follows scroll and resize and uses the top layer when supported. React and registered Elements provide equivalent behavior.'
    )
  ],
  Dialog: [
    apiRow(
      'layout',
      '"centered" | "fullscreen" | "responsive"',
      '"centered"',
      'Uses the standard centered panel, a viewport-filling native dialog shell, or a centered panel that becomes a bottom drawer at 40rem and below.'
    ),
    ...dialogTriggerApiRows('dialog')
  ],
  DialogHeader: [
    apiRow(
      'children',
      'title and optional description',
      'required',
      'Keeps introductory content outside the scrolling body.'
    )
  ],
  DialogTitle: [
    apiRow(
      'as',
      '"h2" | "h3" | "h4"',
      '"h2"',
      'Matches the surrounding heading hierarchy. Elements use a native heading child.'
    ),
    apiRow(
      'id',
      'string',
      'required for labeling',
      'Reference this id from Dialog aria-labelledby. Explicit association also works before hydration.'
    )
  ],
  DialogBody: [
    apiRow(
      'children',
      'task content',
      'required',
      'Scrolls long content independently when it is a direct child of Dialog.'
    )
  ],
  DialogFooter: [
    apiRow(
      'children',
      'actions',
      'required',
      'Keeps actions visible. A submit button can target a form in DialogBody using its form attribute.'
    )
  ],
  DialogClose: [
    apiRow(
      'children',
      'accessible button label',
      'required',
      'Closes the enclosing dialog. Elements require a native button child.'
    ),
    apiRow(
      'disabled / loading',
      'boolean',
      'false',
      'Uses Button props in Astro and React. Elements set disabled on the native button.'
    ),
    apiRow('onClick', 'React mouse event handler', '-', 'Calling preventDefault cancels dismissal.', ['react'])
  ],
  DialogForm: [
    apiRow(
      'children',
      'DialogHeader, DialogBody, DialogFooter, or task content',
      'required',
      'Renders the native form of the enclosing Dialog or AlertDialog. With a DialogBody inside, the header and footer stay visible while the body scrolls.'
    ),
    apiRow(
      'method',
      '"dialog" | "post" | "get"',
      '"dialog"',
      'Used when the form submits natively, such as before JavaScript loads: "dialog" closes the dialog and "post" sends the form.'
    ),
    apiRow(
      'failureMessage',
      'string',
      '"Something went wrong. Try again."',
      'Shown in the ErrorSummary when a submission fails. Every value stays. Elements uses failure-message.'
    ),
    apiRow(
      'submit',
      '(values: FormData) => PromiseLike<LumenFormErrorInput>',
      '-',
      'Runs after client validation passes. Resolve with field or form errors to keep the dialog open, or undefined to close it. Without submit, a valid form submits natively.',
      ['react']
    ),
    apiRow(
      'messages',
      'Partial<LumenValidationMessages>',
      '-',
      'Text for native constraints in the language of the page, from resolveLumenValidationMessages(locale). A data-error-* attribute on a control wins. Elements writes the same data-error-* attributes on the form.',
      ['astro', 'react']
    ),
    apiRow(
      'validate',
      '(values: FormData) => LumenFormErrorInput',
      '-',
      'Rules that involve more than one field, or a schema through createLumenSchemaValidator. Runs on every edit and answers synchronously. Astro and Elements use setLumenFormValidator(form, validator).',
      ['react']
    ),
    apiRow('onSuccess', '() => void', '-', 'Called when a submission resolves without errors.', ['react']),
    apiRow(
      'children({ errors, pending })',
      '(state: { errors: LumenFormErrors; pending: boolean }) => ReactNode',
      '-',
      'Pass errors to ErrorSummary and pending to the submit Button loading prop. DialogClose disables itself while pending.',
      ['react']
    ),
    apiRow(
      'ui:dialog-form-submit',
      'CustomEvent<LumenDialogFormSubmitDetail>',
      '-',
      'Fires after client validation passes. Call event.detail.waitUntil(promise) synchronously to run the pending flow.',
      ['astro', 'elements']
    ),
    apiRow(
      'form[data-ui-form]',
      'native child',
      'required',
      'lumen-dialog-form adds the form classes, data-slot, and data-ui-dialog-form to this form and runs its behavior.',
      ['elements']
    ),
    apiRow(
      'UIPrimitives',
      'Astro runtime',
      'required',
      'Adds validation, the pending lock, and error focus. Without it, the form submits natively.',
      ['astro']
    )
  ],
  Direction: [apiRow('dir', '"ltr" | "rtl" | "auto"', '"ltr"', 'Sets text and layout direction for the subtree.')],
  Drawer: [...dialogTriggerApiRows('drawer')],
  DropdownMenu: [
    apiRow(
      'DropdownMenuRowActions',
      'React composition',
      '-',
      'Provide a row-specific label and menu items. The menu anchors at the end of the trigger and uses the browser top layer when available.',
      ['react']
    ),
    disclosureTriggerApiRow,
    apiRow('[role="menu"]', 'child panel', '-', 'Marks the dropdown panel that contains role="menuitem" actions.')
  ],
  Empty: [
    apiRow(
      'children',
      'heading, description, and optional action',
      'required',
      'Composes the empty-state explanation and recovery action.'
    ),
    apiRow(
      'variant',
      '"compact" | "default"',
      '"default"',
      'Uses the standard empty state or a denser treatment for bounded surfaces such as board columns.'
    )
  ],
  ErrorState: [
    apiRow(
      'title',
      'string',
      'required ("Page not found" for not-found)',
      'Names the content failure in user-safe language. A not-found state supplies a default; pass your own to localize it.'
    ),
    apiRow(
      'description',
      'string',
      '- ("This page does not exist or has moved." for not-found)',
      'Explains the problem and the safest next step. Pass an empty string to show none in a not-found state.'
    ),
    apiRow(
      'kind',
      '"error" | "offline" | "not-found"',
      '"error"',
      'Selects the known failure context and matching semantic artwork. not-found is the missing-page state: default copy and the file-question-mark icon. Elements styles the kind; author its content.'
    ),
    apiRow(
      'homeHref, homeLabel',
      'string',
      '- / "Go to the home page"',
      'Adds a primary link home before the other actions, in any kind. Unsafe URLs add nothing. In Elements, author the link in the actions instead.',
      ['astro', 'react']
    ),
    apiRow(
      'layout',
      '"compact" | "default" | "page"',
      '"default"',
      'Adapts the surface to a bounded region, ordinary section, or page-level fallback.'
    ),
    apiRow(
      'actions / actions slot',
      'rendered actions',
      '-',
      'Provides application-owned recovery or navigation actions.'
    ),
    apiRow(
      'announce',
      '"assertive" | "off" | "polite"',
      '"off"',
      'Opts a dynamically inserted failure into the appropriate live-region behavior.'
    ),
    apiRow(
      'reference, referenceLabel',
      'string',
      '-',
      'Shows a safe support reference without exposing raw exception details.'
    ),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '2',
      'Fits the visible title into the surrounding document hierarchy.'
    )
  ],
  Eyebrow: [
    apiRow(
      'children',
      'phrasing content',
      'required',
      'Provides the short category or context label that precedes a heading.'
    )
  ],
  FeatureGrid: [
    apiRow(
      'columns',
      '2 | 3 | 4',
      '3',
      'Sets the most columns on wide containers. The grid drops to fewer columns as it narrows, down to one.'
    ),
    apiRow(
      'variant',
      '"plain" | "card"',
      '"plain"',
      'plain lays features on the page. card frames each feature in a bordered surface.'
    ),
    apiRow(
      'children',
      'FeatureGridItem elements',
      'required',
      'Provides the features. The grid renders a list, so each item is a list item.'
    ),
    apiRow(
      'FeatureGridItem title',
      'string | ReactNode / title slot',
      'required',
      'Names the feature in a heading element.'
    ),
    apiRow(
      'FeatureGridItem description',
      'string | ReactNode / description slot',
      '-',
      'Adds a supporting sentence under the title.'
    ),
    apiRow(
      'FeatureGridItem icon',
      'ReactNode / icon slot',
      '-',
      'Adds a decorative icon tile above the title. It is hidden from screen readers.'
    ),
    apiRow(
      'FeatureGridItem index',
      'string',
      '-',
      'Adds a decorative index such as "01" when there is no icon. It is hidden from screen readers.'
    ),
    apiRow(
      'FeatureGridItem href',
      'string',
      '-',
      'Turns the title into a link. In the card variant the whole card becomes the click target.'
    ),
    apiRow(
      'FeatureGridItem headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '3',
      'Chooses the title heading element. Values outside 1 to 6 are clamped.'
    )
  ],
  FloatingBadge: [
    apiRow(
      'placement',
      '"top-start" | "top-end" | "bottom-start" | "bottom-end"',
      '-',
      'Pins the badge over a corner of its nearest positioned ancestor. Without it, your own layout places the badge.'
    ),
    apiRow('children', 'number | short text', 'required', 'Provides the compact overlaid notification value.')
  ],
  FormattedDate: [
    apiRow(
      'datetime',
      'valid HTML datetime string',
      'required',
      'Sets the machine-readable date or time value on the rendered time element.'
    ),
    apiRow('children', 'human-readable date text', 'required', 'Provides the localized text shown to people.')
  ],
  FormattedNumber: [
    apiRow(
      'value',
      'number | numeric string',
      'required',
      'The number. It becomes the value attribute of the rendered data element. Anything that is not a finite number renders the fallback.'
    ),
    apiRow(
      'format',
      '"decimal" | "currency" | "percent" | "unit"',
      '"decimal"',
      'The Intl.NumberFormat style. Named format because style is the CSS attribute. Percent expects a ratio, so 0.25 shows 25%.'
    ),
    apiRow(
      'locale',
      'BCP 47 string',
      '"en"',
      'Formats for this locale. Invalid or unsupported tags fall back to en, so server and client output match.'
    ),
    apiRow(
      'currency',
      'ISO 4217 code',
      '-',
      'Required for the currency format; without a valid three-letter code the number renders as a decimal.'
    ),
    apiRow(
      'currencyDisplay',
      '"symbol" | "narrowSymbol" | "code" | "name"',
      '"symbol"',
      'How the visible text shows the currency.'
    ),
    apiRow(
      'currencyName',
      '"auto" | "always" | "never"',
      '"auto"',
      'When to read the full currency name to assistive technology. auto names symbols that several currencies share, such as $, ¥, £, and kr.'
    ),
    apiRow(
      'unit, unitDisplay',
      'Intl unit, "short" | "narrow" | "long"',
      '-, "short"',
      'Required for the unit format, such as kilobyte. Unknown units render a plain decimal.'
    ),
    apiRow(
      'notation',
      '"standard" | "scientific" | "engineering" | "compact"',
      '"standard"',
      'Compact shows 1.3M and reads "1.3 million" to assistive technology.'
    ),
    apiRow(
      'signDisplay',
      '"auto" | "always" | "exceptZero" | "never"',
      '"auto"',
      'Controls the plus and minus signs, for example always for deltas.'
    ),
    apiRow(
      'minimumFractionDigits, maximumFractionDigits',
      'number',
      'Intl default',
      'Clamped to 0-20. A maximum below the minimum is raised to the minimum.'
    ),
    apiRow('fallback', 'string', '"—"', 'Text shown for invalid input. The root becomes a span with data-invalid.')
  ],
  Graphic: [
    apiRow(
      'variant',
      '"glow" | "grid" | "orbit"',
      '"orbit"',
      'Selects a portable decorative pattern around application-provided artwork.'
    ),
    apiRow(
      'tone',
      '"brand" | "accent" | "neutral"',
      '"brand"',
      'Uses the matching semantic Lumen color without introducing a product palette.'
    ),
    apiRow('size', '"sm" | "md" | "lg"', '"md"', 'Uses the shared 160, 240, or 320 unit composition size.'),
    apiRow(
      'label',
      'string',
      '-',
      'Exposes the complete composition as one named image; without it the graphic is decorative.'
    )
  ],
  HeadingAnchor: [
    apiRow(
      'id',
      'string',
      '-',
      'Heading id and the fragment the permalink points to. Elements read it from the authored heading.'
    ),
    apiRow('children / default slot', 'heading content', '-', 'Heading text. Elements wrap an authored h2–h6 instead.'),
    apiRow('level', '2 | 3 | 4 | 5 | 6', '2', 'Heading level. Invalid values fall back to 2.'),
    apiRow('label', 'string', 'heading text', 'Section name used in the link and copy accessible names.'),
    apiRow(
      'linkLabel',
      'string',
      '"Link to section: {heading}"',
      'Accessible name of the permalink. Elements use link-label.'
    ),
    apiRow(
      'copyLabel',
      'string',
      '"Copy link to section: {heading}"',
      'Accessible name of the copy button. Elements use copy-label.'
    ),
    apiRow(
      'copiedLabel / errorLabel',
      'string',
      '"Link copied" / "Could not copy the link"',
      'CopyButton feedback. Elements use copied-label and error-label.'
    ),
    apiRow(
      'copy',
      'boolean',
      'true',
      'Shows the copy button once script runs. Without script only the fragment link renders. Elements use no-copy to omit it.'
    )
  ],
  Heatmap: [
    apiRow(
      'colorScale, midpoint',
      '"sequential" | "diverging", number',
      '"sequential", 0',
      'Uses semantic color scales with an explicit midpoint for diverging values.'
    ),
    apiRow('showLegend', 'boolean', 'true', 'Shows scale endpoints and the distinct missing-data marker.'),
    ...chartDatumApiRows,
    apiRow(
      'data',
      'LumenHeatmapDatum[]',
      '[]',
      'Provides labelled row, column, and intensity values for the heatmap cells.'
    ),
    apiRow(
      'formatValue',
      '(value: number) => string',
      'String',
      'Formats finite cell values in titles and the accessible data table.'
    ),
    apiRow('showTable', 'boolean', 'true', 'Provides a revealable semantic table for every heatmap cell.')
  ],
  Hero: [
    apiRow(
      'title',
      'string | ReactNode / title slot',
      'required',
      'Names the hero. The section is labelled by this heading.'
    ),
    apiRow(
      'eyebrow',
      'string | ReactNode / eyebrow slot',
      '-',
      'Adds a short context label above the title. It uses the Eyebrow style.'
    ),
    apiRow(
      'description',
      'string | ReactNode / description slot',
      '-',
      'Adds the supporting paragraph under the title, like PageHeader and SectionHeader.'
    ),
    apiRow(
      'layout',
      '"split" | "centered"',
      '"split"',
      'split puts the aside beside the copy on wide containers and below it on narrow ones. centered stacks everything in the middle.'
    ),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '1',
      'Chooses the heading element. Values outside 1 to 6 are clamped.'
    ),
    apiRow('actions', 'ReactNode / actions slot', '-', 'Places the main calls to action under the description.'),
    apiRow(
      'footnote',
      'string | ReactNode / footnote slot',
      '-',
      'Adds a small block under the actions, rendered in a div so it can hold an InstallCommand.'
    ),
    apiRow('aside', 'ReactNode / aside slot', '-', 'Adds media or a visual next to or under the copy.'),
    apiRow('children', 'default slot', '-', 'Adds extra content under the copy.'),
    apiRow(
      'heading, eyebrow, description, heading-level (Elements)',
      'attributes',
      '-',
      'lumen-hero generates the title, eyebrow, and description parts from these attributes when you do not author them as data-slot children.'
    )
  ],
  HoverCard: [
    disclosureTriggerApiRow,
    apiRow(
      'children (React)',
      'PopoverTrigger and PopoverPanel',
      '—',
      'Use the existing popover compound children for hover and keyboard previews. Raw children remain static.'
    ),
    apiRow(
      'open, defaultOpen, onOpenChange',
      'React state props',
      'closed',
      'Controls preview visibility. Hover and focus open the panel; Escape and outside interaction dismiss it.'
    )
  ],
  Icon: [
    apiRow(
      'living',
      '"copy" | "download" | "play" | "bookmark" | "microphone" | readonly string[]',
      '-',
      'Animates a preset or up to four catalog icons. In Elements separate icon names with spaces.'
    ),
    apiRow(
      'state',
      'string | number',
      'first state',
      'Selects a preset state, icon name or zero-based layer index. In Astro update data-ui-living-state on the rendered icon.'
    ),
    apiRow('progress', 'number', 'indeterminate', 'Fills the download ring from 0 to 100 in the progress state.'),
    apiRow('paused', 'boolean', 'false', 'Stops continuous motion. Keep the current state visible.'),
    apiRow(
      'transition',
      '"fade" | "scale" | "rotate" | "slide" | "drop" | "draw" | "pop"',
      '"scale"',
      'Chooses how a custom list of icons changes. Presets have their own transitions.'
    ),
    apiRow(
      'name',
      'string',
      '-',
      'Renders any Lucide icon by its canonical kebab-case name. Lumen 6 removed the old Lucide alias names.'
    ),
    apiRow('label', 'string', '-', 'Adds an accessible name and exposes the icon as an image.'),
    apiRow('decorative', 'boolean', 'true when unlabelled', 'Keeps decorative icons hidden from assistive technology.'),
    apiRow('size', '"default" | "sm" | "lg" | "xl"', '"default"', 'Controls the icon box size.')
  ],
  WorldMap: [
    apiRow(
      'initialView',
      '"world" | "highlighted"',
      '"world"',
      'Fits highlighted country geometry on enhancement. The Fit highlighted countries button repeats the fit; reset restores the world. Elements uses initial-view.'
    ),
    apiRow(
      'zoomable',
      'boolean',
      'true',
      'Shows zoom, fit, and reset controls. Buttons use 50% steps from 100% to 800%. Ctrl/Cmd-scroll zooms toward the cursor; drag or scroll to explore.'
    ),
    apiRow(
      'zoomLabels',
      'Partial<LumenWorldMapZoomLabels>',
      'English labels',
      'Localizes zoomIn, zoomOut, reset, level, fit and viewport. Elements accepts zoom-labels JSON.'
    ),
    apiRow(
      'countries',
      'readonly LumenWorldMapCountryGeometry[]',
      'required',
      'Import lumenWorldMapCountries explicitly from @santi020k/lumen-core/world-map-data. Custom geometry uses the fixed 1000 × 400 projection.'
    ),
    apiRow('label', 'string', 'required', 'Provides the accessible name for the map image.'),
    apiRow(
      'highlightedCountries',
      'readonly string[]',
      '[]',
      'Country codes to highlight; unknown codes and duplicates are dropped. Elements also accepts highlighted-countries as JSON.'
    ),
    apiRow('variant', '"dotted" | "solid"', '"dotted"', 'Chooses the map appearance.'),
    apiRow(
      'markers',
      'readonly LumenWorldMapMarker[]',
      '[]',
      'Labeled points with id, latitude and longitude. Invalid or off-map points are dropped.'
    ),
    apiRow(
      'labels / listLabel',
      'Record<string, string> / string',
      'country names / "Choose a country"',
      'Localizes country names and the country picker. Elements uses labels JSON and list-label.'
    ),
    apiRow(
      'selectedCountry',
      'string',
      '-',
      'Initial selection in Astro, reflected selected-country in Elements, controlled selection in React; React also supports defaultSelectedCountry.'
    ),
    apiRow(
      'routes',
      'readonly LumenWorldMapRoute[]',
      '[]',
      'Lines between places as { from, to, status, label, id }. A place is the id of a country in countries, or { label, latitude, longitude }. A planned route is dotted and a done route is solid; planned is the default. With animated="assemble" on a dotted map, the dots of a planned route move along it and a done route stays still. Screen readers get the routes as a list. Elements accepts a property or a JSON attribute.'
    ),
    apiRow(
      'routeLabels',
      'Partial<LumenWorldMapRouteLabels>',
      'English labels',
      'Localizes list, planned, done, route, labeled and coordinates. Elements accepts route-labels JSON.'
    ),
    apiRow('interactive', 'boolean', 'true', 'Enables country selection by pointer and with the country picker.'),
    apiRow(
      'animated',
      'boolean | "assemble"',
      'true',
      'Enables motion. "assemble" gathers dots into the countries the first time a dotted map is seen, sends a ripple from each chosen country and moves the dots of planned routes. Those keep moving, so add a MotionToggle to the page. Reduced motion shows the finished map.'
    ),
    apiRow(
      'onCountrySelect',
      '(detail: LumenWorldMapSelectDetail) => void',
      '-',
      'React callback; Astro and Elements emit ui:world-map-select with countryId, highlighted and label.',
      ['react']
    ),
    apiRow(
      'heading / description / caption',
      'string',
      '-',
      'Optional Astro and React figure content. Elements supports authored content outside the map.'
    ),
    apiRow(
      'CSS variables',
      '--ui-world-map-land / --ui-world-map-highlight / --ui-world-map-marker / --ui-world-map-surface / --ui-world-map-route-planned / --ui-world-map-route-done',
      'semantic tokens',
      'Accept any CSS color to customize the map while preserving theme defaults.'
    )
  ],
  MediaThumbnail: [
    transitionNameApiRow,
    apiRow(
      'label / children',
      'string / media content',
      'required',
      'Supplies a visible, accessible name and decorative media. Do not nest interactive controls in the thumbnail button.'
    ),
    apiRow(
      'selected / order',
      'boolean / positive integer',
      'false / omitted',
      'Shows pressed selection and an optional visible ordinal. Selection stays application-owned.'
    ),
    apiRow(
      'mediaId',
      'string',
      'required in Astro / media-id in Elements',
      'Identifies ui:media-selection-request detail { id, selected }. React uses the existing onClick callback.'
    ),
    apiRow(
      'state / stateLabel / disabled',
      '"ready" | "loading" | "error" / string / boolean',
      '"ready" / English fallback / false',
      'Loading and failed media retain framing and disable selection. Localize stateLabel for non-ready items.'
    ),
    apiRow(
      'CSS variable',
      '--ui-media-thumbnail-size',
      '9rem',
      'Sets the thumbnail width, standalone or as a MediaFilmstrip item, so it never grows to the intrinsic width of its image.'
    )
  ],
  MediaFilmstrip: [
    apiRow(
      'label / selectionLabel',
      'string',
      'required',
      'Names the ordered collection and exposes a localized selection count or summary in a status region. Elements uses selection-label.'
    ),
    apiRow(
      'children',
      'native li elements',
      'required',
      'Each list item contains MediaThumbnail plus optional sibling move buttons. Never nest move buttons inside the thumbnail. Use moveLumenMediaItem and stable IDs to accept reorder requests.'
    )
  ],
  MediaViewport: [
    apiRow(
      'label / labels',
      'string / Partial<LumenMediaViewportLabels>',
      'required / English action labels',
      'Names the preview and localizes visible actions. Elements exposes a labels property.'
    ),
    apiRow(
      'value / defaultValue',
      'LumenMediaViewportValue / Partial<LumenMediaViewportValue>',
      'fit at zoom 1',
      'Zoom is relative to fit; x and y are bounded fractions (-1 to 1) of the pan extent. React value is controlled; defaultValue initializes local state. Astro value initializes data-zoom, data-pan-x and data-pan-y. Elements value is a reflected property.'
    ),
    apiRow(
      'maxZoom / ratio',
      'number',
      '4 / 16:9',
      'Zoom limits normalize into 1–16. Preview ratio accepts 0.1–10; invalid ratios fall back to 16:9. Elements uses max-zoom.'
    ),
    apiRow(
      'onValueChange',
      '(value: LumenMediaViewportValue) => void',
      '-',
      'React callback; Astro and Elements emit ui:media-viewport-change with { zoom, x, y }.',
      ['react']
    ),
    apiRow(
      'disabled / locale',
      'boolean / string',
      'false / environment locale',
      'Disables gestures and actions; formats visible zoom percentage. Astro actions stay disabled until enhancement.'
    ),
    apiRow(
      'children',
      'media content',
      'required',
      'Supplies an image or noninteractive media view with meaningful alternative text. Loading, caching, retries and editing remain consumer-owned.'
    )
  ],
  ImageComparison: [
    apiRow('label', 'string', 'required', 'Provides the visible label for the native comparison range control.'),
    apiRow(
      'before / after',
      'named Astro slots | ReactNode props | slotted child nodes',
      'required',
      'Supplies media with matching framing and meaningful alternative text. Media is clipped, never resized as the range moves.'
    ),
    apiRow(
      'beforeLabel / afterLabel',
      'string',
      '"Before" / "After"',
      'Labels each side. Elements uses before-label and after-label attributes.'
    ),
    apiRow(
      'value / defaultValue',
      'number',
      '50',
      'Percentage of the after image revealed (0–100). React value is controlled; defaultValue initializes local state. Astro value is the initial position; Elements value is reflected.'
    ),
    apiRow(
      'onValueChange',
      '(value: number) => void',
      '-',
      'React callback for user changes. Astro and Elements emit ui:image-comparison-change with { value }.',
      ['react']
    ),
    apiRow(
      'ratio',
      'number',
      '16 / 9',
      'Sets a shared positive finite aspect ratio. Invalid values fall back to 16 / 9.'
    ),
    apiRow('fit', '"cover" | "contain"', '"cover"', 'Applies the same media fit to both layers.'),
    apiRow(
      'disabled',
      'boolean',
      'false',
      'Disables the native range without hiding either image. Astro keeps the range disabled until UIPrimitives enhances the static comparison.'
    ),
    apiRow(
      'locale',
      'string',
      'environment locale',
      'Formats the accessible percentage. Localize label, beforeLabel, and afterLabel separately.'
    ),
    apiRow(
      'mode',
      '"reveal" | "side-by-side" | "before" | "after"',
      '"reveal"',
      'Changes the view without replacing media or resetting the reveal. Alternate views hide and disable the range. Change data-mode in enhanced Astro, mode in Elements, or the React prop.'
    )
  ],
  Image: [
    transitionNameApiRow,
    apiRow(
      'src',
      'ImageMetadata | string',
      'required',
      'Uses astro:assets in Astro; React passes the source to the native img or the optimizer supplied through as.'
    ),
    apiRow(
      'alt',
      'string',
      'required',
      'Provides an accessible description; use an empty string for decorative images.'
    ),
    apiRow(
      'loading',
      '"lazy" | "eager"',
      'Astro/native img: "lazy"',
      'Defers off-screen loading. When as is set in React, Lumen leaves the optimizer default untouched unless this prop is explicit.'
    ),
    apiRow(
      'layout',
      '"fixed" | "constrained" | "full-width" | "none"',
      '-',
      'Astro only: generates responsive dimensions, srcset, sizes, and layout styles through astro:assets.'
    ),
    apiRow(
      'width, height',
      'number | string',
      'source metadata or required',
      'Set intrinsic dimensions for public and remote sources. Astro and Next.js can derive them from supported static imports.'
    ),
    apiRow(
      'widths, sizes',
      'number[]; string',
      'layout-dependent',
      'Astro responsive controls. Next.js also uses sizes to generate and select an efficient width-based srcset.'
    ),
    apiRow(
      'quality, format',
      'framework-supported values',
      'framework default',
      'Passes image encoding choices to astro:assets or to the React optimizer supplied through as.'
    ),
    apiRow(
      'priority',
      'boolean',
      'false',
      'Astro only: marks the likely LCP image for immediate loading, synchronous decoding, and high fetch priority.'
    ),
    apiRow(
      'preload, fill, placeholder',
      'NextImage props',
      'Next.js defaults',
      'Next.js only through as={NextImage}: keeps preloading, fill layout, and placeholder generation under next/image control.'
    ),
    apiRow(
      'invertOnDark',
      'boolean',
      'false',
      'Inverts monochrome artwork in dark themes while preserving colorful images by default.'
    ),
    apiRow(
      'as',
      'React ElementType',
      '"img"',
      'React only: renders a compatible optimizer such as next/image while retaining Lumen classes and forwarding optimizer props.',
      ['react']
    )
  ],
  Illustration: [
    apiRow('variant', '"empty" | "success" | "error" | "offline"', '"empty"', 'Selects a built-in semantic scene.'),
    apiRow(
      'tone',
      '"auto" | "brand" | "accent" | "neutral"',
      '"auto"',
      'Uses the variant semantic color automatically or an explicit portable tone.'
    ),
    apiRow('size', '"sm" | "md" | "lg"', '"md"', 'Uses the shared 96, 128, or 176 unit illustration size.'),
    apiRow('label', 'string', '-', 'Exposes the illustration as one named image; without it the artwork is decorative.')
  ],
  Field: [
    apiRow(
      'label',
      'string',
      '-',
      'Renders the label, required mark, hint and error, and connects them to the control. React also accepts a node. Without it, Field renders only its children.'
    ),
    apiRow('hint', 'string', '-', 'With label: help text under the control. It stays visible beside an error.'),
    apiRow(
      'error',
      'string',
      '-',
      'With label: the message for this field. In Elements it is removed when the value changes.'
    ),
    apiRow(
      'errors',
      'LumenFormErrorInput',
      '-',
      'With label and name: the form errors. The field shows the first one for its name.',
      ['astro']
    ),
    apiRow('name', 'string', '-', 'With label: the submitted name, passed to the control and matched against errors.', [
      'astro',
      'react'
    ]),
    apiRow('required', 'boolean', 'false', 'With label: marks the label and makes the control required.'),
    apiRow(
      'children',
      '(control: LumenFieldControl) => content',
      '-',
      'With label: receives id, name, required, aria-describedby and aria-invalid for the control. React also wires a single control child without a function.',
      ['astro', 'react']
    ),
    apiRow('controlId', 'string', '-', 'Connects the field to a control elsewhere in the field root.'),
    apiRow('describedBy', 'space-separated ids', '-', 'Adds ids to the control aria-describedby value.'),
    apiRow(
      'span',
      '"full" | "half" | "third"',
      '"full"',
      'Share of the row inside a FieldGroup. Elements uses data-ui-field-span on lumen-field.'
    ),
    apiRow('data-ui-form', 'boolean attribute', '-', 'Opts a form into native Constraint Validation API enhancement.'),
    apiRow(
      'data-error-required, data-error-pattern, data-error-min, data-error-max, data-error-custom',
      'string',
      '-',
      'Overrides browser validationMessage text for matching constraints. On the form it applies to every control. {min}, {max}, {minlength}, {maxlength} and {step} are replaced by the control attributes.'
    )
  ],
  InlineEdit: [
    apiRow(
      'label',
      'string',
      'required',
      'Names the field, the Edit button ("Edit {label}"), and the saved announcement ("{label} saved.").'
    ),
    apiRow(
      'value',
      'string',
      '""',
      'The saved value. Read mode shows it as plain text, so it stays readable without JavaScript. Elements also reads and sets it through the value property.',
      ['astro', 'elements']
    ),
    apiRow(
      'value / defaultValue',
      'string',
      '""',
      'Pass value with onValueChange to control the saved value, or defaultValue to start uncontrolled. To undo a failed save, set value back to the previous value.',
      ['react']
    ),
    apiRow('name', 'string', '-', 'The field name, also sent as name with each change.'),
    apiRow(
      'required, maxLength, pattern',
      'boolean, number, string',
      '-',
      'Native constraints, checked on Save after surrounding spaces are trimmed. An invalid value keeps the editor open and shows the message under the field. pattern applies to single-line fields only. Elements uses maxlength.'
    ),
    apiRow(
      'placeholder',
      'string',
      '-',
      'Hint in the empty field. Read mode shows it in a muted style while the value is empty.'
    ),
    apiRow(
      'multiline',
      'boolean',
      'false',
      'Edits with a Textarea. Enter adds a line; Control+Enter or Command+Enter saves.'
    ),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '-',
      'Renders the read-mode value as a heading of this level, for example an editable page title. Elements uses heading-level.'
    ),
    apiRow(
      'labels',
      'Partial<LumenInlineEditLabels>',
      'Edit {label}, Save, Cancel, {label} saved.',
      'Localizes the Edit, Save, and Cancel buttons and the saved announcement. {label} becomes the field label. Elements uses edit-label, save-label, cancel-label, and saved-label.'
    ),
    apiRow(
      'onValueChange',
      '(value: string, details: { name: string; previousValue: string; preventDefault(): void }) => void',
      '-',
      'Runs for a valid value that differs from the saved one. Call details.preventDefault() to keep the editor open. The application saves the value.',
      ['react']
    ),
    apiRow(
      'ui:inline-edit-change',
      'CustomEvent<{ name: string; previousValue: string; value: string; revert(): void }>',
      '-',
      'Cancelable bubbling event for a valid, changed value. Call preventDefault() to keep the editor open, or detail.revert() to show the previous value again when a later request fails.',
      ['astro', 'elements']
    ),
    apiRow(
      'data-error-required, data-error-pattern',
      'string',
      'browser message',
      'Set on the InlineEdit root to replace the browser message for that constraint. The other data-error-* names that Field reads work the same way.'
    ),
    apiRow(
      'open(), cancel()',
      'methods',
      '-',
      'Opens the editor, or cancels it and restores the saved value, from script.',
      ['elements']
    )
  ],
  Input: [
    apiRow('type', 'HTML input type', '"text"', 'Sets the native input type.'),
    apiRow('size', 'number', 'native default', 'Sets the native input width in characters.'),
    apiRow(
      'visualSize, visual-size',
      '"default" | "sm" | "lg"',
      '"default"',
      'Controls field height and font size. Use visualSize in Astro/React and visual-size in Elements.'
    )
  ],
  InputGroup: [
    apiRow(
      'children',
      'input plus prefixes, suffixes, or controls',
      'required',
      'Composes attached controls while preserving the input’s native label and form behavior.'
    )
  ],
  InputOTP: [
    apiRow(
      'autocomplete',
      'HTML autocomplete value',
      '"one-time-code"',
      'Hints that password managers and mobile keyboards can offer one-time code autofill.'
    ),
    apiRow('disabled', 'boolean', 'false', 'Disables the native input and generated visual segments.'),
    apiRow('length', 'number', '6', 'Sets the number of visual code segments and the default maxlength.'),
    apiRow('maxlength', 'number', 'length', 'Overrides the native maximum character count.'),
    apiRow('inputmode', 'HTML inputmode value', '"numeric"', 'Hints the preferred on-screen keyboard.'),
    apiRow('pattern', 'string', '"[0-9]*"', 'Sets the native input pattern for accepted characters.')
  ],
  SeatMap: [
    apiRow('label', 'string', 'required', 'Names the map and its scrolling plan. It is shown above the seats.'),
    apiRow(
      'plan',
      'string',
      '-',
      'Text with one line per row: o is available, x taken, h held, # blocked and w a wheelchair place. A space, _ or . is a gap, and an empty line is a walkway. Rows are A, B, C unless a line starts with a label such as "12:". Do not indent the lines, because leading spaces are gaps.'
    ),
    apiRow(
      'rows',
      'readonly LumenSeatRow[]',
      '-',
      'Rows as { label, seats, note, spaceBefore }. A seat is { id, label, status, tier, accessible, note } and null is a gap. createLumenSeatRows builds numbered rows from a pattern such as "ABC DEF". Elements accepts a property or a JSON attribute.'
    ),
    apiRow(
      'sections',
      'readonly LumenSeatSection[]',
      '-',
      'Blocks of rows as { id, label, rows }. In the tables layout each section is one table: label it "1", because its spoken name adds "Table". The map uses the first of sections, rows, plan and capacity that is set. Elements accepts a property or a JSON attribute.'
    ),
    apiRow(
      'capacity',
      '{ total: number; taken?: number; held?: number; blocked?: number; rows?: number }',
      '-',
      'Draws how full a place is from its totals, always read-only. Above 2,000 places the picture is drawn to scale and the text keeps the real numbers. Elements accepts a property or a JSON attribute.'
    ),
    apiRow(
      'layout',
      '"rows" | "arc" | "cabin" | "tables"',
      '"rows"',
      'Straight rows, rows around a stage, a cabin with aisles that line up, or one round table per section.'
    ),
    apiRow(
      'tiers',
      'readonly { id: string; label: string; price?: string; tone?: "brand" | "accent" | "neutral" }[]',
      '-',
      'Price groups that seats name with tier. Each tone has its own mark as well as its own color: a plain ring, a ring with a center dot, or a dashed ring. price is text you already formatted. Elements accepts a property or a JSON attribute.'
    ),
    apiRow('name', 'string', '-', 'Form field name. Each selected seat submits its id under it.'),
    apiRow(
      'max',
      'number',
      '-',
      'The most seats a visitor can select. With 1, a new seat replaces the old one. With more, a press past the maximum is refused and the summary says why.'
    ),
    apiRow(
      'defaultValue',
      'readonly string[]',
      '[]',
      'Ids of the seats that start selected. A form reset returns to them. Elements uses default-value JSON.',
      ['astro', 'elements']
    ),
    apiRow('value', 'string[] (property)', '-', 'Reads the selected ids, or sets them without firing an event.', [
      'elements'
    ]),
    apiRow(
      'value / defaultValue',
      'readonly string[]',
      '[]',
      'Pass value with onValueChange to control the selection, or defaultValue to let the component hold it.',
      ['react']
    ),
    apiRow(
      'onValueChange',
      '(selected: string[], details: { result: "added" | "removed" | "replaced" | "full" | "unavailable" }) => void',
      '-',
      'Runs after every press, with the selected ids in map order. A refused press reports "full" and leaves the selection as it was.',
      ['react']
    ),
    apiRow(
      'required',
      'boolean',
      'false',
      'Asks for at least one seat before the form submits. Astro and Elements need their script for it.'
    ),
    apiRow('disabled', 'boolean', 'false', 'Disables every seat.'),
    apiRow('form', 'string', '-', 'Id of a form elsewhere on the page that the seats belong to.', ['astro', 'react']),
    apiRow('readOnly', 'boolean', 'false', 'Shows the map as a figure without controls. Elements uses read-only.'),
    apiRow(
      'stage',
      'string | false',
      '"Stage" in arc, none in the other layouts',
      'Text on the stage or screen in front of the seats. Elements hides it with stage="false".'
    ),
    apiRow(
      'showKey, showSummary',
      'boolean',
      'true',
      'Hide the key or the summary. A hidden summary is still announced. Elements uses show-key="false" and show-summary="false".'
    ),
    apiRow(
      'size',
      '"sm" | "md" | "lg"',
      '"md"',
      'Sets the smallest seat target: 1.75, 2.25 or 2.75rem. Set --ui-seat-size for another size. On touch screens, seats grow up to 2.75rem while the plan fits. A read-only map shrinks to fit.'
    ),
    apiRow(
      'labels',
      'Partial<LumenSeatMapLabels>',
      'English labels',
      'Localizes the statuses, the key, the summary, and the row, table and seat names. Elements accepts a property or a JSON attribute.'
    )
  ],
  Marker: [apiRow('variant', '"default" | "success" | "warning" | "danger"', '"default"', 'Controls the marker tone.')],
  Item: [
    apiRow(
      'as',
      '"article" | "div" | "li" | "section"',
      '"div"',
      'Selects the semantic host in Astro and React. Elements consumers can apply the public ui-item class to the equivalent native host.'
    ),
    apiRow(
      'children',
      'primary content, metadata, and optional actions',
      'required',
      'Composes one compact aligned row.'
    )
  ],
  KanbanBoard: [
    apiRow(
      'locale, labels',
      'string, Partial<LumenKanbanLabels>',
      'inherited locale',
      'Localizes requested, completed, and failed messages; templates support {column} and {item}.',
      ['astro']
    ),
    apiRow(
      'lang, requested-message, completed-message, failed-message',
      'string attributes',
      'inherited locale',
      'Configures localized feedback without owning application state.',
      ['elements']
    ),
    apiRow(
      'ui:kanban-move-result',
      'CustomEvent<LumenKanbanMoveResultDetail>',
      '-',
      'Dispatch on the board, or call reportLumenKanbanMoveResult, after the application confirms completion or failure. Accepting a request alone never reports success.',
      ['astro', 'elements']
    ),
    apiRow(
      'ui:kanban-move-request',
      'CustomEvent<LumenKanbanMoveDetail>',
      '-',
      'Requests a controlled move without changing item ownership or persistence.'
    ),
    apiRow(
      'data-ui-kanban-item',
      'stable item id',
      'required per movable item',
      'Identifies each movable card with its stable application id.'
    ),
    apiRow(
      'data-ui-kanban-handle',
      'descendant attribute',
      'required per movable item',
      'Marks the dedicated keyboard, pointer, and touch movement control.'
    )
  ],
  KanbanColumn: [
    apiRow('value', 'string', 'required', 'Provides the stable application value used as a move destination.')
  ],
  Kbd: [
    apiRow(
      'children',
      'shortcut text',
      'required',
      'Provides the key name or shortcut sequence rendered by the semantic kbd element.'
    )
  ],
  Label: [
    apiRow(
      'for',
      'element id',
      '-',
      'Associates the label with a form control in Astro and HTML; use htmlFor in React.'
    )
  ],
  LanguageToggle: [
    apiRow(
      'locales',
      'LumenLocaleOption[]',
      'English and Spanish',
      'Pass label and value to change language in place. Add href to navigate to translated pages with lang and hreflang. Unsafe destinations are omitted.'
    ),
    apiRow(
      'variant',
      '"default" | "segmented"',
      '"default"',
      'In link mode, show the next translation or all translations with aria-current on the active one.'
    ),
    apiRow('defaultValue', 'string', 'first locale', 'Sets the initial locale for uncontrolled usage.'),
    apiRow(
      'value',
      'string',
      '-',
      'Enables controlled usage; ui:language-change requests the next locale without mutating document language.'
    ),
    apiRow('storageKey', 'string', '-', 'Persists uncontrolled locale selection when browser storage is available.'),
    apiRow(
      'labelTemplate',
      'string',
      'Change language from {current} to {next}',
      'Localizes the accessible label while retaining current and next locale names.'
    ),
    apiRow(
      'children',
      'locale label or custom content',
      'next locale label',
      'Overrides the generated visible next-locale label.'
    ),
    apiRow('type', '"button" | "submit" | "reset"', '"button"', 'Sets the native button type.')
  ],
  LoadMore: [
    apiRow(
      'onLoadMore / ui:load-more',
      '(detail: { retry: boolean }) => void | CustomEvent',
      '-',
      'Requests the next page. LoadMore never fetches: the consumer appends items, then updates loading, hasMore, and error. Astro and Elements set loading first and dispatch a bubbling, cancelable ui:load-more event on the root; canceling it leaves the state idle.'
    ),
    apiRow(
      'loading',
      'boolean',
      'false',
      'Shows the loading copy and marks the root and target aria-busy. The button stays focusable with aria-disabled instead of disabled. Astro uses data-loading at runtime.'
    ),
    apiRow(
      'hasMore',
      'boolean',
      'true',
      'Set to false when the feed ends: the button hides and the done message shows. Astro uses data-has-more="false"; Elements has-more="false".'
    ),
    apiRow(
      'error',
      'boolean | string',
      'false',
      'Shows the error copy (or the string) and turns the button into a retry; the retry request reports retry: true. Automatic loading never retries.'
    ),
    apiRow(
      'target',
      'string',
      '-',
      'Id of the feed container. Its children are counted to announce how many items were added and to focus the first new one.'
    ),
    apiRow(
      'auto',
      'boolean',
      'false',
      'Infinite mode: requests when a sentinel nears the viewport through IntersectionObserver. The button remains as the fallback.'
    ),
    apiRow(
      'rootMargin',
      'string',
      '"0px 0px 200px 0px"',
      'IntersectionObserver margin for auto. Elements use root-margin.'
    ),
    apiRow(
      'focusNewItems',
      'boolean',
      'false',
      'Moves focus to the first new item after a load. Otherwise focus stays on the button, or moves to the done message when the button hides.'
    ),
    apiRow(
      'href',
      'string',
      '-',
      'No-script fallback: renders the control as a link to the next page; with script the click is intercepted. Unsafe URLs fall back to a button. Astro and React only.'
    ),
    apiRow(
      'label / loadingLabel / retryLabel',
      'string',
      '"Load more" / "Loading…" / "Try again"',
      'Button copy for idle, loading, and error.'
    ),
    apiRow(
      'errorLabel / doneLabel',
      'string',
      '"Could not load more items." / "No more items"',
      'Message copy for error and the end of the feed.'
    ),
    apiRow(
      'addedLabel',
      'string | { zero?, one?, two?, few?, many?, other? }',
      '{ one: "{count} item added", other: "{count} items added" }',
      'Polite announcement after a load, pluralized with Intl.PluralRules. Elements use added-label and added-label-one, and so on.'
    ),
    apiRow('loadedLabel', 'string', '"More items loaded"', 'Announced after a load when there is no target to count.'),
    apiRow('locale', 'string', 'document language', 'Locale for plural rules and number formatting.')
  ],
  Link: [
    apiRow('href', 'string', 'required', 'Sets the native anchor destination.'),
    apiRow(
      'newTab',
      'boolean',
      'false',
      'Opens the destination in a new tab and safely adds noopener and noreferrer to rel.'
    ),
    apiRow(
      'variant',
      '"default" | "inherit"',
      '"default"',
      'Lets migration surfaces inherit surrounding link color and font weight.'
    ),
    apiRow('target, rel', 'anchor attributes', '-', 'Forwards native navigation and relationship attributes.')
  ],
  LollipopChart: [
    apiRow(
      'data',
      'readonly LumenComparisonDatum[]',
      'required',
      'Unique non-empty id, label, nullable finite value, and optional tone. Input order is preserved; reference is not plotted.'
    ),
    apiRow('domain', 'LumenChartDomain', 'automatic', 'Must include zero and every displayed measurement.'),
    apiRow(
      'formatValue',
      '(value: number) => string',
      'String',
      'Formats numeric values, ticks, and exact data. Keep the source data numeric.'
    ),
    apiRow(
      'labels',
      'Partial<LumenChartLabels>',
      'English',
      'Localizes unavailable, empty, invalid-data, and data-disclosure text.'
    ),
    apiRow('valueLabel', 'string', 'labels.value', 'Names the measured value in the row header and exact table.'),
    apiRow(
      'heading, description, caption, summary',
      'string',
      'unset',
      'Supplies visible context, a caption, and an optional screen-reader summary.'
    ),
    apiRow(
      'presentation',
      '"default" | "bare"',
      '"default"',
      'Uses bare inside a parent surface that already provides padding and a border.'
    ),
    apiRow('aria-label', 'string', 'unset', 'Names the chart figure; include the measurement and reporting period.'),
    apiRow('showTable', 'boolean', 'true', 'Keeps the keyboard-accessible exact data disclosure available.')
  ],
  DumbbellChart: [
    apiRow(
      'data',
      'readonly LumenComparisonDatum[]',
      'required',
      'Unique non-empty id, label, nullable finite value, optional nullable reference and tone. Input order is preserved.'
    ),
    apiRow('domain', 'LumenChartDomain', 'automatic', 'Must include zero and every displayed measurement.'),
    apiRow(
      'formatValue',
      '(value: number) => string',
      'String',
      'Formats numeric values, ticks, and exact data. Keep the source data numeric.'
    ),
    apiRow(
      'labels',
      'Partial<LumenChartLabels>',
      'English',
      'Localizes unavailable, empty, invalid-data, and data-disclosure text.'
    ),
    apiRow(
      'valueLabel, referenceLabel',
      'string',
      'Value / Before',
      'Names the current and reference observations. Missing endpoints are never converted to zero.'
    ),
    apiRow(
      'heading, description, caption, summary',
      'string',
      'unset',
      'Supplies visible context, a caption, and an optional screen-reader summary.'
    ),
    apiRow(
      'presentation',
      '"default" | "bare"',
      '"default"',
      'Uses bare inside a parent surface that already provides padding and a border.'
    ),
    apiRow('aria-label', 'string', 'unset', 'Names the chart figure; include the measurement and reporting period.'),
    apiRow('showTable', 'boolean', 'true', 'Keeps the keyboard-accessible exact data disclosure available.')
  ],
  CalendarHeatmap: [
    apiRow(
      'data',
      'readonly LumenCalendarHeatmapDatum[]',
      'required',
      'ISO date-only identities and nullable finite values. Omitted dates remain missing.'
    ),
    apiRow(
      'startDate, endDate',
      'YYYY-MM-DD',
      'required',
      'Inclusive Gregorian range, at most 3660 days. Duplicate or out-of-range observations are invalid.'
    ),
    apiRow('weekStartsOn', '0 | 1', '0', 'Sunday or Monday. weekdayLabels always uses Sunday-first indexing.'),
    apiRow('lang', 'string', 'English', 'Localizes the short month names on the axis, such as es for ene and feb.'),
    apiRow('domain', 'LumenChartDomain', 'automatic', 'Finite increasing domain enclosing every supplied observation.'),
    apiRow(
      'formatDate, formatValue, weekdayLabels, labels',
      'Formatters and localized labels',
      'date identity / English',
      'Formats the date range, axes, summary and exact data alternative.'
    ),
    apiRow(
      'showTable',
      'boolean',
      'true',
      'Shows a keyboard-accessible table; hidden tables retain an exact screen-reader alternative.'
    )
  ],
  FunnelChart: [
    apiRow(
      'data',
      'readonly LumenFunnelDatum[]',
      'required',
      'Unique nonempty id and label with a nullable nonnegative finite value. Preserves input order.'
    ),
    apiRow(
      'formatValue, labels',
      'Formatter and chart labels',
      'String / English',
      'Uses the same units for visible values and accessible data.'
    ),
    apiRow('showTable', 'boolean', 'true', 'Shows exact stage values. Lumen does not infer conversion percentages.')
  ],
  BoxPlot: [
    apiRow(
      'data',
      'readonly LumenBoxPlotDatum[]',
      'required',
      'Precomputed min, q1, median, q3, max and optional outliers. All five null represents a missing summary.'
    ),
    apiRow(
      'domain',
      'LumenChartDomain',
      'automatic',
      'Includes all whiskers, quartiles and outliers. Invalid or unordered summaries fail closed.'
    ),
    apiRow(
      'formatValue, statisticLabels, labels',
      'Formatter and localized labels',
      'English',
      'Names and formats every statistic in visible and accessible content.'
    ),
    apiRow(
      'showTable',
      'boolean',
      'true',
      'Retains exact statistics and outliers in a keyboard-accessible data disclosure.'
    )
  ],
  BulletChart: [
    apiRow(
      'value, target',
      'number | null, number',
      'required',
      'Compares a measured value with a target. Null is unavailable, zero remains a real value.'
    ),
    apiRow(
      'ranges',
      'LumenBulletRange[]',
      '[]',
      'Uses labeled, finite, unique range ends. Ranges are sorted without mutating input.'
    ),
    apiRow(
      'domain',
      'LumenChartDomain',
      'automatic',
      'Must include zero, the actual value, target, and all range ends. Invalid input fails closed.'
    ),
    apiRow(
      'formatValue, valueLabel, targetLabel, labels',
      'formatters and labels',
      'String, Value, Target',
      'Localizes the visible values and exact data inspection.'
    ),
    apiRow(
      'heading, description, caption, summary',
      'string',
      'unset',
      'Supplies visible context, a caption, and an optional screen-reader summary.'
    ),
    apiRow(
      'presentation',
      '"default" | "bare"',
      '"default"',
      'Uses bare inside a parent surface that already provides padding and a border.'
    ),
    apiRow('aria-label', 'string', 'unset', 'Names the chart figure; include the measurement and reporting period.'),
    apiRow('showTable', 'boolean', 'true', 'Exposes the actual, target, and exact range boundaries.')
  ],
  Histogram: [
    apiRow(
      'bins',
      'LumenHistogramBin[]',
      'required',
      'Supplies non-overlapping numeric start/end boundaries and nonnegative counts. The application owns binning.'
    ),
    apiRow(
      'frequency',
      '"count" | "density"',
      '"count"',
      'Density divides count by bin width. Unequal-width bins require density.'
    ),
    apiRow(
      'formatBoundary, formatValue',
      'formatter functions',
      'String',
      'Formats numeric boundaries and the plotted frequency.'
    ),
    apiRow(
      'valueLabel, labels',
      'string, Partial<LumenChartLabels>',
      'localized defaults',
      'Labels the measure and the accessible data table.'
    ),
    apiRow('showTable', 'boolean', 'true', 'Retains raw bin counts alongside the plotted frequency.')
  ],
  WaterfallChart: [
    apiRow(
      'data',
      'LumenWaterfallDatum[]',
      'required',
      'Supplies stable IDs, labels, signed changes, and optional explicit total checkpoints.'
    ),
    apiRow('formatValue', 'formatter function', 'String', 'Formats chart values and start/end balances consistently.'),
    apiRow(
      'valueLabel, labels',
      'string, Partial<LumenChartLabels>',
      'localized defaults',
      'Labels the measure and the accessible data table.'
    ),
    apiRow('showTable', 'boolean', 'true', 'Shows each supplied change and the resulting start/end balance.')
  ],
  LineChart: [
    apiRow(
      'xScale',
      '"categorical" | "linear" | "time"',
      '"categorical"',
      'Uses numeric or elapsed-time spacing, sorted against one shared X domain. Format dates explicitly for the application locale and time zone.'
    ),
    apiRow(
      'domain, xDomain',
      'Partial<LumenChartDomain>',
      'automatic',
      'Sets finite axis bounds shared by all series.'
    ),
    apiRow(
      'interactive, syncGroup',
      'boolean, string',
      'false, unset',
      'Enables keyboard/pointer/touch inspection, toggled legends, and exact-X cursor synchronization. Astro requires UIPrimitives.'
    ),
    apiRow(
      'annotations',
      'LumenChartAnnotation[]',
      '[]',
      'Places labeled X events or Y reference lines in data coordinates.'
    ),
    apiRow(
      'cursor, onCursorChange',
      'React cursor identity and callback',
      'uncontrolled',
      'React can supply the active X identity and receive cursor changes. Astro and Elements emit ui:chart-cursor-change.',
      ['react']
    ),
    apiRow(
      'width, height',
      'number',
      '640, 320',
      'Sets the SVG coordinate dimensions; narrow plots retain internal scrolling.'
    ),
    ...chartDatumApiRows,
    apiRow(
      'series',
      'LumenChartSeries[]',
      'required',
      'Provides ordered, already-aggregated points; null y values create visible gaps.'
    ),
    apiRow(
      'area',
      'boolean',
      'false',
      'Adds a tokenized fill between each line segment and the zero or domain baseline.'
    ),
    apiRow(
      'markers',
      '"auto" | "all" | "none" | boolean | number',
      '"auto"',
      'Controls marker density; a number displays every nth point while retaining all line and table data.'
    ),
    apiRow(
      'formatCategory, formatValue',
      'formatter functions',
      'String',
      'Formats axes, SVG titles, and the accessible data table without changing data identity.'
    ),
    apiRow(
      'emptyLabel',
      'string',
      '"No chart data available."',
      'Provides actionable, source-specific empty-state guidance.'
    ),
    apiRow('referenceValue', 'number', '-', 'Draws a dashed threshold or comparison line across the plot.'),
    apiRow('showLegend', 'boolean', 'true for multiple series', 'Shows the color-independent series key.'),
    apiRow('showTable', 'boolean', 'true', 'Provides a revealable semantic table containing every plotted value.')
  ],
  Menubar: [],
  Message: [apiRow('from', '"assistant" | "user"', '"assistant"', 'Aligns and styles the message for the author.')],
  MessageScroller: [
    apiRow(
      'autoScroll / auto-scroll',
      'boolean',
      'false',
      'Follows new messages only while the reader is at the end; keyed data-ui-message-item rows preserve position on prepend.'
    ),
    apiRow('scrollThreshold / scroll-threshold', 'number', '32', 'Distance in pixels considered near the end.'),
    apiRow(
      'children',
      'Message elements or activity rows',
      'required',
      'Provides the ordered feed inside the scrollable region.'
    ),
    apiRow(
      'CSS variables',
      '--ui-message-scroller-fade-size',
      '1.25rem',
      'Sets the edge fade at the top and bottom of the feed. The fade only appears while content is hidden past that edge, and is removed on keyboard focus.'
    )
  ],
  Note: [
    apiRow('label', 'string', '-', 'Adds an emphasized label above the note content.'),
    apiRow(
      'borderPosition',
      '"left" | "right" | "none"',
      '"left"',
      'Positions the accent border, or removes it entirely.'
    )
  ],
  NativeSelect: [
    apiRow('options', 'Array<string | { label, value, disabled? }>', '[]', 'Creates native option elements.'),
    apiRow('placeholder', 'string', '-', 'Adds a disabled placeholder option.'),
    apiRow('size', 'number', 'native default', 'Sets the number of visible native options.'),
    apiRow(
      'visualSize, visual-size',
      '"default" | "sm" | "lg"',
      '"default"',
      'Controls select height and font size. Use visualSize in Astro/React and visual-size in Elements.'
    )
  ],
  NavigationMenu: [
    apiRow(
      'variant',
      '"default" | "unstyled"',
      '"default"',
      'Keeps navigation semantics and roving focus while removing Lumen container and child presentation.'
    )
  ],
  AmountField: [
    apiRow(
      'currencyPrefix',
      'string',
      '-',
      'Astro and React show the currency inside the field. Name the currency in the accessible label as well. The submitted amount stays a decimal string.',
      ['astro', 'react']
    ),
    apiRow(
      'value / defaultValue',
      'string',
      'empty',
      'ASCII decimal drafts; values remain exact strings, never floating-point amounts.'
    ),
    apiRow('locale', 'string', 'en-US', 'Controls display separators and localized digits; paste uses this locale.'),
    apiRow('fractionDigits / fraction-digits', 'integer 0–20', '2', 'Rejects excess precision without rounding.'),
    apiRow('allowNegative / allow-negative', 'boolean', 'false', 'Allows negative drafts when enabled.'),
    apiRow('name', 'string', 'undefined', 'Submits complete ASCII decimal strings through the hidden native input.'),
    apiRow(
      'onValueChange / ui:amount-change',
      'draft, { draft, value }',
      'undefined',
      'Returns editable drafts and a complete value when available.'
    ),
    apiRow(
      'invalidMessage / invalid-message',
      'string',
      'English',
      'Localizes incomplete or rejected input validation.'
    ),
    apiRow(
      'min / max',
      'ASCII decimal string',
      'undefined',
      'Inclusive exact bounds that set native constraint validity and are mirrored on the hidden input.'
    ),
    apiRow(
      'rangeUnderflowMessage / range-underflow-message',
      'string',
      'English',
      'Localizes the below-minimum message; {min} is replaced with the formatted bound.'
    ),
    apiRow(
      'rangeOverflowMessage / range-overflow-message',
      'string',
      'English',
      'Localizes the above-maximum message; {max} is replaced with the formatted bound.'
    ),
    apiRow(
      'required',
      'boolean',
      'false',
      'Validates the visible input natively and is mirrored on the submitted hidden input.'
    )
  ],
  NumberField: [
    apiRow('type', 'HTML input type', '"number"', 'Sets the native input type.'),
    apiRow(
      'stepper',
      '{ decrement: string, increment: string }',
      '-',
      'Adds step buttons with localized accessible names. Native min, max and step control each move. Astro reveals the buttons when UIPrimitives loads.',
      ['astro', 'react']
    ),
    apiRow(
      'decrement-label / increment-label',
      'string',
      '-',
      'Supply both accessible names to add step buttons to a number field.',
      ['elements']
    )
  ],
  PageHeader: [
    apiRow('title', 'string | ReactNode / title slot', 'required', 'Names the page in the heading element.'),
    apiRow('description', 'string | ReactNode / description slot', '-', 'Adds a supporting sentence under the title.'),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '1',
      'Chooses the heading element. Values outside 1 to 6 are clamped.'
    ),
    apiRow(
      'eyebrow',
      'string | ReactNode / eyebrow slot',
      '-',
      'Adds a short context label above the title. It uses the Eyebrow style.'
    ),
    apiRow(
      'actions',
      'ReactNode / actions slot',
      '-',
      'Places buttons or links at the end on wide containers and under the text on narrow ones.'
    ),
    apiRow('leading', 'ReactNode / leading slot', '-', 'Adds an icon or avatar tile before the text.'),
    apiRow('children', 'default slot', '-', 'Adds a full-width row under the header, such as a meta row or tabs.'),
    apiRow(
      'heading, eyebrow, description, heading-level (Elements)',
      'attributes',
      '-',
      'lumen-page-header generates the title, eyebrow, and description parts from these attributes when you do not author them as data-slot children.'
    )
  ],
  PageNav: [
    apiRow(
      'previous',
      '{ href: string, title: string }',
      '-',
      'Preceding page in the series. Elements use previous-href and previous-title. A side with an unsafe destination or an empty title is omitted.'
    ),
    apiRow(
      'next',
      '{ href: string, title: string }',
      '-',
      'Following page in the series. Elements use next-href and next-title. Next stays aligned to the inline end when previous is missing.'
    ),
    apiRow('position', 'string', '-', 'Optional position text, such as "Part 2 of 5", shown above the links.'),
    apiRow(
      'labels',
      '{ label?: string, previous?: string, next?: string }',
      '{ label: "Previous and next pages", previous: "Previous", next: "Next" }',
      'Localizes the landmark name and the direction labels. Elements use label, previous-label, and next-label. aria-label overrides labels.label.'
    )
  ],
  Pagination: [
    apiRow(
      'aria-label',
      'string',
      '"Pagination"',
      'Sets the accessible name of the pagination navigation landmark; overrides labels.navigation.'
    ),
    apiRow(
      'children',
      'links and current-page indicators',
      '-',
      'Slot mode: provides native links; use aria-current="page" for the active page and rel for previous and next links.'
    ),
    apiRow(
      'current / total',
      'number',
      '-',
      'Data mode: renders the page list with boundary pages, a sibling window, and ellipses. Inputs are clamped; a single hidden page is shown instead of an ellipsis.'
    ),
    apiRow(
      'href',
      '(page: number) => string',
      '-',
      'Data mode: builds each destination. Unsafe results (executable or protocol-relative URLs) render as disabled text.',
      ['astro', 'react']
    ),
    apiRow(
      'href-template',
      'string with {page}',
      '-',
      'Data mode: destination template; every {page} is replaced and the result validated.',
      ['elements']
    ),
    apiRow(
      'siblings / boundaries',
      'number',
      '1 / 1',
      'Data mode: pages shown around the current page and pinned at each end.'
    ),
    apiRow(
      'labels',
      '{ navigation?, previous?, next?, page? }',
      'English defaults',
      'Data mode: localized names; page accepts "Page {page}" or a function. Elements use label-navigation, label-previous, label-next, label-page.'
    )
  ],
  PhoneInput: [
    apiRow(
      'id / input-id',
      'string',
      'Generated',
      'Associates a visible label with the number input; Web Components use input-id.'
    ),
    apiRow('inputProps', 'input attributes', '-', 'Passes native number-input attributes without DOM patches.', [
      'astro',
      'react'
    ]),
    apiRow('inputRef', 'React ref', '-', 'Exposes the native number-input ref.', ['react']),
    apiRow(
      'disabled / readOnly / required',
      'boolean',
      'false',
      'Locks both controls when disabled or read-only and supports native required validation.'
    ),
    apiRow(
      'errorMessage / showValidationError',
      'string / boolean',
      '- / true',
      'Shows an associated field error or metadata validation feedback.'
    ),
    apiRow(
      'countryOptions',
      'LumenPhoneCountry[]',
      'Generated metadata',
      'Restricts or reorders the picker to these localized countries while retaining formatting and E.164 behavior. Replaces the removed countries prop in v6; build entries with getLumenPhoneCountry.',
      ['astro', 'react']
    ),
    apiRow('countryName', 'string', '"country"', 'Sets the name of the country dial-code select.'),
    apiRow('countryLabel', 'string', '"Country code"', 'Sets the accessible label for the dial-code select.'),
    apiRow(
      'countryValue / defaultCountryValue / country',
      'ISO region or calling code',
      '"US"',
      'Selects the initial country by region or calling code: countryValue in Astro, defaultCountryValue in React, and country in Elements.'
    ),
    apiRow('locale', 'string | string[]', 'Runtime locale', 'Localizes generated country names.'),
    apiRow('name', 'string', '"phone"', 'Sets the name of the telephone number input.'),
    apiRow('placeholder', 'string', '"Phone number"', 'Sets the placeholder for the number input.'),
    apiRow(
      'value',
      'string (Astro / Elements) | LumenPhoneNumber (React)',
      'Uncontrolled',
      'Sets the national input value; React accepts the structured phone-number contract.'
    ),
    apiRow(
      'onValueChange',
      '(value: LumenPhoneNumber) => void',
      '-',
      'Receives formatting, validity, and E.164 changes in React.',
      ['react']
    ),
    apiRow(
      'visualSize / visual-size',
      '"default" | "sm" | "lg"',
      '"default"',
      'Controls the height and font size of both controls. Elements uses visual-size; size is not a visual-size alias.'
    )
  ],
  PieChart: [
    ...chartDatumApiRows,
    apiRow(
      'series',
      'LumenChartSeries',
      'required',
      'Provides one already-aggregated series whose positive finite data points become slices.'
    ),
    apiRow('variant', '"donut" | "pie"', '"donut"', 'Uses a center opening by default or renders a traditional pie.'),
    apiRow(
      'centerLabel, centerValue',
      'string | ReactNode',
      '-',
      'Adds optional visual summary content in the donut center.'
    ),
    apiRow('showLegend', 'boolean', 'true', 'Shows the color-independent category key.'),
    apiRow(
      'showTable',
      'boolean',
      'true',
      'Provides a revealable semantic table with category, value, and share columns.'
    ),
    apiRow(
      'valueFormatter',
      '(value: number) => string',
      'String',
      'Formats values in SVG titles and the semantic table for Astro and React; Web Components expose the equivalent JavaScript property.'
    )
  ],
  Pill: [
    apiRow(
      'count',
      'number | string',
      '-',
      'Appends a smaller count affix that stays together when the label wraps in a narrow container.'
    ),
    apiRow('href', 'string', '-', 'Renders the pill as a focusable anchor when it represents a destination.'),
    apiRow(
      'variant',
      '"neutral" | "brand" | "outline"',
      '"neutral"',
      'Controls the pill emphasis without changing its metadata semantics.'
    )
  ],
  Popover: [disclosureTriggerApiRow],
  Progress: [
    apiRow(
      'liquid',
      'boolean',
      'false',
      'Fills a circle from the bottom up. The level follows the value. Set --ui-liquid-size to change its 7rem diameter.'
    ),
    apiRow('value', 'number', '0', 'Sets the current progress value, clamped between 0 and max.'),
    apiRow('max', 'number', '100', 'Sets the upper bound for progress.'),
    apiRow(
      'showValue / show-value',
      'boolean',
      'false',
      'Shows the value beside the bar, as the rounded percentage unless valueLabel replaces it. The root keeps role="progressbar" and its ARIA values; the visible text is hidden from assistive technology.'
    ),
    apiRow(
      'valueLabel / value-label',
      'string',
      '-',
      'With showValue, the visible value and aria-valuetext, such as "24 of 48". Without showValue it has no effect.'
    ),
    apiRow(
      'ui:progress-change',
      'CustomEvent<{ value: number, max?: number, valueLabel?: string }>',
      '-',
      'Updates Astro progress after hydration while keeping the indicator and ARIA values synchronized. On a showValue bar, valueLabel replaces the visible text and aria-valuetext; without it the rounded percentage shows.'
    )
  ],
  Prose: [
    apiRow(
      'appearance',
      '"default" | "editorial"',
      '"default"',
      'Editorial reading rhythm, attributed quotations, and connected native figure captions. Preserves supplied markup and component-owned figures.'
    ),
    apiRow(
      'children',
      'rendered Markdown, CMS, or long-form HTML',
      'required',
      'Applies readable measure and typographic rhythm without changing the supplied semantics.'
    )
  ],
  RadioGroup: [
    apiRow(
      'children',
      'labelled radio inputs',
      'required',
      'Provides the mutually exclusive native controls inside the fieldset.'
    ),
    apiRow('aria-label, aria-labelledby', 'string', '-', 'Names the radio group when no visible legend is supplied.')
  ],
  RangeChart: [
    ...chartDatumApiRows,
    apiRow('data', 'LumenRangeDatum[]', '[]', 'Provides ordered low and high values for each interval.'),
    apiRow(
      'formatValue',
      '(value: number) => string',
      'String',
      'Formats interval endpoints in titles and the accessible data table.'
    ),
    apiRow(
      'tone',
      'LumenChartTone',
      '"series-1"',
      'Selects the tokenized chart tone for intervals and the range area.'
    ),
    apiRow('showTable', 'boolean', 'true', 'Provides a revealable semantic table containing every range.')
  ],
  ReorderableList: [
    apiRow(
      'items',
      'Array<{ id: string; label: string; description?: string; disabled?: boolean }>',
      '[]',
      'Items in display order. In React, pass items with onReorder to control the order, or defaultItems for an uncontrolled list. Elements and Astro default-slot items are data-slot="reorderable-list-item" (or li) children with a stable data-value and an optional data-label.'
    ),
    apiRow('label', 'string', '-', 'Names the list.'),
    apiRow(
      'onReorder',
      '(detail: { id, from, to, order }, items) => void',
      '-',
      'React callback after a committed move. Astro and Elements dispatch a cancelable ui:reorder event with the same detail and reorder the DOM themselves.',
      ['react']
    ),
    apiRow(
      'moveButtons',
      'boolean',
      'false',
      'Shows Move up and Move down buttons beside each item, a one-step alternative to dragging. Elements use move-buttons.'
    ),
    apiRow(
      'labels',
      'Partial<{ handle, moveUp, moveDown, grabbed, moved, dropped, canceled, instructions }>',
      'English copy',
      'Localizes control names and announcements. {item}, {position}, and {count} are replaced; for example, moved defaults to "Moved {item} to position {position} of {count}." Elements use handle-label, moved-label, and so on.'
    ),
    apiRow(
      'renderItem',
      '(item) => ReactNode',
      'label and description',
      'Renders custom item content. Keep label as plain text for the controls and announcements.',
      ['react']
    )
  ],
  SelectionBar: [
    apiRow(
      'count',
      'number',
      '0',
      'Number of selected items. At 0 the bar is hidden with the hidden attribute, so it leaves the accessibility tree. In Astro, update data-count on the root from your script.'
    ),
    apiRow(
      'label',
      'string | { zero?, one?, two?, few?, many?, other }',
      '"{count} selected"',
      'Count text. An object picks the form with Intl.PluralRules for the locale. {count} is the formatted count. Elements use label, label-one, label-other, and so on.'
    ),
    apiRow('children / default slot', 'actions', '-', 'Bulk actions, usually small Buttons.'),
    apiRow(
      'onClear / clearable',
      '() => void | boolean',
      '- / true',
      'React shows the clear button when onClear is set. Astro and Elements show it unless clearable is false, and dispatch ui:selection-clear.'
    ),
    apiRow(
      'clearOnEscape',
      'boolean',
      'false',
      'Escape inside the bar clears the selection. Elements use clear-on-escape.'
    ),
    apiRow(
      'placement',
      '"container" | "viewport"',
      '"container"',
      'container sticks to the bottom of the nearest scroll container. viewport pins the bar to the screen and reserves its own height in the flow, so place it after the list and the last items scroll clear of it. Both respect the bottom safe-area inset.'
    ),
    apiRow(
      'clearLabel, clearedLabel, regionLabel',
      'string',
      '"Clear selection", "Selection cleared", "Selection actions"',
      'Clear button text, the announcement when the count returns to 0, and the action group name.'
    ),
    apiRow('locale', 'string', 'document language', 'Locale for plural rules and number formatting.')
  ],
  Resizable: [
    apiRow('defaultSizes', 'number[]', '-', 'Sets initial pane sizes as percentages, serialized for the runtime.'),
    apiRow(
      'direction',
      '"horizontal" | "vertical"',
      '"horizontal"',
      'Sets the resize axis and generated handle orientation.'
    ),
    apiRow('maxSize', 'number | number[]', '-', 'Limits pane growth by percentage; pass an array for per-pane limits.'),
    apiRow(
      'minSize',
      'number | number[]',
      '-',
      'Limits pane shrinkage by percentage; pass an array for per-pane limits.'
    ),
    apiRow(
      'resetOnDoubleClick',
      'boolean',
      'true',
      'Restores default pane sizes when a resize handle is double-clicked.'
    )
  ],
  Schedule: [
    apiRow(
      'data-ui-schedule-event',
      'boolean attribute',
      '-',
      'Marks a draggable event and exposes its id to the schedule change event.'
    ),
    apiRow(
      'data-ui-schedule-slot',
      'boolean attribute',
      '-',
      'Marks a drop target and exposes its slot value to the schedule change event.'
    )
  ],
  ScatterChart: [
    ...chartDatumApiRows,

    apiRow(
      'formatX, formatY',
      'formatter callbacks',
      'String, formatValue',
      'Formats independent units without altering numeric geometry.'
    ),
    apiRow(
      'xDomain, domain',
      'Partial<LumenChartDomain>',
      'derived',
      'Provides explicit X and Y bounds; log X requires positive increasing values.'
    ),
    apiRow(
      'references',
      'readonly LumenScatterReference[]',
      '[]',
      'Draws labeled reference lines or regions using the same scales as points.'
    ),
    apiRow('series', 'LumenChartSeries[]', '[]', 'Provides x/y points with optional labels and bubble sizes.'),
    apiRow(
      'xScale',
      '"linear" | "time" | "log"',
      '"linear"',
      'Selects the numeric x-axis scale used to position points.'
    ),
    apiRow(
      'formatValue',
      '(value: number) => string',
      'String',
      'Formats point values and bubble sizes in titles and the accessible table.'
    ),
    apiRow('showLegend', 'boolean', 'true for multiple series', 'Shows the color-independent series key.'),
    apiRow('showTable', 'boolean', 'true', 'Provides a revealable semantic table containing every point.')
  ],
  RouteProgress: [
    apiRow(
      'label',
      'string',
      '"Loading page"',
      'Accessible name of the progressbar while it is visible. Idle, the bar is hidden from assistive technology and has no role.'
    ),
    apiRow(
      'delay',
      'number',
      '150',
      'Milliseconds before the bar shows, so page loads that finish sooner never flash it.'
    ),
    apiRow(
      'astroTransitions',
      'boolean',
      'true',
      'Astro only. Starts on astro:before-preparation and finishes on astro:page-load. Add transition:persist so the bar survives the swap.'
    ),
    apiRow(
      'active',
      'boolean',
      '-',
      'React (required) and Elements. Shows the bar while true and completes it when it turns false.'
    ),
    apiRow(
      'start(options?) / done()',
      'methods',
      '-',
      'Elements methods. start({ immediate: true }) skips the delay; done() completes the bar, or cancels it silently before it shows.'
    ),
    apiRow(
      'data-state',
      '"idle" | "pending" | "loading" | "complete"',
      '"idle"',
      'Set by the script on the root. The value from 0 to 1 is written to --ui-route-progress-value; recolor with --ui-route-progress-color. With reduced motion the bar stays static instead of trickling.'
    )
  ],
  ScrollArea: [
    apiRow(
      'children',
      'scrollable flow content',
      'required',
      'Provides the content inside the styled overflow container.'
    )
  ],
  ScrollProgress: [
    apiRow('position', '"top" | "bottom"', '"top"', 'Pins the progress indicator to a viewport edge.'),
    apiRow(
      'tone',
      '"brand" | "accent" | "success" | "warning" | "danger" | "ink"',
      '"brand"',
      'Colors the bar. Set --ui-scroll-progress-color on the root for any other color instead of targeting the bar part.'
    ),
    apiRow(
      'aria-label',
      'string',
      '"Reading progress"',
      'Names the live document-progress indicator for assistive technology.'
    )
  ],
  SectionHeader: [
    apiRow('size', '"sm" | "md"', '"md"', 'Changes the visual hierarchy while preserving the heading level.'),
    apiRow('help', 'string', '-', 'Adds plain-text help below the description. Blank text hides the action.'),
    apiRow('helpLabel', 'string', '"Help"', 'Names the trigger.', ['astro', 'react']),
    apiRow('help-label', 'string', '"Help"', 'Names the trigger in Elements.', ['elements']),
    apiRow('helpMode', '"inline" | "popover"', '"popover"', 'Use inline to expand in the page.', ['astro', 'react']),
    apiRow('help-mode', '"inline" | "popover"', '"popover"', 'Sets the disclosure mode in Elements.', ['elements']),
    apiRow('title', 'string | ReactNode / title slot', 'required', 'Names the section in the heading element.', [
      'astro',
      'react'
    ]),
    apiRow(
      'heading',
      'string',
      'required',
      'Names the section in Elements. Omit when supplying a child with data-slot="section-header-title".',
      ['elements']
    ),
    apiRow(
      'count',
      'number | string',
      '-',
      'Shows a neutral count after the title. Screen readers hear it in parentheses as part of the heading.'
    ),
    apiRow('description', 'string | ReactNode / description slot', '-', 'Adds a supporting sentence under the title.'),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '2',
      'Chooses the heading element. Values outside 1 to 6 are clamped.',
      ['astro', 'react']
    ),
    apiRow('heading-level', '1 | 2 | 3 | 4 | 5 | 6', '2', 'Chooses the generated heading in Elements.', ['elements']),
    apiRow(
      'eyebrow',
      'string | ReactNode / eyebrow slot',
      '-',
      'Adds a short context label above the title. It uses the Eyebrow style.'
    ),
    apiRow(
      'actions',
      'ReactNode / actions slot',
      '-',
      'Places buttons or links at the end on wide containers and under the text on narrow ones.',
      ['astro', 'react']
    ),
    apiRow('leading', 'ReactNode / leading slot', '-', 'Adds an icon or avatar tile before the text.', [
      'astro',
      'react'
    ]),
    apiRow('children', 'default slot', '-', 'Adds a full-width row under the header, such as a meta row or tabs.', [
      'astro',
      'react'
    ]),
    apiRow(
      'data-slot',
      '"section-header-actions" | "section-header-leading" | "section-header-body"',
      '-',
      'In Elements, put this on a direct child that wraps the actions, leading content or extra row.',
      ['elements']
    )
  ],
  Select: [
    apiRow(
      'options',
      'Array<string | { label, value, disabled? }>',
      '[]',
      'Creates native option elements. When omitted, React reads declarative option and optgroup children instead; options wins when both are provided.'
    ),
    apiRow(
      'placeholder',
      'string',
      '-',
      'Adds a disabled placeholder option and localizable trigger text shown when nothing is selected.'
    ),
    apiRow(
      'emptyMessage',
      'ReactNode',
      '"No options available"',
      'React only: localizable text shown in the open listbox when there are no options.',
      ['react']
    ),
    apiRow(
      'visualSize / visual-size',
      '"default" | "sm" | "lg"',
      '"default"',
      'Controls select height and font size. Elements uses visual-size; omit it for the default size.'
    ),
    apiRow(
      'size',
      'number',
      'browser default',
      'Preserves the native select row count; it does not control visual density.'
    ),
    apiRow('disabled', 'boolean', 'false', 'Disables the native select and enhanced trigger.'),
    apiRow('required', 'boolean', 'false', 'Forwards required validation to the native select.'),
    apiRow('value', 'string | number', '-', 'Selects the matching option value.')
  ],
  Separator: [apiRow('orientation', '"horizontal" | "vertical"', '"horizontal"', 'Sets the separator direction.')],
  SearchDialog: [
    apiRow(
      'id',
      'string',
      'required',
      'Names the dialog. SearchDialogTrigger target and bindLumenSearchDialog use it, and the title and field ids derive from it.'
    ),
    apiRow(
      'search',
      '(query: string, signal: AbortSignal) => LumenSearchResults | Promise<LumenSearchResults>',
      '-',
      'Returns the results for the trimmed query. Pass signal to fetch: a newer query, closing, or removing the dialog aborts it, and late responses are ignored. Throwing or rejecting shows the failure status with a Retry search button. Keep it stable in React, for example with useCallback. In Elements, set the search property.',
      ['react', 'elements']
    ),
    apiRow(
      'bindLumenSearchDialog(id, search)',
      '(id: string, search: LumenSearchProvider, root?: EventTarget) => () => void',
      '-',
      'Answers the ui:search-dialog-request events of the dialog with that id and returns a function that removes the listener. Call it before binding another provider for the same id. Import it from @santi020k/lumen-astro/search-dialog or @santi020k/lumen-elements/components/search-dialog.',
      ['astro', 'elements']
    ),
    apiRow(
      'LumenSearchResult',
      '{ href: string, title: string, description?: string, meta?: string }',
      '-',
      'One result link. Relative links resolve against the page. Only http and https links without credentials render, results without a title are skipped, and a later result with an href already listed is dropped.'
    ),
    apiRow(
      'labels',
      'Partial<LumenSearchDialogLabels>',
      'English defaults',
      'Localizes title, field, close, loading, results, empty, failure, and retry. Use {count} in results and {query} in empty or failure. Astro also accepts clear, listbox, minimum, commands, commandResults and emptyCommands.',
      ['astro', 'react']
    ),
    apiRow(
      'title-label, field-label, close-label, loading-label, results-label, empty-label, failure-label, retry-label',
      'string attributes',
      'English defaults',
      'Localize the same copy as labels in Astro and React.',
      ['elements']
    ),
    apiRow('inline', 'boolean', 'false', 'Astro renders a search landmark with listbox navigation and no trigger.', [
      'astro'
    ]),
    apiRow('listbox', 'boolean', 'false', 'Keep focus in the field and announce the active result.', ['astro']),
    apiRow('clearable', 'boolean', 'false', 'Show a clear button for a nonempty query.', ['astro']),
    apiRow('placeholder', 'string', '-', 'Set the placeholder text for the search field.', ['astro']),
    apiRow(
      'minQueryLength',
      'number',
      '1',
      'Wait for this many trimmed characters. Use {min} and {remaining} in labels.minimum.',
      ['astro']
    ),
    apiRow(
      'commands',
      'boolean',
      'false',
      'Send the provider empty and slash-prefixed queries even below the minimum. Return command links with the slash command in meta.',
      ['astro']
    ),
    apiRow(
      'shortcut',
      'boolean | "toggle" (Astro)',
      'true',
      'Ctrl+K or Command+K opens the dialog. In Astro, "toggle" also closes it. Disable this shortcut for additional dialogs. In Elements, set shortcut="false".'
    )
  ],
  SearchDialogTrigger: [
    apiRow('iconOnly', 'boolean', 'false', 'Show only the slotted icon and use label as its accessible name.', [
      'astro'
    ]),
    apiRow(
      'target',
      'string',
      'required',
      'The id of the SearchDialog to open. Several triggers can open the same dialog.'
    ),
    apiRow(
      'fallbackHref',
      'string',
      'required',
      'Search page the link opens without JavaScript, before the dialog is ready, and on a modified click such as Ctrl+click.',
      ['astro', 'react']
    ),
    apiRow(
      'href / <a href> child',
      'string',
      'required',
      'Search page the link opens without JavaScript, before the dialog is ready, and on a modified click. Author an <a href> child so the link works before the element upgrades, or set href on the host.',
      ['elements']
    ),
    apiRow('label', 'string', '"Search"', 'Visible text when the trigger has no content of its own.'),
    apiRow(
      'children / default slot',
      'Astro slot | ReactNode | link content',
      '-',
      'Replaces the text, for example with an Icon and a label. The shortcut hint stays after it.'
    )
  ],
  SearchField: [apiRow('type', 'HTML input type', '"search"', 'Sets the native input type.')],
  RichTextEditor: [
    apiRow(
      'data-ui-editor-native-state',
      'boolean string',
      '"true"',
      'Set false when an external engine owns toolbar state; React commandHandler disables it by default.'
    ),
    apiRow(
      'data-ui-editor-command',
      'string',
      '-',
      'Runs formatting, block, alignment, history, link, list, or custom commands and emits ui:editor-command.'
    ),
    apiRow(
      'data-ui-editor-value',
      'string',
      '-',
      'Supplies a value for commands such as formatBlock and createLink. Native select values are read automatically.'
    ),
    apiRow(
      'data-ui-rich-text-editable',
      'data attribute',
      '-',
      'Marks the editable content surface for shortcuts, state syncing, and ui:editor-change events.'
    )
  ],
  SettingsRow: [
    apiRow(
      'label',
      'string | ReactNode / label slot',
      'required',
      'Visible label. With controlId it renders a label element pointing at the control, so it becomes the control’s accessible name.'
    ),
    apiRow(
      'description',
      'string | ReactNode / description slot',
      '-',
      'Supporting sentence under the label. Its id is the controlId followed by -description; reference it from the control’s aria-describedby.'
    ),
    apiRow(
      'controlId',
      'string',
      '-',
      'Id of the control. The label id is the controlId followed by -label, and the description id is the controlId followed by -description.'
    ),
    apiRow(
      'leading',
      'ReactNode / leading slot',
      '-',
      'Adds an icon or graphic before the text. Mark decorative icons as hidden.'
    ),
    apiRow(
      'children',
      'control | default slot | (control: SettingsRowControlProps) => ReactNode',
      '-',
      'The control at the end of the row. In React, pass a function to receive id, aria-labelledby, and aria-describedby and spread them on the control, so the row wires it without controlId.'
    )
  ],
  Sheet: [
    apiRow(
      'side',
      '"start" | "end"',
      '"end"',
      'Sets the inline edge the sheet docks to and slides in from. Right-to-left pages mirror both edges. For app navigation, use Sidebar collapse="sheet" instead.'
    ),
    ...dialogTriggerApiRows('sheet')
  ],
  Sidebar: [
    apiRow(
      'collapse',
      '"none" | "sheet"',
      '"none"',
      'With "sheet", the sidebar stays in the page flow from 48rem and opens as an off-canvas popover below it. Escape, outside press, and focus return are native. The Lumen runtime (UIPrimitives in Astro) also closes it after a link is followed, when focus leaves it, and when the viewport widens.'
    ),
    apiRow('id', 'string', 'required with "sheet"', 'The value a SidebarTrigger passes as target to open or close it.'),
    apiRow(
      'variant',
      '"default" | "unstyled"',
      '"default"',
      'Keeps aside semantics while removing Lumen layout and presentation.'
    )
  ],
  SidebarItem: [
    apiRow('label', 'string | ReactNode / label slot', 'required', 'Visible link text.'),
    apiRow('href', 'string', '-', 'Destination. It is dropped when the item is disabled.'),
    apiRow('description', 'string | ReactNode / description slot', '-', 'Secondary line under the label.'),
    apiRow(
      'icon',
      'ReactNode / icon slot',
      '-',
      'Leading icon. It is hidden from assistive technology because the label names the link.'
    ),
    apiRow(
      'badge',
      'number | string / badge slot',
      '-',
      'Trailing count or short status. Screen readers hear it in parentheses after the label. Zero is shown; blank text is not.'
    ),
    apiRow(
      'current',
      'boolean',
      'false',
      'Sets aria-current="page" and the selected style. Elements set it on the host and it is applied to the link child.'
    ),
    apiRow(
      'disabled',
      'boolean',
      'false',
      'Removes href and sets role="link" with aria-disabled="true", so the item cannot navigate or take focus. Elements restore the href when the attribute is removed.'
    )
  ],
  SidebarTrigger: [
    apiRow(
      'target',
      'string',
      'required',
      'The id of a Sidebar with collapse="sheet". The trigger points its native popover target and aria-controls at it.'
    ),
    apiRow(
      'action',
      '"toggle" | "close"',
      '"toggle"',
      'toggle opens and closes the sidebar from outside it, usually in the AppHeader leading slot. close hides it from inside.'
    ),
    apiRow(
      'label',
      'string',
      '"Menu" or "Close menu"',
      'Accessible name of the default icon. It is ignored when the trigger has its own content.'
    ),
    apiRow(
      'children / default slot',
      'Astro slot | ReactNode | child nodes',
      'menu icon',
      'Replaces the icon and its hidden label. The trigger then uses the default Button size instead of the icon size.'
    )
  ],
  SiteFooter: [
    apiRow(
      'brand',
      'Astro slot | ReactNode | data-slot="site-footer-brand"',
      '-',
      'Logo lockup and a short description shown before the navigation groups.'
    ),
    apiRow(
      'children / default slot',
      'navigation groups',
      '-',
      'One SiteFooterGroup per group, or an element with data-slot="site-footer-group" holding a heading followed by a list of links. The groups render inside a nav landmark.'
    ),
    apiRow(
      'colophon',
      'Astro slot | ReactNode | data-slot="site-footer-colophon"',
      '-',
      'The copyright and credit line, such as "© 2026 Acme. Built with Lumen." It opens the bottom row, before the legal links.'
    ),
    apiRow(
      'legal',
      'Astro slot | ReactNode | data-slot="site-footer-legal"',
      '-',
      'Legal links and notices at the end of the bottom row.'
    ),
    apiRow('navLabel', 'string', '"Footer"', 'Names the footer navigation landmark. Elements use nav-label.'),
    apiRow(
      'role (Elements)',
      '"contentinfo" | none',
      'contentinfo outside sectioning content',
      'Like a native footer, lumen-site-footer is a contentinfo landmark only when it is not inside article, aside, main, nav, or section. An authored role wins.'
    )
  ],
  SiteFooterGroup: [
    apiRow(
      'title',
      'string | ReactNode',
      'required',
      'The group heading, such as Product. Elements use the heading attribute.'
    ),
    apiRow(
      'links',
      'readonly { href: string; label: string }[]',
      '-',
      'Renders each link as a list item in place of the children. Blank labels and unsafe URLs are left out.'
    ),
    apiRow(
      'children / default slot',
      'li elements',
      '-',
      'List items for links that need more than an href and a label. Elements also wraps bare links in list items.'
    ),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '2',
      'Chooses the heading element. Values outside 1 to 6 are clamped. Elements use heading-level.'
    )
  ],
  SiteHeader: [
    apiRow(
      'items',
      'LumenSiteHeaderItem[]',
      '[]',
      'Pass links or groups with a label and children. Elements takes JSON. Groups open as native disclosures.'
    ),
    apiRow(
      'currentPath',
      'string',
      'Astro.url.pathname in Astro',
      'Marks local links in items with aria-current. Query, hash and trailing slash are ignored. Use current-path in Elements.'
    ),
    apiRow(
      'collapsed',
      'Astro slot | ReactNode | data-slot="site-header-collapsed"',
      '-',
      'Replaces the navigation on narrow screens. Actions remain available.'
    ),
    apiRow(
      'brand',
      'Astro slot | ReactNode | data-slot="site-header-brand"',
      '-',
      'Logo lockup, usually a link to the home page.'
    ),
    apiRow(
      'children / default slot',
      'links',
      '-',
      'Primary navigation links, rendered inside a nav landmark. Mark the current page with aria-current="page".'
    ),
    apiRow(
      'actions',
      'Astro slot | ReactNode | data-slot="site-header-actions"',
      '-',
      'Theme toggle, repository link, or call to action. Collapses with the navigation.'
    ),
    apiRow(
      'collapse',
      '"panel" | "sheet"',
      '"panel"',
      'How the navigation and actions collapse below 40rem. panel opens them inline below the brand; sheet opens them in an off-canvas native popover from the inline-end edge, which the toggle opens even before script loads. Without popover support a sheet header keeps its navigation inline.'
    ),
    apiRow('navLabel', 'string', '"Main"', 'Names the primary navigation landmark. Elements use nav-label.'),
    apiRow('menuLabel', 'string', '"Menu"', 'Names the menu toggle shown on narrow widths. Elements use menu-label.'),
    apiRow(
      'closeLabel',
      'string',
      '"Close menu"',
      'Names the close button at the top of the open sheet. Used with collapse="sheet". Elements use close-label.'
    ),
    apiRow(
      'sticky',
      'boolean',
      'true',
      'Pins the header to the top of the viewport. Once the page scrolls past 8px every header gets data-scrolled, which adds a border; a sticky header also shrinks.'
    ),
    apiRow(
      'hideOnScroll',
      'boolean',
      'false',
      'Slides a sticky header out of view while the page scrolls down past it and back on any scroll up, with the motion move spring. It stays in view while it holds focus or its menu is open. Elements use hide-on-scroll.'
    ),
    apiRow(
      'role (Elements)',
      '"banner" | none',
      'banner outside sectioning content',
      'Like a native header, lumen-site-header is a banner landmark only when it is not inside article, aside, main, nav, or section. An authored role wins.'
    ),
    apiRow(
      'data-state',
      '"open" | "closed"',
      '-',
      'Set by the script on the root to reflect the collapsed menu or sheet. Without script a panel header keeps the toggle hidden and wraps the navigation below the brand, and a sheet header still opens from its toggle.'
    ),
    apiRow(
      '--ui-site-header-sheet-width',
      'CSS length',
      '20rem',
      'Widest the sheet grows; it always leaves 3rem of the page visible beside it.'
    )
  ],
  Slider: [apiRow('type', 'HTML input type', '"range"', 'Sets the native input type.')],
  Skeleton: [
    apiRow(
      'shape',
      '"rectangle" | "text" | "circle"',
      '"rectangle"',
      'Text lines default to 0.75rem high; circles stay square from one width or height.'
    ),
    apiRow(
      'width, height',
      'number | CSS length',
      '-',
      'Numbers are pixels. Strings accept lengths, percentages, and calc() or var() expressions; heights below the 1rem default are allowed.'
    ),
    apiRow(
      'pattern',
      '"solid" | "dots"',
      'Theme',
      'Defaults to dots in the Dots theme and solid elsewhere. An explicit pattern overrides the theme while content loads.'
    ),
    apiRow(
      'animation',
      '"shimmer" | "pulse" | "none"',
      '"shimmer"',
      'Pulse fades instead of sweeping; none is static. Reduced motion stops either animation.'
    ),
    apiRow(
      'loaded',
      'boolean',
      '-',
      'Set when the Skeleton wraps the real content. false hides the content and sizes the placeholder from it; true fades the placeholder out as the content fades in, and drops the placeholder semantics. Leave it unset for a plain placeholder. Elements use the loaded attribute, with loaded="false" while loading.'
    ),
    apiRow(
      'aria-label, aria-labelledby',
      'string',
      '-',
      'Makes the placeholder accessible and changes the default role to status.'
    ),
    apiRow(
      'aria-hidden',
      'ARIA boolean string',
      'true unless labelled',
      'Overrides whether the loading placeholder is exposed to assistive technology.'
    ),
    apiRow('role', 'ARIA role', '"status" when labelled', 'Overrides the generated status role.')
  ],
  SkipLink: [
    apiRow(
      'href',
      'fragment URL',
      'required',
      'Points to the content ID that receives focus. Give a non-interactive target tabindex="-1" so it can receive native fragment focus.'
    ),
    apiRow(
      '--ui-skip-link-color',
      'CSS color',
      'canvas color',
      'Changes the text color. Pick one that contrasts with the ink background in light and dark. Global link rules cannot override it unless the link has a class of its own.'
    )
  ],
  InstallCommand: [
    apiRow(
      'managers',
      'boolean',
      'false',
      'Show pnpm, npm, yarn and bun. Pass package names or arguments as command. Each switch updates the command and copy action across the page.'
    ),
    apiRow(
      'operation',
      '"add" | "dev" | "exec"',
      '"add"',
      'Choose the manager command for a dependency, a development dependency or a package runner.'
    ),
    apiRow(
      'command',
      'string',
      'required',
      'The exact text shown and copied, or the arguments when managers is enabled. An empty command shows no copy button. Elements also reads the authored text when command is omitted.'
    ),
    apiRow(
      'prompt',
      'string',
      '"$"',
      'Decorative prompt before the command. It is hidden from assistive technology, cannot be selected, and is never copied. Pass "" to omit it.'
    ),
    apiRow(
      'label',
      'string',
      '"Install command"',
      'Names the group and its keyboard-scrollable command region. Empty or whitespace values use the default. The copy button becomes "Copy {label}" unless copyLabel is set.'
    ),
    apiRow(
      'copyLabel, copiedLabel, errorLabel',
      'string',
      'localized defaults',
      'Sets the copy button name and its success and failure feedback. Elements uses copy-label, copied-label, and error-label.'
    )
  ],
  Terminal: [
    apiRow(
      'lines',
      'Array<{ kind?: "command" | "output" | "comment"; text: string; tone?: "default" | "muted" | "success" | "warning" | "danger" | "brand" }>',
      '[]',
      'Lines to render. kind defaults to command. Omit it to pass custom content as children. Elements reads a JSON lines attribute.'
    ),
    apiRow(
      'prompt',
      'string',
      '"$"',
      'Decorative prompt before command lines. It is hidden from assistive technology, cannot be selected, and is never copied.'
    ),
    apiRow(
      'title',
      'string',
      '-',
      'Window title, rendered as the figure caption. Elements uses terminal-title because the global title attribute adds a tooltip.'
    ),
    apiRow('copy', 'boolean', 'false', 'Adds a CopyButton that copies only the command lines, joined by newlines.'),
    apiRow(
      'copyValue',
      'string',
      '-',
      'Text to copy in children mode, or to override the joined command lines. Elements uses copy-value.'
    ),
    apiRow(
      'label',
      'string',
      'title, then "Terminal"',
      'Names the scrollable terminal body region. Empty or whitespace values use the fallback.'
    ),
    apiRow(
      'copyLabel, copiedLabel, errorLabel',
      'string',
      'localized defaults',
      'Sets the copy button name and its success and failure feedback.'
    )
  ],
  SwipeCard: [
    apiRow(
      'startAction, endAction',
      '{ label: string; tone?: "neutral" | "brand" | "success" | "warning" | "danger"; announcement?: string }',
      '{ label: "Skip" }, { label: "Save" }',
      'The two choices; pass localized labels. start is chosen by swiping toward the inline start (left in LTR); end by swiping toward the inline end. label names the button and the cue; announcement is read after the commit and defaults to label. Elements use start-label, start-tone, start-announcement and the end-* equivalents.'
    ),
    apiRow('children / default slot', 'card content', '-', 'The content of the draggable card.'),
    apiRow('label', 'string', '-', 'Names the card group.'),
    apiRow(
      'hint',
      'string',
      'gesture and keyboard hint',
      'Visually hidden description of the swipe, arrow keys, and buttons, attached to the card.'
    ),
    apiRow(
      'onSwipe / ui:swipe',
      '(direction: "start" | "end") => void | CustomEvent<{ direction; source }>',
      '-',
      'Fires once per commit from a swipe, arrow key, or button. Astro and Elements dispatch a bubbling ui:swipe event; React calls onSwipe. The card then stays dismissed: it becomes inert, leaving the tab order and the accessibility tree, and its action buttons get aria-disabled="true" while staying focusable. Move focus in the handler to the next card (or a heading or summary when none remain). In React, render the next item with a new key so it mounts fresh, then focus its card part from an effect; in Astro and Elements, replace the markup or call reset() on the element, which makes the card reachable again.'
    ),
    apiRow(
      'data-state',
      '"idle" | "dragging" | "swiped"',
      '-',
      'Set by the script on the root. A drag commits past 35% of the card width or on a quick flick, otherwise it springs back. Reduced motion commits without the fly-out.'
    )
  ],
  StatusDot: [
    apiRow(
      'tone',
      '"current" | "neutral" | "brand" | "success" | "warning" | "danger"',
      '"current"',
      'Sets the dot color. current follows the surrounding text, and inside a Badge it matches the badge variant.'
    ),
    apiRow(
      'pulse',
      'boolean',
      'false',
      'Adds a soft animated ring for live state. The ring is not drawn when the user prefers reduced motion.'
    ),
    apiRow(
      'label',
      'string',
      '-',
      'Names the dot with role="img". Without it, or when it is empty, the dot is hidden from assistive technology, so keep the status in nearby text. Elements keeps an authored aria-label or aria-labelledby.'
    )
  ],
  Spinner: [
    apiRow(
      'aria-label, aria-labelledby',
      'string',
      '-',
      'Makes the spinner accessible and changes the default role to status.'
    ),
    apiRow(
      'aria-hidden',
      'ARIA boolean string',
      'true unless labelled',
      'Overrides whether the loading indicator is exposed to assistive technology.'
    ),
    apiRow('role', 'ARIA role', '"status" when labelled', 'Overrides the generated status role.')
  ],
  ToastViewport: [
    apiRow(
      'aria-live',
      '"off" | "polite" | "assertive"',
      '"off"',
      'Each toast owns its announcement; override only when the application owns viewport announcements.'
    ),
    apiRow(
      'placement',
      '"bottom-center" | "bottom-left" | "bottom-right" | "top-center" | "top-left" | "top-right"',
      '"bottom-right"',
      'Positions the notification viewport.'
    ),
    apiRow('maxCount', 'number', '3', 'Limits the number of simultaneously visible runtime toasts.')
  ],
  Sparkline: [
    apiRow('values', 'number[]', 'required', 'Provides ordered values for the compact trend.'),
    apiRow(
      'label',
      'string',
      'required',
      'Communicates the trend in text because the SVG is intentionally decorative.'
    ),
    apiRow('area', 'boolean', 'false', 'Adds a subtle tokenized fill below the line.'),
    apiRow('showEndpoint', 'boolean', 'true', 'Marks the latest value with a color-independent endpoint.'),
    apiRow('tone', 'LumenChartTone', '"series-1"', 'Selects a categorical or explicitly semantic chart tone.')
  ],
  SpeedDial: [
    apiRow(
      'actions',
      'Array<{ icon?, label, value? }>',
      '[]',
      'Creates labelled menu actions and renders optional Lumen icons.'
    ),
    apiRow('defaultOpen', 'boolean', 'false', 'Sets the initial expanded state.'),
    apiRow('direction', '"up" | "down" | "left" | "right"', '"up"', 'Controls the direction in which actions expand.'),
    apiRow('label', 'string', '"Actions"', 'Names both the trigger and its action menu for assistive technology.'),
    apiRow(
      'UIPrimitives',
      'Astro runtime',
      'required for Astro',
      'Enables dismissal and trigger and menu keyboard navigation. React and the registered lumen-speed-dial custom element handle these interactions directly.'
    )
  ],
  Switch: [
    apiRow('checked, defaultChecked', 'boolean', '-', 'Uses the native checkbox checked state.'),
    apiRow('role', 'ARIA role', '"switch"', 'Sets the switch role on the checkbox input.'),
    apiRow('type', '"checkbox"', '"checkbox"', 'Fixed by the component.'),
    apiRow(
      'dir',
      '"ltr" | "rtl"',
      'inherited',
      'Follows the surrounding text direction. In right-to-left layouts the thumb starts on the right and moves left when checked.'
    )
  ],
  Table: [
    apiRow(
      'layout',
      '"scroll" | "records" | "condensed"',
      '"scroll"',
      'scroll keeps every column and scrolls sideways. records stacks rows into cards, and condensed keeps a table but hides secondary columns, both while the table itself is narrower than 48rem, whatever the viewport. Both read the table\'s width through a container query, so a table in a shrink-to-fit parent, such as inline-grid or width: max-content, needs a definite width. The stacked records display drops native table semantics, so a records Table restores them: it adds role="table", "rowgroup", "row", "columnheader", "rowheader" and "cell" where none is written, and copies each column header\'s text into body cells\' data-label, which the records CSS shows as the label (colspan and rowspan respected). React and Elements apply this on mount; Astro applies it through the UIPrimitives runtime. Hand-written roles, data-label values and ui-table__label spans are kept; data-label="" hides a cell\'s label. Dioxus Table still needs roles and label spans written by hand.'
    ),
    apiRow(
      'stickyHeader / sticky-header',
      'boolean',
      'false; true in a React or Dioxus DataTableView',
      'Keeps the header row visible while rows scroll inside the table. The table scrolls vertically once it reaches --ui-table-max-height, so the wrapper becomes a focusable region named "Table" unless you set role, tabindex, aria-label or aria-labelledby. On viewports 40rem wide or narrower (48rem for a records table), and in print, the cap is dropped and the page scrolls instead. A records table that stacks inside a narrow container on a wider screen keeps the cap, because a container cannot query its own width.'
    ),
    apiRow(
      '--ui-table-max-height',
      'CSS length',
      '32rem',
      'Caps the height of a stickyHeader table. Set it with style or a class on the Table.'
    ),
    apiRow(
      'stickyFirstColumn / sticky-first-column',
      'boolean',
      'false',
      'Keeps row identifiers visible during horizontal scrolling. Uses logical positioning for RTL and releases the column in very narrow containers, records layouts, and print. With stickyHeader, the corner header cell stays above both.'
    ),
    apiRow(
      'scrollCue / scroll-cue',
      'boolean | string',
      'false',
      'With the scroll and condensed layouts, shows "Scroll horizontally to compare" above the table while it overflows sideways, and makes the wrapper a focusable region named "Table" unless you name it. A string replaces the hint.'
    ),
    apiRow(
      'TableCell record',
      '"title" | "trailing" | "actions" | "meta" | "wide"',
      '-',
      'Astro and React. Renders a td, or a th with header, that writes the ui-table__cell--* class for its place in a stacked records card. Column headers keep only title; a row header (scope="row") takes every record slot.'
    ),
    apiRow(
      'TableCell header / secondary / numeric / label',
      'boolean / boolean / boolean / string',
      'false / false / false / -',
      'header renders a th with scope="col" unless you pass scope. secondary writes ui-table__cell--secondary, numeric writes data-numeric="true", and label writes the ui-table__label span for records pages without the runtime.'
    ),
    apiRow(
      'ui-table__cell--title, --trailing, --actions, --meta, --wide',
      'class on th or td',
      '-',
      'What TableCell record writes; Elements and Dioxus write it on native cells. Places a column in a stacked records card. title names the record on the first line; without one, a row header is the title. trailing ends that line with an emphasized value, actions holds row controls at its end, meta becomes a muted full-width line under it, and wide takes a full line with its label. Title, trailing, actions and meta cells show no label. In a wide table, title cells read in ink and actions hug the row end.'
    ),
    apiRow(
      'ui-table__cell--secondary, ui-table__narrow',
      'class on th and td; class in a cell',
      '-',
      'Mark every cell of a column secondary to hide it while a records or condensed table is narrow. Repeat its value in the title cell inside <span class="ui-table__meta ui-table__narrow">, which only shows while narrow, so the value stays readable.'
    ),
    apiRow(
      'ui-table__meta',
      'class on an element in a cell',
      '-',
      'A muted second line, such as an email address under a name. Child spans read as one list with a dot between them.'
    ),
    apiRow(
      'ui-table__row-link',
      'class on the a in the title cell',
      '-',
      'Makes the whole row open the link, while buttons, inputs and other links in the row stay clickable. Use one row link per row and give it the record name as its text. With stickyFirstColumn the pinned cell contains the link, so only the title cell opens it.'
    ),
    apiRow(
      'data-numeric="true"',
      'th and td attribute',
      '-',
      "End-aligns a numeric column's header and cells with tabular figures. Set it on the th and every td of the column."
    ),
    apiRow(
      'aria-sort',
      '"ascending" | "descending" on a th',
      '-',
      'Shows an arrow beside the header text of the column you sorted. The application sorts the rows; DataTable sorts for you.'
    ),
    apiRow(
      'ui-table__empty, ui-table__skeleton-row, aria-busy',
      'classes and wrapper attribute',
      '-',
      'Loading and empty rows for an authored table: aria-busy="true" on the wrapper dims rows already shown, rows of class ui-table__skeleton-row in a tbody with aria-hidden="true" hold a text Skeleton per cell, and one cell of class ui-table__empty with a colspan of the column count holds the empty message. DataTable renders both from loading and empty props.'
    ),
    apiRow(
      'children',
      'caption, thead, tbody, and tfoot',
      'required',
      'Native table structure inside the styled wrapper. The caption reads as a muted note under the rows, and tfoot rows read as totals under a full divider. Header cells sit on a subtle tint.'
    )
  ],
  Tabs: [
    apiRow('liquid', 'boolean', 'false', 'Stretches the selection marker between tabs. Includes the indicator.'),
    apiRow(
      'indicator',
      'boolean',
      'false',
      'Adds a decorative moving marker to the selected tab. System and local reduced motion keep selection immediate.'
    ),
    apiRow('[role="tablist"]', 'child container', 'required', 'Groups the tab controls.'),
    apiRow(
      '[role="tab"]',
      'child control',
      'required',
      'Pairs with a panel by data-value or source order; the Astro runtime generates stable ARIA relationships.'
    ),
    apiRow(
      '[role="tabpanel"]',
      'child panel',
      'required',
      'Pairs with a tab by data-value or source order and hides when inactive.'
    ),
    apiRow('initialValue', 'string', '-', 'Astro: selects the matching data-value before interaction.'),
    apiRow('storageKey', 'string', '-', 'Astro: persists selection and synchronizes tab groups that share this key.'),
    apiRow(
      'ui:tabs-change',
      'CustomEvent<LumenTabsChangeDetail>',
      '-',
      'Astro and Elements: reports the selected value; narrow horizontal lists keep the active trigger visible.'
    )
  ],
  TagGroup: [
    apiRow('data-ui-tag', 'boolean attribute', '-', 'Marks each tag item for group behavior.'),
    apiRow(
      'data-ui-tag-remove',
      'boolean attribute',
      '-',
      'Marks a labelled child control that removes its closest tag and emits ui:tag-remove.'
    )
  ],
  Textarea: [apiRow('rows', 'number', '4', 'Sets the visible text rows.')],
  ThemeBuilder: [
    apiRow(
      'data-ui-theme-target',
      'CSS selector',
      'documentElement',
      'Selects the element that receives generated theme variables.'
    ),
    apiRow('data-ui-theme-brand-hue', 'range or number input', '-', 'Controls the generated brand hue.'),
    apiRow(
      'data-ui-theme-export',
      'button attribute',
      '-',
      'Exports the current theme in the selected CSS, Figma, or design-token format.'
    )
  ],
  ThemeToggle: [
    apiRow(
      'storageKey',
      'string',
      '"lumen-theme"',
      'Sets the local-storage key for the saved theme. On load, a saved theme is put back on the document; nothing else is written.'
    ),
    apiRow(
      'lightTheme, darkTheme',
      'string',
      '"light", "dark"',
      'Sets the data-theme values toggled on the document element. Any theme ending in -dark counts as dark, so it switches to lightTheme.'
    ),
    apiRow(
      'controlled',
      'boolean',
      'false',
      'Disables automatic theme changes when the host application owns theme state.'
    ),
    apiRow(
      'transition',
      '"circle" | "dots" | "none"',
      '"circle"',
      'Moves the page to the new theme: circle shrinks the old page color toward the button, dots spreads the new theme from it as a halftone, and none switches at once. In React, pass it to useThemeToggle.'
    )
  ],
  Toast: [
    apiRow(
      'announce',
      '"off" | "polite" | "assertive"',
      'variant default',
      'Use off when another status region announces the result. Explicit aria-live and role override static toast defaults; runtime updates preserve an explicit mode.'
    ),
    apiRow('variant', '"default" | "destructive" | "success" | "warning"', '"default"', 'Controls the toast tone.'),
    apiRow(
      'placement',
      '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
      '"bottom-right"',
      'Positions the notification viewport used for programmatic toasts.'
    ),
    apiRow('max', 'number', '5', 'Limits the number of runtime toasts kept in the notification viewport.'),
    apiRow(
      'window.LumenToast.create(detail)',
      'function',
      '-',
      'Creates a runtime toast and returns its id. Also available through document ui:toast.'
    ),
    apiRow(
      'window.LumenToast.update(id, detail)',
      'function',
      '-',
      'Updates the title, description, variant, announcement mode, action, or duration for a runtime toast.'
    ),
    apiRow(
      'window.LumenToast.dismiss(id?)',
      'function',
      '-',
      'Dismisses one runtime toast, or all runtime toasts when id is omitted.'
    )
  ],
  Tooltip: [
    disclosureTriggerApiRow,
    apiRow(
      '[role="tooltip"]',
      'child panel',
      'required',
      'Provides the non-interactive explanation linked to the trigger with aria-describedby.'
    )
  ],
  TimeField: [apiRow('type', 'HTML input type', '"time"', 'Sets the native input type.')],
  Toggle: [
    apiRow(
      'controlled',
      'boolean',
      'false',
      'Disables automatic state changes while retaining the cancelable ui:toggle-intent event. React still calls onPressedChange when an uncanceled request is made.'
    ),
    apiRow(
      'pressed',
      'boolean',
      'false',
      'Sets the initial pressed state in Astro and Elements. In React this is controlled state: pair it with onPressedChange to accept updates.'
    ),
    apiRow(
      'defaultPressed',
      'boolean',
      'false',
      'Initial uncontrolled React state; pointer, Enter, and Space activation update it automatically.',
      ['react']
    ),
    apiRow(
      'onPressedChange',
      '(pressed: boolean) => void',
      '-',
      'Receives the requested state after ui:toggle-intent unless the click or intent was canceled.',
      ['react']
    ),
    apiRow('type', '"button" | "submit" | "reset"', '"button"', 'Sets the native button type.')
  ],
  ToggleGroup: [
    apiRow(
      'data-ui-toggle-group',
      'boolean attribute',
      '-',
      'Marks the container for roving focus management by the UIPrimitives runtime.'
    )
  ],
  Tree: [
    apiRow('role', 'ARIA role', '"tree"', 'Generated tree role for the root element.'),
    apiRow(
      'aria-expanded, aria-level',
      'ARIA attributes',
      '-',
      'Use on child items to indicate nested tree structure.'
    ),
    apiRow(
      'role="group"',
      'ARIA role',
      '-',
      'Wraps the children of a branch, placed right after its treeitem or as its direct child. The group stays hidden while the branch has aria-expanded="false", including in server-rendered markup. The Astro runtime toggles aria-expanded on click and from the keyboard, follows changes made by application code, and skips hidden items; React, Elements and Dioxus markup leave the toggle to your app.'
    )
  ],
  TreeGrid: [
    apiRow('role', 'ARIA role', '"treegrid"', 'Generated treegrid role for the root element.'),
    apiRow(
      'aria-expanded, aria-level',
      'ARIA attributes',
      '-',
      'Set on rows to describe the hierarchy. A row belongs to the nearest earlier row with a lower aria-level, so the Astro runtime hides the rows under a row with aria-expanded="false" and shows them again when it expands, from the keyboard or from application code.'
    ),
    apiRow(
      'data-ui-tree-grid-collapsed',
      'boolean attribute',
      '-',
      'Marks a row the runtime hid under a collapsed row. Render rows under a collapsed row with this attribute and hidden so they start closed without a flash; rows hidden without it stay hidden.'
    ),
    apiRow(
      'role="row", role="gridcell"',
      'ARIA roles',
      '-',
      'Use on children to build out the hierarchical grid rows and cells.'
    ),
    apiRow(
      'CSS variables',
      '--ui-tree-grid-columns / --ui-tree-grid-indent',
      'wider first column, 1rem',
      'Set explicit grid-template-columns for every row, and the inline indent added per aria-level. Rows with aria-expanded show a rotating chevron.'
    )
  ],
  Typography: [
    apiRow(
      'children',
      'semantic HTML',
      'required',
      'Styles descendant headings, paragraphs, lists, blockquotes, and links without changing their HTML semantics.'
    ),
    apiRow(
      'variant',
      '"display" | "headline" | "title" | "title-sm" | "lead" | "body" | "body-md" | "body-sm" | "label" | "caption" | "micro"',
      'none',
      'Applies one type role. Heading roles use the theme heading face, weight, and tracking; a single heading or paragraph inside takes the role and drops its margin.'
    )
  ],
  VirtualList: [
    apiRow(
      'mode',
      '"mounted" | "data"',
      '"mounted"',
      'Astro/Elements: initialize an empty data-mode root for the Core collection controller.'
    ),
    apiRow(
      'items',
      'readonly T[]',
      '-',
      'React: enable data rendering with immutable records; do not supply children.',
      ['react']
    ),
    apiRow(
      'getKey',
      '(item: T, index: number) => string | number',
      '-',
      'React data mode: stable unique item identity.',
      ['react']
    ),
    apiRow(
      'renderItem',
      '(item: T, index: number) => ReactNode',
      '-',
      'React data mode: render only the visible window and focused neighbors.',
      ['react']
    ),
    apiRow(
      'itemSize',
      'number | string',
      '-',
      'Fixed row height in pixels (default 44). Default mode retains mounted rows; data mode mounts a bounded window.'
    ),
    apiRow(
      'overscan',
      'number | string',
      '-',
      'Extra rows displayed on each side (default 4). Focused rows and neighbors remain available.'
    )
  ],
  Particles: [apiRow('density', '"low" | "medium" | "high"', '"medium"', 'Controls the density of the particles.')],
  DotField: [
    apiRow(
      'children / default slot',
      'content',
      '-',
      'Content the lattice wraps, such as a hero heading and its actions.'
    ),
    apiRow(
      'backdrop',
      'boolean',
      'false',
      'Fills the parent and stays behind its content, for a section you already have. The parent becomes the positioning context automatically.'
    ),
    apiRow(
      'calm',
      'boolean',
      'true',
      'Keeps dots away from text, pictures and controls so content stays readable. Turn it off only when nothing needs reading. Elements uses calm="false".'
    ),
    apiRow(
      'interactive',
      'boolean',
      'true',
      'Lets the pointer push dots apart and lets a press on an empty spot send a ripple. Elements uses interactive="false".'
    ),
    apiRow(
      'pattern',
      '"lattice" | "knot" | "orbit" | "wave"',
      '"lattice"',
      'Use a knot or a ring in a square area, or a wave across a wide section. Without JavaScript every pattern shows the CSS lattice.'
    ),
    apiRow(
      'speed',
      'number',
      '1',
      'Multiplies the ambient animation speed, clamped between 0.25 and 2. Reduced motion always wins.'
    ),
    apiRow('density', '"low" | "medium" | "high"', '"medium"', 'Sets the distance between dots.'),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotSurface: [
    apiRow(
      'children / default slot',
      'content',
      'required',
      'The finished content. It keeps its size while pending, stays out of the accessibility tree and tab order until it is ready, and gives the dots their colors.'
    ),
    apiRow(
      'status',
      '"pending" | "ready" | "error"',
      '"pending"',
      'pending scatters the surface into dots, ready settles them into the content, and error settles them in the danger color. In Astro, set data-status on the root to change it later.'
    ),
    apiRow(
      'label',
      'string',
      '-',
      'Announces the current status, such as "Adding your card". Change it with the status. In Astro, update the text of [data-slot="dot-surface-status"].'
    ),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotVeil: [
    apiRow(
      'children / default slot',
      'content',
      'required',
      'The spoiler, code or answer to cover. The dots follow its text and pictures. It stays in the page source, so the veil hides it from view and does not protect it.'
    ),
    apiRow(
      'label',
      'string',
      'required',
      'Names what the veil covers, such as "the ending". The button then reads "Show the ending" or "Hide the ending".'
    ),
    apiRow(
      'labels',
      'Partial<LumenDotVeilLabels>',
      '"Show {label}", "Hide {label}"',
      'Replaces the show and hide text of the button. {label} stands for the label. Elements uses show-label and hide-label.'
    ),
    apiRow(
      'open',
      'boolean',
      'false',
      'Shows the content. In Astro it is the starting state. In React it controls the veil. In Elements the attribute and property follow the button.'
    ),
    apiRow('defaultOpen', 'boolean', 'false', 'Shows the content from the start when open is not set.', ['react']),
    apiRow(
      'onOpenChange',
      '(open: boolean) => void',
      '-',
      'Runs when the button, or a press on the dots, asks for a change. Update open from it. Astro and Elements emit ui:dot-veil-change.',
      ['react']
    ),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"neutral"', 'Chooses the theme color the dots use.')
  ],
  DotStatus: [
    apiRow(
      'status',
      '"pending" | "success" | "error"',
      '"pending"',
      'Runs the loading pattern, or draws a check or a cross. In Astro, set data-status on the root to change it later.'
    ),
    apiRow(
      'label',
      'string',
      '-',
      'Announces the status. Leave it out when nearby text, such as a button label, already says it.'
    ),
    apiRow('pattern', '"ripple" | "orbit" | "scan"', '"ripple"', 'Chooses how the dots move while pending.'),
    apiRow(
      'size',
      '"sm" | "md" | "lg"',
      '"md"',
      'sm draws a 5 × 5 grid for buttons and table rows; md and lg draw 9 × 9.'
    ),
    apiRow(
      'tone',
      '"semantic" | "inherit"',
      '"semantic"',
      'semantic uses the brand, success and danger colors; inherit uses the text color, for buttons and colored surfaces.'
    )
  ],
  DotBorder: [
    apiRow('children / default slot', 'content', '-', 'Wrap a single action. Its normal focus ring stays visible.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotBurst: [
    apiRow(
      'children / default slot',
      'content',
      '-',
      'Wrap an action for immediate feedback. For async work, use DotStatus to report the outcome.'
    ),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotConstellation: [
    apiRow(
      'children / default slot',
      'content',
      '-',
      'Pass named buttons or links with data-dot-group. Filter with hidden and keep the labels as a list fallback.'
    ),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotDrawing: [
    apiRow('label', 'string', 'required', 'Name the drawing area and provide keyboard instructions.'),
    apiRow(
      'value',
      'string',
      'empty',
      'Pairs of base-36 column and row digits. Listen for ui:dot-drawing-change for the new value and SVG path.'
    ),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotScroll: [
    apiRow('paths', 'string', 'required', 'SVG outlines in a 100 by 100 view box, separated by a vertical bar.'),
    apiRow('progress', 'number', 'automatic', 'Set a position from 0 to 1, or omit it to follow the viewport.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotCounter: [
    apiRow('value', 'number', 'required', 'Number to display.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotDissolve: [apiRow('phase', 'string', 'none', 'Change the key to replay the effect.')],
  DotMagnet: [
    apiRow('text', 'string', 'required', 'Short text to draw.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotPageTransition: [
    apiRow('text', 'string', 'required', 'Short text to draw.'),
    apiRow('from', 'string', 'none', 'Title shown before the new word assembles.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotPoster: [
    apiRow('seed', 'string', 'required', 'Stable key for the composition.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotReadingProgress: [
    apiRow('target', 'string', 'document', 'ID of the article to track.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotReveal: [apiRow('phase', 'string', 'none', 'Change the key to replay the effect.')],
  DotScramble: [
    apiRow('text', 'string', 'required', 'Short text to draw.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotTicker: [
    apiRow('text', 'string', 'required', 'Short text to draw.'),
    apiRow('speed', 'number', '1', 'Motion multiplier from 0.25 to 2.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotTypography: [
    apiRow('text', 'string', 'required', 'Short text to draw.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotScene: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotSequence: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotGeometry: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotAudio: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotPhysics: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotIllustration: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotGradient: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  DotSignature: [apiRow('config', 'string', 'optional', 'JSON scene or project settings.')],
  AnimationTimeline: [apiRow('children / default slot', 'content', 'required', 'Controls to display in the editor.')],
  KeyframeEditor: [apiRow('children / default slot', 'content', 'required', 'Controls to display in the editor.')],
  GradientEditor: [apiRow('children / default slot', 'content', 'required', 'Controls to display in the editor.')],
  CanvasToolbar: [apiRow('children / default slot', 'content', 'required', 'Controls to display in the editor.')],
  PresetGallery: [apiRow('children / default slot', 'content', 'required', 'Controls to display in the editor.')],
  DotSpectrum: [
    apiRow('speed', 'number', '1', 'Motion multiplier, from 0.25 to 2.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotTrail: [
    apiRow('path', 'string', 'required', 'SVG path in a 100 by 100 view box.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotTransition: [
    apiRow('liquid', 'boolean', 'false', 'Reveals changed content with a flowing edge instead of a dot pattern.'),
    apiRow(
      'children / default slot',
      'content',
      '-',
      'Keep the wrapper mounted while changing its children. Use MotionGroup for list reordering.'
    ),
    apiRow(
      'phase',
      'string',
      'unset',
      'Change this key to reveal the current content. Text and child changes also trigger a reveal.'
    )
  ],
  DotCursor: [
    apiRow('children / default slot', 'content', '-', 'The region in which the trail appears.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotMorph: [
    apiRow('label', 'string', 'required', 'Accessible name of the current mark.'),
    apiRow(
      'path',
      'string',
      'required',
      'Filled SVG path data. Change it in place to move the dots into another icon or logo.'
    ),
    apiRow('viewBox', 'string', '0 0 24 24', 'The coordinate system of the path. Elements uses view-box.'),
    apiRow('count', 'number', '640', 'Dot count from 40 to 5,000.'),
    apiRow('interactive', 'boolean', 'true', 'Lets a pointer push the dots apart.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotText: [
    apiRow('text', 'string', 'required', 'A short word or number, kept as real text.'),
    apiRow('reveal', 'sweep | rise', 'sweep', 'Reveal dots from left to right or from the baseline up.'),
    apiRow('count', 'number', 'from the size', 'Exact dot count from 40 to 5,000.'),
    apiRow('interactive', 'boolean', 'true', 'Lets a pointer push the dots apart.'),
    apiRow('tone', 'brand | accent | neutral', 'brand', 'Theme color of the dots.')
  ],
  DotShape: [
    apiRow(
      'text',
      'string',
      '-',
      'Short text or a number to draw. It stays real text for assistive technology, and its font and size set the shape.'
    ),
    apiRow(
      'children / default slot',
      'one inline svg',
      '-',
      'A mark to draw when text is unset. Filled paths work best; size the root to set the size.'
    ),
    apiRow('label', 'string', '-', 'Names the shape as an image. An svg needs it unless it is decorative.'),
    apiRow(
      'count',
      'number',
      'from the size',
      'Draws an exact number of dots, from 40 to 5,000, for example one per member.'
    ),
    apiRow(
      'interactive',
      'boolean',
      'true',
      'Lets the pointer push the dots apart. Elements uses interactive="false".'
    ),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotImage: [
    apiRow('src', 'string', 'required', 'Address of the picture.'),
    apiRow(
      'alt',
      'string',
      'required',
      'Describes the picture. Use an empty string when it is decoration. The img stays in the page for screen readers and for browsers without JavaScript.'
    ),
    apiRow(
      'variant',
      '"photo" | "dots" | "theme"',
      '"photo"',
      'photo settles into the picture itself, dots stays a halftone in its colors, and theme a halftone in one theme color.'
    ),
    apiRow(
      'width / height',
      'number | string',
      '-',
      'Size of the file in pixels. Pass both so the page keeps its place while the picture loads.'
    ),
    apiRow(
      'crossorigin / crossOrigin',
      '"anonymous" | "use-credentials"',
      '-',
      'Needed for a picture from another origin, which must also allow it with CORS. Without it, the plain picture shows.'
    ),
    apiRow(
      'srcset, sizes, loading, decoding, fetchpriority',
      'img attributes',
      'loading="lazy", decoding="async"',
      'Passed to the img. React uses srcSet and fetchPriority.'
    ),
    apiRow(
      'interactive',
      'boolean',
      'true',
      'Pulls the dots apart around the pointer. Elements uses interactive="false".'
    ),
    apiRow(
      '--ui-dot-image-radius',
      'CSS length',
      'the theme’s large radius',
      'Sets the corner radius of the picture and its dots.'
    ),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotProgress: [
    apiRow('value', 'number', '0', 'The amount that has arrived. Values outside 0 and max are clamped.'),
    apiRow('max', 'number', '100', 'The goal.'),
    apiRow(
      'pending',
      'number',
      '0',
      'An amount on its way. Its dots stay loose above the level, and it never counts toward value.'
    ),
    apiRow('label', 'string', '-', 'Names what is filling up, such as "Trip savings".'),
    apiRow(
      'valueLabel',
      'string',
      'the percentage',
      'The spoken value, such as "€620 of €1,000, €80 on the way". Say the pending amount here. Elements uses value-label.'
    ),
    apiRow(
      'count',
      'number',
      'from the size',
      'Draws an exact number of dots, from 40 to 5,000, for example one for each seat.'
    ),
    apiRow('children / default slot', 'one inline svg', 'a circle', 'The shape to fill. Filled paths work best.'),
    apiRow('--ui-dot-progress-size', 'CSS length', '18rem', 'Sets the largest width.'),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotGlobe: [
    apiRow(
      'routes',
      'readonly LumenDotGlobeRoute[]',
      'required',
      'Each route has from, to, and an optional id, label and status, "planned" or "done". A place is a WorldMap country id or { latitude, longitude, label }. Up to 300; routes with an unknown place are dropped. Elements accepts JSON or the routes property.'
    ),
    apiRow('label', 'string', 'required', 'Names the globe, such as "Flights this year".'),
    apiRow(
      'selected',
      'string',
      '-',
      'Id of the route to turn to. A route without an id gets one from its places, such as CO-JP. In Astro, set data-selected on the root to change it later.'
    ),
    apiRow(
      'interactive',
      'boolean',
      'true',
      'Lets people turn the globe by dragging or with the arrow keys. Elements uses interactive="false".'
    ),
    apiRow(
      'countryLabels',
      'Record<string, string>',
      'English names',
      'Country names by id, for other languages. Elements uses country-labels JSON.'
    ),
    apiRow(
      'labels',
      'Partial<LumenDotGlobeLabels>',
      'English labels',
      'Localizes list, route, labeled, planned, done and coordinates. Elements uses labels JSON.'
    ),
    apiRow('--ui-dot-globe-size', 'CSS length', '40rem', 'Sets the largest width.'),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotFlow: [
    apiRow(
      'from',
      'readonly LumenDotFlowItem[]',
      'required',
      'Amounts that come in. Each has a label and a value, and an optional valueLabel, status and id. Up to 24 on each side. Elements accepts JSON or the property.'
    ),
    apiRow(
      'to',
      'readonly LumenDotFlowItem[]',
      'required',
      'Amounts that go out. Give one status: "pending" to keep its stream loose until the money moves.'
    ),
    apiRow('label', 'string', 'required', 'Names the whole flow, such as "Budget for July".'),
    apiRow(
      'unit',
      'number',
      'from the total',
      'Value of one dot, such as 10 for one dot per €10. The stream has 3,000 dots at most.'
    ),
    apiRow(
      'interactive',
      'boolean',
      'true',
      'Makes each outgoing amount a button that follows its stream. Elements uses interactive="false".'
    ),
    apiRow(
      'fromLabel / toLabel / pendingLabel',
      'string',
      '"From" / "To" / "Pending"',
      'Names both lists and the text under a pending amount. Elements uses from-label, to-label and pending-label.'
    ),
    apiRow('--ui-dot-flow-height', 'CSS length', '26rem', 'Sets the smallest height.'),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  DotChart: [
    apiRow(
      'data',
      'readonly LumenDotChartItem[]',
      'required',
      'One dot for each item, up to 2,000. Give each item a label to explore dots by touch, pointer or keyboard. pending: true keeps a dot loose. Elements accepts JSON or the property.'
    ),
    apiRow('label', 'string', 'required', 'Names the chart, such as "Replies by city".'),
    apiRow(
      'groupBy',
      'string',
      '-',
      'Field that gathers the dots, largest group first. Change it and the same dots move to their new groups. In Astro, set data-group-by on the root. Elements uses group-by.'
    ),
    apiRow(
      'colorBy',
      'string',
      '-',
      'Field that picks each dot’s color and shape, with a legend. Six styles repeat after that. Elements uses color-by.'
    ),
    apiRow(
      'fields (Astro)',
      'readonly string[]',
      '[]',
      'Other fields a script on the page can set in data-group-by or data-color-by. Fields you don’t name never reach the page.'
    ),
    apiRow(
      'totalLabel / otherLabel / pendingLabel',
      'string',
      '"Total" / "Other" / "Pending"',
      'Names the single group, the items without the field and the loose dots in the legend.'
    ),
    apiRow('children / default slot', 'figcaption', '-', 'A caption or a source under the chart.'),
    apiRow('--ui-dot-chart-height', 'CSS length', '28rem', 'Sets the smallest height.'),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  VoiceRecorder: [
    apiRow('name', 'string', 'required', 'Field name for the WAV file in a multipart form.'),
    apiRow('label', 'string', 'required', 'Accessible name for the recording controls.'),
    apiRow(
      'maxSeconds',
      'number',
      '120',
      'Stops recording after this many seconds, up to 300. Elements uses max-seconds.'
    ),
    apiRow('disabled', 'boolean', 'false', 'Disables the recorder.'),
    apiRow(
      'fallback',
      'string',
      'English message',
      'Shown when recording is unavailable. Offer a text field alongside it.'
    ),
    apiRow(
      'labels',
      'Partial<LumenVoiceRecorderLabels>',
      'English labels',
      'Localizes controls and status messages. Elements takes a JSON object.'
    ),
    apiRow(
      'onRecordingChange',
      '(detail: LumenVoiceRecorderChangeDetail) => void',
      '-',
      'React callback with the file, duration in seconds and waveform peaks.',
      ['react']
    ),
    apiRow('--ui-voice-recorder-wave-height', 'CSS length', '4rem', 'Height of the recording and playback waveforms.')
  ],
  DotWave: [
    apiRow('src', 'string', 'required', 'Address of the sound.'),
    apiRow('label', 'string', 'required', 'Names the sound, such as "Rain in the old town".'),
    apiRow('duration', 'number', '-', 'Length in seconds, to show it before the sound has loaded.'),
    apiRow(
      'peaks',
      'readonly number[]',
      'measured in the browser',
      'Loudness from 0 to 1 along the sound. Without it, the browser downloads the whole sound to measure it, so pass it for long recordings. Elements uses JSON.'
    ),
    apiRow('preload', '"none" | "metadata" | "auto"', '"metadata"', 'Passed to the audio element.'),
    apiRow(
      'labels',
      'Partial<LumenDotWaveLabels>',
      'English labels',
      'Localizes play, pause, seek and position. Elements uses labels JSON.'
    ),
    apiRow(
      '--ui-dot-wave-height / --ui-dot-wave-button-size',
      'CSS length',
      '8rem / 3.5rem',
      'Sets the height of the wave and the size of the button.'
    ),
    apiRow('tone', '"brand" | "accent" | "neutral"', '"brand"', 'Chooses the theme color the dots use.')
  ],
  MotionToggle: [
    apiRow(
      'label',
      'string',
      '"Pause motion"',
      'Sets the accessible name. Keep it the same in both states, because aria-pressed carries the change.'
    ),
    apiRow(
      'storageKey',
      'string',
      '"lumen-motion"',
      'Sets the local-storage key for the saved pause. Give ThemeScript the same key as motionStorageKey to apply it before the first paint.'
    )
  ],
  AnimatedNumber: [
    apiRow(
      'value',
      'number',
      'required',
      'Sets the final value announced to assistive technology and displayed after the animation.'
    ),
    apiRow(
      'from',
      'number',
      '0',
      'Sets the visual starting value of the count. The odometer always rolls in from zero.'
    ),
    apiRow(
      'variant',
      '"count" | "odometer"',
      '"count"',
      'Count eases the number up from from. Odometer puts each digit on a reel that rolls a full turn into place the first time the number is seen, staggered by digit; separators, affixes, and non-ASCII digits stay plain text, the number stays one left-to-right run that never wraps, and the reels rest on the final value without JavaScript, with reduced motion, and in print.'
    ),
    apiRow('decimals', 'number', '0', 'Sets the number of displayed decimal places.'),
    apiRow('locale', 'string', 'browser locale', 'Formats the value with Intl.NumberFormat.'),
    apiRow(
      'grouping',
      'boolean',
      'true',
      'Groups thousands with the locale separator. Turn it off for years and identifiers, for example grouping={false} with value={2026}. Elements use grouping="false".'
    ),
    apiRow('prefix, suffix', 'string', '""', 'Adds stable text around the formatted number.'),
    apiRow(
      'duration',
      '"fast" | "standard" | "slow" | "entrance" | "scene"',
      '"slow", "scene" for the odometer',
      'Uses the shared Lumen motion duration. Entrance and scene suit editorial reveals.'
    )
  ],
  RevealGroup: [
    apiRow(
      'as',
      '"div" | "ol" | "section" | "ul"',
      '"div"',
      'Preserves list or section semantics without adding a wrapper.'
    ),
    apiRow(
      'animation',
      '"fade" | "slide-up" | "scale" | "curtain" | "rule"',
      '"slide-up"',
      'Sets the shared entrance treatment for direct children. Curtain uncovers each child from its bottom edge and settles its direct media; rule draws each child from the start edge.'
    ),
    apiRow(
      'distance',
      '"sm" | "md" | "lg"',
      '"md"',
      'Sets the travel of slide-up entrances: 0.75rem, 1.5rem, or 3rem.'
    ),
    apiRow('stagger', 'number', '80', 'Sets the delay in milliseconds between direct children.'),
    apiRow('delay', 'number', '0', 'Delays the first child in milliseconds.'),
    apiRow(
      'duration',
      '"fast" | "standard" | "slow" | "entrance" | "scene"',
      '"slow"',
      'Uses the shared Lumen motion duration. Entrance and scene suit editorial reveals.'
    ),
    apiRow('once', 'boolean', 'true', 'When false, children transition again when the group re-enters the viewport.'),
    apiRow('threshold', 'number', '0.15', 'Sets the visible intersection ratio that starts the reveal.')
  ],
  ScrollReveal: [
    apiRow(
      'as',
      '"article" | "div" | "section"',
      '"div"',
      'Preserves the semantic root without changing reveal behavior.'
    ),
    apiRow(
      'animation',
      '"fade" | "slide-up" | "scale" | "curtain" | "rule"',
      '"fade"',
      'Sets the reveal transition. UIPrimitives observes the element and reveals it as it enters the viewport. Curtain uncovers the content from its bottom edge while direct media settles; rule draws a divider from the start edge. Neither stays clipped once revealed.'
    ),
    apiRow(
      'distance',
      '"sm" | "md" | "lg"',
      '"md"',
      'Sets the travel of slide-up entrances: 0.75rem, 1.5rem, or 3rem.'
    ),
    apiRow('delay', 'number', '0', 'Delays the entrance in milliseconds.'),
    apiRow(
      'duration',
      '"fast" | "standard" | "slow" | "entrance" | "scene"',
      '"slow"',
      'Uses the shared Lumen motion duration. Entrance and scene suit editorial reveals.'
    ),
    apiRow('once', 'boolean', 'true', 'When false, the content transitions again when it re-enters the viewport.'),
    apiRow('threshold', 'number', '0.15', 'Sets the visible intersection ratio that starts the reveal.')
  ],
  SplitText: [
    apiRow(
      'data-effect',
      'wave | ripple | cascade | blur | roll | scatter | dots',
      'rise',
      'Chooses the entrance for each character, word or line. Omit it to keep the original rise.'
    ),
    apiRow('data-direction', 'forward | reverse', 'forward', 'Sets the order of the stagger.'),
    apiRow(
      'data-scrub',
      'true',
      '-',
      'Pair with trigger="none" to follow the heading through the viewport in both directions.'
    ),
    apiRow(
      'text',
      'string',
      'required',
      'Sets the text that is split during render and announced once to assistive technology.'
    ),
    apiRow(
      'by',
      '"word" | "char" | "line"',
      '"word"',
      'Splits into words, or into grapheme clusters that keep emoji and accents intact. Line renders words and, once the runtime runs, staggers each rendered line as one step and regroups after resizes; before that, and without JavaScript, the words rise one by one. Pair line with trigger visible or none, because a load animation may start before the lines are grouped.'
    ),
    apiRow(
      'as',
      '"span" | "div" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"',
      '"span"',
      'Sets the root element. Keep the span default inside an existing heading.'
    ),
    apiRow(
      'trigger',
      '"visible" | "load" | "none"',
      '"visible"',
      'Reveals in view, on load with CSS only, or when an enclosing ScrollReveal or RevealGroup reveals.'
    ),
    apiRow('stagger', 'number', '40', 'Sets the delay in milliseconds between masked items.'),
    apiRow(
      'maxDelay',
      'number',
      '-',
      "Caps the delay of the last item in milliseconds, so long headings shorten the stagger to fit instead of dragging on. It counts this run's offset, and lines in line mode, and applies to this run only: give every run in a multi-run heading the same stagger, or the shorter run can fall behind. Elements use max-delay."
    ),
    apiRow(
      'offset',
      'number',
      '0',
      'Starts the stagger index later so several runs in one heading continue one sequence.'
    ),
    apiRow(
      'duration',
      '"fast" | "standard" | "slow" | "entrance" | "scene"',
      '"slow"',
      'Uses the shared Lumen motion duration. Entrance and scene suit editorial reveals.'
    )
  ],
  Stat: [
    apiRow(
      'as',
      '"article" | "div" | "section"',
      '"div"',
      'Changes the root element when the statistic is a standalone semantic region.'
    ),
    apiRow(
      'variant',
      '"accent" | "bare" | "default" | "glass"',
      '"default"',
      'Changes the surface treatment; bare removes framing when composed inside Card.'
    ),
    apiRow(
      'tone',
      '"default" | "success" | "warning" | "danger" | "brand"',
      '"default"',
      'Colors StatValue and StatIcon parts with AA-contrast semantic color. --ui-stat-tone-color overrides it on the root.'
    ),
    apiRow('label', 'string', '-', 'The label describing the statistic.'),
    apiRow('value', 'string', '-', 'The numeric or text value of the statistic.')
  ],
  StatGroup: [
    apiRow(
      'dividers',
      'boolean',
      'false',
      'Joins the Stats into one framed strip with dividers between them. Dividers follow wrapped rows.'
    ),
    apiRow(
      'children',
      'Stat elements',
      'required',
      'Provides the metrics. The group wraps into as many columns as fit, down to one.'
    ),
    apiRow('aria-label, aria-labelledby', 'string', '-', 'Names the role="group" root, such as "Workspace usage".'),
    apiRow('--ui-stat-group-min-width', 'CSS length', '10rem', 'Sets the narrowest column before the row wraps.'),
    apiRow(
      '--ui-stat-group-gap',
      'CSS length',
      '1rem',
      'Sets the space between Stats. The dividers variant sets it to 0.'
    )
  ],
  StatDescription: [
    apiRow('as', '"div" | "p"', '"div"', 'Uses a paragraph only when the supporting content is phrasing content.'),
    apiRow(
      'data-slot',
      '"stat-description"',
      'generated',
      'Provides the stable public styling hook for metric context.'
    )
  ],
  StatIcon: [
    apiRow(
      'children',
      'Icon or custom artwork',
      'required',
      'Adds a decorative or labelled visual associated with the metric.'
    ),
    apiRow('data-slot', '"stat-icon"', 'generated', 'Provides the stable public styling hook for the icon container.')
  ],
  StatLabel: [
    apiRow('as', '"div" | "span"', '"div"', 'Changes the label wrapper without adding heading semantics.'),
    apiRow('data-slot', '"stat-label"', 'generated', 'Provides the stable public styling hook for the metric label.')
  ],
  StatTrend: [
    apiRow(
      'tone',
      '"neutral" | "success" | "warning" | "danger"',
      '"neutral"',
      'Applies a semantic trend tone; visible text or an accessible name must communicate its meaning.'
    ),
    apiRow(
      'data-slot',
      '"stat-trend"',
      'generated',
      'Provides the stable public styling hook for a delta or comparison.'
    )
  ],
  StatValue: [
    apiRow(
      'as',
      '"div" | "output" | "span"',
      '"div"',
      'Uses output only when the value is the result of a user action or calculation.'
    ),
    apiRow('data-slot', '"stat-value"', 'generated', 'Provides the stable public styling hook for the prominent value.')
  ],
  Meter: [
    apiRow('value', 'number', 'required', 'Sets the current scalar value.'),
    apiRow('min, max', 'number', '0, 100', 'Sets the inclusive measurement range.'),
    apiRow('low, high, optimum', 'number', '-', 'Defines qualitative ranges for the native meter element.'),
    apiRow(
      'segments',
      'number',
      '-',
      'Draws one mark per slot, such as 5 for "3 of 5 seats". Use whole counts from 2 to 24, normally max - min; other values render the continuous bar.'
    ),
    apiRow(
      'valueLabel',
      'string',
      '"{value} of {max}" when segmented',
      'Sets aria-valuetext with raw {value}, {min}, and {max} placeholders. The segmented default counts from min (value − min of max − min), so a 10 to 20 meter at 15 reads "5 of 10". An explicit aria-valuetext wins.'
    ),
    apiRow('locale', 'BCP 47 string', '"en"', 'Formats the numbers in the value text.')
  ],
  Rating: [
    apiRow(
      'value',
      'number',
      '0',
      'Sets the initial or displayed score. In React it controls the score; use defaultValue for an initial one.'
    ),
    apiRow('defaultValue', 'number (React)', '0', 'Sets the initial score when React does not control it.'),
    apiRow(
      'onValueChange',
      '(value: number) => void (React)',
      '-',
      'Runs when someone selects a star. Astro and Elements dispatch a change event with detail.value instead.'
    ),
    apiRow('max', 'number', '5', 'Sets the highest available score.'),
    apiRow(
      'name',
      'string',
      '-',
      'Submits the score with a form under this name. An empty rating submits nothing, and a form reset restores the initial score.'
    ),
    apiRow(
      'readonly',
      'boolean',
      'false',
      'Presents the score as an image. Its accessible name is "{value} out of {max}" unless you set aria-label.'
    ),
    apiRow(
      'starLabel, star-label',
      'string',
      '"Rate {star} out of {max}"',
      'Localizes the accessible name of each star. Use starLabel in Astro/React and star-label in Elements.'
    )
  ],
  Timeline: [
    apiRow(
      'children',
      'TimelineItem elements',
      'required',
      'Provides chronologically ordered milestones or activity events.'
    )
  ],
  Timer: [
    apiRow(
      'mode',
      '"countdown" | "elapsed"',
      '"countdown"',
      'Counts down to to, or up from from. A countdown stops at zero; elapsed time keeps counting.'
    ),
    apiRow(
      'to, from',
      'string | number | Date',
      '-',
      'ISO 8601 date-time with Z or an offset, a calendar date (UTC), or epoch milliseconds. Invalid or offset-less date-times render --:-- and never throw.'
    ),
    apiRow(
      'units',
      'Array<"days" | "hours" | "minutes" | "seconds">',
      'countdown: all four; elapsed: hours, minutes, seconds',
      'Units shown, largest first. The largest unit absorbs the rest, so 36 hours stay 36 hours without days. Elements takes a space or comma separated list.'
    ),
    apiRow(
      'format',
      '"clock" | "units"',
      '"clock"',
      'clock shows 01:02:03 and drops a zero days field; units shows localized 1h 2m 3s.'
    ),
    apiRow(
      'locale',
      'string',
      'runtime default',
      'Localizes digits and unit labels through Intl. Malformed tags fall back to the default.'
    ),
    apiRow(
      'announce',
      '"off" | "minute" | "complete"',
      '"off"',
      'Updates a visually hidden polite live region at most once per minute plus completion, only at completion, or never. Ticks are never announced.'
    ),
    apiRow(
      'completeLabel',
      'string',
      '"Timer complete"',
      'Text announced when a countdown reaches zero. Elements uses complete-label.'
    ),
    apiRow(
      'now',
      'number',
      'Date.now()',
      'Clock for the server render in epoch milliseconds. React uses it for the first render too, so pass the same value on server and client.'
    ),
    apiRow(
      'onComplete',
      '() => void',
      '-',
      'React: called once when a running countdown reaches zero. Astro and Elements dispatch the bubbling ui:timer-complete event instead.'
    )
  ],
  GradientDivider: [
    apiRow(
      'aria-hidden',
      'ARIA boolean string',
      '"true"',
      'Keeps the decorative gradient out of the accessibility tree unless explicitly overridden.'
    )
  ],
  Stepper: [
    apiRow('steps', 'Array<string | { label, description? }>', '[]', 'Defines the ordered steps.'),
    apiRow('currentStep', 'number', '0', 'Sets the zero-based active step.'),
    apiRow('orientation', '"horizontal" | "vertical"', '"horizontal"', 'Controls the step layout direction.')
  ],
  Steps: [
    apiRow(
      'start',
      'number',
      '1',
      'Sets the first number shown. It maps to the native ol start attribute and the visual markers.'
    ),
    apiRow(
      'layout',
      '"list" | "rail"',
      '"list"',
      'list stacks the steps. rail draws a vertical line between the markers.'
    ),
    apiRow('children', 'StepsItem elements', 'required', 'Provides the steps in order.'),
    apiRow('StepsItem title', 'string | ReactNode / title slot', 'required', 'Names the step in a heading element.'),
    apiRow(
      'StepsItem children',
      'default slot',
      '-',
      'Adds the step body: text, a Code block, an InstallCommand, or links.'
    ),
    apiRow(
      'StepsItem marker',
      'string | ReactNode / marker slot',
      'step number',
      'Replaces the number with "01", a letter, or an icon. Markers are hidden from screen readers, which already announce the list position.'
    ),
    apiRow(
      'StepsItem announceMarker',
      'boolean',
      'false',
      'Exposes a custom marker to screen readers when it carries meaning the position does not.'
    ),
    apiRow(
      'StepsItem headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '3',
      'Chooses the title heading element. Values outside 1 to 6 are clamped.'
    )
  ],
  FileUpload: [
    apiRow(
      'selectedFilesLabel',
      'string',
      '"{count} files selected"',
      'Localizes the multiple-file announcement. Use {count} for the count; Elements uses selected-files-label.'
    ),
    apiRow(
      'rejectedFilesLabel',
      'string',
      '"Files of other types were not added"',
      'Localizes the message shown when a drop includes files that accept excludes. Elements uses rejected-files-label.'
    ),
    apiRow('label', 'string', '"Choose a file"', 'Sets the visible upload action label.'),
    apiRow('hint', 'string', '-', 'Adds supporting file type or size guidance.'),
    apiRow(
      'accept, multiple, name',
      'native file input attributes',
      '-',
      'Controls accepted files and form submission.'
    )
  ],
  Tour: [
    apiRow(
      'steps',
      'Array<{ target, content, title? }>',
      '[]',
      'Defines the ordered anchored steps. React accepts an optional stable string id on each step to preserve its identity when copy changes.'
    ),
    apiRow('nextLabel, closeLabel', 'string', '"Next", "Done"', 'Sets the tour navigation action labels.'),
    apiRow(
      'open, defaultOpen, onOpenChange',
      'React boolean state and change callback',
      'closed',
      'Use defaultOpen to start open, or pair open with onOpenChange to control when the tour opens and closes.'
    ),
    apiRow(
      'step, defaultStep, onStepChange',
      'React numeric state and change callback',
      '0',
      'Controls or initializes the zero-based active step. onStepChange receives the requested step index.'
    ),
    apiRow(
      'label, prevLabel',
      'string (React)',
      '"Guided tour", unset',
      'label names the dialog. Supply prevLabel to show a Back button after the first step.'
    )
  ],
  Anchor: [
    apiRow(
      'items',
      'Array<{ href, label, depth?, index?, description? }>',
      '[]',
      'Defines in-page navigation items with optional hierarchy and supporting content. Ordinary activation moves focus to the local destination while preserving native hash navigation.'
    ),
    apiRow(
      'activationOffset',
      'number',
      '96',
      'Minimum viewport-top activation offset in pixels. Native root scroll padding plus heading scroll margin can move the line lower; one CSS pixel of rounding is tolerated.'
    )
  ],
  Segmented: [
    apiRow(
      'options',
      'Array<string | { label, value, disabled? }>',
      '[]',
      'Defines the mutually exclusive visible options.'
    ),
    apiRow('value, defaultValue', 'string', '-', 'Controls or initializes the selected value.'),
    apiRow(
      'name',
      'string',
      '"segmented"',
      'Sets the submitted form field name. Give each control in a form its own name.'
    ),
    apiRow(
      'visualSize / visual-size',
      '"default" | "sm" | "lg"',
      '"default"',
      'Controls segment height and spacing. Elements uses visual-size.'
    )
  ],
  Toolbar: [
    apiRow(
      'orientation',
      '"horizontal" | "vertical"',
      '"horizontal"',
      'Sets the toolbar direction and keyboard navigation axis.'
    ),
    apiRow('aria-label, aria-labelledby', 'string', '-', 'Provides the toolbar accessible name.')
  ],
  DescriptionItem: [
    apiRow(
      'children',
      'rich content',
      'required',
      'Composes a description item. Astro and React render div; Elements expose group semantics on the host.'
    )
  ],
  DescriptionTerm: [
    apiRow(
      'children',
      'rich content',
      'required',
      'Composes a description term. Astro and React render dt; Elements expose term semantics on the host.'
    )
  ],
  DescriptionDetail: [
    apiRow(
      'children',
      'rich content',
      'required',
      'Composes a description detail. Astro and React render dd; Elements expose definition semantics on the host.'
    )
  ],
  Descriptions: [
    apiRow('items', 'Array<{ label, value }>', '[]', 'Defines the labelled facts.'),
    apiRow('columns', 'number', '1', 'Sets the preferred number of aligned columns.')
  ],
  Popconfirm: [
    apiRow('title', 'string', '"Are you sure?"', 'Sets the concise confirmation question.'),
    apiRow('confirmLabel, cancelLabel', 'string', '"Confirm", "Cancel"', 'Sets the action labels.'),
    apiRow(
      'open, defaultOpen, onOpenChange',
      'React state props',
      'closed',
      'React supports controlled or uncontrolled visibility using its native overlay hook.'
    ),
    apiRow(
      'onConfirm, onCancel',
      'React mouse event callbacks',
      '—',
      'Handle the action in React. Call preventDefault() synchronously to keep the panel open. Astro and Elements emit cancelable ui:popconfirm-confirm and ui:popconfirm-cancel events instead.'
    ),
    apiRow('disabled', 'boolean (React)', 'false', 'Prevents the confirmation trigger from opening the panel.')
  ],
  Transfer: [
    apiRow('items, targetItems', 'TransferItem[]', '[]', 'Defines the available and initially chosen collections.'),
    apiRow(
      'sourceTitle, targetTitle',
      'string',
      '"Available", "Selected"',
      'Labels the two collections and names each list for assistive technology.'
    ),
    apiRow(
      'emptyLabel',
      'string (Astro) | ReactNode (React)',
      '"No items"',
      'Text shown in a list with no items. Pass a translated label for other locales.'
    ),
    apiRow(
      'name',
      'string',
      '-',
      'Submits one value per selected item under this name. A form reset restores the initial arrangement.'
    ),
    apiRow(
      'value, defaultValue, onValueChange',
      'React target key state',
      'targetItems keys',
      'React supports controlled or uncontrolled target membership. Changing initial target keys resets uncontrolled membership; equivalent arrays preserve moves.'
    ),
    apiRow(
      'disabled, items[].disabled',
      'boolean (React)',
      'false',
      'Disables all movement or individual items. Disabled transfers submit no form values.'
    )
  ],
  Cascader: [
    apiRow('options', 'CascaderOption[]', '[]', 'Defines the hierarchical option branches.'),
    apiRow('name', 'string', '-', 'Sets the submitted field name.'),
    apiRow('placeholder', 'string', '"Select…"', 'Sets the trigger text before a path is selected.'),
    apiRow(
      'value, defaultValue, onValueChange',
      'React string state and change callback',
      'unselected',
      'Use defaultValue for an initial leaf or pair value with onValueChange to control the selected leaf.'
    ),
    apiRow(
      'disabled, options[].disabled',
      'boolean (React)',
      'false',
      'Disables the whole picker or an option and its descendants. A disabled picker is excluded from form submission.'
    )
  ],
  TreeSelect: [
    apiRow('treeData', 'TreeSelectNode[] (React), TreeNode[] (Astro)', '[]', 'Defines the selectable hierarchy.'),
    apiRow('name', 'string', '-', 'Sets the submitted field name.'),
    apiRow('placeholder', 'string', '"Select"', 'Sets the trigger text before a node is selected.'),
    apiRow(
      'value',
      'string',
      '-',
      'Sets the initial selection in Astro and controls it in React. A form reset restores the initial selection.'
    ),
    apiRow(
      'defaultValue, onValueChange',
      'string, (value: string) => void (React)',
      '-',
      'Sets the initial selection and reports changes in React.'
    ),
    apiRow(
      'disabled, treeData[].disabled',
      'boolean',
      'false',
      'Disables the control or a node and its descendants. Disabled controls do not submit a form value.'
    )
  ],
  Mentions: [
    apiRow('options', 'Array<string | { label, value }>', '[]', 'Defines the mention suggestions.'),
    apiRow(
      'trigger',
      'string',
      '"@"',
      'Sets the text that opens suggestions. Names can use letters, digits, _ and - in any script. An @ inside an email address opens nothing.'
    ),
    apiRow('name, placeholder', 'string', '-', 'Sets the native textarea field name and hint.'),
    apiRow('label', 'string', '"Mentions"', 'Provides the textarea accessible name.')
  ],
  QRCode: [
    apiRow('value', 'string', 'required unless src is provided', 'Generates a QR code from the supplied value.'),
    apiRow('src', 'string', '-', 'Uses an existing QR image instead of generating one.'),
    apiRow('size', 'number', '160', 'Sets the rendered square dimensions.'),
    apiRow(
      'label',
      'string',
      '"QR code for" and the value',
      'Sets the accessible name. Say what the code does, such as "Join the guest Wi-Fi".'
    ),
    apiRow('caption', 'string', '-', 'Replaces the encoded value under the code.'),
    apiRow('showValue', 'boolean', 'true', 'Shows the encoded value under the code when there is no caption.'),
    apiRow(
      'shape',
      '"square" | "rounded" | "dots" | "fluid" | "bars" | "leaf"',
      '"square"',
      'Selects how the data modules are drawn.'
    ),
    apiRow(
      'corners',
      '"square" | "rounded" | "circle" | "leaf"',
      'matches shape',
      'Selects how the position markers are drawn.'
    ),
    apiRow(
      'color, cornerColor, background',
      '#rgb | #rrggbb',
      '"#000000", color, "#ffffff"',
      'Colors the modules, the position markers and the area behind them. Unreadable pairs fall back to black on white.'
    ),
    apiRow('gradientColor', '#rgb | #rrggbb', '-', 'Blends the modules and markers from color to this color.'),
    apiRow('gradient', '"linear" | "radial"', '"linear"', 'Blends corner to corner, or from the center out.'),
    apiRow(
      'logo',
      'string',
      '-',
      'Shows a square image in the center and raises error correction to H. Keep the value under about 120 characters.'
    ),
    apiRow('logoSize', 'number', '0.2', 'Sets the logo width as a share of the code, from 0.1 to 0.22.'),
    apiRow(
      'correction',
      '"L" | "M" | "Q" | "H"',
      '"L"',
      'Sets the weakest error correction to accept. A stronger level is used when it adds no modules.'
    ),
    apiRow(
      'quietZone',
      'number',
      '1',
      'Sets the light margin in modules, from 0 to 32. The frame adds its own padding around it.'
    ),
    apiRow(
      'errorLabel',
      'string',
      '"Unable to generate QR code"',
      'Replaces the code when the value is too long. Children, or the Astro default slot, replace this text.'
    )
  ],
  Watermark: [
    apiRow('content, text', 'string', '"Lumen"', 'Sets the repeated watermark text.'),
    apiRow('gap', 'number', '96', 'Sets spacing between watermark marks.'),
    apiRow('rotate', 'number', '-22', 'Sets the watermark rotation in degrees.')
  ],
  Affix: [
    apiRow('position', '"top" | "bottom"', '"top"', 'Selects the viewport edge used for sticky positioning.'),
    apiRow(
      'offset, offsetTop, offsetBottom',
      'number',
      '0',
      'Sets the sticky inset in pixels; edge-specific values override offset.'
    )
  ],
  CheckboxGroup: [
    apiRow('legend', 'string', '-', 'Adds the visible fieldset legend for the related checkbox choices.'),
    apiRow(
      'orientation',
      '"horizontal" | "vertical"',
      '"vertical"',
      'Controls the visual arrangement without changing fieldset semantics.'
    ),
    apiRow('invalid', 'boolean', 'false', 'Marks the group invalid for validation feedback.')
  ],
  Container: [
    apiRow('as', '"article" | "div" | "main" | "section"', '"div"', 'Changes the semantic root.'),
    apiRow(
      'size',
      '"sm" | "md" | "lg" | "full"',
      '"lg"',
      'Controls the maximum inline size. Fluid side gutters grow from group to section spacing; full remains edge-to-edge.'
    )
  ],
  ErrorSummary: [
    apiRow(
      'errors',
      'LumenFormErrorInput',
      '-',
      'Normalizes form and field errors into a linked summary. A Form fills it after a failed submit; in React it reads the enclosing Form or DialogForm when errors is omitted.'
    ),
    apiRow('heading', 'string', '"There is a problem"', 'Sets the summary heading.'),
    apiRow('id', 'string', '"ui-error-summary"', 'Sets the focus target and heading relationship.')
  ],
  FieldError: [
    apiRow(
      'message',
      'string',
      '-',
      'Shows the error text and reveals the live field error region. While it shows text, an invalid submit focuses the control without the browser validation bubble.'
    ),
    apiRow('children', 'phrasing content', '-', 'Overrides the message prop with authored content.')
  ],
  Form: [
    apiRow(
      'enhance',
      'boolean',
      'true',
      'Enables Lumen constraint-validation enhancement. An invalid submit fills and focuses the ErrorSummary, or focuses the first invalid control without one. The browser validation bubble appears only when no Lumen message is visible.'
    ),
    apiRow(
      'submit',
      '(values: FormData) => PromiseLike<LumenFormErrorInput>',
      '-',
      'Runs after validation passes. Resolve with field or form errors to show them, or with nothing for success. The form stays pending and ignores repeated submits until it settles.',
      ['react']
    ),
    apiRow(
      'errors',
      'LumenFormErrorInput',
      '-',
      'Errors the page already has, such as server action state. Each shows until its value changes.',
      ['react']
    ),
    apiRow('onSuccess', '(form: HTMLFormElement) => void', '-', 'Runs after a successful submit.', ['react']),
    apiRow(
      'children',
      'ReactNode | ((state: { errors, pending, status }) => ReactNode)',
      '-',
      'A function receives the form state, for example to pass pending to the submit Button.',
      ['react']
    ),
    apiRow(
      'failureMessage',
      'string',
      '"Something went wrong. Try again."',
      'Shown as a form error when a submission rejects. Elements uses data-failure-message on the form.'
    ),
    apiRow(
      'messages',
      'Partial<LumenValidationMessages>',
      '-',
      'Text for native constraints in the language of the page, from resolveLumenValidationMessages(locale). A data-error-* attribute on a control wins. Elements writes the same data-error-* attributes on the form.',
      ['astro', 'react']
    ),
    apiRow(
      'validate',
      '(values: FormData) => LumenFormErrorInput',
      '-',
      'Rules that involve more than one field, or a schema through createLumenSchemaValidator. Runs on every edit and answers synchronously. Astro and Elements use setLumenFormValidator(form, validator).',
      ['react']
    ),
    apiRow(
      'status',
      '"idle" | "submitting" | "success" | "error"',
      '"idle"',
      'Exposes submission state and aria-busy.'
    ),
    apiRow(
      'preset',
      '"default" | "soft" | "minimal" | "elevated" | "rounded"',
      '-',
      'Coordinates field frames and primary and secondary buttons. Omit to inherit the theme. In Elements use data-ui-form-preset.'
    ),
    apiRow(
      'density',
      '"compact" | "comfortable" | "spacious"',
      '-',
      'Sets control height, padding and form gaps together. In Elements use data-ui-density.'
    ),
    apiRow(
      'fieldVariant',
      '"outline" | "filled" | "underline" | "quiet" | "soft" | "inset"',
      '-',
      'Sets the look of every field in the form. Overrides the form preset. Without either setting, fields follow the theme. Outline always draws the box. soft is tinted, rounded and frameless until focus or error, and inset is a recessed surface with an inner shadow. Any other container, such as a Card or one Field, takes data-ui-field-variant with the same values; in Elements, put it on the native form. The nearest container wins.'
    ),
    apiRow(
      'labelPlacement',
      '"top" | "inside" | "start"',
      '-',
      'Puts labels above their field, inside its frame or beside it. start moves labels back on top in narrow containers. Any other container takes data-ui-label-placement; in Elements, put it on the native form.'
    )
  ],
  FieldGroup: [
    apiRow(
      'legend',
      'string | ReactNode / legend slot',
      '-',
      'Names the group. Without it, pass aria-label or aria-labelledby.',
      ['astro', 'react']
    ),
    apiRow(
      'children / default slot',
      'Field',
      'required',
      'The fields to join. Give a Field span="half" or span="third" to share a row; a row holds six sixths.'
    ),
    apiRow(
      'field-group-legend, field-group-fields',
      'data-slot children',
      'required',
      'Author both parts as children, and point aria-labelledby at the legend.',
      ['elements']
    )
  ],
  FormSection: [
    apiRow('title', 'string | ReactNode / title slot', 'required', 'Names the section and labels its region.', [
      'astro',
      'react'
    ]),
    apiRow(
      'description',
      'string | ReactNode / description slot',
      '-',
      'Supporting sentence under the title. It sits beside the fields when the section is at least 40rem wide.',
      ['astro', 'react']
    ),
    apiRow('headingLevel', '1 | 2 | 3 | 4 | 5 | 6', '2', 'Sets the heading element of the title.', ['astro', 'react']),
    apiRow('children / default slot', 'Field, FieldGroup or ChoiceList', 'required', 'The fields of this section.'),
    apiRow(
      'form-section-header, form-section-title, form-section-description, form-section-fields',
      'data-slot children',
      'required',
      'Author the parts as children, and point aria-labelledby at the title.',
      ['elements']
    )
  ],
  FormActions: [
    apiRow(
      'status',
      'string | ReactNode / status slot',
      '-',
      'Short state before the buttons, such as "Unsaved changes". Changes are announced politely. Pass an empty string while there is nothing to say, so the live region already exists.',
      ['astro', 'react']
    ),
    apiRow(
      'sticky',
      'boolean',
      'false',
      'Keeps the row at the bottom of the viewport while a long form scrolls. Set --ui-form-actions-background when the form is on a colored surface.'
    ),
    apiRow('children / default slot', 'Button', 'required', 'The actions, with the primary one last.'),
    apiRow(
      'form-actions-status',
      'data-slot child',
      '-',
      'An optional first child with role="status" for the state text.',
      ['elements']
    )
  ],
  ChoiceList: [
    apiRow(
      'legend',
      'string | ReactNode / legend slot',
      '-',
      'The question or name of the choices. Without it, pass aria-label or aria-labelledby.',
      ['astro', 'react']
    ),
    apiRow(
      'children / default slot',
      'RadioCard | CheckboxCard',
      'required',
      'One card per row. Radio cards share a name; the native inputs keep their keyboard behavior.'
    ),
    apiRow(
      'choice-list-legend, choice-list-items',
      'data-slot children',
      'required',
      'Author both parts as children, and point aria-labelledby at the legend.',
      ['elements']
    )
  ],
  Grid: [
    apiRow('as', '"div" | "ol" | "section" | "ul"', '"div"', 'Changes the semantic root.'),
    apiRow(
      'columns',
      '1 | 2 | 3 | 4 | 6 | 12 | "auto"',
      '"auto"',
      'Auto fits as many columns as the available width allows. Numeric counts stay fixed at every width; use application CSS when they need to change at a breakpoint.'
    ),
    apiRow(
      'gap',
      '"none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "related" | "group" | "section" | "page"',
      '"group"',
      'Controls spacing between items.'
    ),
    apiRow(
      'minItemWidth',
      'CSS length',
      '16rem',
      'Astro and React: sets the minimum item width in auto mode, capped at the available width. It does not change numeric column counts.',
      ['astro', 'react']
    ),
    apiRow(
      '--ui-grid-min',
      'CSS length',
      '16rem',
      'Sets the minimum item width in auto mode through CSS or style="--ui-grid-min: 12rem". Elements has no min-item-width attribute.',
      ['elements']
    )
  ],
  ListBox: [
    apiRow(
      'empty-message, data-selection-follows-focus',
      'string, boolean string',
      '"No options available", "false"',
      'Sets the Elements empty-state text and optionally commits selection as keyboard focus moves.',
      ['elements']
    ),
    apiRow(
      'aria-label, required',
      'string, boolean',
      '-',
      'Names the Elements visible list and marks its generated select required. For other label or feedback associations, author a native select child and put required and ARIA attributes on that select.',
      ['elements']
    ),
    apiRow(
      'label, aria-label, aria-labelledby',
      'string',
      '-',
      'Names the single accessible visible list. External labels targeting or wrapping the native select also name it; explicit ARIA names take precedence.',
      ['astro', 'react']
    ),
    apiRow(
      'required, aria-invalid, aria-describedby, aria-errormessage',
      'native select attributes',
      '-',
      'Forwarded to the visible list. Required single selection stays invalid until a choice is made; native validation focuses the list. Consumer aria-invalid wins.',
      ['astro', 'react']
    ),
    apiRow(
      'onFocus, onBlur',
      'React select focus event handlers',
      '-',
      'Fire once when focus enters or leaves the visible list, with the native HTMLSelectElement event target and form name.',
      ['react']
    ),
    apiRow(
      'options',
      'Array<string | { label, value, disabled?, section? }>',
      '[]',
      'Defines options and optional accessible sections.',
      ['astro', 'react']
    ),
    apiRow('value', 'string | string[]', '-', 'Controls the selected value or values.', ['astro', 'react']),
    apiRow(
      'multiple',
      'boolean',
      'false',
      'Allows more than one selected value while preserving native form submission.'
    ),
    apiRow('loading', 'boolean', 'false', 'Marks the collection busy and disables selection while options load.'),
    apiRow('emptyMessage', 'string', '"No options available"', 'Labels the empty collection state.', [
      'astro',
      'react'
    ]),
    apiRow(
      'selectionFollowsFocus',
      'boolean',
      'false',
      'Selects each enabled option as keyboard focus moves instead of waiting for Space or Enter.',
      ['astro', 'react']
    )
  ],
  SecretValue: [
    apiRow('label', 'string', '-', 'Names the value group, the reveal toggle, and the copy action.'),
    apiRow(
      'mask, maskLength',
      'string, number',
      '-, 8',
      'Sets the fixed placeholder shown while hidden. The mask never reflects the length of the secret. Elements uses mask and mask-length.'
    ),
    apiRow(
      'dots',
      'boolean',
      'false',
      'Draws the mask as loose dots that clear when the value is revealed. They take the place of the mask characters, so mask and maskLength set their width and they say nothing about the length of the secret.'
    ),
    apiRow(
      'labels',
      'Partial<LumenSecretValueLabels>',
      'English defaults',
      'Localizes show, hide, hidden, loading, error, retry, copy, copied, and copyError text. Elements uses show-label, hide-label, and the matching *-label attributes.'
    ),
    apiRow(
      'loadValue',
      '() => Promise<string>',
      '-',
      'Loads the value on reveal, with a busy state and a retryable alert on failure.',
      ['react']
    ),
    apiRow('value', 'string', '-', 'React: a value already on the client. Astro: requires embedValue.', [
      'astro',
      'react'
    ]),
    apiRow(
      'embedValue',
      'boolean',
      'false',
      'Writes value into page source inside an inert template. Use it only for values every viewer may read; otherwise answer ui:secret-value-request.',
      ['astro']
    ),
    apiRow(
      'cacheOnHide',
      'boolean',
      'false',
      'Keeps a loaded value in memory after hiding so the next reveal skips the request. By default the value is discarded on hide.'
    ),
    apiRow(
      'autoHideAfter',
      'number',
      '-',
      'Hides a revealed value after the given milliseconds and announces that it was hidden. Elements uses auto-hide-after.'
    ),
    apiRow('copy', 'boolean', 'true', 'Shows a CopyButton after reveal. It copies the value, never the mask.')
  ],
  PasswordField: [
    apiRow('label', 'string', '"Password"', 'Labels the password input.'),
    apiRow('hint, error', 'string', '-', 'Adds described hint or error content.'),
    apiRow('showLabel, hideLabel', 'string', '"Show password", "Hide password"', 'Names the visibility toggle states.')
  ],
  Stack: [
    apiRow('as', '"article" | "div" | "fieldset" | "nav" | "section"', '"div"', 'Changes the semantic root.'),
    apiRow('direction', '"horizontal" | "vertical"', '"vertical"', 'Controls the primary layout axis.'),
    apiRow(
      'gap',
      '"none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "related" | "group" | "section" | "page"',
      '"group"',
      'Controls spacing between children.'
    ),
    apiRow(
      'align, justify, wrap',
      'layout props',
      'stretch, start, false',
      'Controls cross-axis alignment, distribution, and wrapping.'
    )
  ],
  ChangeSummary: [
    apiRow(
      'items',
      'readonly LumenChangeSummaryItem[]',
      '[]',
      'Explicit IDs, labels, before/after display values, and application-owned changed state.'
    ),
    apiRow('label, summary', 'string', 'Changes, optional', 'Names the comparison and supplies localized count text.'),
    apiRow(
      'beforeLabel, afterLabel, changedLabel, unchangedLabel',
      'string',
      'English labels',
      'Localizes the visible comparison labels.'
    )
  ],
  FilterBar: [
    apiRow(
      'label, resultLabel',
      'string',
      'Filters, optional',
      'Names filters and announces a complete localized result count.'
    ),
    apiRow('pending, open', 'boolean', 'false, true', 'Marks pending results and controls the native disclosure.'),
    apiRow(
      'default slot, active slot, actions slot',
      'content',
      'optional',
      'Composes public search/select controls, removable filters, and reset actions. The application owns requests and persistence.'
    )
  ],
  ChartMotion: [
    apiRow(
      'duration',
      "'fast' | 'standard' | 'slow'",
      'standard',
      'Shared timing for decorative SVG updates. Accessible data updates immediately.'
    )
  ],
  Thread: [
    apiRow('from', 'string', 'required', 'ID of the source control, without a leading #.'),
    apiRow('to', 'string', 'required', 'ID of the destination, without a leading #.'),
    apiRow('variant', 'solid | dotted | dashed | glow', 'solid', 'Choose the stroke of the connecting line.'),
    apiRow(
      'motion',
      'pulse | flow | none',
      'pulse',
      'Send a pulse on activation, flow continuously or keep the line still. Provide a MotionToggle for continuous movement.'
    )
  ],
  MotionGroup: [
    apiRow(
      'duration',
      '"fast" | "standard" | "slow"',
      '"standard"',
      'Uses the shared duration and easing tokens for keyed layout updates.'
    ),
    apiRow(
      'enterExit',
      'boolean',
      'true',
      'Adds finite entrance and exit fades. Elements uses enter-exit="false" to disable them.'
    ),
    apiRow(
      'stagger',
      'number (ms, up to 1000)',
      '0',
      'Lets entering items rise one after another in document order; items already showing never replay an entrance. 0 enters them together. Focusing or pressing a waiting item shows it at once.'
    ),
    apiRow(
      'maxDelay',
      'number (ms, up to 2000)',
      'eight staggers',
      'Caps how long any entering item waits, so a long list enters together after that point instead of trailing. Elements uses max-delay.'
    ),
    apiRow(
      'data-ui-motion-key',
      'unique string on each direct child',
      'required for animated items',
      'Preserves identity while applications add, remove, or reorder direct children. Duplicate identities skip ambiguous animation.'
    ),
    apiRow(
      'UIPrimitives / reduced motion',
      'Astro runtime / system preference',
      '-',
      'Astro loads the controller only when the group exists. React and Elements own their lifecycle. Reduced motion keeps immediate DOM changes.'
    )
  ],
  VisualEffect: [
    apiRow(
      'variant',
      '"mesh" | "aurora" | "spotlight" | "grain" | "border" | "draw" | "depth"',
      '"mesh"',
      'Selects a token-based decorative treatment behind ordinary readable content.'
    ),
    apiRow('intensity', 'number (0–1)', '0.5', 'Bounds effect strength; nonfinite values use the default.'),
    apiRow(
      'animated',
      'boolean',
      'false',
      'Opts into aurora movement, SVG path drawing, or scroll-linked depth. System and local reduced motion disable animation.'
    ),
    apiRow(
      'draw children',
      'SVG paths with pathLength="1"',
      '-',
      'Normalizes drawing lengths without measuring or rewriting application-owned SVG paths.'
    ),
    apiRow(
      'UIPrimitives',
      'Astro runtime',
      'spotlight only',
      'Enhances pointer tracking. Other variants retain CSS or static fallbacks without a runtime.'
    )
  ],
  ApprovalCard: [
    apiRow('requestId', 'string', 'required', 'Identifies the application-owned proposal. Elements uses request-id.'),
    apiRow(
      'label, statusLabel',
      'string',
      'required',
      'Names the proposal and gives localized, visible decision status.'
    ),
    apiRow(
      'status',
      '"pending" | "approved" | "rejected"',
      '"pending"',
      'Application-controlled decision state; completed proposals disable their actions.'
    ),
    apiRow('disabled', 'boolean', 'false', 'Disables both decision controls.'),
    apiRow('approveLabel, rejectLabel', 'string', 'Approve, Reject', 'Localizes action labels.'),
    apiRow(
      'onResponse / ui:approval-response',
      '{ requestId: string; response: "approve" | "reject" }',
      '-',
      'React callback or cancelable Astro/Elements runtime event. A decision event never authorizes or executes the actual operation.'
    )
  ],
  PromptComposer: [
    apiRow('label, sendLabel, stopLabel', 'string', 'Message, Send, Stop', 'Localizes the textarea and actions.'),
    apiRow(
      'value / defaultValue',
      'string',
      'empty',
      'React supports controlled value and initial defaultValue. Astro value initializes the native textarea; Elements exposes a mutable value property.'
    ),
    apiRow(
      'maxLength',
      'positive integer',
      '4000',
      'Bounds submission and the native textarea. Elements uses max-length. Blank or over-limit messages cannot submit.'
    ),
    apiRow(
      'pending, disabled',
      'boolean',
      'false',
      'Pending prevents another submission and reveals Stop. Disabled also prevents editing and stopping.'
    ),
    apiRow(
      'submitOnEnter',
      'boolean',
      'false',
      'Opts into Enter submission. Shift, other modifiers, composition, and canceled keys preserve normal textarea behavior.'
    ),
    apiRow(
      'onPromptSubmit / ui:prompt-submit',
      '{ text: string }',
      '-',
      'React callback or cancelable runtime event carrying trimmed text. Applications own transport and validation.'
    ),
    apiRow(
      'onStop / ui:prompt-stop',
      'callback / event',
      '-',
      'Requests application-owned cancellation; the library does not abort a network request itself.'
    ),
    apiRow(
      'action',
      'native form destination',
      '-',
      'An explicit action retains native POST submission. Without an action, UIPrimitives prevents navigation and emits the event bridge.'
    )
  ],
  Marquee: [
    apiRow(
      'items',
      'string[]',
      '-',
      'Short items rendered twice inside the track for a seamless loop. Blank items are dropped; without items or children nothing renders. Elements reads a JSON string array from items or the items property.'
    ),
    apiRow(
      'children / default slot',
      '<li> elements',
      '-',
      'Used when items is empty. Rendered once in a visible list and again in an aria-hidden, inert loop clone with id attributes removed. Elements reads its direct children at the first render and wraps non-<li> children in a list item. separator and outline apply to items only.'
    ),
    apiRow(
      'separator',
      'string',
      '"•"',
      'Mark rendered after each item and hidden from assistive technology. Pass an empty string to omit it.'
    ),
    apiRow(
      'speed',
      '"slow" | "normal" | "fast"',
      '"normal"',
      'Maps to --ui-marquee-duration (70s, 40s, 20s). Override the custom property for any other pace.'
    ),
    apiRow(
      'duration',
      'number (seconds)',
      '-',
      'Seconds per complete loop, clamped to 2-600. Overrides speed by setting --ui-marquee-duration inline; invalid values keep the speed preset.'
    ),
    apiRow(
      'direction',
      '"start" | "end" | "up" | "down"',
      '"start"',
      'Drifts toward the inline start or end; RTL documents reverse the physical direction automatically. up and down loop vertically inside --ui-marquee-block-size (16rem).'
    ),
    apiRow(
      'gap',
      '"sm" | "md" | "lg" | "xl"',
      'responsive clamp',
      'Sets the space between items from the shared spacing scale. Omit it to keep the responsive default.'
    ),
    apiRow(
      'fade',
      'boolean',
      'false',
      'Masks both travel edges while motion is allowed. Width follows --ui-marquee-fade-size (3rem).'
    ),
    apiRow(
      'pauseControl',
      'boolean',
      'true',
      'Renders a native checkbox at the inline-end corner that pauses the animation without JavaScript (WCAG 2.2.2). Hidden under reduced motion. Elements uses pause-control="false" to omit it.'
    ),
    apiRow(
      'pauseLabel',
      'string',
      '"Pause animation"',
      'Visible label and accessible name of the pause checkbox. Elements uses pause-label.'
    ),
    apiRow(
      'pauseOnHover',
      'boolean',
      'true',
      'Pauses the animation on hover and focus-within. Focus inside the loop always pauses it. Elements uses pause-on-hover="false" to disable.'
    ),
    apiRow(
      'velocity',
      '"none" | "boost" | "follow"',
      '"none"',
      'Boost speeds the loop up with window scroll speed (one extra speed per 220 px/s, up to seven times) and eases it back; follow also reverses it while the page scrolls up. Inner scroll containers do not drive it. In Astro it requires <UIPrimitives />, which loads a small controller only for these bands. A paused loop stays paused and reduced motion stays still.'
    ),
    apiRow(
      'outline',
      '"none" | "alternate"',
      '"none"',
      'Renders every second item as brand-stroked outline text; forced colors fall back to a solid CanvasText fill.'
    ),
    apiRow(
      'decorative',
      'boolean',
      'true for items, false for children',
      'Keeps the animated items hidden from assistive technology (the pause control stays reachable). Set false to also expose one visually hidden plain list and a named group. With children, true hides the whole track with aria-hidden and inert.'
    ),
    apiRow(
      'label',
      'string',
      'none',
      'Accessible group name used only when decorative is false. Required with children, which are not decorative by default.'
    )
  ],
  ShareLinks: [
    apiRow(
      'url',
      'string',
      'required',
      'HTTP(S) URL to share. Unsafe schemes or credentials render nothing. Astro resolves relative paths against Astro.site or the page URL; Elements resolves against document.baseURI; React requires an absolute URL.'
    ),
    apiRow(
      'title, text',
      'string',
      '-',
      'Optional subject and message passed to email, X, WhatsApp, Bluesky, Reddit, and the native share sheet. Every value is URL-encoded.'
    ),
    apiRow(
      'targets',
      '("email" | "linkedin" | "x" | "whatsapp" | "bluesky" | "reddit")[]',
      '["linkedin", "x", "email"]',
      'Orders the platform intent links. Unknown and duplicate targets are dropped. Elements uses a space-separated targets attribute.'
    ),
    apiRow(
      'labels',
      'Partial<Record<target, string>>',
      'English "Share on …" labels',
      'Localizes visible link text. Elements uses label-<target> attributes.'
    ),
    apiRow(
      'copy, copyLabel, copiedLabel, copyErrorLabel, recoveryLabel',
      'boolean | string',
      'true, "Copy link", "Link copied", "Could not copy the link", "Copy the link manually"',
      'Configures the reused CopyButton, including its manual-copy recovery field.'
    ),
    apiRow(
      'nativeShare, nativeShareLabel',
      'boolean | string',
      'false, "Share"',
      'Adds a hidden button revealed only where navigator.share exists. It sets aria-busy while pending, ignores user cancellation, and returns focus to the button when the share sheet leaves nothing focused. Elements uses native-share and native-share-label.'
    ),
    apiRow(
      'label, newTabLabel',
      'string',
      '"Share", "(opens in a new tab)"',
      'Names the group and appends a visually hidden new-tab hint to web intent links.'
    ),
    apiRow(
      'variant',
      '"inline" | "stacked"',
      '"inline"',
      'Wraps actions inline or stacks them full width. Narrow containers stack automatically.'
    ),
    apiRow(
      'onShareStart / ui:share-start',
      '() => void',
      '-',
      'Signals that a native share began, before the share sheet opens. A press on a pending share signals nothing. React uses the callback; Astro dispatches a bubbling event from the button and Elements from the host.'
    ),
    apiRow(
      'onShareResult / ui:share-result',
      '"shared" | "aborted" | "failed" | "unsupported"',
      '-',
      'Reports the native share outcome after any focus return. React uses the callback; Astro and Elements dispatch a bubbling event with a { result } detail, which readLumenShareResult from @santi020k/lumen-core reads.'
    )
  ],
  Testimonial: [
    apiRow('author', 'string', 'required', 'Names the quoted person in the figure caption.'),
    apiRow(
      'authorRole, context',
      'string',
      '-',
      'Job title and relationship or company. Elements uses author-role. An ARIA role passes through to the figure.'
    ),
    apiRow(
      'children / quote',
      'slot / ReactNode / Elements light DOM or quote attribute',
      '-',
      'The quote inside a native blockquote. The Elements quote attribute is rendered as plain text.'
    ),
    apiRow(
      'cite',
      'HTTP(S) URL or local absolute path',
      '-',
      'Source URL on the blockquote. Unsafe destinations are dropped.'
    ),
    apiRow(
      'lang',
      'BCP 47 language tag',
      'inherited',
      'Marks the quote language on the blockquote. Elements uses quote-lang.'
    ),
    apiRow(
      'avatarSrc, initials',
      'string',
      '-',
      'Decorative Avatar with empty alt, hidden from assistive technology because the caption names the person.'
    ),
    apiRow('featured', 'boolean', 'false', 'Larger editorial type and a muted surface for a lead testimonial.')
  ],
  TestimonialGroup: [
    apiRow(
      'layout',
      '"spotlight" | "grid"',
      '"spotlight"',
      'Spotlight features the first testimonial beside a stacked column; grid gives equal weight. Both collapse to one column at narrow widths.'
    ),
    apiRow(
      'items',
      'TestimonialItem[]',
      '-',
      'Renders Testimonial children from data and sets exact --ui-testimonial-count and --ui-testimonial-rows values. Without items, slotted children use a CSS row fallback for up to seven items.'
    ),
    apiRow(
      'label',
      'string',
      '-',
      'Names the group as a region landmark. Without a label the group stays a plain container.'
    )
  ],
  TextRoll: [
    apiRow(
      'text',
      'string',
      '-',
      'The label. Rendered as plain text; chars mode adds one visually hidden readable copy and hides the decorative glyphs. Chars mode needs it.'
    ),
    apiRow(
      'children / default slot',
      'text or inline content',
      '-',
      'Rich label content, used when text is unset. It always rolls as one line: text and styled inline text get the incoming copy, while icons move with the line without one.'
    ),
    apiRow(
      'mode',
      '"line" | "chars"',
      '"line"',
      'Line rolls the whole label on one line; chars rolls each grapheme with a stagger. Chars falls back to line for labels over 160 glyphs. Use short labels: while motion is active a label wider than its control is clipped rather than wrapped.'
    ),
    apiRow('stagger', 'number (ms)', '18', 'Delay between glyphs in chars mode, clamped to 0–60.'),
    apiRow(
      'trigger',
      'nearest a, button, or [data-ui-text-roll-trigger]',
      '-',
      'Hover rolls only for fine pointers; keyboard focus-visible always rolls. Reduced motion and forced colors show the plain label.'
    )
  ],
  Parallax: [
    apiRow(
      'as',
      '"div" | "figure" | "section"',
      '"div"',
      'Sets the semantic root. The React root is a div and the Elements root is the element itself.',
      ['astro']
    ),
    apiRow(
      'from',
      "number (% of each child's height)",
      '-6',
      'Starting vertical offset of every direct child as the root enters the viewport, clamped to -50–50. Non-finite values use the default.'
    ),
    apiRow(
      'to',
      "number (% of each child's height)",
      '6',
      'Ending vertical offset as the root leaves the viewport, clamped to -50–50. A column that drifts up past copy uses from={0} to={-20}. Keep unclipped drift modest: a moving child paints above its neighbors and can cover their links.'
    ),
    apiRow(
      'zoom',
      'number',
      '1',
      'Constant scale of every direct child, clamped to 1–1.5, so a clipped image keeps covering its frame while it moves. Cover the travel with at least 1 + 2 × the largest offset (for example zoom={1.08} for ±3), so clipped offsets beyond ±25 cannot stay covered. Without clip, zoom can widen the page; pair it with clip.'
    ),
    apiRow(
      'clip',
      'boolean',
      'false',
      "Clips the moving children to the root's box for framed images. Elements use the boolean clip attribute."
    ),
    apiRow(
      'children',
      'block or replaced direct children',
      'required',
      'Every direct child moves with the individual translate and scale properties, so the observed root never moves. Inline boxes and display: contents wrappers do not move, so use block content or media such as img and svg, and give a picture display: block. A figcaption or a nested Parallax root stays put. Lumen owns translate, scale and animation on direct children; wrap a child that already sets them or runs its own animation, such as a ScrollReveal. Parallax follows its nearest scroll container, so an overflow: hidden ancestor stops it.'
    ),
    apiRow(
      'scroll-driven animation / reduced motion',
      'view-timeline on the root, range cover',
      '-',
      'Pure CSS with no runtime. Children stay in place where scroll-driven animations are unsupported, under the system reduced-motion preference, and inside a data-ui-motion="reduce" ancestor. Under either reduced-motion signal the zoom is dropped too, so media shows whole. Content order, reading order and focus never change.'
    ),
    apiRow(
      'CSS variables',
      '--ui-parallax-from / --ui-parallax-to / --ui-parallax-zoom',
      'set from props',
      'Written on the root from the clamped props. Prefer the props; .ui-parallax and .ui-parallax--clip are the documented class hooks.'
    )
  ],
  ViewProgress: [
    apiRow(
      'data-curve',
      'top | bottom | both',
      '-',
      'Draws an elliptical edge that flattens as it moves up the viewport. Each edge follows its own position.'
    ),
    apiRow(
      'data-surface',
      'canvas | surface | surface-muted',
      'canvas',
      'Uses a theme background for a curved section.'
    ),
    apiRow(
      'Curve lengths',
      '--ui-curve-depth, --ui-curve-rest, --ui-curve-range, --ui-curve-overlap',
      '-',
      'Set the deep and shallow radii, scroll distance and overlap in CSS length units. Leave room for controls on the preceding section.'
    ),
    apiRow(
      'as',
      '"div" | "section" | "article"',
      '"div"',
      'Sets the semantic root. The React root is a div and the Elements root is the element itself.',
      ['astro']
    ),
    apiRow(
      'range',
      '"cover" | "contain" | "entry" | "exit"',
      '"cover"',
      "Selects the part of the root's pass through the viewport that maps to 0–1. Unknown values use cover. Adds the matching .ui-view-progress--{range} class."
    ),
    apiRow(
      'CSS variables',
      '--ui-view-progress: registered <number>, 0–1, not inherited',
      '1',
      'Runs from 0 to 1 on the root itself while it crosses the viewport, with no JavaScript. Style the root through class with calc(), for example calc((1 - var(--ui-view-progress)) * 4rem). Because it is not inherited, only the root restyles; a descendant opts in with --ui-view-progress: inherit.'
    ),
    apiRow(
      'static state / reduced motion',
      'system preference or data-ui-motion="reduce"',
      '1',
      'Rests at 1 where scroll-driven animations are unsupported and under reduced motion. Design the 1 state as the intended static appearance and keep text readable at every value.'
    ),
    apiRow(
      'CSS hooks',
      '.ui-view-progress / .ui-view-progress--cover | --contain | --entry | --exit',
      '-',
      'Class hooks on the root. Target the root through your own class rather than these hooks when styling a scrubbed frame.'
    )
  ],
  SourceCitation: [
    apiRow(
      'href, label',
      'string',
      'required',
      'Provides a meaningful source link. Unsafe destinations render a text label without a link.'
    ),
    apiRow(
      'destination policy',
      'HTTP(S) URL or local absolute path',
      '-',
      'Rejects executable schemes, credentials, protocol-relative paths, control characters, and backslashes.'
    ),
    apiRow('target', 'native anchor target', 'same context', 'External new-tab links carry noopener noreferrer.')
  ],
  StreamMessage: [
    apiRow('label', 'string', 'Assistant', 'Names the message article.'),
    apiRow(
      'status',
      '"idle" | "streaming" | "complete" | "error" | "canceled"',
      '"idle"',
      'Marks the content busy during streaming without announcing every token.'
    ),
    apiRow('statusLabel', 'string', 'required', 'Announces a localized state change separately from streamed content.'),
    apiRow(
      'content / text',
      'children / Elements text property',
      '-',
      'Applications render or append safely parsed content. Elements text replaces the content with plain text; the library never parses provider HTML.'
    ),
    apiRow(
      'actions, sources',
      'named Astro/Elements slots or ReactNode props',
      '-',
      'Composes retry, stop, copy, and source citation controls owned by the application.'
    )
  ],
  ToolActivity: [
    apiRow(
      'label, statusLabel',
      'string',
      'required',
      'Names the actual application tool step and its localized status.'
    ),
    apiRow(
      'status',
      '"queued" | "running" | "success" | "error" | "canceled"',
      '"queued"',
      'Application-owned execution state.'
    ),
    apiRow(
      'open',
      'boolean',
      'false',
      'Controls a native keyboard-operable disclosure. Children describe observable tool results.'
    )
  ],
  Reasoning: [
    apiRow(
      'label',
      'string',
      'required',
      'Summary text, such as "Thinking…" or "Thought for 12 seconds". Localize it and update it with the status.'
    ),
    apiRow(
      'status',
      '"idle" | "streaming" | "complete" | "error" | "canceled"',
      '"complete"',
      'Opens the disclosure while streaming and marks the content busy. The content is never a live region.'
    ),
    apiRow(
      'collapseOnComplete',
      'boolean',
      'true',
      'Closes the disclosure once when streaming ends, unless the person opened or closed it. Elements uses collapse-on-complete.'
    ),
    apiRow('open', 'boolean', 'open while streaming', 'Sets the initial state. A toggle by the person always wins.', [
      'astro',
      'elements'
    ]),
    apiRow(
      'defaultOpen',
      'boolean',
      'open while streaming',
      'Sets the initial state. A toggle by the person always wins.',
      ['react']
    ),
    apiRow('children', 'reasoning content', '-', 'Plain or safely rendered reasoning text from the application.')
  ],
  MessageActions: [
    apiRow(
      'messageId',
      'string',
      'required',
      'Identifies the message in retry and feedback details. An empty ID disables Retry and rating. Elements uses message-id.'
    ),
    apiRow(
      'copyValue',
      'string',
      '-',
      'Text the Copy action writes to the clipboard. Omit it to leave Copy out. Elements uses copy-value.'
    ),
    apiRow('retry', 'boolean', 'false', 'Shows Retry, which requests a new response.'),
    apiRow(
      'showFeedback',
      'boolean',
      'true',
      'Shows the Good response and Bad response pair. Elements uses show-feedback.'
    ),
    apiRow(
      'feedback',
      '"positive" | "negative"',
      'unrated',
      'The current rating, shown as the pressed button. The root updates it unless ui:message-feedback is canceled.',
      ['astro', 'elements']
    ),
    apiRow(
      'feedback / defaultFeedback',
      '"positive" | "negative" | null',
      'unrated',
      'Pass feedback with onFeedback to control the rating, or defaultFeedback to start uncontrolled.',
      ['react']
    ),
    apiRow(
      'disabled',
      'boolean',
      'false',
      'Turns off Retry and rating, for example while the answer streams. Copy stays available.'
    ),
    apiRow('label', 'string', 'Message actions', 'Names the action group.'),
    apiRow(
      'copyLabel, copiedLabel, copyErrorLabel, retryLabel, positiveLabel, negativeLabel',
      'string',
      'Copy, Copied, Could not copy, Retry, Good response, Bad response',
      'Localizes the accessible names. The buttons show icons and keep these labels as names. Elements uses kebab-case attributes.'
    ),
    apiRow(
      'onRetry / ui:message-retry',
      '{ messageId: string }',
      '-',
      'React callback or bubbling runtime event. The application regenerates the response.'
    ),
    apiRow(
      'onFeedback / ui:message-feedback',
      '{ messageId: string; value: "positive" | "negative" | null }',
      '-',
      'React callback or cancelable runtime event. The application stores the rating and asks any follow-up question.'
    ),
    apiRow('children', 'extra actions', '-', 'Adds application actions after the built-in buttons.')
  ],
  PromptSuggestions: [
    apiRow(
      'suggestions',
      '{ label: string; value?: string }[]',
      'required',
      'Starter prompts. value defaults to label, and blank labels are skipped. Nothing renders without suggestions or children.'
    ),
    apiRow(
      'target',
      'id',
      '-',
      'The id of a PromptComposer textarea or form. Choosing a suggestion fills it and moves focus to the text.'
    ),
    apiRow(
      'submitOnSelect',
      'boolean',
      'false',
      'Submits the composer after filling it. Use it only for prompts that are complete. Elements uses submit-on-select.'
    ),
    apiRow('disabled', 'boolean', 'false', 'Disables every suggestion.'),
    apiRow('label', 'string', 'Suggested prompts', 'Names the suggestion group.'),
    apiRow(
      'onSuggestionSelect / ui:prompt-suggestion',
      '{ value: string }',
      '-',
      'React callback or cancelable runtime event. Cancel the event to handle the prompt yourself instead of filling the composer.'
    )
  ],
  VisuallyHidden: [
    apiRow(
      'focusable',
      'boolean',
      'false',
      'Reveals the content on focus for keyboard-accessible skip or helper controls.'
    ),
    apiRow('children', 'phrasing content', 'required', 'Provides content for assistive technology.')
  ],
  WorkspacePanel: [
    apiRow(
      'title',
      'string | ReactNode / title slot',
      'required',
      'Names the panel. The section is labelled by this heading.'
    ),
    apiRow('description', 'string | ReactNode / description slot', '-', 'Adds a supporting sentence under the title.'),
    apiRow(
      'actions',
      'ReactNode / actions slot',
      '-',
      'Places controls, such as a filter or a primary action, at the end of the header.'
    ),
    apiRow(
      'layout',
      '"stack" | "rail"',
      '"stack"',
      'rail puts the header beside the body once the panel itself is 56rem wide, so give it a width from its parent. stack keeps the header on top.'
    ),
    apiRow('padded', 'boolean', 'false', 'Spaces a group of controls or cards inside the body.'),
    apiRow(
      'headingLevel',
      '1 | 2 | 3 | 4 | 5 | 6',
      '2',
      'Chooses the heading element. Values outside 1 to 6 are clamped.'
    ),
    apiRow('children', 'default slot', '-', 'The panel content.'),
    apiRow(
      'heading, description, heading-level (Elements)',
      'attributes',
      '-',
      'lumen-workspace-panel generates the header text from these attributes when you do not author the title as a data-slot child. Author the header to add actions.'
    )
  ]
} satisfies Record<LumenComponentName, readonly ComponentApiRow[]>

const componentGuidanceByName: Partial<Record<string, ComponentGuidance>> = {
  Form: {
    when: 'Use around fields that submit together. Set fieldVariant and labelPlacement here once, so every field in the form shares one look.',
    distinction:
      'Outline suits most forms. Use filled for short public forms, underline for editorial pages, soft for friendly sign-up and onboarding forms, inset for dense tools and settings panels, and quiet only for editing content that already exists, because an empty quiet field is hard to find.'
  },
  FieldGroup: {
    when: 'Use for a few short fields people read as one thing, such as card details, an address or a date range.',
    distinction:
      'Use FormSection to split a long form into titled parts, and InputGroup to attach a prefix, unit or button to a single input.'
  },
  FormSection: {
    when: 'Use in settings and long forms where each part needs a title and a sentence of context.',
    distinction:
      'Use SettingsRow when each setting is one control that applies on its own, and FieldGroup for short fields that belong in one frame.'
  },
  FormActions: {
    when: 'Use as the last child of a form for its submit and cancel buttons. Add sticky when the form is taller than the screen.',
    distinction:
      'Use DialogFooter inside a Dialog and SelectionBar for actions on selected rows. FormActions only lays out buttons; saving stays in your form.'
  },
  ChoiceList: {
    when: 'Use for three or more options that need a description, such as plans, delivery methods or permissions.',
    distinction:
      'Use tile cards when a picture helps people choose, chip cards for short labels, and Select when the list is long and needs no description.'
  },
  Particles: {
    when: 'Keep it only where a Lumen 7 page already uses it. It is deprecated, and it still works for the rest of Lumen 7.',
    distinction:
      'Use DotField for new work. It replaces the drifting particles, keeps its content readable by assistive technology and follows the page theme.'
  },
  DotField: {
    when: 'Use behind a hero, an empty state or a closing section that needs texture without competing with its text. One field per screen is enough.',
    distinction:
      'It is decoration, so it says nothing to assistive technology. Use VisualEffect for gradients, grain and borders, and DotSurface when the dots stand for something that is loading.'
  },
  DotSurface: {
    when: 'Use when one object takes a moment to appear or be confirmed, such as adding a payment card, importing a file or issuing a ticket.',
    distinction:
      'Use Skeleton for page content that loads in ordinary requests, Progress when you can measure the task, and DotStatus for a small indicator. Always pass a label, because the dots alone say nothing to a screen reader.'
  },
  DotVeil: {
    when: 'Use to keep a spoiler, a quiz answer or a guest Wi-Fi password out of view until someone asks for it.',
    distinction:
      'It hides content from view and does not protect it, because the page contains it. Use SecretValue for a value that must not be in the page, Collapsible for extra detail that needs no cover, and DotSurface for content that is still loading.'
  },
  DotStatus: {
    when: 'Use for a short task that ends in success or failure, such as saving, syncing or verifying, inside a button, a row or a card.',
    distinction:
      'Use Spinner for a plain wait with no result, StatusDot for a lasting state and Progress for a measured task. Pair the check or cross with text when the result matters.'
  },
  DotBorder: {
    when: 'Lights a dotted perimeter around content on hover and keyboard focus.',
    distinction: 'Wrap a single action. Its normal focus ring stays visible.'
  },
  DotBurst: {
    when: 'Sends a brief spray of dots from an action when activated.',
    distinction: 'Wrap an action for immediate feedback. For async work, use DotStatus to report the outcome.'
  },
  DotConstellation: {
    when: 'Groups links or buttons into an interactive map of connected dots.',
    distinction:
      'Pass named buttons or links with data-dot-group. Filter with hidden and keep the labels as a list fallback.'
  },
  DotDrawing: {
    when: 'Turns a pointer or keyboard sketch into dots and exportable SVG path data.',
    distinction: 'Use arrows to move, Space to toggle a point and Delete to clear. Listen for ui:dot-drawing-change.'
  },
  DotScroll: {
    when: 'Moves dots between SVG outlines as the page scrolls.',
    distinction: 'Use when the reading position controls the shape. Use DotMorph for a single changing icon.'
  },
  DotCounter: {
    when: 'Displays a number that reforms from dots when its value changes.',
    distinction:
      'Keep the same root mounted and update value for a running count. Use AnimatedNumber for ordinary digits.'
  },
  DotDissolve: {
    when: 'Scatters a surface into dots on hover or focus and restores it on exit.',
    distinction: 'Wrap an illustration or preview. Keep interactive labels outside the dissolving surface.'
  },
  DotMagnet: {
    when: 'Pulls dotted lettering toward the pointer and scatters it on press.',
    distinction: 'Use on short playful words. Drag or tap to scatter the dots and release to see them return.'
  },
  DotPageTransition: {
    when: 'Moves dots between the outgoing and incoming page titles.',
    distinction:
      'Pass the previous short title as from and the destination as text. Update text on a persistent root for in-place changes.'
  },
  DotPoster: {
    when: 'Draws a repeatable composition of flowing dot ribbons from a seed.',
    distinction: 'Use a stable article slug or project key. The same seed preserves the composition across visits.'
  },
  DotReadingProgress: {
    when: 'Lights up a row of dots as the reader moves through a document.',
    distinction: 'Place in a sticky header. Pass the article ID as target or omit it for the whole page.'
  },
  DotReveal: {
    when: 'Assembles visible content through a field of expanding dots.',
    distinction: 'Wrap a live preview or an image. Change phase to replay the reveal after an update.'
  },
  DotScramble: {
    when: 'Resolves a shuffled grid of dotted letters into a readable word.',
    distinction: 'Use for a short title. The actual text stays selectable throughout.'
  },
  DotTicker: {
    when: 'Loops a dotted line of text across the available width.',
    distinction: 'Pair with MotionToggle. Hover to pause or use reduced motion for a still line.'
  },
  DotTypography: {
    when: 'Draws responsive multiline headings in dots using the surrounding font.',
    distinction: 'Use a heading as the parent. Constrain the measure for automatic wrapping or insert a line break.'
  },
  DotScene: {
    when: 'Combines multiple particle layers on one responsive canvas.',
    distinction: 'Supply a scenes array and up to three background layers in config.'
  },
  DotSequence: {
    when: 'Moves particles between a sequence of shapes, words and images.',
    distinction: 'Use scenes with playback set to loop, once, reverse or ping-pong.'
  },
  DotGeometry: {
    when: 'Projects rotating three-dimensional shapes into dots.',
    distinction: 'Set pattern to torus, sphere, helix, terrain or galaxy.'
  },
  DotAudio: {
    when: 'Paints a particle wave from audio levels.',
    distinction: 'Supply levels between zero and one and seconds equal to the recording length.'
  },
  DotPhysics: {
    when: 'Moves particles in response to pointer forces.',
    distinction: 'Choose ripple, magnet, repel, explode, swirl or attract with gesture.'
  },
  DotIllustration: {
    when: 'Draws a reusable dotted illustration.',
    distinction: 'Choose dashboard, phone, code, book, palette or layers with pattern.'
  },
  DotGradient: {
    when: 'Blends color stops through a moving dot field.',
    distinction: 'Give colors an array of two to six hexadecimal colors.'
  },
  DotSignature: {
    when: 'Captures handwriting as a dotted trace.',
    distinction: 'Draw with a pointer or provide text in config. Delete clears the trace.'
  },
  AnimationTimeline: {
    when: 'Arranges draggable scenes along a playback range.',
    distinction: 'Use data-scene on numbered buttons. Alt and the arrow keys request a move.'
  },
  KeyframeEditor: {
    when: 'Positions the playback position among property keyframes.',
    distinction: 'Supply a range and buttons for the saved property values.'
  },
  GradientEditor: {
    when: 'Previews a gradient from editable color stops.',
    distinction: 'Place labeled color pickers inside to update the live preview.'
  },
  CanvasToolbar: {
    when: 'Groups canvas actions with arrow key navigation.',
    distinction: 'Give each action a name and use Home or End to move between actions.'
  },
  PresetGallery: {
    when: 'Filters a collection of selectable visual presets.',
    distinction: 'Use a search input followed by buttons marked with data-preset.'
  },
  DotSpectrum: {
    when: 'Draws a flowing ribbon of dots in a gradient of theme colors.',
    distinction: 'Place this decorative wave away from reading text. DotField supports a quiet zone behind content.'
  },
  Thread: {
    when: 'Connect two live elements to show where an action takes effect.',
    distinction:
      'Place both endpoints and the thread inside a positioned parent. Keep action labels, results and focus on the controls. Use DotTrail for a fixed SVG path.'
  },
  DotTrail: {
    when: 'Traces an SVG path with a stream of fading dots.',
    distinction: 'Give a route in a 100 by 100 view box. Use DotCursor for free pointer movement.'
  },
  DotTransition: {
    when: 'Reveals updated content through an expanding pattern of dots.',
    distinction: 'Keep the wrapper mounted while changing its children. Use MotionGroup for list reordering.'
  },
  DotCursor: {
    when: 'Use for an optional pointer effect on a demo or illustration.',
    distinction:
      'DotField moves existing dots. DotCursor leaves the pointer visible and stays off for touch or reduced motion.'
  },
  DotMorph: {
    when: 'Use for a mark that changes with a choice, such as a favorite or a saved item.',
    distinction: 'DotShape takes inline SVGs or text. DotMorph takes path data and keeps its dot count across changes.'
  },
  DotText: {
    when: 'Use for one short display word or a number at a large size.',
    distinction:
      'Use regular text for paragraphs. DotText orders the arrival of the dots, while DotShape scatters them.'
  },
  DotShape: {
    when: 'Use for a milestone number, a version or a simple mark that deserves a moment, such as a member count or a launch page.',
    distinction:
      'Use AnimatedNumber for figures inside a dashboard and AnimatedLogo for a brand mark. Keep the text to a few characters; long text is easier to read as text.'
  },
  DotImage: {
    when: 'Use for one picture that deserves an entrance, such as a cover, a destination or a result that was just made.',
    distinction:
      'Use Image or CoverImage for pictures in lists and articles. One or two on a screen is enough, because each one reads and draws its picture.'
  },
  DotProgress: {
    when: 'Use for a goal people care about, such as savings, donations or seats, especially when part of it is on its way.',
    distinction:
      'Use Progress for a task the app is running, and Meter for a level in a compact row. Show the confirmed and pending amounts beside the dots and include both in valueLabel for screen readers.'
  },
  DotGlobe: {
    when: 'Use to show where a few routes go, such as trips taken and planned, on a page with room for one large drawing.',
    distinction:
      'Use WorldMap when people choose or compare countries, because a globe hides half of them. The routes are also a list for screen readers, so keep the names clear.'
  },
  DotFlow: {
    when: 'Use to show how one total splits, such as a month of income going to rent, savings and food.',
    distinction:
      'Use BarChart or PieChart to compare exact shares, and Table when people need every number. Keep it to about seven amounts on each side so the labels fit.'
  },
  DotChart: {
    when: 'Use when each dot is one thing people can picture, such as a guest, an order or a ticket, and they want to ask more than one question of the same list.',
    distinction:
      'Use BarChart for totals that change over time or have thousands of items. The counts are text, so the chart still answers the question without color.'
  },
  VoiceRecorder: {
    when: 'Use for a short voice note in a message or feedback form. Include a text field so anyone can respond without a microphone.',
    distinction:
      'Use DotWave for playback alone. VoiceRecorder asks for microphone access after a press and prepares a WAV file for the surrounding form. Use HTTPS or localhost. The recorder never uploads a file on its own.'
  },
  DotWave: {
    when: 'Use for one recording that people play on the page, such as a voice note, a field recording or a short episode.',
    distinction:
      'Use the browser’s audio controls for a long list of sounds. Give a transcript beside the player when the recording has speech.'
  },
  MotionToggle: {
    when: 'Use on any page with motion that starts on its own and lasts more than five seconds, such as a DotField, a Marquee or an animated map.',
    distinction:
      'It covers people who have not turned on reduced motion in their system; that setting always wins and hides the toggle. Marquee’s own pause control stops one band.'
  },
  CopyButton: {
    when: 'Use for copying links, commands, identifiers, or arbitrary text. Prefer this over a Button with a custom clipboard handler so success, failure, announcements, and manual recovery stay consistent.',
    distinction:
      'Name what was copied with label, copiedLabel, and errorLabel; match custom visible slots to those labels. Feedback animates subtly unless reduced motion is requested. Set recoveryLabel for clipboard denial, and place each action in a vertical Stack so its recovery field stays beside that action. Use target for a changing input or textarea value, value for supplied text, and Code for actual code examples.'
  },
  ReorderableList: {
    when: 'Use when people set the order of a short list, such as photos in a gallery, steps, or priorities. Every item gets a drag handle that also works by keyboard, and moveButtons adds one-step buttons for people who cannot drag.',
    distinction:
      'Use KanbanBoard to move cards between columns and VirtualList for long lists. Persist the new order yourself from onReorder or ui:reorder.'
  },
  SelectionBar: {
    when: 'Use with a multi-select list, table, or grid to show how many items are selected and offer bulk actions such as Download or Delete.',
    distinction:
      'Use Toolbar for actions that are always available. The page owns the selection: clear it on onClear or ui:selection-clear and pass the new count. Keep the bar after the list so it never hides the last items.'
  },
  SecretValue: {
    when: 'Use to show a stored credential, PIN, or key that people reveal only when needed. Load the value on reveal so the page source never contains it; the hidden state removes it from the DOM and accessibility tree.',
    distinction:
      'Use PasswordField when people enter a secret, and DotVeil for page content that only needs to stay out of view. Embedding a server-rendered value with embedValue puts it in page source, and a revealed value is readable by page scripts, including ui:copy-success listeners. Set dots to draw the mask as loose dots.'
  },
  InlineEdit: {
    when: 'Use to change one value where people read it, such as a project name or description on a details page. Each save is its own change, and focus returns to Edit afterward.',
    distinction:
      'Use a Form with Input or Textarea when several fields are saved together, need a review step, or should work without JavaScript. InlineEdit checks the value and reports the change; the application saves it and shows the previous value again when the request fails.'
  },
  Reasoning: {
    when: 'Use to show model reasoning above its answer. It opens while the status is streaming and closes once the answer is ready, unless the person already opened or closed it.',
    distinction:
      'Use ToolActivity for one tool step and StreamMessage for the answer. Reasoning content is never announced token by token; announce progress once through the StreamMessage statusLabel.'
  },
  MessageActions: {
    when: 'Use under an assistant response for Copy, Retry, and a good or bad rating. Disable it while the answer streams; Copy stays available.',
    distinction:
      'Retry and rating only report intent. The application regenerates the response, stores the rating, and asks any follow-up question. Use ApprovalCard for a decision about a proposed action.'
  },
  PromptSuggestions: {
    when: 'Use above a PromptComposer in an empty conversation to offer a few starter prompts. Choosing one fills the composer, so people can edit the prompt before sending it.',
    distinction:
      'Set submitOnSelect only when a suggestion is complete on its own. Use Command for searchable actions and Button for actions that do not write a prompt.'
  },
  CalendarHeatmap: {
    when: 'Use for daily observations where calendar position reveals a pattern. Supply strict date-only identities and an inclusive date range; missing days remain unavailable.',
    distinction:
      'Use Heatmap for an arbitrary matrix or LineChart for precise elapsed-time comparison. Format date-only identities with an explicit time zone to avoid shifting a day.'
  },
  FunnelChart: {
    when: 'Use to compare nonnegative counts across ordered stages for a consistent cohort and time window. The supplied stage order is retained.',
    distinction:
      'Use BarChart for unrelated categories. The application defines conversion rates, cohort membership, and aggregation; Lumen does not infer them.'
  },
  BoxPlot: {
    when: 'Use to compare precomputed distributions: quartiles, a median, whisker bounds, and explicit outliers. Apply the same statistical method to every group.',
    distinction:
      'Use Histogram to show bin counts or RangeChart for low/high intervals. min and max are whisker bounds; a custom domain must also enclose outliers.'
  },
  LollipopChart: {
    when: 'Use for one value per category when ranking or comparing magnitudes on a shared zero-based scale. The application owns row order; sort before passing data.',
    distinction:
      'Use DumbbellChart for paired observations and BarChart for grouped or stacked series. Keep null measurements distinct from zero, and retain the exact data disclosure.'
  },
  DumbbellChart: {
    when: 'Use to compare two observations per category in the same unit. Name both endpoints with referenceLabel and valueLabel; outlined and filled dots distinguish their roles.',
    distinction:
      'Use LineChart for a sequence of observations and BulletChart for one value against a target. A missing endpoint stays unavailable and does not produce a connector.'
  },
  BulletChart: {
    when: 'Use to compare a measured value with a target and optional labeled performance ranges. Describe the unit and period, and keep the actual value distinct from a percent-of-target score.',
    distinction:
      'Use DumbbellChart to compare pairs across categories. An explicit bullet domain must contain zero, the actual, the target, and every range end; ranges do not infer success or failure.'
  },
  Card: {
    when: 'Use for a distinct content surface. Card owns its inset and the gap between its visible parts; choose compact, comfortable or spacious density.',
    distinction:
      'Use Stack for unframed content groups. Use CardHeader, CardContent and CardFooter without extra external margins; nest Stack inside the body and let footer actions wrap. Card permits interactive overflow; use AspectRatio for media clipping. Use glass, glass="subtle" or glass="strong" instead of the removed variant="glass".'
  },
  Stack: {
    when: 'Use for a sequence of related content or controls. The parent owns sibling spacing; choose related, group or section gaps by content relationship.',
    distinction:
      'Use Grid for multiple columns and Field for label/control/feedback. Keep text rhythm inside Prose or Typography rather than adding another sibling gap.'
  },
  Grid: {
    when: 'Use for responsive peer groups in columns. Keep columns="auto" and choose a minimum item width based on content so the grid adapts to its container, including narrow cards and sidebars.',
    distinction:
      'Numeric columns stay fixed at every width. For an explicit one-column phone layout and three-column desktop layout, apply a class with your own grid-template-columns media or container query. Use Stack with wrap for wrapping actions. Grid owns sibling gaps; keep surface padding inside each Card.'
  },
  Accordion: {
    when: 'Use for a list of related sections when people may open and compare more than one section. Use the flush variant for content-led lists, or the hairline variant with the plus icon for FAQs.',
    distinction:
      'Use Collapsible for one standalone disclosure rather than a coordinated group. Give child details the same native name when only one section should remain open.'
  },
  Alert: {
    when: 'Use for a status or outcome that should remain visible near the content it affects.',
    distinction: 'Use Toast for temporary feedback, Callout for editorial emphasis, or Note for supporting context.'
  },
  AlertDialog: {
    when: 'Use before an irreversible or high-impact action that requires an explicit decision.',
    distinction: 'Use Dialog for ordinary focused tasks and Popconfirm for a compact confirmation beside its trigger.'
  },
  Autocomplete: {
    when: 'Use when people may type any value but benefit from browser-native suggestions.',
    distinction: 'Use Combobox when the value must come from a managed option list with richer keyboard behavior.'
  },
  Badge: {
    when: 'Use as an inline label for status, category, plan, or other compact metadata. Add dot to lead a status label with a dot in the same tone.',
    distinction:
      'Use FloatingBadge for an overlaid notification count, Pill for a label with an attached count, or Marker for dot-led status text without a badge surface.'
  },
  Banner: {
    when: 'Show an announcement or archive notice across a page.',
    distinction: 'Use Callout for guidance inside an article and Alert for feedback about an action.'
  },
  BarChart: {
    when: 'Use to compare categories, rankings, or discrete periods from already-aggregated values.',
    distinction: 'Use LineChart for continuous ordered trends and Sparkline for a compact trend attached to one metric.'
  },
  Bubble: {
    when: 'Use for the visible text container of one chat message or short comment.',
    distinction: 'Use Message to compose the full row, including avatar, author, timestamp, and a Bubble.'
  },
  Button: {
    when: 'Use for an action that changes application state or submits a form. Choose variant for prominence, then add tone="danger" or tone="success" when the action has semantic meaning.',
    distinction:
      'Use ButtonLink for navigation. Tone works independently of variant. variant="ghost" tone="danger" gives a quiet destructive action. The destructive variant remains supported; styling does not add confirmation or authorization.'
  },
  ButtonLink: {
    when: 'Use for navigation with button emphasis. Astro and React share lumenButtonLinkPresets for arrows, external links and icon links.',
    distinction: 'Use Button for an action that changes state and Link for ordinary inline navigation.'
  },
  Callout: {
    when: 'Use to pull an important explanation, caveat, or instruction out of surrounding prose.',
    distinction:
      'Use Alert for a system status or outcome. Add a label to name a compatibility, scope or related-reading aside.'
  },
  Collapsible: {
    when: 'Use for one optional region such as advanced settings, details, or filters.',
    distinction: 'Use Accordion when several related disclosures need shared structure.'
  },
  Combobox: {
    when: 'Use for a searchable list of options when people need to find and select a value by typing. Set mode="select" to submit the chosen option’s value instead of the typed text. The option list opens below the field inside the nearest scrolling ancestor. It extends a Dialog’s scroll area, but an ancestor with overflow: hidden clips it.',
    distinction: 'Use Select for selection without text search or Autocomplete when free-form values are allowed.'
  },
  ContextNavigation: {
    when: 'Use below a primary header when links change with the selected product, platform, workspace, or documentation scope.',
    distinction:
      'Use NavigationMenu alone for one flat group of links, Tabs for switching content without navigation, or Sidebar for deeper long-form navigation.'
  },
  DataTable: {
    when: 'Use for records generated from columns and rows that need sorting, row selection, expandable details, or loading and empty states.',
    distinction:
      'DataTable does not filter or search. Pair it with FilterBar and filter the rows in your application, or use React DataTableView for search, filters and pagination. Use Table for authored rows and columns, and TreeGrid for hierarchical rows.'
  },
  Dialog: {
    when: 'Use for a task or decision that interrupts the page. Dialog centers by default. The layout="responsive" option switches to a bottom drawer at 40rem or less. Use layout="fullscreen" to fill the viewport.',
    distinction:
      'Use AlertDialog for risky decisions, Sheet or Drawer for side panels, and Popover for hints. Dialog scrolls in the top layer. Nested DropdownMenu, Popover and DatePicker panels also use that layer. Select and Combobox lists scroll with Dialog.'
  },
  DialogForm: {
    when: 'Use for a short form inside Dialog or AlertDialog, such as renaming or creating a record. It blocks every way to close the dialog while the request runs, fills the ErrorSummary, focuses the first error, and closes on success.',
    distinction:
      'Use Form for a form on the page. Use DialogBody with a footer submit button and the form attribute only when you need your own submission flow.'
  },
  Drawer: {
    when: 'Use for temporary controls or navigation that slide in from an edge, especially on compact screens.',
    distinction:
      'Use Sheet for a secondary detail workflow and Dialog for a centered, blocking task. For app navigation that is a Sidebar on wide screens, use Sidebar collapse="sheet" instead.'
  },
  ErrorState: {
    when: 'Use when a page or region cannot show its primary content and needs a visible recovery path. Set kind="not-found" with homeHref for a 404 page.',
    distinction:
      'Use FieldError or ErrorSummary for validation, Alert when content remains available, Toast for brief non-blocking feedback, and Empty for a successful result with no data. In React, use ErrorBoundary instead of a hand-written class boundary to show it for render errors.'
  },
  Eyebrow: {
    when: 'Use as a short contextual label immediately above a heading.',
    distinction: 'It styles a paragraph and does not replace a semantic heading or act as a status Badge.'
  },
  FeatureGrid: {
    when: 'Use on landing and overview pages to list three to twelve product features, each with a title, a short description, and an optional icon, index, or link.',
    distinction:
      'Use Grid for arbitrary layouts and Card for a single framed surface. FeatureGrid adds list semantics, feature anatomy, and a column cap that collapses on narrow containers.'
  },
  Field: {
    when: 'Use to group a form control with its label, description, and validation errors. Set label and Field renders and connects them; leave it out to compose Label and FieldError yourself.',
    distinction:
      'Use Field as the structural container and Input as the interactive control. Use Stack between separate fields; do not add another gap or child margin inside the same Field relationship.'
  },
  FloatingBadge: {
    when: 'Use for a high-emphasis count or notification positioned over an icon, avatar, or control.',
    distinction:
      'Unlike Badge, it has notification styling and sits over another control. Give the parent position: relative and set placement to pin the badge to a corner.'
  },
  Hero: {
    when: 'Use once at the top of a landing or marketing page to state the offer and its main call to action.',
    distinction:
      'Use PageHeader for the top of an app or docs view. Hero is a labelled region, not a header landmark. Set --ui-hero-title-size and --ui-hero-title-measure on the root to tune the headline. Use --ui-hero-padding-block for vertical padding and --ui-hero-gap for space between copy and media.'
  },
  HoverCard: {
    when: 'Use to preview richer information about a person, link, or object on hover and keyboard focus.',
    distinction:
      'Use Tooltip for a short label and Popover when the floating content contains actions or form controls.'
  },
  Input: {
    when: 'Use to capture short text, email, passwords, search terms, or numeric values.',
    distinction:
      'Use Input for the actual interactive form control, and Field to structurally group it with a label and helper text.'
  },
  Item: {
    when: 'Use to align a compact row of primary text, supporting metadata, badges, icons, or actions in a list or results view.',
    distinction:
      'Item provides visual layout only: it renders a div and adds no list semantics or interaction. Wrap it in a semantic list item when needed, and use a Link or Button for clickable behavior.'
  },
  LineChart: {
    when: 'Use to show how one or more ordered series change, including missing values and thresholds.',
    distinction:
      'Use BarChart for categorical magnitude comparisons and Sparkline when axes and exact values are unnecessary.'
  },
  Marker: {
    when: 'Keep it only where a Lumen 7 page already uses it. It is deprecated, and it still works for the rest of Lumen 7.',
    distinction: 'Use Badge with dot for a status label, or StatusDot beside plain text.'
  },
  Meter: {
    when: 'Use to show a measurement within a known range, such as storage, signal, or score.',
    distinction:
      'Use Progress for task completion; Meter represents a current quantity, not work advancing toward completion.'
  },
  NativeSelect: {
    when: 'Use when native platform behavior, mobile pickers, and minimal runtime are the priority.',
    distinction: 'Use Select for Lumen’s enhanced custom control or Combobox when people need to search the options.'
  },
  Note: {
    when: 'Keep it only where a Lumen 7 page already uses it. It is deprecated, and it still works for the rest of Lumen 7.',
    distinction: 'Use Callout, which takes the same label, and Alert for status that requires attention.'
  },
  PieChart: {
    when: 'Use for a part-to-whole breakdown with one series, non-negative values, and a small number of meaningful categories.',
    distinction:
      'Prefer the default donut for a center total. Use BarChart when precise comparison or more than roughly seven categories matters, and do not use PieChart for negative values or change over time.'
  },
  Pill: {
    when: 'Use for a rounded label that may include a separate trailing count.',
    distinction:
      'Use Badge for status variants, FloatingBadge for an overlaid notification, or TagGroup for interactive/removable tags.'
  },
  Popconfirm: {
    when: 'Use for a brief yes-or-no confirmation anchored directly to the action that triggered it.',
    distinction: 'Use AlertDialog when the consequence is serious enough to require a modal interruption.'
  },
  Popover: {
    when: 'Use for contextual floating content that may contain controls, actions, or a small form.',
    distinction: 'Use Tooltip for one short explanation and HoverCard for a read-only preview.'
  },
  Progress: {
    when: 'Use to communicate how much of a task, upload, or process has completed.',
    distinction:
      'Use ScrollProgress for document position, Meter for a stable measurement, Spinner for indeterminate short waits, or Skeleton while page structure is loading.'
  },
  Prose: {
    when: 'Use around rendered Markdown, CMS content, or other long-form content you do not style element by element.',
    distinction: 'Use Typography for a deliberately composed article surface with Lumen’s heading and paragraph rhythm.'
  },
  Schedule: {
    when: 'Use to arrange events across time slots, days, or resources when people need to review or change when work happens.',
    distinction:
      'Use Calendar for choosing dates and Agenda for a chronological list. Schedule is the time-grid surface for positioned events, conflicts, drag and drop, and rescheduling workflows.'
  },
  ScrollProgress: {
    when: 'Use on long reading surfaces when readers benefit from knowing how far they have moved through the current document.',
    distinction:
      'Use Progress for task completion supplied by application state. ScrollProgress derives its value from the document scroll position.'
  },
  Parallax: {
    when: 'Use for decorative depth on editorial sections, such as a framed photo that drifts inside its frame or a column that moves past copy while the section scrolls. For a framed photo, combine clip with a zoom that covers the travel, for example from={-3} to={3} zoom={1.08}.',
    distinction:
      'Use ScrollReveal or RevealGroup for a one-time entrance and ViewProgress to scrub your own styles on one element. Parallax owns translate, scale and animation on its direct children, so wrap a child that already uses them, and keep text readable at every offset.'
  },
  ViewProgress: {
    when: "Use when a single element should restyle itself as it crosses the viewport, such as flattening a sheet's top arc or fading a decorative band, without JavaScript.",
    distinction:
      'Use ScrollProgress for a visible reading-position indicator and Parallax to move content. ViewProgress renders nothing visible itself: style its root through class with calc() on --ui-view-progress, and make the value 1 the intended static appearance.'
  },
  PageHeader: {
    when: 'Use at the top of an app or docs view for the title, a short description, and page-level actions.',
    distinction:
      'Use SectionHeader inside the page and Hero for a landing page. In Astro and React PageHeader renders a header element with one heading; lumen-page-header has no landmark role, so wrap it in a header when it heads the page.'
  },
  WorkspacePanel: {
    when: 'Use to frame one area of an app view, such as a chart, a settings group, or a set of cards, with a title, a description, and its own controls.',
    distinction:
      'Use SectionHeader when the content needs a heading but no frame, and Card for a single item in a list. A rail panel moves its header beside the body from its own width, not the viewport.'
  },
  SectionHeader: {
    when: 'Use above a group of content inside a page, such as a list, table, or settings group, with an optional count and actions.',
    distinction:
      'It defaults to an h2 and a smaller title than PageHeader. Use Eyebrow alone when you only need a label above your own heading.'
  },
  SeatMap: {
    when: 'Use when people choose a seat by where it is: a cinema, a theater, a plane or bus, or a table. With capacity, use it to show how full a place is.',
    distinction:
      'With fewer than about 10 options and no layout to show, use Checkbox or Select. For general admission, ask how many places with NumberField. A selection is not a reservation: check and hold every seat on the server.'
  },
  Segmented: {
    when: 'Use for a small set of mutually exclusive views or values that should remain visible at once.',
    distinction:
      'Use RadioGroup for form choices, Select when space is limited, or ToggleGroup when multiple options may be active.'
  },
  Select: {
    when: 'Choose one value from a controlled list. Match the label’s for to the field’s id or set aria-label so the enhanced trigger and list reuse that name. The list opens below the field in the nearest scroll container. It extends a Dialog’s scroll area. An ancestor with overflow: hidden clips it.',
    distinction: 'Use NativeSelect for platform-native behavior and Combobox when the option list needs text search.'
  },
  SettingsRow: {
    when: 'Use for one preference in a settings page: a label and description on the start side and a Switch, Select, NativeSelect, Button, or Segmented control on the end side.',
    distinction:
      'Use Field for form inputs that stack a label above the control. For a titled group, place rows inside a Card under a SectionHeader; consecutive rows draw a separator between them.'
  },
  Sheet: {
    when: 'Use for secondary details or workflows that stay visually connected to the current page. Set side="start" for a start-edge panel such as filters.',
    distinction:
      'Use Drawer for navigation or filters that slide in, and Dialog for a centered task that demands focus.'
  },
  SearchDialog: {
    when: 'Use for site or documentation search opened from the header, where people type a query and follow a result to another page. Your app supplies the results from its own index or API; the dialog handles request order, cancellation, status announcements, and the keyboard model.',
    distinction:
      'Use Command for actions inside an app, Combobox to choose a value in a form, and SearchField on a search page that lists results in place. SearchDialog results are always links. Pair it with a SearchDialogTrigger so the search page stays reachable without JavaScript.'
  },
  SearchDialogTrigger: {
    when: 'Use in a SiteHeader or AppHeader to open a SearchDialog. It renders a link to your search page and becomes a button once the dialog is ready.',
    distinction:
      'A modified click, such as Ctrl+click, still follows the link. To open any other dialog, use a Button that targets a Dialog.'
  },
  Sidebar: {
    when: 'Use for app navigation beside the main content. Set collapse="sheet" and an id so a SidebarTrigger opens it as an off-canvas sheet below 48rem.',
    distinction:
      'Use SiteHeader for public website navigation and NavigationMenu for a horizontal link group. Do not build a mobile copy of the navigation from Sheet or Drawer.'
  },
  SidebarItem: {
    when: 'Use for each destination in a Sidebar navigation, with an optional icon, a secondary line, and a count.',
    distinction:
      'Place items inside a nav element in the Sidebar. For narrow screens, give the Sidebar collapse="sheet" and an id, and open it with a SidebarTrigger instead of copying the items into a Sheet.'
  },
  SidebarTrigger: {
    when: 'Use in the AppHeader leading slot to open a Sidebar with collapse="sheet" on screens narrower than 48rem. Add a second trigger with action="close" at the top of the Sidebar.',
    distinction:
      'It is hidden from 48rem, where the Sidebar stays in the page flow, and in browsers without popover support. Use Sheet or Drawer triggers for overlays that are not the app navigation.'
  },
  SiteFooter: {
    when: 'Use as the footer of a public website or documentation site, with link groups, a brand column, and a copyright row.',
    distinction:
      'Pure layout with no script. Put the copyright and credit line in colophon and legal links in legal. Use Separator and plain text for a short page footer inside an app.'
  },
  SiteFooterGroup: {
    when: 'Use for each titled column of links in a SiteFooter, such as Product, Company, or Resources.',
    distinction:
      'Pass links for plain destinations and li children for anything richer. Use SidebarItem or NavigationMenu for application navigation.'
  },
  SiteHeader: {
    when: 'Use as the top header of a public website or documentation site, with a logo, primary links, and actions such as ThemeToggle. Set collapse="sheet" to open the narrow-screen menu as an off-canvas sheet instead of below the brand.',
    distinction:
      'Use AppHeader for the top bar of an application shell and NavigationMenu for a standalone link group. Do not build a separate mobile menu from Dialog, Sheet, or Drawer; collapse="sheet" keeps one copy of the links. Without script the default panel keeps the navigation visible and wrapping, and a sheet still opens from its toggle.'
  },
  HeadingAnchor: {
    when: 'Use on h2–h6 section headings in documentation and long articles so readers can link to or copy a section URL.',
    distinction:
      'Without script it is a plain fragment link; with script a CopyButton copies the absolute URL. Use Anchor for an on-page table of contents and CopyButton for copying arbitrary values.'
  },
  LoadMore: {
    when: 'Use below a feed, search results, or a gallery to append the next page in place, with an optional infinite mode for casual browsing.',
    distinction:
      'Use Pagination when people need stable page URLs or to jump to a specific page. LoadMore only requests; your code fetches and appends items. Keep the button in infinite mode so keyboard and screen reader users can still reach the footer.'
  },
  PageNav: {
    when: 'Use at the end of a docs page, article, or case study to move to the previous or next page of a series.',
    distinction:
      'Pure layout with no script. Use Pagination for numbered result pages and Anchor for in-page section navigation. Arrows flip in right-to-left layouts.'
  },
  RouteProgress: {
    when: 'Use as a thin top bar while a page transition or route change loads, such as Astro View Transitions or a client router.',
    distinction:
      'Use ScrollProgress for reading position and Progress for a measured task. RouteProgress is indeterminate: it trickles toward the end until the navigation finishes, and it stays a static bar when the user prefers reduced motion.'
  },
  SkipLink: {
    when: 'Place it as the first focusable element in your root layout, before repeated header, menu, or sidebar navigation. It stays visually hidden until focused. The label wraps in narrow viewports and the shortcut appears immediately with reduced motion.',
    distinction:
      'This is an accessibility shortcut, not visible navigation. Point its href to the main content target; the first Tab reveals the link, and activating it moves focus past the repeated navigation.'
  },
  AppHeader: {
    when: 'Use as the top bar of an application shell, beside a Sidebar, with a SidebarTrigger, a title or Breadcrumb, status, and actions.',
    distinction: 'Pure layout with no script. Use SiteHeader for a public website header with collapsible navigation.'
  },
  InstallCommand: {
    when: 'Use for a single install or setup command on a landing page, README-style section, or getting-started step.',
    distinction:
      'Use managers for standard package commands, CodeTabs for custom command sequences, Terminal for output, and Code for source files.'
  },
  Terminal: {
    when: 'Use to show a short shell session: commands, their output, and comments, in a terminal window.',
    distinction:
      'Use InstallCommand for one command or its package-manager variants and Code for source files. Color never carries meaning alone; keep the status in the line text.'
  },
  SwipeCard: {
    when: 'Use to triage one item at a time with two choices, such as skip or save, in a deck or a review queue.',
    distinction:
      'Every swipe is also a visible button and an arrow key, so the gesture is never the only path. Use ApprovalCard for an explicit approve or reject decision and Button groups when the choices are not about the card itself.'
  },
  StatusDot: {
    when: 'Use to mark live, healthy, pending, or failing state beside text, inside a Badge, or in a sidebar row.',
    distinction:
      'Color alone never carries the status: keep visible text nearby or pass label. Use Spinner for an in-progress wait and Badge for a status that needs words.'
  },
  CharacterCount: {
    when: 'Use under an input or textarea with a soft length limit, such as a bio, review, or message, so people see how much room is left before they submit.',
    distinction:
      'It counts and announces only. Keep the limit in form validation and show the failure with FieldError. Avoid the native maxlength attribute when you want to show an over-limit state: it silently truncates pasted text and counts UTF-16 code units.'
  },
  Timer: {
    when: 'Use for a live countdown to a deadline or launch, or for time elapsed since a session, call, or job started.',
    distinction:
      'Use FormattedDate for a fixed date, AnimatedNumber for a one-off count-up, and Progress when the remaining work, not time, matters. Give the timer an aria-label so the running value has context.'
  },
  Spinner: {
    when: 'Use for a short wait when progress cannot be measured.',
    distinction:
      'Use Progress when completion can be quantified and Skeleton when reserving the shape of loading content.'
  },
  Sparkline: {
    when: 'Use beside a metric when a compact trend adds meaning and at least two valid samples exist.',
    distinction: 'Use LineChart when axes, multiple series, thresholds, exact values, or a data table are important.'
  },
  StatGroup: {
    when: 'Use for a row of two to six related metrics, such as a dashboard summary, that should wrap on narrow screens.',
    distinction:
      'Use Grid for arbitrary layouts and Descriptions for many equally weighted facts. StatGroup only arranges Stats; it is a named group, not a list, because each Stat is a label and value pair.'
  },
  FormattedNumber: {
    when: 'Use to show a number, amount, percentage, compact count, or measurement formatted for the reader’s locale without client JavaScript.',
    distinction:
      'Use AnimatedNumber for a one-off count-up, AmountField to edit an amount, and FormattedDate for dates. FormattedNumber never parses localized text; pass the raw number.'
  },
  Stat: {
    when: 'Use to pair one prominent metric with its concise label.',
    distinction:
      'Use as="article" when the metric and its supporting content stand alone. Use variant="accent" for a featured metric and variant="glass" on a selective translucent surface. Use Chart when the trend or relationship matters, or Descriptions for several equally weighted key–value facts.'
  },
  Stepper: {
    when: 'Use to show where a person is in a multi-step task, such as checkout or onboarding, with complete, current, and upcoming states.',
    distinction:
      'Use Steps for static numbered instructions in documentation or a quick start. Stepper tracks task progress; Steps has no current step.'
  },
  Steps: {
    when: 'Use for numbered instructions a reader follows in order, such as install and setup steps, where each step has a title and a body with text, code, or links.',
    distinction:
      'Use Stepper for progress through a multi-step task. Steps is a plain ordered list with no state, and Timeline is for dated events.'
  },
  Switch: {
    when: 'Use for a setting that takes effect immediately when turned on or off.',
    distinction:
      'Use Checkbox for form submission or agreement, and Toggle for a persistent tool state such as bold or pin.'
  },
  Table: {
    when: 'Use for rows and columns people read, compare or scan, such as invoices, members or plan limits. A table responds to its own width: with layout="records" it stacks into cards, and with layout="condensed" it hides secondary columns, while it is narrower than 48rem. The example above is narrower than that at most window sizes; open it full screen to see the table.',
    distinction:
      'Use DataTable to generate rows with sorting, selection, and loading or empty states, Descriptions for the facts of one record, and TreeGrid for hierarchical rows.'
  },
  Toast: {
    when: 'Use for brief, non-blocking feedback after an action or background event.',
    distinction:
      'Use Alert when the message must remain in the page. The toast runtime creates its notification viewport automatically when needed.'
  },
  ToastViewport: {
    when: 'Use when an application needs an explicit toast viewport with a stable placement or stack limit.',
    distinction:
      'Use Toast for an individual notification and ToastProvider in React for application-managed notifications. The runtime creates a default viewport automatically when explicit configuration is unnecessary.'
  },
  Toggle: {
    when: 'Use for a control that keeps an active state, such as pin, mute, or formatting.',
    distinction: 'Use Switch for an immediate setting and Checkbox for a form value or agreement.'
  },
  ToggleGroup: {
    when: 'Use to organize related pressed-state controls with shared keyboard navigation.',
    distinction:
      'Use Segmented for one mutually exclusive view/value and ButtonGroup for actions that do not retain selection.'
  },
  Tooltip: {
    when: 'Use for a short, non-interactive explanation of an icon or compact control.',
    distinction: 'Use HoverCard for a richer preview and Popover for interactive floating content.'
  },
  Typography: {
    when: 'Wrap hand-authored headings, paragraphs, lists, blockquotes, and links when they should share Lumen’s text color, spacing, and reading rhythm.',
    distinction:
      'Typography is a styling-only div: it does not choose heading levels, add article semantics, constrain line length, or render Markdown. Keep semantic HTML inside it. Use Prose for rendered Markdown or CMS content and its readable 65ch width.'
  },
  TreeGrid: {
    when: 'Use when hierarchical rows also need aligned columns, such as a file tree with size and status.',
    distinction: 'Use Tree for hierarchy without columns and DataTable for flat interactive records.'
  },
  VirtualList: {
    when: 'Use a virtualized list for a large collection of rows that people scroll through in one view.',
    distinction:
      'Use data mode to render a window of records. Use mounted mode for existing child elements or Pagination when people need links to individual pages.'
  }
}

const adapterNotesByComponent: Partial<Record<LumenComponentName, readonly FrameworkUsageNote[]>> = {
  Grid: [
    {
      framework: 'Elements',
      text: 'Use <lumen-grid columns="auto" style="--ui-grid-min: 12rem"> for content-based columns. Astro and React expose minItemWidth="12rem"; Elements uses the CSS custom property instead. Numeric columns are fixed in every adapter.'
    }
  ],
  InputOTP: [
    {
      framework: 'React',
      text: 'The onPaste clipboard handler can call preventDefault to cancel Lumen paste handling. Otherwise sanitized paste invokes onChange and onValueChange once, including controlled and form-controller values.'
    }
  ],
  VoiceRecorder: [
    {
      framework: 'React',
      text: 'Pass onRecordingChange to keep a chat attachment in sync. A null file means the recording was discarded.'
    },
    {
      framework: 'Elements',
      text: 'Use max-seconds and listen for ui:voice-recorder-change. A surrounding multipart form includes the current clip under name.'
    }
  ],
  SeatMap: [
    {
      framework: 'React',
      text: 'onValueChange runs after every press, also when the seat is refused, so read result before you react to it. A form reset does not call it. With React Hook Form, use a Controller and pass field.value and field.onChange as value and onValueChange.'
    },
    {
      framework: 'Elements',
      text: 'Set rows, sections, tiers, capacity and labels as properties or JSON attributes. The seats are native checkboxes inside the element, so they belong to the form around it. Listen for ui:seat-map-change, which fires only when the selection changes.'
    }
  ],
  LollipopChart: [
    {
      framework: 'Elements',
      text: 'Register LollipopChart, assign numeric rows to the data property or a JSON data attribute, and use domain-min/domain-max for a shared scale. Assign a function to valueFormatter for units; functions cannot be HTML attributes.'
    }
  ],
  DumbbellChart: [
    {
      framework: 'Elements',
      text: 'Register DumbbellChart and assign rows with value and reference through the data property or a JSON data attribute. Use reference-label/value-label for the endpoint names and the valueFormatter property for units.'
    }
  ],
  BulletChart: [
    {
      framework: 'Elements',
      text: 'Register BulletChart. Use numeric value/target attributes and a ranges property or JSON attribute; assign valueFormatter as a function. Remove the value attribute, or set the value property to null, for an unavailable observation.'
    }
  ],
  DataTable: [
    {
      framework: 'React',
      text: 'The React example renders the same columns, condensed layout, selection, and row notes, with renderDetails supplying each note. The selection-count listener in the Astro demo is tied to Astro runtime events and is omitted from the React example.'
    }
  ],
  ErrorState: [
    {
      framework: 'React',
      text: 'Wrap a region in ErrorBoundary from @santi020k/lumen-react to render this ErrorState with a retry Button when a child throws during render. Pass title, description, and retryLabel copy, report through onError, and reset with resetKeys; event handler, async, and server errors stay in your data layer.'
    }
  ],
  KanbanBoard: [
    {
      framework: 'React',
      text: 'Connect useKanban to the board, columns, cards, and handles. Your application owns persistence and decides whether a requested move is accepted.'
    }
  ],
  KanbanColumn: [
    {
      framework: 'React',
      text: 'Use a column inside KanbanBoard and connect both through useKanban. The example is shared with the board and hook reference.'
    }
  ],
  RichTextEditor: [
    {
      framework: 'React',
      text: 'Connect useRichTextEditor rootProps, getCommandProps, and getEditableProps. The same example appears in the hook reference.'
    }
  ],
  Schedule: [
    {
      framework: 'React',
      text: 'Connect slots and events with useSchedule. The application owns persistence; the hook reference supplies the same example.'
    }
  ],
  ThemeBuilder: [
    {
      framework: 'React',
      text: 'Connect useThemeBuilder to the root, hue controls, output, and export button. Preview tokens are scoped through previewStyle; the hook reference supplies the same example.'
    }
  ],
  AlertDialog: [
    {
      framework: 'React',
      text: 'Control open and onOpenChange with React state. Keep the actual destructive action in your application; the example only previews confirmation.'
    }
  ],
  ContextMenu: [
    {
      framework: 'React',
      text: 'Spread useContextMenu triggerProps and menuProps onto the trigger button and menu. Astro trigger attributes do not connect the React components.'
    }
  ],
  Drawer: [
    {
      framework: 'React',
      text: 'Use useDialog to connect triggerProps, dialogProps, and closeProps. The hook owns modal behavior while Drawer supplies the surface.'
    }
  ],
  Sheet: [
    {
      framework: 'React',
      text: 'Use useDialog to connect triggerProps, dialogProps, and closeProps. The hook owns modal behavior while Sheet supplies the surface.'
    }
  ],
  SettingsRow: [
    {
      framework: 'React',
      text: 'Pass the control as a function child, for example {control => <Switch {...control} />}, and the row supplies id, aria-labelledby, and aria-describedby.'
    },
    {
      framework: 'Elements',
      text: 'Author the parts with data-slot. Give the label for and id, give the description an id, and set id and aria-describedby on the control yourself.'
    }
  ],
  SidebarItem: [
    {
      framework: 'Elements',
      text: 'Wrap one <a data-slot="sidebar-item-link"> in lumen-sidebar-item. The host has no box of its own; current and disabled on the host update the link.'
    }
  ],
  BackToTop: [
    {
      framework: 'Elements',
      text: 'lumen-back-to-top is a role="button" host in the tab order that activates on click, Enter, and Space. Put its label directly inside it; do not nest a native button.'
    }
  ],
  SidebarTrigger: [
    {
      framework: 'React',
      text: 'Pass the trigger to AppHeader through its leading prop. A Sidebar with collapse="sheet" runs its own sheet behavior, so it needs no runtime mount.'
    }
  ],
  SearchDialog: [
    {
      framework: 'React',
      text: 'Pass the provider as search and keep it stable: define it outside the component or wrap it in useCallback, because a new function runs the open query again. React owns only the open state. Import from @santi020k/lumen-react or @santi020k/lumen-react/components/search-dialog.'
    },
    {
      framework: 'Elements',
      text: 'Author an empty <lumen-search-dialog id="site-search">; it renders its own dialog, field, status, Retry search button, and result list, and gives the inner dialog the host id plus "-dialog". Set element.search to the provider, or call bindLumenSearchDialog with the host id.'
    }
  ],
  SearchDialogTrigger: [
    {
      framework: 'React',
      text: 'The trigger is a plain link to fallbackHref until its SearchDialog mounts, and it may render before or after the dialog.'
    },
    {
      framework: 'Elements',
      text: 'Wrap an <a href> in <lumen-search-dialog-trigger target="site-search"> so the link works before the element upgrades, or set href and label on the host and let it create the link.'
    }
  ],
  Callout: [
    {
      framework: 'Elements',
      text: 'lumen-callout has no label attribute. Start it with <p class="ui-callout__label">, then add the content in its own paragraph.'
    }
  ],
  AnimatedPortrait: [
    {
      framework: 'React',
      text: 'Compose Image inside AnimatedPortrait. The React container does not accept the Astro image or floating-badge props.'
    }
  ],
  ButtonLink: [
    {
      framework: 'React',
      text: 'Spread lumenButtonLinkPresets from @santi020k/lumen-core for the same link styles as Astro. Use aria-label for icon-only links.'
    },
    {
      framework: 'Elements',
      text: 'Wrap one native <a href> in lumen-button-link and set variant and shape on the host. The host renders no box; the link gets the Astro and React classes and keeps native navigation. Put target, rel, and aria-label on the link.'
    }
  ],
  Combobox: [
    {
      framework: 'React',
      text: 'Read the value from onValueChange: it reports the text in text mode and the chosen option’s value in select mode. In select mode, onChange reports only typing.'
    },
    {
      framework: 'Elements',
      text: 'For select mode, add <input type="hidden" data-ui-combobox-value name="…" value="…"> inside lumen-combobox and leave the visible input without a name. The element shows the chosen label and writes choices to the hidden input.'
    },
    {
      framework: 'Elements',
      text: 'For a clear button, add a hidden lumen-button with data-ui-combobox-clear, class="ui-combobox__clear" and an aria-label after the input; the element shows it while the field has text. For a no-match message, add <div class="ui-combobox__empty" data-message="…" data-ui-combobox-empty role="status"></div> after the list.'
    }
  ],
  CoverImage: [
    {
      framework: 'React',
      text: 'Compose Image inside CoverImage. Pass image dimensions, alt text, and loading behavior to Image rather than to the container.'
    }
  ],
  Dialog: [
    {
      framework: 'React',
      text: 'Control open and onOpenChange with React state. Astro trigger attributes do not connect a React button to a dialog.'
    }
  ],
  DialogForm: [
    {
      framework: 'React',
      text: 'Pass submit instead of listening for ui:dialog-form-submit. The pending state locks the Dialog without dismissOn props. Render ErrorSummary with errors and pass loading={pending} to the submit Button.'
    },
    {
      framework: 'Elements',
      text: 'Put a native <form data-ui-form> inside lumen-dialog-form, inside the native dialog. Close controls and submit buttons update on their own while a submission is pending.'
    }
  ],
  PhoneInput: [
    {
      framework: 'React',
      text: 'Use defaultCountryValue and defaultValue for initial values. Controlled value and onValueChange use the structured LumenPhoneNumber contract.'
    },
    {
      framework: 'Elements',
      text: 'Set country for the initial country and input-id for the labeled number input. The element builds its country list from generated metadata; the Astro/React countryOptions prop is not an Elements attribute.'
    }
  ],
  RevealGroup: [
    {
      framework: 'React',
      text: 'The React root is a div. Compose semantic content inside it; the Astro as prop is not part of the React API.'
    }
  ],
  ScrollReveal: [
    {
      framework: 'React',
      text: 'The React root is a div. Compose a semantic section inside it when needed rather than copying the Astro as prop.'
    }
  ],
  Parallax: [
    {
      framework: 'React',
      text: 'The React root is a div; the Astro as prop is not part of the React API. Pass from, to, and zoom as numbers. A style prop is merged with the generated --ui-parallax-* properties.'
    },
    {
      framework: 'Elements',
      text: 'lumen-parallax is the root, so its direct children move. Set from, to, and zoom as numeric attributes and clip as a boolean attribute. For a framed photo, compose a native img inside lumen-image.'
    }
  ],
  ViewProgress: [
    {
      framework: 'React',
      text: 'The React root is a div; the Astro as prop is not part of the React API. Style it through className and read --ui-view-progress with calc().'
    },
    {
      framework: 'Elements',
      text: 'lumen-view-progress is the root that carries --ui-view-progress. Set range as an attribute; an unknown range keeps the cover pass.'
    }
  ],
  SplitText: [
    {
      framework: 'Elements',
      text: 'Place lumen-split-text inside the heading instead of using the Astro as prop. The element reads its text attribute, or its initial text content before upgrade.'
    }
  ],
  Tabs: [
    {
      framework: 'React',
      text: 'Use defaultValue for the initial selection, or value and onValueChange for controlled tabs. Astro names its initial selection initialValue.'
    }
  ],
  Textarea: [
    {
      framework: 'React',
      text: 'Use defaultValue for initial text and readOnly for a read-only field. Astro supplies initial text through the component slot.'
    }
  ],
  DotSurface: [
    {
      framework: 'React',
      text: 'Drive status and label from your request state. The surface animates from one status to the next without an effect.'
    },
    {
      framework: 'Elements',
      text: 'Set the status and label attributes on lumen-dot-surface as your request changes. Its children stay in place.'
    }
  ],
  DotVeil: [
    {
      framework: 'React',
      text: 'DotVeil keeps its own state. Use defaultOpen for the starting state, or open with onOpenChange when your state decides.'
    },
    {
      framework: 'Elements',
      text: 'Set label on lumen-dot-veil, and show-label or hide-label to replace the button text. Its children move inside the covered part, and the open attribute follows the button.'
    }
  ],
  MotionToggle: [
    {
      framework: 'React',
      text: 'MotionToggle works on its own. Use useMotionToggle for a custom control or to pause your own animation with the same choice.'
    },
    {
      framework: 'Elements',
      text: 'lumen-motion-toggle takes label and storage-key attributes and shares its choice with every other adapter on the page.'
    }
  ],
  ThemeToggle: [
    {
      framework: 'React',
      text: 'Connect the button to useThemeToggle and pass isDark to aria-pressed. The hook takes the same lightTheme, darkTheme, storageKey, and transition options. The Astro controlled prop does not supply React behavior.'
    },
    {
      framework: 'Elements',
      text: 'lumen-theme-toggle takes light-theme, dark-theme, storage-key, and transition attributes and follows the same contract as the Astro runtime.'
    }
  ],
  Toggle: [
    {
      framework: 'React',
      text: 'Standalone Toggle handles pointer and keyboard activation. Use defaultPressed for an initial uncontrolled value, or pressed with onPressedChange for controlled state; no Astro runtime is needed.'
    },
    {
      framework: 'Elements',
      text: 'Register lumen-toggle for pointer, Enter, and Space activation. Listen for cancelable ui:toggle-intent to intercept the next pressed state; controlled keeps the current state until application code updates it.'
    }
  ],
  Toast: [
    {
      framework: 'React',
      text: 'Wrap the application with ToastProvider and call useToast inside that provider. The Astro global LumenToast API is not used in React.'
    },
    {
      framework: 'Elements',
      text: 'Register the elements and call the exported LumenToast API from your event handler. The Elements example includes its own button listener; the Astro demo controller is not required.'
    }
  ],
  BarChart: [
    {
      framework: 'Elements',
      text: 'Pass series as a JSON attribute or through the public element property. The Elements example serializes the sample data with JSON.stringify; Astro expression bindings are not HTML attributes.'
    }
  ],
  ComboChart: [
    {
      framework: 'Elements',
      text: 'Pass series as a JSON attribute or through the public element property. The Elements example serializes the sample data with JSON.stringify; Astro expression bindings are not HTML attributes.'
    }
  ],
  Heatmap: [
    {
      framework: 'Elements',
      text: 'Pass data as a JSON attribute. The Elements example serializes the sample data with JSON.stringify; Astro expression bindings are not HTML attributes.'
    }
  ],
  LineChart: [
    {
      framework: 'Elements',
      text: 'Pass series as a JSON attribute or through the public element property. The Elements example serializes the sample data with JSON.stringify; Astro expression bindings are not HTML attributes.'
    }
  ],
  RangeChart: [
    {
      framework: 'Elements',
      text: 'Pass data as a JSON attribute. The Elements example serializes the sample data with JSON.stringify; Astro expression bindings are not HTML attributes.'
    }
  ],
  ScatterChart: [
    {
      framework: 'Elements',
      text: 'Pass series as a JSON attribute or through the public element property. The Elements example serializes the sample data with JSON.stringify; Astro expression bindings are not HTML attributes.'
    }
  ],
  PieChart: [
    {
      framework: 'Elements',
      text: 'Pass series as a JSON attribute or through the public element property. The Elements pie chart expects an array containing its series; Astro and React accept one series object.'
    }
  ],
  InlineEdit: [
    {
      framework: 'React',
      text: 'Pass value with onValueChange to control the saved value, or defaultValue to start uncontrolled. onValueChange receives (value, { name, previousValue, preventDefault() }); call preventDefault() to keep the editor open, and set value back to previousValue when a later request fails.'
    },
    {
      framework: 'Elements',
      text: "Register it with defineLumenElements(['InlineEdit']). Read or set the saved value through the value property, call open() or cancel() from script, and listen for ui:inline-edit-change on the element."
    }
  ],
  MessageActions: [
    {
      framework: 'React',
      text: 'Pass feedback with onFeedback to control the rating, or defaultFeedback to start uncontrolled; null means no rating. Pass the actions to StreamMessage through its actions prop.'
    }
  ],
  PromptSuggestions: [
    {
      framework: 'React',
      text: 'PromptComposer puts its id on the form, so target the form id. onSuggestionSelect receives the chosen prompt.'
    },
    {
      framework: 'Elements',
      text: 'Pass suggestions as a JSON attribute or through the suggestions property. Astro expression bindings are not HTML attributes.'
    }
  ]
}

export const componentDocs: ComponentDoc[] = (
  [
    [
      'Accordion',
      'Layout',
      'Stacks collapsible content sections.',
      '<Accordion><details open><summary>Billing</summary><p>Invoices and payment methods.</p></details></Accordion>'
    ],
    [
      'Alert',
      'Feedback',
      'Surfaces contextual status messages.',
      '<Alert><strong>Project synced.</strong><p>Your tokens are available.</p></Alert>'
    ],
    [
      'AlertDialog',
      'Overlays',
      'Confirms destructive or high-commitment actions.',
      '<Button data-ui-alert-dialog-trigger="delete-project">Delete</Button><AlertDialog id="delete-project"><h2>Delete this project?</h2><Button data-ui-alert-dialog-close>Cancel</Button></AlertDialog>'
    ],
    [
      'Agenda',
      'Data display',
      'Lists upcoming appointments, tasks, or dated events.',
      '<Agenda><header><h2>Today</h2></header><ol><li><strong>Design review</strong><span>10:00</span></li></ol></Agenda>'
    ],
    [
      'AppHeader',
      'Navigation',
      'Frames an application top bar with a sidebar trigger, title, status, and actions.',
      '<AppHeader sticky><SidebarTrigger slot="leading" target="app-nav" /><h1>Billing</h1><Badge slot="status" variant="success">Live</Badge><Button slot="actions">Invite</Button></AppHeader>'
    ],
    [
      'AspectRatio',
      'Layout',
      'Keeps media and embeds in a predictable ratio.',
      '<AspectRatio ratio="16/9"><img src="/logo.svg" alt="Lumen logo" /></AspectRatio>'
    ],
    [
      'Attachment',
      'Data display',
      'Displays a file attachment with metadata.',
      '<Attachment href="/logo.svg"><strong>lumen-logo.svg</strong><span>1 KB</span></Attachment>'
    ],
    [
      'AttachmentList',
      'Data display',
      'Groups file rows with independent download, replacement and removal actions.',
      '<AttachmentList aria-label="Files"><li><Attachment><strong>report.pdf</strong><Button type="button">Remove</Button></Attachment></li></AttachmentList>'
    ],
    [
      'AttachmentPreview',
      'Data display',
      'Previews browser-owned images with localized loading, error and unsupported-file fallbacks.',
      '<AttachmentPreview src="/logo.svg" contentType="image/svg+xml" alt="Lumen logo"><span slot="caption">Logo attachment</span><Button slot="actions" type="button">Replace</Button></AttachmentPreview>'
    ],
    [
      'Autocomplete',
      'Forms',
      'Captures searchable text connected to suggestions.',
      '<Autocomplete list="cities" placeholder="Search city" /><datalist id="cities"><option value="Bogota" /></datalist>'
    ],
    [
      'Avatar',
      'Data display',
      'Represents a person, team, or entity.',
      '<Avatar src="/icon.svg" alt="Lumen" /><Avatar alt="Ana Ruiz" fallback="AR" />'
    ],
    [
      'Backdrop',
      'Brand',
      'Adds a portable ambient pattern behind meaningful content.',
      '<Backdrop intensity="medium" tone="brand" variant="aurora"><Card glass>Project overview</Card></Backdrop>'
    ],
    [
      'BackToTop',
      'Navigation',
      'Returns user to the top of the page.',
      '<BackToTop aria-label="Back to top">↑ Top</BackToTop>'
    ],
    [
      'Badge',
      'Data display',
      'Labels status, type, plan, or count information.',
      '<Badge variant="secondary">Astro</Badge>'
    ],
    [
      'Banner',
      'Feedback',
      'Displays a page-wide notice and reserves space above sticky navigation.',
      '<Banner aria-label="Archive">You are reading an archived version.</Banner>'
    ],
    [
      'BarChart',
      'Data display',
      'Compares categorical or discrete-period values with grouped and stacked bars.',
      '<BarChart aria-label="Downloads by project" heading="Package downloads" orientation="horizontal" series={[{ id: "downloads", label: "Downloads", data: [{ x: "Lumen", y: 18420 }, { x: "Astro Doctor", y: 6320 }] }]} />'
    ],
    [
      'Breadcrumb',
      'Navigation',
      'Shows page hierarchy and parent navigation.',
      '<Breadcrumb><ol><li><a href="/docs">Docs</a></li><li><span aria-current="page">Components</span></li></ol></Breadcrumb>'
    ],
    [
      'Bubble',
      'Data display',
      'Frames chat messages and short comments.',
      '<Bubble from="user">Can you summarize the release?</Bubble>'
    ],
    [
      'Button',
      'Actions',
      'Triggers primary, secondary, destructive, and quiet actions.',
      '<Button variant="default">Save changes</Button><Button variant="secondary">Cancel</Button>'
    ],
    [
      'ButtonGroup',
      'Actions',
      'Groups related button actions.',
      '<ButtonGroup><Button variant="secondary">Back</Button><Button>Publish</Button></ButtonGroup>'
    ],
    [
      'Calendar',
      'Forms',
      'Presents a calendar surface for date selection.',
      '<Calendar aria-label="Choose a delivery date" />'
    ],
    [
      'Callout',
      'Feedback',
      'Emphasizes an important explanation, caveat, or instruction within page content.',
      '<Callout><strong>Runtime required</strong><p>Mount UIPrimitives once in your root layout.</p></Callout>'
    ],
    [
      'Card',
      'Layout',
      'Frames a focused item, metric, plan, or form.',
      '<Card><CardHeader><CardTitle as="h2">Starter</CardTitle><CardDescription>For personal projects.</CardDescription></CardHeader><CardContent><p>Three projects and community support.</p></CardContent><CardFooter><Button>Choose Starter</Button></CardFooter></Card>'
    ],
    [
      'CardContent',
      'Layout',
      'Provides the main content region inside a Card.',
      '<Card><CardContent>Project details</CardContent></Card>'
    ],
    [
      'CardDescription',
      'Layout',
      'Adds supporting copy to a Card header.',
      '<Card><CardDescription>Updated five minutes ago.</CardDescription></Card>'
    ],
    [
      'CardFooter',
      'Layout',
      'Groups actions at the end of a Card.',
      '<Card><CardFooter><Button>Continue</Button></CardFooter></Card>'
    ],
    [
      'CardHeader',
      'Layout',
      'Groups introductory content at the start of a Card.',
      '<Card><CardHeader><h2>Workspace</h2></CardHeader></Card>'
    ],
    [
      'CardTitle',
      'Layout',
      'Provides a semantic Card title with a stable styling hook.',
      '<Card><CardTitle as="h2">Workspace</CardTitle></Card>'
    ],
    [
      'Carousel',
      'Layout',
      'Displays a horizontal sequence of slides.',
      '<Carousel aria-label="Featured templates"><article>Dashboard</article><article>Portfolio</article></Carousel>'
    ],
    [
      'CharacterCount',
      'Forms',
      'Shows the characters left for an input or textarea and announces politely only at thresholds.',
      '<Field><Label for="bio">Bio</Label><Textarea id="bio" name="bio" /><CharacterCount controlId="bio" max={160} /></Field>'
    ],
    [
      'Chart',
      'Data display',
      'Frames metric headers, SVG plots, and captions for lightweight data visualization.',
      '<Chart aria-label="Revenue"><header><h3>Revenue</h3><strong data-ui-chart-value>$128K</strong></header><svg viewBox="0 0 120 40" role="img" aria-label="Revenue trend"><path d="M0 35 L30 26 L60 18 L90 22 L120 8" fill="none" stroke="currentColor" stroke-width="3" /></svg><figcaption>Revenue is up 42% since Q1.</figcaption></Chart>'
    ],
    [
      'Checkbox',
      'Forms',
      'Captures a binary form value.',
      '<label><Checkbox name="updates" /> Email me product updates</label>'
    ],
    [
      'CheckboxCard',
      'Forms',
      'Presents a descriptive checkbox choice with native form behavior and a visible selection indicator.',
      '<CheckboxCard name="updates" value="product" label="Product updates" description="New features and release notes." />'
    ],
    [
      'CheckboxGroup',
      'Forms',
      'Groups related checkbox choices under one legend.',
      '<CheckboxGroup legend="Notifications"><label><Checkbox name="alerts" /> Product alerts</label></CheckboxGroup>'
    ],
    [
      'Collapsible',
      'Layout',
      'Shows and hides one optional content region.',
      '<Collapsible><summary>Advanced filters</summary><p>Filter controls</p></Collapsible>'
    ],
    [
      'Code',
      'Data display',
      'Renders inline code and framed code blocks with theme-aware palettes.',
      '<Code code={`const theme = "lumen";\nconst accent = "hsl(var(--accent))";`} variant="block" language="ts" label="theme.ts" copy />'
    ],
    [
      'CodeTabs',
      'Data display',
      'Groups related code examples into accessible, persistent tabs.',
      '<CodeTabs ariaLabel="Package manager" items={[{ value: "pnpm", label: "pnpm", code: "pnpm add @santi020k/lumen-astro", language: "bash" }, { value: "npm", label: "npm", code: "npm install @santi020k/lumen-astro", language: "bash" }]} storageKey="preferred-package-manager" />'
    ],
    [
      'Combobox',
      'Forms',
      'Combines text entry and option selection.',
      '<Combobox label="Framework" list="framework-options" options={["Astro", { label: "React", value: "react" }, { label: "Vue", value: "vue", disabled: true }]} placeholder="Search package" />'
    ],
    [
      'Container',
      'Layout',
      'Centers page content within responsive gutters and a maximum width.',
      '<Container as="main" size="md"><h1>Account settings</h1></Container>'
    ],
    [
      'CopyButton',
      'Actions',
      'Copies arbitrary text or the content of another element with accessible success and failure feedback.',
      '<CopyButton value="https://lumen.santi020k.com" toast>Copy link</CopyButton>'
    ],
    [
      'Command',
      'Navigation',
      'Builds command palettes and filterable action lists.',
      '<Command><Input placeholder="Type a command..." /><button data-ui-command-item>Open docs</button></Command>'
    ],
    [
      'ContextNavigation',
      'Navigation',
      'Pairs a stable scope selector or identity with horizontally scrollable contextual links.',
      '<ContextNavigation><div slot="context">Documentation for <strong>Web</strong></div><NavigationMenu variant="unstyled" aria-label="Web documentation"><a href="/docs/web" aria-current="page">Overview</a><a href="/docs/components">Components</a></NavigationMenu></ContextNavigation>'
    ],
    [
      'ContextMenu',
      'Overlays',
      'Provides contextual actions for a selected object.',
      '<ContextMenu><button role="menuitem">Duplicate</button></ContextMenu>'
    ],
    [
      'ColorPicker',
      'Forms',
      'Captures a color token or brand swatch value.',
      '<ColorPicker name="brand" aria-label="Brand color" value="#2563eb" />'
    ],
    [
      'DataTable',
      'Data display',
      'Styles dense tabular data and records.',
      '<DataTable><table><thead><tr><th>Name</th><th>Status</th></tr></thead><tbody><tr><td>Docs</td><td>Ready</td></tr></tbody></table></DataTable>'
    ],
    [
      'DatePicker',
      'Forms',
      'Selects a date from a polished, accessible Calendar popover.',
      '<DatePicker name="launchDate" aria-label="Launch date" />'
    ],
    [
      'DateRangePicker',
      'Forms',
      'Selects a start and end date through a cohesive pair of custom Calendar popovers.',
      '<DateRangePicker><DatePicker aria-label="Start date" /><DatePicker aria-label="End date" /></DateRangePicker>'
    ],
    [
      'Dialog',
      'Overlays',
      'Presents modal content for focused tasks.',
      '<Button data-ui-dialog-trigger="profile-dialog">Edit profile</Button><Dialog id="profile-dialog" aria-labelledby="profile-title"><DialogHeader><DialogTitle id="profile-title">Edit profile</DialogTitle></DialogHeader><DialogBody><p>Update how your name appears to teammates.</p></DialogBody><DialogFooter><DialogClose variant="outline">Close</DialogClose></DialogFooter></Dialog>'
    ],
    [
      'DialogHeader',
      'Overlays',
      'Groups the dialog title and description.',
      '<DialogHeader><DialogTitle id="edit-title">Edit record</DialogTitle></DialogHeader>'
    ],
    [
      'DialogTitle',
      'Overlays',
      'Provides a semantic heading for dialog labeling.',
      '<DialogTitle id="edit-title">Edit record</DialogTitle>'
    ],
    [
      'DialogBody',
      'Overlays',
      'Scrolls long task content while keeping actions visible.',
      '<DialogBody><p>Task content</p></DialogBody>'
    ],
    [
      'DialogFooter',
      'Overlays',
      'Keeps dialog actions outside the scrolling body.',
      '<DialogFooter><DialogClose variant="outline">Cancel</DialogClose><Button type="submit" form="record-form">Save</Button></DialogFooter>'
    ],
    [
      'DialogClose',
      'Overlays',
      'Closes the enclosing dialog through an accessible button.',
      '<DialogClose variant="outline">Cancel</DialogClose>'
    ],
    [
      'DialogForm',
      'Overlays',
      'Runs a form inside a dialog: it blocks closing while a request is pending, shows errors, and closes on success.',
      '<Button data-ui-dialog-trigger="rename-dialog">Rename project</Button><Dialog id="rename-dialog" aria-labelledby="rename-title"><DialogForm failureMessage="The project was not renamed. Try again."><DialogHeader><DialogTitle id="rename-title">Rename project</DialogTitle></DialogHeader><DialogBody><ErrorSummary heading="Check these fields" /><Field><Label for="project-name">Project name</Label><Input id="project-name" name="name" required /></Field></DialogBody><DialogFooter><DialogClose variant="outline">Cancel</DialogClose><Button type="submit">Rename</Button></DialogFooter></DialogForm></Dialog>'
    ],
    [
      'Direction',
      'Layout',
      'Deprecated on the web in favor of the dir attribute. Sets the text direction of a subtree.',
      '<Direction dir="rtl"><p>Localized content</p></Direction>'
    ],
    [
      'Drawer',
      'Overlays',
      'Slides in supporting navigation, filters, or task panels.',
      '<Button data-ui-drawer-trigger="filters-drawer">Open filters</Button><Drawer id="filters-drawer"><p>Filter controls</p><Button data-ui-drawer-close>Close</Button></Drawer>'
    ],
    [
      'DropdownMenu',
      'Overlays',
      'Shows compact actions from a trigger.',
      '<DropdownMenu><DropdownMenuTrigger>More</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Rename</DropdownMenuItem><DropdownMenuItem>Duplicate</DropdownMenuItem></DropdownMenuContent></DropdownMenu>'
    ],
    [
      'Empty',
      'Feedback',
      'Explains an empty state and next action.',
      '<Empty><h2>No projects yet</h2><p>Create your first workspace.</p></Empty>'
    ],
    [
      'ErrorState',
      'Feedback',
      'Explains why primary content is unavailable, including a missing page, and provides an application-owned recovery path.',
      '<ErrorState id="projects-error" title="Could not load projects" description="Check your connection and try again." reference="REQ-4F82"><Button slot="actions">Try again</Button></ErrorState>'
    ],
    [
      'ErrorSummary',
      'Forms',
      'Summarizes form errors and links people back to invalid controls.',
      '<ErrorSummary errors={{ fields: [{ controlId: "email", name: "email", message: "Enter an email address." }], form: [] }} />'
    ],
    [
      'Eyebrow',
      'Data display',
      'Introduces or categorizes the heading that immediately follows it.',
      '<header><Eyebrow>Framework guide</Eyebrow><h2>Build with Astro</h2></header>'
    ],
    [
      'FeatureGrid',
      'Layout',
      'Lists product features in a responsive grid with an optional icon or index, a title, a description, and a link.',
      '<FeatureGrid columns={3} variant="card"><FeatureGridItem index="01" title="Shared tokens" description="One token document drives every adapter." /><FeatureGridItem index="02" title="Accessible by default" description="Keyboard paths, focus states, and semantic markup." /></FeatureGrid>'
    ],
    [
      'Field',
      'Forms',
      'Groups labels, controls, descriptions, and errors.',
      '<Field><Label for="email">Email</Label><Input id="email" type="email" /></Field>'
    ],
    [
      'FieldError',
      'Forms',
      'Displays an error connected to a form control.',
      '<Field><Label for="email">Email</Label><Input id="email" type="email" aria-invalid="true" aria-describedby="email-error" /><FieldError id="email-error" message="Enter a valid email address." /></Field>'
    ],
    [
      'FloatingBadge',
      'Data display',
      'Shows a high-emphasis notification count over an icon, avatar, or control.',
      '<span style="display: inline-flex; position: relative"><Button aria-label="Inbox">Inbox</Button><FloatingBadge placement="top-end">12</FloatingBadge></span>'
    ],
    [
      'Form',
      'Forms',
      'Adds consistent validation and submission state to a native form.',
      '<Form status="idle"><Field><Label for="workspace-name">Workspace name</Label><Input id="workspace-name" name="workspace" required /></Field><Button type="submit">Save changes</Button></Form>'
    ],
    [
      'FormattedDate',
      'Data display',
      'Pairs human-readable date text with a machine-readable datetime value.',
      '<FormattedDate datetime="2026-07-23">July 23, 2026</FormattedDate>'
    ],
    [
      'FormattedNumber',
      'Data display',
      'Formats a number, amount, percentage, or measurement with Intl.NumberFormat and keeps the raw value machine-readable.',
      '<FormattedNumber value={1234.5} format="currency" currency="USD" locale="en-US" />'
    ],
    [
      'Graphic',
      'Brand',
      'Frames product-owned artwork with portable glow, grid, or orbit treatments.',
      '<Graphic size="lg" tone="accent" variant="orbit"><Icon name="sparkles" decorative size="xl" /></Graphic>'
    ],
    [
      'HeadingAnchor',
      'Navigation',
      'Adds a permalink and copy-link control beside a section heading.',
      '<HeadingAnchor id="install" level={2}>Install</HeadingAnchor>'
    ],
    [
      'Hero',
      'Layout',
      'Opens a landing page with an eyebrow, title, description, actions, footnote, and optional media.',
      '<Hero eyebrow="Open source" title="Build interfaces that ship" description="Accessible primitives for Astro, React, and Web Components." footnote="pnpm add @santi020k/lumen"><ButtonLink slot="actions" href="/docs">Get started</ButtonLink></Hero>'
    ],
    [
      'HoverCard',
      'Overlays',
      'Shows extra context on hover and focus.',
      '<HoverCard><PopoverTrigger>About Santiago</PopoverTrigger><PopoverPanel>Maintainer of Lumen UI.</PopoverPanel></HoverCard>'
    ],
    [
      'Icon',
      'Data display',
      'Renders Lucide icons with Lumen sizing and accessibility defaults.',
      '<Icon name="search" label="Search" /><Icon name="wand-sparkles" decorative />'
    ],
    [
      'Image',
      'Data display',
      'Styles accessible images while preserving Astro, Next.js, and browser-native optimization.',
      '<Image alt="Lumen UI logo" layout="fixed" src="/logo.svg" />'
    ],

    [
      'DeviceFrame',
      'Data display',
      'Presents HTML, images, and live iframe demos in responsive device silhouettes.',
      '<DeviceFrame device="iphone"><iframe src="/demos/mobile" title="Mobile application demo" loading="lazy"></iframe></DeviceFrame>'
    ],
    [
      'ImageComparison',
      'Data display',
      'Compares aligned before and after media with an accessible reveal control.',
      '<ImageComparison label="Compare edits"><Image slot="before" src="/comparison-before.svg" alt="Original landscape illustration" width={960} height={600} /><Image slot="after" src="/comparison-after.svg" alt="Color-adjusted landscape illustration" width={960} height={600} /></ImageComparison>'
    ],
    [
      'MediaViewport',
      'Data display',
      'Inspects application-owned media with bounded zoom, pan, fit and keyboard alternatives.',
      '<MediaViewport label="Inspect the landscape"><Image src="/comparison-after.svg" alt="Illustrative landscape" width={960} height={600} /></MediaViewport>'
    ],
    [
      'MediaThumbnail',
      'Data display',
      'Selects application-owned media with a visible label, pressed state and optional order.',
      '<MediaThumbnail label="Lake landscape" mediaId="lake" selected order={1}><Image src="/comparison-after.svg" alt="" width={960} height={600} /></MediaThumbnail>'
    ],
    [
      'MediaFilmstrip',
      'Data display',
      'Groups ordered media thumbnails and a localized selection summary.',
      '<MediaFilmstrip label="Selected photos" selectionLabel="1 photo selected"><li><MediaThumbnail label="Lake landscape" mediaId="lake" selected order={1}><Image src="/comparison-after.svg" alt="" width={960} height={600} /></MediaThumbnail></li></MediaFilmstrip>'
    ],
    [
      'Illustration',
      'Feedback',
      'Shows a built-in semantic scene for empty, success, error, or offline states.',
      '<Illustration label="No projects yet" size="md" variant="empty" />'
    ],
    [
      'InlineEdit',
      'Forms',
      'Edits one value in place: Edit swaps the text for a labelled field with Save and Cancel, checks native constraints, and returns focus to Edit.',
      '<InlineEdit label="Project name" name="projectName" value="Atlas" required maxLength={80} />'
    ],
    [
      'Input',
      'Forms',
      'Captures short text, email, password, search, or numeric values.',
      '<Input id="email" name="email" type="email" placeholder="you@example.com" />'
    ],
    [
      'InputGroup',
      'Forms',
      'Combines inputs with prefixes, suffixes, or controls.',
      '<InputGroup><span>https://</span><Input aria-label="Domain" placeholder="example.com" /></InputGroup>'
    ],
    [
      'InputOTP',
      'Forms',
      'Collects one-time passcodes and verification codes.',
      '<InputOTP name="code" length={6} inputmode="numeric" />'
    ],
    [
      'SeatMap',
      'Forms',
      'Lets people choose seats on a cinema, theater, cabin, or table plan, or shows how full a place is.',
      `<SeatMap label="Choose your seats" name="seats" max={4} plan={'ooo xxoo\\nooo oooo'} />`
    ],
    [
      'InstallCommand',
      'Data display',
      'Shows a one-line install or setup command with a copy action that copies the command without its prompt.',
      '<InstallCommand managers command="@santi020k/lumen-astro" label="Install Lumen for Astro" />'
    ],
    [
      'Item',
      'Data display',
      'Aligns primary content, supporting metadata, and optional actions in a compact row.',
      '<Item as="article"><strong>Production docs</strong><span>Ready for review</span></Item>'
    ],
    [
      'KanbanBoard',
      'Layout',
      'Organizes controlled workflow columns with keyboard, pointer, and touch movement requests.',
      '<KanbanBoard aria-label="Editorial workflow"><KanbanColumn value="planned"><h2>Planned</h2><Card data-ui-kanban-item="draft"><Button data-ui-kanban-handle aria-label="Move Draft article">Move</Button><strong>Draft article</strong></Card></KanbanColumn></KanbanBoard>'
    ],
    [
      'KanbanColumn',
      'Layout',
      'Defines a named destination inside a controlled Kanban board.',
      '<KanbanBoard aria-label="Editorial workflow"><KanbanColumn value="planned"><h2>Planned</h2><Card data-ui-kanban-item="draft"><Button data-ui-kanban-handle aria-label="Move Draft article">Move</Button><strong>Draft article</strong></Card></KanbanColumn></KanbanBoard>'
    ],
    [
      'Kbd',
      'Data display',
      'Displays keyboard shortcuts.',
      '<p>Open the command menu with <Kbd>⌘</Kbd> <Kbd>K</Kbd>.</p>'
    ],
    [
      'Label',
      'Forms',
      'Labels form controls with consistent spacing.',
      '<Label for="workspace">Workspace name</Label><Input id="workspace" />'
    ],
    [
      'Link',
      'Navigation',
      'Styles ordinary text navigation while preserving native anchor behavior.',
      '<Link href="/docs">Read the documentation</Link>'
    ],
    [
      'LineChart',
      'Data display',
      'Shows ordered trends, multiple series, missing-value gaps, areas, markers, and reference values.',
      '<LineChart aria-label="Website traffic" heading="Page views and visits" series={[{ id: "views", label: "Page views", data: [{ x: "Mon", y: 120 }, { x: "Tue", y: 168 }] }, { id: "visits", label: "Visits", data: [{ x: "Mon", y: 82 }, { x: "Tue", y: 104 }] }]} />'
    ],
    [
      'ListBox',
      'Forms',
      'Presents a visible single- or multi-select option list.',
      '<ListBox label="Team members" multiple options={["Amina", "Theo", "Luca"]} value={["Amina"]} />'
    ],
    [
      'LoadMore',
      'Navigation',
      'Requests the next page of a feed with a button or infinite scroll, and announces what was added.',
      '<ul id="posts"><li>Post 1</li></ul><LoadMore target="posts" href="?page=2" />'
    ],
    [
      'Marker',
      'Data display',
      'Deprecated in favor of Badge with dot and StatusDot. Shows a colored dot before a short status.',
      '<Marker variant="success">Live</Marker>'
    ],
    [
      'Menubar',
      'Navigation',
      'Creates horizontal application menus.',
      '<Menubar><button role="menuitem">File</button><button role="menuitem">View</button></Menubar>'
    ],
    [
      'Message',
      'Data display',
      'Structures a chat, activity, or system message.',
      '<Message><Avatar>LM</Avatar><Bubble>Lumen components are installed.</Bubble></Message>'
    ],
    [
      'MessageScroller',
      'Layout',
      'Provides a scrollable message feed.',
      '<MessageScroller><Message>First event</Message><Message>Second event</Message></MessageScroller>'
    ],
    [
      'NativeSelect',
      'Forms',
      'Styles the browser-native select element.',
      '<NativeSelect name="plan" options={["Free", "Pro", "Team"]} />'
    ],
    [
      'NavigationMenu',
      'Navigation',
      'Builds grouped top-level navigation.',
      '<NavigationMenu><a href="/docs">Docs</a><a href="/docs/components">Components</a></NavigationMenu>'
    ],
    [
      'AmountField',
      'Forms',
      'Formats localized amounts while preserving exact decimal drafts.',
      '<AmountField name="amount" locale="es-CO" defaultValue="1234.50" aria-label="Amount COP" />'
    ],
    [
      'NumberField',
      'Forms',
      'Captures constrained numeric values with optional step buttons.',
      '<NumberField min="1" max="10" stepper={{ decrement: "Remove a seat", increment: "Add a seat" }} aria-label="Seats" />'
    ],
    [
      'PageHeader',
      'Layout',
      'Heads a page or app view with an eyebrow, title, description, actions, and optional leading tile.',
      '<PageHeader eyebrow="Workspace" title="Projects" description="Track every active project in one place."><Button slot="actions">New project</Button></PageHeader>'
    ],
    [
      'PageNav',
      'Navigation',
      'Links to the previous and next pages of a series, with optional position text.',
      '<PageNav previous={{ href: "/docs/install/", title: "Install" }} next={{ href: "/docs/theming/", title: "Theming" }} position="Part 2 of 5" />'
    ],
    [
      'Pagination',
      'Navigation',
      'Moves through paginated records or result sets.',
      '<Pagination><a href="?page=1">Previous</a><a aria-current="page" href="?page=2">2</a><a href="?page=3">Next</a></Pagination>'
    ],
    [
      'PasswordField',
      'Forms',
      'Combines a password input with guidance, errors, and a visibility toggle.',
      '<PasswordField name="password" hint="Use at least 12 characters." />'
    ],
    [
      'PhoneInput',
      'Forms',
      'Combines localized country metadata, calling codes, formatting, validation, and E.164 output.',
      '<PhoneInput name="phone" countryValue="CO" locale="en-US" placeholder="Phone number" />'
    ],
    [
      'PieChart',
      'Data display',
      'Shows part-to-whole relationships as an accessible donut or pie chart.',
      '<PieChart aria-label="Framework share" centerLabel="Projects" centerValue="2,480" heading="Framework usage" series={{ id: "frameworks", label: "Framework share", data: [{ label: "Astro", x: "astro", y: 46 }, { label: "React", x: "react", y: 31 }, { label: "Web Components", x: "elements", y: 23 }] }} />'
    ],
    [
      'Pill',
      'Data display',
      'Pairs a rounded text label with an optional trailing count.',
      '<Pill count={12} variant="brand">Notifications</Pill>'
    ],
    [
      'Popover',
      'Overlays',
      'Displays lightweight floating content from a trigger.',
      '<Popover><Button data-ui-trigger>Invite</Button><div>Email form</div></Popover>'
    ],
    [
      'Progress',
      'Feedback',
      'Shows completion, loading progress, or quota usage.',
      '<Progress value={64} max={100} aria-label="Upload progress" />'
    ],
    [
      'Prose',
      'Layout',
      'Adds readable spacing and typography to rendered Markdown or CMS content.',
      '<Prose><h2>Release notes</h2><p>Long-form content receives consistent reading rhythm.</p></Prose>'
    ],
    [
      'RadioCard',
      'Forms',
      'Presents a descriptive, mutually exclusive native radio choice with an optional icon and metadata.',
      '<RadioGroup><legend>Plan</legend><RadioCard name="plan" value="personal" label="Personal" description="For individual projects." /><RadioCard name="plan" value="team" label="Team" description="For shared workspaces." /></RadioGroup>'
    ],
    [
      'RadioGroup',
      'Forms',
      'Groups mutually exclusive options.',
      '<RadioGroup><label><input type="radio" name="theme" value="light" /> Light</label><label><input type="radio" name="theme" value="dark" /> Dark</label></RadioGroup>'
    ],
    [
      'ReorderableList',
      'Data display',
      'Reorders a vertical list by drag handle, keyboard, or Move up and Move down buttons, with announcements.',
      '<ReorderableList label="Photos" moveButtons items={[{ id: "p1", label: "Photo 1" }, { id: "p2", label: "Photo 2" }, { id: "p3", label: "Photo 3" }]} />'
    ],
    [
      'Resizable',
      'Layout',
      'Frames panes that can be resized.',
      '<Resizable><aside>Navigation</aside><main>Editor</main></Resizable>'
    ],
    [
      'RichTextEditor',
      'Forms',
      'Frames rich text toolbar and editing compositions.',
      '<RichTextEditor><div role="toolbar"><ButtonGroup><Button data-ui-editor-command="bold">B</Button><Button data-ui-editor-command="italic">I</Button></ButtonGroup></div><div contenteditable="true">Draft release notes...</div></RichTextEditor>'
    ],
    [
      'RouteProgress',
      'Feedback',
      'Shows a thin top loading bar during page transitions without flashing on fast page loads.',
      '<RouteProgress transition:persist label="Loading page" />'
    ],
    [
      'ScrollArea',
      'Layout',
      'Provides a styled scroll container.',
      '<ScrollArea style="max-height: 18rem"><p>Long release notes...</p></ScrollArea>'
    ],
    [
      'ScrollProgress',
      'Feedback',
      'Shows the reader’s current position in a long document.',
      '<ScrollProgress aria-label="Article reading progress" />'
    ],
    [
      'Schedule',
      'Data display',
      'Displays calendar events across day, week, or resource grids.',
      '<Schedule><header><h2>Launch week</h2></header><div data-ui-schedule-grid><article data-ui-schedule-event>Planning</article><article data-ui-schedule-event>Ship</article></div></Schedule>'
    ],
    [
      'SearchDialog',
      'Overlays',
      'Opens a modal site search with live status, keyboard navigation between results, and a retry after a failed request.',
      '<SearchDialogTrigger fallbackHref="/search/" target="site-search" /><SearchDialog id="site-search" />'
    ],
    [
      'SearchDialogTrigger',
      'Overlays',
      'Links to a search page and, once enhanced, opens a SearchDialog with a Ctrl K or Command K hint.',
      '<SiteHeader><a slot="brand" href="/">Acme</a><SearchDialogTrigger slot="actions" fallbackHref="/search/" target="site-search" /></SiteHeader><SearchDialog id="site-search" />'
    ],
    [
      'SearchField',
      'Forms',
      'Captures search queries with native search semantics.',
      '<SearchField name="q" placeholder="Search docs" />'
    ],
    [
      'SectionHeader',
      'Layout',
      'Heads a section with a title, optional count, description, and actions.',
      '<SectionHeader title="Members" count={12}><Button slot="actions" size="sm" variant="secondary">Invite</Button></SectionHeader>'
    ],
    [
      'Select',
      'Forms',
      'Provides an enhanced single-choice list when text search is not needed.',
      '<Select name="framework" options={["Astro", "React", "Web Components"]} placeholder="Choose a framework" />'
    ],
    [
      'SelectionBar',
      'Actions',
      'Floats a bulk-action bar with a pluralized selected count, actions, and a clear button over a multi-select list.',
      '<SelectionBar count={3} label={{ one: "{count} photo selected", other: "{count} photos selected" }}><Button size="sm" variant="outline">Download</Button></SelectionBar>'
    ],
    [
      'Separator',
      'Layout',
      'Creates a semantic visual boundary between adjacent content groups.',
      '<section>Account settings</section><Separator /><section>Danger zone</section>'
    ],
    [
      'SettingsRow',
      'Forms',
      'Pairs a label and description with a control at the end of the row, stacking in narrow containers.',
      '<SettingsRow controlId="sync-cellular" label="Sync over cellular" description="Uses mobile data when Wi-Fi is unavailable."><Switch id="sync-cellular" aria-describedby="sync-cellular-description" /></SettingsRow>'
    ],
    [
      'Sheet',
      'Overlays',
      'Shows a side sheet for secondary flows.',
      '<Button data-ui-sheet-trigger="details-sheet">Open details</Button><Sheet id="details-sheet"><p>Details panel</p><Button data-ui-sheet-close>Close</Button></Sheet>'
    ],
    [
      'Sidebar',
      'Navigation',
      'Builds persistent app navigation that can collapse into an off-canvas sheet below 48rem.',
      '<Sidebar><a href="/dashboard">Dashboard</a><a href="/settings">Settings</a></Sidebar>'
    ],
    [
      'SidebarItem',
      'Navigation',
      'Links a Sidebar destination with an icon, a two-line label, a count, and current or disabled states.',
      '<Sidebar><nav aria-label="Workspace"><SidebarItem href="/inbox" label="Inbox" description="Messages and mentions" badge={12} current><Icon slot="icon" name="inbox" /></SidebarItem><SidebarItem href="/billing" label="Billing" disabled /></nav></Sidebar>'
    ],
    [
      'SidebarTrigger',
      'Navigation',
      'Opens a collapsed Sidebar as an off-canvas sheet on narrow screens and closes it from inside.',
      '<AppHeader><SidebarTrigger slot="leading" target="app-nav" /><span>Inbox</span></AppHeader><Sidebar collapse="sheet" id="app-nav" aria-label="App"><SidebarTrigger action="close" target="app-nav" /><nav aria-label="Workspace"><SidebarItem href="/inbox" label="Inbox" current /></nav></Sidebar>'
    ],
    [
      'SiteFooter',
      'Navigation',
      'Lays out a website footer with brand, navigation groups, and a bottom row for the colophon and legal links.',
      '<SiteFooter><a slot="brand" href="/">Acme</a><SiteFooterGroup title="Product" links={[{ href: "/docs", label: "Docs" }]} /><p slot="colophon">© 2026 Acme</p><a slot="legal" href="/privacy">Privacy</a></SiteFooter>'
    ],
    [
      'SiteFooterGroup',
      'Navigation',
      'Titles one group of website footer links and lists them, from link data or list items.',
      '<SiteFooterGroup title="Company" links={[{ href: "/about", label: "About" }, { href: "/careers", label: "Careers" }]} />'
    ],
    [
      'SiteHeader',
      'Navigation',
      'Builds a public website header whose navigation collapses behind a menu, inline or as a sheet, on narrow widths.',
      '<SiteHeader collapse="sheet"><a slot="brand" href="/">Acme</a><a href="/docs" aria-current="page">Docs</a><a href="/pricing">Pricing</a><ThemeToggle slot="actions" /></SiteHeader>'
    ],
    [
      'Skeleton',
      'Feedback',
      'Reserves space during loading states.',
      '<Skeleton style="height: 2.5rem" aria-label="Loading profile" />'
    ],
    [
      'SkipLink',
      'Navigation',
      'Lets keyboard users bypass repeated navigation and move directly to main content.',
      '<SkipLink href="#main">Skip to main content</SkipLink>'
    ],
    [
      'Slider',
      'Forms',
      'Captures numeric values across a bounded range.',
      '<Slider name="opacity" min="0" max="100" value="80" />'
    ],
    [
      'Sparkline',
      'Data display',
      'Shows a compact, text-labelled trend beside an existing metric.',
      '<Sparkline label="Downloads increased from 42 to 91" values={[42, 48, 63, 58, 74, 91]} area />'
    ],
    ['Spinner', 'Feedback', 'Indicates short loading states.', '<Spinner aria-label="Saving" />'],
    [
      'StatusDot',
      'Feedback',
      'Marks live, healthy, pending, or failing status with a small colored dot.',
      '<Badge variant="success"><StatusDot pulse />Operational</Badge>'
    ],
    [
      'SwipeCard',
      'Actions',
      'Lets people swipe a card toward the start or end to choose one of two actions, with matching buttons and arrow keys.',
      '<SwipeCard label="Suggested article" startAction={{ label: "Skip" }} endAction={{ label: "Save", tone: "brand" }}><h3>Designing for reduced motion</h3><p>Keep feedback without the motion.</p></SwipeCard>'
    ],
    [
      'Switch',
      'Forms',
      'Toggles a single setting on or off.',
      '<Switch name="notifications" aria-label="Enable notifications" />'
    ],
    [
      'Table',
      'Data display',
      'Styles semantic tables for records and comparisons.',
      '<Table><table><thead><tr><th>Package</th><th>Status</th></tr></thead><tbody><tr><td>Astro</td><td>Complete</td></tr></tbody></table></Table>'
    ],
    [
      'Tabs',
      'Navigation',
      'Switches between related panels.',
      '<Tabs initialValue="preview"><TabsList aria-label="Example"><TabsTrigger value="preview">Preview</TabsTrigger><TabsTrigger value="code">Code</TabsTrigger></TabsList><TabsPanel value="preview">Preview content</TabsPanel><TabsPanel value="code">Code content</TabsPanel></Tabs>'
    ],
    [
      'TagGroup',
      'Forms',
      'Groups removable or selectable tags.',
      '<TagGroup><span data-ui-tag role="listitem">Astro</span><span data-ui-tag role="listitem">Accessible</span></TagGroup>'
    ],
    [
      'Terminal',
      'Data display',
      'Shows commands and their output in a terminal window, with a decorative prompt and an optional copy action for the commands.',
      '<Terminal title="Setup" copy lines={[{ text: "pnpm add @santi020k/lumen-astro" }, { kind: "output", text: "Done in 1.4s", tone: "success" }, { kind: "comment", text: "# start the docs" }, { text: "pnpm dev" }]} />'
    ],
    [
      'Textarea',
      'Forms',
      'Captures longer free-form text.',
      '<Textarea name="notes" rows={5} placeholder="Add release notes..." />'
    ],
    [
      'ThemeBuilder',
      'Data display',
      'Builds scoped token previews with hue, scheme, manual color, and export controls.',
      '<ThemeBuilder data-ui-theme-target="#preview"><input data-ui-theme-brand-hue type="range" min="0" max="359" value="264" /><button data-ui-theme-export type="button">Copy CSS</button><textarea data-ui-theme-output></textarea></ThemeBuilder>'
    ],
    [
      'ThemeToggle',
      'Actions',
      'Switches between the configured light and dark color themes.',
      '<ThemeToggle>Switch theme</ThemeToggle>'
    ],
    ['TimeField', 'Forms', 'Captures a native time value.', '<TimeField name="startTime" aria-label="Start time" />'],
    [
      'Toast',
      'Feedback',
      'Displays temporary feedback for background actions.',
      '<Toast><strong>Saved</strong><p>Your changes are live.</p></Toast>'
    ],
    [
      'ToastViewport',
      'Feedback',
      'Configures where transient toast notifications are announced and stacked.',
      '<ToastViewport placement="top-right" maxCount={5} />'
    ],
    [
      'Toggle',
      'Actions',
      'Keeps the pressed state of a tool action such as pin, mute, or bold.',
      '<Toggle aria-label="Pin project" pressed={false}>Pin</Toggle>'
    ],
    [
      'ToggleGroup',
      'Actions',
      'Coordinates related pressed-state controls with shared keyboard navigation.',
      '<ToggleGroup><Toggle>Grid</Toggle><Toggle pressed>List</Toggle><Toggle>Compact</Toggle></ToggleGroup>'
    ],
    [
      'Tooltip',
      'Overlays',
      'Adds concise helper text to compact controls.',
      '<Tooltip><button aria-label="Save changes">Save</button><span role="tooltip">Save changes</span></Tooltip>'
    ],
    [
      'Tree',
      'Data display',
      'Displays hierarchical navigation or object collections.',
      '<Tree><div role="treeitem" aria-expanded="true">src</div><div role="treeitem">index.ts</div></Tree>'
    ],
    [
      'TreeGrid',
      'Data display',
      'Displays hierarchical rows with grid-like columns.',
      '<TreeGrid><div role="row"><span role="gridcell">Docs</span><span role="gridcell">Ready</span></div></TreeGrid>'
    ],
    [
      'Typography',
      'Layout',
      'Gives hand-authored semantic text consistent Lumen spacing, color, and reading rhythm.',
      '<article aria-labelledby="release-notes-title"><Typography><h2 id="release-notes-title">Release notes</h2><p>Lumen now includes production documentation.</p><ul><li>Live component examples</li><li>Framework-specific usage</li></ul></Typography></article>'
    ],
    [
      'VirtualList',
      'Data display',
      'Frames long scrollable collections for virtualization adapters.',
      '<VirtualList style="--ui-list-height: 16rem"><div>Row 1</div><div>Row 2</div></VirtualList>'
    ],
    [
      'LanguageToggle',
      'Actions',
      'Coordinates controlled or persistent locale selection and document language as a compact accessible control.',
      "<LanguageToggle defaultValue=\"en\" storageKey=\"site-language\" locales={[{ label: 'English', value: 'en' }, { label: 'Español', value: 'es' }]} />"
    ],
    [
      'Particles',
      'Layout',
      'Deprecated in favor of DotField. Adds a density-controlled decorative particle field behind foreground content.',
      '<div style="position: relative"><Particles density="medium" /><h2>Launch faster</h2></div>'
    ],
    [
      'DotChart',
      'Data display',
      'Shows one dot for each item and moves the same dots into new groups when the question changes.',
      "<DotChart label=\"Replies by city\" groupBy=\"city\" colorBy=\"reply\" data={[{ city: 'Bogotá', reply: 'Yes' }, { city: 'Cali', reply: 'No' }]} />"
    ],
    [
      'DotBorder',
      'Layout',
      'Lights a dotted perimeter around content on hover and keyboard focus.',
      '<DotBorder>Explore</DotBorder>'
    ],
    [
      'DotBurst',
      'Feedback',
      'Sends a brief spray of dots from an action when activated.',
      '<DotBurst>Celebrate</DotBurst>'
    ],
    [
      'DotConstellation',
      'Navigation',
      'Groups links or buttons into an interactive map of connected dots.',
      '<DotConstellation><Link data-dot-group="Web" href="/docs/components/button">Button</Link><Link data-dot-group="Web" href="/docs/components/input">Input</Link><Link data-dot-group="Motion" href="/docs/components/dot-field">DotField</Link></DotConstellation>'
    ],
    [
      'DotDrawing',
      'Forms',
      'Turns a pointer or keyboard sketch into dots and exportable SVG path data.',
      '<DotDrawing label="Sketch with arrows and Space. Delete clears the drawing." value="33445566778899" />'
    ],
    [
      'DotScroll',
      'Data display',
      'Moves dots between SVG outlines as the page scrolls.',
      '<DotScroll paths="M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58" />'
    ],
    [
      'DotCounter',
      'Layout',
      'Displays a number that reforms from dots when its value changes.',
      '<DotCounter value={280} />'
    ],
    [
      'DotDissolve',
      'Layout',
      'Scatters a surface into dots on hover or focus and restores it on exit.',
      '<DotDissolve><span>Explore Lumen</span></DotDissolve>'
    ],
    [
      'DotMagnet',
      'Layout',
      'Pulls dotted lettering toward the pointer and scatters it on press.',
      '<DotMagnet text="Lumen" />'
    ],
    [
      'DotPageTransition',
      'Layout',
      'Moves dots between the outgoing and incoming page titles.',
      '<DotPageTransition text="Guides" from="Docs" />'
    ],
    [
      'DotPoster',
      'Layout',
      'Draws a repeatable composition of flowing dot ribbons from a seed.',
      '<DotPoster seed="Aurora" />'
    ],
    [
      'DotReadingProgress',
      'Layout',
      'Lights up a row of dots as the reader moves through a document.',
      '<DotReadingProgress />'
    ],
    [
      'DotReveal',
      'Layout',
      'Assembles visible content through a field of expanding dots.',
      '<DotReveal><span>Explore Lumen</span></DotReveal>'
    ],
    [
      'DotScramble',
      'Layout',
      'Resolves a shuffled grid of dotted letters into a readable word.',
      '<DotScramble text="Hello" />'
    ],
    [
      'DotTicker',
      'Layout',
      'Loops a dotted line of text across the available width.',
      '<DotTicker text="Design · Build · Share ·" />'
    ],
    [
      'DotTypography',
      'Layout',
      'Draws responsive multiline headings in dots using the surrounding font.',
      '<DotTypography text="Hello world" />'
    ],
    ['DotScene', 'Layout', 'Combines multiple particle layers on one responsive canvas.', '<DotScene />'],
    ['DotSequence', 'Layout', 'Moves particles between a sequence of shapes, words and images.', '<DotSequence />'],
    ['DotGeometry', 'Layout', 'Projects rotating three-dimensional shapes into dots.', '<DotGeometry />'],
    ['DotAudio', 'Layout', 'Paints a particle wave from audio levels.', '<DotAudio />'],
    ['DotPhysics', 'Layout', 'Moves particles in response to pointer forces.', '<DotPhysics />'],
    ['DotIllustration', 'Layout', 'Draws a reusable dotted illustration.', '<DotIllustration />'],
    ['DotGradient', 'Layout', 'Blends color stops through a moving dot field.', '<DotGradient />'],
    ['DotSignature', 'Layout', 'Captures handwriting as a dotted trace.', '<DotSignature />'],
    [
      'AnimationTimeline',
      'Layout',
      'Arranges draggable scenes along a playback range.',
      '<AnimationTimeline><Slider aria-label="Position" value="25" /><Button data-scene="0">First</Button><Button data-scene="1">Next</Button></AnimationTimeline>'
    ],
    [
      'KeyframeEditor',
      'Layout',
      'Positions the playback position among property keyframes.',
      '<KeyframeEditor><Slider aria-label="Key position" value="40" /><Button>Start</Button><Button>End</Button></KeyframeEditor>'
    ],
    [
      'GradientEditor',
      'Layout',
      'Previews a gradient from editable color stops.',
      '<GradientEditor><ColorPicker aria-label="Start" value="#9281ff" /><ColorPicker aria-label="End" value="#60efe4" /></GradientEditor>'
    ],
    [
      'CanvasToolbar',
      'Layout',
      'Groups canvas actions with arrow key navigation.',
      '<CanvasToolbar><Button>Undo</Button><Button>Redo</Button></CanvasToolbar>'
    ],
    [
      'PresetGallery',
      'Layout',
      'Filters a collection of selectable visual presets.',
      '<PresetGallery><Input type="search" aria-label="Filter presets" /><Button data-preset="sun">Sun</Button><Button data-preset="moon">Moon</Button></PresetGallery>'
    ],
    [
      'DotSpectrum',
      'Layout',
      'Draws a flowing ribbon of dots in a gradient of theme colors.',
      '<DotSpectrum speed={1} />'
    ],
    [
      'DotTrail',
      'Layout',
      'Traces an SVG path with a stream of fading dots.',
      '<DotTrail path="M4 73C19 73 17 15 40 24S56 94 78 52L96 19" />'
    ],
    [
      'DotTransition',
      'Layout',
      'Reveals updated content through an expanding pattern of dots.',
      '<DotTransition><p>Project saved</p></DotTransition>'
    ],
    [
      'DotCursor',
      'Layout',
      'Draws a short, fading trail behind a mouse or pen inside one region.',
      '<DotCursor>Move your pointer here</DotCursor>'
    ],
    [
      'DotField',
      'Layout',
      'Draws a lattice, knot, orbit or wave of dots that follows the pointer and keeps clear of text.',
      '<DotField><h1>Every trip, on one map</h1><Button>Start a trip</Button></DotField>'
    ],
    [
      'DotFlow',
      'Data display',
      'Joins amounts into one stream of dots and splits it by where they go.',
      "<DotFlow label=\"Budget for July\" from={[{ label: 'Salary', value: 3200 }]} to={[{ label: 'Rent', value: 1400 }, { label: 'Savings', value: 1800, status: 'pending' }]} />"
    ],
    [
      'DotGlobe',
      'Data display',
      'Draws a globe of dots with settled lines for done routes and moving ones for planned routes.',
      "<DotGlobe label=\"Trips so far and next\" routes={[{ from: 'CO', to: 'ES', status: 'done' }, { from: 'CO', to: 'JP' }]} />"
    ],
    [
      'DotImage',
      'Media',
      'Gathers loose dots into a picture, or keeps the picture as a halftone in its own colors or a theme color.',
      '<DotImage src="/demo-media/lake-dusk.webp" alt="A mountain lake at dusk" width={1440} height={960} />'
    ],
    [
      'DotMorph',
      'Data display',
      'Moves a set of dots between filled SVG paths as the mark changes.',
      '<DotMorph label="Diamond" path="M12 1 23 12 12 23 1 12Z" />'
    ],
    [
      'DotProgress',
      'Feedback',
      'Fills a circle or your own shape with one dot for each part of a goal, and keeps what is on its way loose.',
      '<DotProgress label="Trip savings" value={620} pending={80} max={1000} valueLabel="€620 of €1,000, €80 on the way" />'
    ],
    [
      'DotShape',
      'Data display',
      'Draws short text, a number or an inline SVG mark in dots.',
      '<DotShape text="100" />'
    ],
    [
      'DotStatus',
      'Feedback',
      'Shows progress with dots that turn into a check or a cross, without JavaScript.',
      '<DotStatus status="pending" label="Saving" />'
    ],
    [
      'DotSurface',
      'Feedback',
      'Scatters a card or panel into dots while it is pending and settles them into the finished content.',
      '<DotSurface status="pending" label="Adding your card"><Card>Lumen Pay •••• 4821</Card></DotSurface>'
    ],
    [
      'DotText',
      'Data display',
      'Reveals a short word or number in dots while keeping the text selectable.',
      '<DotText text="Hello" />'
    ],
    [
      'DotVeil',
      'Data display',
      'Covers a spoiler, a code or an answer with loose dots until someone asks for it. It hides content from view and does not protect it.',
      '<DotVeil label="the ending"><p>The butler did it.</p></DotVeil>'
    ],
    [
      'VoiceRecorder',
      'Media',
      'Record a voice note, listen back, trim it and attach the audio to a form.',
      '<VoiceRecorder label="Voice note" name="voice" maxSeconds={60} />'
    ],
    [
      'DotWave',
      'Media',
      'Plays a sound with a wave of dots that settles as you listen.',
      '<DotWave label="Arrival chime" src="/demo-media/chime.mp3" duration={9} />'
    ],
    [
      'MotionToggle',
      'Actions',
      'Pauses every Lumen animation on the page and remembers the choice.',
      '<MotionToggle />'
    ],
    [
      'ChoiceList',
      'Forms',
      'Shows checkbox or radio cards as rows in one frame under a shared question.',
      '<ChoiceList legend="Delivery"><RadioCard name="delivery" value="standard" label="Standard" description="Arrives in 3 to 5 days." /><RadioCard name="delivery" value="express" label="Express" description="Arrives tomorrow." /></ChoiceList>'
    ],
    [
      'FieldGroup',
      'Forms',
      'Joins related fields, such as card number, expiry and code, in one frame.',
      '<FieldGroup legend="Card details"><Field><Label for="card-number">Card number</Label><Input id="card-number" name="number" /></Field><Field span="half"><Label for="card-expiry">Expiry</Label><Input id="card-expiry" name="expiry" /></Field><Field span="half"><Label for="card-code">Code</Label><Input id="card-code" name="code" /></Field></FieldGroup>'
    ],
    [
      'FormActions',
      'Forms',
      'Closes a form with its buttons and an optional announced status, and can stick to the viewport.',
      '<FormActions status="Unsaved changes"><Button type="reset" variant="ghost">Discard</Button><Button type="submit">Save changes</Button></FormActions>'
    ],
    [
      'FormSection',
      'Forms',
      'Titles a part of a form and sets its description beside the fields when there is room.',
      '<FormSection title="Profile" description="People see this on your public page."><Field><Label for="display-name">Display name</Label><Input id="display-name" name="name" /></Field></FormSection>'
    ],
    [
      'AnimatedNumber',
      'Data display',
      'Animates a formatted metric while keeping one stable accessible value.',
      '<AnimatedNumber value={1234} prefix="$" />'
    ],
    [
      'RevealGroup',
      'Layout',
      'Reveals a group of direct children with tokenized, reduced-motion-aware staggering.',
      '<RevealGroup stagger={80}><Card>Plan</Card><Card>Build</Card><Card>Ship</Card></RevealGroup>'
    ],
    [
      'ScrollReveal',
      'Layout',
      'Animates wrapped content as it first enters the viewport.',
      '<ScrollReveal animation="slide-up"><article>New release highlights</article></ScrollReveal>'
    ],
    [
      'SplitText',
      'Data display',
      'Splits a heading or phrase into masked word or character spans for a staggered, reduced-motion-aware reveal.',
      '<h1><SplitText text="Ship calm interfaces" trigger="load" /></h1>'
    ],
    [
      'Stat',
      'Data display',
      'Pairs one prominent metric with a concise descriptive label.',
      '<Stat label="Active workspaces" value="1,234" variant="accent" />'
    ],
    [
      'StatDescription',
      'Data display',
      'Adds supporting context to a composed statistic.',
      '<Stat><StatDescription>Across all workspaces</StatDescription></Stat>'
    ],
    [
      'StatGroup',
      'Data display',
      'Arranges related Stats in a responsive row that wraps on narrow widths, with optional dividers.',
      '<StatGroup aria-label="Workspace usage" dividers><Stat label="Seats" value="3 of 5" /><Stat label="Storage" value="64%" /></StatGroup>'
    ],
    [
      'StatIcon',
      'Data display',
      'Provides an icon region for a composed statistic.',
      '<Stat><StatIcon><Icon name="users" decorative /></StatIcon></Stat>'
    ],
    [
      'StatLabel',
      'Data display',
      'Labels a composed statistic.',
      '<Stat><StatLabel>Active workspaces</StatLabel></Stat>'
    ],
    [
      'StatTrend',
      'Data display',
      'Communicates a metric delta with a semantic tone.',
      '<Stat><StatTrend tone="success">Up 12%</StatTrend></Stat>'
    ],
    [
      'StatValue',
      'Data display',
      'Displays the prominent value in a composed statistic.',
      '<Stat><StatValue>1,234</StatValue></Stat>'
    ],
    [
      'Stack',
      'Layout',
      'Arranges children with tokenized direction, spacing, and alignment.',
      '<Stack direction="horizontal" gap="sm"><Button>Save</Button><Button variant="secondary">Cancel</Button></Stack>'
    ],
    [
      'Meter',
      'Data display',
      'Displays a scalar value within a known range, optionally as one segment per slot for quotas.',
      '<Meter aria-label="Seats used" value={3} max={5} segments={5} />'
    ],
    [
      'Note',
      'Data display',
      'Deprecated in favor of Callout. Keeps supplementary information visually attached to nearby content.',
      '<Note label="Compatibility">Requires Safari 16.4 or newer.</Note>'
    ],
    [
      'Rating',
      'Data display',
      'Collects or presents a bounded star-based score.',
      '<Rating aria-label="Rate this component" value={4} max={5} />'
    ],
    [
      'Timeline',
      'Data display',
      'Orders milestones or activity events along a chronological track.',
      '<Timeline><TimelineItem><strong>10:00</strong> Design approved</TimelineItem><TimelineItem><strong>14:30</strong> Release deployed</TimelineItem></Timeline>'
    ],
    [
      'Timer',
      'Data display',
      'Shows a live countdown or elapsed time that ticks each second without announcing every tick.',
      '<Timer to="2026-12-31T23:59:59Z" format="units" announce="complete" aria-label="Offer ends in" />'
    ],
    [
      'AnimatedLogo',
      'Brand',
      'Reveals any inline SVG logo with accessible, reduced-motion-aware animation.',
      '<AnimatedLogo><svg role="img" aria-label="Acme" viewBox="0 0 120 32">...</svg></AnimatedLogo>'
    ],
    [
      'AnimatedPortrait',
      'Brand',
      'Deprecated in favor of Image and Badge. Presents a portrait with optional motion and floating profile facts.',
      '<AnimatedPortrait src="/portrait.jpg" alt="Portrait of Ana" showFloatingBadges />'
    ],
    [
      'ButtonLink',
      'Navigation',
      'Gives navigation the visual emphasis of a button while retaining anchor semantics.',
      '<ButtonLink href="/docs" showArrow>Read the docs</ButtonLink>'
    ],
    [
      'CoverImage',
      'Data display',
      'Presents responsive editorial artwork with optional hover lift and gradient treatment.',
      '<CoverImage image={cover} alt="Abstract purple forms" showBottomGradient />'
    ],
    [
      'GradientDivider',
      'Layout',
      'Separates sections with a decorative brand-colored gradient line.',
      '<section>Overview</section><GradientDivider /><section>Details</section>'
    ],
    [
      'Stepper',
      'Navigation',
      'Shows a person’s current position and progress through an ordered multi-step flow.',
      '<Stepper steps={["Account", "Workspace", "Review"]} currentStep={1} />'
    ],
    [
      'Steps',
      'Layout',
      'Numbers documentation or quick-start steps in an ordered list, with an optional rail between markers.',
      '<Steps layout="rail"><StepsItem title="Install the package"><InstallCommand command="pnpm add @santi020k/lumen" label="Install Lumen" /></StepsItem><StepsItem title="Import the styles">Load the stylesheet once in your root layout.</StepsItem></Steps>'
    ],
    [
      'FileUpload',
      'Forms',
      'Collects files through a picker or drag-and-drop target.',
      '<FileUpload accept="image/*" aria-label="Upload profile image" />'
    ],
    [
      'Tour',
      'Overlays',
      'Guides people through product features using a sequence of anchored steps.',
      '<Tour steps={[{ target: "#publish", content: "Publish your changes when they are ready." }]} />'
    ],
    [
      'Anchor',
      'Navigation',
      'Links to sections within a long page and exposes the page’s local structure.',
      '<Anchor items={[{ href: "#installation", label: "Installation", depth: 2 }, { href: "#usage", label: "Usage", depth: 3 }]} />'
    ],
    [
      'Segmented',
      'Forms',
      'Presents a small, always-visible set of mutually exclusive values.',
      '<Segmented options={["Day", "Week", "Month"]} aria-label="Calendar view" />'
    ],
    [
      'Toolbar',
      'Layout',
      'Groups frequently used controls into one compact action row.',
      '<Toolbar aria-label="Text formatting"><Button>Bold</Button><Button>Italic</Button></Toolbar>'
    ],
    [
      'Descriptions',
      'Data display',
      'Presents a set of labeled facts as an aligned key–value list.',
      '<Descriptions items={[{ label: "Owner", value: "Alice" }, { label: "Status", value: "Active" }]} />'
    ],
    [
      'DescriptionItem',
      'Data display',
      'Composes rich description item content.',
      '<DescriptionItem>Record item</DescriptionItem>'
    ],
    [
      'DescriptionTerm',
      'Data display',
      'Composes rich description term content.',
      '<DescriptionTerm>Record term</DescriptionTerm>'
    ],
    [
      'DescriptionDetail',
      'Data display',
      'Composes rich description detail content.',
      '<DescriptionDetail>Record detail</DescriptionDetail>'
    ],
    [
      'Popconfirm',
      'Overlays',
      'Requests a brief confirmation beside the action that triggered it.',
      '<Popconfirm title="Delete this item?" confirmLabel="Delete"><Button variant="destructive">Delete</Button></Popconfirm>'
    ],
    [
      'Transfer',
      'Forms',
      'Moves selected items between available and chosen collections.',
      '<Transfer sourceTitle="Available members" targetTitle="Project members" items={[{ key: "1", label: "Ana" }]} />'
    ],
    [
      'Cascader',
      'Forms',
      'Selects one value by drilling through dependent levels of a hierarchy.',
      '<Cascader placeholder="Choose location" options={[{ label: "Colombia", value: "co", children: [{ label: "Bogotá", value: "bog" }] }]} />'
    ],
    [
      'TreeSelect',
      'Forms',
      'Selects nodes from a branching hierarchy inside a dropdown.',
      '<TreeSelect placeholder="Choose team" treeData={[{ label: "Design", value: "design", children: [{ label: "Research", value: "research" }] }]} />'
    ],
    [
      'Mentions',
      'Forms',
      'Captures multi-line text with suggestions triggered by @ mentions.',
      '<Mentions placeholder="Comment and @mention a teammate" options={["alice", "bob", "carol"]} />'
    ],
    [
      'QRCode',
      'Data display',
      'Renders a scannable QR code for a URL or other short value, with module shapes, colors and a logo.',
      '<QRCode value="https://example.com" label="Open example.com" shape="rounded" size={160} />'
    ],
    [
      'Watermark',
      'Layout',
      'Overlays a text or image watermark on content.',
      '<Watermark content="Draft"><div>Content</div></Watermark>'
    ],
    [
      'Affix',
      'Layout',
      'Deprecated in favor of position: sticky in your own CSS. Keeps controls visible after their original position scrolls out of view.',
      '<Affix offset={64}><Button>Save draft</Button></Affix>'
    ],
    [
      'SpeedDial',
      'Navigation',
      'Expands a floating primary action into a compact set of related actions.',
      '<SpeedDial actions={[{ icon: "file-plus-corner", label: "New document" }, { icon: "folder-plus", label: "New folder" }]} label="Create new" />'
    ],
    [
      'Grid',
      'Layout',
      'Arranges content in fixed or responsive tokenized columns.',
      '<Grid columns="auto"><Card>Analytics</Card><Card>Commerce</Card></Grid>'
    ],
    [
      'ScatterChart',
      'Data display',
      'Shows numeric relationships and bubble magnitude across one or more series.',
      '<ScatterChart aria-label="Conversion by engagement" series={[{ id: "conversion", label: "Conversion", data: [{ x: 12, y: 24, size: 18 }, { x: 38, y: 57, size: 32 }] }]} />'
    ],
    [
      'Heatmap',
      'Data display',
      'Encodes a labelled matrix with a sequential visualization scale.',
      '<Heatmap aria-label="Activity by weekday and hour" data={[{ x: "Morning", y: "Monday", value: 18 }, { x: "Afternoon", y: "Monday", value: 42 }]} />'
    ],
    [
      'RangeChart',
      'Data display',
      'Shows ordered low-to-high intervals as a tokenized range band.',
      '<RangeChart aria-label="Weekly forecast range" data={[{ x: "Mon", low: 17, high: 28 }, { x: "Tue", low: 19, high: 31 }]} />'
    ],
    [
      'ComboChart',
      'Data display',
      'Combines bars, lines, and areas on one meaningful shared value domain.',
      '<ComboChart aria-label="Revenue and margin by quarter" series={[{ id: "revenue", label: "Revenue", mark: "bar", data: [{ x: "Q1", y: 128 }] }, { id: "margin", label: "Margin", mark: "line", data: [{ x: "Q1", y: 42 }] }]} />'
    ],
    [
      'VisuallyHidden',
      'Layout',
      'Keeps meaningful content available to assistive technology without displaying it.',
      '<Button><Icon name="search" decorative /><VisuallyHidden>Search</VisuallyHidden></Button>'
    ],
    [
      'CalendarHeatmap',
      'Data display',
      'Shows daily patterns with explicit missing observations.',
      '<CalendarHeatmap aria-label="Daily activity" startDate="2026-08-01" endDate="2026-08-28" data={[{ date: "2026-08-01", value: 3 }]} />'
    ],
    [
      'FunnelChart',
      'Data display',
      'Compares ordered conversion stages without inferred percentages.',
      '<FunnelChart aria-label="Activation funnel" data={[{ id: "visits", label: "Visits", value: 4800 }, { id: "paid", label: "Paid", value: 640 }]} />'
    ],
    [
      'BoxPlot',
      'Data display',
      'Shows precomputed quartiles, whiskers and outliers.',
      '<BoxPlot aria-label="Response distribution" data={[{ id: "north", label: "North", min: 12, q1: 22, median: 31, q3: 44, max: 61, outliers: [73] }]} />'
    ],
    [
      'BulletChart',
      'Data display',
      'Compares a measured value with a target and optional labeled performance ranges.',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the string is a JSX code sample that shows a template literal.
      '<BulletChart aria-label="Delivery performance" heading="On-time delivery" value={86} target={95} ranges={[{ end: 70, label: "Developing" }, { end: 90, label: "Consistent" }, { end: 100, label: "Excellent" }]} formatValue={value => `${value}%`} />'
    ],
    [
      'LollipopChart',
      'Data display',
      'Rank categories using a dot and a zero-based stem.',
      '<LollipopChart aria-label="Team performance" data={[{ id: "design", label: "Design", value: 88 }, { id: "engineering", label: "Engineering", value: 91 }]} />'
    ],
    [
      'DumbbellChart',
      'Data display',
      'Compare two measurements per category with connected dots.',
      '<DumbbellChart aria-label="Team performance" data={[{ id: "design", label: "Design", reference: 62, value: 88 }, { id: "engineering", label: "Engineering", reference: 76, value: 91 }]} />'
    ],
    [
      'Histogram',
      'Data display',
      'Shows a numeric distribution using explicit bins and an accessible frequency table.',
      '<Histogram aria-label="Response times" bins={[{ start: 0, end: 100, count: 8 }, { start: 100, end: 200, count: 24 }]} />'
    ],
    [
      'WaterfallChart',
      'Data display',
      'Explains signed changes and explicit total checkpoints.',
      '<WaterfallChart aria-label="Balance changes" data={[{ id: "opening", label: "Opening", kind: "total", value: 120 }, { id: "expenses", label: "Expenses", value: -20 }]} />'
    ],
    [
      'ChangeSummary',
      'Data display',
      'Compares explicit current and proposed values before a user confirms a change.',
      '<ChangeSummary label="Review changes" items={[{ id: "owner", label: "Owner", before: "Alice", after: "Bob", changed: true }]} />'
    ],
    [
      'FilterBar',
      'Data display',
      'Composes dashboard filtering, active criteria, and result announcements without owning queries.',
      '<FilterBar label="Filters" resultLabel="12 records"><SearchField aria-label="Search records" /></FilterBar>'
    ],
    [
      'ChartMotion',
      'Data display',
      'Animates stable SVG marks without delaying accessible chart values.',
      '<ChartMotion><LineChart heading="Weekly progress" series={[{ id: "completed", label: "Completed tasks", data: [{ id: "mon", x: "Mon", y: 12 }, { id: "tue", x: "Tue", y: 18 }] }]} /></ChartMotion>'
    ],
    [
      'Thread',
      'Layout',
      'Connects two elements with a line that follows their positions.',
      '<Thread from="save" to="saved" variant="dotted" />'
    ],
    [
      'MotionGroup',
      'Layout',
      'Coordinates keyed list entrances, exits, and changes in position.',
      '<MotionGroup><Card data-ui-motion-key="overview">Overview</Card><Card data-ui-motion-key="activity">Activity</Card></MotionGroup>'
    ],
    [
      'VisualEffect',
      'Brand',
      'Adds optional token-based backgrounds, highlights, and drawing effects.',
      '<VisualEffect variant="mesh"><Typography>Build a calmer workspace.</Typography></VisualEffect>'
    ],
    [
      'ApprovalCard',
      'Feedback',
      'Presents an application-owned proposal and explicit decision controls.',
      '<ApprovalCard label="Review proposal" requestId="demo-proposal" statusLabel="Awaiting your decision"><p>Apply this change to the demonstration project.</p></ApprovalCard>'
    ],
    [
      'PromptComposer',
      'Forms',
      'Composes prompts with explicit submission and cancellation events.',
      '<PromptComposer label="Ask about your project" />'
    ],
    [
      'SourceCitation',
      'Data display',
      'Links to a safely validated source with a meaningful label.',
      '<SourceCitation href="https://lumen.santi020k.com/docs" label="Lumen documentation" />'
    ],
    [
      'Marquee',
      'Layout',
      'Drifts a decorative band of short items with pure CSS and rests as a static line under reduced motion.',
      "<Marquee items={['Build', 'Lead', 'Ship']} outline=\"alternate\" />"
    ],
    [
      'ShareLinks',
      'Navigation',
      'Shares a page through copy link, the native share sheet, and encoded platform links.',
      '<ShareLinks url="https://lumen.santi020k.com/docs" title="Lumen documentation" />'
    ],
    [
      'Testimonial',
      'Data display',
      'Attributed quote figure with author identity and an optional source.',
      '<Testimonial author="Alex Rivera" authorRole="Product lead" context="Example Studio" initials="AR"><p>Calm, thorough handoffs.</p></Testimonial>'
    ],
    [
      'TestimonialGroup',
      'Data display',
      'Spotlight or grid layout for several testimonials.',
      '<TestimonialGroup label="Client testimonials" items={[{ author: "Alex Rivera", quote: "Calm, thorough handoffs." }, { author: "Jordan Lee", quote: "Clear trade-offs." }]} />'
    ],
    [
      'TextRoll',
      'Actions',
      'Rolls a short link or button label upward on hover or keyboard focus.',
      '<ButtonLink href="/docs/"><TextRoll mode="chars" text="Read the guide" /></ButtonLink>'
    ],
    [
      'Parallax',
      'Layout',
      'Moves its direct children with CSS scroll-driven animation while the root crosses the viewport, and stays static under reduced motion.',
      '<Parallax clip from={-3} to={3} zoom={1.08}><Image alt="Team planning around a whiteboard" src={cover} /></Parallax>'
    ],
    [
      'ViewProgress',
      'Layout',
      'Scrubs a --ui-view-progress number from 0 to 1 on its own root for scroll-linked styles without JavaScript.',
      '<ViewProgress class="arc-sheet" range="entry"><h2>Release notes</h2></ViewProgress>'
    ],
    [
      'StreamMessage',
      'Data display',
      'Separates streamed content from accessible state announcements.',
      '<StreamMessage status="complete" statusLabel="Response complete"><p>Your release preview is ready.</p></StreamMessage>'
    ],
    [
      'ToolActivity',
      'Feedback',
      'Discloses observable tool activity and application-owned results.',
      '<ToolActivity label="Read project documentation" status="success" statusLabel="Documentation retrieved"><p>Two relevant guides are available.</p></ToolActivity>'
    ],
    [
      'WorldMap',
      'Data display',
      'Highlights countries and labeled locations on a reusable animated dotted or solid world map.',
      '<WorldMap countries={lumenWorldMapCountries} label="Sample destinations" highlightedCountries={["CO", "JP"]} />'
    ],
    [
      'SecretValue',
      'Data display',
      'Masks a credential or PIN until the user reveals it, loads the value on demand, and offers copy only after reveal.',
      '<SecretValue id="api-key" label="API key" autoHideAfter={30000} />'
    ],
    [
      'Reasoning',
      'Feedback',
      'Discloses model reasoning while it streams and collapses once when the answer is ready.',
      '<Reasoning label="Thought for 12 seconds"><p>The release notes list three breaking changes.</p></Reasoning>'
    ],
    [
      'MessageActions',
      'Actions',
      'Groups copy, retry, and rating controls under a response; the application regenerates responses and stores ratings.',
      '<MessageActions copyValue="Your release preview is ready." messageId="release-preview" retry />'
    ],
    [
      'PromptSuggestions',
      'Forms',
      'Offers starter prompts that fill a PromptComposer, so an empty conversation has a clear first step.',
      '<PromptSuggestions suggestions={[{ label: "Summarize the release" }, { label: "Find breaking changes" }]} target="composer" />'
    ],
    [
      'WorkspacePanel',
      'Layout',
      'Groups a titled header, optional controls, and the content they describe in a named panel.',
      '<WorkspacePanel title="Usage" description="Requests in the last 30 days." padded><Stat><StatLabel>Requests</StatLabel><StatValue>1,284</StatValue></Stat></WorkspacePanel>'
    ]
  ] as const satisfies readonly ComponentDocTuple[]
).map(([name, category, summary, example]) => ({
  ...(adapterNotesByComponent[name] ? { adapterNotes: adapterNotesByComponent[name] } : {}),
  apiReference: [
    ...(glassApiComponentNameSet.has(name) ? [glassApiRow] : []),
    ...apiReferenceByComponent[name],
    ...commonApiRows
  ],
  figmaNodeId: figmaNodeIdByComponent[name],
  glass: glassComponentNameSet.has(name),
  ...(componentGuidanceByName[name] ? { guidance: componentGuidanceByName[name] } : {}),
  ...(keyboardInteractionsByComponent[name]
    ? { keyboardInteractions: [...keyboardInteractionsByComponent[name]] }
    : {}),
  name,
  category,
  ...(runtimeEventsByComponent[name] ? { runtimeEvents: [...runtimeEventsByComponent[name]] } : {}),
  summary,
  example
}))

export const componentCategories = [...new Set(componentDocs.map(component => component.category))].sort()

// ---------------------------------------------------------------------------
// React hooks reference
// ---------------------------------------------------------------------------

export interface ReactHookDoc {
  code: string
  controller: readonly ReactHookApiRow[]
  description: string
  name: string
  options: readonly ReactHookApiRow[]
}

interface ReactHookApiRow {
  defaultValue: string
  description: string
  name: string
  type: string
}

const hookApiRow = (name: string, type: string, defaultValue: string, description: string): ReactHookApiRow => ({
  defaultValue,
  description,
  name,
  type
})

export const reactHooksReference: ReactHookDoc[] = [
  {
    name: 'useDialog',
    description:
      'Manages modal and alert dialog lifecycle — open, close, focus trapping, backdrop click dismiss, and Escape key handling. Spreads props onto a <dialog> element.',
    options: [
      hookApiRow('alert', 'boolean', 'false', 'Render as an alert dialog that blocks backdrop-click dismiss.'),
      hookApiRow('defaultOpen', 'boolean', 'false', 'Initial open state for uncontrolled usage.'),
      hookApiRow(
        'open',
        'boolean',
        '-',
        'Controlled open state. When provided the hook does not manage open internally.'
      ),
      hookApiRow('onOpenChange', '(open: boolean) => void', '-', 'Callback fired when the open state changes.'),
      hookApiRow('id', 'string', 'auto', 'Explicit id for the dialog element.')
    ],
    controller: [
      hookApiRow(
        'dialogProps',
        'LumenProps<"dialog">',
        '-',
        'Spread onto the <dialog> element. Includes aria-modal, data attributes, click and keydown handlers.'
      ),
      hookApiRow(
        'triggerProps',
        'LumenProps<"button">',
        '-',
        'Spread onto the trigger button. Binds the click handler that opens the dialog.'
      ),
      hookApiRow('closeProps', 'LumenProps<"button">', '-', 'Spread onto any close button inside the dialog.'),
      hookApiRow('dialogRef', 'RefObject<HTMLDialogElement>', '-', 'Ref to the dialog DOM element.'),
      hookApiRow('triggerRef', 'RefObject<HTMLElement>', '-', 'Ref to the trigger DOM element.'),
      hookApiRow('open', 'boolean', '-', 'Current open state.'),
      hookApiRow('close', '() => void', '-', 'Imperatively close the dialog.'),
      hookApiRow('setOpen', 'Dispatch<SetStateAction<boolean>>', '-', 'State setter for controlled usage.')
    ],
    code: `import { Button, Drawer, useDialog } from '@santi020k/lumen-react'

// Spread the props onto a plain dialog surface such as Drawer or Sheet. Dialog and AlertDialog run
// useDialog themselves: pass them open and onOpenChange, and close them with DialogClose.
export function FiltersDrawer() {
  const dialog = useDialog()

  return (
    <>
      <Button {...dialog.triggerProps}>Open filters</Button>
      <Drawer {...dialog.dialogProps} aria-labelledby="filters-title">
        <h2 id="filters-title">Filters</h2>
        <p>Adjust the records shown in this view.</p>
        <Button {...dialog.closeProps} variant="secondary">Close</Button>
      </Drawer>
    </>
  )
}`
  },
  {
    name: 'usePopover',
    description:
      'Manages popover disclosure — toggle, outside click close, Escape key dismiss, and arrow key navigation through focusable panel items.',
    options: [
      hookApiRow('defaultOpen', 'boolean', 'false', 'Initial open state for uncontrolled usage.'),
      hookApiRow('open', 'boolean', '-', 'Controlled open state.'),
      hookApiRow('onOpenChange', '(open: boolean) => void', '-', 'Callback fired when the open state changes.'),
      hookApiRow('id', 'string', 'auto', 'Explicit id for the panel element.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the root wrapper element.'),
      hookApiRow(
        'triggerProps',
        'LumenProps<"button">',
        '-',
        'Spread onto the trigger button. Binds click, ArrowDown, Enter, and Space key handlers.'
      ),
      hookApiRow(
        'panelProps',
        'LumenProps<"div">',
        '-',
        'Spread onto the popover panel. Includes Escape, arrow, Home, and End key handlers.'
      ),
      hookApiRow('rootRef', 'RefObject<HTMLElement>', '-', 'Ref to the root wrapper.'),
      hookApiRow('triggerRef', 'RefObject<HTMLElement>', '-', 'Ref to the trigger element.'),
      hookApiRow('panelRef', 'RefObject<HTMLElement>', '-', 'Ref to the panel element.'),
      hookApiRow('open', 'boolean', '-', 'Current open state.'),
      hookApiRow('close', '() => void', '-', 'Close the popover.'),
      hookApiRow('toggle', '() => void', '-', 'Toggle the popover.'),
      hookApiRow('setOpen', 'Dispatch<SetStateAction<boolean>>', '-', 'State setter for controlled usage.')
    ],
    code: `import { Button, Popover, PopoverTrigger, PopoverPanel } from '@santi020k/lumen-react'
import { usePopover } from '@santi020k/lumen-react'

export function NotificationsPopover() {
  const popover = usePopover()

  return (
    <Popover {...popover.rootProps}>
      <PopoverTrigger {...popover.triggerProps}>Notifications</PopoverTrigger>
      <PopoverPanel {...popover.panelProps}>
        <p>No new notifications.</p>
      </PopoverPanel>
    </Popover>
  )
}`
  },
  {
    name: 'useDropdownMenu',
    description:
      'Manages dropdown menu disclosure — identical API to usePopover but sets aria-haspopup to "menu" for correct ARIA semantics on menu triggers.',
    options: [
      hookApiRow('defaultOpen', 'boolean', 'false', 'Initial open state.'),
      hookApiRow('open', 'boolean', '-', 'Controlled open state.'),
      hookApiRow('onOpenChange', '(open: boolean) => void', '-', 'Callback fired when the open state changes.'),
      hookApiRow('id', 'string', 'auto', 'Explicit id for the menu panel.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the root wrapper.'),
      hookApiRow(
        'triggerProps',
        'LumenProps<"button">',
        '-',
        'Spread onto the menu trigger. Sets aria-haspopup="menu".'
      ),
      hookApiRow('panelProps', 'LumenProps<"div">', '-', 'Spread onto the menu panel with keyboard navigation.'),
      hookApiRow('open', 'boolean', '-', 'Current open state.'),
      hookApiRow('close', '() => void', '-', 'Close the menu.'),
      hookApiRow('toggle', '() => void', '-', 'Toggle the menu.')
    ],
    code: `import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@santi020k/lumen-react'

export function ActionsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Edit</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem status="Admin">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}`
  },
  {
    name: 'useLanguageToggle',
    description:
      'Coordinates controlled or uncontrolled locale cycling, persistence, and document language synchronization for React applications.',
    options: [
      hookApiRow('defaultValue', 'string', 'first locale', 'Initial uncontrolled locale value.'),
      hookApiRow('value', 'string', '-', 'Controlled locale value.'),
      hookApiRow('locales', 'LumenLocaleOption[]', 'English and Spanish', 'Ordered locale values and visible labels.'),
      hookApiRow(
        'storageKey',
        'string',
        '-',
        'Persists and restores the uncontrolled locale when storage is available.'
      ),
      hookApiRow('onValueChange', '(value: string) => void', '-', 'Receives the next requested or applied locale.')
    ],
    controller: [
      hookApiRow('value', 'string', '-', 'Current locale value.'),
      hookApiRow('currentLocale', 'LumenLocaleOption', '-', 'Current locale value and label.'),
      hookApiRow('nextLocale', 'LumenLocaleOption', '-', 'Next locale value and label.'),
      hookApiRow('selectNext', '() => void', '-', 'Requests or applies the next locale.')
    ],
    code: `import { LanguageToggle } from '@santi020k/lumen-react'

export function LocaleControl() {
  return (
    <LanguageToggle
      defaultValue="en"
      storageKey="site-language"
      locales={[
        { label: 'English', value: 'en' },
        { label: 'Español', value: 'es' }
      ]}
    />
  )
}`
  },
  {
    name: 'useContextMenu',
    description:
      'Binds a trigger to a context menu that opens on right-click or Shift+F10 and supports Escape and roving item focus.',
    options: [
      hookApiRow('defaultOpen', 'boolean', 'false', 'Initial open state.'),
      hookApiRow('open', 'boolean', '-', 'Controlled open state.'),
      hookApiRow(
        'onOpenChange',
        '(open: boolean) => void',
        '-',
        'Callback fired when the context menu opens or closes.'
      ),
      hookApiRow('id', 'string', 'auto', 'Explicit id for the menu.')
    ],
    controller: [
      hookApiRow(
        'triggerProps',
        'LumenProps<"button">',
        '-',
        'Spread onto the trigger. Handles contextmenu and Shift+F10.'
      ),
      hookApiRow(
        'menuProps',
        'LumenProps<"menu">',
        '-',
        'Spread onto ContextMenu. Includes data-ui-context-menu, role, hidden state, and keyboard handlers.'
      ),
      hookApiRow('triggerRef', 'RefObject<HTMLElement>', '-', 'Ref to the trigger.'),
      hookApiRow('menuRef', 'RefObject<HTMLElement>', '-', 'Ref to the menu.'),
      hookApiRow('open', 'boolean', '-', 'Current open state.'),
      hookApiRow('openAt', '(x: number, y: number) => void', '-', 'Open the menu at viewport coordinates.'),
      hookApiRow('close', '() => void', '-', 'Close the menu.')
    ],
    code: `import { ContextMenu, useContextMenu } from '@santi020k/lumen-react'

export function ProjectActions() {
  const menu = useContextMenu({ id: 'project-actions' })

  return (
    <>
      <button {...menu.triggerProps}>Project</button>
      <ContextMenu {...menu.menuProps}>
        <button role="menuitem">Duplicate</button>
        <button role="menuitem">Delete</button>
      </ContextMenu>
    </>
  )
}`
  },
  {
    name: 'useTabs',
    description:
      'Manages a tabbed interface with controlled/uncontrolled value, arrow key navigation, roving tabindex, and automatic ARIA attributes for tab triggers and panels.',
    options: [
      hookApiRow('defaultValue', 'string', '""', 'Initial active tab value for uncontrolled usage.'),
      hookApiRow('value', 'string', '-', 'Controlled active tab value.'),
      hookApiRow('onValueChange', '(value: string) => void', '-', 'Callback fired when the active tab changes.'),
      hookApiRow(
        'orientation',
        '"horizontal" | "vertical"',
        '"horizontal"',
        'Tab navigation direction — affects which arrow keys are used.'
      ),
      hookApiRow('id', 'string', 'auto', 'Base id for generated tab and panel ids.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the tabs root wrapper.'),
      hookApiRow('listProps', 'LumenProps<"div">', '-', 'Spread onto the tablist element.'),
      hookApiRow(
        'getTriggerProps(value)',
        '(value, props?) => LumenProps<"button">',
        '-',
        'Returns props for a tab trigger with the given value. Includes aria-selected, role, keyboard handlers.'
      ),
      hookApiRow(
        'getPanelProps(value)',
        '(value, props?) => LumenProps<"div">',
        '-',
        'Returns props for a tab panel. Automatically hides non-active panels.'
      ),
      hookApiRow('value', 'string', '-', 'Currently active tab value.'),
      hookApiRow('setValue', 'Dispatch<SetStateAction<string>>', '-', 'State setter for controlled usage.'),
      hookApiRow('rootRef', 'RefObject<HTMLElement>', '-', 'Ref to the tabs root element.')
    ],
    code: `import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@santi020k/lumen-react'
import { useTabs } from '@santi020k/lumen-react'

export function SettingsTabs() {
  const tabs = useTabs({ defaultValue: 'general' })

  return (
    <Tabs {...tabs.rootProps}>
      <TabsList {...tabs.listProps}>
        <TabsTrigger {...tabs.getTriggerProps('general')}>General</TabsTrigger>
        <TabsTrigger {...tabs.getTriggerProps('security')}>Security</TabsTrigger>
      </TabsList>
      <TabsPanel {...tabs.getPanelProps('general')}>
        <p>General settings content.</p>
      </TabsPanel>
      <TabsPanel {...tabs.getPanelProps('security')}>
        <p>Security settings content.</p>
      </TabsPanel>
    </Tabs>
  )
}`
  },
  {
    name: 'useSelect',
    description:
      'Manages a fully custom select with native <select> fallback, ARIA listbox, typeahead character search, keyboard navigation, and external form integration.',
    options: [
      hookApiRow(
        'options',
        'Array<string | SelectOption>',
        '[]',
        'Available options. Strings are converted to { label, value } objects.'
      ),
      hookApiRow('defaultValue', 'string', '""', 'Initial selected value.'),
      hookApiRow('value', 'string', '-', 'Controlled selected value.'),
      hookApiRow('onValueChange', '(value: string) => void', '-', 'Callback fired when the selected value changes.'),
      hookApiRow('placeholder', 'string', '-', 'Placeholder text shown when no option is selected.'),
      hookApiRow('disabled', 'boolean', 'false', 'Disable the select trigger.'),
      hookApiRow('required', 'boolean', 'false', 'Mark the hidden native select as required for form validation.'),
      hookApiRow('name', 'string', '-', 'Name attribute for the hidden native select.'),
      hookApiRow('id', 'string', 'auto', 'Explicit id for the listbox.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the select root wrapper.'),
      hookApiRow(
        'triggerProps',
        'LumenProps<"button">',
        '-',
        'Spread onto the trigger button. Includes keyboard navigation.'
      ),
      hookApiRow('listProps', 'LumenProps<"div">', '-', 'Spread onto the listbox container.'),
      hookApiRow('controlProps', 'LumenProps<"div">', '-', 'Spread onto the visual control wrapper.'),
      hookApiRow(
        'nativeSelectProps',
        'LumenProps<"select">',
        '-',
        'Spread onto a hidden native <select> for form compatibility.'
      ),
      hookApiRow(
        'getOptionProps(option)',
        '(option, props?) => LumenProps<"button">',
        '-',
        'Returns props for an option button.'
      ),
      hookApiRow('selectedOption', 'SelectOption | undefined', '-', 'Currently selected option object.'),
      hookApiRow('triggerText', 'string', '-', 'Display text for the trigger (selected label or placeholder).'),
      hookApiRow('value', 'string', '-', 'Currently selected value.'),
      hookApiRow('options', 'SelectOption[]', '-', 'Normalized options array.'),
      hookApiRow('open', 'boolean', '-', 'Whether the listbox is open.'),
      hookApiRow('close', '() => void', '-', 'Close the listbox.'),
      hookApiRow('selectOption', '(value: string) => void', '-', 'Programmatically select an option by value.')
    ],
    code: `import { Select } from '@santi020k/lumen-react'
import { useSelect } from '@santi020k/lumen-react'

export function CountrySelect() {
  const select = useSelect({
    options: ['United States', 'Canada', 'Mexico'],
    placeholder: 'Choose a country',
    onValueChange: (value) => console.log('Selected:', value)
  })

  return (
    <div {...select.rootProps}>
      <button {...select.triggerProps}>{select.triggerText}</button>
      <select {...select.nativeSelectProps} />
      <div {...select.listProps}>
        {select.options.map(option => (
          <button key={option.value} {...select.getOptionProps(option)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}`
  },
  {
    name: 'useTooltip',
    description:
      'Manages tooltip show/hide with configurable delay, hover and focus triggers, and Escape key dismissal.',
    options: [
      hookApiRow('delay', 'number', '400', 'Milliseconds to wait before showing the tooltip on hover.'),
      hookApiRow('defaultOpen', 'boolean', 'false', 'Initial open state.'),
      hookApiRow('open', 'boolean', '-', 'Controlled open state.'),
      hookApiRow('onOpenChange', '(open: boolean) => void', '-', 'Callback fired when the tooltip opens or closes.')
    ],
    controller: [
      hookApiRow(
        'rootProps',
        'LumenProps<"span">',
        '-',
        'Spread onto the wrapper span. Includes hover and focus listeners.'
      ),
      hookApiRow(
        'tooltipProps',
        'LumenProps<"span">',
        '-',
        'Spread onto the tooltip content span. Includes role="tooltip" and visibility.'
      ),
      hookApiRow('open', 'boolean', '-', 'Current open state.'),
      hookApiRow('close', '() => void', '-', 'Close the tooltip.'),
      hookApiRow('setOpen', 'Dispatch<SetStateAction<boolean>>', '-', 'State setter for controlled usage.')
    ],
    code: `import { Button, Tooltip, TooltipContent } from '@santi020k/lumen-react'
import { useTooltip } from '@santi020k/lumen-react'

export function SaveButton() {
  const tooltip = useTooltip({ delay: 300 })

  return (
    <Tooltip {...tooltip.rootProps}>
      <Button>Save</Button>
      <TooltipContent {...tooltip.tooltipProps}>Save your changes</TooltipContent>
    </Tooltip>
  )
}`
  },
  {
    name: 'useToast',
    description:
      'Consumes the ToastProvider context to create, update, and dismiss toast notifications. Requires a ToastProvider ancestor in the component tree.',
    options: [],
    controller: [
      hookApiRow(
        'create',
        '(detail: ToastDetail) => string',
        '-',
        'Create a toast and return its id. Accepts title, description, variant, duration, placement, and an optional action.'
      ),
      hookApiRow(
        'dismiss',
        '(id?: string) => void',
        '-',
        'Dismiss a specific toast by id, or dismiss the most recent toast if no id is provided.'
      ),
      hookApiRow(
        'update',
        '(id: string, detail: ToastDetail) => void',
        '-',
        'Update an existing toast with new content.'
      ),
      hookApiRow('toasts', 'ToastRecord[]', '-', 'Array of all active toast records.')
    ],
    code: `import { Button, ToastProvider } from '@santi020k/lumen-react'
import { useToast } from '@santi020k/lumen-react'

function SaveButton() {
  const toast = useToast()

  return (
    <Button onClick={() => toast.create({
      title: 'Saved',
      description: 'Your changes are live.',
      variant: 'success'
    })}>
      Save
    </Button>
  )
}

// Wrap your app with ToastProvider
export function App() {
  return (
    <ToastProvider placement="bottom-right" maxCount={5}>
      <SaveButton />
    </ToastProvider>
  )
}`
  },
  {
    name: 'useFormValidation',
    description:
      'Enhances native HTML form validation with custom error messages via data-error-* attributes, live field description syncing, and programmatic validity control. Messages show in the FieldError inside each Field.',
    options: [
      hookApiRow(
        'onValidate',
        '(detail: FormValidationValidateDetail) => void',
        '-',
        'Callback fired when a single control is validated.'
      ),
      hookApiRow(
        'onValid',
        '(detail: FormValidationStateDetail) => void',
        '-',
        'Callback fired when the form becomes valid.'
      ),
      hookApiRow(
        'onInvalid',
        '(detail: FormValidationStateDetail) => void',
        '-',
        'Callback fired when the form has invalid controls.'
      )
    ],
    controller: [
      hookApiRow(
        'formProps',
        'LumenProps<"form">',
        '-',
        'Spread onto the <form> element. Adds native validation bypass and the submit and reset handlers. Call formProps.onReset from your own onReset.'
      ),
      hookApiRow('formRef', 'RefObject<HTMLFormElement>', '-', 'Ref to the form element.'),
      hookApiRow(
        'getControls',
        '(form?) => NativeFormControl[]',
        '-',
        'Returns all form controls, including inputs, selects, and text areas.'
      ),
      hookApiRow(
        'setFieldValidity',
        '(control, invalid, message?) => void',
        '-',
        'Programmatically set a field as valid or invalid with a custom message. Setting it valid also clears a message the server rendered.'
      ),
      hookApiRow(
        'validateControl',
        '(control, form?) => boolean',
        '-',
        'Validate a single control and return whether it is valid.'
      ),
      hookApiRow(
        'validateForm',
        '(form?) => NativeFormControl[]',
        '-',
        'Validate all controls and return the array of invalid controls.'
      )
    ],
    code: `import {
  Button,
  Field,
  FieldError,
  Input,
  Label,
  useFormValidation
} from '@santi020k/lumen-react'

export function SignupForm() {
  const form = useFormValidation({
    onValid: () => console.log('Form is valid'),
    onInvalid: ({ controls }) =>
      console.log('Invalid fields:', controls?.length)
  })

  return (
    <form {...form.formProps}>
      <Field controlId="email">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          required
          data-error-required="Please enter your email"
          data-error-type="Enter a valid email address"
        />
        <FieldError />
      </Field>
      <Button type="submit">Sign up</Button>
    </form>
  )
}`
  },
  {
    name: 'useCalendar',
    description:
      'Builds an Astro-compatible calendar grid with hidden input value, min/max clamping, month navigation, selection, and roving keyboard focus.',
    options: [
      hookApiRow('value', 'string', '-', 'Controlled selected date in YYYY-MM-DD format.'),
      hookApiRow('defaultValue', 'string', '""', 'Initial selected date for uncontrolled usage.'),
      hookApiRow('month', 'string', 'selected month or today', 'Visible month in YYYY-MM format.'),
      hookApiRow('min / max', 'string', '-', 'Inclusive date bounds in YYYY-MM-DD format.'),
      hookApiRow('onValueChange', '(value: string) => void', '-', 'Callback fired when a date is selected.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the calendar root.'),
      hookApiRow('inputProps', 'LumenProps<"input">', '-', 'Spread onto the hidden input.'),
      hookApiRow('previousProps / nextProps', 'LumenProps<"button">', '-', 'Spread onto month navigation buttons.'),
      hookApiRow('weeks', 'CalendarDay[][]', '-', 'Six calendar rows of generated day models.'),
      hookApiRow(
        'getDayProps',
        '(day, props?) => LumenProps<"td">',
        '-',
        'Returns gridcell props for a generated day.'
      ),
      hookApiRow('selectDate', '(date) => void', '-', 'Select a date programmatically.')
    ],
    code: `import { Calendar } from '@santi020k/lumen-react'

export function DeliveryDate() {
  return (
    <Calendar
      max="2026-07-31"
      min="2026-07-01"
      month="2026-07"
      name="delivery"
    />
  )
}`
  },
  {
    name: 'useDateRangePicker',
    description: 'Keeps paired native date inputs constrained so the end date cannot be before the start date.',
    options: [
      hookApiRow(
        'onRangeChange',
        '(detail: DateRangePickerChangeDetail) => void',
        '-',
        'Callback fired after the date range is synchronized.'
      )
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the date range root.'),
      hookApiRow('rootRef', 'RefObject<HTMLElement>', '-', 'Ref to the date range root.'),
      hookApiRow('getStartProps', '(props?) => LumenProps<"input">', '-', 'Returns props for the start date input.'),
      hookApiRow('getEndProps', '(props?) => LumenProps<"input">', '-', 'Returns props for the end date input.'),
      hookApiRow(
        'syncRange',
        '(root?) => DateRangePickerChangeDetail',
        '-',
        'Synchronize min/max constraints and return the current range.'
      )
    ],
    code: `import { useDateRangePicker } from '@santi020k/lumen-react'

export function BookingRange() {
  const range = useDateRangePicker()

  return (
    <div className="ui-date-range-picker" {...range.rootProps}>
      <input className="ui-input ui-date-picker" aria-label="Start date" {...range.getStartProps()} />
      <input className="ui-input ui-date-picker" aria-label="End date" {...range.getEndProps()} />
    </div>
  )
}`
  },
  {
    name: 'useInputOTP',
    description:
      'Builds an Astro-compatible OTP field with a native input, visual segments, sanitized values, and caret navigation.',
    options: [
      hookApiRow('length', 'number', '6', 'Number of visible OTP segments.'),
      hookApiRow('value', 'string', '-', 'Controlled OTP value.'),
      hookApiRow('defaultValue', 'string', '""', 'Initial value for uncontrolled usage.'),
      hookApiRow(
        'onValueChange',
        '(value: string) => void',
        '-',
        'Callback fired when input or paste changes the sanitized value.'
      ),
      hookApiRow(
        'inputMode',
        'string',
        '"numeric"',
        'Native inputMode forwarded to the hidden input. Numeric mode removes non-digits.'
      ),
      hookApiRow('pattern', 'string', '"[0-9]*"', 'Native pattern forwarded to the hidden input.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the OTP field root.'),
      hookApiRow('getInputProps', '(props?) => LumenProps<"input">', '-', 'Returns props for the native input.'),
      hookApiRow('segmentsProps', 'LumenProps<"div">', '-', 'Spread onto the visual segment container.'),
      hookApiRow(
        'getSegmentProps',
        '(index, props?) => LumenProps<"button">',
        '-',
        'Returns props for a visual segment button.'
      ),
      hookApiRow(
        'getSegmentChar',
        '(index) => string',
        '-',
        'Returns the character or blank placeholder for a segment.'
      ),
      hookApiRow('setValue', '(value) => string', '-', 'Sanitize and set the current OTP value.')
    ],
    code: `import { useInputOTP } from '@santi020k/lumen-react'

export function VerificationCode() {
  const otp = useInputOTP({ length: 6, defaultValue: '123456' })

  return (
    <div {...otp.rootProps}>
      <input aria-label="Verification code" name="code" {...otp.getInputProps()} />
      <div {...otp.segmentsProps}>
        {otp.segmentIndexes.map(index => (
          <button key={index} {...otp.getSegmentProps(index)}>
            <span data-ui-input-otp-char>{otp.getSegmentChar(index)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}`
  },
  {
    name: 'useRichTextEditor',
    description:
      'Provides rich text editing commands, values, shortcuts, active toolbar state, and HTML/text change details.',
    options: [
      hookApiRow(
        'onChange',
        '(detail: { html: string, text: string }) => void',
        '-',
        'Callback fired when editable content changes.'
      ),
      hookApiRow(
        'onCommand',
        '(detail: { command, value?, executed }) => void',
        '-',
        'Callback fired when a command is executed.'
      )
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"section">', '-', 'Spread onto the editor root section.'),
      hookApiRow('rootRef', 'RefObject<HTMLElement>', '-', 'Ref to the editor root.'),
      hookApiRow(
        'executeCommand',
        '(command: string, root?, value?) => boolean',
        '-',
        'Executes a rich text command with an optional value.'
      ),
      hookApiRow(
        'getCommandProps',
        '(command, props?) => LumenProps<"button">',
        '-',
        'Returns props for a toolbar button bound to a command.'
      ),
      hookApiRow(
        'getEditableProps',
        '(props?) => LumenProps<"div">',
        '-',
        'Returns accessible editable props with shortcuts and change handling.'
      )
    ],
    code: `import { Button, RichTextEditor } from '@santi020k/lumen-react'
import { useRichTextEditor } from '@santi020k/lumen-react'

export function Editor() {
  const editor = useRichTextEditor()

  return (
    <RichTextEditor {...editor.rootProps}>
      <div role="toolbar" aria-label="Formatting">
        <Button {...editor.getCommandProps('bold')} aria-label="Bold" size="icon">B</Button>
        <Button {...editor.getCommandProps('italic')} aria-label="Italic" size="icon">I</Button>
        <Button {...editor.getCommandProps('insertUnorderedList')} aria-label="Bulleted list" size="sm">List</Button>
      </div>
      <div {...editor.getEditableProps()}>
        <p>Start writing...</p>
      </div>
    </RichTextEditor>
  )
}`
  },
  {
    name: 'useSchedule',
    description:
      'Provides props for schedule/agenda slot and event elements, and emits change details when a slot or event is interacted with.',
    options: [
      hookApiRow(
        'onChange',
        '(detail: ScheduleChangeDetail) => void',
        '-',
        'Callback fired when a schedule slot or event changes.'
      )
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"section">', '-', 'Spread onto the schedule root.'),
      hookApiRow('rootRef', 'RefObject<HTMLElement>', '-', 'Ref to the schedule root.'),
      hookApiRow(
        'getSlotProps',
        '(slot, props?) => LumenProps<"section">',
        '-',
        'Returns props for a time slot element.'
      ),
      hookApiRow(
        'getEventProps',
        '(eventId?, props?) => LumenProps<"article">',
        '-',
        'Returns props for an event element.'
      ),
      hookApiRow('emitChange', '(detail, root?) => void', '-', 'Programmatically emit a schedule change detail.')
    ],
    code: `import { Schedule, Card } from '@santi020k/lumen-react'
import { useSchedule } from '@santi020k/lumen-react'

export function WeekView() {
  const schedule = useSchedule({
    onChange: ({ eventId, slot }) =>
      console.log('Changed:', eventId, slot)
  })

  return (
    <Schedule {...schedule.rootProps}>
      <section {...schedule.getSlotProps('2025-01-06T09:00')}>
        <Card as="article" {...schedule.getEventProps('meeting-1')}>
          <strong>Team standup</strong>
          <p>9:00 – 9:30</p>
        </Card>
      </section>
    </Schedule>
  )
}`
  },
  {
    name: 'useKanban',
    description:
      'Provides controlled Kanban move requests and accessible props for boards, columns, items, and dedicated drag handles across keyboard, mouse, and touch input, with localized request and application-confirmed result announcements.',
    options: [
      hookApiRow(
        'locale, labels',
        'string, Partial<LumenKanbanLabels>',
        'inherited locale',
        'Configures requested, completed, and failed message templates with {column} and {item} placeholders.'
      ),
      hookApiRow(
        'onMoveRequest',
        '(detail: LumenKanbanMoveDetail) => void',
        '-',
        'Receives an accepted move request; the application remains responsible for updating and persisting item ownership.'
      )
    ],
    controller: [
      hookApiRow(
        'announcement',
        'string',
        '""',
        'Current localized feedback text; repeated messages are cleared and announced again.'
      ),
      hookApiRow(
        'liveRegionProps',
        'props for VisuallyHidden or span',
        '-',
        'Spread on one element inside the board to expose polite, atomic status feedback.'
      ),
      hookApiRow(
        'reportMoveResult',
        '(detail: LumenKanbanMoveResultDetail) => boolean',
        '-',
        'Report the actual completed or failed result with the original move detail. Callback acceptance or resolution never implies successful persistence.'
      ),
      hookApiRow('rootProps', 'LumenProps<"section">', '-', 'Spread onto the Kanban board root.'),
      hookApiRow(
        'getColumnProps',
        '(column, props?) => LumenProps<"section">',
        '-',
        'Returns drop-target props for a named column.'
      ),
      hookApiRow(
        'getItemProps',
        '(itemId, props?) => LumenProps<"article">',
        '-',
        'Returns identity props for a controlled item.'
      ),
      hookApiRow(
        'getHandleProps',
        '(itemId, props?) => LumenProps<"button">',
        '-',
        'Returns keyboard, pointer, and drag props for an item move handle.'
      ),
      hookApiRow(
        'requestMove',
        '(detail: LumenKanbanMoveDetail) => boolean',
        '-',
        'Dispatches a cancelable ui:kanban-move-request event and reports whether it was accepted.'
      ),
      hookApiRow(
        'rootRef',
        'RefObject<HTMLElement | null>',
        '-',
        'Ref for the board element used to resolve items and destinations.'
      )
    ],
    code: `import { Button, Card, KanbanBoard, KanbanColumn, useKanban, VisuallyHidden } from '@santi020k/lumen-react'

export function EditorialBoard() {
  const kanban = useKanban({
    onMoveRequest: ({ itemId, toColumn }) =>
      console.log(\`Move \${itemId} to \${toColumn}\`)
  })

  return (
    <KanbanBoard {...kanban.rootProps} aria-label="Editorial workflow">
      <KanbanColumn value="planned" {...kanban.getColumnProps('planned')}>
        <Card as="article" {...kanban.getItemProps('draft')}>
          <Button {...kanban.getHandleProps('draft')} aria-label="Move Draft article">
            Move
          </Button>
          <strong>Draft article</strong>
        </Card>
      </KanbanColumn>
      <KanbanColumn value="published" {...kanban.getColumnProps('published')} />
      <VisuallyHidden {...kanban.liveRegionProps} />
    </KanbanBoard>
  )
}`
  },
  {
    name: 'useResizable',
    description: 'Provides pane sizing props and separator handle props for horizontal or vertical resizable groups.',
    options: [
      hookApiRow('panelCount', 'number', '2', 'Number of panes in the group.'),
      hookApiRow('defaultSizes', 'number[]', 'equal panes', 'Initial pane sizes normalized to 100%.'),
      hookApiRow('minSize', 'number | number[]', '12', 'Minimum pane size percentage.'),
      hookApiRow('maxSize', 'number | number[]', '88', 'Maximum pane size percentage.'),
      hookApiRow(
        'direction',
        '"horizontal" | "vertical"',
        '"horizontal"',
        'Resize axis and generated separator orientation.'
      ),
      hookApiRow('resetOnDoubleClick', 'boolean', 'true', 'Reset panes to their default sizes on handle double-click.'),
      hookApiRow('onSizesChange', '(sizes: number[]) => void', '-', 'Callback fired when panes are resized.')
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"div">', '-', 'Spread onto the resizable root.'),
      hookApiRow('getPanelProps', '(index, props?) => LumenProps<"div">', '-', 'Returns data/style props for a pane.'),
      hookApiRow(
        'getHandleProps',
        '(index, props?) => LumenProps<"button">',
        '-',
        'Returns separator handle props with pointer and keyboard handlers.'
      ),
      hookApiRow('sizes', 'number[]', '-', 'Current pane sizes as percentages.'),
      hookApiRow(
        'resizePair',
        '(index, nextSize) => void',
        '-',
        'Resize one pane and its following pane while honoring min/max.'
      ),
      hookApiRow('reset', '() => void', '-', 'Reset to the normalized default sizes.')
    ],
    code: `import { Resizable } from '@santi020k/lumen-react'

export function SplitEditor() {
  return (
    <Resizable defaultSizes={[30, 70]}>
      <aside>Navigation</aside>
      <main>Editor</main>
    </Resizable>
  )
}`
  },
  {
    name: 'useThemeBuilder',
    description:
      'Interactive theme builder with controllable hue, accent, mode (generated/manual), scheme (light/dark), color pickers, and export in CSS, Figma variables, or design token formats.',
    options: [
      hookApiRow('defaultHue', 'number', '210', 'Initial hue value.'),
      hookApiRow('hue', 'number', '-', 'Controlled hue.'),
      hookApiRow('onHueChange', '(hue: number) => void', '-', 'Callback when the hue changes.'),
      hookApiRow('defaultAccentHue', 'number', '-', 'Initial accent hue.'),
      hookApiRow('accentHue', 'number', '-', 'Controlled accent hue.'),
      hookApiRow('onAccentHueChange', '(hue: number) => void', '-', 'Callback when the accent hue changes.'),
      hookApiRow('defaultScheme', '"light" | "dark"', '"dark"', 'Initial color scheme.'),
      hookApiRow('scheme', '"light" | "dark"', '-', 'Controlled color scheme.'),
      hookApiRow('onSchemeChange', '(scheme) => void', '-', 'Callback when the scheme changes.'),
      hookApiRow('defaultMode', '"generated" | "manual"', '"generated"', 'Initial builder mode.'),
      hookApiRow('mode', '"generated" | "manual"', '-', 'Controlled builder mode.'),
      hookApiRow('defaultExportFormat', '"css" | "figma" | "tokens"', '"css"', 'Initial export format.'),
      hookApiRow(
        'onThemeChange',
        '(detail: ThemeBuilderChangeDetail) => void',
        '-',
        'Callback when any theme value changes.'
      ),
      hookApiRow(
        'onThemeExport',
        '(detail: ThemeBuilderExportDetail) => void',
        '-',
        'Callback when the user exports the theme.'
      )
    ],
    controller: [
      hookApiRow('rootProps', 'LumenProps<"section">', '-', 'Spread onto the theme builder root.'),
      hookApiRow('hueProps', 'LumenProps<"input">', '-', 'Spread onto the hue range input.'),
      hookApiRow('accentHueProps', 'LumenProps<"input">', '-', 'Spread onto the accent hue range input.'),
      hookApiRow('primaryColorProps', 'LumenProps<"input">', '-', 'Spread onto the primary color picker input.'),
      hookApiRow('secondaryColorProps', 'LumenProps<"input">', '-', 'Spread onto the secondary color picker input.'),
      hookApiRow('outputProps', 'LumenProps<"textarea">', '-', 'Spread onto the export output textarea.'),
      hookApiRow('exportButtonProps', 'LumenProps<"button">', '-', 'Spread onto the copy/export button.'),
      hookApiRow(
        'getModeProps',
        '(mode, props?) => LumenProps<"button">',
        '-',
        'Returns toggle props for a mode button.'
      ),
      hookApiRow(
        'getSchemeProps',
        '(scheme, props?) => LumenProps<"button">',
        '-',
        'Returns toggle props for a scheme button.'
      ),
      hookApiRow(
        'getExportFormatProps',
        '(format, props?) => LumenProps<"button">',
        '-',
        'Returns toggle props for an export format button.'
      ),
      hookApiRow(
        'previewStyle',
        'CSSProperties',
        '-',
        'Inline style object with generated CSS custom properties for live preview.'
      ),
      hookApiRow('exportValue', 'string', '-', 'Current export string (CSS, Figma JSON, or design tokens JSON).'),
      hookApiRow('exportFormat', '"css" | "figma" | "tokens"', '-', 'Current export format.'),
      hookApiRow('tokens', 'LumenThemeTokens', '-', 'Current generated theme tokens.'),
      hookApiRow('copyExport', '() => Promise<string>', '-', 'Copy the export value to clipboard and return it.')
    ],
    code: `import { ThemeBuilder, Card, Button, Label, Slider, Textarea } from '@santi020k/lumen-react'
import { useThemeBuilder } from '@santi020k/lumen-react'

export function CustomThemeBuilder() {
  const builder = useThemeBuilder({ defaultHue: 264, defaultScheme: 'dark' })

  return (
    <ThemeBuilder {...builder.rootProps}>
      <div style={builder.previewStyle}>
        <Card glass>
          <Label htmlFor="theme-brand-hue">Brand hue</Label>
          <Slider {...builder.hueProps} id="theme-brand-hue" min={0} max={359} />
          <Label htmlFor="theme-accent-hue">Accent hue</Label>
          <Slider {...builder.accentHueProps} id="theme-accent-hue" min={0} max={359} />
          <div>
            <Button {...builder.getSchemeProps('light')}>Light</Button>
            <Button {...builder.getSchemeProps('dark')}>Dark</Button>
          </div>
          <Label htmlFor="theme-output">Generated theme CSS</Label>
          <Textarea {...builder.outputProps} aria-label="Generated theme CSS" id="theme-output" readOnly rows={6} />
          <Button {...builder.exportButtonProps}>Copy CSS</Button>
        </Card>
      </div>
    </ThemeBuilder>
  )
}`
  },
  {
    name: 'useMotionToggle',
    description:
      'Reads and changes the page-wide motion pause that every MotionToggle shares. It restores a saved pause on mount, and the value updates when another toggle changes it.',
    options: [hookApiRow('storageKey', 'string', '"lumen-motion"', 'Local-storage key for the saved pause.')],
    controller: [
      hookApiRow('paused', 'boolean', '-', 'Whether motion is paused. It is false during server rendering.'),
      hookApiRow(
        'setPaused',
        '(paused: boolean, source?: EventTarget) => void',
        '-',
        'Applies the choice to the page, saves it and dispatches ui:motion-change from the source or from the root.'
      )
    ],
    code: `import { Switch, useMotionToggle } from '@santi020k/lumen-react'

export function MotionPreference() {
  const { paused, setPaused } = useMotionToggle()

  return (
    <label>
      <Switch checked={paused} onChange={event => setPaused(event.currentTarget.checked)} />
      Pause motion
    </label>
  )
}`
  },
  {
    name: 'useThemeToggle',
    description:
      'Reads the theme from the document root and switches it between a light and a dark theme with the contract the Astro ThemeToggle and lumen-theme-toggle share: the choice is saved under lumen-theme and announced with a bubbling ui:theme-change. On mount it only restores a saved choice, so a theme the page sets is left alone, and toggles from any adapter stay in sync. The optional pointer-origin transition respects reduced motion.',
    options: [
      hookApiRow('lightTheme', 'string', '"light"', 'Theme a toggle switches to from a dark theme.'),
      hookApiRow('darkTheme', 'string', '"dark"', 'Theme a toggle switches to from a light theme.'),
      hookApiRow('storageKey', 'string', '"lumen-theme"', 'Local-storage key for the saved choice.'),
      hookApiRow(
        'defaultTheme',
        'string',
        'lightTheme',
        'Theme reported when the root has no data-theme or dark class, and during server rendering. It is never written to the page.'
      ),
      hookApiRow(
        'transition',
        '"circle" | "dots" | "none"',
        '"circle"',
        'How toggleTheme moves the page to the new theme when given the click: circle shrinks the old page color toward the button, dots spreads the new theme from it as a halftone, and none switches at once.'
      )
    ],
    controller: [
      hookApiRow('theme', 'string', '-', 'The root theme. It updates when anything else changes the root.'),
      hookApiRow(
        'isDark',
        'boolean',
        '-',
        'Whether the theme is dark: dark, darkTheme, or any theme ending in -dark. Use it for aria-pressed.'
      ),
      hookApiRow(
        'setTheme',
        'Dispatch<SetStateAction<string>>',
        '-',
        'Applies a theme to the root, saves it, and dispatches ui:theme-change from the root.'
      ),
      hookApiRow(
        'toggleTheme',
        '(event?: MouseEvent<HTMLButtonElement>) => void',
        '-',
        'Switches between lightTheme and darkTheme. Given the click, it dispatches ui:theme-change from the button and starts the transition there.'
      )
    ],
    code: `import { ThemeToggle, useThemeToggle } from '@santi020k/lumen-react'

export function ThemeControl() {
  const { isDark, toggleTheme } = useThemeToggle()

  return <ThemeToggle aria-pressed={isDark} onClick={toggleTheme} />
}`
  }
]

// ---------------------------------------------------------------------------
// Elements API reference
// ---------------------------------------------------------------------------

export interface ElementsApiDoc {
  code: string
  description: string
  name: string
  rows: readonly ElementsApiRow[]
  type: 'enhancement' | 'event' | 'registration' | 'toast'
}

interface ElementsApiRow {
  description: string
  name: string
  signature: string
}

const elementsRow = (name: string, signature: string, description: string): ElementsApiRow => ({
  description,
  name,
  signature
})

export const elementsApiReference: ElementsApiDoc[] = [
  {
    name: 'defineLumenElements',
    type: 'registration',
    description:
      'Registers every Lumen web component in the custom element registry. Call once before using any <lumen-*> tags. Chart elements and the phone input load as separate chunks the first time they are registered and upgrade when they arrive. Optionally pass a custom registry for scoped usage.',
    rows: [
      elementsRow(
        'registry',
        'CustomElementRegistry (optional)',
        'Custom element registry to register against. Defaults to the global customElements.'
      )
    ],
    code: `<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()
</script>

<lumen-card>
  <lumen-button>Click me</lumen-button>
</lumen-card>`
  },
  {
    name: 'enhanceLumenForms',
    type: 'enhancement',
    description:
      'Enhances forms marked with [data-ui-form] with native constraint validation, custom error messages via data-error-* attributes, and field description syncing. Messages show in the [data-ui-field-error] element inside each [data-ui-field]. Works without registering custom elements.',
    rows: [
      elementsRow(
        'root',
        'ParentNode (optional)',
        'Element or shadow root to search for [data-ui-form] forms. Fields and error summaries link to controls in the same root. Defaults to document.'
      ),
      elementsRow('data-error-required', 'attribute', 'Custom message shown when a required field is empty.'),
      elementsRow(
        'data-error-type',
        'attribute',
        'Custom message shown when the value does not match the input type (e.g. email).'
      ),
      elementsRow(
        'data-error-pattern',
        'attribute',
        'Custom message shown when the value does not match the pattern attribute.'
      ),
      elementsRow('data-error-min / data-error-max', 'attribute', 'Custom message for range violations.')
    ],
    code: `<script type="module">
  import { enhanceLumenForms } from '@santi020k/lumen-elements/define'

  enhanceLumenForms()
</script>

<form data-ui-form>
  <div class="ui-field" data-ui-field data-ui-field-control="email">
    <label class="ui-label" for="email">Email</label>
    <input
      id="email"
      type="email"
      required
      data-error-required="Please enter your email"
      data-error-type="Enter a valid email address"
      class="ui-input"
    />
    <p class="ui-field-error" data-ui-field-error hidden></p>
  </div>
  <button type="submit" class="ui-button ui-button--default">Sign up</button>
</form>`
  },
  {
    name: 'enhanceLumenContextMenus',
    type: 'enhancement',
    description:
      'Connects [data-ui-context-menu-trigger] elements to their [data-ui-context-menu] menus. Registration covers the document; call this for menus inside a shadow root.',
    rows: [
      elementsRow(
        'root',
        'ParentNode (optional)',
        'Element or shadow root to search for triggers and menus. Defaults to document.'
      ),
      elementsRow(
        'data-ui-context-menu-trigger',
        'attribute',
        'ID of the menu to open. The trigger looks in its own shadow root first, then in the document.'
      ),
      elementsRow('data-ui-context-menu', 'attribute', 'Marks the menu element.')
    ],
    code: `<div id="file-actions">
  <template shadowrootmode="open">
    <button data-ui-context-menu-trigger="file-menu">report.pdf</button>
    <div data-ui-context-menu hidden id="file-menu" role="menu">
      <button role="menuitem">Rename</button>
      <button role="menuitem">Delete</button>
    </div>
  </template>
</div>

<script type="module">
  import { defineLumenElements, enhanceLumenContextMenus } from '@santi020k/lumen-elements/define'

  defineLumenElements()
  enhanceLumenContextMenus(document.querySelector('#file-actions').shadowRoot)
</script>`
  },
  {
    name: 'enhanceLumenCalendars',
    type: 'enhancement',
    description:
      'Enhances elements marked with [data-ui-calendar] or <lumen-calendar> with generated date grids, hidden input values, month navigation, selection, min/max clamping, and keyboard focus.',
    rows: [
      elementsRow('root', 'ParentNode (optional)', 'Root element to search for calendars. Defaults to document.'),
      elementsRow('month', 'YYYY-MM', 'Visible month for generated calendars.'),
      elementsRow('value', 'YYYY-MM-DD', 'Initial selected date copied to the hidden input.'),
      elementsRow('min / max', 'YYYY-MM-DD', 'Inclusive selectable date bounds.'),
      elementsRow('name', 'attribute', 'Forwarded to the generated hidden input for form submission.')
    ],
    code: `<script type="module">
  import { enhanceLumenCalendars } from '@santi020k/lumen-elements/define'

  enhanceLumenCalendars()
</script>

<lumen-calendar
  max="2026-07-31"
  min="2026-07-01"
  month="2026-07"
  name="delivery"
></lumen-calendar>`
  },
  {
    name: 'enhanceLumenDateRangePickers',
    type: 'enhancement',
    description:
      'Enhances elements marked with [data-ui-date-range-picker] so paired native date inputs keep min/max constraints in sync. Works without registering custom elements.',
    rows: [
      elementsRow(
        'root',
        'ParentNode (optional)',
        'Root element to search for date range pickers. Defaults to document.'
      ),
      elementsRow(
        'input[type="date"]',
        'native date inputs',
        'The first date input is treated as the start date and the last date input is treated as the end date.'
      )
    ],
    code: `<script type="module">
  import { enhanceLumenDateRangePickers } from '@santi020k/lumen-elements/define'

  enhanceLumenDateRangePickers()
</script>

<section data-ui-date-range-picker class="ui-date-range-picker">
  <input class="ui-input ui-date-picker" type="date" aria-label="Start date" />
  <input class="ui-input ui-date-picker" type="date" aria-label="End date" />
</section>`
  },
  {
    name: 'enhanceLumenInputOTPs',
    type: 'enhancement',
    description:
      'Enhances elements marked with [data-ui-input-otp] or <lumen-input-otp> with a real native input, visual segments, sanitized input, paste handling, and caret navigation.',
    rows: [
      elementsRow('root', 'ParentNode (optional)', 'Root element to search for OTP fields. Defaults to document.'),
      elementsRow('length', 'attribute', 'Number of OTP segments to create. Defaults to 6.'),
      elementsRow('value', 'attribute', 'Initial value copied to the generated native input.'),
      elementsRow('name', 'attribute', 'Forwarded to the generated native input for form submission.')
    ],
    code: `<script type="module">
  import { enhanceLumenInputOTPs } from '@santi020k/lumen-elements/define'

  enhanceLumenInputOTPs()
</script>

<lumen-input-otp
  aria-label="Verification code"
  length="6"
  name="code"
></lumen-input-otp>`
  },
  {
    name: 'enhanceLumenResizable',
    type: 'enhancement',
    description:
      'Enhances elements marked with [data-ui-resizable] with pane sizing, generated separator handles, pointer resizing, keyboard resizing, and double-click reset.',
    rows: [
      elementsRow(
        'root',
        'ParentNode (optional)',
        'Root element to search for resizable groups. Defaults to document.'
      ),
      elementsRow(
        'data-ui-resizable-default-sizes',
        'comma-separated percentages',
        'Initial pane sizes normalized to 100%.'
      ),
      elementsRow(
        'data-ui-resizable-min-size',
        'number or comma list',
        'Minimum pane size percentage. Defaults to 12.'
      ),
      elementsRow(
        'data-ui-resizable-max-size',
        'number or comma list',
        'Maximum pane size percentage. Defaults to 88.'
      ),
      elementsRow('data-orientation', '"horizontal" | "vertical"', 'Resize axis. Defaults to horizontal.')
    ],
    code: `<script type="module">
  import { enhanceLumenResizable } from '@santi020k/lumen-elements/define'

  enhanceLumenResizable()
</script>

<lumen-resizable data-ui-resizable-default-sizes="30,70">
  <aside>Navigation</aside>
  <main>Editor</main>
</lumen-resizable>`
  },
  {
    name: 'enhanceLumenRichTextEditors',
    type: 'enhancement',
    description:
      'Enhances elements marked with [data-ui-rich-text-editor] with toolbar command execution via document.execCommand. Works without registering custom elements.',
    rows: [
      elementsRow('root', 'ParentNode (optional)', 'Root element to search for editors. Defaults to document.'),
      elementsRow(
        'data-ui-command',
        'attribute',
        'Set on toolbar buttons to specify the command name (bold, italic, insertUnorderedList, etc.).'
      )
    ],
    code: `<script type="module">
  import { enhanceLumenRichTextEditors } from '@santi020k/lumen-elements/define'

  enhanceLumenRichTextEditors()
</script>

<section data-ui-rich-text-editor class="ui-rich-text-editor">
  <div role="toolbar">
    <button data-ui-command="bold" class="ui-button ui-button--icon">B</button>
    <button data-ui-command="italic" class="ui-button ui-button--icon">I</button>
  </div>
  <div contenteditable data-ui-rich-text-editable>
    <p>Start writing...</p>
  </div>
</section>`
  },
  {
    name: 'LumenToast',
    type: 'toast',
    description:
      'Global singleton toast API available after calling defineLumenElements(). Create, update, and dismiss toast notifications from anywhere.',
    rows: [
      elementsRow(
        'create(detail)',
        '(ToastDetail) => string',
        'Create a toast with title, description, variant, duration, placement, and optional action. Returns the toast id.'
      ),
      elementsRow('dismiss(id?)', '(string?) => void', 'Dismiss a toast by id, or dismiss the most recent toast.'),
      elementsRow('update(id, detail)', '(string, ToastDetail) => void', 'Update an existing toast with new content.')
    ],
    code: `<script type="module">
  import { defineLumenElements, LumenToast } from '@santi020k/lumen-elements/define'

  defineLumenElements()

  document.querySelector('#notify').addEventListener('click', () => {
    LumenToast.create({
      title: 'Saved',
      description: 'Your changes are live.',
      variant: 'success',
      duration: 5000,
      placement: 'bottom-right'
    })
  })
</script>

<lumen-button id="notify">Show toast</lumen-button>`
  },
  {
    name: 'Custom events',
    type: 'event',
    description:
      'Lumen elements dispatch CustomEvents that you can listen for on the document or on specific elements.',
    rows: [
      elementsRow(
        'ui:toast',
        'CustomEvent<ToastDetail>',
        'Dispatched on document when a toast is created. Listen on document to handle toasts globally.'
      ),
      elementsRow(
        'ui:validate',
        'CustomEvent<{ control, form, value }>',
        'Dispatched during form validation for each control.'
      ),
      elementsRow('ui:valid', 'CustomEvent<{ form, controls? }>', 'Dispatched when a form passes validation.'),
      elementsRow(
        'ui:invalid',
        'CustomEvent<{ form, control?, controls? }>',
        'Dispatched when a form fails validation.'
      ),
      elementsRow(
        'ui:editor-command',
        'CustomEvent<{ command }>',
        'Dispatched when a rich text editor command is executed.'
      ),
      elementsRow(
        'ui:toast-action',
        'CustomEvent<{ event?, value? }>',
        'Dispatched when a toast action button is clicked.'
      )
    ],
    code: `<script type="module">
  // Listen for toast events globally
  document.addEventListener('ui:toast', (event) => {
    console.log('Toast created:', event.detail.title)
  })

  // Listen for form validation events
  document.querySelector('form').addEventListener('ui:invalid', (event) => {
    console.log('Invalid controls:', event.detail.controls)
  })

  // Listen for rich text commands
  document.addEventListener('ui:editor-command', (event) => {
    console.log('Command executed:', event.detail.command)
  })
</script>`
  }
]
