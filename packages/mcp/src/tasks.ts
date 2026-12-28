import { nearestNames } from './corrections.js'
import { hasComponentFramework, type LumenComponentFramework, type LumenData } from './data.js'
import { searchIcons } from './icons.js'
import { normalize } from './normalize.js'

/**
 * Task recipes for `lumen_get_components`: a product screen an agent is asked to build, resolved in
 * the same call to the components, icons, starter recipes and composition steps it needs. Unlike
 * catalog recipes, which install files, a task recipe is guidance: it never names a prop, so it
 * cannot drift from the component contracts the same result carries.
 */
export interface LumenTaskRecipe {
  /** Other names an agent may ask for, matched after normalizing case and separators. */
  aliases: readonly string[]
  /** Invalid compositions this screen invites, each with the safe replacement. */
  avoid: readonly string[]
  /** Catalog component names, in the order the screen reads. */
  components: readonly string[]
  /** One sentence per framework, where wiring differs; setup itself comes from includeSetup. */
  frameworkNotes: Partial<Record<LumenComponentFramework, string>>
  /** Canonical Lucide icon names the screen's actions and empty states use. */
  icons: readonly string[]
  id: string
  /** Catalog recipes that install part of the screen, used only where the framework has them. */
  recipes: readonly string[]
  /** Composition steps, top of the screen first. */
  steps: readonly string[]
  summary: string
  title: string
}

/** Longest task name `lumen_get_components` accepts. */
export const maxTaskNameLength = 80

