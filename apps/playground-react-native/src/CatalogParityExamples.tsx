import { AgendaParityExample } from './AgendaParityExample'
import {
  ApprovalCardParityExample,
  MessageActionsParityExample,
  MessageParityExample,
  PromptComposerParityExample,
  PromptSuggestionsParityExample,
  ReasoningParityExample,
  SourceCitationParityExample,
  StreamMessageParityExample,
  ToolActivityParityExample
} from './AIParityExamples'
import { BreadcrumbParityExample } from './BreadcrumbParityExample'
import { CalendarParityExample } from './CalendarParityExample'
import { CarouselParityExample } from './CarouselParityExample'
import { CascaderParityExample } from './CascaderParityExample'
import { ColorPickerParityExample } from './ColorPickerParityExample'
import { CommandParityExample } from './CommandParityExample'
import { DataTableParityExample } from './DataTableParityExample'
import {
  DotFieldParityExample,
  DotShapeParityExample,
  DotStatusParityExample,
  DotSurfaceParityExample,
  DotVeilParityExample
} from './DotParityExamples'
import {
  AccordionParityExample,
  CheckboxCardParityExample,
  CheckboxGroupParityExample,
  ChoiceListParityExample,
  DescriptionsParityExample,
  FieldSetParityExample,
  FormActionsParityExample,
  FormSectionParityExample,
  PopoverParityExample,
  RadioCardParityExample,
  StatusDotParityExample,
  TagGroupParityExample,
  ToggleButtonParityExample,
  ToggleGroupParityExample
} from './EverydayParityExamples'
import { KanbanBoardParityExample } from './KanbanBoardParityExample'
import { KanbanColumnParityExample } from './KanbanColumnParityExample'
import { MentionsParityExample } from './MentionsParityExample'
import { QRCodeParityExample } from './QRCodeParityExample'
import { RatingParityExample } from './RatingParityExample'
import { ScheduleParityExample } from './ScheduleParityExample'
import { StepperParityExample } from './StepperParityExample'
import { SwipeCardParityExample } from './SwipeCardParityExample'
import { TableParityExample } from './TableParityExample'
import { TimelineParityExample } from './TimelineParityExample'
import { TimerParityExample } from './TimerParityExample'
import { TooltipParityExample } from './TooltipParityExample'
import { TourParityExample } from './TourParityExample'
import { TransferParityExample } from './TransferParityExample'
import { TreeGridParityExample } from './TreeGridParityExample'
import { TreeParityExample } from './TreeParityExample'
import { TreeSelectParityExample } from './TreeSelectParityExample'
import {
  AnimatedNumberParityExample,
  ChangeSummaryParityExample,
  LanguageToggleParityExample,
  ListBoxParityExample,
  SecretValueParityExample,
  ThemeToggleParityExample,
  ToastViewportParityExample,
  ToolbarParityExample
} from './UtilityParityExamples'
import {
  AttachmentListParityExample,
  AttachmentParityExample,
  CharacterCountParityExample,
  ErrorSummaryParityExample,
  FilterBarParityExample,
  FloatingBadgeParityExample,
  InputGroupParityExample,
  SelectionBarParityExample,
  SpeedDialParityExample,
  StatGroupParityExample,
  StepsParityExample
} from './WorkflowParityExamples'

