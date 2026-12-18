import {
  alignLumenChartSeries,
  bindLumenCalendarPointerFocus,
  bindLumenFormBlurValidation,
  bindLumenRecordTable,
  bindLumenTabIndicator,
  coerceThemeBuilderExportFormat,
  coerceThemeBuilderMode,
  coerceThemeBuilderScheme,
  coerceThemePreset,
  commitLumenTheme,
  connectLumenFloatingPanel,
  createLumenAttachmentPreviewController,
  createLumenBarGeometry,
  createLumenChartDatumActivation,
  createLumenChartInteractionController,
  createLumenDataTableExpansionController,
  createLumenDataTableSortingController,
  createLumenHeatmapDatumActivation,
  createLumenHeatmapModel,
  createLumenHistogramGeometry,
  createLumenKanbanFeedbackController,
  createLumenKanbanMoveDetail,
  createLumenLineChartModel,
  createLumenLineGeometry,
  createLumenPaginationModel,
  createLumenPieGeometry,
  createLumenRangeDatumActivation,
  createLumenRangeGeometry,
  createLumenScatterGeometry,
  createLumenWaterfallGeometry,
  createThemeBuilderTokens,
  executeLumenRichTextCommand,
  exportThemeBuilderValue,
  formatLumenChartSummary,
  formatLumenChartTicks,
  formatLumenDataTableCell,
  formatLumenLanguageLabel,
  getLumenChartAxisDomain,
  getLumenChartCategories,
  getLumenChartCategoryLabel,
  getLumenChartCategoryTicks,
  getLumenChartMotionKey,
  getLumenChartTicks,
  getLumenDataTableCellSortValue,
  getLumenDataTableColumnTitle,
  getLumenDataTableRecordRows,
  getLumenDirectionalKey,
  getLumenHeatmapColor,
  getLumenLocalePair,
  getLumenRichTextShortcut,
  getLumenTableCellClasses,
  getLumenTableHeaderClasses,
  hasLumenChartData,
  hasLumenPieData,
  isLumenDarkTheme,
  isLumenDateBoundsValid,
  isLumenFieldErrorShown,
  isLumenRichTextToggleCommand,
  type LumenAttachmentPreviewController,
  type LumenBoxPlotDatum,
  type LumenBoxPlotStatisticLabels,
  type LumenBulletRange,
  type LumenCalendarHeatmapDatum,
  type LumenChartLabels,
  type LumenChartSeries,
  type LumenChartTone,
  type LumenComboSeries,
  type LumenComparisonDatum,
  type LumenComponentName,
  type LumenDataTableColumn,
  type LumenDataTableRow,
  type LumenDataTableSort,
  type LumenDataTableSortingController,
  type LumenFunnelDatum,
  type LumenHistogramBin,
  type LumenIconData,
  type LumenIllustrationName,
  type LumenKanbanFeedbackController,
  type LumenKanbanMoveDetail,
  type LumenLocaleOption,
  type LumenPaginationLabels,
  type LumenPaginationModel,
  type LumenPaginationModelItem,
  type LumenPaginationStep,
  type LumenPieGeometrySlice,
  type LumenRichTextChangeDetail,
  type LumenRichTextCommandDetail,
  type LumenScatterReference,
  type LumenTableRecordSlot,
  type LumenTabsChangeDetail,
  type LumenThemeBuilderExportFormat,
  type LumenThemeBuilderScheme,
  type LumenThemeTokens,
  type LumenWaterfallDatum,
  lumenChartTones,
  lumenComponentNames,
  lumenDataTableDefaults,
  normalizeLumenAnimatedNumberVariant,
  normalizeLumenLocales,
  normalizeLumenProgress,
  normalizeThemeBuilderHex,
  observeLumenRootTheme,
  parseLumenDate as parseCalendarDate,
  parseLumenDataTableColumns,
  parseLumenDataTableRows,
  parseLumenDataTableSorting,
  parseThemeCss,
  type ResolvedLumenThemeToggleOptions,
  readLumenRootTheme,
  renderLumenIconDataSvg,
  renderLumenIllustrationSvg,
  resolveLumenChartSize,
  resolveLumenChartTone,
  resolveLumenDataTableRecordValue,
  resolveLumenDateLabels,
  resolveLumenLocale,
  resolveLumenNextTheme,
  resolveLumenPaginationTemplateHref,
  resolveLumenTableNumeric,
  resolveLumenTableRecordSlots,
  resolveLumenThemeToggleOptions,
  restoreLumenStoredTheme,
  scaleLumenChartValue,
  scoreThemeContrast,
  scrollLumenTabIntoView,
  splitLumenOdometer,
  tuneThemeContrast,
  widenLumenDataTableDetailRows
} from '@santi020k/lumen-core'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  Copy,
  Eye,
  EyeOff,
  Moon,
  MoveHorizontal,
  Sun
} from '@santi020k/lumen-core/icon-data'
import { loadLumenIcon, renderLoadedLumenIconSvg } from '@santi020k/lumen-core/icon-loader'
import {
  getLoadedLumenPhoneFlagSource,
  hasLumenPhoneFlag,
  loadLumenPhoneFlagSource
} from '@santi020k/lumen-core/phone-flags'
import {
  createEmptyLumenPhoneNumber,
  getLoadedLumenPhoneEngine,
  getLumenPhoneCountries,
  getLumenPhoneCountry,
  type LumenPhoneCountry,
  loadLumenPhoneEngine,
  sanitizeLumenPhoneInput
} from '@santi020k/lumen-core/phone-loader'
import { createLumenRevealController } from '@santi020k/lumen-core/reveal'
import { LumenBreadcrumbBehaviorElement } from './breadcrumb-behavior.js'
import { bulletChartHtml, bulletNumberAttribute, parseBulletRanges } from './bullet-chart-html.js'
import { LumenDatumChartElement } from './chart-activation.js'
import {
  chartAnnotationHtml,
  chartAxesHtml,
  chartCaptionHtml,
  chartDataTableHtml,
  chartHeaderHtml,
  chartInspectionHtml,
  chartLabelsFor,
  chartLegendHtml,
  chartLocaleFor,
  chartNumberAttribute,
  escapeChartHtml,
  heatmapDataTableHtml,
  intervalChartHtml,
  parseChartAnnotations,
  parseHeatmapData,
  parseHistogramBins,
  parseRangeData,
  parseWaterfallData,
  rangeDataTableHtml,
  scatterDataTableHtml,
  scatterPlotHtml
} from './chart-html.js'
import { comparisonChartHtml, parseComparisonData } from './comparison-chart-html.js'
import {
  LumenApprovalCardElement as GranularLumenApprovalCardElement,
  LumenMessageActionsElement as GranularLumenMessageActionsElement,
  LumenPromptComposerElement as GranularLumenPromptComposerElement,
  LumenPromptSuggestionsElement as GranularLumenPromptSuggestionsElement,
  LumenReasoningElement as GranularLumenReasoningElement,
  LumenSourceCitationElement as GranularLumenSourceCitationElement,
  LumenStreamMessageElement as GranularLumenStreamMessageElement,
  LumenToolActivityElement as GranularLumenToolActivityElement,
  lumenApprovalCardElementConfig,
  lumenMessageActionsElementConfig,
  lumenPromptComposerElementConfig,
  lumenPromptSuggestionsElementConfig,
  lumenReasoningElementConfig,
  lumenSourceCitationElementConfig,
  lumenStreamMessageElementConfig,
  lumenToolActivityElementConfig
} from './components/ai-surfaces.js'
import { LumenBadgeElement as GranularLumenBadgeElement, lumenBadgeElementConfig } from './components/badge.js'
import { LumenButtonElement as GranularLumenButtonElement, lumenButtonElementConfig } from './components/button.js'
import {
  LumenButtonLinkElement as GranularLumenButtonLinkElement,
  lumenButtonLinkElementConfig
} from './components/button-link.js'
import { LumenCardElement as GranularLumenCardElement, lumenCardElementConfig } from './components/card.js'
import {
  LumenCharacterCountElement as GranularLumenCharacterCountElement,
  lumenCharacterCountElementConfig
} from './components/character-count.js'
import {
  LumenComboboxElement as GranularLumenComboboxElement,
  lumenComboboxElementConfig
} from './components/combobox.js'
import {
  LumenFeatureGridElement as GranularLumenFeatureGridElement,
  LumenStepsElement as GranularLumenStepsElement,
  lumenFeatureGridElementConfig,
  lumenStepsElementConfig
} from './components/content-lists.js'
import {
  LumenChangeSummaryElement as GranularLumenChangeSummaryElement,
  LumenFilterBarElement as GranularLumenFilterBarElement,
  lumenChangeSummaryElementConfig,
  lumenFilterBarElementConfig
} from './components/dashboard.js'
import {
  LumenDeviceFrameElement as GranularLumenDeviceFrameElement,
  lumenDeviceFrameElementConfig
} from './components/device-frame.js'
import {
  LumenDialogFormElement as GranularLumenDialogFormElement,
  lumenDialogFormElementConfig
} from './components/dialog-form.js'
import {
  LumenCardContentElement as GranularLumenCardContentElement,
  LumenCardDescriptionElement as GranularLumenCardDescriptionElement,
  LumenCardFooterElement as GranularLumenCardFooterElement,
  LumenCardHeaderElement as GranularLumenCardHeaderElement,
  LumenCardTitleElement as GranularLumenCardTitleElement,
  LumenContainerElement as GranularLumenContainerElement,
  LumenDirectionElement as GranularLumenDirectionElement,
  LumenGridElement as GranularLumenGridElement,
  LumenLabelElement as GranularLumenLabelElement,
  LumenSeparatorElement as GranularLumenSeparatorElement,
  LumenSkeletonElement as GranularLumenSkeletonElement,
  LumenSpinnerElement as GranularLumenSpinnerElement,
  LumenStackElement as GranularLumenStackElement,
  LumenTypographyElement as GranularLumenTypographyElement,
  LumenVisuallyHiddenElement as GranularLumenVisuallyHiddenElement,
  lumenCardContentElementConfig,
  lumenCardDescriptionElementConfig,
  lumenCardFooterElementConfig,
  lumenCardHeaderElementConfig,
  lumenCardTitleElementConfig,
  lumenContainerElementConfig,
  lumenDirectionElementConfig,
  lumenGridElementConfig,
  lumenLabelElementConfig,
  lumenSeparatorElementConfig,
  lumenSkeletonElementConfig,
  lumenSpinnerElementConfig,
  lumenStackElementConfig,
  lumenTypographyElementConfig,
  lumenVisuallyHiddenElementConfig
} from './components/foundations.js'
import {
  LumenHeroElement as GranularLumenHeroElement,
  LumenPageHeaderElement as GranularLumenPageHeaderElement,
  LumenSectionHeaderElement as GranularLumenSectionHeaderElement,
  lumenHeroElementConfig,
  lumenPageHeaderElementConfig,
  lumenSectionHeaderElementConfig
} from './components/headers.js'
import {
  LumenHeadingAnchorElement as GranularLumenHeadingAnchorElement,
  lumenHeadingAnchorElementConfig
} from './components/heading-anchor.js'
import {
  LumenImageComparisonElement as GranularLumenImageComparisonElement,
  lumenImageComparisonElementConfig
} from './components/image-comparison.js'
import {
  LumenInlineEditElement as GranularLumenInlineEditElement,
  lumenInlineEditElementConfig
} from './components/inline-edit.js'
import { LumenInputElement as GranularLumenInputElement, lumenInputElementConfig } from './components/input.js'
import {
  LumenInstallCommandElement as GranularLumenInstallCommandElement,
  lumenInstallCommandElementConfig
} from './components/install-command.js'
import {
  LumenLoadMoreElement as GranularLumenLoadMoreElement,
  lumenLoadMoreElementConfig
} from './components/load-more.js'
import { LumenMarqueeElement as GranularLumenMarqueeElement, lumenMarqueeElementConfig } from './components/marquee.js'
import {
  LumenMediaFilmstripElement as GranularLumenMediaFilmstripElement,
  LumenMediaThumbnailElement as GranularLumenMediaThumbnailElement,
  lumenMediaFilmstripElementConfig,
  lumenMediaThumbnailElementConfig
} from './components/media-selection.js'
import {
  LumenMediaViewportElement as GranularLumenMediaViewportElement,
  lumenMediaViewportElementConfig
} from './components/media-viewport.js'
import { LumenPageNavElement as GranularLumenPageNavElement, lumenPageNavElementConfig } from './components/page-nav.js'
import {
  LumenReorderableListElement as GranularLumenReorderableListElement,
  lumenReorderableListElementConfig
} from './components/reorderable-list.js'
import {
  LumenRouteProgressElement as GranularLumenRouteProgressElement,
  lumenRouteProgressElementConfig
} from './components/route-progress.js'
import {
  LumenParallaxElement as GranularLumenParallaxElement,
  LumenViewProgressElement as GranularLumenViewProgressElement,
  lumenParallaxElementConfig,
  lumenViewProgressElementConfig
} from './components/scroll-motion.js'
import {
  LumenSearchDialogElement as GranularLumenSearchDialogElement,
  LumenSearchDialogTriggerElement as GranularLumenSearchDialogTriggerElement,
  lumenSearchDialogElementConfig,
  lumenSearchDialogTriggerElementConfig
} from './components/search-dialog.js'
import {
  LumenSecretValueElement as GranularLumenSecretValueElement,
  lumenSecretValueElementConfig
} from './components/secret-value.js'
import {
  LumenSelectionBarElement as GranularLumenSelectionBarElement,
  lumenSelectionBarElementConfig
} from './components/selection-bar.js'
import {
  defineLumenCheckboxCard,
  defineLumenRadioCard,
  LumenCheckboxCardElement,
  LumenRadioCardElement,
  lumenCheckboxCardElementConfig,
  lumenRadioCardElementConfig
} from './components/selection-card.js'
import {
  LumenSettingsRowElement as GranularLumenSettingsRowElement,
  lumenSettingsRowElementConfig
} from './components/settings-row.js'
import {
  LumenShareLinksElement as GranularLumenShareLinksElement,
  lumenShareLinksElementConfig
} from './components/share-links.js'
import {
  LumenSidebarElement as GranularLumenSidebarElement,
  LumenSidebarTriggerElement as GranularLumenSidebarTriggerElement,
  lumenSidebarElementConfig,
  lumenSidebarTriggerElementConfig
} from './components/sidebar.js'
import {
  LumenSidebarItemElement as GranularLumenSidebarItemElement,
  lumenSidebarItemElementConfig
} from './components/sidebar-item.js'
import {
  LumenAppHeaderElement as GranularLumenAppHeaderElement,
  LumenSiteFooterElement as GranularLumenSiteFooterElement,
  LumenSiteHeaderElement as GranularLumenSiteHeaderElement,
  lumenAppHeaderElementConfig,
  lumenSiteFooterElementConfig,
  lumenSiteHeaderElementConfig
} from './components/site-chrome.js'
import {
  LumenSplitTextElement as GranularLumenSplitTextElement,
  lumenSplitTextElementConfig
} from './components/split-text.js'
import {
  LumenFormattedNumberElement as GranularLumenFormattedNumberElement,
  LumenMeterElement as GranularLumenMeterElement,
  LumenStatElement as GranularLumenStatElement,
  LumenStatGroupElement as GranularLumenStatGroupElement,
  lumenFormattedNumberElementConfig,
  lumenMeterElementConfig,
  lumenStatElementConfig,
  lumenStatGroupElementConfig
} from './components/status-display.js'
import {
  LumenStatusDotElement as GranularLumenStatusDotElement,
  lumenStatusDotElementConfig
} from './components/status-dot.js'
import {
  LumenSwipeCardElement as GranularLumenSwipeCardElement,
  lumenSwipeCardElementConfig
} from './components/swipe-card.js'
import {
  LumenTerminalElement as GranularLumenTerminalElement,
  lumenTerminalElementConfig
} from './components/terminal.js'
import {
  LumenTestimonialElement as GranularLumenTestimonialElement,
  LumenTestimonialGroupElement as GranularLumenTestimonialGroupElement,
  lumenTestimonialElementConfig,
  lumenTestimonialGroupElementConfig
} from './components/testimonial.js'
import {
  LumenTextRollElement as GranularLumenTextRollElement,
  lumenTextRollElementConfig
} from './components/text-roll.js'
import {
  LumenTimelineElement as GranularLumenTimelineElement,
  lumenTimelineElementConfig
} from './components/timeline.js'
import { LumenTimerElement as GranularLumenTimerElement, lumenTimerElementConfig } from './components/timer.js'
import {
  LumenVirtualListElement as GranularLumenVirtualListElement,
  lumenVirtualListElementConfig
} from './components/virtual-list.js'
import {
  LumenChartMotionElement as GranularLumenChartMotionElement,
  LumenMotionGroupElement as GranularLumenMotionGroupElement,
  LumenVisualEffectElement as GranularLumenVisualEffectElement,
  lumenChartMotionElementConfig,
  lumenMotionGroupElementConfig,
  lumenVisualEffectElementConfig
} from './components/visual-interactions.js'
import {
  LumenWorldMapElement as GranularLumenWorldMapElement,
  lumenWorldMapElementConfig
} from './components/world-map.js'
import { LumenAmountFieldElement, MessageElement } from './consumer-behaviors.js'
import {
  createId,
  getFocusable,
  getOwnedTarget,
  hasDocument,
  hasScalarFormControl,
  LumenAnchorBehaviorElement,
  LumenAnchorElement,
  LumenCollapsibleElement,
  LumenDialogBehaviorElement,
  LumenDialogBodyElement,
  LumenDialogCloseElement,
  LumenDialogElement,
  LumenDialogFooterElement,
  LumenDialogHeaderElement,
  LumenDialogTitleElement,
  LumenEmptyElement,
  LumenKbdElement,
  LumenLinkElement,
  LumenScalarFormControlElement,
  LumenScrollProgressBehaviorElement,
  LumenScrollProgressElement,
  LumenSearchFieldElement,
  LumenSkipLinkElement,
  lumenAnchorElementConfig,
  lumenCollapsibleElementConfig,
  lumenDialogBodyElementConfig,
  lumenDialogCloseElementConfig,
  lumenDialogElementConfig,
  lumenDialogFooterElementConfig,
  lumenDialogHeaderElementConfig,
  lumenDialogTitleElementConfig,
  lumenEmptyElementConfig,
  lumenKbdElementConfig,
  lumenLinkElementConfig,
  lumenScrollProgressElementConfig,
  lumenSearchFieldElementConfig,
  lumenSkipLinkElementConfig,
  onScalarFormControlReady
} from './editorial-behaviors.js'
import {
  createLumenElementClass as createStandaloneLumenElementClass,
  LumenElement,
  type LumenElementConfig,
  type LumenElementConstructor
} from './element-base.js'
import {
  boxPlotHtml,
  calendarHeatmapHtml,
  funnelChartHtml,
  parseBoxPlotData,
  parseCalendarHeatmapData,
  parseFunnelData
} from './expanded-chart-html.js'
import { lumenMotionDurationClasses, lumenRevealDistanceClasses } from './motion-classes.js'
import {
  observedAttributeNames,
  scalarObservedAttributeNames,
  validityMessageAttributes
} from './observed-attributes.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from './parse-ready.js'

export { LumenDialogElement } from './editorial-behaviors.js'
export { LumenElement } from './element-base.js'
export { LumenAmountFieldElement }

type ToastPlacement = 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center' | 'top-left' | 'top-right'

type ToastVariant = string

type NativeFormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

interface RichTextCommandDocument {
  execCommand?: (command: string, showUi?: boolean, value?: string) => boolean
  queryCommandState?: (command: string) => boolean
  queryCommandValue?: (command: string) => string
}

export interface ToastAction {
  event?: string
  label?: string
  onClick?: (event: MouseEvent, toast: HTMLElement) => void
  value?: unknown
}

export interface ToastDetail {
  announce?: 'assertive' | 'off' | 'polite'
  action?: ToastAction
  description?: string
  duration?: number
  id?: string
  max?: number
  placement?: ToastPlacement
  title?: string
  variant?: ToastVariant
}

export interface ToastApi {
  create: (detail: ToastDetail) => string
  dismiss: (id?: string) => void
  update: (id: string, detail: ToastDetail) => void
}

// cspell:ignore activedescendant multiselectable spinbutton
const fieldControlSelector = [
  'input:not([type="hidden"])',
  'select',
  'textarea',
  '[contenteditable="true"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="spinbutton"]',
  '[role="textbox"]'
].join(',')

const fieldDescriptionSelector = '[data-ui-field-hint], [data-ui-field-error], .ui-field__hint, .ui-field__error'

const fieldErrorSelector = '[data-ui-field-error], .ui-field__error'
const richTextEditorSelector = '[data-ui-rich-text-editor]'
const richTextEditorCommandSelector = '[data-ui-editor-command]'

const richTextEditorContentSelector = '[data-ui-rich-text-editable], [contenteditable="true"]'

const scheduleSelector = '[data-ui-schedule]'
const scheduleEventSelector = '[data-ui-schedule-event]'
const scheduleSlotSelector = '[data-ui-schedule-slot]'
const resizableSelector = '[data-ui-resizable]'
const resizableHandleSelector = '[data-ui-resizable-handle]'
const resizableHandleTemplateSelector = '[data-ui-resizable-handle-template]'
const contextMenuSelector = '[data-ui-context-menu]'
const contextMenuTriggerSelector = '[data-ui-context-menu-trigger]'
const dateRangePickerSelector = '[data-ui-date-range-picker]'
const dateRangePickerInputSelector = 'input[type="date"]'
const inputOtpSelector = '[data-ui-input-otp], lumen-input-otp'
const inputOtpNativeSelector = '[data-ui-input-otp-native]'
const inputOtpSegmentSelector = '[data-ui-input-otp-segment]'
const inputOtpSegmentsSelector = '[data-ui-input-otp-segments]'
const calendarSelector = '[data-ui-calendar], lumen-calendar'
const calendarInputSelector = '[data-ui-calendar-input]'
const calendarLabelSelector = '[data-ui-calendar-label]'
const calendarGridSelector = '[data-ui-calendar-grid]'
const calendarDaySelector = '[data-ui-calendar-day]'
const datePickerSelector = '[data-ui-date-picker], lumen-date-picker'
const datePickerNativeSelector = '[data-ui-date-picker-native]'
const datePickerControlSelector = '[data-ui-date-picker-control]'
const datePickerTriggerSelector = '[data-ui-date-picker-trigger]'
const datePickerValueSelector = '[data-ui-date-picker-value]'
const datePickerPopoverSelector = '[data-ui-date-picker-popover]'
const selectOptionSelector = '[data-ui-select-option]'
const defaultToastDuration = 5000
const defaultToastMax = 5
const toastCloseDelay = 240

const toastTimers = new WeakMap<
  HTMLElement,
  {
    cleanup?: (() => void) | undefined
    timer: ReturnType<typeof globalThis.setTimeout> | undefined
  }
>()

const glassAttributeClasses = (className: string) => ({
  glass: {
    strong: `${className} ui-glass-strong`,
    subtle: `${className} ui-glass-subtle`,
    true: className
  }
})

const elementConfigs = {
  ApprovalCard: lumenApprovalCardElementConfig,
  AppHeader: lumenAppHeaderElementConfig,
  MessageActions: lumenMessageActionsElementConfig,
  PromptComposer: lumenPromptComposerElementConfig,
  PromptSuggestions: lumenPromptSuggestionsElementConfig,
  Reasoning: lumenReasoningElementConfig,
  SourceCitation: lumenSourceCitationElementConfig,
  StreamMessage: lumenStreamMessageElementConfig,
  ToolActivity: lumenToolActivityElementConfig,
  ChartMotion: lumenChartMotionElementConfig,
  MotionGroup: lumenMotionGroupElementConfig,
  VisualEffect: lumenVisualEffectElementConfig,
  Accordion: {
    attributeClasses: {
      icon: { none: 'ui-accordion--icon-none', plus: 'ui-accordion--icon-plus' },
      variant: { flush: 'ui-accordion--flush', hairline: 'ui-accordion--hairline' }
    },
    baseClassName: 'ui-accordion',
    defaults: { variant: 'default' },
    tagName: 'lumen-accordion'
  },
  Alert: {
    attributeClasses: {
      glass: {
        strong: 'ui-alert--glass ui-glass-strong',
        subtle: 'ui-alert--glass ui-glass-subtle',
        true: 'ui-alert--glass'
      },
      variant: {
        destructive: 'ui-alert--destructive',
        success: 'ui-alert--success',
        warning: 'ui-alert--warning'
      }
    },
    baseClassName: 'ui-alert',
    defaults: { variant: 'default' },
    tagName: 'lumen-alert'
  },
  AlertDialog: {
    attributeClasses: {
      glass: {
        strong: 'ui-dialog--glass ui-glass-strong',
        subtle: 'ui-dialog--glass ui-glass-subtle',
        true: 'ui-dialog--glass'
      }
    },
    baseClassName: 'ui-dialog ui-alert-dialog',
    defaults: { 'data-ui-alert-dialog': '' },
    tagName: 'lumen-alert-dialog'
  },
  Agenda: {
    attributeClasses: glassAttributeClasses('ui-agenda--glass'),
    baseClassName: 'ui-agenda',
    tagName: 'lumen-agenda'
  },
  AspectRatio: {
    baseClassName: 'ui-aspect-ratio',
    tagName: 'lumen-aspect-ratio'
  },
  Attachment: {
    attributeClasses: glassAttributeClasses('ui-attachment--glass'),
    baseClassName: 'ui-attachment',
    tagName: 'lumen-attachment'
  },
  AttachmentList: {
    baseClassName: 'ui-attachment-list',
    defaults: { role: 'list', 'data-slot': 'attachment-list' },
    tagName: 'lumen-attachment-list'
  },
  AttachmentPreview: {
    baseClassName: 'ui-attachment-preview',
    defaults: { role: 'figure', 'data-ui-attachment-preview': '' },
    tagName: 'lumen-attachment-preview'
  },
  AmountField: LumenAmountFieldElement.config,
  Autocomplete: {
    baseClassName: 'ui-input ui-autocomplete',
    defaults: { role: 'combobox', type: 'search' },
    tagName: 'lumen-autocomplete'
  },
  Avatar: {
    attributeClasses: { size: { lg: 'ui-avatar--lg', sm: 'ui-avatar--sm' } },
    baseClassName: 'ui-avatar',
    tagName: 'lumen-avatar'
  },
  BackToTop: {
    baseClassName: 'ui-back-to-top',
    defaults: { role: 'button', tabindex: '0' },
    tagName: 'lumen-back-to-top'
  },
  Badge: lumenBadgeElementConfig,
  BarChart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' }
    },
    baseClassName: 'ui-chart ui-bar-chart',
    defaults: { layout: 'grouped', orientation: 'vertical' },
    role: 'figure',
    tagName: 'lumen-bar-chart'
  },
  Breadcrumb: {
    baseClassName: 'ui-breadcrumb',
    defaults: { 'aria-label': 'Breadcrumb' },
    tagName: 'lumen-breadcrumb'
  },
  Bubble: {
    attributeClasses: {
      from: { user: 'ui-bubble--user' },
      ...glassAttributeClasses('ui-bubble--glass')
    },
    baseClassName: 'ui-bubble',
    defaults: { from: 'assistant' },
    tagName: 'lumen-bubble'
  },
  Button: lumenButtonElementConfig,
  ButtonGroup: {
    baseClassName: 'ui-button-group',
    tagName: 'lumen-button-group'
  },
  Calendar: {
    attributeClasses: glassAttributeClasses('ui-calendar--glass'),
    baseClassName: 'ui-calendar',
    defaults: { 'data-ui-calendar': '' },
    tagName: 'lumen-calendar'
  },
  Callout: { baseClassName: 'ui-callout', tagName: 'lumen-callout' },
  Card: lumenCardElementConfig,
  CardContent: lumenCardContentElementConfig,
  CardDescription: lumenCardDescriptionElementConfig,
  CardFooter: lumenCardFooterElementConfig,
  CardHeader: lumenCardHeaderElementConfig,
  CardTitle: lumenCardTitleElementConfig,
  Carousel: {
    attributeClasses: glassAttributeClasses('ui-carousel--glass'),
    baseClassName: 'ui-carousel',
    defaults: { 'data-ui-carousel': '' },
    tagName: 'lumen-carousel'
  },
  CharacterCount: lumenCharacterCountElementConfig,
  Chart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' }
    },
    baseClassName: 'ui-chart',
    tagName: 'lumen-chart'
  },
  ComboChart: {
    baseClassName: 'ui-chart ui-combo-chart',
    role: 'figure',
    tagName: 'lumen-combo-chart'
  },
  Checkbox: {
    baseClassName: 'ui-checkbox',
    defaults: { type: 'checkbox' },
    tagName: 'lumen-checkbox'
  },
  CheckboxCard: lumenCheckboxCardElementConfig,
  CheckboxGroup: {
    attributeClasses: {
      orientation: {
        horizontal: 'ui-checkbox-group--horizontal',
        vertical: 'ui-checkbox-group--vertical'
      }
    },
    baseClassName: 'ui-checkbox-group',
    defaults: {
      'data-ui-checkbox-group': '',
      orientation: 'vertical',
      role: 'group'
    },
    tagName: 'lumen-checkbox-group'
  },
  Collapsible: lumenCollapsibleElementConfig,
  Code: {
    attributeClasses: {
      appearance: { editorial: 'ui-code--editorial' },
      variant: {
        block: 'ui-code--block',
        inline: 'ui-code--inline'
      },
      wrap: {
        true: 'ui-code--wrap'
      }
    },
    baseClassName: 'ui-code',
    defaults: {
      'data-code-theme': 'auto',
      'data-slot': 'code',
      variant: 'inline'
    },
    tagName: 'lumen-code'
  },
  CodeTabs: {
    baseClassName: 'ui-code-tabs',
    defaults: { 'data-slot': 'code-tabs', 'data-ui-tabs': '' },
    tagName: 'lumen-code-tabs'
  },
  Combobox: lumenComboboxElementConfig,
  Container: lumenContainerElementConfig,
  CopyButton: {
    attributeClasses: {
      size: {
        default: 'ui-button--default-size',
        icon: 'ui-button--icon',
        lg: 'ui-button--lg',
        sm: 'ui-button--sm'
      },
      variant: {
        default: 'ui-button--default',
        destructive: 'ui-button--destructive',
        ghost: 'ui-button--ghost',
        link: 'ui-button--link',
        outline: 'ui-button--outline',
        secondary: 'ui-button--secondary'
      }
    },
    baseClassName: 'ui-button ui-copy-button',
    defaults: {
      'aria-label': 'Copy to clipboard',
      'data-slot': 'copy-button',
      'data-state': 'idle',
      'data-ui-copy-button': '',
      role: 'button',
      size: 'default',
      variant: 'outline',
      tabindex: '0'
    },
    tagName: 'lumen-copy-button'
  },
  Command: {
    attributeClasses: glassAttributeClasses('ui-command--glass'),
    baseClassName: 'ui-command',
    defaults: { 'data-ui-command': '' },
    tagName: 'lumen-command'
  },
  ContextNavigation: {
    attributeClasses: {
      variant: { unstyled: 'ui-context-navigation--unstyled' }
    },
    baseClassName: 'ui-context-navigation',
    defaults: { 'data-slot': 'context-navigation' },
    tagName: 'lumen-context-navigation'
  },
  ColorPicker: {
    baseClassName: 'ui-color-picker',
    defaults: { type: 'color' },
    tagName: 'lumen-color-picker'
  },
  ContextMenu: {
    attributeClasses: {
      glass: {
        strong: 'ui-menu--glass ui-glass-strong',
        subtle: 'ui-menu--glass ui-glass-subtle',
        true: 'ui-menu--glass'
      }
    },
    baseClassName: 'ui-menu',
    defaults: { 'data-ui-context-menu': '', role: 'menu' },
    tagName: 'lumen-context-menu'
  },
  DataTable: {
    attributeClasses: {
      ...glassAttributeClasses('ui-data-table--glass'),
      layout: { condensed: 'ui-table-wrap--condensed', records: 'ui-table-wrap--records' },
      'sticky-header': { true: 'ui-table-wrap--sticky-header' }
    },
    baseClassName: 'ui-data-table',
    defaults: { 'data-ui-datatable': '' },
    observedAttributes: ['empty-label', 'loading', 'loading-label', 'loading-rows'],
    tagName: 'lumen-data-table'
  },
  DatePicker: {
    attributeClasses: glassAttributeClasses('ui-date-picker-field--glass'),
    baseClassName: 'ui-date-picker-field',
    defaults: { type: 'date' },
    tagName: 'lumen-date-picker'
  },
  DateRangePicker: {
    baseClassName: 'ui-date-range-picker',
    defaults: { 'data-ui-date-range-picker': '' },
    tagName: 'lumen-date-range-picker'
  },
  DialogHeader: lumenDialogHeaderElementConfig,
  DialogTitle: lumenDialogTitleElementConfig,
  DialogBody: lumenDialogBodyElementConfig,
  DialogFooter: lumenDialogFooterElementConfig,
  DialogClose: lumenDialogCloseElementConfig,
  DialogForm: lumenDialogFormElementConfig,
  Dialog: lumenDialogElementConfig,
  Direction: lumenDirectionElementConfig,
  Drawer: {
    attributeClasses: {
      glass: {
        strong: 'ui-drawer--glass ui-glass-strong',
        subtle: 'ui-drawer--glass ui-glass-subtle',
        true: 'ui-drawer--glass'
      }
    },
    baseClassName: 'ui-drawer',
    defaults: { 'data-ui-drawer': '' },
    tagName: 'lumen-drawer'
  },
  DropdownMenu: {
    attributeClasses: {
      glass: {
        strong: 'ui-menu--glass ui-glass-strong',
        subtle: 'ui-menu--glass ui-glass-subtle',
        true: 'ui-menu--glass'
      }
    },
    baseClassName: 'ui-menu',
    defaults: { 'data-ui-dropdown-menu': '' },
    tagName: 'lumen-dropdown-menu'
  },
  Empty: lumenEmptyElementConfig,
  ErrorState: {
    attributeClasses: {
      kind: {
        error: 'ui-error-state--error',
        offline: 'ui-error-state--offline'
      },
      layout: {
        compact: 'ui-error-state--compact',
        default: 'ui-error-state--default',
        page: 'ui-error-state--page'
      }
    },
    baseClassName: 'ui-error-state',
    defaults: {
      'data-ui-error-state': '',
      kind: 'error',
      layout: 'default'
    },
    tagName: 'lumen-error-state'
  },
  ErrorSummary: {
    baseClassName: 'ui-error-summary',
    defaults: { 'data-ui-error-summary': '', tabindex: '-1' },
    tagName: 'lumen-error-summary'
  },
  Eyebrow: { baseClassName: 'ui-eyebrow', tagName: 'lumen-eyebrow' },
  Field: {
    attributeClasses: glassAttributeClasses('ui-field--glass'),
    baseClassName: 'ui-field',
    defaults: { 'data-ui-field': '' },
    tagName: 'lumen-field'
  },
  FieldError: {
    baseClassName: 'ui-field-error',
    defaults: { 'data-ui-field-error': '' },
    tagName: 'lumen-field-error'
  },
  FeatureGrid: lumenFeatureGridElementConfig,
  FloatingBadge: {
    baseClassName: 'ui-floating-badge',
    tagName: 'lumen-floating-badge'
  },
  Form: {
    baseClassName: 'ui-form',
    defaults: { 'data-ui-form': '' },
    tagName: 'lumen-form'
  },
  FormattedDate: {
    baseClassName: 'ui-formatted-date',
    tagName: 'lumen-formatted-date'
  },
  FormattedNumber: lumenFormattedNumberElementConfig,
  Grid: lumenGridElementConfig,
  Hero: lumenHeroElementConfig,
  HoverCard: {
    attributeClasses: {
      glass: {
        strong: 'ui-hover-card--glass ui-glass-strong',
        subtle: 'ui-hover-card--glass ui-glass-subtle',
        true: 'ui-hover-card--glass'
      }
    },
    baseClassName: 'ui-hover-card',
    defaults: { 'data-ui-hover-card': '' },
    tagName: 'lumen-hover-card'
  },
  LollipopChart: {
    baseClassName: 'ui-chart ui-comparison-chart ui-lollipop-chart',
    role: 'figure',
    tagName: 'lumen-lollipop-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  DumbbellChart: {
    baseClassName: 'ui-chart ui-comparison-chart ui-dumbbell-chart',
    role: 'figure',
    tagName: 'lumen-dumbbell-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  CalendarHeatmap: {
    baseClassName: 'ui-chart ui-calendar-heatmap',
    role: 'figure',
    tagName: 'lumen-calendar-heatmap',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  FunnelChart: {
    baseClassName: 'ui-chart ui-funnel-chart',
    role: 'figure',
    tagName: 'lumen-funnel-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  BoxPlot: {
    baseClassName: 'ui-chart ui-box-plot',
    role: 'figure',
    tagName: 'lumen-box-plot',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  BulletChart: {
    baseClassName: 'ui-chart ui-bullet-chart',
    role: 'figure',
    tagName: 'lumen-bullet-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  Histogram: {
    baseClassName: 'ui-chart ui-histogram',
    role: 'figure',
    tagName: 'lumen-histogram',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  WaterfallChart: {
    baseClassName: 'ui-chart ui-waterfall-chart',
    role: 'figure',
    tagName: 'lumen-waterfall-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  Heatmap: {
    baseClassName: 'ui-chart ui-heatmap',
    role: 'figure',
    tagName: 'lumen-heatmap'
  },
  Icon: {
    attributeClasses: {
      size: {
        lg: 'ui-icon--lg',
        sm: 'ui-icon--sm',
        xl: 'ui-icon--xl'
      }
    },
    baseClassName: 'ui-icon',
    defaults: { size: 'default' },
    tagName: 'lumen-icon'
  },
  DeviceFrame: lumenDeviceFrameElementConfig,
  SplitText: lumenSplitTextElementConfig,

  WorldMap: lumenWorldMapElementConfig,
  Marquee: lumenMarqueeElementConfig,
  ShareLinks: lumenShareLinksElementConfig,
  Testimonial: lumenTestimonialElementConfig,
  TestimonialGroup: lumenTestimonialGroupElementConfig,
  TextRoll: lumenTextRollElementConfig,
  Parallax: lumenParallaxElementConfig,
  ViewProgress: lumenViewProgressElementConfig,
  ImageComparison: lumenImageComparisonElementConfig,
  MediaViewport: lumenMediaViewportElementConfig,
  MediaThumbnail: lumenMediaThumbnailElementConfig,
  MediaFilmstrip: lumenMediaFilmstripElementConfig,
  ChangeSummary: lumenChangeSummaryElementConfig,
  FilterBar: lumenFilterBarElementConfig,
  Image: {
    attributeClasses: {
      fit: {
        contain: 'ui-image--fit-contain',
        cover: 'ui-image--fit-cover'
      },
      radius: {
        full: 'ui-image--radius-full',
        lg: 'ui-image--radius-lg',
        md: 'ui-image--radius-md',
        none: 'ui-image--radius-none',
        sm: 'ui-image--radius-sm'
      },
      'invert-on-dark': { true: 'ui-image--invert-dark' }
    },
    baseClassName: 'ui-image',
    defaults: { fit: 'cover', radius: 'lg' },
    tagName: 'lumen-image'
  },
  InlineEdit: lumenInlineEditElementConfig,
  Input: lumenInputElementConfig,
  InputGroup: { baseClassName: 'ui-input-group', tagName: 'lumen-input-group' },
  InputOTP: {
    baseClassName: 'ui-input-otp-field',
    defaults: { 'data-ui-input-otp': '', 'data-ui-input-otp-length': '6' },
    tagName: 'lumen-input-otp'
  },
  NumberField: {
    baseClassName: 'ui-input ui-number-field',
    defaults: { type: 'number' },
    tagName: 'lumen-number-field'
  },
  Item: {
    attributeClasses: glassAttributeClasses('ui-item--glass'),
    baseClassName: 'ui-item',
    defaults: { 'data-slot': 'item' },
    tagName: 'lumen-item'
  },
  KanbanBoard: {
    baseClassName: 'ui-kanban-board ui-kanban',
    defaults: {
      'aria-orientation': 'horizontal',
      'data-ui-kanban': '',
      tabindex: '0'
    },
    tagName: 'lumen-kanban-board'
  },
  KanbanColumn: {
    baseClassName: 'ui-kanban__column',
    tagName: 'lumen-kanban-column'
  },
  Kbd: lumenKbdElementConfig,
  Label: lumenLabelElementConfig,
  Link: lumenLinkElementConfig,
  LineChart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' }
    },
    baseClassName: 'ui-chart ui-line-chart',
    role: 'figure',
    tagName: 'lumen-line-chart'
  },
  ListBox: {
    baseClassName: 'ui-list-box',
    defaults: { 'data-ui-list-box': '' },
    tagName: 'lumen-list-box'
  },
  Marker: {
    attributeClasses: {
      variant: {
        danger: 'ui-marker--danger',
        success: 'ui-marker--success',
        warning: 'ui-marker--warning'
      }
    },
    baseClassName: 'ui-marker',
    defaults: { variant: 'default' },
    tagName: 'lumen-marker'
  },
  Menubar: {
    attributeClasses: {
      glass: {
        strong: 'ui-menubar--glass ui-glass-strong',
        subtle: 'ui-menubar--glass ui-glass-subtle',
        true: 'ui-menubar--glass'
      }
    },
    baseClassName: 'ui-menubar',
    defaults: { 'data-ui-menubar': '' },
    tagName: 'lumen-menubar'
  },
  PieChart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' },
      variant: {
        donut: 'ui-pie-chart--donut',
        pie: 'ui-pie-chart--pie'
      }
    },
    baseClassName: 'ui-chart ui-pie-chart',
    defaults: { variant: 'donut' },
    role: 'figure',
    tagName: 'lumen-pie-chart'
  },
  Message: {
    attributeClasses: {
      from: {
        assistant: 'ui-message--assistant',
        user: 'ui-message--user'
      }
    },
    baseClassName: 'ui-message',
    defaults: { from: 'assistant' },
    tagName: 'lumen-message'
  },
  MessageScroller: MessageElement.config,
  NativeSelect: {
    attributeClasses: {
      'visual-size': { lg: 'ui-select--lg', sm: 'ui-select--sm' }
    },
    baseClassName: 'ui-select',
    tagName: 'lumen-native-select'
  },
  NavigationMenu: {
    attributeClasses: {
      glass: {
        strong: 'ui-navigation-menu--glass ui-glass-strong',
        subtle: 'ui-navigation-menu--glass ui-glass-subtle',
        true: 'ui-navigation-menu--glass'
      },
      variant: { unstyled: 'ui-navigation-menu--unstyled' }
    },
    baseClassName: 'ui-navigation-menu',
    defaults: {
      'data-slot': 'navigation-menu',
      'data-ui-navigation-menu': ''
    },
    // A custom element host has no implicit landmark, so it takes the role Astro and React's `<nav>` has.
    role: 'navigation',
    tagName: 'lumen-navigation-menu'
  },
  PageHeader: lumenPageHeaderElementConfig,
  Pagination: {
    baseClassName: 'ui-pagination',
    defaults: { 'aria-label': 'Pagination' },
    tagName: 'lumen-pagination'
  },
  PasswordField: {
    baseClassName: 'ui-password-field',
    defaults: { 'data-ui-password-field': '' },
    tagName: 'lumen-password-field'
  },
  PhoneInput: {
    baseClassName: 'ui-phone-field',
    tagName: 'lumen-phone-input'
  },
  Pill: {
    attributeClasses: {
      variant: {
        brand: 'ui-pill--brand',
        outline: 'ui-pill--outline'
      }
    },
    baseClassName: 'ui-pill',
    defaults: { variant: 'neutral' },
    tagName: 'lumen-pill'
  },
  Popover: {
    attributeClasses: {
      glass: {
        strong: 'ui-popover--glass ui-glass-strong',
        subtle: 'ui-popover--glass ui-glass-subtle',
        true: 'ui-popover--glass'
      }
    },
    baseClassName: 'ui-popover',
    defaults: { 'data-ui-popover': '' },
    tagName: 'lumen-popover'
  },
  Progress: {
    attributeClasses: { 'show-value': { true: 'ui-progress--with-value' } },
    baseClassName: 'ui-progress',
    defaults: {
      'aria-valuemax': '100',
      'aria-valuemin': '0',
      'aria-valuenow': '0',
      'data-ui-progress': '',
      max: '100',
      role: 'progressbar',
      value: '0'
    },
    observedAttributes: ['value-label'],
    tagName: 'lumen-progress'
  },
  Prose: {
    attributeClasses: { appearance: { editorial: 'ui-prose--editorial' } },
    baseClassName: 'ui-prose',
    defaults: { 'data-slot': 'prose' },
    tagName: 'lumen-prose'
  },
  RadioCard: lumenRadioCardElementConfig,
  RadioGroup: {
    baseClassName: 'ui-radio-group',
    defaults: { 'data-ui-radio-group': '' },
    tagName: 'lumen-radio-group'
  },
  RangeChart: {
    baseClassName: 'ui-chart ui-range-chart',
    role: 'figure',
    tagName: 'lumen-range-chart'
  },
  ReorderableList: lumenReorderableListElementConfig,
  Resizable: {
    attributeClasses: {
      'data-orientation': { vertical: 'ui-resizable--vertical' }
    },
    baseClassName: 'ui-resizable',
    defaults: {
      'data-orientation': 'horizontal',
      'data-ui-resizable': '',
      'data-ui-resizable-reset': 'true'
    },
    tagName: 'lumen-resizable'
  },
  RichTextEditor: {
    attributeClasses: glassAttributeClasses('ui-rich-text-editor--glass'),
    baseClassName: 'ui-rich-text-editor',
    defaults: { 'data-ui-rich-text-editor': '' },
    tagName: 'lumen-rich-text-editor'
  },
  ScrollArea: {
    attributeClasses: glassAttributeClasses('ui-scroll-area--glass'),
    baseClassName: 'ui-scroll-area',
    tagName: 'lumen-scroll-area'
  },
  ScrollProgress: lumenScrollProgressElementConfig,
  Schedule: {
    attributeClasses: glassAttributeClasses('ui-schedule--glass'),
    baseClassName: 'ui-schedule',
    defaults: { 'data-ui-schedule': '' },
    tagName: 'lumen-schedule'
  },
  SearchDialog: lumenSearchDialogElementConfig,
  SearchDialogTrigger: lumenSearchDialogTriggerElementConfig,
  SearchField: lumenSearchFieldElementConfig,
  SecretValue: lumenSecretValueElementConfig,
  SelectionBar: lumenSelectionBarElementConfig,
  SectionHeader: lumenSectionHeaderElementConfig,
  Select: {
    attributeClasses: glassAttributeClasses('ui-select-field--glass'),
    observedAttributes: ['glass', 'size', 'visual-size'],
    baseClassName: 'ui-select-field',
    tagName: 'lumen-select'
  },
  Separator: lumenSeparatorElementConfig,
  SettingsRow: lumenSettingsRowElementConfig,
  Sheet: {
    attributeClasses: {
      glass: {
        strong: 'ui-sheet--glass ui-glass-strong',
        subtle: 'ui-sheet--glass ui-glass-subtle',
        true: 'ui-sheet--glass'
      },
      side: { start: 'ui-sheet--start' }
    },
    baseClassName: 'ui-sheet',
    defaults: { 'data-ui-sheet': '' },
    tagName: 'lumen-sheet'
  },
  Sidebar: lumenSidebarElementConfig,
  SidebarItem: lumenSidebarItemElementConfig,
  SidebarTrigger: lumenSidebarTriggerElementConfig,
  SiteFooter: lumenSiteFooterElementConfig,
  SiteHeader: lumenSiteHeaderElementConfig,
  Skeleton: lumenSkeletonElementConfig,
  SkipLink: lumenSkipLinkElementConfig,
  Slider: {
    baseClassName: 'ui-slider',
    defaults: { type: 'range' },
    tagName: 'lumen-slider'
  },
  Sparkline: { baseClassName: 'ui-sparkline', tagName: 'lumen-sparkline' },
  Spinner: lumenSpinnerElementConfig,
  StatusDot: lumenStatusDotElementConfig,
  SwipeCard: lumenSwipeCardElementConfig,
  Terminal: lumenTerminalElementConfig,
  InstallCommand: lumenInstallCommandElementConfig,
  HeadingAnchor: lumenHeadingAnchorElementConfig,
  LoadMore: lumenLoadMoreElementConfig,
  PageNav: lumenPageNavElementConfig,
  RouteProgress: lumenRouteProgressElementConfig,
  Switch: {
    baseClassName: 'ui-switch',
    defaults: { role: 'switch', type: 'checkbox' },
    tagName: 'lumen-switch'
  },
  Table: {
    attributeClasses: {
      ...glassAttributeClasses('ui-table-wrap--glass'),
      layout: { condensed: 'ui-table-wrap--condensed', records: 'ui-table-wrap--records' },
      'sticky-first-column': { true: 'ui-table-wrap--sticky-column' },
      'sticky-header': { true: 'ui-table-wrap--sticky-header' }
    },
    baseClassName: 'ui-table-wrap',
    defaults: { 'data-slot': 'table' },
    observedAttributes: ['scroll-cue'],
    tagName: 'lumen-table'
  },
  Tabs: {
    attributeClasses: glassAttributeClasses('ui-tabs--glass'),
    baseClassName: 'ui-tabs',
    defaults: { 'data-ui-tabs': '' },
    observedAttributes: ['glass', 'indicator'],
    tagName: 'lumen-tabs'
  },
  TagGroup: {
    baseClassName: 'ui-tag-group',
    defaults: { role: 'list' },
    tagName: 'lumen-tag-group'
  },
  Textarea: {
    baseClassName: 'ui-textarea',
    defaults: { rows: '4' },
    tagName: 'lumen-textarea'
  },
  ThemeBuilder: {
    attributeClasses: glassAttributeClasses('ui-theme-builder--glass'),
    baseClassName: 'ui-theme-builder',
    defaults: { 'data-ui-theme-builder': '' },
    tagName: 'lumen-theme-builder'
  },
  ThemeToggle: {
    baseClassName: 'ui-theme-toggle',
    defaults: { 'data-slot': 'theme-toggle', tabindex: '0' },
    tagName: 'lumen-theme-toggle'
  },
  TimeField: {
    baseClassName: 'ui-input ui-time-field',
    defaults: { type: 'time' },
    tagName: 'lumen-time-field'
  },
  Toast: {
    attributeClasses: {
      ...glassAttributeClasses('ui-toast--glass'),
      variant: {
        destructive: 'ui-toast--destructive',
        success: 'ui-toast--success',
        warning: 'ui-toast--warning'
      }
    },
    baseClassName: 'ui-toast',
    defaults: { variant: 'default' },
    tagName: 'lumen-toast'
  },
  ToastViewport: {
    baseClassName: 'ui-tvp',
    defaults: { 'data-ui-toast-viewport': '' },
    tagName: 'lumen-toast-viewport'
  },
  Toggle: {
    baseClassName: 'ui-toggle',
    defaults: {
      'aria-pressed': 'false',
      'data-ui-toggle': '',
      role: 'button',
      tabindex: '0'
    },
    role: 'button',
    tagName: 'lumen-toggle'
  },
  ToggleGroup: {
    baseClassName: 'ui-toggle-group',
    defaults: { 'data-ui-toggle-group': '' },
    tagName: 'lumen-toggle-group'
  },
  Tooltip: { baseClassName: 'ui-tooltip', tagName: 'lumen-tooltip' },
  Tree: {
    attributeClasses: glassAttributeClasses('ui-tree--glass'),
    baseClassName: 'ui-tree',
    defaults: { role: 'tree' },
    tagName: 'lumen-tree'
  },
  TreeGrid: {
    attributeClasses: glassAttributeClasses('ui-tree-grid--glass'),
    baseClassName: 'ui-tree-grid',
    defaults: { role: 'treegrid' },
    tagName: 'lumen-tree-grid'
  },
  Typography: lumenTypographyElementConfig,
  VirtualList: lumenVirtualListElementConfig,
  VisuallyHidden: lumenVisuallyHiddenElementConfig,
  LanguageToggle: {
    baseClassName: 'ui-language-toggle',
    defaults: { 'data-ui-language-toggle': '', role: 'button', tabindex: '0' },
    tagName: 'lumen-language-toggle'
  },
  Particles: { baseClassName: 'ui-particles', tagName: 'lumen-particles' },
  AnimatedNumber: {
    attributeClasses: {
      duration: lumenMotionDurationClasses,
      variant: { odometer: 'ui-animated-number--odometer' }
    },
    baseClassName: 'ui-animated-number',
    defaults: { duration: 'slow', from: '0' },
    tagName: 'lumen-animated-number'
  },
  RevealGroup: {
    attributeClasses: {
      animation: {
        curtain: 'ui-reveal-group-curtain',
        fade: 'ui-reveal-group-fade',
        rule: 'ui-reveal-group-rule',
        scale: 'ui-reveal-group-scale',
        'slide-up': 'ui-reveal-group-slide-up'
      },
      distance: lumenRevealDistanceClasses,
      duration: lumenMotionDurationClasses
    },
    baseClassName: 'ui-reveal-group',
    defaults: {
      animation: 'slide-up',
      distance: 'md',
      duration: 'slow',
      once: 'true',
      threshold: '0.15'
    },
    tagName: 'lumen-reveal-group'
  },
  ScrollReveal: {
    attributeClasses: {
      animation: {
        curtain: 'ui-scroll-reveal-curtain',
        fade: 'ui-scroll-reveal-fade',
        rule: 'ui-scroll-reveal-rule',
        scale: 'ui-scroll-reveal-scale',
        'slide-up': 'ui-scroll-reveal-slide-up'
      },
      distance: lumenRevealDistanceClasses,
      duration: lumenMotionDurationClasses
    },
    baseClassName: 'ui-scroll-reveal',
    defaults: {
      animation: 'fade',
      distance: 'md',
      duration: 'slow',
      once: 'true',
      threshold: '0.15'
    },
    tagName: 'lumen-scroll-reveal'
  },
  ScatterChart: {
    baseClassName: 'ui-chart ui-scatter-chart',
    role: 'figure',
    tagName: 'lumen-scatter-chart'
  },
  Stat: lumenStatElementConfig,
  StatGroup: lumenStatGroupElementConfig,
  StatDescription: {
    baseClassName: 'ui-stat-description',
    defaults: { 'data-slot': 'stat-description' },
    tagName: 'lumen-stat-description'
  },
  StatIcon: {
    baseClassName: 'ui-stat-icon',
    defaults: { 'data-slot': 'stat-icon' },
    tagName: 'lumen-stat-icon'
  },
  StatLabel: {
    baseClassName: 'ui-stat-label',
    defaults: { 'data-slot': 'stat-label' },
    tagName: 'lumen-stat-label'
  },
  StatTrend: {
    attributeClasses: {
      tone: {
        danger: 'ui-stat-trend--danger',
        neutral: 'ui-stat-trend--neutral',
        success: 'ui-stat-trend--success',
        warning: 'ui-stat-trend--warning'
      }
    },
    baseClassName: 'ui-stat-trend',
    defaults: { 'data-slot': 'stat-trend', tone: 'neutral' },
    tagName: 'lumen-stat-trend'
  },
  StatValue: {
    baseClassName: 'ui-stat-value',
    defaults: { 'data-slot': 'stat-value' },
    tagName: 'lumen-stat-value'
  },
  Stack: lumenStackElementConfig,
  Meter: lumenMeterElementConfig,
  Note: {
    attributeClasses: {
      'border-position': {
        left: 'ui-note--border-left',
        none: 'ui-note--border-none',
        right: 'ui-note--border-right'
      }
    },
    baseClassName: 'ui-note',
    defaults: { 'border-position': 'left' },
    tagName: 'lumen-note'
  },
  Rating: {
    attributeClasses: { readonly: { true: 'ui-rating--readonly' } },
    baseClassName: 'ui-rating',
    tagName: 'lumen-rating'
  },
  Timeline: lumenTimelineElementConfig,
  Timer: lumenTimerElementConfig,
  AnimatedLogo: {
    baseClassName: 'ui-animated-logo',
    tagName: 'lumen-animated-logo'
  },
  AnimatedPortrait: {
    baseClassName: 'ui-animated-portrait',
    tagName: 'lumen-animated-portrait'
  },
  ButtonLink: lumenButtonLinkElementConfig,
  CoverImage: {
    attributeClasses: { hover: { true: 'ui-cover-image--hover' } },
    baseClassName: 'ui-cover-image',
    tagName: 'lumen-cover-image'
  },
  GradientDivider: {
    baseClassName: 'ui-gradient-divider',
    tagName: 'lumen-gradient-divider'
  },
  Graphic: {
    attributeClasses: {
      size: {
        lg: 'ui-graphic--lg',
        md: 'ui-graphic--md',
        sm: 'ui-graphic--sm'
      },
      tone: {
        accent: 'ui-graphic--accent',
        brand: 'ui-graphic--brand',
        neutral: 'ui-graphic--neutral'
      },
      variant: {
        glow: 'ui-graphic--glow',
        grid: 'ui-graphic--grid',
        orbit: 'ui-graphic--orbit'
      }
    },
    baseClassName: 'ui-graphic',
    defaults: { size: 'md', tone: 'brand', variant: 'orbit' },
    tagName: 'lumen-graphic'
  },
  Backdrop: {
    attributeClasses: {
      intensity: {
        medium: 'ui-backdrop--medium',
        strong: 'ui-backdrop--strong',
        subtle: 'ui-backdrop--subtle'
      },
      tone: {
        accent: 'ui-backdrop--accent',
        brand: 'ui-backdrop--brand',
        neutral: 'ui-backdrop--neutral'
      },
      variant: {
        aurora: 'ui-backdrop--aurora',
        dots: 'ui-backdrop--dots',
        grid: 'ui-backdrop--grid',
        rays: 'ui-backdrop--rays'
      }
    },
    baseClassName: 'ui-backdrop',
    defaults: { intensity: 'medium', tone: 'brand', variant: 'aurora' },
    tagName: 'lumen-backdrop'
  },
  Illustration: {
    attributeClasses: {
      size: {
        lg: 'ui-illustration--lg',
        md: 'ui-illustration--md',
        sm: 'ui-illustration--sm'
      },
      tone: {
        accent: 'ui-illustration--accent',
        auto: 'ui-illustration--auto',
        brand: 'ui-illustration--brand',
        neutral: 'ui-illustration--neutral'
      },
      variant: {
        empty: 'ui-illustration--empty',
        error: 'ui-illustration--error',
        offline: 'ui-illustration--offline',
        success: 'ui-illustration--success'
      }
    },
    baseClassName: 'ui-illustration',
    defaults: { size: 'md', tone: 'auto', variant: 'empty' },
    tagName: 'lumen-illustration'
  },
  Stepper: {
    attributeClasses: { orientation: { vertical: 'ui-stepper--vertical' } },
    baseClassName: 'ui-stepper',
    defaults: { orientation: 'horizontal' },
    tagName: 'lumen-stepper'
  },
  Steps: lumenStepsElementConfig,
  FileUpload: {
    baseClassName: 'ui-file-upload',
    defaults: { 'data-ui-file-upload': '' },
    tagName: 'lumen-file-upload'
  },
  Tour: {
    baseClassName: 'ui-tour',
    defaults: { 'data-ui-tour': '' },
    tagName: 'lumen-tour'
  },
  Anchor: lumenAnchorElementConfig,
  Segmented: {
    attributeClasses: {
      'visual-size': { lg: 'ui-segmented--lg', sm: 'ui-segmented--sm' }
    },
    baseClassName: 'ui-segmented',
    defaults: { role: 'group' },
    tagName: 'lumen-segmented'
  },
  Toolbar: {
    attributeClasses: { orientation: { vertical: 'ui-toolbar--vertical' } },
    baseClassName: 'ui-toolbar',
    defaults: {
      'aria-label': 'Toolbar',
      'data-ui-toolbar': '',
      orientation: 'horizontal',
      role: 'toolbar'
    },
    tagName: 'lumen-toolbar'
  },
  DescriptionItem: {
    baseClassName: 'ui-description-item ui-descriptions__item',
    defaults: { 'data-slot': 'description-item' },
    role: 'group',
    tagName: 'lumen-description-item'
  },
  DescriptionTerm: {
    baseClassName: 'ui-description-term ui-descriptions__term',
    defaults: { 'data-slot': 'description-term' },
    role: 'term',
    tagName: 'lumen-description-term'
  },
  DescriptionDetail: {
    baseClassName: 'ui-description-detail ui-descriptions__detail',
    defaults: { 'data-slot': 'description-detail' },
    role: 'definition',
    tagName: 'lumen-description-detail'
  },
  Descriptions: {
    baseClassName: 'ui-descriptions',
    tagName: 'lumen-descriptions'
  },
  Popconfirm: {
    baseClassName: 'ui-popover ui-popconfirm',
    defaults: { 'data-ui-popconfirm': '', 'data-ui-popover': '' },
    tagName: 'lumen-popconfirm'
  },
  Transfer: {
    baseClassName: 'ui-transfer',
    defaults: { 'data-ui-transfer': '' },
    tagName: 'lumen-transfer'
  },
  Cascader: {
    baseClassName: 'ui-cascader',
    defaults: { 'data-ui-cascader': '' },
    tagName: 'lumen-cascader'
  },
  TreeSelect: {
    baseClassName: 'ui-tree-select',
    defaults: { 'data-ui-tree-select': '' },
    tagName: 'lumen-tree-select'
  },
  Mentions: {
    baseClassName: 'ui-mentions',
    defaults: { 'data-ui-mentions': '' },
    tagName: 'lumen-mentions'
  },
  QRCode: { baseClassName: 'ui-qr-code', tagName: 'lumen-qr-code' },
  Watermark: {
    baseClassName: 'ui-watermark',
    defaults: { 'data-ui-watermark': '' },
    tagName: 'lumen-watermark'
  },
  Affix: {
    attributeClasses: { position: { bottom: 'ui-affix--bottom' } },
    baseClassName: 'ui-affix',
    defaults: { position: 'top' },
    tagName: 'lumen-affix'
  },
  SpeedDial: {
    attributeClasses: {
      direction: {
        down: 'ui-speed-dial--down',
        left: 'ui-speed-dial--left',
        right: 'ui-speed-dial--right',
        up: 'ui-speed-dial--up'
      }
    },
    baseClassName: 'ui-speed-dial',
    defaults: { 'data-ui-speed-dial': '', direction: 'up' },
    tagName: 'lumen-speed-dial'
  }
} as const satisfies Record<(typeof lumenComponentNames)[number], LumenElementConfig>

const parseMotionDuration = (value: string): number => {
  const parsedDuration = Number.parseFloat(value)

  if (!Number.isFinite(parsedDuration)) return 300

  return value.endsWith('ms') ? parsedDuration : parsedDuration * 1000
}

// Markup whose behavior another adapter owns, such as a React island, is never enhanced here.
const isOwnedByAnotherAdapter = (root: Element): boolean => root.hasAttribute('data-ui-owner')
const forwardedAttributes = ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-errormessage'] as const
// A new select id changes which labels name it.
const observedAttributes = [...forwardedAttributes, 'aria-invalid', 'disabled', 'form', 'id', 'required']

// The first invalid control owns focus so several invalid fields do not race for it.
const isFirstInvalidControl = (select: HTMLSelectElement): boolean => {
  const form = select.form

  if (!form) return true

  for (const element of form.elements) {
    if (element.matches(':invalid') && element.tagName !== 'FIELDSET') return element === select
  }

  return true
}

const setOptionalAttribute = (element: HTMLElement, name: string, value: string | null): void => {
  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

/**
 * Writes an attribute only when its value changes. Setting an unchanged value still queues
 * `attributeChangedCallback`, so a render that writes an attribute its element observes would
 * otherwise call itself until the stack overflows.
 */
const setAttributeIfChanged = (element: Element, name: string, value: string | null): void => {
  if (element.getAttribute(name) === value) return

  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

const syncListBoxName = (
  root: HTMLElement,
  select: HTMLSelectElement,
  list: HTMLElement,
  listOwned: ReadonlySet<string>,
  createLabelId: () => string
): void => {
  for (const name of forwardedAttributes) {
    if (listOwned.has(name)) continue

    setOptionalAttribute(
      list,
      name,
      select.getAttribute(name) ?? (name === 'aria-label' ? root.getAttribute('aria-label') : null)
    )
  }

  if (listOwned.has('aria-labelledby') || list.hasAttribute('aria-label') || list.hasAttribute('aria-labelledby'))
    return

  const labelIds = [...select.labels].map(label => {
    label.id ||= createLabelId()

    return label.id
  })

  if (labelIds.length) list.setAttribute('aria-labelledby', labelIds.join(' '))
}

const mayHoldListBoxLabel = (node: Node, root: HTMLElement): boolean => {
  // Adoption preserves a node's original realm, so instanceof the destination Element is insufficient.
  if (node.nodeType !== 1) return false

  const element = node as Element

  return (
    ['LABEL', 'FORM'].includes(element.nodeName) ||
    element.contains(root) ||
    element.querySelector('label, form') !== null
  )
}

// Only label insertions, removals, `for` or `id` changes, or moving the list itself can change its labels.
const affectsListBoxLabels = (records: readonly MutationRecord[], root: HTMLElement): boolean =>
  records.some(record =>
    record.type === 'attributes'
      ? ['LABEL', 'FORM', 'SELECT'].includes(record.target.nodeName)
      : [...record.addedNodes, ...record.removedNodes].some(node => mayHoldListBoxLabel(node, root))
  )

/**
 * Once a list box is enhanced the visible list is its only focus stop and accessible control, while the
 * native select keeps form submission, validation, and reset. Naming, description, error, required, and
 * disabled semantics follow the select as they change, focus that reaches the select moves to the list,
 * and native invalid events mark the list invalid until a valid change or an accepted reset. Consumer
 * `aria-invalid` on the select always wins over generated state. External labels are followed while the root
 * is connected; the returned function resynchronizes a root that was removed and inserted again.
 */
const bindListBoxProxy = (
  root: HTMLElement,
  select: HTMLSelectElement,
  list: HTMLElement,
  createLabelId: () => string,
  onResetAccepted?: () => void
): (() => void) => {
  // Attributes authored on the list itself stay under the author's control.
  const listOwned = new Set<string>(forwardedAttributes.filter(name => list.hasAttribute(name)))
  let generatedInvalid = false
  let resetForm: HTMLFormElement | null = null

  const syncState = (): void => {
    select.tabIndex = -1

    select.setAttribute('aria-hidden', 'true')

    syncListBoxName(root, select, list, listOwned, createLabelId)

    setOptionalAttribute(list, 'aria-required', select.required ? 'true' : null)

    // A select that is valid again or barred from validation, such as disabled or no longer required, is not invalid.
    if (!select.willValidate || select.validity.valid) generatedInvalid = false

    setOptionalAttribute(
      list,
      'aria-invalid',
      select.getAttribute('aria-invalid') ?? (generatedInvalid ? 'true' : null)
    )

    list.tabIndex = select.disabled ? -1 : 0

    setOptionalAttribute(list, 'aria-disabled', select.disabled ? 'true' : null)
  }

  const onReset = (event: Event): void => {
    const form = event.currentTarget

    globalThis.setTimeout(() => {
      if (event.defaultPrevented || select.form !== form) return

      generatedInvalid = false

      syncState()

      onResetAccepted?.()
    })
  }

  const followForm = (): void => {
    const next = root.isConnected ? select.form : null

    if (next === resetForm) return

    resetForm?.removeEventListener('reset', onReset)

    resetForm = next

    resetForm?.addEventListener('reset', onReset)
  }

  const sync = (): void => {
    followForm()

    syncState()
  }

  let labelObserver: MutationObserver | undefined
  let observedDocument: Document | undefined

  // The document observer stops once the root leaves, so a removed list box is not kept alive by it.
  const followLabels = (): void => {
    if (observedDocument !== root.ownerDocument) {
      labelObserver?.disconnect()

      labelObserver = undefined
    }

    const view = root.ownerDocument.defaultView

    if (labelObserver || !view || !root.isConnected) return

    observedDocument = root.ownerDocument

    labelObserver = new view.MutationObserver(records => {
      if (observedDocument !== root.ownerDocument) {
        followLabels()

        sync()
      } else if (!root.isConnected) {
        followForm()

        labelObserver?.disconnect()

        labelObserver = undefined
      } else if (affectsListBoxLabels(records, root)) {
        sync()
      }
    })

    labelObserver.observe(root.ownerDocument, {
      attributeFilter: ['for', 'form', 'id'],
      attributes: true,
      childList: true,
      subtree: true
    })
  }

  sync()

  followLabels()

  new MutationObserver(sync).observe(select, { attributeFilter: observedAttributes, attributes: true })

  select.addEventListener('focus', () => {
    // Only real select focus, such as a label click, moves to the list; focus moved elsewhere stays put.
    if (select.ownerDocument.activeElement === select && !select.disabled) list.focus({ preventScroll: true })
  })

  select.addEventListener('invalid', event => {
    event.preventDefault()

    generatedInvalid = true

    sync()

    if (isFirstInvalidControl(select) && !select.disabled) list.focus()
  })

  select.addEventListener('change', () => {
    if (!select.validity.valid) return

    generatedInvalid = false

    sync()
  })

  return () => {
    followLabels()

    sync()
  }
}

const getScopedElements = <ScopedElement extends Element>(scope: ParentNode, selector: string): ScopedElement[] => {
  const elements = [...scope.querySelectorAll<ScopedElement>(selector)]

  if (scope instanceof Element && scope.matches(selector)) {
    elements.unshift(scope as ScopedElement)
  }

  return elements
}

const getClosestScopedElement = (scope: ParentNode, selector: string): Element | null =>
  scope instanceof Element ? scope.closest(selector) : null

const isNativeFormControl = (element: EventTarget | null): element is NativeFormControl =>
  element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement

const getFieldControl = (root: HTMLElement): HTMLElement | null => {
  const controlId = root.dataset.uiFieldControl

  if (controlId && hasDocument()) {
    const control = document.getElementById(controlId)

    if (control instanceof HTMLElement) return control
  }

  return root.querySelector<HTMLElement>(fieldControlSelector)
}

const getFieldDescriptionId = (element: HTMLElement): string => {
  if (!element.id) {
    element.id = createId('ui-field-description')
  }

  return element.id
}

const getFieldRoot = (control: HTMLElement): HTMLElement | null =>
  control.closest<HTMLElement>('.ui-field, [data-ui-field]')

const getValidationMessage = (control: NativeFormControl, field: HTMLElement | null): string => {
  for (const [validityKey, attributeName] of validityMessageAttributes) {
    if (!control.validity[validityKey]) continue

    return control.getAttribute(attributeName) ?? field?.getAttribute(attributeName) ?? control.validationMessage
  }

  return control.validationMessage
}

const setFieldValidity = (control: NativeFormControl, invalid: boolean, message = ''): void => {
  const field = getFieldRoot(control)

  if (invalid) {
    control.setAttribute('aria-invalid', 'true')

    control.dataset.uiValidationInvalid = 'true'
  } else if (control.dataset.uiValidationInvalid === 'true') {
    control.removeAttribute('aria-invalid')

    delete control.dataset.uiValidationInvalid
  }

  if (!field) return

  field.dataset.invalid = String(invalid)

  for (const error of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
    error.dataset.uiValidationErrorBound = 'true'

    error.hidden = !invalid

    error.textContent = invalid ? message : ''
  }
}

const validateControl = (control: NativeFormControl, form: HTMLFormElement): boolean => {
  form.dispatchEvent(
    new CustomEvent('ui:validate', {
      bubbles: true,
      detail: { control, form, value: control.value }
    })
  )

  const invalid = !control.validity.valid

  const message = invalid ? getValidationMessage(control, getFieldRoot(control)) : ''

  setFieldValidity(control, invalid, message)

  return !invalid
}

const getFormControls = (form: HTMLFormElement): NativeFormControl[] =>
  [...form.elements]
    .filter(isNativeFormControl)
    .filter(control => !control.disabled && !(control instanceof HTMLInputElement && control.type === 'hidden'))

const validateForm = (form: HTMLFormElement): NativeFormControl[] =>
  getFormControls(form).filter(control => !validateControl(control, form))

const initLumenFields = (scope: ParentNode): void => {
  for (const root of getScopedElements<HTMLElement>(scope, '.ui-field, [data-ui-field]')) {
    if (root.dataset.uiFieldBound === 'true') continue

    const control = getFieldControl(root)

    if (!control) continue

    root.dataset.uiFieldBound = 'true'

    const existingIds = control.getAttribute('aria-describedby')?.trim().split(/\s+/) ?? []

    const configuredIds = root.dataset.uiFieldDescribedby?.trim().split(/\s+/) ?? []

    const descriptionIds = [...root.querySelectorAll<HTMLElement>(fieldDescriptionSelector)].map(element =>
      getFieldDescriptionId(element)
    )

    const describedBy = [...new Set([...existingIds, ...configuredIds, ...descriptionIds].filter(Boolean))]

    if (describedBy.length) {
      control.setAttribute('aria-describedby', describedBy.join(' '))
    }
  }
}

const initLumenForms = (scope: ParentNode): void => {
  for (const form of getScopedElements<HTMLFormElement>(scope, 'form[data-ui-form]')) {
    bindLumenFormBlurValidation(form, control => {
      const valid = validateControl(control, form)

      form.dispatchEvent(
        new CustomEvent(valid ? 'ui:valid' : 'ui:invalid', {
          bubbles: true,
          detail: valid ? { control, form } : { control, controls: [control], form }
        })
      )
    })

    if (form.dataset.uiFormBound === 'true') continue

    form.dataset.uiFormBound = 'true'

    form.noValidate = true

    const setStatus = (status: 'error' | 'idle' | 'submitting'): void => {
      form.dataset.status = status

      if (status === 'submitting') form.setAttribute('aria-busy', 'true')
      else form.removeAttribute('aria-busy')
    }

    form.addEventListener('click', event => {
      const target = event.target

      if (!(target instanceof Element)) return

      const link = target.closest<HTMLAnchorElement>('[data-ui-error-summary] a[href^="#"]')

      const controlId = link?.hash.slice(1)
      const control = controlId ? document.getElementById(controlId) : null

      const belongsToForm = isNativeFormControl(control)
        ? control.form === form
        : control instanceof HTMLElement && form.contains(control)

      if (!link || !(control instanceof HTMLElement) || !belongsToForm) return

      event.preventDefault()

      control.focus({ preventScroll: true })

      control.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })

    form.addEventListener('submit', event => {
      if (form.dataset.status === 'submitting') {
        event.preventDefault()

        return
      }

      const invalidControls = validateForm(form)

      if (invalidControls.length) {
        event.preventDefault()

        setStatus('error')

        const firstInvalid = invalidControls[0]

        const errorSummary = form.querySelector<HTMLElement>('[data-ui-error-summary]:not([hidden])')

        if (!firstInvalid) return

        form.dispatchEvent(
          new CustomEvent('ui:invalid', {
            bubbles: true,
            detail: { control: firstInvalid, controls: invalidControls, form }
          })
        )

        if (errorSummary) {
          errorSummary.focus({ preventScroll: true })
        } else {
          firstInvalid.focus({ preventScroll: true })

          // A field error already showing the message would be repeated by the browser's bubble.
          if (!isLumenFieldErrorShown(firstInvalid)) firstInvalid.reportValidity()
        }

        return
      }

      form.dispatchEvent(
        new CustomEvent('ui:valid', {
          bubbles: true,
          detail: { controls: getFormControls(form), form }
        })
      )

      setStatus('submitting')

      queueMicrotask(() => {
        if (event.defaultPrevented) setStatus('idle')
      })
    })

    form.addEventListener('reset', () => {
      setStatus('idle')
    })
  }
}

const passwordToggleIconHtml = (state: 'hide' | 'show', icon: LumenIconData): string =>
  `<span aria-hidden="true" class="ui-password-field__icon" data-ui-password-icon="${state}">${renderLumenIconDataSvg(icon)}</span>`

export const enhanceLumenPasswordFields = (scope: ParentNode = document): void => {
  for (const root of getScopedElements<HTMLElement>(scope, 'lumen-password-field, [data-ui-password-field]')) {
    if (root.dataset.uiPasswordBound === 'true') continue

    let input = root.querySelector<HTMLInputElement>('input[data-ui-password-input], input[type="password"]')

    if (!input && root.localName === 'lumen-password-field') {
      input = document.createElement('input')

      input.className = 'ui-input'

      input.dataset.uiPasswordInput = ''

      input.type = 'password'

      // The `data-error-*` messages go along so the form workflow, which validates this input, reads them.
      for (const attribute of [
        'autocomplete',
        'disabled',
        'form',
        'id',
        'maxlength',
        'minlength',
        'name',
        'pattern',
        'placeholder',
        'readonly',
        'required',
        'value',
        ...validityMessageAttributes.map(([, attributeName]) => attributeName)
      ]) {
        const attributeValue = root.getAttribute(attribute)

        if (attributeValue !== null) input.setAttribute(attribute, attributeValue)
      }

      root.append(input)
    }

    if (!input) continue

    let toggle = root.querySelector<HTMLButtonElement>('[data-ui-password-toggle]')

    if (!toggle) {
      toggle = document.createElement('button')

      toggle.className = 'ui-button ui-button--ghost ui-button--icon'

      toggle.dataset.uiPasswordToggle = ''

      toggle.type = 'button'

      const icons = passwordToggleIconHtml('show', Eye) + passwordToggleIconHtml('hide', EyeOff)

      toggle.innerHTML = `<span class="ui-button__content">${icons}</span>`

      root.append(toggle)
    }

    // The element hosts the input and toggle directly, so it is also the control
    // that positions the toggle and swaps its icons, like the Astro and React markup.
    if (root.localName === 'lumen-password-field') root.classList.add('ui-password-field__control')

    root.dataset.uiPasswordBound = 'true'

    const showLabel = root.dataset.showLabel ?? toggle.dataset.showLabel ?? 'Show password'
    const hideLabel = root.dataset.hideLabel ?? toggle.dataset.hideLabel ?? 'Hide password'

    // CSS swaps the eye and eye-off icons from aria-pressed, so only state is written here.
    const setVisible = (visible: boolean): void => {
      input.type = visible ? 'text' : 'password'

      toggle.setAttribute('aria-controls', input.id)

      toggle.setAttribute('aria-label', visible ? hideLabel : showLabel)

      toggle.setAttribute('aria-pressed', String(visible))
    }

    toggle.addEventListener('click', () => {
      setVisible(input.type === 'password')

      input.focus({ preventScroll: true })
    })

    input.form?.addEventListener('reset', () => {
      setVisible(false)
    })

    const form = input.form

    if (form && typeof MutationObserver !== 'undefined') {
      const hideAfterSuccess = (): void => {
        if (form.dataset.status === 'success') setVisible(false)
      }

      const observer = new MutationObserver(hideAfterSuccess)

      observer.observe(form, {
        attributeFilter: ['data-status'],
        attributes: true
      })

      hideAfterSuccess()
    }

    setVisible(false)
  }
}

const getListBoxSelectedValues = (select: HTMLSelectElement): string[] =>
  [...select.selectedOptions].map(option => option.value)

const getListBoxGroup = (
  list: HTMLElement,
  nativeGroup: HTMLOptGroupElement,
  nativeGroups: Map<HTMLOptGroupElement, HTMLElement>,
  select: HTMLSelectElement
): HTMLElement => {
  const existing = nativeGroups.get(nativeGroup)

  if (existing) return existing

  const group = document.createElement('div')
  const label = document.createElement('div')
  const labelId = `${select.id || 'ui-list-box'}-group-${nativeGroups.size}`

  group.setAttribute('aria-labelledby', labelId)

  group.setAttribute('role', 'group')

  label.className = 'ui-list-box__section'

  label.id = labelId

  label.textContent = nativeGroup.label

  group.append(label)

  nativeGroups.set(nativeGroup, group)

  list.append(group)

  return group
}

const listBoxResyncs = new WeakMap<HTMLElement, () => void>()

export const enhanceLumenListBoxes = (scope: ParentNode = document): void => {
  for (const root of getScopedElements<HTMLElement>(scope, 'lumen-list-box, [data-ui-list-box]')) {
    if (root.dataset.uiListBoxBound === 'true') listBoxResyncs.get(root)?.()

    if (root.dataset.uiListBoxBound === 'true' || isOwnedByAnotherAdapter(root)) continue

    let select = root.querySelector<HTMLSelectElement>('[data-ui-list-box-native], select')

    if (!select && root.localName === 'lumen-list-box') {
      select = document.createElement('select')

      select.dataset.uiListBoxNative = ''

      for (const attribute of ['disabled', 'form', 'id', 'multiple', 'name', 'required', 'size']) {
        const attributeValue = root.getAttribute(attribute)

        if (attributeValue !== null) select.setAttribute(attribute, attributeValue)
      }

      const optionNodes = [...root.children].filter(
        child => child instanceof HTMLOptionElement || child instanceof HTMLOptGroupElement
      )

      select.append(...optionNodes)

      root.prepend(select)
    }

    if (!select) continue

    select.dataset.uiListBoxNative = ''

    select.dataset.uiListBoxEnhanced = 'true'

    const loading = root.hasAttribute('loading') || root.dataset.loading === 'true'

    if (loading) select.disabled = true

    let list = root.querySelector<HTMLElement>('[data-ui-list-box-list]')

    if (!list) {
      list = document.createElement('div')

      list.className = 'ui-list-box__list'

      list.dataset.uiListBoxList = ''

      list.setAttribute('role', 'listbox')

      list.tabIndex = select.disabled ? -1 : 0

      list.setAttribute('aria-multiselectable', String(select.multiple))

      const nativeGroups = new Map<HTMLOptGroupElement, HTMLElement>()

      for (const nativeOption of select.options) {
        const option = document.createElement('div')

        option.className = 'ui-list-box__option'

        option.dataset.uiListBoxOption = ''

        option.dataset.value = nativeOption.value

        option.textContent = nativeOption.textContent

        option.setAttribute('role', 'option')

        if (nativeOption.disabled) option.setAttribute('aria-disabled', 'true')

        const nativeGroup = nativeOption.parentElement

        if (nativeGroup instanceof HTMLOptGroupElement) {
          getListBoxGroup(list, nativeGroup, nativeGroups, select).append(option)
        } else {
          list.append(option)
        }
      }

      root.append(list)
    }

    const options = [...list.querySelectorAll<HTMLElement>('[data-ui-list-box-option]')]

    if (loading) list.setAttribute('aria-busy', 'true')
    else list.removeAttribute('aria-busy')

    // Unnamed lists share no id, so each list gets its own option id prefix.
    const optionIdPrefix = select.id || createId('ui-list-box')

    if (!options.length) {
      listBoxResyncs.set(
        root,
        bindListBoxProxy(root, select, list, () => createId('ui-list-box-label'))
      )

      const message = document.createElement('div')

      message.className = loading ? 'ui-list-box__status' : 'ui-list-box__empty'

      message.setAttribute('role', loading ? 'status' : 'option')

      if (!loading) message.setAttribute('aria-disabled', 'true')

      message.textContent = loading
        ? (root.getAttribute('loading-message') ?? 'Loading options')
        : (root.getAttribute('empty-message') ?? 'No options available')

      list.append(message)

      root.dataset.uiListBoxBound = 'true'

      continue
    }

    root.dataset.uiListBoxBound = 'true'

    let activeIndex = Math.max(
      0,
      options.findIndex(option => option.getAttribute('aria-disabled') !== 'true')
    )

    let typeahead = ''
    let typeaheadTimer: ReturnType<typeof globalThis.setTimeout> | undefined

    const syncActive = (): void => {
      options.forEach((option, index) => {
        option.id ||= `${optionIdPrefix}-option-${index}`

        option.dataset.active = index === activeIndex ? 'true' : 'false'
      })

      const activeOption = options[activeIndex]

      if (activeOption) list.setAttribute('aria-activedescendant', activeOption.id)
    }

    const syncSelected = (): void => {
      const selectedValues = new Set(getListBoxSelectedValues(select))

      options.forEach(option => {
        option.setAttribute('aria-selected', String(selectedValues.has(option.dataset.value ?? '')))
      })
    }

    const commitOption = (index: number): void => {
      const option = options[index]

      if (!option || option.getAttribute('aria-disabled') === 'true' || select.disabled) return

      const nativeOption = [...select.options].find(item => item.value === option.dataset.value)

      if (!nativeOption) return

      if (select.multiple) nativeOption.selected = !nativeOption.selected
      else select.value = nativeOption.value

      syncSelected()

      select.dispatchEvent(new Event('input', { bubbles: true, composed: true }))

      select.dispatchEvent(new Event('change', { bubbles: true, composed: true }))

      root.dispatchEvent(
        new CustomEvent('ui:list-box-change', {
          bubbles: true,
          composed: true,
          detail: { values: getListBoxSelectedValues(select) }
        })
      )
    }

    const moveActive = (direction: 1 | -1): void => {
      let nextIndex = activeIndex

      for (const _option of options) {
        nextIndex = (nextIndex + direction + options.length) % options.length

        if (options[nextIndex]?.getAttribute('aria-disabled') !== 'true') {
          activeIndex = nextIndex

          syncActive()

          if (root.dataset.selectionFollowsFocus === 'true') commitOption(activeIndex)

          return
        }
      }
    }

    list.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()

        moveActive(1)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()

        moveActive(-1)
      } else if (event.key === 'Home') {
        event.preventDefault()

        activeIndex = Math.max(
          0,
          options.findIndex(option => option.getAttribute('aria-disabled') !== 'true')
        )

        syncActive()

        if (root.dataset.selectionFollowsFocus === 'true') commitOption(activeIndex)
      } else if (event.key === 'End') {
        event.preventDefault()

        for (let index = options.length - 1; index >= 0; index -= 1) {
          if (options[index]?.getAttribute('aria-disabled') !== 'true') {
            activeIndex = index

            break
          }
        }

        syncActive()

        if (root.dataset.selectionFollowsFocus === 'true') commitOption(activeIndex)
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()

        commitOption(activeIndex)
      } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        typeahead += event.key.toLowerCase()

        if (typeaheadTimer) globalThis.clearTimeout(typeaheadTimer)

        typeaheadTimer = globalThis.setTimeout(() => {
          typeahead = ''
        }, 700)

        const nextIndex = options.findIndex(
          option =>
            option.getAttribute('aria-disabled') !== 'true' &&
            option.textContent.trim().toLowerCase().startsWith(typeahead)
        )

        if (nextIndex >= 0) {
          activeIndex = nextIndex

          syncActive()

          if (root.dataset.selectionFollowsFocus === 'true') commitOption(activeIndex)
        }
      }
    })

    options.forEach((option, index) => {
      option.addEventListener('click', () => {
        activeIndex = index

        syncActive()

        commitOption(index)
      })
    })

    listBoxResyncs.set(
      root,
      bindListBoxProxy(
        root,
        select,
        list,
        () => createId('ui-list-box-label'),
        () => {
          if (!options.length) return

          syncSelected()

          activeIndex = Math.max(
            0,
            options.findIndex(option => option.getAttribute('aria-selected') === 'true')
          )

          syncActive()
        }
      )
    )

    select.addEventListener('change', syncSelected)

    syncSelected()

    syncActive()
  }
}

export const enhanceLumenForms = (scope: ParentNode = document): void => {
  initLumenFields(scope)

  initLumenForms(scope)
}

const installFormController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsFormsBound === 'true') return

  document.documentElement.dataset.uiElementsFormsBound = 'true'

  enhanceLumenForms(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenForms(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const getRichTextCommandValue = (control: HTMLElement): string | undefined => {
  if (control.dataset.uiEditorValue !== undefined) return control.dataset.uiEditorValue

  if (isNativeFormControl(control)) return control.value

  return undefined
}

const syncRichTextCommandStates = (root: HTMLElement): void => {
  if (root.dataset.uiEditorNativeState === 'false') return

  const commandDocument: RichTextCommandDocument = document

  for (const control of root.querySelectorAll<HTMLElement>(richTextEditorCommandSelector)) {
    const command = control.dataset.uiEditorCommand ?? ''
    const value = getRichTextCommandValue(control)
    let active = false

    if (isLumenRichTextToggleCommand(command)) {
      active = commandDocument.queryCommandState?.(command) ?? false

      control.setAttribute('aria-pressed', String(active))
    } else if (command === 'formatBlock' && value) {
      const currentValue = commandDocument.queryCommandValue?.(command).replaceAll(/[<>]/g, '').toLowerCase()

      active = currentValue === value.replaceAll(/[<>]/g, '').toLowerCase()
    }

    control.dataset.state = active ? 'on' : 'off'
  }
}

const dispatchRichTextChange = (root: HTMLElement): void => {
  const editable = root.querySelector<HTMLElement>(richTextEditorContentSelector)

  if (!editable) return

  const detail: LumenRichTextChangeDetail = {
    html: editable.innerHTML,
    text: editable.textContent
  }

  root.dispatchEvent(
    new CustomEvent<LumenRichTextChangeDetail>('ui:editor-change', {
      bubbles: true,
      detail
    })
  )
}

const executeRichTextCommand = (root: HTMLElement, command: string, value?: string): boolean => {
  if (!command) return false

  const commandDocument: RichTextCommandDocument = document

  const executed = executeLumenRichTextCommand(root, { command, ...(value === undefined ? {} : { value }) }, () => {
    if (typeof commandDocument.execCommand !== 'function') return false

    return value === undefined
      ? commandDocument.execCommand(command)
      : commandDocument.execCommand(command, false, value)
  })

  const detail: LumenRichTextCommandDetail = {
    command,
    executed,
    ...(value === undefined ? {} : { value })
  }

  root.dispatchEvent(
    new CustomEvent<LumenRichTextCommandDetail>('ui:editor-command', {
      bubbles: true,
      detail
    })
  )

  syncRichTextCommandStates(root)

  dispatchRichTextChange(root)

  return executed
}

const initRichTextEditors = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, richTextEditorSelector)
  const roots = getScopedElements<HTMLElement>(scope, richTextEditorSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) {
    roots.unshift(closestRoot)
  }

  for (const root of roots) {
    if (root.dataset.uiEditorBound === 'true') continue

    root.dataset.uiEditorBound = 'true'

    for (const control of root.querySelectorAll<HTMLElement>(richTextEditorCommandSelector)) {
      control.dataset.uiEditorCommandBound = 'true'

      const execute = () => {
        executeRichTextCommand(root, control.dataset.uiEditorCommand ?? '', getRichTextCommandValue(control))
      }

      if (control instanceof HTMLSelectElement) control.addEventListener('change', execute)
      else control.addEventListener('click', execute)
    }

    root.addEventListener('keydown', event => {
      if (!(event.target instanceof HTMLElement) || !event.target.closest(richTextEditorContentSelector)) return

      const command = getLumenRichTextShortcut(event)

      if (!command) return

      event.preventDefault()

      executeRichTextCommand(root, command)
    })

    root.addEventListener('input', event => {
      if (!(event.target instanceof HTMLElement) || !event.target.closest(richTextEditorContentSelector)) return

      syncRichTextCommandStates(root)

      dispatchRichTextChange(root)
    })

    root.addEventListener('keyup', () => {
      syncRichTextCommandStates(root)
    })

    root.addEventListener('mouseup', () => {
      syncRichTextCommandStates(root)
    })

    syncRichTextCommandStates(root)
  }
}

export const enhanceLumenRichTextEditors = (scope: ParentNode = document): void => {
  initRichTextEditors(scope)
}

const installRichTextEditorController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsRichTextEditorsBound === 'true') return

  document.documentElement.dataset.uiElementsRichTextEditorsBound = 'true'

  enhanceLumenRichTextEditors(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenRichTextEditors(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const getScheduleTransferValue = (event: HTMLElement): string => event.id || event.textContent.trim()
const activeScheduleEvents = new WeakMap<HTMLElement, HTMLElement>()

const initSchedules = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, scheduleSelector)
  const roots = getScopedElements<HTMLElement>(scope, scheduleSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) {
    roots.unshift(closestRoot)
  }

  for (const root of roots) {
    root.dataset.uiScheduleBound = 'true'

    for (const scheduleEvent of root.querySelectorAll<HTMLElement>(scheduleEventSelector)) {
      if (scheduleEvent.dataset.uiScheduleEventBound === 'true') continue

      scheduleEvent.dataset.uiScheduleEventBound = 'true'

      scheduleEvent.draggable = scheduleEvent.draggable || scheduleEvent.dataset.uiDraggable === 'true'

      scheduleEvent.addEventListener('dragstart', event => {
        event.dataTransfer?.setData('text/plain', getScheduleTransferValue(scheduleEvent))

        activeScheduleEvents.set(root, scheduleEvent)

        root.dataset.uiDragging = 'true'
      })

      scheduleEvent.addEventListener('dragend', () => {
        activeScheduleEvents.delete(root)

        delete root.dataset.uiDragging
      })
    }

    for (const slot of root.querySelectorAll<HTMLElement>(scheduleSlotSelector)) {
      if (slot.dataset.uiScheduleSlotBound === 'true') continue

      slot.dataset.uiScheduleSlotBound = 'true'

      slot.addEventListener('dragover', event => {
        event.preventDefault()

        slot.dataset.state = 'drag-over'
      })

      slot.addEventListener('dragleave', () => {
        delete slot.dataset.state
      })

      slot.addEventListener('drop', event => {
        event.preventDefault()

        delete slot.dataset.state

        const draggedId = event.dataTransfer?.getData('text/plain')
        const dragged = activeScheduleEvents.get(root)

        if (!(dragged instanceof HTMLElement) || dragged.closest('lumen-schedule, [data-ui-schedule]') !== root) return

        slot.append(dragged)

        root.dispatchEvent(
          new CustomEvent('ui:schedule-change', {
            bubbles: true,
            detail: {
              ...(draggedId ? { eventId: draggedId } : {}),
              ...(slot.dataset.uiScheduleSlot ? { slot: slot.dataset.uiScheduleSlot } : {})
            }
          })
        )
      })
    }
  }
}

export const enhanceLumenSchedules = (scope: ParentNode = document): void => {
  initSchedules(scope)
}

const installScheduleController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsSchedulesBound === 'true') return

  document.documentElement.dataset.uiElementsSchedulesBound = 'true'

  enhanceLumenSchedules(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenSchedules(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

/* cspell:ignore valuenow */

const parseResizableNumberList = (value: string | undefined, count: number, fallback: number): number[] => {
  const values = (value ?? '')
    .split(',')
    .map(item => Number.parseFloat(item.trim()))
    .filter(Number.isFinite)

  return Array.from({ length: count }, (_, index) => values[index] ?? values[0] ?? fallback)
}

const normalizeResizableSizes = (sizes: number[], count: number): number[] => {
  const fallbackSize = 100 / Math.max(1, count)

  const usableSizes = Array.from({ length: count }, (_, index) => {
    const size = sizes[index] ?? fallbackSize

    return Number.isFinite(size) && size > 0 ? size : fallbackSize
  })

  const total = usableSizes.reduce((sum, size) => sum + size, 0)

  if (total <= 0) return Array.from({ length: count }, () => fallbackSize)

  return usableSizes.map(size => (size / total) * 100)
}

const getResizablePanes = (root: HTMLElement): HTMLElement[] =>
  [...root.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      !child.hasAttribute('data-ui-resizable-handle') &&
      !child.hasAttribute('data-ui-resizable-handle-template')
  )

const applyResizableSizes = (
  panes: HTMLElement[],
  handles: HTMLElement[],
  sizes: number[],
  minSizes: number[],
  maxSizes: number[]
): void => {
  for (const [index, pane] of panes.entries()) {
    pane.dataset.uiResizablePanel = ''

    pane.style.setProperty('--ui-resizable-size', `${sizes[index] ?? 0}%`)
  }

  for (const handle of handles) {
    const index = Number.parseInt(handle.dataset.index ?? '0', 10)

    handle.setAttribute('aria-valuemin', String(Math.round(minSizes[index] ?? 0)))

    handle.setAttribute('aria-valuemax', String(Math.round(maxSizes[index] ?? 100)))

    handle.setAttribute('aria-valuenow', String(Math.round(sizes[index] ?? 0)))
  }
}

const resizeResizablePair = (
  sizes: number[],
  minSizes: number[],
  maxSizes: number[],
  index: number,
  nextSize: number
): void => {
  const nextIndex = index + 1
  const total = (sizes[index] ?? 0) + (sizes[nextIndex] ?? 0)

  const min = Math.max(minSizes[index] ?? 0, total - (maxSizes[nextIndex] ?? 100))

  const max = Math.min(maxSizes[index] ?? 100, total - (minSizes[nextIndex] ?? 0))

  const paneSize = Math.min(max, Math.max(min, nextSize))

  sizes[index] = paneSize

  sizes[nextIndex] = total - paneSize
}

const createResizableHandle = (
  root: HTMLElement,
  index: number,
  separatorOrientation: 'horizontal' | 'vertical'
): HTMLButtonElement => {
  const template = root.querySelector<HTMLTemplateElement>(`:scope > ${resizableHandleTemplateSelector}`)

  const handleFromTemplate = template?.content
    .querySelector<HTMLButtonElement>(resizableHandleSelector)
    ?.cloneNode(true)

  const handle = handleFromTemplate instanceof HTMLButtonElement ? handleFromTemplate : document.createElement('button')

  handle.type = 'button'

  handle.className = 'ui-resizable__handle'

  handle.dataset.uiResizableHandle = ''

  handle.dataset.index = String(index)

  handle.tabIndex = 0

  handle.setAttribute('aria-label', `Resize panel ${index + 1}`)

  handle.setAttribute('role', 'separator')

  handle.setAttribute('aria-orientation', separatorOrientation)

  return handle
}

const shouldIgnoreKeydown = (event: KeyboardEvent): boolean =>
  event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey

const initResizableGroups = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, resizableSelector)
  const roots = getScopedElements<HTMLElement>(scope, resizableSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) {
    roots.unshift(closestRoot)
  }

  for (const root of roots) {
    if (root.dataset.uiBound === 'true') continue

    if (root.getAttribute('direction') === 'vertical') {
      root.dataset.orientation = 'vertical'
    }

    const panes = getResizablePanes(root)

    if (panes.length < 2) continue

    root.dataset.uiBound = 'true'

    root.dataset.uiResizableEnhanced = 'true'

    root.classList.toggle('ui-resizable--vertical', root.dataset.orientation === 'vertical')

    const direction = root.dataset.orientation === 'vertical' ? 'vertical' : 'horizontal'

    const separatorOrientation = direction === 'horizontal' ? 'vertical' : 'horizontal'

    const axis = direction === 'horizontal' ? 'clientX' : 'clientY'
    const sizeProperty = direction === 'horizontal' ? 'width' : 'height'

    const minSizes = parseResizableNumberList(root.dataset.uiResizableMinSize, panes.length, 12)

    const maxSizes = parseResizableNumberList(root.dataset.uiResizableMaxSize, panes.length, 88)

    const initialSizes = normalizeResizableSizes(
      parseResizableNumberList(root.dataset.uiResizableDefaultSizes, panes.length, 100 / panes.length),
      panes.length
    )

    let sizes = [...initialSizes]
    const handles: HTMLElement[] = []

    for (const [index, pane] of panes.entries()) {
      pane.dataset.uiResizablePanel = ''

      if (index >= panes.length - 1) continue

      const existingHandle =
        pane.nextElementSibling instanceof HTMLElement && pane.nextElementSibling.matches(resizableHandleSelector)
          ? (pane.nextElementSibling as HTMLButtonElement)
          : null

      const handle = existingHandle ?? createResizableHandle(root, index, separatorOrientation)

      if (!existingHandle) {
        pane.after(handle)
      }

      handles.push(handle)

      let startPosition = 0
      let startSize = 0
      let containerSize = 1

      const applySizes = (): void => {
        applyResizableSizes(panes, handles, sizes, minSizes, maxSizes)
      }

      const resizePair = (nextSize: number): void => {
        resizeResizablePair(sizes, minSizes, maxSizes, index, nextSize)

        applySizes()
      }

      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0) return

        event.preventDefault()

        startPosition = event[axis]

        startSize = sizes[index] ?? 0

        containerSize = Math.max(1, root.getBoundingClientRect()[sizeProperty])

        root.dataset.resizing = 'true'

        handle.dataset.active = 'true'

        handle.setPointerCapture(event.pointerId)
      })

      handle.addEventListener('pointermove', event => {
        if (handle.dataset.active !== 'true') return

        const delta = ((event[axis] - startPosition) / containerSize) * 100
        const multiplier =
          direction === 'horizontal' && getLumenDirectionalKey(handle, 'ArrowRight') === 'ArrowLeft' ? -1 : 1

        resizePair(startSize + delta * multiplier)
      })

      const finishResize = (event: PointerEvent): void => {
        if (handle.dataset.active !== 'true') return

        delete handle.dataset.active

        delete root.dataset.resizing

        if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId)
      }

      handle.addEventListener('pointerup', finishResize)

      handle.addEventListener('pointercancel', finishResize)

      handle.addEventListener('lostpointercapture', finishResize)

      handle.addEventListener('dblclick', () => {
        if (root.dataset.uiResizableReset !== 'true') return

        sizes = [...initialSizes]

        applySizes()
      })

      handle.addEventListener('keydown', event => {
        if (shouldIgnoreKeydown(event)) return

        const step = event.shiftKey ? 10 : 2

        const keyDeltas: Record<string, number> =
          direction === 'horizontal' ? { ArrowLeft: -step, ArrowRight: step } : { ArrowDown: step, ArrowUp: -step }

        if (event.key === 'Home') {
          event.preventDefault()

          resizePair(minSizes[index] ?? 0)

          return
        }

        if (event.key === 'End') {
          event.preventDefault()

          resizePair(maxSizes[index] ?? 100)

          return
        }

        const delta = keyDeltas[getLumenDirectionalKey(handle, event.key)]

        if (delta === undefined) return

        event.preventDefault()

        resizePair((sizes[index] ?? 0) + delta)
      })
    }

    applyResizableSizes(panes, handles, sizes, minSizes, maxSizes)
  }
}

export const enhanceLumenResizable = (scope: ParentNode = document): void => {
  initResizableGroups(scope)
}

const installResizableController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsResizableBound === 'true') return

  document.documentElement.dataset.uiElementsResizableBound = 'true'

  enhanceLumenResizable(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenResizable(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const getLoopedIndex = (
  key: string,
  currentIndex: number,
  itemCount: number,
  forwardKeys: readonly string[]
): number => {
  const lastIndex = itemCount - 1

  if (key === 'Home') return 0

  if (key === 'End') return lastIndex

  if (forwardKeys.includes(key)) return (currentIndex + 1) % itemCount

  return (currentIndex - 1 + itemCount) % itemCount
}

const syncDateRangePicker = (root: HTMLElement): void => {
  const inputs = [...root.querySelectorAll<HTMLInputElement>(dateRangePickerInputSelector)]

  const start = inputs[0]
  const end = inputs.at(-1)

  if (!start || !end || start === end) return

  const datePickers = root.querySelectorAll<HTMLElement>(datePickerSelector)

  datePickers[0]?.setAttribute('data-range-part', 'start')

  datePickers[datePickers.length - 1]?.setAttribute('data-range-part', 'end')

  if (start.value) {
    end.min = start.value
  } else {
    end.removeAttribute('min')
  }

  if (end.value) {
    start.max = end.value
  } else {
    start.removeAttribute('max')
  }

  if (start.value && end.value && end.value < start.value) {
    end.value = start.value

    end.dispatchEvent(new Event('change', { bubbles: true }))
  }

  let rangeState = 'empty'

  if (start.value && end.value) {
    rangeState = 'complete'
  } else if (start.value) {
    rangeState = 'selecting-end'
  }

  root.dataset.rangeState = rangeState
}

const initDateRangePickers = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, dateRangePickerSelector)
  const roots = getScopedElements<HTMLElement>(scope, dateRangePickerSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) {
    roots.unshift(closestRoot)
  }

  for (const root of roots) {
    for (const input of root.querySelectorAll<HTMLInputElement>(dateRangePickerInputSelector)) {
      if (input.dataset.uiDateRangeInputBound === 'true') continue

      input.dataset.uiDateRangeInputBound = 'true'

      input.addEventListener('change', () => {
        syncDateRangePicker(root)
      })
    }

    syncDateRangePicker(root)
  }
}

export const enhanceLumenDateRangePickers = (scope: ParentNode = document): void => {
  initDateRangePickers(scope)
}

const installDateRangePickerController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsDateRangePickersBound === 'true') return

  document.documentElement.dataset.uiElementsDateRangePickersBound = 'true'

  enhanceLumenDateRangePickers(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenDateRangePickers(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const defaultInputOtpLength = 6
const defaultInputOtpPattern = '[0-9]*'
const normalizeInputOtpLength = (value: string | null | undefined): number =>
  Math.max(1, Number.parseInt(value ?? '', 10) || defaultInputOtpLength)

const getInputOtpLength = (root: HTMLElement): number =>
  normalizeInputOtpLength(
    root.getAttribute('length') ?? root.getAttribute('maxlength') ?? root.dataset.uiInputOtpLength
  )

const sanitizeInputOtpValue = (input: HTMLInputElement, value: string, length: number): string => {
  const numericOnly = input.inputMode === 'numeric' || input.getAttribute('pattern') === defaultInputOtpPattern

  const normalized = numericOnly ? value.replaceAll(/\D/g, '') : value.replaceAll(/\s/g, '')

  return normalized.slice(0, length)
}

const createInputOtpSegment = (index: number): HTMLButtonElement => {
  const segment = document.createElement('button')
  const char = document.createElement('span')

  segment.ariaHidden = 'true'

  segment.className = 'ui-input-otp__segment'

  segment.dataset.index = String(index)

  segment.dataset.uiInputOtpSegment = ''

  segment.tabIndex = -1

  segment.type = 'button'

  char.dataset.uiInputOtpChar = ''

  char.textContent = '\u00a0'

  segment.append(char)

  return segment
}

const copyInputOtpAttribute = (root: HTMLElement, input: HTMLInputElement, name: string): void => {
  if (!root.hasAttribute(name) || input.hasAttribute(name)) return

  input.setAttribute(name, root.getAttribute(name) ?? '')
}

const ensureInputOtpNativeInput = (root: HTMLElement, length: number): HTMLInputElement => {
  let input = root.querySelector<HTMLInputElement>(inputOtpNativeSelector)
  const created = !input

  if (!input) {
    input = document.createElement('input')

    root.prepend(input)
  }

  input.classList.add('ui-input-otp', 'ui-input-otp__native')

  input.dataset.uiInputOtpNative = ''

  if (!input.hasAttribute('autocomplete')) {
    input.setAttribute('autocomplete', root.getAttribute('autocomplete') ?? 'one-time-code')
  }

  if (!input.hasAttribute('inputmode')) {
    input.setAttribute('inputmode', root.getAttribute('inputmode') ?? 'numeric')
  }

  if (!input.hasAttribute('maxlength')) {
    input.setAttribute('maxlength', root.getAttribute('maxlength') ?? root.getAttribute('length') ?? String(length))
  }

  if (!input.hasAttribute('pattern')) {
    input.setAttribute('pattern', root.getAttribute('pattern') ?? defaultInputOtpPattern)
  }

  if (!input.hasAttribute('type')) {
    input.setAttribute('type', 'text')
  }

  for (const name of ['aria-describedby', 'aria-label', 'name', 'placeholder']) {
    copyInputOtpAttribute(root, input, name)
  }

  input.disabled = root.hasAttribute('disabled') || input.disabled

  input.required = root.hasAttribute('required') || input.required

  if (root.hasAttribute('aria-invalid') && !input.hasAttribute('aria-invalid')) {
    input.setAttribute('aria-invalid', root.getAttribute('aria-invalid') ?? 'true')
  }

  if (created && root.hasAttribute('value')) {
    input.value = root.getAttribute('value') ?? ''
  }

  return input
}

const ensureInputOtpSegmentsRoot = (root: HTMLElement): HTMLElement => {
  let segmentsRoot = root.querySelector<HTMLElement>(inputOtpSegmentsSelector)

  if (!segmentsRoot) {
    segmentsRoot = document.createElement('div')

    root.append(segmentsRoot)
  }

  segmentsRoot.classList.add('ui-input-otp__segments')

  segmentsRoot.dataset.uiInputOtpSegments = ''

  return segmentsRoot
}

const ensureInputOtpSegments = (segmentsRoot: HTMLElement, length: number): HTMLButtonElement[] => {
  const segments = [...segmentsRoot.querySelectorAll<HTMLButtonElement>(inputOtpSegmentSelector)]

  for (let index = segments.length; index < length; index += 1) {
    const segment = createInputOtpSegment(index)

    segmentsRoot.append(segment)

    segments.push(segment)
  }

  for (const segment of segments.splice(length)) {
    segment.remove()
  }

  for (const [index, segment] of segments.entries()) {
    segment.classList.add('ui-input-otp__segment')

    segment.dataset.index = String(index)

    segment.dataset.uiInputOtpSegment = ''

    segment.setAttribute('aria-hidden', 'true')

    segment.tabIndex = -1

    segment.type = 'button'

    if (!segment.querySelector('[data-ui-input-otp-char]')) {
      const char = document.createElement('span')

      char.dataset.uiInputOtpChar = ''

      segment.append(char)
    }
  }

  return segments
}

const syncInputOtpSegments = (
  root: HTMLElement,
  input: HTMLInputElement,
  segments: HTMLButtonElement[],
  length: number
): void => {
  const value = sanitizeInputOtpValue(input, input.value, length)

  if (input.value !== value) {
    input.value = value
  }

  const activeIndex = Math.min(length - 1, Math.max(0, input.selectionStart ?? value.length))

  root.dataset.disabled = input.disabled ? 'true' : 'false'

  root.dataset.invalid = input.getAttribute('aria-invalid') === 'true' ? 'true' : 'false'

  for (const [index, segment] of segments.entries()) {
    const char = segment.querySelector<HTMLElement>('[data-ui-input-otp-char]')

    segment.disabled = input.disabled

    segment.dataset.active = String(document.activeElement === input && index === activeIndex)

    if (char) {
      char.textContent = value[index] ?? '\u00a0'
    }
  }
}

const initInputOtpFields = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, inputOtpSelector)
  const roots = getScopedElements<HTMLElement>(scope, inputOtpSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) {
    roots.unshift(closestRoot)
  }

  for (const root of roots) {
    if (root.dataset.uiBound === 'true' || isOwnedByAnotherAdapter(root)) continue

    const length = getInputOtpLength(root)
    const input = ensureInputOtpNativeInput(root, length)
    const segmentsRoot = ensureInputOtpSegmentsRoot(root)
    const segments = ensureInputOtpSegments(segmentsRoot, length)

    root.dataset.uiBound = 'true'

    root.dataset.uiInputOtpLength = String(length)

    input.dataset.uiEnhanced = 'true'

    segmentsRoot.hidden = false

    const syncSegments = (): void => {
      syncInputOtpSegments(root, input, segments, length)
    }

    const setSelection = (index: number): void => {
      const position = Math.min(input.value.length, Math.max(0, index))

      input.focus({ preventScroll: true })

      input.setSelectionRange(position, position)

      syncSegments()
    }

    const setValue = (value: string): void => {
      input.value = sanitizeInputOtpValue(input, value, length)

      input.setSelectionRange(input.value.length, input.value.length)

      input.dispatchEvent(new Event('input', { bubbles: true }))

      input.dispatchEvent(new Event('change', { bubbles: true }))

      syncSegments()
    }

    syncSegments()

    input.addEventListener('input', syncSegments)

    input.addEventListener('change', syncSegments)

    input.addEventListener('focus', syncSegments)

    input.addEventListener('blur', syncSegments)

    input.addEventListener('click', syncSegments)

    input.addEventListener('keyup', syncSegments)

    input.addEventListener('keydown', event => {
      if (shouldIgnoreKeydown(event)) return

      if (event.key === 'ArrowLeft') {
        event.preventDefault()

        setSelection((input.selectionStart ?? input.value.length) - 1)

        return
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault()

        setSelection((input.selectionStart ?? input.value.length) + 1)

        return
      }

      if (event.key === 'Home') {
        event.preventDefault()

        setSelection(0)

        return
      }

      if (event.key === 'End') {
        event.preventDefault()

        setSelection(input.value.length)
      }
    })

    input.addEventListener('paste', event => {
      const pasted = event.clipboardData?.getData('text') ?? ''

      if (!pasted) return

      event.preventDefault()

      setValue(pasted)
    })

    input.form?.addEventListener('reset', () => {
      globalThis.setTimeout(syncSegments)
    })

    for (const [index, segment] of segments.entries()) {
      segment.addEventListener('click', () => {
        setSelection(index)
      })
    }
  }
}

export const enhanceLumenInputOTPs = (scope: ParentNode = document): void => {
  initInputOtpFields(scope)
}

const installInputOtpController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsInputOtpBound === 'true') return

  document.documentElement.dataset.uiElementsInputOtpBound = 'true'

  enhanceLumenInputOTPs(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenInputOTPs(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const createCalendarDate = (year: number, month: number, day: number): Date => {
  const date = new Date(0)

  date.setUTCFullYear(year, month, day)

  return date
}

const parseCalendarMonth = (value: string | null | undefined): Date | null =>
  value ? parseCalendarDate(`${value}-01`) : null
const formatCalendarDate = (date: Date): string => date.toISOString().split('T')[0] ?? ''
const formatCalendarMonth = (date: Date): string => formatCalendarDate(date).slice(0, -3)

const addCalendarDays = (date: Date, days: number): Date =>
  createCalendarDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)

const getCalendarDaysInMonth = (date: Date): number =>
  createCalendarDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 0).getUTCDate()

const addCalendarMonths = (date: Date, months: number): Date => {
  const target = createCalendarDate(date.getUTCFullYear(), date.getUTCMonth() + months, 1)

  return createCalendarDate(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    Math.min(date.getUTCDate(), getCalendarDaysInMonth(target))
  )
}

const compareCalendarDates = (date: Date, other: Date | null): number =>
  other ? Math.sign(date.getTime() - other.getTime()) : 0

const getCalendarLocale = (root: HTMLElement): string =>
  resolveLumenLocale(
    root.getAttribute('locale') || root.dataset.locale || root.closest('[lang]')?.getAttribute('lang') || undefined
  )
const getCalendarMin = (root: HTMLElement): Date | null =>
  parseCalendarDate(root.getAttribute('min') ?? root.dataset.uiCalendarMin ?? '0001-01-01')
const getCalendarMax = (root: HTMLElement): Date | null =>
  parseCalendarDate(root.getAttribute('max') ?? root.dataset.uiCalendarMax ?? '9999-12-31')
const isCalendarDisabled = (root: HTMLElement): boolean =>
  root.hasAttribute('disabled') ||
  root.dataset.disabled === 'true' ||
  !isLumenDateBoundsValid(
    root.getAttribute('min') ?? root.dataset.uiCalendarMin,
    root.getAttribute('max') ?? root.dataset.uiCalendarMax
  )
const isCalendarReadOnly = (root: HTMLElement): boolean =>
  root.hasAttribute('readonly') || root.dataset.readonly === 'true'

const getCalendarToday = (): Date => {
  const today = new Date()

  return createCalendarDate(today.getFullYear(), today.getMonth(), today.getDate())
}

const getCalendarGridStart = (month: Date): Date => addCalendarDays(month, -((month.getUTCDay() + 6) % 7))

const isCalendarDateDisabled = (root: HTMLElement, date: Date, min: Date | null, max: Date | null): boolean =>
  isCalendarDisabled(root) || compareCalendarDates(date, min) < 0 || compareCalendarDates(date, max) > 0

const clampCalendarDate = (date: Date, min: Date | null, max: Date | null): Date => {
  if (min && compareCalendarDates(date, min) < 0) return min

  if (max && compareCalendarDates(date, max) > 0) return max

  return date
}

const getCalendarFocusDate = (
  root: HTMLElement,
  month: Date,
  min: Date | null,
  max: Date | null,
  requestedDate?: Date | null
): Date => {
  const selectedDate = parseCalendarDate(root.dataset.uiCalendarValue)
  const today = getCalendarToday()
  const candidates = [requestedDate, selectedDate, today, month]

  for (const candidate of candidates) {
    if (
      candidate &&
      formatCalendarMonth(candidate) === formatCalendarMonth(month) &&
      !isCalendarDateDisabled(root, candidate, min, max)
    ) {
      return candidate
    }
  }

  for (let index = 0; index < getCalendarDaysInMonth(month); index += 1) {
    const date = addCalendarDays(month, index)

    if (!isCalendarDateDisabled(root, date, min, max)) return date
  }

  return month
}

const ensureCalendarStructure = (root: HTMLElement): void => {
  root.id ||= createId('ui-calendar')

  const labelId = `${root.id}-label`

  const selectedDate = parseCalendarDate(root.getAttribute('value') ?? root.dataset.uiCalendarValue)

  const monthDate =
    parseCalendarMonth(root.getAttribute('month') ?? root.dataset.uiCalendarMonth) ??
    (selectedDate ? createCalendarDate(selectedDate.getUTCFullYear(), selectedDate.getUTCMonth(), 1) : null) ??
    createCalendarDate(getCalendarToday().getUTCFullYear(), getCalendarToday().getUTCMonth(), 1)

  let input = root.querySelector<HTMLInputElement>(calendarInputSelector)

  root.dataset.uiCalendarInitialMonth ??= formatCalendarMonth(monthDate)

  root.dataset.uiCalendarMonth ||= formatCalendarMonth(monthDate)

  root.dataset.uiCalendarValue = selectedDate ? formatCalendarDate(selectedDate) : ''

  if (!input) {
    input = document.createElement('input')

    input.type = 'hidden'

    input.dataset.uiCalendarInput = ''

    root.prepend(input)
  }

  input.disabled = isCalendarDisabled(root)

  input.value = root.dataset.uiCalendarValue

  input.defaultValue = input.value

  if (root.hasAttribute('name') && !input.name) {
    input.name = root.getAttribute('name') ?? ''
  }

  if (!root.querySelector('[data-ui-calendar-prev]')) {
    const header = document.createElement('div')
    const previous = document.createElement('button')
    const label = document.createElement('strong')
    const next = document.createElement('button')

    header.className = 'ui-calendar__header'

    previous.type = 'button'

    previous.className = 'ui-calendar__nav'

    previous.dataset.uiCalendarPrev = ''

    previous.setAttribute('aria-label', 'Previous month')

    previous.innerHTML = `<span aria-hidden="true" class="ui-icon">${renderLumenIconDataSvg(ChevronLeft)}</span>`

    label.className = 'ui-calendar__label'

    label.dataset.uiCalendarLabel = ''

    label.id = labelId

    next.type = 'button'

    next.className = 'ui-calendar__nav'

    next.dataset.uiCalendarNext = ''

    next.setAttribute('aria-label', 'Next month')

    next.innerHTML = `<span aria-hidden="true" class="ui-icon">${renderLumenIconDataSvg(ChevronRight)}</span>`

    header.append(previous, label, next)

    input.after(header)
  }

  const label = root.querySelector<HTMLElement>(calendarLabelSelector)

  if (label) {
    label.id ||= labelId
  }

  if (!root.querySelector(calendarGridSelector)) {
    const table = document.createElement('table')

    table.className = 'ui-calendar__grid'

    table.dataset.uiCalendarGrid = ''

    table.role = 'grid'

    table.setAttribute('aria-labelledby', label?.id ?? labelId)

    root.append(table)
  }
}

const syncCalendarNavigation = (root: HTMLElement, month: Date, min: Date | null, max: Date | null): void => {
  const previous = root.querySelector<HTMLButtonElement>('[data-ui-calendar-prev]')

  const next = root.querySelector<HTMLButtonElement>('[data-ui-calendar-next]')
  const disabled = isCalendarDisabled(root)
  const previousMonthLastDay = addCalendarDays(month, -1)
  const nextMonthFirstDay = addCalendarMonths(month, 1)

  if (previous) previous.disabled = disabled || compareCalendarDates(previousMonthLastDay, min) < 0

  if (next) next.disabled = disabled || compareCalendarDates(nextMonthFirstDay, max) > 0
}

const renderCalendar = (root: HTMLElement, requestedFocusDate?: Date | null, shouldFocus = false): void => {
  const label = root.querySelector<HTMLElement>(calendarLabelSelector)
  const grid = root.querySelector<HTMLElement>(calendarGridSelector)

  if (!label || !grid) return

  const locale = getCalendarLocale(root)
  const labels = resolveLumenDateLabels(locale)
  const input = root.querySelector<HTMLInputElement>('[data-ui-calendar-input]')

  if (input) input.disabled = isCalendarDisabled(root)

  root.setAttribute('aria-disabled', String(isCalendarDisabled(root)))

  grid.setAttribute('aria-readonly', String(isCalendarReadOnly(root)))

  root
    .querySelector('[data-ui-calendar-prev]')
    ?.setAttribute('aria-label', root.dataset.previousMonthLabel || labels.previousMonth)

  root
    .querySelector('[data-ui-calendar-next]')
    ?.setAttribute('aria-label', root.dataset.nextMonthLabel || labels.nextMonth)

  const min = getCalendarMin(root)
  const max = getCalendarMax(root)
  const selectedDate = parseCalendarDate(root.dataset.uiCalendarValue)
  const todayIso = formatCalendarDate(getCalendarToday())

  const month =
    parseCalendarMonth(root.dataset.uiCalendarMonth) ??
    (selectedDate ? createCalendarDate(selectedDate.getUTCFullYear(), selectedDate.getUTCMonth(), 1) : null) ??
    getCalendarToday()

  const visibleMonth = createCalendarDate(month.getUTCFullYear(), month.getUTCMonth(), 1)

  const focusDate = getCalendarFocusDate(root, visibleMonth, min, max, requestedFocusDate)

  const focusIso = formatCalendarDate(focusDate)
  const selectedIso = selectedDate ? formatCalendarDate(selectedDate) : ''

  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric'
  }).format(visibleMonth)

  const dayLabel = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    weekday: 'long',
    year: 'numeric'
  })

  const weekdayLabel = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    weekday: 'short'
  })

  const header = document.createElement('thead')
  const headerRow = document.createElement('tr')
  const body = document.createElement('tbody')
  const firstCell = getCalendarGridStart(visibleMonth)

  root.dataset.uiCalendarMonth = formatCalendarMonth(visibleMonth)

  label.textContent = monthLabel

  syncCalendarNavigation(root, visibleMonth, min, max)

  headerRow.role = 'row'

  for (let index = 0; index < 7; index += 1) {
    const cell = document.createElement('th')

    cell.scope = 'col'

    cell.role = 'columnheader'

    cell.textContent = weekdayLabel.format(createCalendarDate(2026, 0, 5 + index))

    headerRow.append(cell)
  }

  header.append(headerRow)

  for (let rowIndex = 0; rowIndex < 6; rowIndex += 1) {
    const row = document.createElement('tr')

    row.role = 'row'

    for (let columnIndex = 0; columnIndex < 7; columnIndex += 1) {
      const date = addCalendarDays(firstCell, rowIndex * 7 + columnIndex)
      const dateIso = formatCalendarDate(date)
      const cell = document.createElement('td')
      const unavailable = isCalendarDateDisabled(root, date, min, max)

      cell.role = 'gridcell'

      cell.tabIndex = !unavailable && dateIso === focusIso ? 0 : -1

      cell.textContent = String(date.getUTCDate())

      cell.dataset.date = dateIso

      cell.dataset.uiCalendarDay = ''

      cell.setAttribute('aria-label', dayLabel.format(date))

      cell.setAttribute('aria-selected', String(selectedIso === dateIso))

      if (unavailable) cell.setAttribute('aria-disabled', 'true')

      if (formatCalendarMonth(date) !== formatCalendarMonth(visibleMonth)) cell.dataset.outside = 'true'

      if (dateIso === todayIso) cell.dataset.today = 'true'

      if (selectedIso === dateIso) cell.dataset.selected = 'true'

      row.append(cell)
    }

    body.append(row)
  }

  grid.replaceChildren(header, body)

  if (shouldFocus && !isCalendarDisabled(root)) {
    root.querySelector<HTMLElement>(`${calendarDaySelector}[data-date="${focusIso}"]`)?.focus({ preventScroll: true })
  }
}

const selectCalendarDate = (root: HTMLElement, date: Date): void => {
  const input = root.querySelector<HTMLInputElement>(calendarInputSelector)

  if (!input || isCalendarDisabled(root) || isCalendarReadOnly(root)) return

  const min = getCalendarMin(root)
  const max = getCalendarMax(root)
  const nextDate = date

  if (isCalendarDateDisabled(root, nextDate, min, max)) return

  input.value = formatCalendarDate(nextDate)

  root.dataset.uiCalendarValue = input.value

  root.dataset.uiCalendarMonth = formatCalendarMonth(nextDate)

  renderCalendar(root, nextDate, true)

  input.dispatchEvent(new Event('input', { bubbles: true }))

  input.dispatchEvent(new Event('change', { bubbles: true }))
}

const focusCalendarDate = (root: HTMLElement, date: Date): void => {
  const min = getCalendarMin(root)
  const max = getCalendarMax(root)
  const nextDate = clampCalendarDate(date, min, max)

  root.dataset.uiCalendarMonth = formatCalendarMonth(nextDate)

  renderCalendar(root, nextDate, true)
}

const moveCalendarFocus = (root: HTMLElement, currentDate: Date, key: string): void => {
  const column = (currentDate.getUTCDay() + 6) % 7

  const keyOffsets: Record<string, number> = {
    ArrowDown: 7,
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    End: 6 - column,
    Home: -column
  }

  if (key === 'PageDown' || key === 'PageUp') {
    focusCalendarDate(root, addCalendarMonths(currentDate, key === 'PageDown' ? 1 : -1))

    return
  }

  const offset = keyOffsets[getLumenDirectionalKey(root, key)]

  if (offset !== undefined) {
    focusCalendarDate(root, addCalendarDays(currentDate, offset))
  }
}

const initCalendars = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, calendarSelector)
  const roots = getScopedElements<HTMLElement>(scope, calendarSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) {
    roots.unshift(closestRoot)
  }

  for (const root of roots) {
    if (root.dataset.uiBound === 'true' || isOwnedByAnotherAdapter(root)) continue

    ensureCalendarStructure(root)

    const input = root.querySelector<HTMLInputElement>(calendarInputSelector)

    if (!input) continue

    let resetValue = input.value

    root.dataset.uiBound = 'true'

    renderCalendar(root)

    // Safari does not focus pressed buttons; keep focus inside popover-hosted calendars.
    bindLumenCalendarPointerFocus(root)

    root.querySelector<HTMLButtonElement>('[data-ui-calendar-prev]')?.addEventListener('click', () => {
      const month = parseCalendarMonth(root.dataset.uiCalendarMonth)

      if (!month || isCalendarDisabled(root)) return

      const nextMonth = addCalendarMonths(month, -1)

      if (compareCalendarDates(addCalendarDays(month, -1), getCalendarMin(root)) < 0) return

      root.dataset.uiCalendarMonth = formatCalendarMonth(nextMonth)

      renderCalendar(root, nextMonth, true)
    })

    root.querySelector<HTMLButtonElement>('[data-ui-calendar-next]')?.addEventListener('click', () => {
      const month = parseCalendarMonth(root.dataset.uiCalendarMonth)

      if (!month || isCalendarDisabled(root)) return

      const nextMonth = addCalendarMonths(month, 1)

      if (compareCalendarDates(nextMonth, getCalendarMax(root)) > 0) return

      root.dataset.uiCalendarMonth = formatCalendarMonth(nextMonth)

      renderCalendar(root, nextMonth, true)
    })

    root.addEventListener('click', event => {
      const target = event.target

      if (!(target instanceof Element)) return

      const cell = target.closest<HTMLElement>(calendarDaySelector)

      if (!cell || !root.contains(cell) || cell.getAttribute('aria-disabled') === 'true') return

      const date = parseCalendarDate(cell.dataset.date)

      if (date) selectCalendarDate(root, date)
    })

    root.addEventListener('keydown', event => {
      if (shouldIgnoreKeydown(event)) return

      const target = event.target

      if (!(target instanceof HTMLElement) || !target.hasAttribute('data-ui-calendar-day')) return

      const date = parseCalendarDate(target.dataset.date)

      if (!date || isCalendarDisabled(root)) return

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()

        selectCalendarDate(root, date)

        return
      }

      if (
        event.key !== 'ArrowDown' &&
        event.key !== 'ArrowLeft' &&
        event.key !== 'ArrowRight' &&
        event.key !== 'ArrowUp' &&
        event.key !== 'End' &&
        event.key !== 'Home' &&
        event.key !== 'PageDown' &&
        event.key !== 'PageUp'
      ) {
        return
      }

      event.preventDefault()

      moveCalendarFocus(root, date, event.key)
    })

    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.attributeName === 'value') {
          root.dataset.uiCalendarValue = parseCalendarDate(root.getAttribute('value'))
            ? (root.getAttribute('value') ?? '')
            : ''

          input.value = root.dataset.uiCalendarValue

          input.defaultValue = input.value

          resetValue = input.value
        }

        if (mutation.attributeName === 'month') {
          root.dataset.uiCalendarMonth = root.getAttribute('month') ?? root.dataset.uiCalendarInitialMonth ?? ''
        }
      }

      const activeElement = root.ownerDocument.activeElement

      const focusedDay =
        activeElement && root.contains(activeElement)
          ? parseCalendarDate(activeElement.getAttribute('data-date'))
          : null

      renderCalendar(root, focusedDay, focusedDay !== null)
    })

    observer.observe(root, {
      attributes: true,
      attributeFilter: [
        'disabled',
        'readonly',
        'min',
        'max',
        'value',
        'month',
        'locale',
        'lang',
        'data-disabled',
        'data-readonly',
        'data-locale',
        'data-ui-calendar-min',
        'data-ui-calendar-max',
        'data-previous-month-label',
        'data-next-month-label'
      ]
    })

    input.form?.addEventListener('reset', event => {
      globalThis.setTimeout(() => {
        if (event.defaultPrevented || !root.isConnected) return

        root.dataset.uiCalendarValue = resetValue

        input.value = resetValue

        root.dataset.uiCalendarMonth = root.dataset.uiCalendarInitialMonth ?? root.dataset.uiCalendarMonth

        renderCalendar(root)
      })
    })
  }
}

export const enhanceLumenCalendars = (scope: ParentNode = document): void => {
  initCalendars(scope)
}

const installCalendarController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsCalendarsBound === 'true') return

  document.documentElement.dataset.uiElementsCalendarsBound = 'true'

  enhanceLumenCalendars(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenCalendars(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const initDatePickers = (scope: ParentNode): void => {
  const closestRoot = getClosestScopedElement(scope, datePickerSelector)
  const roots = getScopedElements<HTMLElement>(scope, datePickerSelector)

  if (closestRoot instanceof HTMLElement && !roots.includes(closestRoot)) roots.unshift(closestRoot)

  for (const root of roots) {
    if (root.dataset.uiBound === 'true' || isOwnedByAnotherAdapter(root)) continue

    const native = root.querySelector<HTMLInputElement>(datePickerNativeSelector)
    const control = root.querySelector<HTMLElement>(datePickerControlSelector)
    const trigger = root.querySelector<HTMLButtonElement>(datePickerTriggerSelector)
    const valueEl = root.querySelector<HTMLElement>(datePickerValueSelector)
    const popover = root.querySelector<HTMLElement>(datePickerPopoverSelector)
    const calendar = root.querySelector<HTMLElement>(calendarSelector)

    if (!native || !control || !trigger || !popover) continue

    root.dataset.uiBound = 'true'

    native.dataset.uiEnhanced = 'true'

    native.setAttribute('aria-hidden', 'true')

    native.tabIndex = -1

    control.hidden = false

    trigger.type = 'button'

    trigger.setAttribute('aria-haspopup', 'dialog')

    popover.id ||= createId('ui-date-picker-popover')

    popover.role = 'dialog'

    trigger.setAttribute('aria-controls', popover.id)

    if (root.hasAttribute('disabled')) native.disabled = true

    if (root.hasAttribute('readonly')) native.readOnly = true

    if (native.id) {
      const controlId = native.id

      native.id = `${controlId}-native`

      trigger.id = controlId
    }

    for (const attribute of ['aria-label', 'aria-labelledby', 'aria-describedby']) {
      const value = native.getAttribute(attribute)

      if (value) trigger.setAttribute(attribute, value)
    }

    const isUnavailable = (): boolean =>
      native.disabled || native.readOnly || root.hasAttribute('disabled') || root.hasAttribute('readonly')

    let outsideController: AbortController | undefined
    let invalidAttempted = false
    let disconnectPanel: (() => void) | undefined

    const closePopover = (restoreFocus = false): void => {
      outsideController?.abort()

      outsideController = undefined

      disconnectPanel?.()

      disconnectPanel = undefined

      popover.hidden = true

      popover.dataset.state = 'closed'

      trigger.setAttribute('aria-expanded', 'false')

      if (restoreFocus && !native.disabled) trigger.focus({ preventScroll: true })
    }

    const syncState = (): void => {
      const locale = getCalendarLocale(root)
      const labels = resolveLumenDateLabels(locale)
      const selected = parseCalendarDate(native.value)

      if (valueEl)
        valueEl.textContent = selected
          ? new Intl.DateTimeFormat(locale, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              timeZone: 'UTC'
            }).format(selected)
          : native.placeholder || labels.chooseDate

      root.dataset.placeholder = String(!selected)

      trigger.disabled = native.disabled

      trigger.setAttribute('aria-disabled', String(native.disabled || native.readOnly))

      trigger.setAttribute('aria-required', String(native.required))

      popover.setAttribute('aria-label', root.dataset.chooseDateLabel || labels.chooseDate)

      if (native.validity.valid) invalidAttempted = false

      const invalid = native.getAttribute('aria-invalid') ?? (invalidAttempted ? 'true' : null)

      if (invalid === null) trigger.removeAttribute('aria-invalid')
      else trigger.setAttribute('aria-invalid', invalid)

      for (const attribute of ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-errormessage']) {
        const value = native.getAttribute(attribute)

        if (value === null) trigger.removeAttribute(attribute)
        else trigger.setAttribute(attribute, value)
      }
    }

    const openPopover = (): void => {
      if (isUnavailable() || !isLumenDateBoundsValid(native.min || undefined, native.max || undefined)) return

      if (calendar) {
        initCalendars(root)

        calendar.dataset.locale = getCalendarLocale(root)

        calendar.dataset.uiCalendarValue = native.value

        if (native.value) calendar.dataset.uiCalendarMonth = native.value.slice(0, 7)

        if (native.min) calendar.dataset.uiCalendarMin = native.min
        else delete calendar.dataset.uiCalendarMin

        if (native.max) calendar.dataset.uiCalendarMax = native.max
        else delete calendar.dataset.uiCalendarMax

        renderCalendar(calendar)
      }

      popover.hidden = false

      popover.dataset.state = 'open'

      trigger.setAttribute('aria-expanded', 'true')

      disconnectPanel?.()

      disconnectPanel = connectLumenFloatingPanel(popover, trigger, {
        onDismiss: () => {
          closePopover()
        }
      })

      outsideController?.abort()

      outsideController = new AbortController()

      document.addEventListener(
        'click',
        event => {
          if (event.target instanceof Node && !root.contains(event.target)) closePopover()
        },
        { signal: outsideController.signal }
      )

      const focusTarget =
        calendar?.querySelector<HTMLElement>('[data-ui-calendar-day][tabindex="0"]') ??
        calendar?.querySelector<HTMLButtonElement>('button:not(:disabled)')

      focusTarget?.focus({ preventScroll: true })
    }

    closePopover()

    syncState()

    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.target === root && mutation.attributeName === 'disabled')
          native.disabled = root.hasAttribute('disabled')

        if (mutation.target === root && mutation.attributeName === 'readonly')
          native.readOnly = root.hasAttribute('readonly')
      }

      if (mutations.some(mutation => !mutation.attributeName?.startsWith('aria-'))) closePopover()

      syncState()
    })

    observer.observe(native, {
      attributes: true,
      attributeFilter: [
        'disabled',
        'readonly',
        'required',
        'value',
        'min',
        'max',
        'placeholder',
        'aria-invalid',
        'aria-errormessage',
        'aria-describedby',
        'aria-label',
        'aria-labelledby'
      ]
    })

    observer.observe(root, {
      attributes: true,
      attributeFilter: ['disabled', 'readonly', 'locale', 'lang', 'data-locale', 'data-choose-date-label']
    })

    trigger.addEventListener('click', () => {
      if (popover.hidden) openPopover()
      else closePopover()
    })

    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return

      event.preventDefault()

      openPopover()
    })

    root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing) return

      if (event.key !== 'Escape' || popover.hidden) return

      event.preventDefault()

      event.stopPropagation()

      closePopover(true)
    })

    popover.addEventListener('change', event => {
      const target = event.target

      if (!(target instanceof HTMLInputElement) || !target.hasAttribute('data-ui-calendar-input') || isUnavailable())
        return

      if (
        !parseCalendarDate(target.value) ||
        !isLumenDateBoundsValid(native.min || undefined, native.max || undefined) ||
        (native.min && target.value < native.min) ||
        (native.max && target.value > native.max)
      )
        return

      native.value = target.value

      syncState()

      native.dispatchEvent(new Event('input', { bubbles: true }))

      native.dispatchEvent(new Event('change', { bubbles: true }))

      closePopover(true)
    })

    native.addEventListener('change', () => {
      closePopover()

      syncState()
    })

    native.addEventListener('invalid', event => {
      event.preventDefault()

      invalidAttempted = true

      syncState()

      trigger.focus()
    })

    native.form?.addEventListener('reset', event => {
      globalThis.setTimeout(() => {
        if (event.defaultPrevented || !root.isConnected) return

        invalidAttempted = false

        syncState()

        closePopover()
      })
    })
  }
}

export const enhanceLumenDatePickers = (scope: ParentNode = document): void => {
  initDatePickers(scope)
}

const installDatePickerController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsDatePickersBound === 'true') return

  document.documentElement.dataset.uiElementsDatePickersBound = 'true'

  enhanceLumenDatePickers(document)

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenDatePickers(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const closeContextMenu = (menu: HTMLElement): void => {
  if (menu.dataset.state !== 'open') return

  menu.dataset.state = 'closed'

  menu.hidden = true
}

const closeOpenContextMenus = (except?: HTMLElement): void => {
  if (!hasDocument()) return

  for (const menu of document.querySelectorAll<HTMLElement>(`${contextMenuSelector}[data-state="open"]`)) {
    if (menu !== except) {
      closeContextMenu(menu)
    }
  }
}

const openContextMenuAt = (menu: HTMLElement, x: number, y: number): void => {
  closeOpenContextMenus(menu)

  menu.hidden = false

  menu.style.position = 'fixed'

  menu.style.zIndex = '60'

  menu.dataset.state = 'open'

  const rect = menu.getBoundingClientRect()
  const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))
  const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))

  menu.style.left = `${left}px`

  menu.style.top = `${top}px`

  getFocusable(menu)[0]?.focus()
}

const contextMenuTriggers = new WeakMap<HTMLElement, HTMLElement>()

const getScopeActiveElement = (node: Element): Element | null => {
  const root = node.getRootNode()

  if (root instanceof Document || root instanceof ShadowRoot) return root.activeElement

  return node.ownerDocument.activeElement
}

const shouldRestorePanelFocus = (panel: HTMLElement): boolean => {
  let reference: Element | null = panel

  while (reference) {
    const activeElement = getScopeActiveElement(reference)

    if (activeElement) {
      return (
        panel.contains(activeElement) ||
        activeElement === panel.ownerDocument.body ||
        (activeElement.matches('dialog[open]') && activeElement.contains(reference))
      )
    }

    const tree = reference.getRootNode()

    reference = tree instanceof ShadowRoot ? tree.host : null
  }

  return false
}

const initContextMenus = (scope: ParentNode): void => {
  for (const trigger of getScopedElements<HTMLElement>(scope, contextMenuTriggerSelector)) {
    if (trigger.dataset.uiContextMenuBound === 'true') continue

    const menuId = trigger.getAttribute('data-ui-context-menu-trigger')

    const menu = menuId && hasDocument() ? document.getElementById(menuId) : null

    if (!(menu instanceof HTMLElement)) continue

    trigger.dataset.uiContextMenuBound = 'true'

    menu.hidden = true

    menu.dataset.state = 'closed'

    trigger.addEventListener('contextmenu', event => {
      if (event.defaultPrevented || trigger.matches(':disabled, [aria-disabled="true"]')) return

      event.preventDefault()

      contextMenuTriggers.set(menu, trigger)

      openContextMenuAt(menu, event.clientX, event.clientY)
    })

    trigger.addEventListener('keydown', event => {
      if (shouldIgnoreKeydown(event) || trigger.matches(':disabled, [aria-disabled="true"]')) return

      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return

      event.preventDefault()

      const rect = trigger.getBoundingClientRect()

      contextMenuTriggers.set(menu, trigger)

      openContextMenuAt(menu, rect.left + 16, rect.top + 16)
    })

    if (menu.dataset.uiContextMenuMenuBound === 'true') continue

    menu.dataset.uiContextMenuMenuBound = 'true'

    menu.addEventListener('keydown', event => {
      if (shouldIgnoreKeydown(event)) return

      if (event.key === 'Escape') {
        event.preventDefault()

        closeContextMenu(menu)

        contextMenuTriggers.get(menu)?.focus({ preventScroll: true })

        return
      }

      if (!['ArrowDown', 'ArrowUp', 'End', 'Home'].includes(event.key)) return

      const items = getFocusable(menu)

      if (items.length === 0) return

      event.preventDefault()

      const currentIndex = items.findIndex(item => item === menu.ownerDocument.activeElement)

      const nextIndex =
        currentIndex < 0 && event.key === 'ArrowUp'
          ? items.length - 1
          : getLoopedIndex(event.key, currentIndex, items.length, ['ArrowDown'])

      items[nextIndex]?.focus()
    })

    menu.addEventListener('click', event => {
      const item = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="menuitem"]') : null

      if (event.defaultPrevented || item?.closest('[data-ui-context-menu]') !== menu) return

      if (item.matches(':disabled, [aria-disabled="true"]') || item.closest('[hidden], [inert]')) {
        event.preventDefault()

        return
      }

      const restoreFocus = shouldRestorePanelFocus(menu)

      closeContextMenu(menu)

      if (restoreFocus) contextMenuTriggers.get(menu)?.focus({ preventScroll: true })
    })
  }
}

export const enhanceLumenContextMenus = (scope: ParentNode = document): void => {
  initContextMenus(scope)
}

const installContextMenuController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsContextMenusBound === 'true') return

  document.documentElement.dataset.uiElementsContextMenusBound = 'true'

  enhanceLumenContextMenus(document)

  document.addEventListener('pointerdown', event => {
    const target = getOwnedTarget(event)

    if (!target) return

    for (const menu of document.querySelectorAll<HTMLElement>(`${contextMenuSelector}[data-state="open"]`)) {
      if (!menu.contains(target)) {
        closeContextMenu(menu)
      }
    }
  })

  document.addEventListener('keydown', event => {
    if (shouldIgnoreKeydown(event)) return

    if (event.key === 'Escape') {
      const target = getOwnedTarget(event)
      const menu =
        target instanceof Element ? target.closest<HTMLElement>(`${contextMenuSelector}[data-state="open"]`) : null

      if (!menu) return

      event.preventDefault()

      closeContextMenu(menu)
    }
  })

  if (typeof MutationObserver === 'undefined') return

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element || node instanceof DocumentFragment) {
          enhanceLumenContextMenus(node)
        }
      }
    }
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  })
}

const getDataTableRows = (table: HTMLTableElement): HTMLTableRowElement[] => getLumenDataTableRecordRows(table)

const getDataTableRowValue = (row: HTMLTableRowElement, index: number): string =>
  row.dataset.value || row.id || String(index)

const getElementByIdInRoot = (node: Node, id: string): HTMLElement | null => {
  const root = node.getRootNode()

  if (root instanceof Document || root instanceof ShadowRoot) {
    return root.getElementById(id)
  }

  return hasDocument() ? document.getElementById(id) : null
}

const getControlledPanel = (trigger: HTMLElement): HTMLElement | null => {
  const controls = trigger.getAttribute('aria-controls')

  if (controls) {
    return getElementByIdInRoot(trigger, controls)
  }

  return trigger.nextElementSibling instanceof HTMLElement ? trigger.nextElementSibling : null
}

const setDisclosureOpen = (trigger: HTMLElement, panel: HTMLElement, open: boolean): void => {
  trigger.setAttribute('aria-expanded', String(open))

  panel.hidden = !open

  panel.dataset.state = open ? 'open' : 'closed'
}

const isPrintableKey = (event: KeyboardEvent): boolean =>
  event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey

const escapeCssIdentifier = (value: string): string => {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value)
  }

  return value.replaceAll(/["#.:?[\\\]]/g, '\\$&')
}

const isToastPlacement = (placement: string | undefined): placement is ToastPlacement =>
  placement === 'top-left' ||
  placement === 'top-center' ||
  placement === 'top-right' ||
  placement === 'bottom-left' ||
  placement === 'bottom-center' ||
  placement === 'bottom-right'

const getToastPlacement = (placement: string | undefined): ToastPlacement =>
  isToastPlacement(placement) ? placement : 'bottom-right'

const getToastVariantClass = (variant: ToastVariant): string | false => {
  if (variant === 'success') return 'ui-toast--success'

  if (variant === 'warning') return 'ui-toast--warning'

  if (variant === 'destructive') return 'ui-toast--destructive'

  return false
}

const normalizeToastViewport = (viewport: HTMLElement, placement?: string): void => {
  viewport.classList.add('ui-tvp')

  viewport.dataset.uiToastViewport = ''

  viewport.dataset.placement = getToastPlacement(placement ?? viewport.dataset.placement)

  viewport.setAttribute('aria-live', viewport.getAttribute('aria-live') ?? 'off')

  viewport.setAttribute('aria-atomic', viewport.getAttribute('aria-atomic') ?? 'false')

  viewport.setAttribute('aria-label', viewport.getAttribute('aria-label') ?? 'Notifications')

  viewport.setAttribute('role', viewport.getAttribute('role') ?? 'region')
}

const getToastViewport = (placement: string | undefined): HTMLElement | null => {
  if (!hasDocument()) return null

  const resolvedPlacement = getToastPlacement(placement)
  const shouldUseAnyViewport = placement === undefined

  const existing =
    document.querySelector<HTMLElement>(`[data-ui-toast-viewport][data-placement="${resolvedPlacement}"]`) ??
    (shouldUseAnyViewport ? document.querySelector<HTMLElement>('[data-ui-toast-viewport]') : null)

  if (existing) {
    normalizeToastViewport(existing, existing.dataset.placement ?? resolvedPlacement)

    return existing
  }

  let tagName = 'div'

  if (typeof customElements !== 'undefined' && customElements.get('lumen-toast-viewport')) {
    tagName = 'lumen-toast-viewport'
  }

  const viewport = document.createElement(tagName)

  normalizeToastViewport(viewport, resolvedPlacement)

  document.body.append(viewport)

  return viewport
}

const clearToastTimer = (toast: HTMLElement): void => {
  const timer = toastTimers.get(toast)

  if (!timer) return

  if (timer.timer) {
    globalThis.clearTimeout(timer.timer)
  }

  timer.cleanup?.()

  toastTimers.delete(toast)
}

const dismissToastElement = (toast: HTMLElement): void => {
  if (toast.dataset.state === 'closed' && toastTimers.has(toast)) return

  clearToastTimer(toast)

  toast.dataset.state = 'closed'

  const timer = globalThis.setTimeout(() => {
    toastTimers.delete(toast)

    toast.remove()
  }, toastCloseDelay)

  toastTimers.set(toast, { timer })
}

const scheduleToastDismiss = (toast: HTMLElement, duration: number): void => {
  clearToastTimer(toast)

  if (!Number.isFinite(duration) || duration <= 0) return

  const timerState: {
    cleanup: (() => void) | undefined
    remaining: number
    startedAt: number
    timer: ReturnType<typeof globalThis.setTimeout> | undefined
  } = {
    cleanup: undefined,
    remaining: duration,
    startedAt: Date.now(),
    timer: undefined as ReturnType<typeof globalThis.setTimeout> | undefined
  }

  let hovered = false
  let paused = false

  const start = (): void => {
    paused = false

    timerState.startedAt = Date.now()

    timerState.timer = globalThis.setTimeout(() => {
      dismissToastElement(toast)
    }, timerState.remaining)
  }

  const pause = (): void => {
    if (paused) return

    paused = true

    if (timerState.timer) {
      globalThis.clearTimeout(timerState.timer)
    }

    timerState.remaining = Math.max(0, timerState.remaining - (Date.now() - timerState.startedAt))
  }

  const resume = (): void => {
    if (!paused || hovered || toast.contains(document.activeElement)) return

    start()
  }

  const enter = (): void => {
    hovered = true

    pause()
  }

  const leave = (): void => {
    hovered = false

    resume()
  }

  const blur = (event: FocusEvent): void => {
    if (event.relatedTarget instanceof Node && toast.contains(event.relatedTarget)) return

    resume()
  }

  timerState.cleanup = () => {
    toast.removeEventListener('mouseenter', enter)

    toast.removeEventListener('mouseleave', leave)

    toast.removeEventListener('focusin', pause)

    toast.removeEventListener('focusout', blur)
  }

  toast.addEventListener('mouseenter', enter)

  toast.addEventListener('mouseleave', leave)

  toast.addEventListener('focusin', pause)

  toast.addEventListener('focusout', blur)

  toastTimers.set(toast, timerState)

  start()
}

const getToastAnnouncementRole = (announcement: string): 'alert' | 'group' | 'status' => {
  if (announcement === 'off') return 'group'
  if (announcement === 'assertive') return 'alert'
  return 'status'
}

const setToastContent = (toast: HTMLElement, detail: ToastDetail): void => {
  const title = detail.title ?? toast.dataset.title ?? 'Notification'
  const description = detail.description ?? toast.dataset.description ?? ''
  const variant = detail.variant ?? toast.dataset.variant ?? 'default'
  const variantClass = getToastVariantClass(variant)
  const requestedAnnouncement = detail.announce ?? toast.dataset.announce
  const defaultAnnouncement = variant === 'destructive' ? 'assertive' : 'polite'
  const announcement =
    requestedAnnouncement === 'off' || requestedAnnouncement === 'polite' || requestedAnnouncement === 'assertive'
      ? requestedAnnouncement
      : defaultAnnouncement
  if (detail.announce !== undefined) toast.dataset.announce = announcement

  toast.className = variantClass ? `ui-toast ${variantClass}` : 'ui-toast'

  toast.dataset.uiToast = ''

  toast.dataset.variant = variant

  toast.dataset.title = title

  toast.dataset.description = description

  toast.setAttribute('variant', variant)

  toast.setAttribute('role', getToastAnnouncementRole(announcement))

  toast.setAttribute('aria-live', announcement)

  toast.replaceChildren()

  const body = document.createElement('div')
  const heading = document.createElement('strong')

  body.className = 'ui-toast__body'

  heading.textContent = title

  body.append(heading)

  if (description) {
    const text = document.createElement('p')

    text.textContent = description

    body.append(text)
  }

  toast.append(body)

  if (detail.action?.label) {
    const action = document.createElement('button')

    action.className = 'ui-button ui-button--secondary ui-button--sm ui-toast__action'

    action.type = 'button'

    action.textContent = detail.action.label

    action.addEventListener('click', event => {
      detail.action?.onClick?.(event, toast)

      toast.dispatchEvent(
        new CustomEvent(detail.action?.event ?? 'ui:toast-action', {
          bubbles: true,
          detail: { id: toast.id, value: detail.action?.value }
        })
      )

      dismissToastElement(toast)
    })

    toast.append(action)
  }

  const dismiss = document.createElement('button')

  dismiss.className = 'ui-toast__dismiss'

  dismiss.type = 'button'

  dismiss.setAttribute('aria-label', 'Dismiss notification')

  dismiss.textContent = 'Dismiss'

  dismiss.addEventListener('click', () => {
    dismissToastElement(toast)
  })

  toast.append(dismiss)
}

export const LumenToast: ToastApi = {
  create(detail) {
    const viewport = getToastViewport(detail.placement)

    if (!viewport) return detail.id ?? createId('ui-toast')

    const id = detail.id ?? createId('ui-toast')
    const duration = detail.duration ?? defaultToastDuration

    const max = detail.max ?? Number(viewport.dataset.uiToastMax ?? defaultToastMax)

    const existingToast = document.getElementById(id)

    if (existingToast instanceof HTMLElement && existingToast.hasAttribute('data-ui-toast')) {
      existingToast.dataset.state = 'open'

      setToastContent(existingToast, detail)

      viewport.append(existingToast)

      scheduleToastDismiss(existingToast, duration)

      return id
    }

    const tagName = typeof customElements !== 'undefined' && customElements.get('lumen-toast') ? 'lumen-toast' : 'aside'

    const toast = document.createElement(tagName)

    toast.id = id

    toast.dataset.state = 'open'

    toast.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing) return

      if (event.key !== 'Escape') return

      event.preventDefault()

      dismissToastElement(toast)
    })

    setToastContent(toast, detail)

    viewport.append(toast)

    scheduleToastDismiss(toast, duration)

    const toasts = [...viewport.querySelectorAll<HTMLElement>('[data-ui-toast]')]

    for (const staleToast of toasts.slice(0, Math.max(0, toasts.length - max))) {
      dismissToastElement(staleToast)
    }

    return id
  },
  dismiss(id) {
    if (!hasDocument()) return

    const selector = id ? `#${escapeCssIdentifier(id)}` : '[data-ui-toast]'

    for (const toast of document.querySelectorAll<HTMLElement>(selector)) {
      if (toast.hasAttribute('data-ui-toast')) {
        dismissToastElement(toast)
      }
    }
  },
  update(id, detail) {
    if (!hasDocument()) return

    const toast = document.getElementById(id)

    if (!(toast instanceof HTMLElement) || !toast.hasAttribute('data-ui-toast')) return

    setToastContent(toast, { ...detail, id })

    if (detail.duration !== undefined && toast.dataset.state !== 'closed') {
      scheduleToastDismiss(toast, detail.duration)
    }
  }
}

const installToastController = (): void => {
  if (!hasDocument() || document.documentElement.dataset.uiElementsToastsBound === 'true') return

  document.documentElement.dataset.uiElementsToastsBound = 'true'

  ;(globalThis as typeof globalThis & { LumenToast?: ToastApi }).LumenToast = LumenToast

  for (const viewport of document.querySelectorAll<HTMLElement>('[data-ui-toast-viewport]')) {
    normalizeToastViewport(viewport)
  }

  document.addEventListener('ui:toast', event => {
    LumenToast.create(event instanceof CustomEvent ? (event.detail as ToastDetail) : {})
  })

  document.addEventListener('ui:toast-update', event => {
    const detail = event instanceof CustomEvent ? (event.detail as ToastDetail) : {}

    if (detail.id) {
      LumenToast.update(detail.id, detail)
    }
  })

  document.addEventListener('ui:toast-dismiss', event => {
    const detail = event instanceof CustomEvent ? (event.detail as { id?: string }) : {}

    LumenToast.dismiss(detail.id)
  })
}

class LumenTextareaFormControlElement extends LumenScalarFormControlElement {
  static override nativeTagName = 'textarea' as const
}

class LumenNativeSelectFormControlElement extends LumenScalarFormControlElement {
  static override nativeTagName = 'select' as const
}

class LumenPasswordFieldBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    if (hasDocument()) enhanceLumenPasswordFields(this)
  }
}

class LumenListBoxBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    if (hasDocument()) enhanceLumenListBoxes(this)
  }
}

const isChartSeriesRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseChartSeriesCandidate = (candidate: unknown, seriesIndex: number): LumenChartSeries | undefined => {
  if (!isChartSeriesRecord(candidate) || !Array.isArray(candidate.data)) return undefined

  const points: unknown[] = Array.from(candidate.data)
  const data = points.flatMap(point => {
    if (!isChartSeriesRecord(point)) return []
    if (
      (typeof point.x !== 'string' && (typeof point.x !== 'number' || !Number.isFinite(point.x))) ||
      (point.y !== null && (typeof point.y !== 'number' || !Number.isFinite(point.y)))
    )
      return []

    const tone = lumenChartTones.find(value => value === point.tone)
    return [
      {
        ...(typeof point.id === 'string' ? { id: point.id } : {}),
        ...(typeof point.label === 'string' ? { label: point.label } : {}),
        ...(typeof point.size === 'number' && Number.isFinite(point.size) ? { size: point.size } : {}),
        ...(tone ? { tone } : {}),
        x: point.x,
        ...(typeof point.xLabel === 'string' ? { xLabel: point.xLabel } : {}),
        y: point.y
      }
    ]
  })
  const tone = lumenChartTones.find(value => value === candidate.tone)
  const dash =
    candidate.dash === 'solid' || candidate.dash === 'dashed' || candidate.dash === 'dotted'
      ? candidate.dash
      : undefined

  return {
    data,
    id: typeof candidate.id === 'string' ? candidate.id : `series-${seriesIndex + 1}`,
    label: typeof candidate.label === 'string' ? candidate.label : `Series ${seriesIndex + 1}`,
    ...(tone ? { tone } : {}),
    ...(dash ? { dash } : {})
  }
}

const parseChartSeries = (value: string | null): LumenChartSeries[] => {
  if (!value) return []

  try {
    const parsed: unknown = JSON.parse(value)

    if (!Array.isArray(parsed)) return []

    return parsed.flatMap((candidate: unknown, seriesIndex) => {
      const series = parseChartSeriesCandidate(candidate, seriesIndex)

      return series ? [series] : []
    })
  } catch {
    return []
  }
}

const parseComboChartSeries = (value: string | null): LumenComboSeries[] => {
  if (!value) return []

  try {
    const parsed: unknown = JSON.parse(value)

    if (!Array.isArray(parsed)) return []

    return parsed.flatMap((candidate: unknown, seriesIndex) => {
      const item = parseChartSeriesCandidate(candidate, seriesIndex)

      if (!item) return []

      const mark =
        typeof candidate === 'object' &&
        candidate !== null &&
        'mark' in candidate &&
        (candidate.mark === 'area' || candidate.mark === 'bar' || candidate.mark === 'line')
          ? candidate.mark
          : 'line'

      return { ...item, mark }
    })
  } catch {
    return []
  }
}

const chartBooleanAttribute = (element: HTMLElement, name: string, defaultValue: boolean): boolean => {
  if (!element.hasAttribute(name)) return defaultValue

  return element.getAttribute(name) !== 'false'
}

const chartPercentage = (percentage: number): string =>
  new Intl.NumberFormat(undefined, {
    maximumFractionDigits: percentage < 0.01 ? 1 : 0,
    style: 'percent'
  }).format(percentage)

const chartSummaryHtml = (
  element: HTMLElement,
  series: readonly LumenChartSeries[],
  labels: Readonly<LumenChartLabels>
): string => {
  const summary = element.getAttribute('summary') ?? formatLumenChartSummary(series, String, labels)

  return `<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(summary)}</p>`
}

const chartEmptyStateHtml = (element: HTMLElement, label: string): string =>
  [
    chartHeaderHtml(element),
    `<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(element.getAttribute('summary') ?? label)}</p>`,
    `<p class="ui-chart__empty" role="status">${escapeChartHtml(label)}</p>`,
    chartCaptionHtml(element)
  ].join('')

const chartDomainAttributes = (element: HTMLElement, minName = 'domain-min', maxName = 'domain-max') => {
  const min = chartNumberAttribute(element, minName)
  const max = chartNumberAttribute(element, maxName)

  return { ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }) }
}

abstract class LumenDataChartBehaviorElement extends LumenDatumChartElement {
  #categoryFormatter: ((category: number | string) => string) | undefined
  #series: readonly LumenChartSeries[] | undefined
  #valueFormatter: ((value: number) => string) | undefined

  get categoryFormatter(): (category: number | string) => string {
    return this.#categoryFormatter ?? String
  }

  set categoryFormatter(value: (category: number | string) => string) {
    this.#categoryFormatter = value

    this.renderChart()
  }

  protected get detailCategoryFormatter(): ((category: number | string) => string) | undefined {
    return this.#categoryFormatter
  }

  get series(): readonly LumenChartSeries[] {
    return this.#series ?? this.parseSeriesAttribute(this.getAttribute('series'))
  }

  set series(value: readonly LumenChartSeries[]) {
    this.#series = value

    this.renderChart()
  }

  get valueFormatter(): (value: number) => string {
    return this.#valueFormatter ?? String
  }

  set valueFormatter(value: (value: number) => string) {
    this.#valueFormatter = value

    this.renderChart()
  }

  /** Only a consumer formatter replaces the core's grouped, locale-aware value-axis ticks. */
  protected get customValueFormatter(): ((value: number) => string) | undefined {
    return this.#valueFormatter
  }

  override connectedCallback() {
    super.connectedCallback()

    this.renderChart()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    if (this.isConnected) this.renderChart()
  }

  protected parseSeriesAttribute(value: string | null): readonly LumenChartSeries[] {
    return parseChartSeries(value)
  }

  protected abstract override renderChart(): void
}

class LumenSparklineBehaviorElement extends LumenElement {
  #toneClass: string | undefined
  #values: readonly number[] | undefined

  get values(): readonly number[] {
    if (this.#values) return this.#values

    const source = this.getAttribute('values')

    if (!source) return []

    try {
      const parsed: unknown = JSON.parse(source)

      if (Array.isArray(parsed)) return parsed.filter((value): value is number => Number.isFinite(value))
    } catch {
      return source
        .split(',')
        .map(value => Number(value.trim()))
        .filter(Number.isFinite)
    }

    return []
  }

  set values(value: readonly number[]) {
    this.#values = value

    this.#renderSparkline()
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#renderSparkline()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    if (this.isConnected) this.#renderSparkline()
  }

  #renderSparkline() {
    const values = this.values

    if (values.length === 0) {
      const label = this.getAttribute('label') ?? 'No trend data available.'

      setAttributeIfChanged(this, 'aria-label', label)

      setAttributeIfChanged(this, 'role', 'img')

      this.innerHTML = `<span class="ui-sr-only">${escapeChartHtml(label)}</span>`

      return
    }

    const label = this.getAttribute('label') ?? 'Trend'
    const toneAttribute = this.getAttribute('tone')

    const tone = resolveLumenChartTone(
      toneAttribute && lumenChartTones.includes(toneAttribute as LumenChartTone)
        ? (toneAttribute as LumenChartTone)
        : undefined
    )

    const geometry = createLumenLineGeometry(
      values.map((value, index) => ({ x: index, y: value })),
      { height: 40, padding: 3, width: 120 }
    )

    const area = chartBooleanAttribute(this, 'area', false)
    const showEndpoint = chartBooleanAttribute(this, 'show-endpoint', true)
    const endpoint = geometry.points.at(-1)

    if (this.#toneClass) this.classList.remove(this.#toneClass)

    this.#toneClass = `ui-chart-tone--${tone}`

    this.classList.add(this.#toneClass)

    setAttributeIfChanged(this, 'aria-label', label)

    setAttributeIfChanged(this, 'role', 'img')

    this.innerHTML = `<svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 120 40">${area ? geometry.areaPaths.map(path => `<path class="ui-sparkline__area" d="${path}"></path>`).join('') : ''}<path class="ui-sparkline__line" d="${geometry.path}"></path></svg>${showEndpoint && endpoint ? `<span aria-hidden="true" class="ui-sparkline__endpoint" style="left:${(endpoint.xCoordinate / 120) * 100}%;top:${(endpoint.yCoordinate / 40) * 100}%"></span>` : ''}<span class="ui-sr-only">${escapeChartHtml(label)}</span>`
  }
}

class LumenBarChartBehaviorElement extends LumenDataChartBehaviorElement {
  protected renderChart() {
    const categories = getLumenChartCategories(this.series)
    const series = this.series.map(item => alignLumenChartSeries(item, categories))
    const chartLabels = chartLabelsFor(this)

    if (!hasLumenChartData(series)) {
      const emptyLabel = this.getAttribute('empty-label') ?? chartLabels.empty

      this.renderChartContent(chartEmptyStateHtml(this, emptyLabel))

      return
    }

    const orientation = this.getAttribute('orientation') === 'horizontal' ? 'horizontal' : 'vertical'

    const layout = this.getAttribute('layout') === 'stacked' ? 'stacked' : 'grouped'

    const categoryWidthValue = Number(this.getAttribute('category-width'))

    const categoryWidth = Number.isFinite(categoryWidthValue) && categoryWidthValue > 0 ? categoryWidthValue : undefined
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const geometry = createLumenBarGeometry(series, {
      axisFontSize: 22,
      ...resolveLumenChartSize({
        width: chartNumberAttribute(this, 'width'),
        height: chartNumberAttribute(this, 'height')
      }),
      categoryWidth: categoryWidth ?? 160,
      formatCategory: this.categoryFormatter,
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {}),
      layout,
      orientation
    })

    const { tickLabels, ticks } = geometry
    const margin = geometry.margin
    const labelBounds = { end: geometry.width, start: 0 }

    const categoryTicks = getLumenChartCategoryTicks(
      geometry.categories.map(category => String(category.label)),
      {
        bounds: labelBounds,
        end: geometry.width - margin.right,
        positions: geometry.categories.map(category => category.x),
        start: margin.left
      }
    )

    const compactCategoryTicks = getLumenChartCategoryTicks(
      geometry.categories.map(category => String(category.label)),
      {
        bounds: labelBounds,
        end: geometry.width - margin.right,
        fontSize: 22,
        positions: geometry.categories.map(category => category.x),
        start: margin.left
      }
    )

    // Value labels are culled at the larger compact label size so no width needs a second pass.
    const valueTicks = getLumenChartCategoryTicks([...tickLabels], {
      bounds: labelBounds,
      end: geometry.width - margin.right,
      fontSize: 22,
      positions: ticks.map(tick =>
        scaleLumenChartValue(tick, geometry.domain, margin.left, geometry.width - margin.right)
      ),
      start: margin.left
    })

    const grid = ticks
      .map(tick => {
        const x = scaleLumenChartValue(tick, geometry.domain, margin.left, geometry.width - margin.right)

        return `<line x1="${x}" x2="${x}" y1="${margin.top}" y2="${geometry.height - margin.bottom}"></line>`
      })
      .join('')

    const categoryLabels = geometry.categories
      .map(category => {
        const label =
          getLumenChartCategoryTicks([String(category.label)], { end: margin.left - 16, start: 0 })[0]?.label ?? ''

        return `<text dominant-baseline="middle" text-anchor="end" x="${category.x}" y="${category.y}">${escapeChartHtml(label)}</text>`
      })
      .join('')

    const valueLabels = valueTicks
      .map(
        tick =>
          `<text text-anchor="${tick.textAnchor}" x="${tick.position}" y="${geometry.height - 6}">${escapeChartHtml(tick.label)}</text>`
      )
      .join('')

    const axes =
      orientation === 'horizontal'
        ? `<g class="ui-chart__grid">${grid}</g><g class="ui-chart__axis-labels">${categoryLabels}${valueLabels}</g>`
        : chartAxesHtml(
            {
              categoryTicks,
              height: geometry.height,
              left: margin.left,
              right: geometry.width - margin.right,
              tickLabels,
              ticks,
              y: tick => scaleLumenChartValue(tick, geometry.domain, geometry.height - margin.bottom, margin.top)
            },
            20,
            compactCategoryTicks
          )

    const marks = geometry.marks
      .map(mark => {
        const label = getLumenChartCategoryLabel(series, mark.category, this.detailCategoryFormatter, 'detail')
        const title = `${label} · ${mark.seriesLabel}: ${this.valueFormatter(mark.value)}`
        const datum = series.find(item => item.id === mark.seriesId)?.data.find(item => item.x === mark.category)

        const attributes = this.datumAttributes(
          datum ? createLumenChartDatumActivation(mark.seriesId, datum) : null,
          title
        )

        const hit = attributes
          ? `<rect class="ui-chart__datum-hit"${attributes} x="${mark.x}" y="${mark.y - (orientation === 'vertical' && mark.height === 0 ? 6 : 0)}" width="${Math.max(12, mark.width)}" height="${Math.max(12, mark.height)}"></rect>`
          : ''

        return [
          `<rect data-ui-chart-motion-key="${escapeChartHtml(getLumenChartMotionKey(mark.seriesId, datum ?? { x: mark.category }))}" class="ui-chart-tone--${mark.tone}"${attributes} height="${mark.height}"`,
          ` rx="4" width="${mark.width}" x="${mark.x}" y="${mark.y}">`,
          `<title>${escapeChartHtml(title)}</title></rect>${hit}`
        ].join('')
      })
      .join('')

    const showLegend = chartBooleanAttribute(this, 'show-legend', series.length > 1)

    const showTable = chartBooleanAttribute(this, 'show-table', true)

    this.renderChartContent(
      `${chartHeaderHtml(this)}${chartSummaryHtml(this, series, chartLabels)}${showLegend ? chartLegendHtml(series, chartLabels) : ''}<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true" preserveAspectRatio="xMidYMid meet" style="--ui-chart-viewbox-width: ${geometry.width}" viewBox="0 0 ${geometry.width} ${geometry.height}">${axes}<g class="ui-bar-chart__marks">${marks}</g></svg></div>${showTable ? chartDataTableHtml(categories, series, this.detailCategoryFormatter, this.valueFormatter, chartLabels) : ''}${chartCaptionHtml(this)}`
    )
  }
}

class LumenLineChartBehaviorElement extends LumenDataChartBehaviorElement {
  #interaction: ReturnType<typeof createLumenChartInteractionController> | undefined

  override disconnectedCallback() {
    this.#interaction?.destroy()

    this.#interaction = undefined

    super.disconnectedCallback()
  }

  protected renderChart() {
    this.#interaction?.destroy()

    this.#interaction = undefined

    const chartLabels = chartLabelsFor(this)
    const xScaleAttribute = this.getAttribute('x-scale')
    const xScale = xScaleAttribute === 'linear' || xScaleAttribute === 'time' ? xScaleAttribute : 'categorical'
    const referenceValue = chartNumberAttribute(this, 'reference-value')
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const model = createLumenLineChartModel(this.series, {
      width: chartNumberAttribute(this, 'width'),
      height: chartNumberAttribute(this, 'height'),
      annotations: parseChartAnnotations(this.getAttribute('annotations')),
      xScale,
      domain: chartDomainAttributes(this),
      xDomain: chartDomainAttributes(this, 'x-min', 'x-max'),
      ...(referenceValue === undefined ? {} : { referenceValue }),
      ...(this.detailCategoryFormatter ? { formatCategory: this.detailCategoryFormatter } : {}),
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {})
    })

    const {
      categories,
      series,
      width,
      height,
      clip,
      paddingBottom,
      paddingLeft,
      paddingRight,
      paddingTop,
      domain,
      tickLabels,
      ticks,
      geometries,
      categoryTicks
    } = model
    const plotBottom = height - paddingBottom
    const plotRight = width - paddingRight
    const interactive = chartBooleanAttribute(this, 'interactive', false)

    this.dataset.uiChartSync = this.getAttribute('sync-group') ?? ''

    if (!hasLumenChartData(series)) {
      const emptyLabel = this.getAttribute('empty-label') ?? chartLabels.empty

      this.renderChartContent(chartEmptyStateHtml(this, emptyLabel))

      return
    }

    const axes = chartAxesHtml(
      {
        categoryTicks,
        height,
        left: paddingLeft,
        right: plotRight,
        tickLabels,
        ticks,
        y: tick => scaleLumenChartValue(tick, domain, plotBottom, paddingTop)
      },
      14
    )

    const area = chartBooleanAttribute(this, 'area', false)
    const markersAttribute = this.getAttribute('markers') ?? 'auto'
    const numericMarkerStep = Number(markersAttribute)
    let markerStep = 1

    if (markersAttribute === 'false' || markersAttribute === 'none') {
      markerStep = Number.POSITIVE_INFINITY
    } else if (Number.isFinite(numericMarkerStep) && numericMarkerStep > 0) {
      markerStep = Math.max(1, Math.round(numericMarkerStep))
    } else if (markersAttribute === 'auto') {
      markerStep = Math.max(1, Math.ceil(categories.length / 24))
    }

    const paths = geometries
      .map((geometry, index) => {
        const item = series[index]

        if (!item) return ''

        const tone = resolveLumenChartTone(item.tone, index)

        const areaPaths =
          area && geometry.areaPaths.length > 0
            ? `<path data-ui-chart-motion-key="${escapeChartHtml(JSON.stringify(['area', item.id]))}" class="ui-line-chart__area" d="${geometry.areaPaths.join(' ')}"></path>`
            : ''

        const points = Number.isFinite(markerStep)
          ? geometry.points
              .map((point, pointIndex) => {
                if (pointIndex % markerStep !== 0) return ''

                const label = getLumenChartCategoryLabel(series, point.x, this.detailCategoryFormatter, 'detail')
                const title = `${label} · ${item.label}: ${this.valueFormatter(point.y ?? 0)}`

                return [
                  `<circle data-ui-chart-motion-key="${escapeChartHtml(getLumenChartMotionKey(item.id, point))}" class="ui-line-chart__point" cx="${point.xCoordinate}"`,
                  ` cy="${point.yCoordinate}" r="3">`,
                  `<title>${escapeChartHtml(title)}</title></circle>`
                ].join('')
              })
              .join('')
          : ''

        const hits = geometry.points
          .map(point => {
            const context = `${getLumenChartCategoryLabel(series, point.x, this.detailCategoryFormatter, 'detail')} · ${item.label}: ${this.valueFormatter(point.y ?? 0)}`
            const attributes = this.datumAttributes(createLumenChartDatumActivation(item.id, point), context)

            return attributes
              ? `<circle class="ui-chart__datum-hit"${attributes} cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="10"></circle>`
              : ''
          })
          .join('')

        return [
          `<g data-ui-chart-series="${escapeChartHtml(item.id)}" class="ui-line-chart__series ui-chart-tone--${tone}">${areaPaths}`,
          `<path data-ui-chart-motion-key="${escapeChartHtml(JSON.stringify(['path', item.id]))}" class="ui-line-chart__line"${item.dash ? ` data-ui-chart-dash="${escapeChartHtml(item.dash)}"` : ''} d="${geometry.path}"></path>`,
          `${points}${hits}</g>`
        ].join('')
      })
      .join('')

    const referenceY =
      referenceValue === undefined ? undefined : scaleLumenChartValue(referenceValue, domain, plotBottom, paddingTop)

    const reference =
      referenceY === undefined
        ? ''
        : [
            `<line class="ui-chart__reference" x1="${paddingLeft}" x2="${plotRight}"`,
            ` y1="${referenceY}" y2="${referenceY}"></line>`
          ].join('')

    const showLegend = chartBooleanAttribute(this, 'show-legend', series.length > 1)

    const showTable = chartBooleanAttribute(this, 'show-table', true)

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, series, chartLabels),
        showLegend ? chartLegendHtml(series, chartLabels, interactive) : '',
        `<div ${interactive ? 'data-ui-chart-interaction-plot' : ''} class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true"`,
        ` preserveAspectRatio="xMidYMid meet" style="--ui-chart-viewbox-width: ${width}" viewBox="0 0 ${width} ${height}">`,
        axes,
        `<svg x="${clip.x}" y="${clip.y}" width="${clip.width}" height="${clip.height}" viewBox="${clip.x} ${clip.y} ${clip.width} ${clip.height}" overflow="hidden">${reference}${paths}</svg>${chartAnnotationHtml(model)}${interactive ? `<line class="ui-chart__crosshair" data-ui-chart-crosshair style="display:none" y1="${paddingTop}" y2="${plotBottom}"></line>` : ''}</svg></div>`,
        `<ul class="ui-sr-only">${model.annotationMarks.map(mark => `<li>${escapeChartHtml(mark.label)}: ${escapeChartHtml(mark.axis === 'x' ? this.categoryFormatter(mark.value) : this.valueFormatter(Number(mark.value)))}</li>`).join('')}</ul>`,
        interactive ? chartInspectionHtml(model, chartLabels, this.valueFormatter, this.detailCategoryFormatter) : '',
        showTable
          ? chartDataTableHtml(categories, series, this.detailCategoryFormatter, this.valueFormatter, chartLabels)
          : '',
        chartCaptionHtml(this)
      ].join('')
    )

    if (interactive) this.#interaction = createLumenChartInteractionController(this)
  }
}

class LumenPieChartBehaviorElement extends LumenDataChartBehaviorElement {
  protected renderChart() {
    const series = this.series[0]
    const chartLabels = chartLabelsFor(this)

    if (!series || !hasLumenPieData(series.data)) {
      this.renderChartContent(chartEmptyStateHtml(this, chartLabels.empty))

      return
    }

    const variant = this.getAttribute('variant') === 'pie' ? 'pie' : 'donut'
    const geometry = createLumenPieGeometry(series.data, { variant })

    const renderedSeries = {
      ...series,
      data: series.data.filter(datum => datum.y !== null && Number.isFinite(datum.y) && datum.y > 0)
    }

    const showLegend = chartBooleanAttribute(this, 'show-legend', true)
    const showTable = chartBooleanAttribute(this, 'show-table', true)

    const legendItems = geometry.slices
      .map(slice =>
        [
          `<li class="ui-chart-tone--${slice.tone}"><span aria-hidden="true"></span>`,
          `${escapeChartHtml(slice.label)}</li>`
        ].join('')
      )
      .join('')

    const legend = showLegend
      ? `<ul class="ui-chart__legend" aria-label="${escapeChartHtml(chartLabels.chartLegend)}">${legendItems}</ul>`
      : ''

    const slices = geometry.slices
      .map(slice => {
        const title = [
          `${slice.label}: ${this.valueFormatter(slice.value)}`,
          `(${chartPercentage(slice.percentage)})`
        ].join(' ')

        const datum = renderedSeries.data.find(item => item.x === slice.x)
        const attributes = this.datumAttributes(datum ? createLumenChartDatumActivation(series.id, datum) : null, title)

        return [
          `<path class="ui-chart-tone--${slice.tone}"${attributes} d="${slice.path}"`,
          ` fill-rule="evenodd"><title>${escapeChartHtml(title)}</title></path>`
        ].join('')
      })
      .join('')

    const centerLabel = this.getAttribute('center-label')
    const centerValue = this.getAttribute('center-value')

    const center =
      variant === 'donut' && (centerLabel || centerValue)
        ? `<div class="ui-pie-chart__center" aria-hidden="true">${centerValue ? `<strong>${escapeChartHtml(centerValue)}</strong>` : ''}${centerLabel ? `<span>${escapeChartHtml(centerLabel)}</span>` : ''}</div>`
        : ''

    const table = showTable ? this.#pieDataTable(geometry.slices, chartLabels) : ''

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, [renderedSeries], chartLabels),
        legend,
        '<div class="ui-chart__plot ui-pie-chart__plot">',
        '<svg aria-hidden="true" preserveAspectRatio="xMidYMid meet"',
        ` viewBox="0 0 ${geometry.size} ${geometry.size}">`,
        `<g class="ui-pie-chart__slices">${slices}</g></svg>${center}</div>`,
        table,
        chartCaptionHtml(this)
      ].join('')
    )
  }

  #pieDataTable(slices: readonly LumenPieGeometrySlice[], labels: Readonly<LumenChartLabels>): string {
    const rows = slices
      .map(slice =>
        [
          `<tr><th scope="row">${escapeChartHtml(slice.label)}</th>`,
          `<td>${escapeChartHtml(this.valueFormatter(slice.value))}</td>`,
          `<td>${escapeChartHtml(chartPercentage(slice.percentage))}</td></tr>`
        ].join('')
      )
      .join('')

    return [
      `<details class="ui-chart__data"><summary>${escapeChartHtml(labels.viewData)}</summary>`,
      `<div role="group" tabindex="0" aria-label="${escapeChartHtml(labels.chartData)}"><table><thead><tr><th scope="col">${escapeChartHtml(labels.category)}</th>`,
      `<th scope="col">${escapeChartHtml(labels.value)}</th><th scope="col">Share</th></tr></thead>`,
      `<tbody>${rows}</tbody></table></div></details>`
    ].join('')
  }
}

class LumenScatterChartBehaviorElement extends LumenDataChartBehaviorElement {
  private referenceItems: readonly LumenScatterReference[] = []

  get references(): readonly LumenScatterReference[] {
    return this.referenceItems.map(item => ({ ...item }))
  }

  set references(value: readonly LumenScatterReference[]) {
    this.referenceItems = value.map(item => ({ ...item }))

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    const plotId = createId('scatter-plot')
    const series = this.series
    const chartLabels = chartLabelsFor(this)
    const requestedScale = this.getAttribute('x-scale')
    const xScale = requestedScale === 'log' || requestedScale === 'time' ? requestedScale : 'linear'

    const geometry = createLumenScatterGeometry(series, {
      axisFontSize: 22,
      formatValue: this.valueFormatter,
      paddingRight: 24,
      paddingTop: 16,
      xScale,
      xDomain: chartDomainAttributes(this, 'x-min', 'x-max'),
      domain: chartDomainAttributes(this)
    })
    const { plot } = geometry

    const renderedSeries = series
      .map(item => ({
        ...item,
        data: geometry.points.filter(point => point.seriesId === item.id)
      }))
      .filter(item => item.data.length > 0)

    if (geometry.points.length === 0) {
      this.renderChartContent(chartEmptyStateHtml(this, chartLabels.empty))

      return
    }

    const marks = geometry.points
      .map(point => {
        const context = `${point.xLabel ?? this.categoryFormatter(point.x)} · ${point.seriesLabel}: ${point.label ?? this.valueFormatter(point.y ?? 0)}`
        const attributes = this.datumAttributes(createLumenChartDatumActivation(point.seriesId, point), context)

        if (
          point.xCoordinate < plot.left ||
          point.xCoordinate > plot.right ||
          point.yCoordinate < plot.top ||
          point.yCoordinate > plot.bottom
        )
          return ''

        return attributes
          ? `<circle class="ui-chart__datum-hit"${attributes} cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="${Math.max(10, point.radius)}"></circle>`
          : ''
      })
      .join('')

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, renderedSeries, chartLabels),
        chartBooleanAttribute(this, 'show-legend', series.length > 1) ? chartLegendHtml(series, chartLabels) : '',
        scatterPlotHtml(
          geometry,
          this.referenceItems,
          xScale,
          plotId,
          this.categoryFormatter,
          this.valueFormatter,
          chartLabels,
          marks
        ),
        chartBooleanAttribute(this, 'show-table', true)
          ? scatterDataTableHtml(geometry.points, this.categoryFormatter, this.valueFormatter, chartLabels)
          : '',
        chartCaptionHtml(this)
      ].join('')
    )
  }
}

class LumenScatterChartRegisteredElement extends LumenScatterChartBehaviorElement {
  static override config = { ...elementConfigs.ScatterChart, observedAttributes: observedAttributeNames }
}

class LumenComboChartBehaviorElement extends LumenDataChartBehaviorElement {
  protected renderChart() {
    const chartLabels = chartLabelsFor(this)

    const series = this.series.map(item => {
      const mark =
        'mark' in item && (item.mark === 'area' || item.mark === 'bar' || item.mark === 'line') ? item.mark : 'line'

      return { ...item, mark }
    })

    if (!hasLumenChartData(series)) {
      this.renderChartContent(chartEmptyStateHtml(this, chartLabels.empty))

      return
    }

    const { width, height } = resolveLumenChartSize(
      { width: chartNumberAttribute(this, 'width'), height: chartNumberAttribute(this, 'height') },
      { height: 320 }
    )
    const padding = 44
    const categories = getLumenChartCategories(series)

    const aligned = series.map(item => ({
      ...item,
      data: alignLumenChartSeries(item, categories).data
    }))

    const domain = getLumenChartAxisDomain(aligned.flatMap(item => item.data.map(datum => datum.y)))

    const bars = aligned.filter(item => item.mark === 'bar')
    const lines = aligned.filter(item => item.mark !== 'bar')
    const axisLocale = chartLocaleFor(this)
    const barGeometry = createLumenBarGeometry(bars.length > 0 ? bars : aligned, {
      domain,
      height,
      width,
      axisFontSize: 22,
      ...(this.customValueFormatter ? { formatValue: this.customValueFormatter } : {}),
      ...(axisLocale ? { locale: axisLocale } : {})
    })

    const categoryPositions = new Map(
      barGeometry.categories.map(category => [`${typeof category.category}:${String(category.category)}`, category.x])
    )

    const drawableWidth = width - padding * 2

    const alignComboLineDatum = (datum: LumenChartSeries['data'][number]) => {
      if (bars.length === 0) return datum

      return {
        ...datum,
        x: ((categoryPositions.get(`${typeof datum.x}:${String(datum.x)}`) ?? padding) - padding) / drawableWidth
      }
    }

    const lineGeometryOptions = {
      domain,
      height,
      padding,
      width,
      ...(bars.length === 0
        ? {
            paddingLeft: barGeometry.margin.left,
            paddingRight: barGeometry.margin.right,
            paddingTop: barGeometry.margin.top,
            paddingBottom: barGeometry.margin.bottom
          }
        : {
            paddingBottom: barGeometry.margin.bottom,
            paddingTop: barGeometry.margin.top,
            xDomain: { max: 1, min: 0 },
            xScale: 'linear' as const
          })
    }

    const margin = barGeometry.margin

    const formatCategory = this.categoryFormatter
    const ticks = getLumenChartTicks(domain)

    const tickLabels = formatLumenChartTicks(ticks, {
      formatValue: this.customValueFormatter,
      locale: chartLocaleFor(this)
    })

    const axes = chartAxesHtml(
      {
        categoryTicks: getLumenChartCategoryTicks(
          categories.map(category => getLumenChartCategoryLabel(series, category, formatCategory)),
          {
            bounds: { end: width, start: 0 },
            maximumFontSize: 22,
            start: margin.left,
            end: width - margin.right,
            ...(bars.length > 0 ? { positions: barGeometry.categories.map(category => category.x) } : {})
          }
        ),
        height,
        left: margin.left,
        right: width - margin.right,
        tickLabels,
        ticks,
        y: tick => scaleLumenChartValue(tick, domain, height - margin.bottom, margin.top)
      },
      12
    )

    const barMarks = barGeometry.marks
      .filter(mark => bars.some(item => item.id === mark.seriesId))
      .map(mark => {
        const datum = aligned.find(item => item.id === mark.seriesId)?.data.find(item => item.x === mark.category)
        const context = `${getLumenChartCategoryLabel(series, mark.category, this.detailCategoryFormatter, 'detail')} · ${mark.seriesLabel}: ${this.valueFormatter(mark.value)}`

        const attributes = this.datumAttributes(
          datum ? createLumenChartDatumActivation(mark.seriesId, datum) : null,
          context
        )

        return [
          attributes
            ? `<rect class="ui-chart__datum-hit"${attributes} x="${mark.x}" y="${mark.y - (mark.height === 0 ? 6 : 0)}" width="${Math.max(12, mark.width)}" height="${Math.max(12, mark.height)}"></rect>`
            : '',
          `<rect class="ui-chart-tone--${mark.tone}"${attributes} height="${mark.height}"`,
          ` rx="4" width="${mark.width}" x="${mark.x}" y="${mark.y}">`,
          `<title>${escapeChartHtml(mark.seriesLabel)}: `,
          `${escapeChartHtml(this.valueFormatter(mark.value))}</title></rect>`
        ].join('')
      })
      .join('')

    const lineMarks = lines
      .map((item, index) => {
        const geometry = createLumenLineGeometry(item.data.map(alignComboLineDatum), lineGeometryOptions)

        const tone = resolveLumenChartTone(item.tone, index + bars.length)

        const areas =
          item.mark === 'area'
            ? geometry.areaPaths.map(path => `<path class="ui-line-chart__area" d="${path}"></path>`).join('')
            : ''

        const points = geometry.points
          .map(point => {
            const datum = item.data.find(candidate => alignComboLineDatum(candidate).x === point.x)
            const context = `${datum ? getLumenChartCategoryLabel(series, datum.x, this.detailCategoryFormatter, 'detail') : point.x} · ${item.label}: ${this.valueFormatter(point.y ?? 0)}`
            const attributes = this.datumAttributes(
              datum ? createLumenChartDatumActivation(item.id, datum) : null,
              context
            )
            const hit = attributes
              ? `<circle class="ui-chart__datum-hit"${attributes} cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="10"></circle>`
              : ''

            return `<circle class="ui-line-chart__point" cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="3.5"></circle>${hit}`
          })
          .join('')

        return `<g class="ui-line-chart__series ui-chart-tone--${tone}">${areas}<path class="ui-line-chart__line"${item.dash ? ` data-ui-chart-dash="${escapeChartHtml(item.dash)}"` : ''} d="${geometry.path}"></path>${points}</g>`
      })
      .join('')

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, series, chartLabels),
        chartBooleanAttribute(this, 'show-legend', true) ? chartLegendHtml(series, chartLabels) : '',
        `<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true" style="--ui-chart-viewbox-width: ${width}" viewBox="0 0 ${width} ${height}">`,
        `${axes}<g class="ui-bar-chart__marks">${barMarks}</g>${lineMarks}</svg></div>`,
        chartBooleanAttribute(this, 'show-table', true)
          ? chartDataTableHtml(categories, series, this.categoryFormatter, this.valueFormatter, chartLabels)
          : '',
        chartCaptionHtml(this)
      ].join('')
    )
  }

  protected override parseSeriesAttribute(value: string | null): readonly LumenComboSeries[] {
    return parseComboChartSeries(value)
  }
}

abstract class LumenStructuredChartBehaviorElement extends LumenDatumChartElement {
  #connected = false
  #valueFormatter: ((value: number) => string) | undefined

  get valueFormatter(): (value: number) => string {
    return this.#valueFormatter ?? String
  }

  set valueFormatter(value: (value: number) => string) {
    this.#valueFormatter = value

    if (this.isConnected) this.renderChart()
  }

  /** Only a consumer formatter replaces the core's grouped, locale-aware value-axis ticks. */
  protected get customValueFormatter(): ((value: number) => string) | undefined {
    return this.#valueFormatter
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#connected = true

    this.renderChart()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    // Upgrade delivers initial attributes before connectedCallback, even when isConnected is true.
    if (this.#connected && this.isConnected) this.renderChart()
  }

  override disconnectedCallback() {
    this.#connected = false

    super.disconnectedCallback()
  }

  protected abstract override renderChart(): void
}

class LumenHeatmapBehaviorElement extends LumenStructuredChartBehaviorElement {
  protected renderChart() {
    const labels = chartLabelsFor(this)
    const colorScale = this.getAttribute('color-scale') === 'diverging' ? 'diverging' : 'sequential'
    const midpoint = Number(this.getAttribute('midpoint') ?? 0)
    const geometry = createLumenHeatmapModel(parseHeatmapData(this.getAttribute('data')), {
      colorScale,
      midpoint,
      domain: chartDomainAttributes(this)
    })
    const available = geometry.cells.filter(cell => cell.value !== null && Number.isFinite(cell.value))

    const axis =
      geometry.xTicks
        .map(
          tick =>
            `<text text-anchor="${tick.textAnchor}" x="${tick.position}" y="298">${escapeChartHtml(tick.label)}</text>`
        )
        .join('') +
      geometry.yTicks
        .map(
          tick =>
            `<text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="${tick.position}">${escapeChartHtml(tick.label)}</text>`
        )
        .join('')

    const cells = geometry.cells
      .map(cell => {
        const missing = cell.value === null || !Number.isFinite(cell.value)
        const color = getLumenHeatmapColor(cell.value, geometry.domain, colorScale, geometry.midpoint)
        const context = `${cell.xLabel ?? cell.x} · ${cell.yLabel ?? cell.y}: ${cell.label ?? (missing ? labels.notAvailable : this.valueFormatter(cell.value ?? 0))}`
        const attributes = this.datumAttributes(createLumenHeatmapDatumActivation(cell), context)

        return `<g><rect${attributes} height="${Math.max(0, cell.height - 2)}" width="${Math.max(0, cell.width - 2)}" x="${cell.xCoordinate + 1}" y="${cell.yCoordinate + 1}" style="fill:${color}"><title>${escapeChartHtml(cell.xLabel ?? cell.x)} · ${escapeChartHtml(cell.yLabel ?? cell.y)}: ${escapeChartHtml(missing ? labels.notAvailable : (cell.label ?? this.valueFormatter(cell.value ?? 0)))}</title></rect>${missing ? `<text class="ui-heatmap__missing" text-anchor="middle" dominant-baseline="middle" x="${cell.xCoordinate + cell.width / 2}" y="${cell.yCoordinate + cell.height / 2}">×</text>` : ''}</g>`
      })
      .join('')

    const summary = this.getAttribute('summary') ?? labels.formatHeatmapSummary(available.length)
    const empty =
      available.length === 0 ? `<p class="ui-chart__empty" role="status">${escapeChartHtml(labels.empty)}</p>` : ''
    const plot =
      geometry.cells.length === 0
        ? ''
        : `<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(labels.chartData)}"><svg aria-hidden="true" style="--ui-chart-viewbox-width: 640" viewBox="0 0 640 320"><g class="ui-chart__axis-labels">${axis}</g><g class="ui-heatmap__cells">${cells}</g></svg></div>`
    const legend =
      geometry.cells.length > 0 && chartBooleanAttribute(this, 'show-legend', true)
        ? `<div class="ui-heatmap__legend" aria-label="${escapeChartHtml(labels.chartLegend)}"><span>${escapeChartHtml(this.valueFormatter(geometry.domain.min))}</span><span style="background:${geometry.legendBackground}" class="ui-heatmap__scale">${colorScale === 'diverging' ? `<span style="left:${geometry.midpointPercent}%">${escapeChartHtml(this.valueFormatter(geometry.midpoint))}</span>` : ''}</span><span>${escapeChartHtml(this.valueFormatter(geometry.domain.max))}</span><span><span aria-hidden="true">×</span> ${escapeChartHtml(labels.notAvailable)}</span></div>`
        : ''
    const table = chartBooleanAttribute(this, 'show-table', true)
      ? heatmapDataTableHtml(geometry.cells, labels, this.valueFormatter)
      : ''

    this.renderChartContent(
      `${chartHeaderHtml(this)}<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(summary)}</p>${empty}${plot}${legend}${table}${chartCaptionHtml(this)}`
    )
  }
}

class LumenWaterfallChartBehaviorElement extends LumenStructuredChartBehaviorElement {
  #data: readonly LumenWaterfallDatum[] | undefined
  get data(): readonly LumenWaterfallDatum[] {
    return this.#data ?? parseWaterfallData(this.getAttribute('data'))
  }

  set data(value: readonly LumenWaterfallDatum[]) {
    this.#data = value

    this.renderChart()
  }

  protected renderChart() {
    const labels = chartLabelsFor(this)
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const model = createLumenWaterfallGeometry(this.data, {
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {})
    })

    this.innerHTML =
      chartHeaderHtml(this) +
      intervalChartHtml(
        model,
        labels,
        this.valueFormatter,
        this.valueFormatter,
        this.getAttribute('value-label') ?? labels.value,
        chartBooleanAttribute(this, 'show-table', true),
        this.getAttribute('summary')
      ) +
      chartCaptionHtml(this)
  }
}

abstract class LumenExpandedChartElement extends LumenStructuredChartBehaviorElement {
  #labels: Partial<LumenChartLabels> = {}
  get labels(): Partial<LumenChartLabels> {
    return this.#labels
  }

  set labels(value: Partial<LumenChartLabels>) {
    this.#labels = value

    if (this.isConnected) this.renderChart()
  }

  protected get chartLabels(): Readonly<LumenChartLabels> {
    return { ...chartLabelsFor(this), ...this.#labels }
  }
}

export class LumenCalendarHeatmapElement extends LumenExpandedChartElement {
  static override config = { ...elementConfigs.CalendarHeatmap, observedAttributes: observedAttributeNames }
  #data: readonly LumenCalendarHeatmapDatum[] | undefined
  #dateFormatter: (date: string) => string = String
  #weekdayLabels: readonly string[] | undefined
  get data(): readonly LumenCalendarHeatmapDatum[] {
    return this.#data ?? parseCalendarHeatmapData(this.getAttribute('data'))
  }

  set data(value: readonly LumenCalendarHeatmapDatum[]) {
    this.#data = value

    if (this.isConnected) this.renderChart()
  }

  get dateFormatter(): (date: string) => string {
    return this.#dateFormatter
  }

  set dateFormatter(value: (date: string) => string) {
    this.#dateFormatter = value

    if (this.isConnected) this.renderChart()
  }

  get weekdayLabels(): readonly string[] {
    if (this.#weekdayLabels) return this.#weekdayLabels

    try {
      const parsed: unknown = JSON.parse(this.getAttribute('weekday-labels') ?? 'null')

      if (Array.isArray(parsed) && parsed.length === 7 && parsed.every((label: unknown) => typeof label === 'string'))
        return parsed
    } catch {
      /* Fall back to readable weekday labels. */
    }

    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  }

  set weekdayLabels(value: readonly string[]) {
    this.#weekdayLabels = value

    if (this.isConnected) this.renderChart()
  }

  get startDate(): string {
    return this.getAttribute('start-date') ?? ''
  }

  set startDate(value: string) {
    this.setAttribute('start-date', value)
  }

  get endDate(): string {
    return this.getAttribute('end-date') ?? ''
  }

  set endDate(value: string) {
    this.setAttribute('end-date', value)
  }

  get weekStartsOn(): 0 | 1 {
    return this.getAttribute('week-starts-on') === '1' ? 1 : 0
  }

  set weekStartsOn(value: 0 | 1) {
    this.setAttribute('week-starts-on', String(value))
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this) +
      calendarHeatmapHtml(
        this,
        this.data,
        this.chartLabels,
        this.valueFormatter,
        this.dateFormatter,
        this.weekdayLabels
      ) +
      chartCaptionHtml(this)
  }
}
export class LumenFunnelChartElement extends LumenExpandedChartElement {
  static override config = { ...elementConfigs.FunnelChart, observedAttributes: observedAttributeNames }
  #data: readonly LumenFunnelDatum[] | undefined
  get data(): readonly LumenFunnelDatum[] {
    return this.#data ?? parseFunnelData(this.getAttribute('data'))
  }

  set data(value: readonly LumenFunnelDatum[]) {
    this.#data = value

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this) +
      funnelChartHtml(this, this.data, this.chartLabels, this.valueFormatter) +
      chartCaptionHtml(this)
  }
}
export class LumenBoxPlotElement extends LumenExpandedChartElement {
  static override config = { ...elementConfigs.BoxPlot, observedAttributes: observedAttributeNames }
  #data: readonly LumenBoxPlotDatum[] | undefined
  #statisticLabels: Partial<LumenBoxPlotStatisticLabels> = {}
  get data(): readonly LumenBoxPlotDatum[] {
    return this.#data ?? parseBoxPlotData(this.getAttribute('data'))
  }

  set data(value: readonly LumenBoxPlotDatum[]) {
    this.#data = value

    if (this.isConnected) this.renderChart()
  }

  get statisticLabels(): Partial<LumenBoxPlotStatisticLabels> {
    return this.#statisticLabels
  }

  set statisticLabels(value: Partial<LumenBoxPlotStatisticLabels>) {
    this.#statisticLabels = value

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    const attributeLabels: Partial<LumenBoxPlotStatisticLabels> = {}

    for (const key of ['min', 'q1', 'median', 'q3', 'max', 'outliers'] as const) {
      const label = this.getAttribute(`${key}-label`)

      if (label !== null) attributeLabels[key] = label
    }

    this.innerHTML =
      chartHeaderHtml(this) +
      boxPlotHtml(this, this.data, this.chartLabels, this.valueFormatter, {
        ...attributeLabels,
        ...this.#statisticLabels
      }) +
      chartCaptionHtml(this)
  }
}

abstract class LumenComparisonChartElement extends LumenStructuredChartBehaviorElement {
  #comparisonData: readonly LumenComparisonDatum[] | undefined
  get data(): readonly LumenComparisonDatum[] {
    return this.#comparisonData ?? parseComparisonData(this.getAttribute('data'))
  }

  set data(value: readonly LumenComparisonDatum[]) {
    this.#comparisonData = value

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this) +
      comparisonChartHtml(
        this,
        this.data,
        this.localName === 'lumen-dumbbell-chart',
        chartLabelsFor(this),
        this.valueFormatter
      ) +
      chartCaptionHtml(this)
  }
}

export class LumenLollipopChartElement extends LumenComparisonChartElement {
  static override config = { ...elementConfigs.LollipopChart, observedAttributes: observedAttributeNames }
}
export class LumenDumbbellChartElement extends LumenComparisonChartElement {
  static override config = { ...elementConfigs.DumbbellChart, observedAttributes: observedAttributeNames }
}

export class LumenBulletChartElement extends LumenStructuredChartBehaviorElement {
  static override config = { ...elementConfigs.BulletChart, observedAttributes: observedAttributeNames }

  #ranges: readonly LumenBulletRange[] | undefined

  get ranges(): readonly LumenBulletRange[] {
    return this.#ranges ?? parseBulletRanges(this.getAttribute('ranges'))
  }

  set ranges(value: readonly LumenBulletRange[]) {
    this.#ranges = value

    if (this.isConnected) this.renderChart()
  }

  get value(): number | null {
    return this.hasAttribute('value') ? bulletNumberAttribute(this, 'value') : null
  }

  set value(value: number | null) {
    if (value === null) this.removeAttribute('value')
    else this.setAttribute('value', String(value))
  }

  get target(): number {
    return bulletNumberAttribute(this, 'target')
  }

  set target(value: number) {
    this.setAttribute('target', String(value))
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this, false) +
      bulletChartHtml(this, this.ranges, chartLabelsFor(this), this.valueFormatter) +
      chartCaptionHtml(this)
  }
}

class LumenHistogramBehaviorElement extends LumenStructuredChartBehaviorElement {
  #boundaryFormatter: ((value: number) => string) | undefined
  get boundaryFormatter(): (value: number) => string {
    return this.#boundaryFormatter ?? String
  }

  set boundaryFormatter(value: (value: number) => string) {
    this.#boundaryFormatter = value

    if (this.isConnected) this.renderChart()
  }

  #bins: readonly LumenHistogramBin[] | undefined
  get bins(): readonly LumenHistogramBin[] {
    return this.#bins ?? parseHistogramBins(this.getAttribute('bins'))
  }

  set bins(value: readonly LumenHistogramBin[]) {
    this.#bins = value

    this.renderChart()
  }

  protected renderChart() {
    const labels = chartLabelsFor(this)
    const frequency = this.getAttribute('frequency') === 'density' ? 'density' : 'count'
    const customBoundaryFormatter = this.#boundaryFormatter
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const model = createLumenHistogramGeometry(this.bins, {
      frequency,
      ...(customBoundaryFormatter ? { formatBoundary: customBoundaryFormatter } : {}),
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {}),
      tone: lumenChartTones.find(tone => tone === this.getAttribute('tone')) ?? 'series-1'
    })

    this.innerHTML =
      chartHeaderHtml(this) +
      intervalChartHtml(
        model,
        labels,
        this.valueFormatter,
        model.formatBoundary,
        this.getAttribute('value-label') ?? (frequency === 'density' ? labels.density : labels.count),
        chartBooleanAttribute(this, 'show-table', true),
        this.getAttribute('summary')
      ) +
      chartCaptionHtml(this)
  }
}

class LumenRangeChartBehaviorElement extends LumenStructuredChartBehaviorElement {
  protected renderChart() {
    const chartLabels = chartLabelsFor(this)
    const data = parseRangeData(this.getAttribute('data'))
    const { width, height } = resolveLumenChartSize(
      { width: chartNumberAttribute(this, 'width'), height: chartNumberAttribute(this, 'height') },
      { height: 320 }
    )
    const axisLocale = chartLocaleFor(this)
    const geometry = createLumenRangeGeometry(data, {
      height,
      padding: 44,
      paddingRight: 24,
      paddingTop: 16,
      width,
      axisFontSize: 22,
      ...(this.customValueFormatter ? { formatValue: this.customValueFormatter } : {}),
      ...(axisLocale ? { locale: axisLocale } : {})
    })
    const { plot, ticks } = geometry

    const categoryTicks = getLumenChartCategoryTicks(
      geometry.points.map(point => String(point.xLabel ?? point.x)),
      {
        bounds: { end: width, start: 0 },
        maximumFontSize: 22,
        start: plot.left,
        end: plot.right,
        positions: geometry.points.map(point => point.xCoordinate)
      }
    )

    const axes = chartAxesHtml(
      {
        categoryTicks,
        height,
        left: plot.left,
        right: plot.right,
        tickLabels: formatLumenChartTicks(ticks, {
          formatValue: this.customValueFormatter,
          locale: chartLocaleFor(this)
        }),
        ticks,
        y: tick => scaleLumenChartValue(tick, geometry.domain, plot.bottom, plot.top)
      },
      12
    )

    const intervals = geometry.points
      .map(point => {
        const context = `${point.xLabel ?? point.x}: ${point.label ?? `${point.low ?? 0}–${point.high ?? 0}`}`
        const attributes = this.datumAttributes(createLumenRangeDatumActivation(point), context)

        return [
          attributes
            ? `<rect class="ui-chart__datum-hit"${attributes} x="${point.xCoordinate - 10}" y="${point.highCoordinate - (point.highCoordinate === point.lowCoordinate ? 10 : 0)}" width="20" height="${Math.max(20, point.lowCoordinate - point.highCoordinate)}"></rect>`
            : '',
          `<line class="ui-range-chart__interval"${attributes} x1="${point.xCoordinate}"`,
          ` x2="${point.xCoordinate}" y1="${point.highCoordinate}" y2="${point.lowCoordinate}">`,
          `<title>${escapeChartHtml(point.xLabel ?? point.x)}: `,
          `${escapeChartHtml(point.label ?? `${point.low ?? 0}–${point.high ?? 0}`)}</title></line>`
        ].join('')
      })
      .join('')

    const summary = this.getAttribute('summary') ?? chartLabels.formatRangeSummary(geometry.points.length)

    const plotHtml =
      geometry.points.length === 0
        ? `<p class="ui-chart__empty" role="status">${escapeChartHtml(chartLabels.empty)}</p>`
        : `<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true" style="--ui-chart-viewbox-width: ${width}" viewBox="0 0 ${width} ${height}">${axes}<path class="ui-range-chart__area" d="${geometry.areaPath}"></path>${intervals}</svg></div>`

    const table = chartBooleanAttribute(this, 'show-table', true) ? rangeDataTableHtml(data, chartLabels) : ''

    this.renderChartContent(
      `${chartHeaderHtml(this)}<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(summary)}</p>${plotHtml}${table}${chartCaptionHtml(this)}`
    )
  }
}

class LumenIconBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    this.#renderIcon()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    this.#renderIcon()
  }

  // The name whose artwork the element shows, so a newer name's artwork never shows an older icon.
  #drawnIcon: string | undefined

  #drawIcon(name: string | undefined, svg: string) {
    this.#drawnIcon = name

    if (svg !== this.innerHTML) {
      this.innerHTML = svg
    }
  }

  #showIcon(name: string) {
    const svg = renderLoadedLumenIconSvg(name)

    if (svg !== null) {
      this.#drawIcon(name, svg)

      return
    }

    // Another icon drawn earlier would be wrong while this one loads; first content is kept.
    if (this.#drawnIcon !== undefined && this.#drawnIcon !== name) this.#drawIcon(undefined, '')

    this.#loadIcon(name).catch(() => undefined)
  }

  async #loadIcon(name: string) {
    await loadLumenIcon(name)

    // An unknown name, or an icon that can't load, leaves the element empty.
    if (this.getAttribute('name') === name) this.#drawIcon(name, renderLoadedLumenIconSvg(name) ?? '')
  }

  #renderIcon() {
    const name = this.getAttribute('name')
    const label = this.getAttribute('label') ?? this.getAttribute('aria-label')
    const isDecorative = this.hasAttribute('decorative') || !label

    if (name) this.#showIcon(name)

    if (isDecorative) {
      setAttributeIfChanged(this, 'aria-hidden', 'true')

      this.removeAttribute('aria-label')

      this.removeAttribute('role')
    } else {
      this.removeAttribute('aria-hidden')

      setAttributeIfChanged(this, 'aria-label', label)

      setAttributeIfChanged(this, 'role', 'img')
    }
  }
}

class LumenGraphicBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    this.#syncAccessibility()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    this.#syncAccessibility()
  }

  #syncAccessibility() {
    const label = this.getAttribute('label')

    if (label) {
      this.removeAttribute('aria-hidden')

      setAttributeIfChanged(this, 'aria-label', label)

      setAttributeIfChanged(this, 'role', 'img')
    } else {
      setAttributeIfChanged(this, 'aria-hidden', 'true')

      this.removeAttribute('aria-label')

      this.removeAttribute('role')
    }
  }
}

class LumenIllustrationBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    this.#renderIllustration()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    this.#renderIllustration()
  }

  #renderIllustration() {
    const label = this.getAttribute('label')
    const variant = this.getAttribute('variant')

    const name: LumenIllustrationName =
      variant === 'error' || variant === 'offline' || variant === 'success' ? variant : 'empty'

    const markup = renderLumenIllustrationSvg(name)

    if (this.innerHTML !== markup) this.innerHTML = markup

    if (label) {
      this.removeAttribute('aria-hidden')

      setAttributeIfChanged(this, 'aria-label', label)

      setAttributeIfChanged(this, 'role', 'img')
    } else {
      setAttributeIfChanged(this, 'aria-hidden', 'true')

      this.removeAttribute('aria-label')

      this.removeAttribute('role')
    }
  }
}

const popconfirmTriggerSelector = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'

const resolvePopconfirmParts = (root: HTMLElement): { panel: HTMLElement; trigger: HTMLElement } | undefined => {
  const wrapper = root.querySelector<HTMLElement>('[data-ui-trigger]')

  if (!wrapper) return undefined

  const trigger = wrapper.matches(popconfirmTriggerSelector)
    ? wrapper
    : (getFocusable(wrapper)[0] ?? wrapper.querySelector<HTMLElement>(popconfirmTriggerSelector))

  if (!trigger) return undefined

  const controlled =
    (trigger.hasAttribute('aria-controls') ? getControlledPanel(trigger) : null) ??
    (wrapper.hasAttribute('aria-controls') ? getControlledPanel(wrapper) : null)

  const panel =
    controlled ??
    Array.from(root.querySelectorAll<HTMLElement>('[data-ui-panel]')).find(
      candidate => candidate.closest('lumen-popconfirm, [data-ui-popconfirm]') === root
    )

  if (!panel) return undefined

  if (trigger !== wrapper) {
    if (!trigger.hasAttribute('aria-expanded') && wrapper.hasAttribute('aria-expanded')) {
      trigger.setAttribute('aria-expanded', wrapper.getAttribute('aria-expanded') ?? 'false')
    }

    for (const attribute of ['aria-expanded', 'aria-haspopup', 'aria-controls']) wrapper.removeAttribute(attribute)
  }

  panel.id ||= createId('ui-popconfirm-panel')

  trigger.setAttribute('aria-controls', panel.id)

  trigger.setAttribute('aria-haspopup', 'dialog')

  panel.setAttribute('role', 'dialog')

  if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
    const message = panel.querySelector<HTMLElement>('.ui-popconfirm__message')

    if (message) {
      message.id ||= createId('ui-popconfirm-message')

      panel.setAttribute('aria-labelledby', message.id)
    } else {
      panel.setAttribute('aria-label', 'Confirmation')
    }
  }

  return { panel, trigger }
}

const resolveDisclosureParts = (root: HTMLElement): { panel: HTMLElement; trigger: HTMLElement } | undefined => {
  if (root.hasAttribute('data-ui-popconfirm')) return resolvePopconfirmParts(root)

  const trigger = root.querySelector<HTMLElement>('[data-ui-trigger]')

  if (!trigger) return undefined

  const panel = getControlledPanel(trigger)

  return panel ? { panel, trigger } : undefined
}

const bindPopconfirmActions = (
  root: HTMLElement,
  trigger: HTMLElement,
  panel: HTMLElement,
  signal: AbortSignal
): void => {
  panel.addEventListener(
    'click',
    event => {
      const action =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('[data-ui-popconfirm-cancel], [data-ui-popconfirm-confirm]')
          : null

      if (event.defaultPrevented || !action || !panel.contains(action)) return

      if (action.closest('lumen-popconfirm, [data-ui-popconfirm]') !== root && root.contains(panel)) return

      if (action.matches(':disabled, [aria-disabled="true"]') || action.closest('[hidden], [inert]')) {
        event.preventDefault()

        return
      }

      const eventName = action.hasAttribute('data-ui-popconfirm-confirm')
        ? 'ui:popconfirm-confirm'
        : 'ui:popconfirm-cancel'

      if (!root.dispatchEvent(new CustomEvent<null>(eventName, { bubbles: true, cancelable: true, detail: null })))
        return

      const restoreFocus = shouldRestorePanelFocus(panel)

      setDisclosureOpen(trigger, panel, false)

      if (restoreFocus) trigger.focus({ preventScroll: true })
    },
    { signal }
  )
}

const bindHoverCardInteractions = (
  root: HTMLElement,
  trigger: HTMLElement,
  panel: HTMLElement,
  signal: AbortSignal
): void => {
  let closeTimer: ReturnType<typeof globalThis.setTimeout> | undefined

  const clearCloseTimer = (): void => {
    globalThis.clearTimeout(closeTimer)

    closeTimer = undefined
  }

  const containsTarget = (target: EventTarget | null): boolean =>
    target instanceof Node && (root.contains(target) || panel.contains(target))

  const open = (): void => {
    clearCloseTimer()

    if (trigger.matches(':disabled, [aria-disabled="true"]')) return

    setDisclosureOpen(trigger, panel, true)
  }

  const close = (): void => {
    clearCloseTimer()

    setDisclosureOpen(trigger, panel, false)
  }

  signal.addEventListener('abort', clearCloseTimer, { once: true })

  for (const region of root.contains(panel) ? [root] : [root, panel]) {
    region.addEventListener('mouseenter', open, { signal })

    region.addEventListener(
      'mouseleave',
      event => {
        if (containsTarget(event.relatedTarget) || containsTarget(getScopeActiveElement(root))) return

        clearCloseTimer()

        closeTimer = globalThis.setTimeout(() => {
          closeTimer = undefined

          if (root.isConnected && !containsTarget(getScopeActiveElement(root))) close()
        }, 150)
      },
      { signal }
    )

    region.addEventListener(
      'focusin',
      event => {
        clearCloseTimer()

        if (!containsTarget(event.relatedTarget)) open()
      },
      { signal }
    )

    region.addEventListener(
      'focusout',
      event => {
        if (!containsTarget(event.relatedTarget)) close()
      },
      { signal }
    )
  }
}

class LumenDisclosureBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.#setupDisclosure(this.abortController.signal)
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }

  #setupDisclosure(signal: AbortSignal): void {
    const popconfirm = this.hasAttribute('data-ui-popconfirm')
    const parts = resolveDisclosureParts(this)

    if (!parts) return

    const { panel, trigger } = parts

    trigger.setAttribute('aria-haspopup', trigger.getAttribute('aria-haspopup') ?? 'menu')

    setDisclosureOpen(trigger, panel, trigger.getAttribute('aria-expanded') === 'true')

    const close = (): void => {
      setDisclosureOpen(trigger, panel, false)
    }

    const open = (): void => {
      setDisclosureOpen(trigger, panel, true)
    }

    // The trigger always sits inside the host, so its activation is handled as the event bubbles
    // through the host. Listeners on the trigger itself then run first and can cancel it.
    const fromTrigger = (event: Event): boolean => event.composedPath().includes(trigger)

    this.addEventListener(
      'click',
      event => {
        if (!fromTrigger(event) || event.defaultPrevented || trigger.matches(':disabled, [aria-disabled="true"]'))
          return

        setDisclosureOpen(trigger, panel, trigger.getAttribute('aria-expanded') !== 'true')
      },
      { signal }
    )

    this.addEventListener(
      'keydown',
      event => {
        if (
          !fromTrigger(event) ||
          event.defaultPrevented ||
          event.isComposing ||
          trigger.matches(':disabled, [aria-disabled="true"]')
        )
          return

        if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
          event.preventDefault()

          close()

          return
        }

        if (event.key !== 'ArrowDown' && event.key !== 'Enter' && event.key !== ' ') return

        event.preventDefault()

        open()

        getFocusable(panel)[0]?.focus()
      },
      { signal }
    )

    if (this.hasAttribute('data-ui-dropdown-menu') || this.tagName.toLowerCase() === 'lumen-dropdown-menu') {
      panel.addEventListener(
        'click',
        event => {
          const target = event.target

          if (!(target instanceof Element)) return

          const item = target.closest<HTMLElement>('[role="menuitem"]')

          if (!item || !panel.contains(item)) return

          if (item.matches(':disabled, [aria-disabled="true"]')) {
            event.preventDefault()

            return
          }

          if (event.defaultPrevented) return

          const activeElement = getScopeActiveElement(panel)
          const hadFocus = activeElement !== null && panel.contains(activeElement)

          close()

          if (hadFocus) trigger.focus({ preventScroll: true })
        },
        { signal }
      )
    }

    panel.addEventListener(
      'keydown',
      event => {
        if (event.defaultPrevented || event.isComposing) return

        if (event.key === 'Escape') {
          event.preventDefault()

          close()

          trigger.focus({ preventScroll: true })

          return
        }

        if (event.target instanceof Element && event.target.matches('input, textarea, [contenteditable="true"]')) return

        const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']

        if (!keys.includes(event.key)) return

        const items = getFocusable(panel)

        if (!items.length) return

        event.preventDefault()

        const currentIndex = items.indexOf(document.activeElement as HTMLElement)

        const nextItem = items[getLoopedIndex(event.key, Math.max(0, currentIndex), items.length, ['ArrowDown'])]

        nextItem?.focus()
      },
      { signal }
    )

    if (popconfirm) bindPopconfirmActions(this, trigger, panel, signal)

    if (this.hasAttribute('data-ui-hover-card')) bindHoverCardInteractions(this, trigger, panel, signal)

    const handledPointerDowns = new WeakSet<Event>()

    this.addEventListener(
      'pointerdown',
      event => {
        handledPointerDowns.add(event)
      },
      { capture: true, signal }
    )

    if (!this.contains(panel)) {
      panel.addEventListener(
        'pointerdown',
        event => {
          handledPointerDowns.add(event)
        },
        { capture: true, signal }
      )
    }

    document.addEventListener(
      'pointerdown',
      event => {
        if (trigger.getAttribute('aria-expanded') !== 'true') return

        if (
          handledPointerDowns.has(event) ||
          event.composedPath().includes(this) ||
          event.composedPath().includes(panel)
        )
          return

        const restoreFocus = popconfirm && shouldRestorePanelFocus(panel)

        close()

        if (restoreFocus) trigger.focus({ preventScroll: true })
      },
      { signal }
    )
  }
}

class LumenTabsBehaviorElement extends LumenElement {
  private indicatorCleanup: (() => void) | undefined
  private abortController: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.#setupTabs(this.abortController.signal)

    this.updateIndicator()
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    this.indicatorCleanup?.()

    this.indicatorCleanup = undefined
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.updateIndicator()
  }

  private updateIndicator(): void {
    this.indicatorCleanup?.()

    this.indicatorCleanup = undefined

    if (this.hasAttribute('indicator') && this.getAttribute('indicator') !== 'false') {
      this.indicatorCleanup = bindLumenTabIndicator(this)
    }
  }

  #setupTabs(signal: AbortSignal): void {
    const tabs = [...this.querySelectorAll<HTMLElement>('[role="tab"]')].filter(
      tab => tab.closest('lumen-tabs, lumen-code-tabs, [data-ui-tabs]') === this
    )

    const panels = [...this.querySelectorAll<HTMLElement>('[role="tabpanel"]')].filter(
      panel => panel.closest('lumen-tabs, lumen-code-tabs, [data-ui-tabs]') === this
    )

    const tabList = tabs[0]?.closest<HTMLElement>('[role="tablist"]')

    const orientation = tabList?.getAttribute('aria-orientation') === 'vertical' ? 'vertical' : 'horizontal'

    if (!tabs.length || !panels.length) return

    const activate = (tab: HTMLElement, emit = true): void => {
      for (const item of tabs) {
        const selected = item === tab
        const panelId = item.getAttribute('aria-controls')

        const panel = panelId
          ? (panels.find(candidate => candidate.id === panelId) ?? getElementByIdInRoot(this, panelId))
          : null

        item.setAttribute('aria-selected', String(selected))

        item.tabIndex = selected ? 0 : -1

        if (panel) {
          panel.hidden = !selected
        }
      }

      if (!emit) return

      scrollLumenTabIntoView(tab)

      const detail: LumenTabsChangeDetail = {
        value: tab.dataset.value ?? tab.id
      }

      const storageKey = this.dataset.storageKey

      if (storageKey) detail.storageKey = storageKey

      this.dispatchEvent(
        new CustomEvent<LumenTabsChangeDetail>('ui:tabs-change', {
          bubbles: true,
          detail
        })
      )
    }

    const initialTab = tabs.find(tab => tab.getAttribute('aria-selected') === 'true') ?? tabs[0]

    if (initialTab) activate(initialTab, false)

    for (const tab of tabs) {
      tab.addEventListener(
        'click',
        event => {
          if (event.defaultPrevented || tab.matches(':disabled, [aria-disabled="true"]')) return

          activate(tab)
        },
        { signal }
      )

      tab.addEventListener(
        'keydown',
        event => {
          if (shouldIgnoreKeydown(event)) return

          const keys =
            orientation === 'vertical'
              ? ['ArrowUp', 'ArrowDown', 'Home', 'End']
              : ['ArrowLeft', 'ArrowRight', 'Home', 'End']

          if (!keys.includes(event.key)) return

          event.preventDefault()

          const enabledTabs = tabs.filter(candidate => !candidate.matches(':disabled, [aria-disabled="true"]'))
          const currentIndex = enabledTabs.indexOf(tab)

          const nextTab =
            enabledTabs[
              getLoopedIndex(
                event.key,
                Math.max(0, currentIndex),
                enabledTabs.length,
                orientation === 'vertical' ? ['ArrowDown'] : [getLumenDirectionalKey(tab, 'ArrowRight')]
              )
            ]

          if (nextTab) {
            activate(nextTab)

            nextTab.focus()
          }
        },
        { signal }
      )
    }
  }
}

class LumenSelectBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private renderingOptions = false
  private typeahead = ''
  private typeaheadTimer: ReturnType<typeof globalThis.setTimeout> | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.dataset.uiSelect = ''

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.#setupSelect(this.abortController.signal)
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    this.#resetTypeahead()
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
    super.attributeChangedCallback(name, previous, value)

    if (previous === value) return

    if (name === 'size' && value === null) this.querySelector('select')?.removeAttribute('size')

    if (name === 'visual-size' || name === 'size') this.#syncVisualSize()
  }

  #syncVisualSize(): void {
    const visualSize = this.getAttribute('visual-size')
    const select = this.querySelector<HTMLSelectElement>('[data-ui-select-native]')

    for (const control of this.querySelectorAll('[data-ui-select-native], [data-ui-select-trigger]')) {
      control.classList.toggle('ui-select--sm', visualSize === 'sm')

      control.classList.toggle('ui-select--lg', visualSize === 'lg')
    }

    if (select) {
      const size = this.getAttribute('size')

      if (size !== null) select.setAttribute('size', size)
    }
  }

  #setupSelect(signal: AbortSignal): void {
    const select = this.#ensureNativeSelect()
    const control = this.#ensureControl(select)

    const trigger = control.querySelector<HTMLButtonElement>('[data-ui-select-trigger]')

    const listbox = control.querySelector<HTMLElement>('[data-ui-select-list]')

    if (!trigger || !listbox) return

    this.#renderOptions(select, listbox)

    this.#syncVisualSize()

    control.hidden = false

    select.dataset.uiEnhanced = 'true'

    select.dataset.uiSelectNative = ''

    select.tabIndex = -1

    select.setAttribute('aria-hidden', 'true')

    trigger.disabled = select.disabled

    trigger.setAttribute('aria-haspopup', 'listbox')

    trigger.setAttribute('role', 'combobox')

    for (const attribute of ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid']) {
      const value = select.getAttribute(attribute)

      if (value) {
        trigger.setAttribute(attribute, value)
      }
    }

    if (select.required) {
      trigger.setAttribute('aria-required', 'true')
    }

    if (!trigger.hasAttribute('aria-label') && !trigger.hasAttribute('aria-labelledby')) {
      const label = [...select.labels].find(item => item.textContent.trim())

      if (label?.textContent) {
        trigger.setAttribute('aria-label', label.textContent.trim())
      }
    }

    for (const label of select.labels) {
      label.addEventListener(
        'click',
        event => {
          event.preventDefault()

          trigger.focus({ preventScroll: true })
        },
        { signal }
      )
    }

    for (const attribute of ['aria-label', 'aria-labelledby']) {
      const value = trigger.getAttribute(attribute)

      if (value) listbox.setAttribute(attribute, value)
    }

    this.#syncValue(select, trigger)

    this.#closeSelect(trigger, listbox)

    this.addEventListener(
      'focusout',
      event => {
        // Replacing a focused option makes Chromium blur it; that internal rerender restores focus itself.
        if (this.renderingOptions) return

        if (event.relatedTarget instanceof Node && this.contains(event.relatedTarget)) return

        this.#resetTypeahead()

        this.#closeSelect(trigger, listbox)
      },
      { signal }
    )

    trigger.addEventListener(
      'click',
      () => {
        this.#resetTypeahead()

        if (trigger.getAttribute('aria-expanded') === 'true') {
          this.#closeSelect(trigger, listbox)
        } else {
          this.#openSelect(trigger, listbox)
        }
      },
      { signal }
    )

    trigger.addEventListener(
      'keydown',
      event => {
        if (event.defaultPrevented || event.isComposing) return

        if (this.#handleTypeahead(event)) return

        if (event.key === 'Escape' && !listbox.hidden) {
          event.preventDefault()

          this.#closeSelect(trigger, listbox)

          return
        }

        const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ']

        if (!keys.includes(event.key)) return

        event.preventDefault()

        this.#resetTypeahead()

        this.#openSelect(trigger, listbox)

        if (event.key === 'Enter' || event.key === ' ') {
          ;(this.#getSelectedItem() ?? this.#getEnabledItems()[0])?.focus()

          return
        }

        this.#focusOption(event.key)
      },
      { signal }
    )

    select.addEventListener(
      'change',
      () => {
        this.#syncValue(select, trigger)
      },
      { signal }
    )

    const form = select.form

    form?.addEventListener(
      'reset',
      event => {
        globalThis.setTimeout(() => {
          if (signal.aborted || event.defaultPrevented || !this.isConnected || select.form !== form) return

          this.#syncValue(select, trigger)
        })
      },
      { signal }
    )

    // Options are delegated so native option changes can re-render without rebinding handlers.
    listbox.addEventListener(
      'click',
      event => {
        const item = this.#getEventItem(event)

        if (item) this.#selectOption(select, trigger, listbox, item)
      },
      { signal }
    )

    listbox.addEventListener(
      'keydown',
      event => {
        const item = this.#getEventItem(event)

        if (!item || event.defaultPrevented || event.isComposing) return

        if (this.#handleTypeahead(event, item)) return

        if (event.key === 'Escape' && !listbox.hidden) {
          event.preventDefault()

          this.#closeSelect(trigger, listbox)

          trigger.focus({ preventScroll: true })

          return
        }

        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()

          this.#selectOption(select, trigger, listbox, item)

          return
        }

        const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']

        if (!keys.includes(event.key)) return

        event.preventDefault()

        this.#resetTypeahead()

        this.#focusOption(event.key, item)
      },
      { signal }
    )

    document.addEventListener(
      'pointerdown',
      event => {
        if (trigger.getAttribute('aria-expanded') !== 'true') return

        const target = getOwnedTarget(event)

        if (!target || this.contains(target)) return

        this.#closeSelect(trigger, listbox)
      },
      { signal }
    )

    this.#observeNativeSelect(select, trigger, listbox, signal)
  }

  #observeNativeSelect(
    select: HTMLSelectElement,
    trigger: HTMLButtonElement,
    listbox: HTMLElement,
    signal: AbortSignal
  ): void {
    if (typeof MutationObserver === 'undefined') return

    const observer = new MutationObserver(() => {
      const focusedValue = this.#getItems().find(item => item === this.ownerDocument.activeElement)?.dataset.value

      this.renderingOptions = true

      try {
        this.#renderOptions(select, listbox)
      } finally {
        this.renderingOptions = false
      }

      this.#syncValue(select, trigger)

      trigger.disabled = select.disabled

      if (select.disabled) {
        this.#closeSelect(trigger, listbox)

        return
      }

      if (focusedValue === undefined) return

      const nextItem = this.#getEnabledItems().find(item => item.dataset.value === focusedValue)

      if (nextItem) nextItem.focus()
      else trigger.focus({ preventScroll: true })
    })

    observer.observe(select, {
      attributeFilter: ['disabled', 'label', 'value'],
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true
    })

    signal.addEventListener(
      'abort',
      () => {
        observer.disconnect()
      },
      { once: true }
    )
  }

  #getEventItem(event: Event): HTMLElement | undefined {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(selectOptionSelector) : null

    return target && this.contains(target) ? target : undefined
  }

  #resetTypeahead(): void {
    this.typeahead = ''

    if (this.typeaheadTimer) {
      globalThis.clearTimeout(this.typeaheadTimer)

      this.typeaheadTimer = undefined
    }
  }

  #ensureNativeSelect(): HTMLSelectElement {
    const existing = this.querySelector<HTMLSelectElement>('[data-ui-select-native], select')

    if (existing) {
      existing.classList.add('ui-select', 'ui-select__native')

      existing.dataset.uiSelectNative = ''

      return existing
    }

    const select = document.createElement('select')

    const directOptions = [...this.children].filter(
      (child): child is HTMLOptionElement => child instanceof HTMLOptionElement
    )

    select.className = 'ui-select ui-select__native'

    select.dataset.uiSelectNative = ''

    for (const attribute of ['id', 'name', 'required', 'disabled', 'value']) {
      const value = this.getAttribute(attribute)

      if (value !== null) {
        select.setAttribute(attribute, value)
      }
    }

    for (const option of directOptions) {
      select.append(option)
    }

    this.prepend(select)

    return select
  }

  #ensureControl(select: HTMLSelectElement): HTMLElement {
    const existing = this.querySelector<HTMLElement>('[data-ui-select-control]')

    if (existing) return existing

    const control = document.createElement('div')
    const trigger = document.createElement('button')
    const value = document.createElement('span')
    const listbox = document.createElement('div')
    const selectId = select.id || createId('ui-select')

    select.id = selectId

    control.className = 'ui-select__control'

    control.dataset.uiSelectControl = ''

    control.hidden = true

    trigger.className = 'ui-select ui-select__trigger'

    trigger.dataset.uiSelectTrigger = ''

    trigger.id = `${selectId}-trigger`

    trigger.type = 'button'

    trigger.setAttribute('aria-controls', `${selectId}-listbox`)

    trigger.setAttribute('aria-expanded', 'false')

    trigger.setAttribute('aria-haspopup', 'listbox')

    value.dataset.uiSelectValue = ''

    listbox.className = 'ui-select__list'

    listbox.dataset.uiSelectList = ''

    listbox.dataset.state = 'closed'

    listbox.hidden = true

    listbox.id = `${selectId}-listbox`

    listbox.setAttribute('role', 'listbox')

    trigger.append(value)

    control.append(trigger, listbox)

    select.after(control)

    return control
  }

  #renderOptions(select: HTMLSelectElement, listbox: HTMLElement): void {
    const items = [...select.options]
      .filter(option => !option.hasAttribute('data-ui-select-placeholder'))
      .map(option => {
        const item = document.createElement('button')

        item.type = 'button'

        item.setAttribute('role', 'option')

        item.dataset.uiSelectOption = ''

        item.dataset.value = option.value

        item.tabIndex = -1

        item.textContent = option.label

        if (option.disabled) {
          item.disabled = true

          item.setAttribute('aria-disabled', 'true')
        }

        return item
      })

    listbox.replaceChildren(...items)
  }

  #syncValue(select: HTMLSelectElement, trigger: HTMLElement): void {
    const value = this.querySelector<HTMLElement>('[data-ui-select-value]')

    if (!value) return

    const selectedOption = select.selectedOptions[0]

    const placeholder = select.querySelector<HTMLOptionElement>('[data-ui-select-placeholder]')

    const hasSelection = Boolean(selectedOption && !selectedOption.hasAttribute('data-ui-select-placeholder'))

    const selectedLabel = hasSelection && selectedOption ? selectedOption.label : ''

    value.textContent = hasSelection ? selectedLabel : placeholder?.textContent.trim() || 'Select an option'

    this.dataset.placeholder = hasSelection ? 'false' : 'true'

    trigger.setAttribute('aria-expanded', trigger.getAttribute('aria-expanded') ?? 'false')

    for (const item of this.#getItems()) {
      item.setAttribute('aria-selected', String(hasSelection && item.dataset.value === select.value))
    }
  }

  #openSelect(trigger: HTMLElement, listbox: HTMLElement): void {
    trigger.setAttribute('aria-expanded', 'true')

    listbox.hidden = false

    listbox.dataset.state = 'open'
  }

  #closeSelect(trigger: HTMLElement, listbox: HTMLElement): void {
    trigger.setAttribute('aria-expanded', 'false')

    listbox.hidden = true

    listbox.dataset.state = 'closed'
  }

  #getItems(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>(selectOptionSelector)]
  }

  #getEnabledItems(): HTMLElement[] {
    return this.#getItems().filter(
      item => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true'
    )
  }

  #getSelectedItem(): HTMLElement | undefined {
    return this.#getEnabledItems().find(item => item.getAttribute('aria-selected') === 'true')
  }

  #selectOption(select: HTMLSelectElement, trigger: HTMLElement, listbox: HTMLElement, item: HTMLElement): void {
    if (item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true') return

    select.value = item.dataset.value ?? ''

    select.dispatchEvent(new Event('input', { bubbles: true }))

    select.dispatchEvent(new Event('change', { bubbles: true }))

    this.#syncValue(select, trigger)

    this.#closeSelect(trigger, listbox)

    trigger.focus({ preventScroll: true })
  }

  #focusOption(key: string, currentItem?: HTMLElement): void {
    const items = this.#getEnabledItems()

    if (!items.length) return

    const current = currentItem ?? this.#getSelectedItem() ?? items[0]

    if (!current) return

    const currentIndex = items.indexOf(current)

    const nextItem = items[getLoopedIndex(key, Math.max(0, currentIndex), items.length, ['ArrowDown'])]

    nextItem?.focus()
  }

  #handleTypeahead(event: KeyboardEvent, currentItem?: HTMLElement): boolean {
    const trigger = this.querySelector<HTMLElement>('[data-ui-select-trigger]')
    const listbox = this.querySelector<HTMLElement>('[data-ui-select-list]')

    // Space only extends an active query; otherwise it opens or selects like Enter.
    if (
      !isPrintableKey(event) ||
      (event.key === ' ' && (!this.typeahead || trigger?.getAttribute('aria-expanded') !== 'true'))
    )
      return false

    event.preventDefault()

    this.typeahead += event.key.toLowerCase()

    if (this.typeaheadTimer) {
      globalThis.clearTimeout(this.typeaheadTimer)
    }

    this.typeaheadTimer = globalThis.setTimeout(() => {
      this.typeahead = ''
    }, 700)

    if (trigger && listbox) {
      this.#openSelect(trigger, listbox)
    }

    this.#focusTypeaheadOption(currentItem)

    return true
  }

  #focusTypeaheadOption(currentItem?: HTMLElement): void {
    const items = this.#getEnabledItems()

    if (!items.length || !this.typeahead) return

    const current = currentItem ?? this.#getSelectedItem() ?? items[0]

    if (!current) return

    const currentIndex = items.indexOf(current)
    const startIndex = Math.max(0, currentIndex + 1)

    const orderedItems = [...items.slice(startIndex), ...items.slice(0, startIndex)]

    const nextItem = orderedItems.find(item => item.textContent.trim().toLowerCase().startsWith(this.typeahead))

    nextItem?.focus()
  }
}

/** A boolean attribute is on when present, unless its value is `"false"`. */
const isAttributeEnabled = (element: Element, name: string): boolean =>
  element.hasAttribute(name) && element.getAttribute(name) !== 'false'

/** `scroll-cue` is a boolean or the cue's label; `"false"` turns it off. */
const readScrollCueLabel = (element: Element): string | undefined => {
  const value = element.getAttribute('scroll-cue')

  if (value === null || value === 'false') return undefined

  const label = value.trim()

  return label === '' || label === 'true' ? lumenDataTableDefaults.scrollCueLabel : label
}

/** Host attributes that describe the scroll region; the generated viewport takes them while the cue is on. */
const tableViewportAttributes = ['aria-describedby', 'aria-label', 'aria-labelledby', 'role', 'tabindex'] as const

type TableViewportAttribute = (typeof tableViewportAttributes)[number]

const isTableViewportAttribute = (name: string | undefined): name is TableViewportAttribute =>
  tableViewportAttributes.some(attribute => attribute === name)

type StickyRegionAttribute = 'aria-label' | 'role' | 'tabindex'

/** Whether `sticky-header` adds its class: present and empty or `"true"`, as the class map reads it. */
const hasStickyHeader = (element: Element): boolean =>
  element.hasAttribute('sticky-header') && (element.getAttribute('sticky-header') || 'true') === 'true'

/**
 * A sticky header caps the host's height and scrolls it, so the host takes the scroll-cue
 * viewport's region defaults: `role="region"`, `tabindex="0"` and the name "Table" unless
 * `aria-labelledby` names it. Authored values win. `added` records the defaults set here, so only
 * those go when the header stops sticking; one the author has since changed is theirs.
 */
const syncStickyRegion = (host: HTMLElement, added: Map<StickyRegionAttribute, string>, active: boolean): void => {
  for (const [name, value] of added) {
    if (host.getAttribute(name) !== value) added.delete(name)
  }

  const labelled = Boolean(host.getAttribute('aria-labelledby')?.trim())
  const defaults: readonly [StickyRegionAttribute, string | undefined][] = [
    ['role', 'region'],
    ['tabindex', '0'],
    ['aria-label', labelled ? undefined : 'Table']
  ]

  for (const [name, value] of defaults) {
    const wanted = active ? value : undefined

    if (wanted === undefined) {
      if (added.delete(name)) host.removeAttribute(name)
    } else if (!host.hasAttribute(name)) {
      host.setAttribute(name, wanted)
      added.set(name, wanted)
    }
  }
}

const updateScrollCueDescription = (viewport: HTMLElement, id: string, visible: boolean): void => {
  const ids = new Set(viewport.getAttribute('aria-describedby')?.split(/\s+/u).filter(Boolean))

  if (visible) ids.add(id)
  else ids.delete(id)

  if (ids.size) viewport.setAttribute('aria-describedby', [...ids].join(' '))
  else viewport.removeAttribute('aria-describedby')
}

/**
 * `<lumen-table>` styles an authored native table. With `scroll-cue` (and the `scroll` or `condensed`
 * layout) the host becomes the `ui-table-scroll` frame: it renders the cue, then moves its children,
 * unchanged, into a generated viewport. The viewport carries the table classes and the region
 * semantics the author set on the host (`role`, `tabindex`, `aria-label`, `aria-labelledby` and
 * `aria-describedby`); turning the cue off moves both back. `layout="records"` applies table roles
 * and column labels to the authored table, on connect and when `layout` changes. Without the cue,
 * `sticky-header` makes the host itself a focusable region named "Table", unless the author set
 * those attributes.
 */
class LumenTableBehaviorElement extends LumenElement {
  static override config: LumenElementConfig = {
    ...elementConfigs.Table,
    observedAttributes: [...observedAttributeNames, ...tableViewportAttributes, 'scroll-cue', 'sticky-header']
  }

  #bound = false
  #cue: HTMLElement | undefined
  #cueLabel: HTMLSpanElement | undefined
  #frame = 0
  readonly #moved = new Map<TableViewportAttribute, string>()
  readonly #stickyRegion = new Map<StickyRegionAttribute, string>()
  #mutations: MutationObserver | undefined
  #parseWait: AbortController | undefined
  #releaseRecords: (() => void) | undefined
  #resize: ResizeObserver | undefined
  #syncing = false
  #viewport: HTMLElement | undefined
  #visible: boolean | undefined

  /** The generated viewport carries the table classes while the cue is on. */
  protected override get classNameTarget(): HTMLElement {
    return this.#viewport ?? this
  }

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      this.#sync()
    })
  }

  override disconnectedCallback() {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#unbind()

    this.#stopRecords()
  }

  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previous, value)

    // Moving attributes between the host and the viewport re-enters this callback; ignore those changes.
    if (this.#syncing || previous === value || !this.isConnected || this.#parseWait) return

    if (name === 'layout' || name === 'scroll-cue') {
      this.#sync()

      return
    }

    if (this.#viewport && isTableViewportAttribute(name) && typeof value === 'string') {
      this.#moveHostAttributes()

      this.#applyViewportAttributes()

      return
    }

    if (!this.#viewport && (name === 'sticky-header' || isTableViewportAttribute(name))) this.#syncStickyRegion()
  }

  #sync(): void {
    this.#syncRecords()

    const label = readScrollCueLabel(this)

    if (label === undefined || this.getAttribute('layout') === 'records') {
      this.#unwrap()

      this.#syncStickyRegion()

      return
    }

    // The viewport takes the region semantics, so the host's defaults must not move there as authored.
    this.#syncStickyRegion(false)

    if (!this.#viewport) this.#wrap()

    // The viewport is the table slot while the cue is on, as in the Astro and React markup.
    if (this.dataset.slot === 'table') delete this.dataset.slot

    if (this.#cueLabel && this.#cueLabel.textContent !== label) this.#cueLabel.textContent = label

    this.#moveHostAttributes()

    this.#applyViewportAttributes()

    this.#bind()
  }

  #syncStickyRegion(active = hasStickyHeader(this)): void {
    this.#syncing = true

    try {
      syncStickyRegion(this, this.#stickyRegion, active)
    } finally {
      this.#syncing = false
    }
  }

  #syncRecords(): void {
    if (this.getAttribute('layout') !== 'records') {
      this.#stopRecords()

      return
    }

    this.#releaseRecords ??= bindLumenRecordTable(this)
  }

  #stopRecords(): void {
    this.#releaseRecords?.()

    this.#releaseRecords = undefined
  }

  #wrap(): void {
    const ownerDocument = this.ownerDocument
    const cue = ownerDocument.createElement('div')
    const cueLabel = ownerDocument.createElement('span')
    const viewport = ownerDocument.createElement('div')

    cue.className = 'ui-scroll-cue'
    cue.dataset.scrollCueMessage = ''
    cue.dataset.slot = 'scroll-cue'
    cue.hidden = true
    cue.id = createId('ui-scroll-cue')
    cue.innerHTML = renderLumenIconDataSvg(MoveHorizontal)
    cue.append(cueLabel)

    viewport.dataset.scrollCueViewport = ''
    viewport.dataset.slot = 'table'
    viewport.append(...this.childNodes)

    this.replaceChildren(cue, viewport)
    this.classList.add('ui-table-scroll')
    this.dataset.uiScrollCue = ''

    this.#cue = cue
    this.#cueLabel = cueLabel
    this.#viewport = viewport

    // Move the component classes from the host to the viewport.
    super.attributeChangedCallback()
  }

  #unwrap(): void {
    const viewport = this.#viewport

    if (!viewport) return

    this.#unbind()

    const nodes = [...viewport.childNodes]

    this.#cue?.remove()
    viewport.remove()
    this.append(...nodes)
    this.classList.remove('ui-table-scroll')
    delete this.dataset.uiScrollCue

    if (!this.hasAttribute('data-slot')) this.dataset.slot = 'table'

    this.#cue = undefined
    this.#cueLabel = undefined
    this.#viewport = undefined

    this.#syncing = true

    try {
      for (const [name, value] of this.#moved) this.setAttribute(name, value)
    } finally {
      this.#syncing = false
    }

    this.#moved.clear()

    super.attributeChangedCallback()
  }

  /** Take the region attributes the author set on the host; the viewport carries them instead. */
  #moveHostAttributes(): void {
    this.#syncing = true

    try {
      for (const name of tableViewportAttributes) {
        const value = this.getAttribute(name)

        if (value === null) continue

        this.#moved.set(name, value)

        this.removeAttribute(name)
      }
    } finally {
      this.#syncing = false
    }
  }

  #applyViewportAttributes(): void {
    const viewport = this.#viewport

    if (!viewport) return

    const label = this.#moved.get('aria-label')
    const labelledBy = this.#moved.get('aria-labelledby')
    const describedBy = new Set(this.#moved.get('aria-describedby')?.split(/\s+/u).filter(Boolean))

    viewport.setAttribute('role', this.#moved.get('role') ?? 'region')
    viewport.setAttribute('tabindex', this.#moved.get('tabindex') ?? '0')

    if (label !== undefined) viewport.setAttribute('aria-label', label)
    else if (labelledBy?.trim()) viewport.removeAttribute('aria-label')
    else viewport.setAttribute('aria-label', 'Table')

    if (labelledBy === undefined) viewport.removeAttribute('aria-labelledby')
    else viewport.setAttribute('aria-labelledby', labelledBy)

    if (this.#visible && this.#cue) describedBy.add(this.#cue.id)

    if (describedBy.size) viewport.setAttribute('aria-describedby', [...describedBy].join(' '))
    else viewport.removeAttribute('aria-describedby')
  }

  #bind(): void {
    if (this.#bound) return

    this.#bound = true

    if (typeof ResizeObserver !== 'undefined') {
      this.#resize = new ResizeObserver(() => {
        this.#schedule()
      })
    }

    this.#observeContent()

    // Children a framework appends after the cue is on belong inside the viewport.
    this.#mutations = new MutationObserver(() => {
      this.#adoptChildren()
    })

    this.#mutations.observe(this, { childList: true })

    this.#measure()
  }

  #unbind(): void {
    this.#bound = false

    this.#resize?.disconnect()

    this.#resize = undefined

    this.#mutations?.disconnect()

    this.#mutations = undefined

    if (this.#frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.#frame)

    this.#frame = 0

    const viewport = this.#viewport
    const cue = this.#cue

    if (viewport && cue) {
      cue.hidden = true

      updateScrollCueDescription(viewport, cue.id, false)
    }

    this.#visible = undefined
  }

  #observeContent(): void {
    const viewport = this.#viewport
    const resize = this.#resize

    if (!viewport || !resize) return

    resize.disconnect()

    resize.observe(viewport)

    const table = viewport.querySelector('table')

    if (table) resize.observe(table)
  }

  #adoptChildren(): void {
    const viewport = this.#viewport

    if (!viewport) return

    const nodes = [...this.childNodes].filter(node => node !== this.#cue && node !== viewport)

    if (!nodes.length) return

    viewport.append(...nodes)

    this.#observeContent()

    this.#schedule()
  }

  #schedule(): void {
    if (this.#frame) return

    if (typeof requestAnimationFrame !== 'function') {
      this.#measure()

      return
    }

    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0

      this.#measure()
    })
  }

  /** Show the cue only while the table overflows its viewport, as the Astro scroll-cue controller does. */
  #measure(): void {
    const viewport = this.#viewport
    const cue = this.#cue

    if (!viewport || !cue || !this.isConnected) return

    const width = viewport.clientWidth
    const visible = width > 0 && viewport.scrollWidth > width + 1

    if (visible === this.#visible) return

    this.#visible = visible

    cue.hidden = !visible

    updateScrollCueDescription(viewport, cue.id, visible)
  }
}

const readDataTableLoadingRows = (element: Element): number => {
  const value = element.getAttribute('loading-rows')?.trim()
  const count = value ? Number(value) : Number.NaN

  return Number.isFinite(count)
    ? Math.min(lumenDataTableDefaults.maxLoadingRows, Math.max(0, Math.trunc(count)))
    : lumenDataTableDefaults.loadingRows
}

/** Secondary values repeated under the title; empty values are skipped, since CSS draws separators. */
const createDataTableFoldedMeta = (
  ownerDocument: Document,
  row: LumenDataTableRow,
  columns: readonly LumenDataTableColumn[]
): HTMLSpanElement | undefined => {
  const values = columns.map(column => formatLumenDataTableCell(row[column.key])).filter(value => value !== '')

  if (!values.length) return undefined

  const meta = ownerDocument.createElement('span')

  meta.className = 'ui-table__meta ui-table__narrow'

  for (const text of values) {
    const value = ownerDocument.createElement('span')

    value.textContent = text

    meta.append(value)
  }

  return meta
}

class LumenDataTableBehaviorElement extends LumenElement {
  static override config = {
    ...elementConfigs.DataTable,
    observedAttributes: [
      ...observedAttributeNames,
      'sorting',
      'columns',
      'rows',
      'loading',
      'loading-label',
      'loading-rows',
      'sticky-header',
      'aria-label',
      'aria-labelledby'
    ]
  }

  private abortController: AbortController | undefined
  private sortingController: LumenDataTableSortingController | undefined
  #busy = false
  #columns: readonly LumenDataTableColumn[] | undefined
  #rows: readonly LumenDataTableRow[] | undefined
  #status: HTMLSpanElement | undefined
  readonly #stickyRegion = new Map<StickyRegionAttribute, string>()
  #syncingRegion = false

  get columns(): readonly LumenDataTableColumn[] {
    return this.#columns ?? parseLumenDataTableColumns(this.getAttribute('columns'))
  }

  set columns(value: readonly LumenDataTableColumn[]) {
    this.#columns = parseLumenDataTableColumns(value)
    this.#refreshData()
  }

  get rows(): readonly LumenDataTableRow[] {
    return this.#rows ?? parseLumenDataTableRows(this.getAttribute('rows'))
  }

  set rows(value: readonly LumenDataTableRow[]) {
    this.#rows = parseLumenDataTableRows(value)
    this.#refreshData()
  }

  #refreshData(): void {
    // An upgrade reports authored attributes before connectedCallback, which renders and sets up the
    // table itself, so skip the duplicate render and setup until then.
    if (!this.isConnected || !this.abortController) return
    this.abortController.abort()
    this.#renderData()
    this.#syncLoading()
    this.abortController = new AbortController()
    this.#setupDataTable(this.abortController.signal)
  }

  /** `columns` (attribute or property) switches from authored children to generated rows. */
  get #isDataDriven(): boolean {
    return this.#columns !== undefined || this.hasAttribute('columns')
  }

  get #isSelectable(): boolean {
    return this.dataset.uiDatatableSelectable === 'true' || this.hasAttribute('selectable')
  }

  #renderData(): void {
    if (!this.#isDataDriven) return

    const columns = this.columns
    const rows = this.rows
    const slots = resolveLumenTableRecordSlots(columns)
    const titleIndex = slots.indexOf('title')
    // Without a title nothing repeats secondary values, so secondary columns stay visible.
    const hasTitle = titleIndex !== -1
    // The title cell repeats the other secondary values for narrow layouts, which hide those columns.
    const folded = columns.filter((column, index) => column.secondary === true && index !== titleIndex)
    const selected = new Set(
      [...this.querySelectorAll<HTMLTableRowElement>('tbody tr[data-state="selected"]')].map(row => row.dataset.value)
    )
    const table = this.ownerDocument.createElement('table')
    table.className = 'ui-table'
    table.setAttribute('role', 'table')
    const header = table.createTHead()
    header.setAttribute('role', 'rowgroup')
    const headRow = header.insertRow()
    headRow.setAttribute('role', 'row')
    for (const [index, column] of columns.entries()) {
      const cell = this.ownerDocument.createElement('th')
      cell.classList.add(...getLumenTableHeaderClasses(slots[index], column.secondary, hasTitle))
      cell.scope = 'col'
      cell.setAttribute('role', 'columnheader')
      cell.textContent = getLumenDataTableColumnTitle(column)
      cell.dataset.numeric = String(resolveLumenTableNumeric(column.numeric, column.sort))
      cell.dataset.uiDatatableSortKey = column.key
      if (column.sort) cell.dataset.uiDatatableSortType = column.sort
      if (column.sortable) cell.dataset.uiDatatableSortable = 'true'
      headRow.append(cell)
    }
    const body = table.createTBody()
    body.setAttribute('role', 'rowgroup')
    for (const [index, row] of rows.entries()) {
      const record = body.insertRow()
      const value = resolveLumenDataTableRecordValue(row, index)
      record.setAttribute('role', 'row')
      record.dataset.value = value
      record.dataset.uiDatatableRow = ''
      const first = columns[0]
      record.dataset.uiDatatableRowLabel = first ? formatLumenDataTableCell(row[first.key]) || value : value
      if (selected.has(value)) record.dataset.state = 'selected'
      for (const [columnIndex, column] of columns.entries()) {
        const cell = record.insertCell()
        cell.classList.add(...getLumenTableCellClasses(slots[columnIndex], column.secondary, hasTitle))
        cell.setAttribute('role', 'cell')
        cell.dataset.numeric = String(resolveLumenTableNumeric(column.numeric, column.sort))
        const sortValue = getLumenDataTableCellSortValue(row[column.key])
        cell.dataset.sortValue = sortValue ?? formatLumenDataTableCell(row[column.key])
        if (this.getAttribute('layout') === 'records') {
          const label = this.ownerDocument.createElement('span')
          label.className = 'ui-table__label'
          label.setAttribute('aria-hidden', 'true')
          label.textContent = getLumenDataTableColumnTitle(column)
          cell.append(label)
        }
        const content = this.ownerDocument.createElement('div')
        content.className = 'ui-table__value'
        content.textContent = formatLumenDataTableCell(row[column.key])
        cell.append(content)
        const meta = columnIndex === titleIndex ? createDataTableFoldedMeta(this.ownerDocument, row, folded) : undefined
        if (meta) cell.append(meta)
      }
    }
    if (!rows.length && columns.length) this.#renderPlaceholderRows(body, columns, slots)
    // The status region stays mounted across renders; only the table is replaced.
    for (const child of [...this.childNodes]) if (child !== this.#status) child.remove()
    this.append(table)
  }

  /**
   * Zero rows render skeleton rows while loading, otherwise one empty-state row. Core's record-row
   * lookup skips both, so selection, sorting and counts ignore them.
   */
  #renderPlaceholderRows(
    body: HTMLTableSectionElement,
    columns: readonly LumenDataTableColumn[],
    slots: readonly (LumenTableRecordSlot | undefined)[]
  ): void {
    const selectable = this.#isSelectable

    if (!isAttributeEnabled(this, 'loading')) {
      const row = body.insertRow()
      const cell = row.insertCell()

      row.setAttribute('role', 'row')
      cell.className = 'ui-table__empty'
      cell.setAttribute('role', 'cell')
      cell.colSpan = columns.length + (selectable ? 1 : 0)
      cell.textContent = readLumenTextAttribute(this, 'empty-label') ?? lumenDataTableDefaults.emptyLabel

      return
    }

    // The body is hidden from assistive technology, so its placeholder rows need no table roles.
    body.setAttribute('aria-hidden', 'true')

    const hasTitle = slots.includes('title')

    for (let index = 0; index < readDataTableLoadingRows(this); index += 1) {
      const row = body.insertRow()

      row.className = 'ui-table__skeleton-row'

      if (selectable) this.#appendSkeletonCell(row, ['ui-data-table__selection'])

      // Column classes keep each placeholder cell aligned with its header in every layout.
      for (const [columnIndex, column] of columns.entries()) {
        this.#appendSkeletonCell(row, getLumenTableCellClasses(slots[columnIndex], column.secondary, hasTitle))
      }
    }
  }

  #appendSkeletonCell(row: HTMLTableRowElement, classNames: readonly string[]): void {
    const cell = row.insertCell()
    const skeleton = this.ownerDocument.createElement('span')

    cell.classList.add(...classNames)
    skeleton.className = 'ui-skeleton ui-skeleton--text'
    cell.append(skeleton)
  }

  /**
   * `loading` sets `aria-busy` and fills the visually hidden status before the table. The status
   * stays mounted while idle, because assistive technology may skip a live region inserted with
   * its text.
   */
  #syncLoading(): void {
    const loading = isAttributeEnabled(this, 'loading')

    if (loading) this.setAttribute('aria-busy', 'true')
    else if (this.#busy) this.removeAttribute('aria-busy')

    this.#busy = loading

    const status = this.#status ?? this.ownerDocument.createElement('span')
    const label = loading ? (readLumenTextAttribute(this, 'loading-label') ?? lumenDataTableDefaults.loadingLabel) : ''

    status.className = 'ui-sr-only'
    status.setAttribute('role', 'status')

    if (status.textContent !== label) status.textContent = label

    this.#status = status

    if (this.firstChild !== status) this.prepend(status)
  }

  get sorting(): LumenDataTableSort[] {
    return parseLumenDataTableSorting(this.getAttribute('sorting'))
  }

  set sorting(value: readonly LumenDataTableSort[]) {
    if (this.sortingController) this.sortingController.setSorting(value)
    else this.setAttribute('sorting', JSON.stringify(parseLumenDataTableSorting(value)))
  }

  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previous, value)

    if (previous === value) return
    if (name === 'sticky-header' || name === 'aria-label' || name === 'aria-labelledby') {
      if (this.isConnected) this.#syncStickyRegion()

      return
    }
    if (name === 'loading' || name === 'loading-label' || name === 'loading-rows' || name === 'empty-label') {
      // Only an empty data-driven table renders placeholder rows; otherwise the status is enough.
      if (this.#isDataDriven && this.rows.length === 0) this.#refreshData()
      else if (this.isConnected) this.#syncLoading()

      return
    }
    if (name === 'columns' || name === 'rows' || name === 'layout') this.#refreshData()
    if (name !== 'sorting' || !this.sortingController) return
    if (JSON.stringify(this.sortingController.sorting) === value) return

    this.sortingController.setSorting(parseLumenDataTableSorting(value))
  }

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    if (this.hasAttribute('selectable') && this.dataset.uiDatatableSelectable !== 'true') {
      this.dataset.uiDatatableSelectable = 'true'
    }

    if (this.hasAttribute('name') && !this.dataset.uiDatatableName) {
      this.dataset.uiDatatableName = this.getAttribute('name') ?? ''
    }

    this.abortController?.abort()
    this.#renderData()
    this.#syncLoading()
    this.#syncStickyRegion()

    this.abortController = new AbortController()

    this.#setupDataTable(this.abortController.signal)
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }

  /** A sticky header makes the root a focusable, named region, as on `<lumen-table>`. */
  #syncStickyRegion(): void {
    if (this.#syncingRegion) return

    this.#syncingRegion = true

    try {
      syncStickyRegion(this, this.#stickyRegion, hasStickyHeader(this))
    } finally {
      this.#syncingRegion = false
    }
  }

  #setupDataTable(signal: AbortSignal): void {
    const table = this.querySelector<HTMLTableElement>('table')

    if (!table) return

    this.#setupSelection(table, signal)

    this.#setupSorting(table, signal)

    const expansion = createLumenDataTableExpansionController(this, table)

    signal.addEventListener(
      'abort',
      () => {
        expansion.destroy()
      },
      { once: true }
    )
  }

  #setupSorting(table: HTMLTableElement, signal: AbortSignal): void {
    const sorting = createLumenDataTableSortingController(this, table, 'sorting')

    this.sortingController = sorting
    signal.addEventListener(
      'abort',
      () => {
        sorting.destroy()
        this.sortingController = undefined
      },
      { once: true }
    )
  }

  #setupSelection(table: HTMLTableElement, signal: AbortSignal): void {
    if (!this.#isSelectable) return

    const headRow = table.tHead?.rows[0]
    const body = table.tBodies[0]

    if (!headRow || !body) return

    const selectAll = this.#ensureSelectAll(table, headRow)

    for (const [index, row] of getDataTableRows(table).entries()) {
      const checkbox = this.#ensureRowSelect(row, index)

      checkbox.addEventListener(
        'change',
        () => {
          this.#syncSelection(table, selectAll, true)
        },
        { signal }
      )
    }

    selectAll.addEventListener(
      'change',
      () => {
        for (const checkbox of table.querySelectorAll<HTMLInputElement>('[data-ui-datatable-row-select]')) {
          checkbox.checked = selectAll.checked
        }

        this.#syncSelection(table, selectAll, true)
      },
      { signal }
    )

    const form = this.closest('form')

    form?.addEventListener(
      'reset',
      event => {
        globalThis.setTimeout(() => {
          if (signal.aborted || event.defaultPrevented || !this.isConnected || this.closest('form') !== form) return

          this.#syncSelection(table, selectAll, true)
        })
      },
      { signal }
    )

    this.#syncSelection(table, selectAll)
  }

  #ensureSelectAll(table: HTMLTableElement, headRow: HTMLTableRowElement): HTMLInputElement {
    const existing = headRow.querySelector<HTMLInputElement>('[data-ui-datatable-select-all]')

    if (existing) return existing

    const headerCell = document.createElement('th')
    const selectAll = document.createElement('input')

    headerCell.className = 'ui-data-table__selection'
    headerCell.setAttribute('role', 'columnheader')

    headerCell.scope = 'col'

    selectAll.type = 'checkbox'

    selectAll.className = 'ui-data-table__checkbox'

    selectAll.dataset.uiDatatableSelectAll = ''

    selectAll.setAttribute('aria-label', 'Select all rows')

    headerCell.append(selectAll)

    headRow.prepend(headerCell)

    widenLumenDataTableDetailRows(table)

    return selectAll
  }

  #ensureRowSelect(row: HTMLTableRowElement, index: number): HTMLInputElement {
    const existing = row.querySelector<HTMLInputElement>('[data-ui-datatable-row-select]')

    row.dataset.uiDatatableRow = ''

    row.dataset.value = getDataTableRowValue(row, index)

    if (existing) return existing

    const cell = document.createElement('td')
    const checkbox = document.createElement('input')

    // Authored aria-selected is still read as a legacy seed, then removed by the first sync.
    const selected = row.dataset.state === 'selected' || row.getAttribute('aria-selected') === 'true'

    cell.className = 'ui-data-table__selection'
    cell.setAttribute('role', 'cell')

    checkbox.type = 'checkbox'

    checkbox.className = 'ui-data-table__checkbox'

    checkbox.dataset.uiDatatableRowSelect = ''

    checkbox.checked = selected

    checkbox.defaultChecked = selected

    const label = row.dataset.uiDatatableRowLabel?.trim()

    checkbox.setAttribute('aria-label', label ? `Select row: ${label}` : `Select row ${String(index + 1)}`)

    cell.append(checkbox)

    row.prepend(cell)

    return checkbox
  }

  #syncSelection(table: HTMLTableElement, selectAll: HTMLInputElement, dispatch = false): void {
    const rows = getDataTableRows(table)
    const selectedValues: string[] = []

    for (const [index, row] of rows.entries()) {
      const checkbox = row.querySelector<HTMLInputElement>('[data-ui-datatable-row-select]')

      const selected = checkbox?.checked === true

      // aria-selected is only valid on grid rows; this is a static table, so data-state carries selection.
      row.removeAttribute('aria-selected')

      if (selected) {
        row.dataset.state = 'selected'

        selectedValues.push(getDataTableRowValue(row, index))
      } else {
        delete row.dataset.state
      }
    }

    selectAll.checked = rows.length > 0 && selectedValues.length === rows.length

    // Matches Astro, React and Dioxus: with no records there is nothing to select.
    selectAll.disabled = rows.length === 0

    selectAll.indeterminate = selectedValues.length > 0 && selectedValues.length < rows.length

    this.#syncSelectionInputs(selectedValues)

    if (dispatch) {
      const detail = { values: selectedValues }

      this.dispatchEvent(
        new CustomEvent('ui:data-table-selection-change', {
          bubbles: true,
          detail
        })
      )
    }
  }

  #syncSelectionInputs(selectedValues: string[]): void {
    const name = this.dataset.uiDatatableName
    let inputs = this.querySelector<HTMLElement>('[data-ui-datatable-inputs]')

    if (name) {
      if (!inputs) {
        inputs = document.createElement('div')

        inputs.hidden = true

        inputs.dataset.uiDatatableInputs = ''

        this.append(inputs)
      }

      inputs.replaceChildren(
        ...selectedValues.map(value => {
          const input = document.createElement('input')

          input.type = 'hidden'

          input.name = name

          input.value = value

          return input
        })
      )
    } else {
      inputs?.replaceChildren()
    }
  }
}

type ThemeBuilderOutput = HTMLTextAreaElement | HTMLOutputElement | LumenTextareaFormControlElement

/**
 * A Lumen Textarea takes a current value only once it holds its native control. A clone copies the
 * control child but takes it only when it connects, so the child alone doesn't count. Copies of Lumen
 * share the record of which Textareas hold their control.
 */
const textareaControlReady = (output: ThemeBuilderOutput): boolean => hasScalarFormControl(output)

type DefinitionRegistry = Pick<CustomElementRegistry, 'whenDefined'>

const isDefinitionRegistry = (value: unknown): value is DefinitionRegistry =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'whenDefined') === 'function'

/** The registry that upgrades an element: its scoped registry where the browser has them, else the global one. */
const registryOf = (element: Element): DefinitionRegistry => {
  const scoped: unknown = Reflect.get(element, 'customElementRegistry')

  return isDefinitionRegistry(scoped) ? scoped : customElements
}

/** An upgraded Textarea from another copy of Lumen, which may be too old to report its control. */
const otherCopyTextarea = (output: ThemeBuilderOutput): boolean =>
  !(output instanceof LumenScalarFormControlElement) && Reflect.has(output, 'value')

/**
 * Whether a Textarea holds its control once every element connecting with the builder has connected.
 * By then a Textarea from an older copy of Lumen has taken its control child, so the child shows it.
 */
const textareaControlShown = (output: ThemeBuilderOutput): boolean =>
  textareaControlReady(output) ||
  (otherCopyTextarea(output) && output.querySelector(':scope > [data-ui-element-control]') !== null)

class LumenThemeBuilderBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private currentExportFormat: LumenThemeBuilderExportFormat = 'css'
  private currentExportValue = ''
  private currentScheme: LumenThemeBuilderScheme = 'light'
  private currentTokens: LumenThemeTokens | null = null
  /** The output that receives the export once Textarea registers; the latest one wins. */
  private pendingTextareaOutput: ThemeBuilderOutput | null = null

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.#setupThemeBuilder(this.abortController.signal)
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }

  #setupThemeBuilder(signal: AbortSignal): void {
    const brandHue = this.querySelector<HTMLInputElement>('[data-ui-theme-brand-hue]')

    const brandHueNumber = this.querySelector<HTMLInputElement>('[data-ui-theme-brand-hue-number]')

    const accentHue = this.querySelector<HTMLInputElement>('[data-ui-theme-accent-hue]')

    const accentHueNumber = this.querySelector<HTMLInputElement>('[data-ui-theme-accent-hue-number]')

    const primaryColor = this.querySelector<HTMLInputElement>('[data-ui-theme-primary-color]')

    const primaryHex = this.querySelector<HTMLInputElement>('[data-ui-theme-primary-hex]')

    const secondaryColor = this.querySelector<HTMLInputElement>('[data-ui-theme-secondary-color]')

    const secondaryHex = this.querySelector<HTMLInputElement>('[data-ui-theme-secondary-hex]')

    const exportButton = this.querySelector<HTMLButtonElement>('[data-ui-theme-export]')

    const output = this.querySelector<ThemeBuilderOutput>('[data-ui-theme-output]')

    const exportFormatButtons = [...this.querySelectorAll<HTMLButtonElement>('[data-ui-theme-export-format]')]

    const modeButtons = [...this.querySelectorAll<HTMLButtonElement>('[data-ui-theme-mode]')]

    const schemeButtons = [...this.querySelectorAll<HTMLButtonElement>('[data-ui-theme-scheme]')]

    const presetButtons = [...this.querySelectorAll<HTMLButtonElement>('[data-ui-theme-preset]')]
    const initialPreset = this.getAttribute('data-ui-theme-preset')
    let currentPreset = initialPreset === 'custom' ? null : initialPreset

    for (const button of presetButtons) {
      button.setAttribute(
        'aria-pressed',
        String(button.getAttribute('data-ui-theme-preset') === (currentPreset ?? 'custom'))
      )
    }

    this.#setPressedState(presetButtons, 'data-ui-theme-preset', currentPreset ?? 'custom')

    const importButton = this.querySelector<HTMLButtonElement>('[data-ui-theme-import]')

    const checkContrastButton = this.querySelector<HTMLButtonElement>('[data-ui-theme-check-contrast]')

    const scoreElement = this.querySelector<HTMLElement>('[data-ui-theme-contrast-score]')

    const statusElement = this.querySelector<HTMLElement>('[data-ui-theme-contrast-status]')

    this.currentExportFormat = coerceThemeBuilderExportFormat(
      this.#getButtonValue(exportFormatButtons, 'data-ui-theme-export-format', 'css')
    )

    this.currentScheme = coerceThemeBuilderScheme(
      this.#getButtonValue(schemeButtons, 'data-ui-theme-scheme', this.#getDefaultScheme())
    )

    const updateContrastUi = (tokens: LumenThemeTokens) => {
      if (!scoreElement && !statusElement) return

      const score = scoreThemeContrast(tokens, 'ink', 'canvas')

      if (scoreElement) scoreElement.textContent = String(score.ratio)

      if (statusElement) {
        statusElement.textContent = score.wcagAA ? 'Passes WCAG AA' : 'Fails WCAG AA'

        statusElement.dataset.status = score.wcagAA ? 'pass' : 'fail'
      }
    }

    const update = (dispatch = true): void => {
      const result = createThemeBuilderTokens({
        preset: currentPreset,
        fontFamily: this.querySelector<HTMLSelectElement>('[data-ui-theme-font-family]')?.value ?? null,
        elevation: this.querySelector<HTMLSelectElement>('[data-ui-theme-elevation]')?.value ?? null,
        radiusScale: this.querySelector<HTMLInputElement>('[data-ui-theme-radius-scale]')?.value ?? null,
        spacingScale: this.querySelector<HTMLInputElement>('[data-ui-theme-spacing-scale]')?.value ?? null,
        borderWidth: this.querySelector<HTMLInputElement>('[data-ui-theme-border-width]')?.value ?? null,
        accentHue: accentHue?.value ?? accentHueNumber?.value ?? this.getAttribute('data-ui-theme-accent-hue') ?? null,
        hue: brandHue?.value ?? brandHueNumber?.value ?? this.getAttribute('data-ui-theme-brand-hue') ?? null,
        mode: this.#getButtonValue(modeButtons, 'data-ui-theme-mode', 'generated'),
        primaryColor: primaryHex?.value ?? primaryColor?.value ?? null,
        scheme: this.currentScheme,
        secondaryColor: secondaryHex?.value ?? secondaryColor?.value ?? null
      })

      this.currentScheme = result.scheme

      this.currentTokens = result.tokens

      const target = this.#getTarget()

      if (target) {
        this.#applyTokens(target, result.tokens, result.scheme)
      }

      this.#writeExport(output)

      updateContrastUi(result.tokens)

      if (dispatch) {
        this.dispatchEvent(
          new CustomEvent('ui:theme-change', {
            bubbles: true,
            detail: result
          })
        )
      }
    }

    for (const input of this.querySelectorAll<HTMLInputElement>(
      '[data-ui-theme-radius-scale], [data-ui-theme-spacing-scale], [data-ui-theme-border-width], [data-ui-theme-font-family], [data-ui-theme-elevation]'
    )) {
      input.addEventListener(
        'input',
        () => {
          update()
        },
        { signal }
      )
    }

    this.#bindHueInputs(brandHue, brandHueNumber, update, signal)

    this.#bindHueInputs(accentHue, accentHueNumber, update, signal)

    this.#bindHexInputs(primaryColor, primaryHex, update, signal)

    this.#bindHexInputs(secondaryColor, secondaryHex, update, signal)

    for (const button of exportFormatButtons) {
      button.addEventListener(
        'click',
        () => {
          this.currentExportFormat = coerceThemeBuilderExportFormat(button.getAttribute('data-ui-theme-export-format'))

          this.#setPressedState(exportFormatButtons, 'data-ui-theme-export-format', this.currentExportFormat)

          this.#writeExport(output)
        },
        { signal }
      )
    }

    for (const button of modeButtons) {
      button.addEventListener(
        'click',
        () => {
          this.#setPressedState(
            modeButtons,
            'data-ui-theme-mode',
            coerceThemeBuilderMode(button.getAttribute('data-ui-theme-mode'))
          )

          update()
        },
        { signal }
      )
    }

    for (const button of presetButtons) {
      button.addEventListener(
        'click',
        () => {
          currentPreset =
            button.getAttribute('data-ui-theme-preset') === 'custom'
              ? null
              : coerceThemePreset(button.getAttribute('data-ui-theme-preset'))

          this.#setPressedState(presetButtons, 'data-ui-theme-preset', currentPreset ?? 'custom')

          update()
        },
        { signal }
      )
    }

    for (const button of schemeButtons) {
      button.addEventListener(
        'click',
        () => {
          this.currentScheme = coerceThemeBuilderScheme(button.getAttribute('data-ui-theme-scheme'))

          this.#setPressedState(schemeButtons, 'data-ui-theme-scheme', this.currentScheme)

          update()
        },
        { signal }
      )
    }

    exportButton?.addEventListener(
      'click',
      () => {
        if (this.currentTokens) {
          this.#writeExport(output)
        } else {
          update(false)
        }

        // Both paths above generate the export. A Textarea that isn't ready yet takes it later, so its
        // field may still hold older text.
        const value = this.currentExportValue

        try {
          navigator.clipboard.writeText(value).catch(() => null)
        } catch {
          // Clipboard access is optional; export events still dispatch when unavailable.
        }

        this.dispatchEvent(
          new CustomEvent('ui:theme-export', {
            bubbles: true,
            detail: {
              css: this.currentExportFormat === 'css' ? value : undefined,
              format: this.currentExportFormat,
              tokens: this.currentTokens,
              value
            }
          })
        )
      },
      { signal }
    )

    importButton?.addEventListener(
      'click',
      () => {
        const value = output?.value || ''

        if (!value) return

        const parsed = parseThemeCss(value)

        if (Object.keys(parsed).length === 0) return

        this.currentTokens = parsed

        const target = this.#getTarget()

        if (target) {
          this.#applyTokens(target, this.currentTokens, this.currentScheme)
        }

        this.#writeExport(output)

        updateContrastUi(this.currentTokens)

        this.dispatchEvent(
          new CustomEvent('ui:theme-change', {
            bubbles: true,
            detail: {
              accentHue: 0,
              hue: 0,
              mode: 'manual',
              scheme: this.currentScheme,
              tokens: this.currentTokens
            }
          })
        )
      },
      { signal }
    )

    checkContrastButton?.addEventListener(
      'click',
      () => {
        if (!this.currentTokens) return

        this.currentTokens = tuneThemeContrast(this.currentTokens, 'ink', 'canvas')

        const target = this.#getTarget()

        if (target) {
          this.#applyTokens(target, this.currentTokens, this.currentScheme)
        }

        this.#writeExport(output)

        updateContrastUi(this.currentTokens)

        this.dispatchEvent(
          new CustomEvent('ui:theme-change', {
            bubbles: true,
            detail: {
              accentHue: 0,
              hue: 0,
              mode: 'manual',
              scheme: this.currentScheme,
              tokens: this.currentTokens
            }
          })
        )
      },
      { signal }
    )

    update(false)
  }

  #getDefaultScheme(): LumenThemeBuilderScheme {
    return document.documentElement.dataset.theme?.includes('dark') ? 'dark' : 'light'
  }

  #getTarget(): HTMLElement | null {
    const selector = this.dataset.uiThemeTarget

    if (!selector) return document.documentElement

    try {
      return document.querySelector<HTMLElement>(selector)
    } catch {
      return null
    }
  }

  #getButtonValue(buttons: HTMLButtonElement[], attribute: string, fallback: string): string {
    const activeButton = buttons.find(
      button => button.getAttribute('aria-selected') === 'true' || button.getAttribute('aria-pressed') === 'true'
    )

    return activeButton?.getAttribute(attribute) ?? this.getAttribute(attribute) ?? fallback
  }

  #setPressedState(buttons: HTMLButtonElement[], attribute: string, value: string): void {
    for (const button of buttons) {
      const isPressed = button.getAttribute(attribute) === value

      if (button.hasAttribute('aria-pressed')) {
        button.setAttribute('aria-pressed', String(isPressed))
      }

      button.classList.toggle('ui-button--secondary', isPressed)

      button.classList.toggle('ui-button--outline', !isPressed)
    }
  }

  #bindHueInputs(
    range: HTMLInputElement | null,
    number: HTMLInputElement | null,
    onChange: () => void,
    signal: AbortSignal
  ): void {
    const sync = (source: HTMLInputElement, target: HTMLInputElement | null): void => {
      if (target) {
        target.value = source.value
      }

      onChange()
    }

    range?.addEventListener(
      'input',
      () => {
        sync(range, number)
      },
      { signal }
    )

    number?.addEventListener(
      'input',
      () => {
        sync(number, range)
      },
      { signal }
    )
  }

  #bindHexInputs(
    color: HTMLInputElement | null,
    text: HTMLInputElement | null,
    onChange: () => void,
    signal: AbortSignal
  ): void {
    color?.addEventListener(
      'input',
      () => {
        if (text) {
          text.value = color.value

          text.removeAttribute('aria-invalid')
        }

        onChange()
      },
      { signal }
    )

    text?.addEventListener(
      'input',
      () => {
        const normalized = normalizeThemeBuilderHex(text.value)

        if (normalized) {
          if (color) color.value = normalized

          text.removeAttribute('aria-invalid')

          onChange()
        } else {
          text.setAttribute('aria-invalid', 'true')
        }
      },
      { signal }
    )
  }

  #applyTokens(target: HTMLElement, tokens: LumenThemeTokens, scheme: LumenThemeBuilderScheme): void {
    target.style.colorScheme = scheme

    for (const [token, value] of Object.entries(tokens)) {
      target.style.setProperty(`--${token}`, value)
    }
  }

  #writeExport(output: ThemeBuilderOutput | null): void {
    if (!this.currentTokens) return

    this.currentExportValue = exportThemeBuilderValue(this.currentTokens, this.currentScheme, this.currentExportFormat)

    if (output?.localName === 'lumen-textarea' && !textareaControlReady(output)) {
      this.#writeExportOnUpgrade(output).catch(() => undefined)

      return
    }

    // The current output takes this export, so a former output still waiting for Textarea gets none.
    this.pendingTextareaOutput = null

    if (output) output.value = this.currentExportValue
  }

  /**
   * Textarea may register after the builder, in any registry, or connect after it when both connect
   * together. Before its control exists, a value lands in its value attribute, the authored reset
   * default, so wait for the control and write the latest export as the current value instead.
   */
  async #writeExportOnUpgrade(output: ThemeBuilderOutput): Promise<void> {
    // A replacement output, such as one found after the builder reconnects, takes the pending write.
    this.pendingTextareaOutput = output

    if (otherCopyTextarea(output)) {
      // A Textarea from another copy of Lumen has already upgraded and connects with the builder, so
      // check it once that has finished.
      await Promise.resolve()
    } else {
      await new Promise<void>(resolve => {
        // A Lumen Textarea reports when it takes its control, in any registry, so the write lands
        // before anything awaiting its definition runs.
        onScalarFormControlReady(output, resolve)

        // An older copy of Lumen doesn't report it. A Textarea it defines, in the registry that
        // holds the output, has taken its control once the definition settles.
        const wakeForOlderCopy = async (): Promise<void> => {
          await registryOf(output).whenDefined(output.localName)

          if (otherCopyTextarea(output)) resolve()
        }

        wakeForOlderCopy().catch(() => undefined)
      })
    }

    if (this.pendingTextareaOutput !== output) return

    this.pendingTextareaOutput = null

    // An output without its control yet, moved out of the builder, or disconnected with it, gets the
    // next export instead: reconnecting runs setup again once the output holds its control.
    if (textareaControlShown(output) && output.isConnected && this.contains(output))
      output.value = this.currentExportValue
  }
}

class LumenTooltipBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private showTimer: ReturnType<typeof globalThis.setTimeout> | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.#setupTooltip(this.abortController.signal)
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    this.#clearTimer()
  }

  #setupTooltip(signal: AbortSignal): void {
    const tip = this.querySelector<HTMLElement>('[role="tooltip"]')

    const trigger = this.querySelector<HTMLElement>(
      '[data-ui-tooltip-trigger], [data-ui-trigger], button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'
    )

    if (!tip) return

    if (trigger && !trigger.closest('[role="tooltip"]')) {
      if (!tip.id) {
        tip.id = createId('ui-tooltip')
      }

      const describedBy = new Set((trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean))

      describedBy.add(tip.id)

      trigger.setAttribute('aria-describedby', [...describedBy].join(' '))
    }

    const show = (delay: number): void => {
      this.#clearTimer()

      this.showTimer = globalThis.setTimeout(() => {
        tip.style.removeProperty('visibility')
      }, delay)
    }

    const hide = (): void => {
      this.#clearTimer()

      tip.style.visibility = 'hidden'
    }

    this.addEventListener(
      'mouseenter',
      () => {
        show(250)
      },
      { signal }
    )

    this.addEventListener('mouseleave', hide, { signal })

    this.addEventListener(
      'focusin',
      () => {
        show(0)
      },
      { signal }
    )

    this.addEventListener('focusout', hide, { signal })

    this.addEventListener(
      'keydown',
      event => {
        if (event.defaultPrevented || event.isComposing) return

        if (event.key === 'Escape' && getComputedStyle(tip).visibility !== 'hidden') {
          event.preventDefault()

          hide()
        }
      },
      { signal }
    )
  }

  #clearTimer(): void {
    if (!this.showTimer) return

    globalThis.clearTimeout(this.showTimer)

    this.showTimer = undefined
  }
}

class LumenToastViewportBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    normalizeToastViewport(this)

    installToastController()
  }
}

// Only a toast reacts to its announcement attributes; an authored `aria-live` or `role` overrides `announce`.
const toastObservedAttributeNames: string[] = [
  ...new Set<string>([...observedAttributeNames, 'announce', 'aria-live', 'role'])
]

class LumenToastBehaviorElement extends LumenElement {
  static override get observedAttributes(): string[] {
    return toastObservedAttributeNames
  }

  private abortController: AbortController | undefined
  #updatingAnnouncement = false
  #explicitLive: string | null | undefined
  #explicitRole: string | null | undefined

  #syncAnnouncement(): void {
    if (this.#updatingAnnouncement) return
    if (this.#explicitLive === undefined) this.#explicitLive = this.getAttribute('aria-live')
    if (this.#explicitRole === undefined) this.#explicitRole = this.getAttribute('role')
    const requested = this.#explicitLive ?? this.getAttribute('announce')
    const defaultAnnouncement = this.getAttribute('variant') === 'destructive' ? 'assertive' : 'polite'
    const announcement =
      requested === 'off' || requested === 'polite' || requested === 'assertive' ? requested : defaultAnnouncement
    this.#updatingAnnouncement = true
    try {
      setAttributeIfChanged(this, 'aria-live', announcement)
      setAttributeIfChanged(this, 'role', this.#explicitRole ?? getToastAnnouncementRole(announcement))
    } finally {
      this.#updatingAnnouncement = false
    }
  }

  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previous, value)
    if (previous === value || this.#updatingAnnouncement) return
    if (name === 'aria-live') this.#explicitLive = value ?? null
    if (name === 'role') this.#explicitRole = value ?? null
    if (this.isConnected && (name === 'announce' || name === 'aria-live' || name === 'role' || name === 'variant'))
      this.#syncAnnouncement()
  }

  override connectedCallback() {
    if (this.#explicitLive === undefined) this.#explicitLive = this.getAttribute('aria-live')
    if (this.#explicitRole === undefined) this.#explicitRole = this.getAttribute('role')
    super.connectedCallback()
    this.dataset.uiToast = ''
    this.#syncAnnouncement()

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.addEventListener(
      'keydown',
      event => {
        if (event.defaultPrevented || event.isComposing) return

        if (event.key !== 'Escape') return

        event.preventDefault()

        dismissToastElement(this)
      },
      { signal: this.abortController.signal }
    )
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    clearToastTimer(this)
  }
}

const resolveDroppedFiles = (files: FileList, multiple: boolean): FileList | null => {
  if (multiple || files.length <= 1) return files

  if (typeof DataTransfer !== 'function') return null

  try {
    const transfer = new DataTransfer()
    const firstFile = files[0]

    if (firstFile) transfer.items.add(firstFile)

    return transfer.files
  } catch {
    return null
  }
}

class LumenFileUploadBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    const input = this.querySelector<HTMLInputElement>('[data-ui-file-upload-input]')

    if (!input) return

    this.abortController = new AbortController()

    const files = this.querySelector<HTMLElement>('[data-ui-file-upload-files]')

    const renderFiles = (): void => {
      const count = input.files?.length ?? 0

      this.dataset.state = count ? 'selected' : 'idle'

      if (!files) return

      files.textContent =
        count > 1
          ? (this.getAttribute('selected-files-label')?.replaceAll('{count}', String(count)) ??
            `${count} files selected`)
          : (input.files?.[0]?.name ?? '')
    }

    input.addEventListener('change', renderFiles, {
      signal: this.abortController.signal
    })

    this.getRootNode().addEventListener(
      'reset',
      event => {
        setTimeout(() => {
          if (this.isConnected && event.target === input.form && !event.defaultPrevented) renderFiles()
        }, 0)
      },
      { capture: true, signal: this.abortController.signal }
    )

    this.addEventListener(
      'dragover',
      event => {
        if (input.matches(':disabled')) return

        event.preventDefault()

        this.dataset.state = 'drag-over'
      },
      { signal: this.abortController.signal }
    )

    this.addEventListener(
      'dragleave',
      event => {
        if (event.relatedTarget instanceof Node && this.contains(event.relatedTarget)) return

        this.dataset.state = input.files?.length ? 'selected' : 'idle'
      },
      { signal: this.abortController.signal }
    )

    this.addEventListener(
      'drop',
      event => {
        if (input.matches(':disabled')) return

        event.preventDefault()

        if (!event.dataTransfer?.files.length) {
          renderFiles()

          return
        }

        const nextFiles = resolveDroppedFiles(event.dataTransfer.files, input.multiple)

        if (!nextFiles) {
          renderFiles()

          return
        }

        input.files = nextFiles

        input.dispatchEvent(new Event('change', { bubbles: true }))
      },
      { signal: this.abortController.signal }
    )

    renderFiles()
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }
}

class LumenProgressBehaviorElement extends LumenElement {
  static override config: LumenElementConfig = {
    ...elementConfigs.Progress,
    observedAttributes: [...observedAttributeNames, 'show-value']
  }

  /** The `aria-valuetext` this element set from `value-label`, so an authored value survives. */
  #valueText: string | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.#update()
  }

  // ARIA values are written here, so none of them may be observed attributes.
  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (this.isConnected) this.#update()
  }

  #update() {
    const { max, percentage, value } = normalizeLumenProgress(this.getAttribute('max'), this.getAttribute('value'))

    let indicator = this.querySelector<HTMLElement>('[data-slot="progress-indicator"]')

    if (!indicator) {
      indicator = this.ownerDocument.createElement('span')

      indicator.className = 'ui-progress__bar'

      indicator.dataset.slot = 'progress-indicator'

      this.append(indicator)
    }

    this.setAttribute('aria-valuemax', String(max))

    this.setAttribute('aria-valuenow', String(value))

    indicator.style.width = `${percentage}%`

    this.#syncValue(indicator, percentage)
  }

  /** `show-value` wraps the bar in a track and prints the value, or `value-label`, after it. */
  #syncValue(indicator: HTMLElement, percentage: number): void {
    const track = this.querySelector<HTMLElement>(':scope > .ui-progress__track')
    const output = this.querySelector<HTMLElement>(':scope > .ui-progress__value')

    if (!isAttributeEnabled(this, 'show-value')) {
      if (track && indicator.parentElement === track) track.before(indicator)

      track?.remove()

      output?.remove()

      this.#setValueText(undefined)

      return
    }

    const valueLabel = readLumenTextAttribute(this, 'value-label')
    const text = valueLabel ?? `${String(Math.round(percentage))}%`
    const nextTrack = track ?? this.ownerDocument.createElement('span')
    const nextOutput = output ?? this.ownerDocument.createElement('span')

    nextTrack.className = 'ui-progress__track'

    if (indicator.parentElement !== nextTrack) nextTrack.append(indicator)

    if (nextTrack.parentElement !== this) this.prepend(nextTrack)

    nextOutput.className = 'ui-progress__value'

    nextOutput.setAttribute('aria-hidden', 'true')

    if (nextOutput.textContent !== text) nextOutput.textContent = text

    if (nextTrack.nextElementSibling !== nextOutput) nextTrack.after(nextOutput)

    this.#setValueText(valueLabel)
  }

  #setValueText(text: string | undefined): void {
    if (text !== undefined) this.setAttribute('aria-valuetext', text)
    else if (this.#valueText !== undefined && this.getAttribute('aria-valuetext') === this.#valueText) {
      this.removeAttribute('aria-valuetext')
    }

    this.#valueText = text
  }
}

class LumenCodeBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private observer: MutationObserver | undefined
  private resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined
  private source: string | undefined
  private recovery: HTMLLabelElement | undefined
  private operation = 0
  private generatedCopyButton: HTMLButtonElement | undefined
  private generatedCopyStatus: HTMLElement | undefined
  private readonly generatedFocusAttributes = new Map<HTMLElement, Map<string, string>>()

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.observer?.disconnect()

    this.observer = new MutationObserver(() => {
      this.#updateCode()
    })

    this.observer.observe(this, {
      attributeFilter: [
        'appearance',
        'code-label',
        'copy',
        'copy-label',
        'copied-label',
        'error-label',
        'recovery-label',
        'wrap',
        'variant'
      ],
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true
    })

    this.addEventListener(
      'click',
      event => {
        const button =
          event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-ui-code-copy]') : null

        if (button?.closest('lumen-code') !== this) return

        this.#copy(button).catch((error: unknown) => {
          button.dispatchEvent(new CustomEvent('ui:copy-error', { bubbles: true, detail: { error } }))
        })
      },
      { signal: this.abortController.signal }
    )

    const tabs = this.closest('lumen-code-tabs')

    tabs?.addEventListener(
      'ui:tabs-change',
      event => {
        if (event.target !== tabs || !this.closest<HTMLElement>('[role="tabpanel"]')?.hidden) return

        this.operation += 1

        this.recovery?.remove()

        this.recovery = undefined
      },
      { signal: this.abortController.signal }
    )

    this.#updateCode()
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.observer?.disconnect()

    this.recovery?.remove()

    this.recovery = undefined

    this.operation += 1

    globalThis.clearTimeout(this.resetTimer)
  }

  #label(name: string, fallback: string) {
    return this.getAttribute(name) ?? this.closest('lumen-code-tabs')?.getAttribute(name) ?? fallback
  }

  #copyEnabled() {
    return (
      this.getAttribute('variant') === 'block' && this.hasAttribute('copy') && this.getAttribute('copy') !== 'false'
    )
  }

  #removeGeneratedCopyUI() {
    this.operation += 1

    globalThis.clearTimeout(this.resetTimer)

    this.recovery?.remove()

    this.recovery = undefined

    this.generatedCopyButton?.remove()

    this.generatedCopyStatus?.remove()

    this.generatedCopyButton = undefined

    this.generatedCopyStatus = undefined
  }

  #updateFocusAttributes(pre: HTMLElement | null, scrollable: boolean) {
    if (!scrollable || !pre) {
      for (const [element, attributes] of this.generatedFocusAttributes) {
        for (const [name, value] of attributes) {
          if (element.getAttribute(name) === value) element.removeAttribute(name)
        }
      }

      this.generatedFocusAttributes.clear()

      return
    }

    const attributes = this.generatedFocusAttributes.get(pre) ?? new Map<string, string>()
    const defaults = new Map([
      ['tabindex', '0'],
      ['role', 'region']
    ])

    if (!pre.hasAttribute('aria-labelledby')) defaults.set('aria-label', this.#label('code-label', 'Code example'))

    for (const [name, value] of defaults) {
      const currentValue = pre.getAttribute(name)
      const generatedValue = attributes.get(name)
      const ownsCurrentValue = generatedValue !== undefined && currentValue === generatedValue

      if (currentValue === null || ownsCurrentValue) {
        pre.setAttribute(name, value)

        attributes.set(name, value)
      }
    }

    this.generatedFocusAttributes.set(pre, attributes)
  }

  #updateCode() {
    const pre = this.querySelector('pre')
    const content = pre?.querySelector('code')
    // biome-ignore lint/performance/useDomNodeTextContent: the source must match the rendered code; textContent is the fallback.
    const source = content?.innerText ?? content?.textContent ?? undefined

    if (source !== this.source) {
      this.operation += 1

      this.source = source

      this.recovery?.remove()

      this.recovery = undefined
    }

    if (this.recovery && this.recovery.querySelector('span')?.textContent !== this.#label('recovery-label', '')) {
      this.recovery.remove()

      this.recovery = undefined
    }

    this.#updateFocusAttributes(pre, this.getAttribute('variant') === 'block' && this.getAttribute('wrap') !== 'true')

    if (!pre || !this.#copyEnabled()) {
      this.#removeGeneratedCopyUI()

      return
    }

    let button = this.querySelector<HTMLButtonElement>('[data-ui-code-copy]')

    if (!button) {
      let header = this.querySelector<HTMLElement>('.ui-code__header')

      if (!header) {
        header = document.createElement('div')

        header.className = 'ui-code__header'

        const decoration = document.createElement('span')

        decoration.className = 'ui-code__dots'

        decoration.setAttribute('aria-hidden', 'true')

        const meta = document.createElement('span')

        meta.className = 'ui-code__meta'

        meta.textContent = this.getAttribute('label') ?? ''

        const symbol = document.createElement('span')

        symbol.className = 'ui-code__symbol'

        symbol.innerHTML = renderLumenIconDataSvg(CodeXml)

        header.append(symbol, decoration, meta)

        this.prepend(header)
      }

      button = document.createElement('button')

      button.type = 'button'

      button.className = 'ui-code__copy'

      button.dataset.uiCodeCopy = ''

      button.dataset.state = 'idle'

      button.innerHTML =
        renderLumenIconDataSvg(Copy, { className: 'ui-code__copy-icon' }) +
        renderLumenIconDataSvg(Check, { className: 'ui-code__check-icon' })

      header.append(button)

      this.generatedCopyButton = button

      const status = document.createElement('span')

      status.className = 'ui-sr-only'

      status.dataset.uiCodeStatus = ''

      status.setAttribute('role', 'status')

      status.setAttribute('aria-live', 'polite')

      this.append(status)

      this.generatedCopyStatus = status
    }

    if (button.dataset.state === 'idle') {
      const label = this.#label('copy-label', 'Copy code to clipboard')

      button.setAttribute('aria-label', label)

      button.title = label
    }

    this.#updateCopyText(button)
  }

  #updateCopyText(button: HTMLButtonElement) {
    let text = button.querySelector('.ui-code__copy-text')

    if (this.getAttribute('appearance') !== 'editorial') {
      text?.remove()

      return
    }

    if (!text) {
      text = document.createElement('span')

      text.className = 'ui-code__copy-text'

      button.append(text)
    }

    const label = button.getAttribute('aria-label') ?? ''

    if (text.textContent !== label) text.textContent = label
  }

  #showRecovery(value: string) {
    const label = this.#label('recovery-label', '')

    if (!label) return

    this.recovery?.remove()

    const recovery = this.ownerDocument.createElement('label')
    const caption = this.ownerDocument.createElement('span')
    const input = this.ownerDocument.createElement('textarea')

    recovery.className = 'ui-code__recovery'

    caption.textContent = label

    input.className = 'ui-textarea'

    input.readOnly = true

    input.rows = 3

    input.value = value

    input.setAttribute('aria-label', label)

    input.addEventListener('focus', () => {
      input.select()
    })

    input.addEventListener('click', () => {
      input.select()
    })

    recovery.append(caption, input)

    this.append(recovery)

    this.recovery = recovery
  }

  async #copy(button: HTMLButtonElement) {
    this.#updateCode()

    if (!this.#copyEnabled()) return

    const operation = ++this.operation

    globalThis.clearTimeout(this.resetTimer)

    const label = this.#label('copy-label', 'Copy code to clipboard')
    let feedback = this.#label('copied-label', 'Code copied to clipboard')
    let state: 'copied' | 'error' = 'copied'
    let value: string | undefined

    try {
      const code = this.querySelector<HTMLElement>('pre code')

      // biome-ignore lint/performance/useDomNodeTextContent: copied text must match the rendered code; textContent is the fallback.
      value = code?.innerText ?? code?.textContent

      if (value === undefined) throw new Error('Clipboard is unavailable')

      await navigator.clipboard.writeText(value)

      if (operation !== this.operation) return

      this.recovery?.remove()

      this.recovery = undefined

      button.dispatchEvent(new CustomEvent('ui:copy-success', { bubbles: true, detail: { value } }))
    } catch (error) {
      if (operation !== this.operation) return

      state = 'error'

      if (value !== undefined) this.#showRecovery(value)

      feedback = this.#label('error-label', 'Could not copy code. Select and copy it manually.')

      button.dispatchEvent(new CustomEvent('ui:copy-error', { bubbles: true, detail: { error } }))
    }

    button.dataset.state = state

    button.classList.toggle('ui-code__copy--copied', state === 'copied')

    button.setAttribute('aria-label', feedback)

    button.title = feedback

    this.#updateCopyText(button)

    const status = this.querySelector<HTMLElement>('[data-ui-code-status]')

    if (status) status.textContent = this.recovery ? `${feedback} ${this.#label('recovery-label', '')}` : feedback

    this.resetTimer = globalThis.setTimeout(() => {
      button.dataset.state = 'idle'

      button.classList.remove('ui-code__copy--copied')

      button.setAttribute('aria-label', label)

      button.title = label

      this.#updateCopyText(button)

      if (status) status.textContent = ''
    }, 2000)
  }
}

class LumenCopyButtonBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private recovery: HTMLLabelElement | undefined
  private copyStatus: HTMLSpanElement | undefined
  private recoveryObserver: MutationObserver | undefined
  private operation = 0
  private resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.#clearRecovery()

    this.#announce('')

    this.recoveryObserver?.disconnect()

    this.recoveryObserver = new MutationObserver(records => {
      const changed = records.some(
        record => record.attributeName !== null && record.oldValue !== this.getAttribute(record.attributeName)
      )

      if (!changed) return

      this.operation += 1

      this.#clearRecovery()

      this.#announce('')
    })

    this.recoveryObserver.observe(this, {
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['value', 'target', 'recovery-label']
    })

    this.#ensureStateContent()

    this.#updateStateContent('idle')

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.addEventListener(
      'click',
      () => {
        this.copy().catch(() => undefined)
      },
      {
        signal: this.abortController.signal
      }
    )

    this.addEventListener(
      'keydown',
      event => {
        if (event.key !== ' ' && event.key !== 'Enter') return

        event.preventDefault()

        this.click()
      },
      { signal: this.abortController.signal }
    )
  }

  override disconnectedCallback() {
    this.operation += 1

    this.recoveryObserver?.disconnect()

    this.#clearRecovery()

    this.copyStatus?.remove()

    this.copyStatus = undefined

    this.abortController?.abort()

    this.abortController = undefined

    globalThis.clearTimeout(this.resetTimer)
  }

  #ensureStateContent() {
    let idleContent = this.querySelector<HTMLElement>('[data-slot="copy-idle"]')

    if (!idleContent) {
      idleContent = document.createElement('span')

      idleContent.dataset.slot = 'copy-idle'

      idleContent.setAttribute('aria-hidden', 'true')

      const existingContent = [...this.childNodes]

      idleContent.append(...existingContent)

      this.append(idleContent)
    }

    const stateContent = [
      ['copy-copied', this.getAttribute('copied-label') ?? 'Copied to clipboard'],
      ['copy-error', this.getAttribute('error-label') ?? 'Could not copy to clipboard']
    ] as const

    for (const [slot, label] of stateContent) {
      if (this.querySelector(`[data-slot="${slot}"]`)) continue

      const content = document.createElement('span')

      content.dataset.slot = slot

      content.setAttribute('aria-hidden', 'true')

      content.textContent = label

      this.append(content)
    }
  }

  #updateStateContent(state: 'copied' | 'error' | 'idle') {
    const slots = {
      copied: 'copy-copied',
      error: 'copy-error',
      idle: 'copy-idle'
    } as const

    for (const [contentState, slot] of Object.entries(slots)) {
      this.querySelector<HTMLElement>(`[data-slot="${slot}"]`)?.toggleAttribute('hidden', contentState !== state)
    }
  }

  #clearRecovery() {
    this.recovery?.remove()

    this.recovery = undefined

    if (this.copyStatus) this.copyStatus.textContent = ''

    if (!this.getAttribute('recovery-label')) {
      this.copyStatus?.remove()

      this.copyStatus = undefined
    }
  }

  #announce(message: string) {
    if (!this.getAttribute('recovery-label')) return

    if (!this.copyStatus) {
      this.copyStatus = this.ownerDocument.createElement('span')

      this.copyStatus.className = 'ui-sr-only'

      this.copyStatus.setAttribute('role', 'status')

      this.copyStatus.setAttribute('aria-live', 'polite')

      this.after(this.copyStatus)
    }

    this.copyStatus.textContent = message
  }

  #showRecovery(value: string) {
    const label = this.getAttribute('recovery-label')

    if (!label) return

    this.recovery?.remove()

    const recovery = this.ownerDocument.createElement('label')
    const caption = this.ownerDocument.createElement('span')
    const input = this.ownerDocument.createElement('textarea')

    recovery.className = 'ui-copy-button__recovery'

    caption.textContent = label

    input.className = 'ui-textarea'

    input.readOnly = true

    input.rows = 3

    input.value = value

    input.setAttribute('aria-label', label)

    input.addEventListener('focus', () => {
      input.select()
    })

    input.addEventListener('click', () => {
      input.select()
    })

    recovery.append(caption, input)

    this.after(recovery)

    this.recovery = recovery
  }

  #isCurrent(operation: number) {
    return this.isConnected && operation === this.operation
  }

  #targetValue(target: HTMLElement | null): string | undefined {
    const view = target?.ownerDocument.defaultView

    if (view && (target instanceof view.HTMLInputElement || target instanceof view.HTMLTextAreaElement)) {
      return target.value
    }

    // biome-ignore lint/performance/useDomNodeTextContent: copied text must match the rendered text; textContent is the fallback.
    return target?.innerText ?? target?.textContent ?? undefined
  }

  #resolveValue(): string | undefined {
    if (this.hasAttribute('value')) return this.getAttribute('value') ?? ''

    const selector = this.getAttribute('target')
    const target = selector ? this.ownerDocument.querySelector<HTMLElement>(selector) : null

    return this.#targetValue(target)
  }

  #announceFailure(label: string) {
    const recoveryLabel = this.getAttribute('recovery-label') ?? ''

    this.#announce(this.recovery ? `${label} ${recoveryLabel}` : label)
  }

  #toast(title: string, variant: 'success' | 'destructive') {
    if (!this.hasAttribute('toast')) return

    this.ownerDocument.dispatchEvent(new CustomEvent('ui:toast', { detail: { title, variant } }))
  }

  private copy = async () => {
    const operation = ++this.operation
    let value: string | undefined
    const label = this.getAttribute('label') ?? 'Copy to clipboard'
    const copiedLabel = this.getAttribute('copied-label') ?? 'Copied to clipboard'
    const errorLabel = this.getAttribute('error-label') ?? 'Could not copy to clipboard'

    globalThis.clearTimeout(this.resetTimer)

    try {
      value = this.#resolveValue()

      if (value === undefined) throw new Error(errorLabel)

      await navigator.clipboard.writeText(value)

      if (!this.#isCurrent(operation)) return

      this.#clearRecovery()

      this.#announce(copiedLabel)

      this.dataset.state = 'copied'

      this.#updateStateContent('copied')

      this.setAttribute('aria-label', copiedLabel)

      this.dispatchEvent(new CustomEvent('ui:copy-success', { bubbles: true, detail: { value } }))

      this.#toast(copiedLabel, 'success')
    } catch (error) {
      if (!this.#isCurrent(operation)) return

      if (value !== undefined) this.#showRecovery(value)

      this.#announceFailure(errorLabel)

      this.dataset.state = 'error'

      this.#updateStateContent('error')

      this.setAttribute('aria-label', errorLabel)

      this.dispatchEvent(new CustomEvent('ui:copy-error', { bubbles: true, detail: { error } }))

      this.#toast(errorLabel, 'destructive')
    }

    this.#scheduleReset(label)
  }

  #scheduleReset(label: string) {
    globalThis.clearTimeout(this.resetTimer)

    const parsed = Number(this.getAttribute('reset-after') ?? '2000')
    const resetAfter = Number.isFinite(parsed) ? Math.max(0, parsed) : 2000

    this.resetTimer = globalThis.setTimeout(() => {
      if (this.copyStatus) this.copyStatus.textContent = ''

      this.dataset.state = 'idle'

      this.#updateStateContent('idle')

      this.setAttribute('aria-label', label)
    }, resetAfter)
  }
}

class LumenTourBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private opener: HTMLElement | null = null

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    const popover = this.querySelector<HTMLElement>('[data-ui-tour-popover]')

    const steps = [...this.querySelectorAll<HTMLElement>('[data-ui-tour-step]')]

    if (!popover || !steps.length) return

    let index = 0
    let previousFocus: Element | null = null

    if (!popover.hasAttribute('tabindex')) popover.tabIndex = -1

    if (!popover.hasAttribute('role')) popover.setAttribute('role', 'dialog')

    if (!popover.hasAttribute('aria-label') && !popover.hasAttribute('aria-labelledby')) {
      popover.setAttribute('aria-label', 'Guided tour')
    }

    const focusStep = (): void => {
      const target = getFocusable(steps[index] ?? null)[0] ?? popover

      target.focus({ preventScroll: true })
    }

    const findTarget = (selector: string | undefined): HTMLElement | null => {
      if (!selector) return null

      try {
        return this.ownerDocument.querySelector<HTMLElement>(selector)
      } catch {
        return null
      }
    }

    const positionStep = (): void => {
      const step = steps[index]

      if (!step) return

      for (const [stepIndex, node] of steps.entries()) {
        node.hidden = stepIndex !== index
      }

      const target = findTarget(step.dataset.target)

      if (target) {
        const rect = target.getBoundingClientRect()

        popover.style.top = `${rect.bottom + 8}px`

        popover.style.left = `${rect.left}px`
      }
    }

    const open = (): void => {
      if (this.hidden) previousFocus = getScopeActiveElement(this)

      this.hidden = false

      index = 0

      positionStep()

      focusStep()
    }

    const close = (): void => {
      if (this.hidden) return

      this.hidden = true

      const restore = previousFocus

      previousFocus = null

      if (restore instanceof HTMLElement && restore.isConnected) {
        restore.focus({ preventScroll: true })
      }
    }

    this.addEventListener(
      'click',
      event => {
        const target = event.target

        if (!(target instanceof HTMLElement)) return

        if (target.closest('[data-ui-tour-next]')) {
          if (index < steps.length - 1) {
            index += 1

            positionStep()

            focusStep()
          } else {
            close()
          }
        } else if (target.closest('[data-ui-tour-prev]')) {
          if (index > 0) {
            index -= 1

            positionStep()

            focusStep()
          }
        } else if (target.closest('[data-ui-tour-close]') || target.hasAttribute('data-ui-tour-backdrop')) {
          close()
        }
      },
      { signal: this.abortController.signal }
    )

    this.ownerDocument.addEventListener(
      'keydown',
      event => {
        if (this.hidden || event.defaultPrevented || event.isComposing || event.key !== 'Escape') return

        event.preventDefault()

        close()
      },
      { signal: this.abortController.signal }
    )

    this.opener = this.id
      ? (Array.from(this.ownerDocument.querySelectorAll<HTMLElement>('[data-ui-tour-open]')).find(
          element => element.getAttribute('data-ui-tour-open') === `#${this.id}`
        ) ?? null)
      : null

    this.opener?.addEventListener('click', open, {
      signal: this.abortController.signal
    })

    const lumenWindow = window as Window & {
      LumenTours?: Record<string, () => void>
    }

    lumenWindow.LumenTours ??= {}

    if (this.id) lumenWindow.LumenTours[this.id] = open
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    this.opener = null

    const lumenWindow = window as Window & {
      LumenTours?: Record<string, () => void>
    }

    if (this.id && lumenWindow.LumenTours) Reflect.deleteProperty(lumenWindow.LumenTours, this.id)
  }
}

class LumenTransferBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private listObserver: MutationObserver | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    const lists = new Map<string, HTMLElement>()

    for (const list of this.querySelectorAll<HTMLElement>('[data-ui-transfer-list]')) {
      if (list.dataset.side) lists.set(list.dataset.side, list)
    }

    // Each empty message names its list's side and shows only while that list has no items.
    const syncEmptyMessages = (): void => {
      for (const message of this.querySelectorAll<HTMLElement>('[data-ui-transfer-empty]')) {
        const list = lists.get(message.dataset.uiTransferEmpty ?? '')

        if (list) message.hidden = list.querySelector('.ui-transfer__item') !== null
      }
    }

    syncEmptyMessages()

    // Application code can also add or remove items, for example after loading them.
    this.listObserver?.disconnect()

    this.listObserver = new MutationObserver(syncEmptyMessages)

    for (const list of lists.values()) this.listObserver.observe(list, { childList: true, subtree: true })

    const move = (fromSide: string, toSide: string): void => {
      const from = lists.get(fromSide)
      const to = lists.get(toSide)

      if (!from || !to) return

      const moved: string[] = []

      for (const checkbox of from.querySelectorAll<HTMLInputElement>('[data-ui-transfer-item]')) {
        if (!checkbox.checked) continue

        const item = checkbox.closest<HTMLElement>('.ui-transfer__item')

        if (item) {
          checkbox.checked = false

          to.append(item)

          moved.push(checkbox.value)
        }
      }

      if (moved.length) {
        syncEmptyMessages()

        this.dispatchEvent(
          new CustomEvent('ui:transfer-change', {
            bubbles: true,
            detail: { from: fromSide, to: toSide, values: moved }
          })
        )
      }
    }

    for (const button of this.querySelectorAll<HTMLButtonElement>('[data-ui-transfer-move]')) {
      button.addEventListener(
        'click',
        () => {
          if (button.dataset.uiTransferMove === 'target') {
            move('source', 'target')
          } else if (button.dataset.uiTransferMove === 'source') {
            move('target', 'source')
          }
        },
        { signal: this.abortController.signal }
      )
    }
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    this.listObserver?.disconnect()

    this.listObserver = undefined
  }
}

class LumenMentionsBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private closeTimer: ReturnType<typeof globalThis.setTimeout> | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    const input = this.querySelector<HTMLTextAreaElement>('[data-ui-mentions-input]')

    const list = this.querySelector<HTMLElement>('[data-ui-mentions-list]')

    if (!input || !list) return

    if (!list.id) list.id = `ui-mentions-${createId('list')}`

    input.setAttribute('aria-autocomplete', 'list')

    input.setAttribute('aria-controls', list.id)

    input.setAttribute('aria-expanded', 'false')

    input.setAttribute('aria-label', input.getAttribute('aria-label') ?? this.getAttribute('label') ?? 'Mentions')

    input.setAttribute('role', 'combobox')

    const trigger = this.dataset.uiMentionsTrigger ?? '@'
    const escapedTrigger = trigger.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')

    const options = [...list.querySelectorAll<HTMLButtonElement>('[data-ui-mentions-option]')]

    let activeIndex = -1

    for (const [index, option] of options.entries()) {
      option.id ||= `${list.id}-option-${index}`

      option.setAttribute('aria-selected', 'false')

      option.tabIndex = -1
    }

    const setActive = (index: number): void => {
      const visibleOptions = options.filter(option => !option.hidden)

      activeIndex = visibleOptions.length && index >= 0 ? Math.min(index, visibleOptions.length - 1) : -1

      for (const option of options) {
        option.setAttribute('aria-selected', option === visibleOptions[activeIndex] ? 'true' : 'false')
      }

      const active = visibleOptions[activeIndex]

      if (active?.id) input.setAttribute('aria-activedescendant', active.id)
      else input.removeAttribute('aria-activedescendant')
    }

    const close = (): void => {
      list.hidden = true

      input.setAttribute('aria-expanded', 'false')

      setActive(-1)
    }

    const filter = (): void => {
      const caret = input.selectionStart

      const match = new RegExp(`${escapedTrigger}(\\w*)$`).exec(input.value.slice(0, caret))

      if (!match) {
        close()

        return
      }

      const query = (match[1] ?? '').toLowerCase()
      let visibleCount = 0

      for (const option of options) {
        const visible = (option.dataset.value ?? '').toLowerCase().startsWith(query)

        option.hidden = !visible

        if (visible) visibleCount += 1
      }

      list.hidden = visibleCount === 0

      input.setAttribute('aria-expanded', visibleCount > 0 ? 'true' : 'false')

      setActive(0)
    }

    const insert = (value: string): void => {
      const caret = input.selectionStart

      const before = input.value.slice(0, caret).replace(new RegExp(`${escapedTrigger}\\w*$`), `${trigger}${value} `)

      input.value = before + input.value.slice(caret)

      input.focus()

      input.setSelectionRange(before.length, before.length)

      close()

      input.dispatchEvent(new Event('input', { bubbles: true }))
    }

    input.addEventListener('input', filter, {
      signal: this.abortController.signal
    })

    input.addEventListener(
      'keydown',
      event => {
        const visibleOptions = options.filter(option => !option.hidden)

        if (event.defaultPrevented || event.isComposing) return

        if (event.key === 'Escape' && !list.hidden) {
          event.preventDefault()

          close()
        } else if (['ArrowDown', 'ArrowUp', 'End', 'Home'].includes(event.key) && visibleOptions.length) {
          event.preventDefault()

          const nextIndex = getLoopedIndex(event.key, activeIndex, visibleOptions.length, ['ArrowDown'])

          setActive(nextIndex)
        } else if (event.key === 'Enter' && activeIndex >= 0 && !list.hidden) {
          event.preventDefault()

          insert(visibleOptions[activeIndex]?.dataset.value ?? '')
        }
      },
      { signal: this.abortController.signal }
    )

    input.addEventListener(
      'blur',
      () => {
        this.closeTimer = globalThis.setTimeout(close, 120)
      },
      { signal: this.abortController.signal }
    )

    for (const option of options) {
      option.addEventListener(
        'mousedown',
        event => {
          event.preventDefault()
        },
        { signal: this.abortController.signal }
      )

      option.addEventListener(
        'click',
        () => {
          insert(option.dataset.value ?? '')
        },
        { signal: this.abortController.signal }
      )
    }
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    if (this.closeTimer) globalThis.clearTimeout(this.closeTimer)

    this.closeTimer = undefined
  }
}

const setupSelectionDisclosure = (
  root: HTMLElement,
  signal: AbortSignal,
  rovingPanel = true
): { close: () => void; owns: (element: Element) => boolean; panel: HTMLElement; trigger: HTMLElement } | undefined => {
  const owns = (element: Element): boolean =>
    element.closest('lumen-cascader, [data-ui-cascader], lumen-tree-select, [data-ui-tree-select]') === root
  const trigger = [...root.querySelectorAll<HTMLElement>('[data-ui-trigger]')].find(owns)
  const panel = [...root.querySelectorAll<HTMLElement>('[data-ui-panel]')].find(owns)

  if (!trigger || !panel) return undefined

  const close = (): void => {
    setDisclosureOpen(trigger, panel, false)
  }

  setDisclosureOpen(trigger, panel, trigger.getAttribute('aria-expanded') === 'true')

  trigger.addEventListener(
    'click',
    event => {
      if (event.defaultPrevented || trigger.matches(':disabled, [aria-disabled="true"]')) return

      setDisclosureOpen(trigger, panel, trigger.getAttribute('aria-expanded') !== 'true')
    },
    { signal }
  )

  trigger.addEventListener(
    'keydown',
    event => {
      if (shouldIgnoreKeydown(event) || trigger.matches(':disabled, [aria-disabled="true"]')) return

      if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
        event.preventDefault()

        close()

        return
      }

      if (!['ArrowDown', 'Enter', ' '].includes(event.key)) return

      event.preventDefault()

      setDisclosureOpen(trigger, panel, true)

      getFocusable(panel).find(owns)?.focus()
    },
    { signal }
  )

  panel.addEventListener(
    'keydown',
    event => {
      if (shouldIgnoreKeydown(event)) return

      if (event.target instanceof Element && !owns(event.target)) return

      if (event.key === 'Escape') {
        event.preventDefault()

        close()

        trigger.focus({ preventScroll: true })

        return
      }

      if (!rovingPanel || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

      const items = getFocusable(panel).filter(owns)

      if (!items.length) return

      event.preventDefault()

      const currentIndex = Math.max(0, items.indexOf(document.activeElement as HTMLElement))

      items[getLoopedIndex(event.key, currentIndex, items.length, ['ArrowDown'])]?.focus()
    },
    { signal }
  )

  root.ownerDocument.addEventListener(
    'pointerdown',
    event => {
      const target = getOwnedTarget(event)

      if (!target || root.contains(target)) return

      close()
    },
    { signal }
  )

  return { close, owns, panel, trigger }
}

const captureCascaderDefaults = (
  panel: HTMLElement,
  input: HTMLInputElement | undefined,
  label: HTMLElement | undefined,
  columns: HTMLElement[],
  owns: (element: Element) => boolean
) => ({
  panel,
  input,
  label,
  value: input?.value ?? '',
  labelNodes: [...(label?.childNodes ?? [])],
  columns: new WeakMap(columns.map(column => [column, column.hidden] as const)),
  options: new WeakMap(
    [...panel.querySelectorAll<HTMLElement>('[data-ui-cascader-option]')]
      .filter(owns)
      .map(
        option =>
          [
            option,
            { active: option.getAttribute('data-active'), selected: option.getAttribute('aria-selected') }
          ] as const
      )
  )
})

class LumenCascaderBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined
  private resetDefaults: ReturnType<typeof captureCascaderDefaults> | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    const disclosure = setupSelectionDisclosure(this, this.abortController.signal, false)

    if (!disclosure) return

    const { owns } = disclosure
    const valueLabel = [...this.querySelectorAll<HTMLElement>('[data-ui-cascader-value]')].find(owns)
    const input = [...this.querySelectorAll<HTMLInputElement>('[data-ui-cascader-input]')].find(owns)
    const getColumns = (): HTMLElement[] =>
      [...disclosure.panel.querySelectorAll<HTMLElement>('.ui-cascader__column')].filter(owns)

    const optionsIn = (column: HTMLElement): HTMLButtonElement[] =>
      [...column.querySelectorAll<HTMLButtonElement>('[data-ui-cascader-option]')].filter(owns)

    const available = (option: HTMLButtonElement): boolean =>
      !option.matches(':disabled') && !option.closest('[hidden], [inert]')

    const nextColumn = (selector: string): HTMLElement | undefined => {
      try {
        const match = this.querySelector<HTMLElement>(selector)

        return match && getColumns().includes(match) ? match : undefined
      } catch {
        return undefined
      }
    }

    const { signal } = this.abortController
    const { panel, trigger } = disclosure

    if (
      this.resetDefaults?.panel !== panel ||
      this.resetDefaults.input !== input ||
      this.resetDefaults.label !== valueLabel
    ) {
      this.resetDefaults = captureCascaderDefaults(panel, input, valueLabel, getColumns(), owns)
    }

    const defaults = this.resetDefaults
    const formOwner = (): HTMLFormElement | null => (input ? input.form : this.closest('form'))

    this.getRootNode().addEventListener(
      'reset',
      event => {
        const form = formOwner()

        if (!form || event.target !== form) return

        queueMicrotask(() => {
          if (signal.aborted || event.defaultPrevented || form !== formOwner()) return

          const restoreFocus = panel.contains(getScopeActiveElement(panel))

          if (input) input.value = defaults.value

          if (valueLabel) valueLabel.replaceChildren(...defaults.labelNodes)

          for (const column of getColumns()) {
            const hidden = defaults.columns.get(column)

            if (hidden !== undefined) column.hidden = hidden
          }

          for (const option of optionsIn(panel)) {
            const state = defaults.options.get(option)

            setOptionalAttribute(option, 'data-active', state?.active ?? null)

            setOptionalAttribute(option, 'aria-selected', state?.selected ?? null)
          }

          disclosure.close()

          if (restoreFocus) trigger.focus({ preventScroll: true })
        })
      },
      { capture: true, signal }
    )

    disclosure.panel.addEventListener(
      'click',
      event => {
        if (event.defaultPrevented) return

        if (!(event.target instanceof Element)) return

        const option = event.target.closest<HTMLButtonElement>('[data-ui-cascader-option]')

        if (!option || !owns(option) || !available(option) || option.getAttribute('aria-disabled') === 'true') return

        const selector = option.dataset.uiCascaderNext
        const next = selector ? nextColumn(selector) : undefined

        if (selector && !next) return

        const column = option.closest<HTMLElement>('.ui-cascader__column')

        if (column) {
          const columns = getColumns()

          for (const candidate of columns.slice(columns.indexOf(column))) {
            if (candidate !== column) candidate.hidden = true

            for (const sibling of optionsIn(candidate)) {
              sibling.dataset.active = 'false'

              sibling.setAttribute('aria-selected', 'false')
            }
          }
        }

        option.dataset.active = 'true'

        option.setAttribute('aria-selected', 'true')

        if (next) {
          next.hidden = false

          return
        }

        const value = option.dataset.value ?? option.textContent.trim()

        if (valueLabel) valueLabel.textContent = option.dataset.label ?? option.textContent.trim()

        if (input) input.value = value

        const restoreFocus = shouldRestorePanelFocus(disclosure.panel)

        disclosure.close()

        if (restoreFocus) disclosure.trigger.focus({ preventScroll: true })

        this.dispatchEvent(new CustomEvent('ui:cascader-change', { bubbles: true, detail: { value } }))
      },
      { signal }
    )

    disclosure.panel.addEventListener(
      'keydown',
      event => {
        if (shouldIgnoreKeydown(event)) return

        if (!(event.target instanceof Element)) return

        const option = event.target.closest<HTMLButtonElement>('[data-ui-cascader-option]')
        const column = option?.closest<HTMLElement>('.ui-cascader__column')

        if (!option || !column || !owns(option) || !available(option)) return

        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault()

          const options = optionsIn(column).filter(available)

          options[getLoopedIndex(event.key, options.indexOf(option), options.length, ['ArrowDown'])]?.focus()

          return
        }

        if (
          event.key === 'ArrowRight' &&
          option.dataset.uiCascaderNext &&
          option.getAttribute('aria-disabled') !== 'true'
        ) {
          const next = nextColumn(option.dataset.uiCascaderNext)

          if (!next) return

          event.preventDefault()

          const accepted = option.dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true, composed: true })
          )

          if (accepted && !next.hidden) optionsIn(next).find(available)?.focus()

          return
        }

        if (event.key !== 'ArrowLeft') return

        const columns = getColumns()
        const index = columns.indexOf(column)

        if (index <= 0) return

        event.preventDefault()

        for (const descendant of columns.slice(index)) descendant.hidden = true

        const previous = columns
          .slice(0, index)
          .reverse()
          .find(candidate => !candidate.hidden)

        if (previous) {
          const options = optionsIn(previous).filter(available)
          const parent = options.find(candidate => candidate.dataset.active === 'true') ?? options[0]

          parent?.focus()
        }
      },
      { signal }
    )
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }
}

class LumenTreeSelectBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    const disclosure = setupSelectionDisclosure(this, this.abortController.signal)

    if (!disclosure) return

    const valueLabel = [...this.querySelectorAll<HTMLElement>('[data-ui-tree-select-value]')].find(disclosure.owns)
    const input = [...this.querySelectorAll<HTMLInputElement>('[data-ui-tree-select-input]')].find(disclosure.owns)
    const items = [...disclosure.panel.querySelectorAll<HTMLElement>('[data-value]')].filter(disclosure.owns)

    for (const item of items) {
      item.addEventListener(
        'click',
        event => {
          if (event.defaultPrevented) return

          if (item.matches(':disabled, [aria-disabled="true"]') || item.closest('[hidden], [inert]')) {
            event.preventDefault()

            return
          }

          for (const candidate of items) {
            candidate.setAttribute('aria-selected', String(candidate === item))
          }

          const value = item.dataset.value ?? ''

          if (valueLabel) valueLabel.textContent = item.textContent.trim()

          if (input) input.value = value

          const restoreFocus = shouldRestorePanelFocus(disclosure.panel)

          disclosure.close()

          if (restoreFocus) disclosure.trigger.focus({ preventScroll: true })

          this.dispatchEvent(
            new CustomEvent('ui:tree-select-change', {
              bubbles: true,
              detail: { value }
            })
          )
        },
        { signal: this.abortController.signal }
      )
    }
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }
}

const kanbanColumnSelector = '[data-ui-kanban-column], lumen-kanban-column'
const getKanbanColumnValue = (column: HTMLElement): string =>
  column.dataset.uiKanbanColumn ?? column.getAttribute('value') ?? ''

class LumenKanbanBoardBehaviorElement extends LumenElement {
  private feedback: LumenKanbanFeedbackController | undefined
  private abortController: AbortController | undefined
  private mutationObserver: MutationObserver | undefined
  private pointer:
    | {
        active: boolean
        handle: HTMLElement
        item: HTMLElement
        pointerId: number
        startX: number
        startY: number
      }
    | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    const { signal } = this.abortController

    this.feedback?.destroy()
    this.feedback = createLumenKanbanFeedbackController(this)

    this.#initializeHandles()

    this.mutationObserver?.disconnect()

    this.mutationObserver = new MutationObserver(() => {
      this.#initializeHandles()
    })

    this.mutationObserver.observe(this, { childList: true, subtree: true })

    this.addEventListener(
      'dragstart',
      event => {
        this.#onDragStart(event)
      },
      { signal }
    )

    this.addEventListener(
      'dragend',
      () => {
        this.#clearDragState()
      },
      { signal }
    )

    this.addEventListener(
      'dragover',
      event => {
        this.#onDragOver(event)
      },
      { signal }
    )

    this.addEventListener(
      'dragleave',
      event => {
        this.#onDragLeave(event)
      },
      { signal }
    )

    this.addEventListener(
      'drop',
      event => {
        this.#onDrop(event)
      },
      { signal }
    )

    this.addEventListener(
      'keydown',
      event => {
        this.#onKeyDown(event)
      },
      { signal }
    )

    this.addEventListener(
      'pointerdown',
      event => {
        this.#onPointerDown(event)
      },
      { signal }
    )

    this.addEventListener(
      'pointermove',
      event => {
        this.#onPointerMove(event)
      },
      { signal }
    )

    this.addEventListener(
      'pointerup',
      event => {
        this.#onPointerUp(event)
      },
      { signal }
    )

    this.addEventListener(
      'pointercancel',
      () => {
        this.#clearDragState()
      },
      { signal }
    )
  }

  override disconnectedCallback() {
    this.feedback?.destroy()
    this.feedback = undefined

    this.abortController?.abort()

    this.abortController = undefined

    this.mutationObserver?.disconnect()

    this.mutationObserver = undefined

    this.#clearDragState()
  }

  #initializeHandles(): void {
    for (const handle of this.querySelectorAll<HTMLElement>('[data-ui-kanban-handle]')) handle.draggable = true
  }

  #getItem(target: EventTarget | null): HTMLElement | null {
    const item = target instanceof Element ? target.closest<HTMLElement>('[data-ui-kanban-item]') : null

    return item?.closest<HTMLElement>('[data-ui-kanban], lumen-kanban-board') === this ? item : null
  }

  #getColumn(target: EventTarget | null): HTMLElement | null {
    const column = target instanceof Element ? target.closest<HTMLElement>(kanbanColumnSelector) : null

    return column?.closest<HTMLElement>('[data-ui-kanban], lumen-kanban-board') === this ? column : null
  }

  #requestMove(item: HTMLElement, targetColumn: HTMLElement, input: LumenKanbanMoveDetail['input']): void {
    const fromColumnElement = item.closest<HTMLElement>(kanbanColumnSelector)

    const detail = createLumenKanbanMoveDetail({
      fromColumn: fromColumnElement ? getKanbanColumnValue(fromColumnElement) : '',
      input,
      itemId: item.dataset.uiKanbanItem ?? item.id,
      toColumn: getKanbanColumnValue(targetColumn)
    })

    if (!detail) return

    this.feedback?.requestMove(detail)
  }

  #onDragStart(event: DragEvent): void {
    const handle = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ui-kanban-handle]') : null

    const item = this.#getItem(handle)

    if (!handle || !item || item.getAttribute('aria-busy') === 'true') {
      event.preventDefault()

      return
    }

    event.dataTransfer?.setData('text/plain', item.dataset.uiKanbanItem ?? item.id)

    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'

    item.dataset.state = 'dragging'
  }

  #onDragOver(event: DragEvent): void {
    const column = this.#getColumn(event.target)

    if (!column) return

    event.preventDefault()

    column.dataset.state = 'drop-target'

    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  }

  #onDragLeave(event: DragEvent): void {
    const column = this.#getColumn(event.target)

    if (!column || (event.relatedTarget instanceof Node && column.contains(event.relatedTarget))) return

    delete column.dataset.state
  }

  #onDrop(event: DragEvent): void {
    const column = this.#getColumn(event.target)
    const itemId = event.dataTransfer?.getData('text/plain') ?? ''

    const item = [...this.querySelectorAll<HTMLElement>('[data-ui-kanban-item]')].find(
      candidate => (candidate.dataset.uiKanbanItem ?? candidate.id) === itemId
    )

    if (!column || !item) return

    event.preventDefault()

    this.#requestMove(item, column, 'pointer')

    this.#clearDragState()
  }

  #onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

    const handle = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ui-kanban-handle]') : null

    const item = this.#getItem(handle)
    const currentColumn = this.#getColumn(item)

    if (!handle || !item || !currentColumn || item.getAttribute('aria-busy') === 'true') return

    const columns = [...this.querySelectorAll<HTMLElement>(kanbanColumnSelector)]
    const currentIndex = columns.indexOf(currentColumn)
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const rtl = getComputedStyle(this).direction === 'rtl'
    const target = columns[currentIndex + (rtl ? -direction : direction)]

    if (!target) return

    event.preventDefault()

    this.#requestMove(item, target, 'keyboard')
  }

  #onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse') return

    const handle = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ui-kanban-handle]') : null

    const item = this.#getItem(handle)

    if (!handle || !item || item.getAttribute('aria-busy') === 'true') return

    this.pointer = {
      active: false,
      handle,
      item,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY
    }
  }

  #onPointerMove(event: PointerEvent): void {
    if (this.pointer?.pointerId !== event.pointerId) return

    if (
      !this.pointer.active &&
      Math.hypot(event.clientX - this.pointer.startX, event.clientY - this.pointer.startY) < 8
    )
      return

    this.pointer.active = true

    this.pointer.handle.setPointerCapture(event.pointerId)

    this.pointer.item.dataset.state = 'dragging'

    const target = this.#getColumn(document.elementFromPoint(event.clientX, event.clientY))

    for (const column of this.querySelectorAll<HTMLElement>(kanbanColumnSelector)) {
      if (column === target) column.dataset.state = 'drop-target'
      else delete column.dataset.state
    }
  }

  #onPointerUp(event: PointerEvent): void {
    const pointer = this.pointer

    if (pointer?.pointerId !== event.pointerId) return

    const target = this.#getColumn(document.elementFromPoint(event.clientX, event.clientY))

    if (pointer.active && target) this.#requestMove(pointer.item, target, 'pointer')

    this.#clearDragState()
  }

  #clearDragState(): void {
    this.pointer = undefined

    for (const item of this.querySelectorAll<HTMLElement>('[data-ui-kanban-item]'))
      if (item.dataset.state === 'dragging') delete item.dataset.state

    for (const column of this.querySelectorAll<HTMLElement>(kanbanColumnSelector))
      if (column.dataset.state === 'drop-target') delete column.dataset.state
  }
}

const backToTopAttributes = ['reveal-after', 'focus-target'] as const
const backToTopFocusableSelector =
  'a[href], area[href], button, input, select, textarea, iframe, summary, [contenteditable=""], [contenteditable="true"], [tabindex]'

const isListedAttribute = (list: readonly string[], name: string | undefined): boolean =>
  name !== undefined && list.includes(name)

const findBackToTopTarget = (selector: string | null): HTMLElement | undefined => {
  if (!selector) return undefined

  try {
    const target = document.querySelector(selector)

    return target instanceof HTMLElement ? target : undefined
  } catch {
    return undefined
  }
}

/** Move focus to a landmark, making it programmatically focusable only while it holds focus. */
const focusBackToTopTarget = (target: HTMLElement): void => {
  if (!target.matches(backToTopFocusableSelector)) {
    target.setAttribute('tabindex', '-1')

    target.addEventListener(
      'blur',
      () => {
        if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex')
      },
      { once: true }
    )
  }

  target.focus({ preventScroll: true })
}

const parseBackToTopReveal = (value: string | null): number | undefined => {
  if (value === null || value.trim() === '') return undefined

  const parsed = Number(value)

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

class LumenBackToTopBehaviorElement extends LumenElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: `super` keeps the parent getter bound to this subclass's config.
    return [...new Set([...super.observedAttributes, ...backToTopAttributes])]
  }

  private abortController: AbortController | undefined
  private frame: number | undefined
  private ownsRevealState = false
  private spacePressed = false

  override connectedCallback() {
    super.connectedCallback()

    this.bind()
  }

  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (this.isConnected && previous !== value && isListedAttribute(backToTopAttributes, name)) this.bind()
  }

  override disconnectedCallback() {
    this.unbind()

    super.disconnectedCallback()
  }

  private unbind(): void {
    this.abortController?.abort()

    this.abortController = undefined

    if (this.frame !== undefined) window.cancelAnimationFrame(this.frame)

    this.frame = undefined
  }

  /** Activate like a native button: Enter on press, Space on release, both from the host only. */
  private bindKeyboard(signal: AbortSignal): void {
    this.spacePressed = false

    this.addEventListener(
      'keydown',
      event => {
        if (event.target !== this || event.defaultPrevented || event.isComposing) return

        if (event.key === 'Enter' && !event.repeat) this.click()
        else if (event.key === ' ') {
          // Space would otherwise scroll the page before the button activates.
          event.preventDefault()

          if (!event.repeat) this.spacePressed = true
        }
      },
      { signal }
    )

    this.addEventListener(
      'keyup',
      event => {
        if (event.key !== ' ') return

        const spacePressed = this.spacePressed

        this.spacePressed = false

        if (event.target === this && spacePressed && !event.defaultPrevented && !event.isComposing) this.click()
      },
      { signal }
    )

    this.addEventListener(
      'blur',
      () => {
        this.spacePressed = false
      },
      { signal }
    )
  }

  private bind(): void {
    this.unbind()

    const abort = new AbortController()
    const { signal } = abort
    const revealAfter = parseBackToTopReveal(this.getAttribute('reveal-after'))

    this.abortController = abort

    this.toggleAttribute('data-ui-back-to-top-reveal', revealAfter !== undefined)

    this.addEventListener(
      'click',
      () => {
        window.scrollTo({
          behavior:
            typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'auto'
              : 'smooth',
          top: 0
        })

        const target = findBackToTopTarget(this.getAttribute('focus-target'))

        if (target) focusBackToTopTarget(target)
      },
      { signal }
    )

    this.bindKeyboard(signal)

    if (revealAfter === undefined) {
      // Only clear reveal state this element applied, so author or third-party inert survives.
      if (this.ownsRevealState) {
        delete this.dataset.state

        this.removeAttribute('inert')

        this.ownsRevealState = false
      }

      return
    }

    const update = (): void => {
      this.frame = undefined

      const shouldShow = window.scrollY > revealAfter

      if (!shouldShow && this.contains(this.ownerDocument.activeElement)) {
        const target = findBackToTopTarget(this.getAttribute('focus-target'))

        // Without a focus target, keep a focused control visible until keyboard focus moves on.
        if (!target) return

        focusBackToTopTarget(target)
      }

      this.dataset.state = shouldShow ? 'visible' : 'hidden'

      this.toggleAttribute('inert', !shouldShow)

      this.ownsRevealState = true
    }

    const schedule = (): void => {
      this.frame ??= window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', schedule, { passive: true, signal })

    window.addEventListener('resize', schedule, { passive: true, signal })

    this.addEventListener('focusout', schedule, { signal })

    update()
  }
}

const paginationAttributes = [
  'current',
  'total',
  'href-template',
  'siblings',
  'boundaries',
  'label-navigation',
  'label-previous',
  'label-next',
  'label-page'
] as const

const defaultPaginationLabel = 'Pagination'

const createPaginationStepNode = (step: LumenPaginationStep): HTMLLIElement => {
  const item = document.createElement('li')
  const control = document.createElement(step.href === undefined ? 'span' : 'a')

  item.className = 'ui-pagination__item'

  control.className = 'ui-pagination__link ui-pagination__step'

  control.dataset.step = step.rel === 'prev' ? 'previous' : 'next'

  control.textContent = step.label

  if (step.href === undefined) control.setAttribute('aria-disabled', 'true')
  else {
    control.setAttribute('href', step.href)

    control.setAttribute('rel', step.rel)
  }

  item.append(control)

  return item
}

const createPaginationPageNode = (entry: LumenPaginationModelItem): HTMLLIElement => {
  const item = document.createElement('li')

  item.className = 'ui-pagination__item'

  if (entry.type === 'ellipsis') {
    const ellipsis = document.createElement('span')

    item.setAttribute('aria-hidden', 'true')

    item.dataset.key = entry.key

    ellipsis.className = 'ui-pagination__ellipsis'

    ellipsis.textContent = '…'

    item.append(ellipsis)

    return item
  }

  if (entry.href === undefined) {
    const control = document.createElement('span')
    const label = document.createElement('span')
    const number = document.createElement('span')

    control.className = 'ui-pagination__link'

    if (entry.current) control.setAttribute('aria-current', 'page')
    else control.setAttribute('aria-disabled', 'true')

    label.className = 'ui-sr-only'

    label.textContent = entry.label

    number.setAttribute('aria-hidden', 'true')

    number.textContent = String(entry.page)

    control.append(label, number)

    item.append(control)

    return item
  }

  const link = document.createElement('a')

  link.className = 'ui-pagination__link'

  link.setAttribute('href', entry.href)

  link.setAttribute('aria-label', entry.label)

  link.textContent = String(entry.page)

  if (entry.current) link.setAttribute('aria-current', 'page')

  item.append(link)

  return item
}

const createPaginationList = (model: LumenPaginationModel): HTMLUListElement => {
  const list = document.createElement('ul')

  list.className = 'ui-pagination__list'

  list.setAttribute('role', 'list')

  list.append(
    createPaginationStepNode(model.previous),
    ...model.items.map(createPaginationPageNode),
    createPaginationStepNode(model.next)
  )

  return list
}

const readPaginationNumber = (value: string | null): number | undefined => {
  if (value === null || value.trim() === '') return undefined

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : undefined
}

const readPaginationLabels = (element: HTMLElement): LumenPaginationLabels => {
  const labels: LumenPaginationLabels = {}
  const navigation = element.getAttribute('label-navigation')
  const next = element.getAttribute('label-next')
  const page = element.getAttribute('label-page')
  const previous = element.getAttribute('label-previous')

  if (navigation !== null) labels.navigation = navigation

  if (next !== null) labels.next = next

  if (page !== null) labels.page = page

  if (previous !== null) labels.previous = previous

  return labels
}

class LumenPaginationBehaviorElement extends LumenElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: `super` keeps the parent getter bound to this subclass's config.
    return [...new Set([...super.observedAttributes, ...paginationAttributes])]
  }

  private appliedLabel: string | undefined
  private parseWait: AbortController | undefined
  private ready = false
  private rendered: HTMLUListElement | undefined
  private slotted: Node[] | undefined

  override connectedCallback() {
    super.connectedCallback()

    // A synchronous define in <head> or a streamed response can upgrade before the parser appends
    // the slot-mode children, so wait for the document before capturing them.
    if (!this.ready && this.ownerDocument.readyState === 'loading') {
      this.waitForParse()

      return
    }

    this.ready = true

    this.render()
  }

  override disconnectedCallback() {
    this.parseWait?.abort()

    this.parseWait = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (!this.isConnected || !this.ready) return

    if (previous !== value && isListedAttribute(paginationAttributes, name)) this.render()
  }

  private waitForParse(): void {
    if (this.parseWait) return

    const wait = new AbortController()

    this.parseWait = wait

    this.ownerDocument.addEventListener(
      'DOMContentLoaded',
      () => {
        this.parseWait = undefined

        this.ready = true

        this.render()
      },
      { once: true, signal: wait.signal }
    )
  }

  private restoreSlotMode(): void {
    if (this.rendered) {
      if (this.slotted) this.rendered.replaceWith(...this.slotted)
      else this.rendered.remove()
    }

    if (this.appliedLabel !== undefined && this.getAttribute('aria-label') === this.appliedLabel) {
      this.setAttribute('aria-label', defaultPaginationLabel)
    }

    this.rendered = undefined

    this.slotted = undefined

    this.appliedLabel = undefined

    delete this.dataset.uiPaginationMode
  }

  private render(): void {
    const current = readPaginationNumber(this.getAttribute('current'))
    const total = readPaginationNumber(this.getAttribute('total'))
    const template = this.getAttribute('href-template')

    // Data mode needs every input; otherwise the light-DOM children stay in charge (slot mode).
    if (current === undefined || total === undefined || template === null) {
      this.restoreSlotMode()

      return
    }

    const siblings = readPaginationNumber(this.getAttribute('siblings'))
    const boundaries = readPaginationNumber(this.getAttribute('boundaries'))

    const model = createLumenPaginationModel({
      current,
      href: page => resolveLumenPaginationTemplateHref(template, page),
      labels: readPaginationLabels(this),
      total,
      ...(siblings === undefined ? {} : { siblings }),
      ...(boundaries === undefined ? {} : { boundaries })
    })

    const list = createPaginationList(model)
    const ariaLabel = this.getAttribute('aria-label')

    // An author-provided aria-label wins; the default or a previously derived name follows the labels.
    if (ariaLabel === null || ariaLabel === defaultPaginationLabel || ariaLabel === this.appliedLabel) {
      this.setAttribute('aria-label', model.label)

      this.appliedLabel = model.label
    }

    this.dataset.uiPaginationMode = 'data'

    if (this.rendered) this.rendered.replaceWith(list)
    else {
      this.slotted = [...this.childNodes]

      this.replaceChildren(list)
    }

    this.rendered = list
  }
}

const isUnknownArray = (value: unknown): value is unknown[] => Array.isArray(value)

const parseLanguageLocales = (value: string | null): readonly LumenLocaleOption[] => {
  if (!value) return normalizeLumenLocales(undefined)

  try {
    const parsed: unknown = JSON.parse(value)

    if (!isUnknownArray(parsed)) return normalizeLumenLocales(undefined)

    return normalizeLumenLocales(
      parsed.flatMap(item => {
        if (!item || typeof item !== 'object' || !('label' in item) || !('value' in item)) return []

        const { label, value: localeValue } = item

        return typeof label === 'string' && typeof localeValue === 'string' ? [{ label, value: localeValue }] : []
      })
    )
  } catch {
    return normalizeLumenLocales(undefined)
  }
}

class LumenLanguageToggleBehaviorElement extends LumenElement {
  private locales = normalizeLumenLocales(undefined)

  private readonly handleClick = () => {
    const { current, next } = getLumenLocalePair(this.locales, this.dataset.uiLanguageValue)

    if (!this.hasAttribute('value')) {
      document.documentElement.lang = next.value

      this.#sync(next.value)

      const storageKey = this.getAttribute('storage-key')

      if (storageKey) {
        try {
          localStorage.setItem(storageKey, next.value)
        } catch {
          // Storage can be unavailable in privacy modes.
        }
      }
    }

    this.dispatchEvent(
      new CustomEvent('ui:language-change', {
        bubbles: true,
        composed: true,
        detail: { previousValue: current.value, value: next.value }
      })
    )
  }

  #handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      event.target !== this ||
      this.matches(':disabled, [aria-disabled="true"]')
    )
      return

    if (event.key === ' ') event.preventDefault()
    else if (event.key !== 'Enter') return

    this.handleClick()
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#initialize(true)

    this.removeEventListener('click', this.handleClick)

    this.addEventListener('click', this.handleClick)

    this.removeEventListener('keydown', this.#handleKeyDown)

    this.addEventListener('keydown', this.#handleKeyDown)
  }

  override disconnectedCallback() {
    this.removeEventListener('click', this.handleClick)

    this.removeEventListener('keydown', this.#handleKeyDown)

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && name && ['default-value', 'label-template', 'locales', 'value'].includes(name))
      this.#initialize(false)
  }

  #initialize(readStorage: boolean): void {
    this.locales = parseLanguageLocales(this.getAttribute('locales'))

    const controlled = this.hasAttribute('value')
    let storedValue: string | null = null

    if (!controlled && readStorage) {
      const storageKey = this.getAttribute('storage-key')

      if (storageKey) {
        try {
          storedValue = localStorage.getItem(storageKey)
        } catch {
          // Storage can be unavailable in privacy modes.
        }
      }
    }

    const documentValue = document.documentElement.lang || undefined

    const requestedValue = controlled
      ? this.getAttribute('value') || undefined
      : (storedValue ?? this.getAttribute('default-value') ?? documentValue)

    const { current } = getLumenLocalePair(this.locales, requestedValue)

    this.#sync(current.value)

    if (!controlled) document.documentElement.lang = current.value
  }

  #sync(value: string): void {
    const { current, next } = getLumenLocalePair(this.locales, value)

    const template = this.getAttribute('label-template') ?? 'Change language from {current} to {next}'

    let label = this.querySelector<HTMLElement>('[data-ui-language-label]')

    if (!label && !this.textContent.trim()) {
      label = document.createElement('span')

      label.dataset.uiLanguageLabel = ''

      this.append(label)
    }

    this.dataset.uiLanguageValue = current.value

    this.dataset.uiLanguageNextValue = next.value

    this.setAttribute('aria-label', formatLumenLanguageLabel(template, current, next))

    if (label) {
      label.lang = next.value

      label.textContent = next.label
    }
  }
}

class LumenParticlesBehaviorElement extends LumenElement {
  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    if (this.hasAttribute('data-ui-particles-initialized')) return

    this.setAttribute('data-ui-particles-initialized', '')

    type ParticleDensity = 'low' | 'medium' | 'high'

    const densityConfig: Record<ParticleDensity, number> = {
      low: 15,
      medium: 25,
      high: 40
    }

    const particleTones = ['var(--brand)', 'var(--accent)', 'var(--glow, var(--brand))']

    const density = (this.getAttribute('data-ui-particles') || 'medium') as ParticleDensity

    const count = densityConfig[density]

    for (let i = 0; i < count; i++) {
      const particle = document.createElement('span')
      const size = Math.random() * 12 + 8

      particle.className = 'ui-particles__particle'

      const particleStyles = {
        '--ui-particle-delay': `${Math.random() * 8}s`,
        '--ui-particle-duration': `${20 + Math.random() * 15}s`,
        '--ui-particle-left': `${Math.random() * 100}%`,
        '--ui-particle-size': `${size}px`,
        '--ui-particle-tone': particleTones[Math.floor(Math.random() * particleTones.length)] ?? 'var(--brand)',
        '--ui-particle-top': `${Math.random() * 100}%`
      }

      for (const [property, value] of Object.entries(particleStyles)) {
        particle.style.setProperty(property, value)
      }

      this.appendChild(particle)
    }
  }
}

class LumenRatingBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.addEventListener(
      'click',
      e => {
        const isReadonly =
          (this.hasAttribute('readonly') && this.getAttribute('readonly') !== 'false') ||
          this.getAttribute('data-readonly') === 'true'

        if (isReadonly) return

        const button = (e.target as HTMLElement).closest<HTMLButtonElement>('.ui-rating__star')

        if (!button) return

        const stars = [...this.querySelectorAll<HTMLButtonElement>('.ui-rating__star')]

        const index = stars.indexOf(button)

        if (index === -1) return

        const newValue = index + 1

        this.setAttribute('data-value', newValue.toString())

        for (const [i, star] of stars.entries()) {
          star.setAttribute('data-active', i < newValue ? 'true' : 'false')
        }

        this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: newValue } }))
      },
      { signal: this.abortController.signal }
    )
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined

    super.disconnectedCallback()
  }
}

class LumenScrollRevealBehaviorElement extends LumenElement {
  #controller: { destroy: () => void } | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.#controller?.destroy()

    if (!hasDocument()) return

    const delay = Math.max(0, Number(this.getAttribute('delay')) || 0)

    this.style.setProperty('--ui-reveal-delay', `${delay}ms`)

    const raw = this.getAttribute('threshold')

    this.#controller = createLumenRevealController(this, {
      once: this.getAttribute('once') !== 'false',
      ...(raw === null ? {} : { threshold: Number(raw) })
    })
  }

  override disconnectedCallback(): void {
    this.#controller?.destroy()

    this.#controller = undefined
  }
}

class LumenRevealGroupBehaviorElement extends LumenScrollRevealBehaviorElement {
  override connectedCallback() {
    super.connectedCallback()

    const raw = this.getAttribute('stagger')
    const parsed = raw === null || raw.trim() === '' ? Number.NaN : Number(raw)
    const stagger = Number.isFinite(parsed) ? Math.max(0, parsed) : 80

    this.style.setProperty('--ui-reveal-stagger', `${stagger}ms`)

    for (const [index, child] of [...this.children].entries()) {
      if (child instanceof HTMLElement) {
        child.style.setProperty('--ui-reveal-index', String(index))
      }
    }
  }
}

/** Odometer reels for a formatted value, matching the Astro and React AnimatedNumber markup. */
const createOdometerOutput = (document: Document, formatted: string): HTMLSpanElement => {
  const output = document.createElement('span')

  output.setAttribute('aria-hidden', 'true')

  output.dataset.uiAnimatedNumberOutput = ''

  for (const part of splitLumenOdometer(formatted)) {
    if (part.kind === 'text') {
      output.append(part.value)

      continue
    }

    const digit = document.createElement('span')
    const placeholder = document.createElement('span')
    const reel = document.createElement('span')

    digit.className = 'ui-animated-number__digit'

    digit.style.setProperty('--ui-odometer-digit', String(part.digit))

    digit.style.setProperty('--ui-odometer-index', String(part.index))

    placeholder.className = 'ui-animated-number__placeholder'

    placeholder.textContent = String(part.digit)

    reel.className = 'ui-animated-number__reel'

    digit.append(placeholder, reel)

    output.append(digit)
  }

  return output
}

class LumenAnimatedNumberBehaviorElement extends LumenElement {
  private animationFrame: number | undefined
  private observer: IntersectionObserver | undefined
  private reveal: { destroy: () => void } | undefined

  override connectedCallback() {
    // An odometer rolls over the longer scene duration unless one is authored; set it before the
    // shared defaults add the count's slow duration.
    if (this.getAttribute('variant') === 'odometer' && !this.hasAttribute('duration')) {
      this.setAttribute('duration', 'scene')
    }

    super.connectedCallback()

    this.#animateValue()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    if (this.isConnected) this.#animateValue()
  }

  override disconnectedCallback() {
    this.observer?.disconnect()

    this.reveal?.destroy()

    this.reveal = undefined

    if (this.animationFrame !== undefined) cancelAnimationFrame(this.animationFrame)
  }

  #animateValue() {
    if (!hasDocument()) return

    this.observer?.disconnect()

    this.reveal?.destroy()

    this.reveal = undefined

    if (this.animationFrame !== undefined) cancelAnimationFrame(this.animationFrame)

    const from = Number(this.getAttribute('from'))
    const value = Number(this.getAttribute('value'))

    if (!Number.isFinite(from) || !Number.isFinite(value)) return

    const decimals = Math.max(0, Math.min(20, Number(this.getAttribute('decimals')) || 0))

    const prefix = this.getAttribute('prefix') ?? ''
    const suffix = this.getAttribute('suffix') ?? ''

    const formatter = new Intl.NumberFormat(this.getAttribute('locale') || undefined, {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
      useGrouping: this.getAttribute('grouping') !== 'false'
    })

    const format = (current: number) => `${prefix}${formatter.format(current)}${suffix}`
    const finalValue = format(value)

    if (normalizeLumenAnimatedNumberVariant(this.getAttribute('variant')) === 'odometer') {
      this.#renderOdometer(finalValue)

      return
    }

    delete this.dataset.variant

    setAttributeIfChanged(this, 'aria-label', finalValue)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
      this.textContent = finalValue

      return
    }

    this.textContent = format(from)

    this.observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return

        this.observer?.disconnect()

        const durationValue = getComputedStyle(this).getPropertyValue('--ui-motion-duration').trim()

        const duration = parseMotionDuration(durationValue)
        const startedAt = performance.now()

        const update = (now: number) => {
          const progress = Math.min(1, (now - startedAt) / Math.max(1, duration))

          const eased = 1 - (1 - progress) ** 3

          this.textContent = format(from + (value - from) * eased)

          if (progress < 1) {
            this.animationFrame = requestAnimationFrame(update)
          } else {
            this.textContent = finalValue
          }
        }

        this.animationFrame = requestAnimationFrame(update)
      },
      { threshold: 0.15 }
    )

    this.observer.observe(this)
  }

  /** Reels roll in CSS once the shared reveal controller sees the number; one copy is read aloud. */
  #renderOdometer(finalValue: string): void {
    const label = this.ownerDocument.createElement('span')

    label.className = 'ui-sr-only'

    label.textContent = finalValue

    this.removeAttribute('aria-label')

    this.dataset.variant = 'odometer'

    this.replaceChildren(createOdometerOutput(this.ownerDocument, finalValue), label)

    this.reveal = createLumenRevealController(this)
  }
}

// `dark-theme` decides which root themes count as dark, so the switch state follows it.
const themeToggleObservedAttributeNames: string[] = [...new Set([...observedAttributeNames, 'dark-theme'])]

class LumenThemeToggleBehaviorElement extends LumenElement {
  static override get observedAttributes(): string[] {
    return themeToggleObservedAttributeNames
  }

  #cancelReveal: (() => void) | undefined
  #isAnimating = false
  #stopObservingRoot: (() => void) | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!this.hasChildNodes()) {
      for (const [name, artwork] of [
        ['sun', Sun],
        ['moon', Moon]
      ] as const) {
        const icon = this.ownerDocument.createElement('span')

        icon.className = `ui-icon ui-theme-toggle__${name}`

        icon.dataset.slot = `theme-toggle-${name}`

        icon.setAttribute('aria-hidden', 'true')

        icon.innerHTML = renderLumenIconDataSvg(artwork)

        this.append(icon)
      }

      if (!this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby'))
        this.setAttribute('aria-label', 'Toggle color theme')
    }

    this.setAttribute('role', 'switch')

    const root = this.ownerDocument.documentElement

    // Mounting only puts back a choice saved earlier; a theme the page set is left alone.
    restoreLumenStoredTheme(root, this.#options())

    this.#syncChecked()

    // The root is the source of truth, so changes from React, Astro or any script move the switch.
    this.#stopObservingRoot?.()

    this.#stopObservingRoot = observeLumenRootTheme(root, this.#syncChecked)

    this.removeEventListener('click', this.#handleClick)

    this.addEventListener('click', this.#handleClick)

    this.removeEventListener('keydown', this.#handleKeyDown)

    this.addEventListener('keydown', this.#handleKeyDown)
  }

  override disconnectedCallback(): void {
    this.removeEventListener('click', this.#handleClick)

    this.removeEventListener('keydown', this.#handleKeyDown)

    this.#stopObservingRoot?.()

    this.#stopObservingRoot = undefined

    this.#cancelReveal?.()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && name === 'dark-theme') this.#syncChecked()
  }

  #options(): ResolvedLumenThemeToggleOptions {
    return resolveLumenThemeToggleOptions({
      darkTheme: this.getAttribute('dark-theme') ?? undefined,
      lightTheme: this.getAttribute('light-theme') ?? undefined,
      storageKey: this.getAttribute('storage-key') ?? undefined
    })
  }

  #syncChecked = (): void => {
    const { darkTheme } = this.#options()
    const theme = readLumenRootTheme(this.ownerDocument.documentElement, darkTheme)

    this.setAttribute('aria-checked', String(isLumenDarkTheme(theme, darkTheme)))
  }

  #handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      event.target !== this ||
      this.matches(':disabled, [aria-disabled="true"]')
    )
      return

    if (event.key === ' ') event.preventDefault()
    else if (event.key !== 'Enter') return

    this.#handleClick()
  }

  #handleClick = (): void => {
    if (this.#isAnimating) return

    const options = this.#options()

    const newTheme = resolveLumenNextTheme(
      readLumenRootTheme(this.ownerDocument.documentElement, options.darkTheme),
      options
    )

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      this.#commitTheme(newTheme, options)

      return
    }

    this.#circularReveal(newTheme, options)
  }

  #commitTheme(newTheme: string, options: ResolvedLumenThemeToggleOptions) {
    // Applies, saves and announces the theme; `ui:theme-change` starts here and bubbles to `window`.
    commitLumenTheme(this.ownerDocument.documentElement, newTheme, { ...options, source: this })

    this.#syncChecked()
  }

  #circularReveal(newTheme: string, options: ResolvedLumenThemeToggleOptions) {
    const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches

    if (isTouchDevice) {
      this.#commitTheme(newTheme, options)

      return
    }

    this.#cancelReveal?.()

    this.#isAnimating = true

    const doc = this.ownerDocument
    const rect = this.getBoundingClientRect()
    const x = Math.round(rect.left + rect.width / 2)
    const y = Math.round(rect.top + rect.height / 2)

    const maxRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

    // Read before committing, so the overlay keeps the current page color while the new theme is
    // revealed beneath it, whatever theme or palette the page uses.
    const backgroundColor = getComputedStyle(doc.body).backgroundColor
    const overlay = doc.createElement('div')

    overlay.setAttribute('aria-hidden', 'true')

    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '99999',
      pointerEvents: 'none',
      backgroundColor,
      clipPath: `circle(${maxRadius}px at ${x}px ${y}px)`,
      willChange: 'clip-path'
    })

    doc.body.appendChild(overlay)

    let raf1 = 0
    let raf2 = 0
    let timer: ReturnType<typeof globalThis.setTimeout> | undefined
    let cleaned = false
    const isCleaned = (): boolean => cleaned

    const cleanup = () => {
      if (cleaned) return

      cleaned = true

      if (raf1) cancelAnimationFrame(raf1)

      if (raf2) cancelAnimationFrame(raf2)

      if (timer !== undefined) globalThis.clearTimeout(timer)

      overlay.removeEventListener('transitionend', cleanup)

      overlay.remove()

      if (this.#cancelReveal === cleanup) {
        this.#cancelReveal = undefined

        this.#isAnimating = false
      }
    }

    this.#cancelReveal = cleanup

    this.#commitTheme(newTheme, options)

    if (isCleaned() || !this.isConnected) {
      cleanup()

      return
    }

    raf1 = requestAnimationFrame(() => {
      raf1 = 0

      if (cleaned) return

      raf2 = requestAnimationFrame(() => {
        raf2 = 0

        if (cleaned) return

        overlay.style.transition = 'clip-path 580ms cubic-bezier(0.4, 0, 0.2, 1)'

        overlay.style.clipPath = `circle(0px at ${x}px ${y}px)`

        overlay.addEventListener('transitionend', cleanup, { once: true })

        timer = globalThis.setTimeout(cleanup, 750)
      })
    })
  }
}

/**
 * Shows a region's flag in an image: at once when it's loaded, otherwise once it arrives. Until then,
 * or if it can't load, the image stays empty rather than keeping another country's flag. `isCurrent`
 * drops a response that a later region change has replaced.
 */
const showLumenPhoneFlag = async (
  image: HTMLImageElement,
  regionCode: string,
  isCurrent: () => boolean
): Promise<void> => {
  const loaded = getLoadedLumenPhoneFlagSource(regionCode)

  if (loaded) {
    image.src = loaded

    return
  }

  image.removeAttribute('src')

  const source = await loadLumenPhoneFlagSource(regionCode)

  if (source && isCurrent()) image.src = source
}

export class LumenCountryFlagElement extends LumenElement {
  static override config = {
    baseClassName: 'ui-country-flag',
    tagName: 'lumen-country-flag',
    observedAttributes: ['country', 'decorative', 'label']
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#renderFlag()
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (previous !== value && this.isConnected) this.#renderFlag()
  }

  #renderFlag() {
    const country = this.getAttribute('country') ?? ''
    const decorative = this.hasAttribute('decorative')

    this.setAttribute('aria-hidden', String(decorative))

    this.setAttribute('role', 'img')

    this.setAttribute('aria-label', this.getAttribute('label') ?? country.toUpperCase())

    this.dataset.slot = 'country-flag'

    if (!hasLumenPhoneFlag(country)) {
      this.textContent = country.toUpperCase().slice(0, 2)

      return
    }

    const current = this.firstElementChild
    const image = current instanceof HTMLImageElement ? current : document.createElement('img')

    image.alt = ''

    image.width = 24

    image.height = 18

    if (image !== current || this.childNodes.length !== 1) this.replaceChildren(image)

    showLumenPhoneFlag(image, country, () => this.getAttribute('country') === country).catch(() => undefined)
  }
}

export class LumenPhoneNumberElement extends LumenElement {
  static override config = {
    baseClassName: 'ui-phone-number',
    tagName: 'lumen-phone-number',
    observedAttributes: ['country', 'value', 'link', 'locale']
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#renderNumber()
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (previous !== value && this.isConnected) this.#renderNumber()
  }

  #renderNumber() {
    const country = getLumenPhoneCountry(this.getAttribute('country') ?? 'US', {
      locale: this.getAttribute('locale') ?? 'en'
    })

    if (!country) {
      this.textContent = '—'

      return
    }

    const input = this.getAttribute('value') ?? ''
    const engine = getLoadedLumenPhoneEngine()

    // Until the phone engine loads, the number shows as written.
    if (!engine) this.#renderWhenLoaded().catch(() => undefined)

    const number = engine
      ? engine.resolveLumenPhoneNumber(country, input)
      : { ...createEmptyLumenPhoneNumber(country), nationalNumber: sanitizeLumenPhoneInput(input) }
    const flag = document.createElement('lumen-country-flag')

    flag.setAttribute('country', number.country.regionCode)

    flag.setAttribute('decorative', '')

    const text = document.createElement('span')

    text.textContent = number.e164 ?? (number.nationalNumber || '—')

    if (this.hasAttribute('link') && number.e164) {
      const link = document.createElement('a')

      link.href = `tel:${number.e164}`

      link.className = 'ui-phone-number'

      link.append(flag, text)

      this.replaceChildren(link)
    } else {
      this.replaceChildren(flag, text)
    }
  }

  async #renderWhenLoaded() {
    const engine = await loadLumenPhoneEngine()

    if (engine && this.isConnected) this.#renderNumber()
  }
}

class LumenPhoneInputBehaviorElement extends LumenElement {
  private countrySelect: HTMLSelectElement | undefined
  private eventController: AbortController | undefined
  private initializedInput: HTMLInputElement | undefined
  private numberInput: HTMLInputElement | undefined
  #awaitingEngine = false
  #flagRegion = ''

  get e164(): string | null {
    return this.dataset.e164 || null
  }

  get valid(): boolean {
    return this.dataset.valid === 'true'
  }

  get value(): string {
    return this.numberInput?.value ?? this.getAttribute('value') ?? ''
  }

  set value(value: string) {
    this.setAttribute('value', value)
  }

  override attributeChangedCallback(name: string, previousValue: string | null, value: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (previousValue === value || !this.numberInput || !this.countrySelect) return

    this.#syncInputAttributes()

    this.#syncCountrySubmission()

    if (
      ['disabled', 'readonly', 'required', 'error-message', 'show-validation-error', 'invalid-number-message'].includes(
        name
      )
    )
      this.#commit()

    if (name === 'value') {
      this.numberInput.value = value ?? ''

      this.#commit()
    }

    if (name === 'country' && value) {
      const countryOption = [...this.countrySelect.options].find(
        option => option.value === value || option.textContent.includes(`(${value})`)
      )

      if (countryOption) {
        this.countrySelect.value = countryOption.value

        this.#commit()
      }
    }
  }

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.#ensureControls()

    this.#bindControls()

    const controls = this.querySelector<HTMLElement>('.ui-phone-input')

    if (controls) controls.dataset.phoneEnhanced = 'true'

    this.#commit()
  }

  override disconnectedCallback() {
    this.eventController?.abort()

    this.eventController = undefined
  }

  #bindControls() {
    if (!this.countrySelect || !this.numberInput) return

    this.eventController?.abort()

    this.eventController = new AbortController()

    const options = { signal: this.eventController.signal }

    this.countrySelect.addEventListener(
      'change',
      () => {
        this.#commit()
      },
      options
    )

    this.numberInput.addEventListener(
      'input',
      () => {
        this.#commit()
      },
      options
    )

    const input = this.numberInput
    const form = input.form
    const signal = this.eventController.signal

    form?.addEventListener(
      'reset',
      event => {
        queueMicrotask(() => {
          const stale = signal.aborted || event.defaultPrevented || !this.isConnected

          if (stale || this.numberInput !== input || input.form !== form) return

          this.#commit()
        })
      },
      options
    )
  }

  #commit() {
    if (!this.countrySelect || !this.numberInput) return

    const selectedOption = this.countrySelect.selectedOptions[0]
    const regionCode = selectedOption?.dataset.region ?? this.countrySelect.value
    const country = getLumenPhoneCountry(regionCode, this.#phoneOptions)

    if (!country) return

    const engine = getLoadedLumenPhoneEngine()

    // Typing and choosing a country work before the phone engine loads. The number is resolved and
    // validated once it has.
    if (!engine) {
      this.#showCountry(country)

      this.#commitWhenLoaded().catch(() => undefined)

      return
    }

    const { resolveLumenPhoneNumber } = engine
    const detected = resolveLumenPhoneNumber(country, this.numberInput.value, this.#phoneOptions)
    const allowed = [...this.countrySelect.options].some(option => option.value === detected.country.regionCode)
    const phoneNumber = allowed
      ? detected
      : resolveLumenPhoneNumber(
          country,
          detected.nationalNumber.startsWith('+') ? detected.nationalNumber.slice(1) : detected.nationalNumber,
          this.#phoneOptions
        )
    const hasInput = phoneNumber.nationalNumber.length > 0

    const invalidMessage = this.getAttribute('invalid-number-message') ?? 'Enter a complete phone number.'

    this.numberInput.value = phoneNumber.nationalNumber

    this.countrySelect.value = phoneNumber.country.regionCode

    const errorMessage =
      this.getAttribute('error-message') ||
      (this.getAttribute('show-validation-error') !== 'false' && hasInput && !phoneNumber.isValid ? invalidMessage : '')

    this.numberInput.setCustomValidity(errorMessage)

    this.numberInput.setAttribute('aria-invalid', String(Boolean(errorMessage)))

    this.dataset.invalid = String(Boolean(errorMessage))

    const controls = this.querySelector<HTMLElement>('.ui-phone-input')

    if (controls) controls.dataset.invalid = String(Boolean(errorMessage))

    const error = this.querySelector<HTMLElement>('.ui-phone-input__error')

    if (error) {
      error.textContent = errorMessage

      error.hidden = !errorMessage

      if (errorMessage) this.numberInput.setAttribute('aria-errormessage', error.id)
      else this.numberInput.removeAttribute('aria-errormessage')

      const descriptions = (this.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
      const describedBy = [...descriptions, ...(errorMessage ? [error.id] : [])].join(' ')

      if (describedBy) this.numberInput.setAttribute('aria-describedby', describedBy)
      else this.numberInput.removeAttribute('aria-describedby')
    }

    this.#showCountry(phoneNumber.country)

    this.dataset.e164 = phoneNumber.e164 ?? ''

    this.dataset.valid = String(phoneNumber.isValid)

    this.dispatchEvent(
      new CustomEvent('ui:phone-change', {
        bubbles: true,
        detail: phoneNumber
      })
    )
  }

  async #commitWhenLoaded() {
    if (this.#awaitingEngine) return

    this.#awaitingEngine = true

    const engine = await loadLumenPhoneEngine()

    this.#awaitingEngine = false

    if (engine && this.isConnected) this.#commit()
  }

  #showCountry(country: LumenPhoneCountry) {
    const flag = this.querySelector<HTMLImageElement>('[data-slot="country-flag"] img')
    const region = country.regionCode

    this.#flagRegion = region

    if (flag) showLumenPhoneFlag(flag, region, () => this.#flagRegion === region).catch(() => undefined)

    const code = this.querySelector('[data-ui-phone-code]')

    if (code) code.textContent = country.callingCode

    this.#syncCountrySubmission()
  }

  #syncCountrySubmission() {
    if (!this.numberInput || !this.countrySelect) return

    const existing = this.querySelector<HTMLInputElement>('[data-ui-phone-country-value]')

    if (!this.numberInput.readOnly || this.numberInput.disabled) {
      existing?.remove()

      return
    }

    const hidden = existing ?? document.createElement('input')

    hidden.type = 'hidden'

    hidden.dataset.uiPhoneCountryValue = ''

    hidden.name = this.countrySelect.name

    hidden.value = this.countrySelect.value

    if (!existing) this.append(hidden)
  }

  #ensureControls() {
    this.countrySelect = this.querySelector<HTMLSelectElement>('.ui-phone-input__country') ?? undefined

    this.numberInput = this.querySelector<HTMLInputElement>('.ui-phone-input__number') ?? undefined

    if (!this.countrySelect) {
      this.countrySelect = document.createElement('select')

      this.countrySelect.className = 'ui-select ui-phone-input__country'

      this.append(this.countrySelect)
    }

    if (!this.numberInput) {
      this.numberInput = document.createElement('input')

      this.numberInput.className = 'ui-input ui-phone-input__number'

      this.append(this.numberInput)
    }

    if (!this.querySelector('.ui-phone-input')) {
      const controls = document.createElement('div')

      controls.className = 'ui-phone-input ui-input-group'

      controls.dataset.slot = 'phone-input'

      this.prepend(controls)

      controls.append(this.countrySelect, this.numberInput)
    }

    if (!this.countrySelect.parentElement?.classList.contains('ui-phone-input__picker')) {
      const picker = document.createElement('span')

      picker.className = 'ui-phone-input__picker'

      picker.dataset.slot = 'phone-country'

      this.countrySelect.before(picker)

      picker.append(this.countrySelect)

      const selection = document.createElement('span')

      selection.className = 'ui-phone-input__selection'

      selection.setAttribute('aria-hidden', 'true')

      const flag = document.createElement('span')

      flag.className = 'ui-country-flag'

      flag.dataset.slot = 'country-flag'

      const image = document.createElement('img')

      image.alt = ''

      image.width = 24

      image.height = 18

      flag.append(image)

      const code = document.createElement('span')

      code.dataset.uiPhoneCode = ''

      const chevron = document.createElement('span')

      chevron.className = 'ui-phone-input__chevron'

      selection.append(flag, code, chevron)

      picker.prepend(selection)
    }

    if (!this.querySelector('.ui-phone-input__error')) {
      const error = document.createElement('span')

      error.className = 'ui-phone-input__error'

      error.id = createId('phone-error')

      error.setAttribute('role', 'alert')

      error.hidden = true

      this.append(error)
    }

    this.#syncInputAttributes()

    this.#populateCountries()

    this.countrySelect.setAttribute('aria-label', this.getAttribute('country-label') ?? 'Country code')

    this.countrySelect.name = this.getAttribute('country-name') ?? 'country'

    this.numberInput.setAttribute('autocomplete', this.getAttribute('autocomplete') ?? 'tel-national')

    this.numberInput.inputMode = 'tel'

    this.numberInput.name = this.getAttribute('name') ?? 'phone'

    this.numberInput.placeholder = this.getAttribute('placeholder') ?? 'Phone number'

    this.numberInput.type = 'tel'

    if (this.initializedInput !== this.numberInput) {
      this.initializedInput = this.numberInput

      this.numberInput.value = this.getAttribute('value') ?? this.numberInput.value
    }
  }

  #syncInputAttributes() {
    if (!this.numberInput || !this.countrySelect) return

    this.numberInput.disabled = this.hasAttribute('disabled')

    this.numberInput.readOnly = this.hasAttribute('readonly')

    this.numberInput.required = this.hasAttribute('required')

    this.countrySelect.disabled = this.numberInput.disabled || this.numberInput.readOnly

    this.toggleAttribute('data-disabled', this.numberInput.disabled)

    this.toggleAttribute('data-readonly', this.numberInput.readOnly)

    const controls = this.querySelector<HTMLElement>('.ui-phone-input')

    controls?.toggleAttribute('data-disabled', this.numberInput.disabled)

    controls?.toggleAttribute('data-readonly', this.numberInput.readOnly)

    if (controls) controls.dataset.size = this.getAttribute('visual-size') ?? 'default'

    const visualSize = this.getAttribute('visual-size')

    this.numberInput.classList.toggle('ui-input--sm', visualSize === 'sm')

    this.numberInput.classList.toggle('ui-input--lg', visualSize === 'lg')

    this.countrySelect.classList.toggle('ui-select--sm', visualSize === 'sm')

    this.countrySelect.classList.toggle('ui-select--lg', visualSize === 'lg')

    this.numberInput.id = this.getAttribute('input-id') ?? (this.numberInput.id || createId('phone-number'))

    this.numberInput.setAttribute('aria-label', this.getAttribute('number-label') ?? 'Phone number')

    this.countrySelect.setAttribute('aria-label', this.getAttribute('country-label') ?? 'Country code')

    this.countrySelect.name = this.getAttribute('country-name') ?? 'country'

    this.numberInput.name = this.getAttribute('name') ?? 'phone'

    this.numberInput.placeholder = this.getAttribute('placeholder') ?? 'Phone number'

    for (const attribute of ['minlength', 'maxlength', 'pattern', 'autocomplete']) {
      const value = this.getAttribute(attribute)

      if (value === null && attribute === 'autocomplete') this.numberInput.setAttribute(attribute, 'tel-national')
      else if (value === null) this.numberInput.removeAttribute(attribute)
      else this.numberInput.setAttribute(attribute, value)
    }
  }

  get #phoneOptions() {
    const locale = (this.getAttribute('locale') ?? this.lang) || document.documentElement.lang

    return locale ? { locale } : {}
  }

  #populateCountries() {
    if (!this.countrySelect || this.countrySelect.options.length > 0) return

    const countries = getLumenPhoneCountries(this.#phoneOptions)
    const requestedCountry = this.getAttribute('country') ?? 'US'

    for (const country of countries) {
      const option = document.createElement('option')

      option.dataset.region = country.regionCode

      option.textContent = `${country.displayName} (${country.callingCode})`

      option.value = country.regionCode

      option.defaultSelected = country.regionCode === requestedCountry || country.callingCode === requestedCountry

      option.selected = option.defaultSelected

      this.countrySelect.append(option)
    }
  }
}

class LumenAttachmentPreviewBehaviorElement extends LumenElement {
  private previewController: LumenAttachmentPreviewController | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.previewController?.destroy()

    this.previewController = createLumenAttachmentPreviewController(this)
  }

  override disconnectedCallback() {
    this.previewController?.destroy()

    this.previewController = undefined
  }
}

const speedDialRootSelector = 'lumen-speed-dial, [data-ui-speed-dial]'
const speedDialItemSelector = '[role="menuitem"], button, a[href]'
const speedDialNavigationKeys = ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'End', 'Home']

const isSpeedDialDisabled = (element: HTMLElement): boolean => element.matches(':disabled, [aria-disabled="true"]')

const isSpeedDialHiddenOrInert = (element: HTMLElement): boolean => element.closest('[hidden], [inert]') !== null

const isSpeedDialForeignOwned = (element: Element): boolean =>
  isOwnedByAnotherAdapter(element) || element.closest('[data-ui-owner]') !== null

const getSpeedDialItems = (root: HTMLElement, actions: HTMLElement): HTMLElement[] =>
  [...actions.querySelectorAll<HTMLElement>(speedDialItemSelector)].filter(
    item =>
      item.closest(speedDialRootSelector) === root &&
      !isSpeedDialForeignOwned(item) &&
      !item.matches(':disabled') &&
      !isSpeedDialHiddenOrInert(item)
  )

const getSpeedDialFocusPosition = (key: string): 'first' | 'last' | undefined => {
  if (key === 'ArrowDown' || key === 'ArrowRight') return 'first'

  if (key === 'ArrowLeft' || key === 'ArrowUp') return 'last'

  return undefined
}

const getSpeedDialTargetIndex = (key: string, currentIndex: number, count: number): number => {
  if (currentIndex < 0 && ['ArrowUp', 'ArrowLeft'].includes(key)) return count - 1

  return getLoopedIndex(key, currentIndex, count, ['ArrowDown', 'ArrowRight'])
}

const isOwnedSpeedDialKeydown = (root: HTMLElement, event: KeyboardEvent): boolean => {
  if (shouldIgnoreKeydown(event)) return false

  const target = event.target instanceof Element ? event.target : null

  if (target && isSpeedDialForeignOwned(target)) return false

  const ownerRoot = target?.closest<HTMLElement>(speedDialRootSelector) ?? null

  return ownerRoot === null || ownerRoot === root
}

const resolveSpeedDialParts = (root: HTMLElement): { actions: HTMLElement; trigger: HTMLElement } | null => {
  if (isSpeedDialForeignOwned(root)) return null

  const trigger = root.querySelector<HTMLElement>('[data-ui-speed-dial-trigger]')
  const actions = root.querySelector<HTMLElement>('[data-ui-speed-dial-actions]')

  if (!trigger || !actions) return null

  if (isSpeedDialForeignOwned(trigger) || isSpeedDialForeignOwned(actions)) return null

  if (trigger.closest(speedDialRootSelector) !== root || actions.closest(speedDialRootSelector) !== root) return null

  return { actions, trigger }
}

class LumenSpeedDialBehaviorElement extends LumenElement {
  private abortController: AbortController | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.abortController?.abort()

    this.abortController = new AbortController()

    this.#setupSpeedDial(this.abortController.signal)
  }

  override disconnectedCallback() {
    this.abortController?.abort()

    this.abortController = undefined
  }

  #setupSpeedDial(signal: AbortSignal): void {
    const parts = resolveSpeedDialParts(this)

    if (!parts) return

    const { actions, trigger } = parts
    const initiallyOpen = this.dataset.state === 'open'

    this.dataset.state = initiallyOpen ? 'open' : 'closed'

    trigger.setAttribute('aria-expanded', String(initiallyOpen))

    this.#bindTrigger(trigger, actions, signal)

    this.#bindActions(actions, trigger, signal)

    this.#bindDocumentDismissal(trigger, signal)
  }

  #openSpeedDial(trigger: HTMLElement, actions: HTMLElement, focusPosition?: 'first' | 'last'): void {
    const items = getSpeedDialItems(this, actions)

    this.dataset.state = 'open'

    trigger.setAttribute('aria-expanded', 'true')

    if (focusPosition === 'first') items[0]?.focus()

    if (focusPosition === 'last') items.at(-1)?.focus()
  }

  #closeSpeedDial(trigger: HTMLElement, restoreFocus = false): void {
    this.dataset.state = 'closed'

    trigger.setAttribute('aria-expanded', 'false')

    if (restoreFocus) trigger.focus()
  }

  #bindTrigger(trigger: HTMLElement, actions: HTMLElement, signal: AbortSignal): void {
    trigger.addEventListener(
      'click',
      event => {
        this.#handleTriggerClick(trigger, actions, event)
      },
      { signal }
    )

    trigger.addEventListener(
      'keydown',
      event => {
        this.#handleTriggerKeydown(trigger, actions, event)
      },
      { signal }
    )
  }

  #handleTriggerClick(trigger: HTMLElement, actions: HTMLElement, event: Event): void {
    if (event.defaultPrevented || isSpeedDialDisabled(trigger) || isSpeedDialHiddenOrInert(trigger)) return

    if (this.dataset.state === 'open') {
      this.#closeSpeedDial(trigger)

      return
    }

    this.#openSpeedDial(trigger, actions)
  }

  #handleTriggerKeydown(trigger: HTMLElement, actions: HTMLElement, event: KeyboardEvent): void {
    if (shouldIgnoreKeydown(event) || isSpeedDialDisabled(trigger) || isSpeedDialHiddenOrInert(trigger)) return

    if (event.key === 'Escape' && this.dataset.state === 'open') {
      event.preventDefault()

      this.#closeSpeedDial(trigger)

      return
    }

    const focusPosition = getSpeedDialFocusPosition(event.key)

    if (!focusPosition) return

    event.preventDefault()

    this.#openSpeedDial(trigger, actions, focusPosition)
  }

  #bindActions(actions: HTMLElement, trigger: HTMLElement, signal: AbortSignal): void {
    actions.addEventListener(
      'click',
      event => {
        this.#handleActionsClick(trigger, event)
      },
      { signal }
    )

    actions.addEventListener(
      'keydown',
      event => {
        this.#handleActionsKeydown(actions, trigger, event)
      },
      { signal }
    )
  }

  #handleActionsClick(trigger: HTMLElement, event: Event): void {
    if (event.defaultPrevented || !(event.target instanceof Element)) return

    const item = event.target.closest<HTMLElement>(speedDialItemSelector)

    if (!item || isSpeedDialForeignOwned(item)) return

    if (item.closest(speedDialRootSelector) !== this || isSpeedDialHiddenOrInert(item)) return

    if (isSpeedDialDisabled(item)) {
      event.preventDefault()

      return
    }

    this.#closeSpeedDial(trigger)
  }

  #handleActionsKeydown(actions: HTMLElement, trigger: HTMLElement, event: KeyboardEvent): void {
    if (!isOwnedSpeedDialKeydown(this, event)) return

    if (event.key === 'Escape') {
      event.preventDefault()

      this.#closeSpeedDial(trigger, true)

      return
    }

    if (!speedDialNavigationKeys.includes(event.key)) return

    const items = getSpeedDialItems(this, actions)

    if (!items.length) return

    const active = getScopeActiveElement(this)
    const currentIndex = items.findIndex(item => item === active)
    const targetIndex = getSpeedDialTargetIndex(event.key, currentIndex, items.length)

    event.preventDefault()

    items[targetIndex]?.focus()
  }

  #bindDocumentDismissal(trigger: HTMLElement, signal: AbortSignal): void {
    const handledPointerDowns = new WeakSet<Event>()

    this.addEventListener(
      'pointerdown',
      event => {
        handledPointerDowns.add(event)
      },
      { capture: true, signal }
    )

    document.addEventListener(
      'pointerdown',
      event => {
        if (this.dataset.state !== 'open') return

        if (handledPointerDowns.has(event) || event.composedPath().includes(this)) return

        this.#closeSpeedDial(trigger)
      },
      { signal }
    )

    document.addEventListener(
      'keydown',
      event => {
        if (this.dataset.state !== 'open' || shouldIgnoreKeydown(event) || event.key !== 'Escape') return

        event.preventDefault()

        this.#closeSpeedDial(trigger, this.contains(getScopeActiveElement(this)))
      },
      { signal }
    )
  }
}

const toggleObservedAttributes = [
  'aria-disabled',
  'controlled',
  'data-ui-controlled',
  'disabled',
  'pressed',
  'tabindex'
] as const

const toggleObservedAttributeNames: string[] = [...new Set([...observedAttributeNames, ...toggleObservedAttributes])]

const toggleNestedInteractiveSelector = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[data-ui-toggle]',
  '[role="button"]',
  '[role="checkbox"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  'lumen-button',
  'lumen-toggle'
].join(', ')

const hasEnabledToggleAttribute = (element: Element, name: string): boolean =>
  element.hasAttribute(name) && element.getAttribute(name) !== 'false'

const isTogglePressedValue = (value: string | null | undefined): boolean =>
  value !== null && value !== undefined && value !== 'false'

const isToggleForeignOwned = (element: Element): boolean =>
  isOwnedByAnotherAdapter(element) || element.closest('[data-ui-owner]') !== null

const isToggleDisabled = (element: Element): boolean =>
  element.matches(':disabled') ||
  hasEnabledToggleAttribute(element, 'disabled') ||
  element.getAttribute('aria-disabled') === 'true'

const isToggleDisabledAttribute = (name?: string): boolean => name === 'disabled' || name === 'aria-disabled'

const isToggleControlled = (element: Element): boolean =>
  element.hasAttribute('data-ui-controlled') || hasEnabledToggleAttribute(element, 'controlled')

const isToggleInteractive = (element: Element): boolean => !isToggleForeignOwned(element) && !isToggleDisabled(element)

const isToggleActivationKey = (key: string): boolean => key === 'Enter' || key === ' '

const lumenRovingGroupSelector = 'lumen-menubar, lumen-toggle-group, lumen-toolbar'

const rovingGroupBoundarySelector = [
  '[data-ui-menubar]',
  '[data-ui-radio-group]',
  '[data-ui-toggle-group]',
  '[data-ui-toolbar]',
  'lumen-menubar',
  'lumen-radio-group',
  'lumen-toggle-group',
  'lumen-toolbar'
].join(', ')

const rovingGroupItemSelector = [
  'lumen-toggle',
  '[data-ui-toggle]',
  'lumen-button',
  'button',
  'a[href]',
  '[role="button"]',
  '[role="menuitem"]'
].join(', ')
const rovingGroupForwardKeys: readonly string[] = ['ArrowRight', 'ArrowDown']
const rovingGroupKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'])
const rovingGroupObservedAttributes = ['disabled', 'hidden', 'inert', 'aria-disabled']

const isRovingGroupHiddenOrInert = (element: Element): boolean => element.closest('[hidden], [inert]') !== null

const isRovingGroupDisabled = (element: Element): boolean =>
  element.matches(':disabled') || hasEnabledToggleAttribute(element, 'disabled')

const isRovingGroupAriaDisabled = (element: Element): boolean => element.getAttribute('aria-disabled') === 'true'

const isNavigableRovingGroupItem = (item: Element): boolean =>
  !isRovingGroupDisabled(item) && !isRovingGroupHiddenOrInert(item)

const isVisibleNativeDisabledItem = (item: Element): boolean =>
  item.matches(':disabled') && !isRovingGroupHiddenOrInert(item)

const hasOwnedRovingGroupAncestorItem = (root: HTMLElement, item: Element): boolean => {
  const ancestorItem = item.parentElement?.closest(rovingGroupItemSelector) ?? null

  return ancestorItem !== null && ancestorItem !== root && root.contains(ancestorItem)
}

const isOwnedRovingGroupItem = (root: HTMLElement, item: Element): boolean =>
  item !== root &&
  item.closest(rovingGroupBoundarySelector) === root &&
  !isToggleForeignOwned(item) &&
  !hasOwnedRovingGroupAncestorItem(root, item)

const isOwnedByLumenRovingGroup = (element: Element): boolean => {
  const group = element.closest<HTMLElement>(rovingGroupBoundarySelector)

  if (!group?.matches(lumenRovingGroupSelector)) return false

  return !isToggleForeignOwned(group) && isOwnedRovingGroupItem(group, element)
}

const isToggleFocusDisabled = (element: Element): boolean => {
  if (!isToggleDisabled(element)) return false

  if (isRovingGroupDisabled(element)) return true

  return !isOwnedByLumenRovingGroup(element)
}

const isToggleKeyboardEvent = (event: Event, element: Element): event is KeyboardEvent => {
  if (event instanceof KeyboardEvent) return true

  const view = element.ownerDocument.defaultView

  return view !== null && event instanceof view.KeyboardEvent
}

class LumenToggleBehaviorElement extends LumenElement {
  static override get observedAttributes(): string[] {
    return toggleObservedAttributeNames
  }

  #abortController: AbortController | undefined
  #authoredAriaDisabled: string | null = null
  #connected = false
  #disabledAriaApplied = false
  #disabledFocusApplied = false
  #enabledTabIndex: string | null = null
  #syncingAttributes = false

  override connectedCallback() {
    const authoredTabIndex = this.getAttribute('tabindex')

    super.connectedCallback()

    if (!hasDocument()) return

    this.#abortController?.abort()

    this.#abortController = undefined

    this.#connected = true

    if (isToggleForeignOwned(this)) return

    this.#syncPressedAttribute()

    this.#syncDisabledAria()

    this.#syncFocusState(true, authoredTabIndex)

    this.#abortController = new AbortController()

    this.#bindEvents(this.#abortController.signal)
  }

  override disconnectedCallback() {
    this.#connected = false

    this.#abortController?.abort()

    this.#abortController = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.#shouldIgnoreAttributeChange(previousValue, value)) return

    if (name === 'pressed') {
      this.#setPressedAttributeValue(isTogglePressedValue(value))

      return
    }

    if (name === 'tabindex') {
      this.#handleTabIndexChange(value)

      return
    }

    if (name === 'aria-disabled') this.#handleAriaDisabledChange(value)

    if (isToggleDisabledAttribute(name)) this.#syncDisabledState()
  }

  #shouldIgnoreAttributeChange(previousValue?: string | null, value?: string | null): boolean {
    return (
      !this.#connected ||
      !this.isConnected ||
      this.#syncingAttributes ||
      previousValue === value ||
      isToggleForeignOwned(this)
    )
  }

  #bindEvents(signal: AbortSignal): void {
    const root = this.getRootNode()
    const eventRoot: EventTarget = root instanceof Document || root instanceof ShadowRoot ? root : this.ownerDocument

    this.addEventListener(
      'click',
      event => {
        if (!event.bubbles) this.#handleClick(event)
      },
      { signal }
    )

    eventRoot.addEventListener(
      'click',
      event => {
        if (event.bubbles && this.#isClickTarget(event)) this.#handleClick(event)
      },
      { signal }
    )

    this.addEventListener(
      'keydown',
      event => {
        if (!event.bubbles) this.#handleKeydown(event)
      },
      { signal }
    )

    eventRoot.addEventListener(
      'keydown',
      event => {
        if (isToggleKeyboardEvent(event, this) && event.bubbles && event.target === this) this.#handleKeydown(event)
      },
      { signal }
    )
  }

  #isClickTarget(event: Event): boolean {
    for (const node of event.composedPath()) {
      if (node === this) return true

      if (node instanceof Element && node.matches(toggleNestedInteractiveSelector)) return false
    }

    return false
  }

  #handleAriaDisabledChange(value?: string | null): void {
    this.#authoredAriaDisabled = value ?? null

    if (!hasEnabledToggleAttribute(this, 'disabled')) this.#disabledAriaApplied = false
  }

  #handleTabIndexChange(value?: string | null): void {
    this.#disabledFocusApplied = false

    this.#enabledTabIndex = value ?? null
  }

  #syncDisabledState(): void {
    this.#syncDisabledAria()

    this.#syncFocusState(false, null)
  }

  #syncPressedAttribute(): void {
    if (!this.hasAttribute('pressed')) return

    this.#setPressedAttributeValue(this.getAttribute('pressed') !== 'false')
  }

  #setPressedAttributeValue(pressed: boolean): void {
    const nextValue = String(pressed)

    if (this.getAttribute('aria-pressed') === nextValue) return

    this.#syncingAttributes = true

    try {
      this.setAttribute('aria-pressed', nextValue)
    } finally {
      this.#syncingAttributes = false
    }
  }

  #setAriaDisabled(value: string | null): void {
    if (this.getAttribute('aria-disabled') === value) return

    this.#syncingAttributes = true

    try {
      if (value === null) this.removeAttribute('aria-disabled')
      else this.setAttribute('aria-disabled', value)
    } finally {
      this.#syncingAttributes = false
    }
  }

  #syncDisabledAria(): void {
    if (hasEnabledToggleAttribute(this, 'disabled')) {
      if (!this.#disabledAriaApplied) {
        this.#authoredAriaDisabled = this.getAttribute('aria-disabled')

        this.#disabledAriaApplied = true
      }

      this.#setAriaDisabled('true')

      return
    }

    if (!this.#disabledAriaApplied) return

    this.#disabledAriaApplied = false

    if (this.getAttribute('aria-disabled') === 'true') this.#setAriaDisabled(this.#authoredAriaDisabled)
  }

  #setTabIndex(value: string): void {
    if (this.getAttribute('tabindex') === value) return

    this.#syncingAttributes = true

    try {
      this.setAttribute('tabindex', value)
    } finally {
      this.#syncingAttributes = false
    }
  }

  #applyDisabledFocusState(currentTabIndex: string): void {
    if (this.#disabledFocusApplied) return

    this.#enabledTabIndex = currentTabIndex

    if (currentTabIndex === '-1') return

    this.#disabledFocusApplied = true

    this.#setTabIndex('-1')
  }

  #syncFocusState(onConnect: boolean, authoredTabIndex: string | null): void {
    const rawTabIndex = onConnect ? authoredTabIndex : this.getAttribute('tabindex')
    const currentTabIndex = rawTabIndex ?? '0'

    if (isToggleFocusDisabled(this)) {
      this.#applyDisabledFocusState(currentTabIndex)

      return
    }

    if (!this.#disabledFocusApplied) {
      if (onConnect) this.#enabledTabIndex = currentTabIndex

      return
    }

    this.#disabledFocusApplied = false

    if (this.getAttribute('tabindex') === '-1') this.#setTabIndex(this.#enabledTabIndex ?? '0')
  }

  #commitPressedState(pressed: boolean): void {
    const nextValue = String(pressed)

    this.#syncingAttributes = true

    try {
      this.setAttribute('aria-pressed', nextValue)

      if (this.hasAttribute('pressed')) this.setAttribute('pressed', nextValue)
    } finally {
      this.#syncingAttributes = false
    }
  }

  #handleClick(event: Event): void {
    if (event.defaultPrevented || !isToggleInteractive(this)) return

    const pressed = this.getAttribute('aria-pressed') !== 'true'

    const intent = new CustomEvent('ui:toggle-intent', {
      bubbles: true,
      cancelable: true,
      detail: { pressed }
    })

    this.dispatchEvent(intent)

    if (intent.defaultPrevented || isToggleControlled(this)) return

    this.#commitPressedState(pressed)
  }

  #handleKeydown(event: KeyboardEvent): void {
    if (shouldIgnoreKeydown(event) || event.repeat || event.target !== this || !isToggleInteractive(this)) return

    if (!isToggleActivationKey(event.key)) return

    event.preventDefault()

    this.click()
  }
}

const getOwnedRovingGroupItems = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(rovingGroupItemSelector)].filter(item => isOwnedRovingGroupItem(root, item))

const setRovingTabIndex = (item: HTMLElement, value: 0 | -1): void => {
  const attributeValue = String(value)

  if (item.tabIndex === value && item.getAttribute('tabindex') === attributeValue) return

  item.tabIndex = value
}

const selectRovingGroupTabStop = (
  candidates: readonly HTMLElement[],
  activeTabStop: HTMLElement | null
): HTMLElement | undefined => (activeTabStop && candidates.includes(activeTabStop) ? activeTabStop : candidates[0])

const resolveRovingGroupTabStop = (
  root: HTMLElement,
  items: readonly HTMLElement[],
  activeTabStop: HTMLElement | null
): HTMLElement | undefined => {
  const navigableItems = items.filter(isNavigableRovingGroupItem)
  const activeElement = getScopeActiveElement(root)
  const focusedItem = navigableItems.find(item => item === activeElement)

  if (focusedItem) return focusedItem

  const enabledNavigableItems = navigableItems.filter(item => !isRovingGroupAriaDisabled(item))

  if (enabledNavigableItems.length > 0) return selectRovingGroupTabStop(enabledNavigableItems, activeTabStop)

  if (navigableItems.length > 0) return selectRovingGroupTabStop(navigableItems, activeTabStop)

  return selectRovingGroupTabStop(items.filter(isVisibleNativeDisabledItem), activeTabStop)
}

const getTargetElement = (target: EventTarget | null): Element | null => {
  if (!(target instanceof Node)) return null

  return target instanceof Element ? target : target.parentElement
}

const isOwnedRovingGroupTarget = (root: HTMLElement, element: Element): boolean =>
  element !== root && !isToggleForeignOwned(element) && element.closest(rovingGroupBoundarySelector) === root

const hasNestedInteractiveDescendant = (item: Element, targetElement: Element): boolean => {
  const closestInteractive = targetElement.closest(toggleNestedInteractiveSelector)

  return closestInteractive !== null && closestInteractive !== item && item.contains(closestInteractive)
}

const resolveRovingGroupTargetItem = (root: HTMLElement, target: EventTarget | null): HTMLElement | null => {
  const targetElement = getTargetElement(target)

  if (!targetElement || !isOwnedRovingGroupTarget(root, targetElement)) return null

  const item = targetElement.closest<HTMLElement>(rovingGroupItemSelector)

  if (!item || !isOwnedRovingGroupItem(root, item)) return null

  return hasNestedInteractiveDescendant(item, targetElement) ? null : item
}

const isIgnoredRovingGroupKeydown = (root: Element, event: KeyboardEvent): boolean =>
  isToggleForeignOwned(root) || shouldIgnoreKeydown(event) || !rovingGroupKeys.has(event.key)

const getNextNavigableRovingGroupItem = (
  items: readonly HTMLElement[],
  key: string,
  currentIndex: number
): HTMLElement | undefined => {
  const nextIndex = getLoopedIndex(key, currentIndex, items.length, rovingGroupForwardKeys)
  const step = key === 'Home' || rovingGroupForwardKeys.includes(key) ? 1 : -1

  for (let offset = 0; offset < items.length; offset += 1) {
    const item = items[(nextIndex + offset * step + items.length) % items.length]

    if (item && isNavigableRovingGroupItem(item)) return item
  }

  return undefined
}

class LumenRovingGroupBehaviorElement extends LumenElement {
  #abortController: AbortController | undefined
  #activeTabStop: HTMLElement | null = null
  #boundAttributeApplied = false
  #observer: MutationObserver | undefined

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.#teardown()

    if (isToggleForeignOwned(this)) return

    if (this.dataset.uiBound !== 'true') {
      this.dataset.uiBound = 'true'

      this.#boundAttributeApplied = true
    }

    this.#syncTabStops()

    this.#abortController = new AbortController()

    this.#bindEvents(this.#abortController.signal)

    this.#observeMutations()
  }

  override disconnectedCallback() {
    this.#teardown()

    super.disconnectedCallback()
  }

  #teardown(): void {
    this.#abortController?.abort()

    this.#abortController = undefined

    this.#observer?.disconnect()

    this.#observer = undefined

    this.#activeTabStop = null

    if (this.#boundAttributeApplied) {
      delete this.dataset.uiBound

      this.#boundAttributeApplied = false
    }
  }

  #bindEvents(signal: AbortSignal): void {
    const root = this.getRootNode()
    const eventRoot: EventTarget = root instanceof Document || root instanceof ShadowRoot ? root : this.ownerDocument

    eventRoot.addEventListener(
      'keydown',
      event => {
        if (
          isToggleKeyboardEvent(event, this) &&
          event.bubbles &&
          event.target instanceof Node &&
          this.contains(event.target)
        ) {
          this.#handleKeydown(event)
        }
      },
      { signal }
    )

    this.addEventListener(
      'focusin',
      event => {
        this.#handleFocusIn(event)
      },
      { signal }
    )
  }

  #observeMutations(): void {
    if (typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(() => {
      if (!this.isConnected || isToggleForeignOwned(this)) return

      this.#syncTabStops()
    })

    this.#observer.observe(this, {
      attributeFilter: rovingGroupObservedAttributes,
      attributes: true,
      childList: true,
      subtree: true
    })
  }

  #applyTabStop(items: readonly HTMLElement[], activeItem: HTMLElement | undefined): void {
    this.#activeTabStop = activeItem ?? null

    for (const item of items) {
      setRovingTabIndex(item, item === activeItem ? 0 : -1)
    }
  }

  #syncTabStops(): void {
    const items = getOwnedRovingGroupItems(this)

    if (!items.length) {
      this.#activeTabStop = null

      return
    }

    this.#applyTabStop(items, resolveRovingGroupTabStop(this, items, this.#activeTabStop))
  }

  #handleFocusIn(event: FocusEvent): void {
    if (isToggleForeignOwned(this)) return

    const targetItem = resolveRovingGroupTargetItem(this, event.target)

    if (!targetItem || !isNavigableRovingGroupItem(targetItem)) return

    this.#applyTabStop(getOwnedRovingGroupItems(this), targetItem)
  }

  #handleKeydown(event: KeyboardEvent): void {
    if (isIgnoredRovingGroupKeydown(this, event)) return

    const targetItem = resolveRovingGroupTargetItem(this, event.target)

    if (!targetItem || isRovingGroupHiddenOrInert(targetItem)) return

    const items = getOwnedRovingGroupItems(this)
    const currentIndex = items.indexOf(targetItem)

    if (currentIndex < 0) return

    const directionalKey = getLumenDirectionalKey(this, event.key)
    const nextItem = getNextNavigableRovingGroupItem(items, directionalKey, currentIndex)

    if (!nextItem) return

    event.preventDefault()

    this.#applyTabStop(items, nextItem)

    nextItem.focus()
  }
}

const withObservedAttributes = (config: LumenElementConfig): LumenElementConfig => ({
  ...config,
  observedAttributes: observedAttributeNames
})

const createLumenElementClass = (config: LumenElementConfig): LumenElementConstructor =>
  createStandaloneLumenElementClass(withObservedAttributes(config))

const withScalarObservedAttributes = (config: LumenElementConfig): LumenElementConfig => ({
  ...config,
  observedAttributes: scalarObservedAttributeNames
})

const createLumenBehaviorElementClass = (BaseElement: typeof LumenElement, config: LumenElementConfig) =>
  class extends BaseElement {
    static override config =
      BaseElement === LumenScalarFormControlElement || BaseElement.prototype instanceof LumenScalarFormControlElement
        ? withScalarObservedAttributes(config)
        : withObservedAttributes(config)
  }

const behaviorElementClasses: Partial<Record<LumenComponentName, typeof LumenElement>> = {
  AlertDialog: LumenDialogBehaviorElement,
  AttachmentPreview: LumenAttachmentPreviewBehaviorElement,
  Anchor: LumenAnchorBehaviorElement,
  AnimatedNumber: LumenAnimatedNumberBehaviorElement,
  BackToTop: LumenBackToTopBehaviorElement,
  BarChart: LumenBarChartBehaviorElement,
  Breadcrumb: LumenBreadcrumbBehaviorElement,
  Cascader: LumenCascaderBehaviorElement,
  Checkbox: LumenScalarFormControlElement,
  Code: LumenCodeBehaviorElement,
  CodeTabs: LumenTabsBehaviorElement,
  ColorPicker: LumenScalarFormControlElement,
  ComboChart: LumenComboChartBehaviorElement,
  CopyButton: LumenCopyButtonBehaviorElement,
  Dialog: LumenDialogBehaviorElement,
  Drawer: LumenDialogBehaviorElement,
  DropdownMenu: LumenDisclosureBehaviorElement,
  FileUpload: LumenFileUploadBehaviorElement,
  Graphic: LumenGraphicBehaviorElement,
  CalendarHeatmap: LumenCalendarHeatmapElement,
  FunnelChart: LumenFunnelChartElement,
  BoxPlot: LumenBoxPlotElement,
  Heatmap: LumenHeatmapBehaviorElement,
  HoverCard: LumenDisclosureBehaviorElement,
  Histogram: LumenHistogramBehaviorElement,
  WaterfallChart: LumenWaterfallChartBehaviorElement,
  Illustration: LumenIllustrationBehaviorElement,
  Icon: LumenIconBehaviorElement,
  KanbanBoard: LumenKanbanBoardBehaviorElement,
  LanguageToggle: LumenLanguageToggleBehaviorElement,
  LineChart: LumenLineChartBehaviorElement,
  ListBox: LumenListBoxBehaviorElement,
  Menubar: LumenRovingGroupBehaviorElement,
  Mentions: LumenMentionsBehaviorElement,
  MessageScroller: MessageElement,
  NativeSelect: LumenNativeSelectFormControlElement,
  NumberField: LumenScalarFormControlElement,
  Pagination: LumenPaginationBehaviorElement,
  Particles: LumenParticlesBehaviorElement,
  PieChart: LumenPieChartBehaviorElement,
  PhoneInput: LumenPhoneInputBehaviorElement,
  Popover: LumenDisclosureBehaviorElement,
  Popconfirm: LumenDisclosureBehaviorElement,
  PasswordField: LumenPasswordFieldBehaviorElement,
  Rating: LumenRatingBehaviorElement,
  RangeChart: LumenRangeChartBehaviorElement,
  RevealGroup: LumenRevealGroupBehaviorElement,
  ScrollProgress: LumenScrollProgressBehaviorElement,
  ScrollReveal: LumenScrollRevealBehaviorElement,
  ScatterChart: LumenScatterChartBehaviorElement,
  SearchField: LumenScalarFormControlElement,
  Select: LumenSelectBehaviorElement,
  Sheet: LumenDialogBehaviorElement,
  Slider: LumenScalarFormControlElement,
  Sparkline: LumenSparklineBehaviorElement,
  SpeedDial: LumenSpeedDialBehaviorElement,
  Switch: LumenScalarFormControlElement,
  Table: LumenTableBehaviorElement,
  Tabs: LumenTabsBehaviorElement,
  Textarea: LumenTextareaFormControlElement,
  ThemeBuilder: LumenThemeBuilderBehaviorElement,
  ThemeToggle: LumenThemeToggleBehaviorElement,
  Toast: LumenToastBehaviorElement,
  ToastViewport: LumenToastViewportBehaviorElement,
  TimeField: LumenScalarFormControlElement,
  Toggle: LumenToggleBehaviorElement,
  ToggleGroup: LumenRovingGroupBehaviorElement,
  Toolbar: LumenRovingGroupBehaviorElement,
  Tour: LumenTourBehaviorElement,
  Transfer: LumenTransferBehaviorElement,
  TreeSelect: LumenTreeSelectBehaviorElement,
  Tooltip: LumenTooltipBehaviorElement
}

const granularElementClasses: Partial<Record<LumenComponentName, LumenElementConstructor>> = {
  DataTable: LumenDataTableBehaviorElement,
  Progress: LumenProgressBehaviorElement,
  Table: LumenTableBehaviorElement,
  AmountField: LumenAmountFieldElement,
  ChangeSummary: GranularLumenChangeSummaryElement,
  FilterBar: GranularLumenFilterBarElement,
  Badge: GranularLumenBadgeElement,
  CalendarHeatmap: LumenCalendarHeatmapElement,
  FunnelChart: LumenFunnelChartElement,
  BoxPlot: LumenBoxPlotElement,
  BulletChart: LumenBulletChartElement,
  LollipopChart: LumenLollipopChartElement,
  DumbbellChart: LumenDumbbellChartElement,
  Button: GranularLumenButtonElement,
  Card: GranularLumenCardElement,
  CheckboxCard: LumenCheckboxCardElement,
  RadioCard: LumenRadioCardElement,
  Timeline: GranularLumenTimelineElement,
  Timer: GranularLumenTimerElement,
  CharacterCount: GranularLumenCharacterCountElement,
  FormattedNumber: GranularLumenFormattedNumberElement,
  Meter: GranularLumenMeterElement,
  Stat: GranularLumenStatElement,
  StatGroup: GranularLumenStatGroupElement,
  CardContent: GranularLumenCardContentElement,
  CardDescription: GranularLumenCardDescriptionElement,
  CardFooter: GranularLumenCardFooterElement,
  CardHeader: GranularLumenCardHeaderElement,
  CardTitle: GranularLumenCardTitleElement,
  Combobox: GranularLumenComboboxElement,
  Dialog: LumenDialogElement,
  DialogBody: LumenDialogBodyElement,
  DialogHeader: LumenDialogHeaderElement,
  DialogFooter: LumenDialogFooterElement,
  DialogTitle: LumenDialogTitleElement,
  DialogClose: LumenDialogCloseElement,
  DialogForm: GranularLumenDialogFormElement,
  Anchor: LumenAnchorElement,
  ScrollProgress: LumenScrollProgressElement,
  SearchDialog: GranularLumenSearchDialogElement,
  SearchDialogTrigger: GranularLumenSearchDialogTriggerElement,
  SearchField: LumenSearchFieldElement,
  SecretValue: GranularLumenSecretValueElement,
  ReorderableList: GranularLumenReorderableListElement,
  SelectionBar: GranularLumenSelectionBarElement,
  Collapsible: LumenCollapsibleElement,
  Empty: LumenEmptyElement,
  Kbd: LumenKbdElement,
  Link: LumenLinkElement,
  SkipLink: LumenSkipLinkElement,
  Container: GranularLumenContainerElement,
  Direction: GranularLumenDirectionElement,
  Grid: GranularLumenGridElement,
  FeatureGrid: GranularLumenFeatureGridElement,
  Hero: GranularLumenHeroElement,
  PageHeader: GranularLumenPageHeaderElement,
  Steps: GranularLumenStepsElement,
  SectionHeader: GranularLumenSectionHeaderElement,
  ScatterChart: LumenScatterChartRegisteredElement,
  DeviceFrame: GranularLumenDeviceFrameElement,
  SplitText: GranularLumenSplitTextElement,

  WorldMap: GranularLumenWorldMapElement,
  Marquee: GranularLumenMarqueeElement,
  ShareLinks: GranularLumenShareLinksElement,
  Testimonial: GranularLumenTestimonialElement,
  TestimonialGroup: GranularLumenTestimonialGroupElement,
  TextRoll: GranularLumenTextRollElement,
  Parallax: GranularLumenParallaxElement,
  ViewProgress: GranularLumenViewProgressElement,
  ImageComparison: GranularLumenImageComparisonElement,
  MediaViewport: GranularLumenMediaViewportElement,
  MediaThumbnail: GranularLumenMediaThumbnailElement,
  MediaFilmstrip: GranularLumenMediaFilmstripElement,
  InlineEdit: GranularLumenInlineEditElement,
  Input: GranularLumenInputElement,
  Label: GranularLumenLabelElement,
  Separator: GranularLumenSeparatorElement,
  SettingsRow: GranularLumenSettingsRowElement,
  Sidebar: GranularLumenSidebarElement,
  SidebarItem: GranularLumenSidebarItemElement,
  SidebarTrigger: GranularLumenSidebarTriggerElement,
  ButtonLink: GranularLumenButtonLinkElement,
  Skeleton: GranularLumenSkeletonElement,
  Spinner: GranularLumenSpinnerElement,
  StatusDot: GranularLumenStatusDotElement,
  SwipeCard: GranularLumenSwipeCardElement,
  Terminal: GranularLumenTerminalElement,
  InstallCommand: GranularLumenInstallCommandElement,
  HeadingAnchor: GranularLumenHeadingAnchorElement,
  LoadMore: GranularLumenLoadMoreElement,
  PageNav: GranularLumenPageNavElement,
  RouteProgress: GranularLumenRouteProgressElement,
  Stack: GranularLumenStackElement,
  Typography: GranularLumenTypographyElement,
  VisuallyHidden: GranularLumenVisuallyHiddenElement,
  VirtualList: GranularLumenVirtualListElement,
  ChartMotion: GranularLumenChartMotionElement,
  MotionGroup: GranularLumenMotionGroupElement,
  VisualEffect: GranularLumenVisualEffectElement,
  ApprovalCard: GranularLumenApprovalCardElement,
  AppHeader: GranularLumenAppHeaderElement,
  SiteFooter: GranularLumenSiteFooterElement,
  SiteHeader: GranularLumenSiteHeaderElement,
  MessageActions: GranularLumenMessageActionsElement,
  PromptComposer: GranularLumenPromptComposerElement,
  PromptSuggestions: GranularLumenPromptSuggestionsElement,
  Reasoning: GranularLumenReasoningElement,
  SourceCitation: GranularLumenSourceCitationElement,
  StreamMessage: GranularLumenStreamMessageElement,
  ToolActivity: GranularLumenToolActivityElement
}

const elementClasses = Object.fromEntries(
  lumenComponentNames.map(componentName => {
    const granularClass = granularElementClasses[componentName]

    if (granularClass) return [componentName, granularClass]

    const behaviorClass = behaviorElementClasses[componentName]

    if (behaviorClass) {
      return [componentName, createLumenBehaviorElementClass(behaviorClass, elementConfigs[componentName])]
    }

    return [componentName, createLumenElementClass(elementConfigs[componentName])]
  })
) as Record<LumenComponentName, LumenElementConstructor>

const elementDefinitions = lumenComponentNames.map(componentName => {
  const config = elementConfigs[componentName]

  return [config.tagName, elementClasses[componentName]] as const
})

type LumenCustomElementRegistry = Pick<CustomElementRegistry, 'define' | 'get'>

const resolveCustomElementRegistry = (
  registry: LumenCustomElementRegistry | undefined
): LumenCustomElementRegistry | undefined =>
  registry ?? (typeof customElements === 'undefined' ? undefined : customElements)

const isComponentNameList = (
  value: LumenCustomElementRegistry | readonly LumenComponentName[] | undefined
): value is readonly LumenComponentName[] => Array.isArray(value)

export const enhanceLumenElements = (scope: ParentNode = document): void => {
  enhanceLumenDateRangePickers(scope)

  enhanceLumenDatePickers(scope)

  enhanceLumenInputOTPs(scope)

  initLumenFields(scope)

  initLumenForms(scope)

  enhanceLumenPasswordFields(scope)

  enhanceLumenListBoxes(scope)
}

// Components whose rendered markup contains other Lumen custom elements.
const elementDependencies: Partial<Record<LumenComponentName, readonly LumenComponentName[]>> = {
  HeadingAnchor: ['CopyButton'],
  InstallCommand: ['CopyButton'],
  MessageActions: ['CopyButton'],
  ShareLinks: ['CopyButton'],
  Terminal: ['CopyButton'],
  TestimonialGroup: ['Testimonial']
}

const withElementDependencies = (names: readonly LumenComponentName[]): Set<LumenComponentName> => {
  const resolved = new Set<LumenComponentName>()
  const pending = [...names]

  for (let name = pending.shift(); name !== undefined; name = pending.shift()) {
    if (resolved.has(name)) continue

    resolved.add(name)

    pending.push(...(elementDependencies[name] ?? []))
  }

  return resolved
}

export const defineLumenElements = (
  componentNamesOrRegistry?: LumenCustomElementRegistry | readonly LumenComponentName[],
  suppliedRegistry?: LumenCustomElementRegistry
): void => {
  const componentNames = isComponentNameList(componentNamesOrRegistry) ? componentNamesOrRegistry : lumenComponentNames

  const customElementsRegistry = resolveCustomElementRegistry(
    isComponentNameList(componentNamesOrRegistry) ? suppliedRegistry : componentNamesOrRegistry
  )

  if (!customElementsRegistry) return

  for (const componentName of withElementDependencies(componentNames)) {
    const config = (elementConfigs as Readonly<Record<string, LumenElementConfig>>)[componentName]

    const element = (elementClasses as Readonly<Record<string, LumenElementConstructor>>)[componentName]

    if (!config || !element) {
      throw new TypeError(`Unknown Lumen component name: ${componentName}`)
    }

    if (!customElementsRegistry.get(config.tagName)) {
      customElementsRegistry.define(config.tagName, element)
    }
  }

  // SecretValue composes the registered CopyButton for its post-reveal copy action.
  if (componentNames.includes('SecretValue') && !customElementsRegistry.get(elementConfigs.CopyButton.tagName)) {
    customElementsRegistry.define(elementConfigs.CopyButton.tagName, elementClasses.CopyButton)
  }

  if (componentNames.includes('PhoneInput')) {
    for (const presentation of [LumenCountryFlagElement, LumenPhoneNumberElement]) {
      if (!customElementsRegistry.get(presentation.config.tagName)) {
        customElementsRegistry.define(presentation.config.tagName, presentation)
      }
    }
  }

  installToastController()

  installFormController()

  installRichTextEditorController()

  installScheduleController()

  installResizableController()

  installContextMenuController()

  installDateRangePickerController()

  installDatePickerController()

  installInputOtpController()

  installCalendarController()
}

export const installLumenControllers = (): void => {
  installDateRangePickerController()

  installDatePickerController()

  installInputOtpController()
}

export const lumenElementDefinitions = elementDefinitions

export const LumenAccordionElement = elementClasses.Accordion
export const LumenAlertElement = elementClasses.Alert
export const LumenAlertDialogElement = elementClasses.AlertDialog
export const LumenAgendaElement = elementClasses.Agenda
export const LumenAspectRatioElement = elementClasses.AspectRatio
export const LumenAttachmentElement = elementClasses.Attachment
export const LumenAutocompleteElement = elementClasses.Autocomplete
export const LumenAvatarElement = elementClasses.Avatar
export const LumenBadgeElement = elementClasses.Badge
export const LumenBarChartElement = elementClasses.BarChart
export const LumenBreadcrumbElement = elementClasses.Breadcrumb
export const LumenBubbleElement = elementClasses.Bubble
export const LumenButtonElement = elementClasses.Button
export const LumenButtonGroupElement = elementClasses.ButtonGroup
export const LumenCalendarElement = elementClasses.Calendar
export const LumenCardElement = elementClasses.Card
export const LumenCardContentElement = elementClasses.CardContent
export const LumenCardDescriptionElement = elementClasses.CardDescription
export const LumenCardFooterElement = elementClasses.CardFooter
export const LumenCardHeaderElement = elementClasses.CardHeader
export const LumenCardTitleElement = elementClasses.CardTitle
export const LumenCarouselElement = elementClasses.Carousel
export const LumenChartElement = elementClasses.Chart
export const LumenCheckboxElement = elementClasses.Checkbox
export { LumenCollapsibleElement } from './editorial-behaviors.js'
export const LumenComboChartElement = elementClasses.ComboChart
export const LumenCodeElement = elementClasses.Code
export const LumenCodeTabsElement = elementClasses.CodeTabs
export const LumenComboboxElement = elementClasses.Combobox
export const LumenCommandElement = elementClasses.Command
export const LumenContextNavigationElement = elementClasses.ContextNavigation
export const LumenColorPickerElement = elementClasses.ColorPicker
export const LumenContextMenuElement = elementClasses.ContextMenu
export const LumenDataTableElement = LumenDataTableBehaviorElement
export const LumenDatePickerElement = elementClasses.DatePicker
export const LumenDateRangePickerElement = elementClasses.DateRangePicker
export {
  LumenDialogBodyElement,
  LumenDialogCloseElement,
  LumenDialogFooterElement,
  LumenDialogHeaderElement,
  LumenDialogTitleElement
} from './editorial-behaviors.js'
export const LumenDirectionElement = elementClasses.Direction
export const LumenDrawerElement = elementClasses.Drawer
export const LumenDropdownMenuElement = elementClasses.DropdownMenu
export { LumenEmptyElement } from './editorial-behaviors.js'
export const LumenErrorStateElement = elementClasses.ErrorState
export const LumenFieldElement = elementClasses.Field
export const LumenHoverCardElement = elementClasses.HoverCard
export const LumenIconElement = elementClasses.Icon
export const LumenHeatmapElement = elementClasses.Heatmap
export const LumenHistogramElement = elementClasses.Histogram
export const LumenWaterfallChartElement = elementClasses.WaterfallChart
export const LumenInputElement = elementClasses.Input
export const LumenInputGroupElement = elementClasses.InputGroup
export const LumenInputOTPElement = elementClasses.InputOTP
export const LumenNumberFieldElement = elementClasses.NumberField
export const LumenItemElement = elementClasses.Item
export const LumenKanbanBoardElement = elementClasses.KanbanBoard
export const LumenKanbanColumnElement = elementClasses.KanbanColumn
export { LumenKbdElement } from './editorial-behaviors.js'
export const LumenLabelElement = elementClasses.Label
export const LumenLineChartElement = elementClasses.LineChart
export const LumenMarkerElement = elementClasses.Marker
export const LumenMenubarElement = elementClasses.Menubar
export const LumenMessageElement = elementClasses.Message
export const LumenMessageScrollerElement = elementClasses.MessageScroller
export const LumenNativeSelectElement = elementClasses.NativeSelect
export const LumenNavigationMenuElement = elementClasses.NavigationMenu
export const LumenPaginationElement = elementClasses.Pagination
export const LumenPhoneInputElement = elementClasses.PhoneInput
export const LumenPieChartElement = elementClasses.PieChart
export const LumenPopoverElement = elementClasses.Popover
export const LumenProgressElement = elementClasses.Progress
export const LumenRangeChartElement = elementClasses.RangeChart
export const LumenRadioGroupElement = elementClasses.RadioGroup
export const LumenResizableElement = elementClasses.Resizable
export const LumenRichTextEditorElement = elementClasses.RichTextEditor
export const LumenScrollAreaElement = elementClasses.ScrollArea
export { LumenScrollProgressElement } from './editorial-behaviors.js'
export const LumenScatterChartElement = LumenScatterChartRegisteredElement
export const LumenScheduleElement = elementClasses.Schedule
export { LumenSearchFieldElement } from './editorial-behaviors.js'
export const LumenSelectElement = elementClasses.Select
export const LumenSeparatorElement = elementClasses.Separator
export const LumenSheetElement = elementClasses.Sheet
export const LumenSkeletonElement = elementClasses.Skeleton
export const LumenSliderElement = elementClasses.Slider
export const LumenSparklineElement = elementClasses.Sparkline
export const LumenSpinnerElement = elementClasses.Spinner
export const LumenSwitchElement = elementClasses.Switch
export const LumenTableElement = elementClasses.Table
export const LumenTabsElement = elementClasses.Tabs
export const LumenTagGroupElement = elementClasses.TagGroup
export const LumenTextareaElement = elementClasses.Textarea
export const LumenThemeBuilderElement = elementClasses.ThemeBuilder
export const LumenTimeFieldElement = elementClasses.TimeField
export const LumenToastElement = elementClasses.Toast
export const LumenToastViewportElement = elementClasses.ToastViewport
export const LumenToggleElement = elementClasses.Toggle
export const LumenToggleGroupElement = elementClasses.ToggleGroup
export const LumenTooltipElement = elementClasses.Tooltip
export const LumenTreeElement = elementClasses.Tree
export const LumenTreeGridElement = elementClasses.TreeGrid
export const LumenTypographyElement = elementClasses.Typography
export const LumenVirtualListElement = elementClasses.VirtualList
export const LumenLanguageToggleElement = elementClasses.LanguageToggle
export const LumenParticlesElement = elementClasses.Particles
export const LumenAnimatedNumberElement = elementClasses.AnimatedNumber
export const LumenRevealGroupElement = elementClasses.RevealGroup
export const LumenScrollRevealElement = elementClasses.ScrollReveal
export const LumenStatElement = elementClasses.Stat
export const LumenStatDescriptionElement = elementClasses.StatDescription
export const LumenStatIconElement = elementClasses.StatIcon
export const LumenStatLabelElement = elementClasses.StatLabel
export const LumenStatTrendElement = elementClasses.StatTrend
export const LumenStatValueElement = elementClasses.StatValue
export const LumenMeterElement = elementClasses.Meter
export const LumenNoteElement = elementClasses.Note
export const LumenRatingElement = elementClasses.Rating
export const LumenTimelineElement = elementClasses.Timeline
export const LumenAnimatedLogoElement = elementClasses.AnimatedLogo
export const LumenAnimatedPortraitElement = elementClasses.AnimatedPortrait
export const LumenButtonLinkElement = elementClasses.ButtonLink
export const LumenCoverImageElement = elementClasses.CoverImage
export const LumenGradientDividerElement = elementClasses.GradientDivider
export const LumenGraphicElement = elementClasses.Graphic
export const LumenBackdropElement = elementClasses.Backdrop
export const LumenIllustrationElement = elementClasses.Illustration
export const LumenCheckboxGroupElement = elementClasses.CheckboxGroup
export const LumenContainerElement = elementClasses.Container
export const LumenCopyButtonElement = elementClasses.CopyButton
export const LumenErrorSummaryElement = elementClasses.ErrorSummary
export const LumenFieldErrorElement = elementClasses.FieldError
export const LumenFormElement = elementClasses.Form
export const LumenGridElement = elementClasses.Grid
export const LumenListBoxElement = elementClasses.ListBox
export const LumenPasswordFieldElement = elementClasses.PasswordField
export const LumenStackElement = elementClasses.Stack
export const LumenVisuallyHiddenElement = elementClasses.VisuallyHidden
export const LumenBackToTopElement = elementClasses.BackToTop
export const LumenCalloutElement = elementClasses.Callout
export const LumenEyebrowElement = elementClasses.Eyebrow
export const LumenFloatingBadgeElement = elementClasses.FloatingBadge
export const LumenFormattedDateElement = elementClasses.FormattedDate
export const LumenImageElement = elementClasses.Image
export const LumenImageComparisonElement = elementClasses.ImageComparison
export { LumenLinkElement } from './editorial-behaviors.js'
export const LumenPillElement = elementClasses.Pill
export const LumenProseElement = elementClasses.Prose
export { LumenSkipLinkElement } from './editorial-behaviors.js'
export const LumenThemeToggleElement = elementClasses.ThemeToggle
export const LumenStepperElement = elementClasses.Stepper
export const LumenFileUploadElement = elementClasses.FileUpload
export const LumenTourElement = elementClasses.Tour
export { LumenAnchorElement } from './editorial-behaviors.js'
export const LumenSegmentedElement = elementClasses.Segmented
export const LumenToolbarElement = elementClasses.Toolbar
export const LumenDescriptionsElement = elementClasses.Descriptions
export const LumenPopconfirmElement = elementClasses.Popconfirm
export const LumenTransferElement = elementClasses.Transfer
export const LumenCascaderElement = elementClasses.Cascader
export const LumenTreeSelectElement = elementClasses.TreeSelect
export const LumenMentionsElement = elementClasses.Mentions
export const LumenQRCodeElement = elementClasses.QRCode
export const LumenWatermarkElement = elementClasses.Watermark
export const LumenAffixElement = elementClasses.Affix
export const LumenSpeedDialElement = elementClasses.SpeedDial
export const LumenDescriptionItemElement = elementClasses.DescriptionItem
export const LumenDescriptionTermElement = elementClasses.DescriptionTerm
export const LumenDescriptionDetailElement = elementClasses.DescriptionDetail

export const LumenAttachmentListElement = elementClasses.AttachmentList
export const LumenAttachmentPreviewElement = elementClasses.AttachmentPreview
export const LumenChangeSummaryElement = GranularLumenChangeSummaryElement
export const LumenFilterBarElement = GranularLumenFilterBarElement

export const LumenDeviceFrameElement = elementClasses.DeviceFrame
export const LumenSplitTextElement = elementClasses.SplitText
export {
  GranularLumenAppHeaderElement as LumenAppHeaderElement,
  GranularLumenCharacterCountElement as LumenCharacterCountElement,
  GranularLumenDialogFormElement as LumenDialogFormElement,
  GranularLumenFeatureGridElement as LumenFeatureGridElement,
  GranularLumenFormattedNumberElement as LumenFormattedNumberElement,
  GranularLumenHeadingAnchorElement as LumenHeadingAnchorElement,
  GranularLumenHeroElement as LumenHeroElement,
  GranularLumenInlineEditElement as LumenInlineEditElement,
  GranularLumenInstallCommandElement as LumenInstallCommandElement,
  GranularLumenLoadMoreElement as LumenLoadMoreElement,
  GranularLumenPageHeaderElement as LumenPageHeaderElement,
  GranularLumenPageNavElement as LumenPageNavElement,
  GranularLumenReorderableListElement as LumenReorderableListElement,
  GranularLumenRouteProgressElement as LumenRouteProgressElement,
  GranularLumenSearchDialogElement as LumenSearchDialogElement,
  GranularLumenSearchDialogTriggerElement as LumenSearchDialogTriggerElement,
  GranularLumenSecretValueElement as LumenSecretValueElement,
  GranularLumenSectionHeaderElement as LumenSectionHeaderElement,
  GranularLumenSelectionBarElement as LumenSelectionBarElement,
  GranularLumenSettingsRowElement as LumenSettingsRowElement,
  GranularLumenSidebarElement as LumenSidebarElement,
  GranularLumenSidebarItemElement as LumenSidebarItemElement,
  GranularLumenSidebarTriggerElement as LumenSidebarTriggerElement,
  GranularLumenSiteFooterElement as LumenSiteFooterElement,
  GranularLumenSiteHeaderElement as LumenSiteHeaderElement,
  GranularLumenStatGroupElement as LumenStatGroupElement,
  GranularLumenStatusDotElement as LumenStatusDotElement,
  GranularLumenStepsElement as LumenStepsElement,
  GranularLumenSwipeCardElement as LumenSwipeCardElement,
  GranularLumenTerminalElement as LumenTerminalElement,
  GranularLumenTimerElement as LumenTimerElement
}
export const LumenMarqueeElement = GranularLumenMarqueeElement
export type { LumenMarqueeDirection, LumenMarqueeSpeed } from './components/marquee.js'
export type { LumenShareResultDetail } from './components/share-links.js'
export const LumenShareLinksElement = GranularLumenShareLinksElement
export const LumenTestimonialElement = GranularLumenTestimonialElement
export const LumenTestimonialGroupElement = GranularLumenTestimonialGroupElement
export const LumenTextRollElement = GranularLumenTextRollElement
export const LumenParallaxElement = GranularLumenParallaxElement
export const LumenViewProgressElement = GranularLumenViewProgressElement
export const LumenMotionGroupElement = GranularLumenMotionGroupElement
export const LumenVisualEffectElement = GranularLumenVisualEffectElement
export const LumenApprovalCardElement = GranularLumenApprovalCardElement
export const LumenMessageActionsElement = GranularLumenMessageActionsElement
export const LumenPromptComposerElement = GranularLumenPromptComposerElement
export const LumenPromptSuggestionsElement = GranularLumenPromptSuggestionsElement
export const LumenReasoningElement = GranularLumenReasoningElement
export const LumenSourceCitationElement = GranularLumenSourceCitationElement
export const LumenStreamMessageElement = GranularLumenStreamMessageElement
export const LumenToolActivityElement = GranularLumenToolActivityElement

export const LumenChartMotionElement = GranularLumenChartMotionElement

export const LumenWorldMapElement = elementClasses.WorldMap

export const LumenMediaViewportElement = elementClasses.MediaViewport

export const LumenMediaThumbnailElement = elementClasses.MediaThumbnail
export const LumenMediaFilmstripElement = elementClasses.MediaFilmstrip

export { defineLumenCheckboxCard, defineLumenRadioCard, LumenCheckboxCardElement, LumenRadioCardElement }
