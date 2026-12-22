import type { LumenComponentSnapshot, LumenData } from './data.js'
import { normalize } from './normalize.js'

/**
 * Names agents bring from other UI libraries, mapped to the Lumen web component that fills the same
 * role. Only unambiguous names belong here: a name that could mean several components, such as
 * Navbar or Chip, is left to search suggestions instead. aliases.test.ts checks every target exists.
 */
const componentAliases: Readonly<Record<string, string>> = {
  ActivityFeed: 'Timeline',
  AppBar: 'AppHeader',
  Breadcrumbs: 'Breadcrumb',
  CircularProgress: 'Spinner',
  CodeBlock: 'Code',
  CommandMenu: 'Command',
  CommandPalette: 'Command',
  ConfirmDialog: 'AlertDialog',
  ConfirmationDialog: 'AlertDialog',
  DataGrid: 'DataTable',
  DateField: 'DatePicker',
  DateInput: 'DatePicker',
  DescriptionList: 'Descriptions',
  DialogDescription: 'Dialog',
  Disclosure: 'Collapsible',
  Divider: 'Separator',
  Dropdown: 'DropdownMenu',
  Dropzone: 'FileUpload',
  EmptyState: 'Empty',
  FileInput: 'FileUpload',
  Footer: 'SiteFooter',
  IconButton: 'Button',
  LinearProgress: 'Progress',
  Loader: 'Spinner',
  Modal: 'Dialog',
  ModalBody: 'DialogBody',
  ModalFooter: 'DialogFooter',
  ModalHeader: 'DialogHeader',
  ModalTitle: 'DialogTitle',
  NumberInput: 'NumberField',
  OtpInput: 'InputOTP',
  PasswordInput: 'PasswordField',
  PinInput: 'InputOTP',
  ProgressBar: 'Progress',
  Radio: 'RadioGroup',
  RangeSlider: 'Slider',
  SearchBar: 'SearchField',
  SearchInput: 'SearchField',
  SegmentedControl: 'Segmented',
  SideNav: 'Sidebar',
  Snackbar: 'Toast',
  SrOnly: 'VisuallyHidden',
  StatCard: 'Stat',
  Statistic: 'Stat',
  TableBody: 'Table',
  TableHeader: 'Table',
  TableRow: 'Table',
  TabsContent: 'Tabs',
  TextInput: 'Input',
  TimeInput: 'TimeField',
  TimePicker: 'TimeField',
  Toaster: 'ToastViewport',
  ToggleButtonGroup: 'ToggleGroup',
  TopAppBar: 'AppHeader'
}

/**
 * Names that could mean several Lumen components. They are never resolved to one; an unknown-name
 * result lists these candidates first, so the agent picks with the descriptions it already has.
 */
const ambiguousComponentNames: Readonly<Record<string, readonly string[]>> = {
  BottomSheet: ['Drawer', 'Sheet'],
  Chip: ['Pill', 'Badge', 'TagGroup'],
  Header: ['AppHeader', 'SiteHeader', 'PageHeader'],
  Menu: ['DropdownMenu', 'Menubar', 'ContextMenu'],
  Navbar: ['AppHeader', 'SiteHeader', 'NavigationMenu'],
  Notification: ['Toast', 'Alert'],
  Panel: ['Card', 'Sheet', 'Collapsible'],
  Popup: ['Popover', 'Dialog'],
  Tag: ['Badge', 'Pill', 'TagGroup']
}

// Case, spacing, hyphens and underscores don't matter: TextArea, text-area and textarea are one key.
const compactKey = (value: string): string => normalize(value).replaceAll('-', '')

const aliasTargets = new Map(Object.entries(componentAliases).map(([alias, target]) => [compactKey(alias), target]))

const ambiguousTargets = new Map(
  Object.entries(ambiguousComponentNames).map(([name, targets]) => [compactKey(name), targets])
)

/** Every alias and the Lumen component it names, for tests and documentation. */
export const listComponentAliases = (): readonly (readonly [string, string])[] => Object.entries(componentAliases)

/** Every ambiguous name and its candidate components, for tests and documentation. */
export const listAmbiguousComponentNames = (): readonly (readonly [string, readonly string[]])[] =>
  Object.entries(ambiguousComponentNames)

/** The candidate components for a name that could mean several, such as Navbar; empty otherwise. */
export const ambiguousComponentCandidates = (name: string): readonly string[] =>
  ambiguousTargets.get(compactKey(name)) ?? []

/**
 * Resolves a name that is not a Lumen component name as written: a different spelling of one, such
 * as TextArea for Textarea, or a common name from another library, such as Modal for Dialog.
 */
export const resolveComponentAlias = (name: string, data: LumenData): LumenComponentSnapshot | undefined => {
  const key = compactKey(name)
  const spelled = data.components.find(component => compactKey(component.name) === key)

  if (spelled) return spelled

  const target = aliasTargets.get(key)

  return target ? data.components.find(component => component.name === target) : undefined
}