/** Parity fixtures, each with the open header the Components catalog renders above its preview. */
export const catalogParityExamples = [
  {
    Component: TimerParityExample,
    description: 'Countdown and elapsed time with localized output and quiet completion feedback.',
    name: 'Timer',
    slug: 'timer'
  },
  {
    Component: AccordionParityExample,
    name: 'Accordion',
    slug: 'accordion',
    description: 'Expandable sections with independent or single selection.'
  },
  {
    Component: PopoverParityExample,
    name: 'Popover',
    slug: 'popover',
    description: 'Anchored preferences with outside and Back dismissal.'
  },
  {
    Component: ToggleButtonParityExample,
    name: 'Toggle button',
    slug: 'toggle-button',
    description: 'Independent pressed state with a visible accessible name.'
  },
  {
    Component: ToggleGroupParityExample,
    name: 'Toggle group',
    slug: 'toggle-group',
    description: 'A named group of independent formatting controls.'
  },
  {
    Component: CheckboxGroupParityExample,
    name: 'Checkbox group',
    slug: 'checkbox-group',
    description: 'Multiple selections with required and error feedback.'
  },
  {
    Component: CheckboxCardParityExample,
    name: 'Checkbox card',
    slug: 'checkbox-card',
    description: 'A full-card checkbox with optional supporting content.'
  },
  {
    Component: RadioCardParityExample,
    name: 'Radio card',
    slug: 'radio-card',
    description: 'Single selection through accessible cards.'
  },
  {
    Component: FieldSetParityExample,
    name: 'Field set',
    slug: 'field-set',
    description: 'Related fields in one frame that share rows.'
  },
  {
    Component: FormSectionParityExample,
    name: 'Form section',
    slug: 'form-section',
    description: 'Titled fields with four looks and three label positions.'
  },
  {
    Component: FormActionsParityExample,
    name: 'Form actions',
    slug: 'form-actions',
    description: 'Closing buttons with a politely announced status.'
  },
  {
    Component: ChoiceListParityExample,
    name: 'Choice list',
    slug: 'choice-list',
    description: 'Checkbox and radio cards as rows in one frame.'
  },
  {
    Component: TagGroupParityExample,
    name: 'Tag group',
    slug: 'tag-group',
    description: 'Host-owned removable tags with focus recovery.'
  },
  {
    Component: DescriptionsParityExample,
    name: 'Descriptions',
    slug: 'descriptions',
    description: 'Labeled details in a responsive column grid.'
  },
  {
    Component: StatusDotParityExample,
    name: 'Status dot',
    slug: 'status-dot',
    description: 'Semantic status colors with reduced-motion-aware pulses.'
  },

  {
    Component: TimelineParityExample,
    description: 'Ordered events with markers, connectors, and host-owned actions.',
    name: 'Timeline',
    slug: 'timeline'
  },
  {
    Component: TableParityExample,
    description: 'Captioned rows with sortable columns for compact tabular data.',
    name: 'Table',
    slug: 'table'
  },
  {
    Component: StepperParityExample,
    description: 'Progress through ordered steps with explicit completion state.',
    name: 'Stepper',
    slug: 'stepper'
  },
  {
    Component: BreadcrumbParityExample,
    description: 'The path to the current screen, with collapsed middle levels.',
    name: 'Breadcrumb',
    slug: 'breadcrumb'
  },
  {
    Component: MentionsParityExample,
    description: 'Text entry that suggests people or topics after a trigger character.',
    name: 'Mentions',
    slug: 'mentions'
  },
  {
    Component: RatingParityExample,
    description: 'A bounded star rating with clearing, read-only, and disabled states.',
    name: 'Rating',
    slug: 'rating'
  },
  {
    Component: TourParityExample,
    description: 'Guided steps that point at real controls on the screen.',
    name: 'Tour',
    slug: 'tour'
  },
  {
    Component: DataTableParityExample,
    description: 'Records with sorting, selection, and pagination.',
    name: 'Data table',
    slug: 'data-table'
  },
  {
    Component: TreeGridParityExample,
    description: 'Hierarchical rows that expand while their columns stay aligned.',
    name: 'Tree grid',
    slug: 'tree-grid'
  },
  {
    Component: CommandParityExample,
    description: 'A searchable palette of grouped commands.',
    name: 'Command',
    slug: 'command'
  },
  {
    Component: TooltipParityExample,
    description: 'Supplementary help attached to a control, with host-controlled visibility.',
    name: 'Tooltip',
    slug: 'tooltip'
  },
  {
    Component: CarouselParityExample,
    description: 'Paged slides with previous, next, and position controls.',
    name: 'Carousel',
    slug: 'carousel'
  },
  {
    Component: TreeSelectParityExample,
    description: 'Choose values from an expandable hierarchy.',
    name: 'Tree select',
    slug: 'tree-select'
  },
  {
    Component: TransferParityExample,
    description: 'Move items between two selectable lists.',
    name: 'Transfer',
    slug: 'transfer'
  },
  {
    Component: ColorPickerParityExample,
    description: 'Pick a color from a palette or by its channel values.',
    name: 'Color picker',
    slug: 'color-picker'
  },
  {
    Component: ScheduleParityExample,
    description: 'Events placed on a day and time grid.',
    name: 'Schedule',
    slug: 'schedule'
  },
  {
    Component: CalendarParityExample,
    description: 'A month grid for choosing dates.',
    name: 'Calendar',
    slug: 'calendar'
  },
  {
    Component: AgendaParityExample,
    description: 'Events grouped by day in a readable list.',
    name: 'Agenda',
    slug: 'agenda'
  },
  {
    Component: KanbanBoardParityExample,
    description: 'Columns of cards that move across workflow stages.',
    name: 'Kanban board',
    slug: 'kanban-board'
  },
  {
    Component: KanbanColumnParityExample,
    description: 'One workflow stage with its cards and actions.',
    name: 'Kanban column',
    slug: 'kanban-column'
  },
  {
    Component: CascaderParityExample,
    description: 'Choose a value through nested option levels.',
    name: 'Cascader',
    slug: 'cascader'
  },
  {
    Component: TreeParityExample,
    description: 'Expandable hierarchical items with selection.',
    name: 'Tree',
    slug: 'tree'
  },
  {
    Component: DotFieldParityExample,
    description: 'A calm lattice of dots behind content, with a ripple where it is tapped.',
    name: 'Dot field',
    slug: 'dot-field'
  },
  {
    Component: DotShapeParityExample,
    description: 'Text or a vector path drawn in dots that move to each new value.',
    name: 'Dot shape',
    slug: 'dot-shape'
  },
  {
    Component: DotStatusParityExample,
    description: 'A loader whose dots become the check or the cross.',
    name: 'Dot status',
    slug: 'dot-status'
  },
  {
    Component: DotSurfaceParityExample,
    description: 'A surface that comes apart into dots while it is pending and settles into its content.',
    name: 'Dot surface',
    slug: 'dot-surface'
  },
  {
    Component: DotVeilParityExample,
    description: 'Cover an answer with dots until the reader chooses to see it.',
    name: 'Dot veil',
    slug: 'dot-veil'
  },
  {
    Component: SwipeCardParityExample,
    description: 'Swipe a project to choose an action, or use the buttons below it.',
    name: 'Swipe card',
    slug: 'swipe-card'
  },
  {
    Component: QRCodeParityExample,
    description: 'Encode text as a scannable QR code.',
    name: 'QR code',
    slug: 'qr-code'
  },
  {
    Component: MessageParityExample,
    description: 'One chat message as a bubble, with an optional avatar.',
    name: 'Message',
    slug: 'message'
  },
  {
    Component: StreamMessageParityExample,
    description: 'An assistant reply with its stream status, actions, and sources.',
    name: 'Stream message',
    slug: 'stream-message'
  },
  {
    Component: PromptComposerParityExample,
    description: 'A prompt field with send, stop, and a character limit.',
    name: 'Prompt composer',
    slug: 'prompt-composer'
  },
  {
    Component: ReasoningParityExample,
    description: 'Model reasoning that opens while it streams and closes when it ends.',
    name: 'Reasoning',
    slug: 'reasoning'
  },
  {
    Component: MessageActionsParityExample,
    description: 'Copy, retry, and rating actions under an answer.',
    name: 'Message actions',
    slug: 'message-actions'
  },
  {
    Component: PromptSuggestionsParityExample,
    description: 'Starter prompts as wrapping pills.',
    name: 'Prompt suggestions',
    slug: 'prompt-suggestions'
  },
  {
    Component: ToolActivityParityExample,
    description: 'A tool call with its status and details in a collapsible card.',
    name: 'Tool activity',
    slug: 'tool-activity'
  },
  {
    Component: ApprovalCardParityExample,
    description: 'Ask the person to approve or reject an agent action.',
    name: 'Approval card',
    slug: 'approval-card'
  },
  {
    Component: SourceCitationParityExample,
    description: 'Compact source chips that open safe web links.',
    name: 'Source citation',
    slug: 'source-citation'
  },
  {
    Component: InputGroupParityExample,
    description: 'A text field joined with prefix and suffix text, an icon, or a button.',
    name: 'Input group',
    slug: 'input-group'
  },
  {
    Component: CharacterCountParityExample,
    description: 'Characters left under a field, with quiet threshold announcements.',
    name: 'Character count',
    slug: 'character-count'
  },
  {
    Component: ErrorSummaryParityExample,
    description: 'Form problems after a failed submit, each one moving focus to its field.',
    name: 'Error summary',
    slug: 'error-summary'
  },
  {
    Component: FilterBarParityExample,
    description: 'Collapsible filter controls with removable active filters and a result count.',
    name: 'Filter bar',
    slug: 'filter-bar'
  },
  {
    Component: SelectionBarParityExample,
    description: 'Bulk actions for a multiple selection, with a throttled count announcement.',
    name: 'Selection bar',
    slug: 'selection-bar'
  },
  {
    Component: AttachmentParityExample,
    description: 'File rows with meta, actions, and upload progress.',
    name: 'Attachment',
    slug: 'attachment'
  },
  {
    Component: AttachmentListParityExample,
    description: 'Attachments in one framed, named list.',
    name: 'Attachment list',
    slug: 'attachment-list'
  },
  {
    Component: FloatingBadgeParityExample,
    description: 'A count pill over the corner of an icon button or avatar.',
    name: 'Floating badge',
    slug: 'floating-badge'
  },
  {
    Component: StatGroupParityExample,
    description: 'Stats in adaptive columns, as cards or one divided frame.',
    name: 'Stat group',
    slug: 'stat-group'
  },
  {
    Component: StepsParityExample,
    description: 'Numbered instructions as a list or joined by a rail.',
    name: 'Steps',
    slug: 'steps'
  },
  {
    Component: SpeedDialParityExample,
    description: 'A floating action button that expands labeled actions.',
    name: 'Speed dial',
    slug: 'speed-dial'
  },
  {
    Component: AnimatedNumberParityExample,
    description: 'Headline metrics that count up or roll odometer reels the first time they appear.',
    name: 'Animated number',
    slug: 'animated-number'
  },
  {
    Component: ChangeSummaryParityExample,
    description: 'Before and after values for the fields the host reports as changed.',
    name: 'Change summary',
    slug: 'change-summary'
  },
  {
    Component: ToolbarParityExample,
    description: 'Compact toggles and actions in one framed row, split by separators.',
    name: 'Toolbar',
    slug: 'toolbar'
  },
  {
    Component: ThemeToggleParityExample,
    description: 'One round button that switches between the light and dark scheme.',
    name: 'Theme toggle',
    slug: 'theme-toggle'
  },
  {
    Component: LanguageToggleParityExample,
    description: 'A pill that cycles to the next locale and names it.',
    name: 'Language toggle',
    slug: 'language-toggle'
  },
  {
    Component: SecretValueParityExample,
    description: 'A masked value with show, hide, copy, loading on reveal, and auto-hide.',
    name: 'Secret value',
    slug: 'secret-value'
  },
  {
    Component: ListBoxParityExample,
    description: 'An always-visible list for one or more options, with sections.',
    name: 'List box',
    slug: 'list-box'
  },
  {
    Component: ToastViewportParityExample,
    description: 'Timed notifications stacked over the app inside the safe area.',
    name: 'Toast viewport',
    slug: 'toast-viewport'
  }
] as const