export const lumenTaskRecipes: readonly LumenTaskRecipe[] = [
  {
    aliases: ['customer-dashboard', 'crm-dashboard', 'customers-dashboard', 'editable-customers', 'customer-admin'],
    avoid: [
      'Nested cards: a Card inside a Card, such as a Card per Stat inside a metrics Card, stacks borders. Put StatGroup straight in the page, and use Card variant="muted" for a quiet group.',
      'Hand-built tables: a raw <table>, or div rows styled as a grid, loses the semantics and behavior Lumen tables provide. Use DataTable for interactive rows and Table for static rows.',
      'Competing primary actions: keep one filled Button per group, "Add customer" in the PageHeader and "Save" in the Sheet. Make the others variant="secondary" or variant="ghost".',
      'Stacked overlays: opening a Dialog over the edit Sheet traps focus twice. Edit in the Sheet alone, and use AlertDialog only to confirm a destructive action.',
      'Glass on the edit form: a dense form on a translucent surface is hard to read. Keep the Sheet and its Form opaque.'
    ],
    components: [
      'PageHeader',
      'Button',
      'StatGroup',
      'Stat',
      'Card',
      'LineChart',
      'FilterBar',
      'SearchField',
      'Select',
      'DataTable',
      'Avatar',
      'Badge',
      'DropdownMenu',
      'InlineEdit',
      'Sheet',
      'Form',
      'Field',
      'Input',
      'AlertDialog',
      'Toast',
      'Empty',
      'Skeleton'
    ],
    frameworkNotes: {
      astro: 'Mount UIPrimitives once in the layout. Keep customer rows and saves in a client script or island.',
      dioxus:
        'Keep customer rows in a signal and update it from the InlineEdit and Sheet handlers, then reconcile with the API response.',
      elements: 'Call defineLumenElements() once at startup, then save from the events each contract lists.',
      react:
        'Keep customer rows in state and update them optimistically from the InlineEdit and Sheet form handlers, then reconcile with the API response.'
    },
    icons: ['users', 'user-plus', 'search', 'list-filter', 'pencil', 'trash', 'ellipsis', 'download', 'trending-up'],
    id: 'editable-customer-dashboard',
    recipes: ['dashboard-shell', 'records-workbench', 'metric-card', 'editable-ticket', 'form-dialog'],
    steps: [
      'Header: PageHeader with the page title, a short description and one primary Button ("Add customer") that opens the Sheet empty.',
      'Metrics: StatGroup with three or four Stat items, such as active customers, revenue, open tickets and churn. Read every value from data.',
      'Trend: one Card holding a LineChart of the main metric over time, with a title and a one-line text summary of the trend for screen readers.',
      'Filters: FilterBar above the table with a SearchField for name or email and a Select for status, both driving the same filtered row list.',
      'Table: DataTable of customers. Columns: Avatar with the name, a status Badge, owner, last activity, and a DropdownMenu of row actions (Edit, Delete) with an accessible name per row.',
      'Quick edits: InlineEdit for single values such as the name or owner. Save on commit, restore the previous value on cancel or failure, and confirm with a Toast.',
      'Full edits: the row "Edit" action opens a Sheet with a Form of Field and Input or Select controls, one primary save Button and a secondary cancel Button. Return focus to the row action on close.',
      'Delete: confirm in an AlertDialog that names the customer, then remove the row and announce the result with a Toast.',
      'States: Skeleton rows while loading, Empty with an "Add customer" action when no row matches, and a Toast or inline message when a save fails.'
    ],
    summary:
      'A customer dashboard with metrics, a trend chart, a filterable customer table, inline and full-form editing, and confirmed deletion.',
    title: 'Editable customer dashboard'
  },
  {
    aliases: ['settings', 'settings-page', 'account-settings', 'preferences', 'profile-settings'],
    avoid: [
      'One giant form: group related settings in Tabs or Card sections, each with its own save action, instead of one long form with a single save at the bottom.',
      'Raw toggles: a native checkbox styled as a switch loses its state announcement. Use Switch for on and off settings and Checkbox for consent.',
      'Silent saves: confirm each save with a Toast and keep the form values when a save fails.'
    ],
    components: [
      'PageHeader',
      'Tabs',
      'Card',
      'Form',
      'Field',
      'Input',
      'Textarea',
      'Select',
      'Switch',
      'Button',
      'Toast'
    ],
    frameworkNotes: {
      astro: 'Mount UIPrimitives once in the layout and submit each section to its own endpoint.',
      dioxus: 'Keep each section in its own signal so one section can save while another is being edited.',
      elements: 'Call defineLumenElements() once at startup and submit each section form on its own.',
      react: 'Keep each section in its own form state so one section can save while another is being edited.'
    },
    icons: ['save', 'circle-check'],
    id: 'settings-form',
    recipes: ['validated-form', 'schema-form'],
    steps: [
      'Header: PageHeader with the title and a short description of what the settings change.',
      'Sections: Tabs for each settings area, such as Profile, Notifications and Security, each panel holding one Card.',
      'Fields: in each Card, a Form of Field controls. Input and Textarea for text, Select for one choice from a list, Switch for on and off preferences.',
      'Actions: one primary save Button per section, disabled until the section changes.',
      'Feedback: a Toast on success, and field-level errors from Field when validation fails.'
    ],
    summary: 'A settings page with sectioned forms, per-section saves and clear feedback.',
    title: 'Settings form'
  },
  {
    aliases: ['data-table', 'records-list', 'filterable-table', 'admin-table', 'record-list'],
    avoid: [
      'Client-side filtering of a huge list: page the data with Pagination and filter on the server when rows run into the thousands.',
      'Hand-built tables: use DataTable instead of a raw <table> or styled div rows.',
      'Missing states: always render Skeleton while loading and Empty when no row matches, so the table never looks broken.'
    ],
    components: [
      'FilterBar',
      'SearchField',
      'Select',
      'DataTable',
      'Badge',
      'DropdownMenu',
      'Pagination',
      'Empty',
      'Skeleton'
    ],
    frameworkNotes: {
      astro:
        'Mount UIPrimitives once in the layout; keep filters in the URL so the page can render filtered rows on the server.',
      dioxus: 'Keep filters and the current page in signals and derive the visible rows from them.',
      elements: 'Call defineLumenElements() once at startup and refetch rows when the filter controls change.',
      react: 'Keep filters and the current page in state, or in the URL, and derive the visible rows from them.'
    },
    icons: ['search', 'list-filter', 'ellipsis', 'download'],
    id: 'filterable-records-table',
    recipes: ['data-collections', 'operational-records', 'records-workbench'],
    steps: [
      'Filters: FilterBar with a SearchField and a Select per facet, such as status or owner.',
      'Table: DataTable with a status Badge column and a DropdownMenu of row actions with an accessible name per row.',
      'Paging: Pagination below the table, reset to the first page when a filter changes.',
      'States: Skeleton rows while loading and Empty with a clear-filters action when no row matches.'
    ],
    summary: 'A filterable, paginated records table with row actions and loading and empty states.',
    title: 'Filterable records table'
  }
]

/** Every task id, for the tool description and input hints. */
export const lumenTaskIds: readonly string[] = lumenTaskRecipes.map(task => task.id)

/** A normalized task name: lowercase words joined by single hyphens, in one linear pass. */
const taskKey = (value: string): string => {
  let key = ''

  for (const char of normalize(value.trim())) {
    if (char === '-' && (key === '' || key.endsWith('-'))) continue

    key += char
  }

  return key.endsWith('-') ? key.slice(0, -1) : key
}

