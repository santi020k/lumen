import { toSlug } from '../lib/routes.ts'

import { reactHooksReference } from './docs.ts'

export const reactHookGroups = [
  {
    id: 'overlays',
    title: 'Overlays and menus',
    description: 'Open a surface, manage focus, and return safely to the trigger.',
    names: ['useDialog', 'usePopover', 'useDropdownMenu', 'useContextMenu', 'useTooltip']
  },
  {
    id: 'selection',
    title: 'Selection and preferences',
    description: 'Connect selected values, language, appearance, and motion to your application.',
    names: ['useTabs', 'useSelect', 'useLanguageToggle', 'useThemeToggle', 'useMotionToggle']
  },
  {
    id: 'forms',
    title: 'Forms and dates',
    description: 'Handle validation, calendar selection, date ranges, and one-time codes.',
    names: ['useFormValidation', 'useCalendar', 'useDateRangePicker', 'useInputOTP']
  },
  {
    id: 'workspace',
    title: 'Editors and workspaces',
    description: 'Compose editable content, schedules, boards, panes, and themes.',
    names: ['useRichTextEditor', 'useSchedule', 'useKanban', 'useResizable', 'useThemeBuilder']
  },
  {
    id: 'feedback',
    title: 'Feedback',
    description: 'Create, update, and dismiss notifications from React state.',
    names: ['useToast']
  }
] as const

const componentOverrides: Readonly<Record<string, string>> = {
  useFormValidation: 'Form',
  useKanban: 'KanbanBoard'
}

/** Search-result descriptions; each hook page shows its longer API description instead. */
const searchDescriptions: Readonly<Record<string, string>> = {
  useCalendar:
    'useCalendar React hook for an accessible calendar grid with month navigation, min and max dates, a hidden input value, and roving keyboard focus.',
  useContextMenu:
    'useContextMenu React hook for a context menu that opens on right-click or Shift+F10, closes on Escape, and moves focus between items. Includes a live example.',
  useDateRangePicker:
    'useDateRangePicker React hook that keeps paired native date inputs valid, so the end date never comes before the start date. Options and a live example.',
  useDialog:
    'useDialog React hook for modal and alert dialogs: open state, focus trapping, Escape and backdrop dismissal, and props for the dialog element. Live example.',
  useDropdownMenu:
    'useDropdownMenu React hook for menu buttons with menu ARIA semantics, outside-click and Escape dismissal, and item focus. Options and a live example.',
  useFormValidation:
    'useFormValidation React hook that extends native form validation with custom error messages, live field descriptions, and programmatic validity control.',
  useInputOTP:
    'useInputOTP React hook for one-time code fields: a native input with visual segments, sanitized values, and caret navigation. Options and a live example.',
  useKanban:
    'useKanban React hook for accessible Kanban boards, with controlled move requests and drag handles that work with keyboard, mouse, and touch. Live example.',
  useLanguageToggle:
    'useLanguageToggle React hook for cycling locales, persisting the choice, and keeping the document language in sync. Options, return values, and a live example.',
  useMotionToggle:
    'useMotionToggle React hook that pauses motion on the whole page, saves the choice, and stays in step with other motion toggles. Options and a live example.',
  usePopover:
    'usePopover React hook for popovers that close on outside click or Escape and support arrow-key navigation through panel items. Options and a live example.',
  useResizable:
    'useResizable React hook for horizontal or vertical resizable panes, with pane sizing props and accessible separator handles. Options and a live example.',
  useRichTextEditor:
    'useRichTextEditor React hook for rich text editing commands, keyboard shortcuts, active toolbar state, and HTML and text change details. Live example.',
  useSchedule:
    'useSchedule React hook that wires schedule and agenda slots and events and reports change details when a slot or event is used. Options and a live example.',
  useSelect:
    'useSelect React hook for a custom select with a native fallback, an ARIA listbox, typeahead, keyboard navigation, and form integration. Live example.',
  useTabs:
    'useTabs React hook for accessible tabs with a controlled or uncontrolled value, arrow-key navigation, roving tabindex, and ARIA wiring. Live example.',
  useThemeBuilder:
    'useThemeBuilder React hook for a theme builder with hue, accent, light and dark schemes, color pickers, and CSS, Figma variable, or token export.',
  useThemeToggle:
    'useThemeToggle React hook that switches between light and dark themes, saves the choice, and leaves a theme set by the page alone. Options and a live example.',
  useToast:
    'useToast React hook for creating, updating, and dismissing toast notifications from React state inside a ToastProvider. Options and a live example.',
  useTooltip:
    'useTooltip React hook for tooltips that show on hover and focus after a configurable delay and close on Escape. Options, return values, and a live example.'
}

export const reactHookGuides = reactHooksReference.map(hook => {
  const group = reactHookGroups.find(entry => entry.names.some(name => name === hook.name))

  if (!group) throw new Error(`Missing documentation group for ${hook.name}`)

  const metadataDescription = searchDescriptions[hook.name]

  if (!metadataDescription) throw new Error(`Missing search description for ${hook.name}`)

  const slug = toSlug(hook.name)
  const componentName = componentOverrides[hook.name] ?? hook.name.slice(3)

  return {
    ...hook,
    componentHref: `/docs/components/${toSlug(componentName)}`,
    componentName,
    groupId: group.id,
    groupTitle: group.title,
    metadataDescription,
    href: `/docs/frameworks/react/hooks/${slug}`,
    slug
  }
})