/** The task recipe for an id or alias, matched after normalizing case, spaces and camelCase. */
export const resolveTaskRecipe = (name: string): LumenTaskRecipe | undefined => {
  if (name.length > maxTaskNameLength) return undefined

  const key = taskKey(name)

  return lumenTaskRecipes.find(task => task.id === key || task.aliases.includes(key))
}

/** Close task ids for a misspelled task, such as "editable-customers-dashboard". */
export const suggestTaskIds = (name: string): string[] =>
  name.length > maxTaskNameLength ? [] : nearestNames(taskKey(name), lumenTaskIds)

/** A task recipe resolved for one framework, as `lumen_get_components` returns it. */
export interface BatchTask {
  avoid: string[]
  frameworkNote?: string
  icons: { code: string; name: string }[]
  id: string
  recipes: { install: string; name: string }[]
  steps: string[]
  summary: string
  title: string
  /** Task components this framework doesn't ship; the steps still name them, so adapt or skip them. */
  unavailable?: string[]
}

/** The framework-specific snippet for each of the task's icons that the catalog resolves exactly. */
const taskIcons = (
  task: LumenTaskRecipe,
  framework: LumenComponentFramework,
  data: LumenData
): { code: string; name: string }[] =>
  task.icons.flatMap(name => {
    const match = searchIcons({ framework, limit: 1, pack: 'lucide', query: name }, data).data.matches[0]

    if (match === undefined) return []

    if (match.matchedBy !== 'exact' || !('code' in match) || match.code === null) return []

    return [{ code: match.code, name: match.name }]
  })

const taskRecipes = (
  task: LumenTaskRecipe,
  framework: LumenComponentFramework,
  data: LumenData
): { install: string; name: string }[] => {
  if (framework === 'dioxus') return []

  return task.recipes.flatMap(name => {
    const recipe = data.recipes.find(entry => entry.name === name)

    if (recipe === undefined) return []

    if (recipe.frameworks?.includes(framework) === false) return []

    return [{ install: `pnpm exec ${recipe.install[framework]}`, name: recipe.name }]
  })
}

/** The task's component names this framework ships, and those it doesn't. */
export const taskComponents = (
  task: LumenTaskRecipe,
  framework: LumenComponentFramework,
  data: LumenData
): { available: string[]; unavailable: string[] } => {
  const available: string[] = []
  const unavailable: string[] = []

  for (const name of task.components) {
    const component = data.components.find(entry => entry.name === name)

    if (component && hasComponentFramework(component, framework)) available.push(name)
    else unavailable.push(name)
  }

  return { available, unavailable }
}

export const batchTask = (task: LumenTaskRecipe, framework: LumenComponentFramework, data: LumenData): BatchTask => {
  const { unavailable } = taskComponents(task, framework, data)
  const frameworkNote = task.frameworkNotes[framework]

  return {
    avoid: [...task.avoid],
    ...(frameworkNote ? { frameworkNote } : {}),
    icons: taskIcons(task, framework, data),
    id: task.id,
    recipes: taskRecipes(task, framework, data),
    steps: [...task.steps],
    summary: task.summary,
    title: task.title,
    ...(unavailable.length > 0 ? { unavailable } : {})
  }
}

/** The task section of a `lumen_get_components` text result, placed before the contracts. */
export const formatBatchTask = (task: BatchTask): string[] => [
  '',
  `## Task: ${task.title} (${task.id})`,
  task.summary,
  ...(task.frameworkNote ? ['', task.frameworkNote] : []),
  '',
  '### Steps',
  ...task.steps.map((step, index) => `${index + 1}. ${step}`),
  '',
  '### Avoid',
  ...task.avoid.map(entry => `- ${entry}`),
  ...(task.icons.length > 0
    ? ['', '### Task icons', ...task.icons.map(icon => `- ${icon.name}: \`${icon.code}\``)]
    : []),
  ...(task.recipes.length > 0
    ? ['', '### Starter recipes', ...task.recipes.map(recipe => `- ${recipe.name}: \`${recipe.install}\``)]
    : []),
  ...(task.unavailable
    ? ['', `Not in this framework: ${task.unavailable.join(', ')}. Adapt those steps with the listed components.`]
    : [])
]

/** The message for a task name no recipe matches, with close ids and the full list. */
export const unknownTaskMessage = (name: string): string => {
  const close = suggestTaskIds(name)
  const shown = name.length > maxTaskNameLength ? `${name.slice(0, maxTaskNameLength)}…` : name

  return (
    `Unknown task "${shown}".` +
    (close.length > 0 ? ` Did you mean ${close.join(' or ')}?` : '') +
    ` Tasks: ${lumenTaskIds.join(', ')}. Or pass names for any screen.`
  )
}
