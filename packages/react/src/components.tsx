'use client'

import {
  alignLumenChartSeries,
  bindLumenRecordTable,
  bindLumenTabIndicator,
  blockLumenDisabledFileDrag,
  composeClassName,
  createLumenBarGeometry,
  createLumenChartDatumActivation,
  createLumenHeatmapDatumActivation,
  createLumenHeatmapModel,
  createLumenLineChartModel,
  createLumenLineGeometry,
  createLumenMessageScrollerController,
  createLumenPaginationModel,
  createLumenPieGeometry,
  createLumenRangeDatumActivation,
  createLumenRangeGeometry,
  createLumenScatterGeometry,
  createLumenScatterReferences,
  dropLumenFiles,
  formatLumenChartSummary,
  formatLumenChartTicks,
  formatLumenLanguageLabel,
  formatLumenRatingStarLabel,
  resolveLumenLocale as getCalendarLocale,
  getLumenChartAxisDomain,
  getLumenChartCategories,
  getLumenChartCategoryLabel,
  getLumenChartCategoryTicks,
  getLumenChartMotionKey,
  getLumenChartTicks,
  getLumenChartToneClassName,
  getLumenErrorSummaryMessage,
  getLumenHeatmapColor,
  getLumenLocalePair,
  getLumenPieChartVariantClassName,
  getLumenRatingKeyStar,
  getLumenStatToneClassName,
  getLumenValidationMessageAttributes,
  hasLumenChartData,
  hasLumenPieData,
  insertLumenMention,
  type LumenAnimatedNumberVariant,
  type LumenBarChartLayout,
  type LumenBreadcrumbItem,
  type LumenChartDatum,
  type LumenChartDatumActivationDetail,
  type LumenChartDomain,
  type LumenChartLabels,
  type LumenChartOrientation,
  type LumenChartPlotFrame,
  type LumenChartSeries,
  type LumenChartSizeOptions,
  type LumenChartTone,
  type LumenCodeToken,
  type LumenComboSeries,
  type LumenControlVisualSize,
  type LumenErrorStateAnnouncement,
  type LumenErrorStateCopy,
  type LumenErrorStateKind,
  type LumenErrorStateLayout,
  type LumenFormAppearance,
  type LumenFormErrorInput,
  type LumenFormStatus,
  type LumenFormValidator,
  type LumenHeatmapDatum,
  type LumenHeatmapOptions,
  type LumenIconData,
  type LumenIconName,
  type LumenIllustrationElement,
  type LumenLineChartOptions,
  type LumenMotionDuration,
  type LumenPaginationLabels,
  type LumenPaginationStep,
  type LumenPieChartVariant,
  type LumenRangeDatum,
  type LumenResolvedBreadcrumbItem,
  type LumenScatterReference,
  type LumenScatterScaleType,
  type LumenStatTone,
  type LumenTabsChangeDetail,
  type LumenValidationMessages,
  lumenCodeTokenClassNames,
  lumenDataTableDefaults,
  lumenIllustrations,
  lumenRatingDefaults,
  matchLumenMention,
  normalizeLumenAnimatedNumberVariant,
  normalizeLumenButtonLinkVariant,
  normalizeLumenFormErrors,
  normalizeLumenLocales,
  parseLumenDate as parseCalendarDate,
  resolveLumenDateLabels as resolveDateControlLabels,
  resolveLumenBreadcrumbItems,
  resolveLumenChartLabels,
  resolveLumenChartSize,
  resolveLumenChartTone,
  resolveLumenErrorStateCopy,
  resolveLumenFormAppearance,
  resolveLumenLanguageLinks,
  scaleLumenChartValue,
  splitLumenOdometer,
  syncLumenDateRangeBounds,
  tokenizeLumenCode
} from '@santi020k/lumen-core'
import {
  ArrowRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  Copy,
  Eye,
  EyeOff,
  FileQuestionMark,
  Moon,
  MoveHorizontal,
  Star,
  Sun,
  Upload
} from '@santi020k/lumen-core/component-icons'
import { getLoadedLumenIcon, loadLumenIcon } from '@santi020k/lumen-core/icon-loader'
import { isFirstInvalidLumenControl } from '@santi020k/lumen-core/list-box'
import {
  getLoadedLumenPhoneFlagSource,
  hasLumenPhoneFlag,
  loadLumenPhoneFlagSource
} from '@santi020k/lumen-core/phone-flags'
import {
  formatLumenPhoneNumber,
  getLoadedLumenPhoneEngine,
  getLumenPhoneCaret,
  getLumenPhoneCountries,
  type LumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneEngine,
  type LumenPhoneNumber,
  loadLumenPhoneEngine,
  resolveLumenPhoneBackspace
} from '@santi020k/lumen-core/phone-loader'
import {
  bindLumenNumberCount,
  createLumenRevealController,
  type LumenRevealAnimation,
  type LumenRevealDistance,
  normalizeLumenRevealThreshold
} from '@santi020k/lumen-core/reveal'
import {
  type ChangeEvent,
  Children,
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  cloneElement,
  createContext,
  createElement,
  type DragEvent,
  type ElementType,
  Fragment,
  type FulfilledReactPromise,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  Suspense,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'

import {
  buildCascaderColumns,
  type CascaderColumn,
  type CascaderLeafMatch,
  type CascaderOption,
  type CascaderRenderedOption,
  findCascaderColumnById,
  findCascaderLeafMatch,
  focusCascaderInitialOption,
  focusCascaderOptionInColumn,
  getCascaderColumnOptions,
  getCascaderDataLabel,
  getLoopedCascaderIndex,
  ignoreCascaderKey,
  isCascaderColumnVisible,
  resolveCascaderOptionTarget,
  restoreCascaderFocus,
  useCascaderReset
} from './cascader-helpers.js'
import { ChartInspection } from './chart-inspection.js'
import { ChartInteraction, type ChartInteractionProps } from './chart-interaction.js'
import { getChartPlotLabel } from './chart-label.js'
import { chartPlotStyle } from './chart-plot-style.js'
import {
  createReactChartDatumAction,
  formatReactChartTableValue,
  type ReactChartDatumAction,
  readReactChartDatumActivation
} from './chart-recipes.js'
import { DataTableViewTableContext } from './data-table-view-context.js'
import { useControllableState } from './dialog-controller.js'
import { Button, type ButtonChildProps, type ButtonProps, type LumenGlassProp } from './editorial-controls.js'
import { useFloatingPanel } from './floating-panel.js'
import { FormContext, type FormState } from './form-context.js'
import { Checkbox, Field, FieldError } from './form-primitives.js'
import {
  type DialogOptions,
  type DropdownMenuController,
  type DropdownMenuOptions,
  type LanguageToggleOptions,
  type PopoverController,
  type PopoverOptions,
  type ResizableDirection,
  type SelectOptions,
  type TabsController,
  type TabsOptions,
  type ToastPlacement,
  type TooltipController,
  type TooltipOptions,
  useCalendar,
  useDialog,
  useDropdownMenu,
  useInputOTP,
  useLanguageToggle,
  usePopover,
  useResizable,
  useSelect,
  useTabs,
  useTooltip
} from './hooks.js'
import { renderCatalogIconSvg, renderIconSvg } from './icon-svg.js'
import { IconFrame, IconView, type LivingIconProps } from './icon-view.js'
import { ListMotion } from './list-motion.js'
import { findLivingIconArtwork, renderLivingIconLayers, resolveLivingIconProps } from './living-icon-helpers.js'
import { ManagedForm } from './managed-form.js'
import {
  createReactPhoneResolver,
  isUnresolvedReactPhoneNumber,
  type ReactPhoneResolver,
  resolveReactPhoneInputCountry
} from './phone-recipes.js'
import {
  composeHandlers,
  composeRefs,
  glassClass,
  glassSurfaceClass,
  resolveSurface,
  type SurfaceProps
} from './primitive-surface.js'
import { hasSelectPlaceholderLabelChild, parseSelectChildren } from './select-children.js'
import { Input, type InputProps, Label, Textarea } from './server-components.js'
import { withLumenTransitionName } from './shared-transition.js'
import { stickyTableRegionProps } from './table-region.js'
import { useRovingGroup } from './toggle-group-roving.js'
import {
  clampTourStep,
  getTourActiveElement,
  positionAndFocusTourStep,
  resolveTourStepEntries,
  restoreTourFocus,
  type TourStep,
  useTourEscapeListener,
  useTourOpenerListener
} from './tour-helpers.js'
import { useCopyFeedback } from './use-copy-feedback.js'
import type { FormSubmit } from './use-managed-form.js'

export {
  Dialog,
  DialogBody,
  type DialogBodyProps,
  DialogClose,
  type DialogCloseProps,
  DialogDescription,
  type DialogDescriptionProps,
  DialogFooter,
  type DialogFooterProps,
  DialogForm,
  type DialogFormProps,
  type DialogFormState,
  DialogHeader,
  type DialogHeaderProps,
  type DialogProps,
  DialogTitle,
  type DialogTitleProps
} from './dialog.js'
export {
  Button,
  type ButtonProps,
  Collapsible,
  type CollapsibleProps,
  Empty,
  type EmptyProps,
  Kbd,
  type KbdProps,
  Link,
  type LinkProps,
  type LumenGlassProp,
  SearchField,
  type SearchFieldProps,
  SkipLink,
  type SkipLinkProps
} from './editorial-controls.js'
export {
  Anchor,
  type AnchorLink,
  type AnchorProps,
  ScrollProgress,
  type ScrollProgressProps
} from './reading-navigation.js'
export {
  AppHeader,
  type AppHeaderProps,
  Badge,
  type BadgeProps,
  Card,
  CardContent,
  type CardContentProps,
  CardDescription,
  type CardDescriptionProps,
  CardFooter,
  type CardFooterProps,
  CardHeader,
  type CardHeaderProps,
  type CardProps,
  CardTitle,
  type CardTitleProps,
  Container,
  type ContainerProps,
  Direction,
  type DirectionProps,
  FeatureGrid,
  FeatureGridItem,
  type FeatureGridItemProps,
  type FeatureGridProps,
  FormattedNumber,
  type FormattedNumberProps,
  Grid,
  type GridProps,
  Hero,
  type HeroProps,
  Input,
  type InputProps,
  Label,
  type LabelProps,
  Meter,
  type MeterProps,
  PageHeader,
  type PageHeaderProps,
  PageNav,
  type PageNavProps,
  Progress,
  type ProgressProps,
  SectionHeader,
  type SectionHeaderProps,
  Separator,
  type SeparatorProps,
  SettingsRow,
  type SettingsRowControlProps,
  type SettingsRowProps,
  SidebarItem,
  type SidebarItemProps,
  SiteFooter,
  SiteFooterGroup,
  type SiteFooterGroupProps,
  type SiteFooterProps,
  Skeleton,
  type SkeletonProps,
  Spinner,
  type SpinnerProps,
  Stack,
  type StackProps,
  StatGroup,
  type StatGroupProps,
  StatusDot,
  type StatusDotProps,
  type StatusDotTone,
  Steps,
  StepsItem,
  type StepsItemProps,
  type StepsProps,
  Textarea,
  type TextareaProps,
  Typography,
  type TypographyProps,
  VisuallyHidden,
  type VisuallyHiddenProps,
  WorkspacePanel,
  type WorkspacePanelProps
} from './server-components.js'

type AlertVariant = 'default' | 'destructive' | 'success' | 'warning'

type AccordionVariant = 'default' | 'flush' | 'hairline'

type CodeTheme = 'auto' | 'lumen' | 'santi020k'

type CodeVariant = 'block' | 'inline'

type IconSize = 'default' | 'lg' | 'sm' | 'xl'

const getChartCategoryKey = (value: number | string): string => `${typeof value}:${String(value)}`

/** A chart's `lang` attribute localizes its automatically formatted ticks, as in the Astro adapter. */
const getChartLocale = (lang: string | undefined): string | undefined =>
  lang === undefined || lang === '' ? undefined : lang

type MessageFrom = 'assistant' | 'user'

type MarkerVariant = 'danger' | 'default' | 'success' | 'warning'

type Orientation = 'horizontal' | 'vertical'

const setRefValue = <Value,>(ref: Ref<Value> | undefined, value: Value | null): void => {
  if (typeof ref === 'function') {
    ref(value)
  } else if (ref) {
    ref.current = value
  }
}

export interface Option {
  disabled?: boolean
  label: string
  section?: string
  value: string
}

type SelectOption = Option | string

const emptyOptions: SelectOption[] = []
const emptyChartSeries: LumenChartSeries[] = []
const emptyHeatmapData: LumenHeatmapDatum[] = []
const emptyRangeData: LumenRangeDatum[] = []
const emptyComboSeries: LumenComboSeries[] = []

const emptyPieSeries: LumenChartSeries = {
  data: [],
  id: 'pie',
  label: 'Values'
}

const emptyChartValues: number[] = []

const variantClass = (base: string, variant: string, defaultVariant = 'default') =>
  variant === defaultVariant ? false : `${base}--${variant}`

const normalizeOption = (option: SelectOption): Option =>
  typeof option === 'string' ? { label: option, value: option } : option

const toInputValue = (value: ComponentPropsWithoutRef<'input'>['value']): string | undefined => {
  if (value === undefined) return undefined

  return String(value)
}

type PrimitiveProps = ComponentPropsWithoutRef<'div'> & {
  [key: string]: unknown
  as?: ElementType
}

export type LumenPrimitiveProps<T extends ElementType = 'div'> = {
  as?: T
} & Omit<ComponentPropsWithRef<T>, 'as'>

const Primitive = ({ as, className, uiClassName, ...props }: PrimitiveProps & { uiClassName: string }) => {
  const Tag = as ?? 'div'
  const safeClassName = typeof className === 'string' ? className : undefined

  return <Tag className={composeClassName(uiClassName, safeClassName)} {...props} />
}

const DropdownMenuContext = createContext<DropdownMenuController | null>(null)
const PopoverContext = createContext<PopoverController | null>(null)
const TabsContext = createContext<TabsController | null>(null)
const TooltipContext = createContext<TooltipController | null>(null)

const requireContext = <Value,>(context: Value | null, componentName: string): Value => {
  if (!context) {
    throw new Error(`${componentName} must be used inside its matching Lumen root component.`)
  }

  return context
}

export interface AccordionProps extends ComponentPropsWithoutRef<'div'> {
  /** Disclosure indicator inherited by every item that does not set its own icon. */
  icon?: 'chevron' | 'none' | 'plus'
  variant?: AccordionVariant
}

export const Accordion = ({ className, icon = 'chevron', variant = 'default', ...props }: AccordionProps) => (
  <div
    className={composeClassName(
      'ui-accordion',
      variant === 'flush' && 'ui-accordion--flush',
      variant === 'hairline' && 'ui-accordion--hairline',
      icon !== 'chevron' && `ui-accordion--icon-${icon}`,
      className
    )}
    data-variant={variant}
    {...props}
  />
)

export interface AlertProps extends ComponentPropsWithRef<'aside'> {
  glass?: LumenGlassProp
  variant?: AlertVariant
}

export const Alert = ({ className, glass = false, variant = 'default', ...props }: AlertProps) => (
  <aside
    className={composeClassName(
      'ui-alert',
      variantClass('ui-alert', variant),
      glassClass('ui-alert', glass),
      className
    )}
    data-variant={variant}
    {...props}
  />
)

export type AlertDialogProps = Omit<ComponentPropsWithoutRef<'dialog'>, 'open'> &
  SurfaceProps &
  Omit<DialogOptions, 'id'>

export const AlertDialog = ({
  className,
  defaultOpen,
  dismissOnEscape,
  dismissOnOutsidePress,
  glass = false,
  onCancel,
  onClick,
  onClose,
  onKeyDown,
  onOpenChange,
  onPointerDown,
  open,
  ...props
}: AlertDialogProps) => {
  const dialog = useDialog({ alert: true, defaultOpen, dismissOnEscape, dismissOnOutsidePress, onOpenChange, open })

  return (
    <dialog
      {...dialog.dialogProps}
      {...props}
      className={composeClassName('ui-dialog ui-alert-dialog', glassSurfaceClass('ui-dialog', glass), className)}
      data-surface={resolveSurface(glass)}
      onCancel={composeHandlers(onCancel, dialog.dialogProps.onCancel)}
      onPointerDown={composeHandlers(onPointerDown, dialog.dialogProps.onPointerDown)}
      onClick={composeHandlers(onClick, dialog.dialogProps.onClick)}
      onClose={composeHandlers(onClose, dialog.dialogProps.onClose)}
      onKeyDown={composeHandlers(onKeyDown, dialog.dialogProps.onKeyDown)}
    />
  )
}

export interface AgendaProps extends ComponentPropsWithoutRef<'section'> {
  glass?: LumenGlassProp
}
export const Agenda = ({ className, glass = false, ...props }: AgendaProps) => (
  <section className={composeClassName('ui-agenda', glassClass('ui-agenda', glass), className)} {...props} />
)

export interface AspectRatioProps extends ComponentPropsWithoutRef<'div'> {
  ratio?: string
}

export const AspectRatio = ({ className, ratio = '16 / 9', style, ...props }: AspectRatioProps) => (
  <div className={composeClassName('ui-aspect-ratio', className)} style={{ aspectRatio: ratio, ...style }} {...props} />
)

export interface AttachmentProps extends ComponentPropsWithoutRef<'article'> {
  glass?: LumenGlassProp
  href?: string
}

export interface AutocompleteProps extends ComponentPropsWithoutRef<'input'> {
  list: string
}

export const Autocomplete = ({ className, type = 'search', ...props }: AutocompleteProps) => (
  // No explicit role: an input with a `list` attribute already has native combobox semantics, and the browser
  // manages aria-expanded for the datalist popup.
  <input
    aria-autocomplete="list"
    className={composeClassName('ui-input ui-autocomplete', className)}
    type={type}
    {...props}
  />
)

export const Attachment = ({ className, glass = false, href, ...props }: AttachmentProps) => {
  const nextClassName = composeClassName('ui-attachment', glassClass('ui-attachment', glass), className)

  return href ? (
    <a className={nextClassName} href={href} {...props} />
  ) : (
    <article className={nextClassName} {...props} />
  )
}

export interface AvatarProps extends ComponentPropsWithRef<'span'> {
  alt?: string
  /** Text shown when there is no image, usually initials. */
  fallback?: ReactNode
  /**
   * `md` is the default size. Inside a table, `md`, set or by default, shrinks to 2rem; `sm` and
   * `lg` keep their sizes.
   */
  size?: 'lg' | 'md' | 'sm'
  src?: string
  /**
   * Names the element for shared-element view transitions. The element with the same name on the
   * next page or view morphs from this one; names must be unique on a page.
   */
  transitionName?: string
}

const hasAvatarFallback = (fallback: ReactNode): boolean =>
  fallback !== undefined && fallback !== null && fallback !== false && fallback !== ''

/**
 * Without a fallback, text children such as initials render as the avatar's only, centered content.
 * Without `src`, a non-empty `alt` names the avatar as an image, as it does in Astro.
 */
export const Avatar = ({
  alt = '',
  children,
  className,
  fallback,
  size = 'md',
  src,
  style,
  transitionName,
  ...props
}: AvatarProps) => {
  const classes = composeClassName(
    'ui-avatar',
    size === 'sm' && 'ui-avatar--sm',
    size === 'lg' && 'ui-avatar--lg',
    className
  )
  const fallbackContent = hasAvatarFallback(fallback) && <span>{fallback}</span>
  const resolvedStyle = withLumenTransitionName(style, transitionName)

  if (!src && alt)
    return (
      <span aria-label={alt} className={classes} role="img" style={resolvedStyle} {...props}>
        {fallbackContent}
        {children}
      </span>
    )

  return (
    <span className={classes} style={resolvedStyle} {...props}>
      {src ? <img alt={alt} src={src} /> : fallbackContent}
      {children}
    </span>
  )
}

const BreadcrumbItemContent = ({ item }: { item: LumenResolvedBreadcrumbItem<ReactNode> }) => {
  if (item.current) return <span aria-current="page">{item.label}</span>

  return item.href ? <a href={item.href}>{item.label}</a> : <span>{item.label}</span>
}

export interface BreadcrumbProps extends ComponentPropsWithoutRef<'nav'> {
  /** Renders an ordered trail; the last item, or the first marked `current`, becomes the current page. Replaces children. */
  items?: readonly LumenBreadcrumbItem<ReactNode>[]
}
export const Breadcrumb = ({
  'aria-label': ariaLabel = 'Breadcrumb',
  className,
  children,
  items,
  ...props
}: BreadcrumbProps) => (
  <nav aria-label={ariaLabel} className={composeClassName('ui-breadcrumb', className)} {...props}>
    {items
      ? items.length > 0 && (
          <ol>
            {resolveLumenBreadcrumbItems(items).map((item, index) => (
              <li key={`${String(index)}:${item.href ?? ''}`}>
                <BreadcrumbItemContent item={item} />
              </li>
            ))}
          </ol>
        )
      : children}
  </nav>
)

export interface BubbleProps extends ComponentPropsWithoutRef<'article'> {
  from?: MessageFrom
  glass?: LumenGlassProp
}

export const Bubble = ({ className, from = 'assistant', glass = false, ...props }: BubbleProps) => (
  <article
    className={composeClassName(
      'ui-bubble',
      from === 'user' && 'ui-bubble--user',
      glassClass('ui-bubble', glass),
      className
    )}
    data-from={from}
    {...props}
  />
)

export type ButtonGroupProps = ComponentPropsWithoutRef<'div'>
export const ButtonGroup = ({ className, ...props }: ButtonGroupProps) => (
  <div className={composeClassName('ui-button-group', className)} {...props} />
)

export interface CalendarProps extends ComponentPropsWithoutRef<'div'> {
  defaultValue?: string | undefined
  disabled?: boolean | undefined
  glass?: LumenGlassProp
  labels?: { previousMonth?: string; nextMonth?: string } | undefined
  locale?: string | undefined
  max?: string | undefined
  min?: string | undefined
  month?: string | undefined
  name?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  readOnly?: boolean | undefined
  value?: string | undefined
}
export const Calendar = ({
  className,
  defaultValue,
  disabled = false,
  glass = false,
  labels,
  locale,
  max,
  min,
  month,
  name,
  onValueChange,
  readOnly,
  value,
  ...props
}: CalendarProps) => {
  const calendar = useCalendar({
    defaultValue,
    disabled,
    labels,
    locale,
    max,
    min,
    month,
    name,
    onValueChange,
    readOnly,
    value
  })

  return (
    <div
      {...props}
      {...calendar.rootProps}
      className={composeClassName(calendar.rootProps.className, glassClass('ui-calendar', glass), className)}
      data-ui-glass-track={glass ? true : undefined}
    >
      <input {...calendar.inputProps} />
      <div className="ui-calendar__header">
        <button {...calendar.previousProps} type="button">
          <IconView icon={ChevronLeft} />
        </button>
        <strong {...calendar.labelProps}>{calendar.label}</strong>
        <button {...calendar.nextProps} type="button">
          <IconView icon={ChevronRight} />
        </button>
      </div>
      <table {...calendar.gridProps}>
        <thead>
          <tr>
            {calendar.weekdays.map(weekday => (
              <th key={weekday} scope="col">
                {weekday}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendar.weeks.map(week => (
            <tr key={week[0]?.date ?? 'week'}>
              {week.map(day => (
                <td key={day.date} {...calendar.getDayProps(day)}>
                  {day.day}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export interface CarouselProps extends ComponentPropsWithoutRef<'section'> {
  glass?: LumenGlassProp
}
export const Carousel = ({ className, glass = false, ...props }: CarouselProps) => (
  <section
    className={composeClassName('ui-carousel', glassClass('ui-carousel', glass), className)}
    data-ui-carousel
    {...props}
  />
)

export interface ChartProps extends ComponentPropsWithoutRef<'figure'> {
  caption?: ReactNode
  description?: ReactNode
  glass?: LumenGlassProp
  heading?: ReactNode
  presentation?: 'bare' | 'default'
  summary?: ReactNode
  value?: ReactNode
}

const ChartHeader = ({ description, heading, value }: Pick<ChartProps, 'description' | 'heading' | 'value'>) => {
  if (!heading && !description && !value) return null

  return (
    <header>
      <div className="ui-chart__heading">
        {heading && <h3>{heading}</h3>}
        {description && <p>{description}</p>}
      </div>
      {value && <strong data-ui-chart-value>{value}</strong>}
    </header>
  )
}

export const Chart = ({
  caption,
  children,
  className,
  description,
  glass = false,
  heading,
  presentation = 'default',
  summary,
  value,
  ...props
}: ChartProps) => (
  <figure
    className={composeClassName(
      'ui-chart',
      presentation === 'bare' && 'ui-chart--bare',
      glassClass('ui-chart', glass),
      className
    )}
    {...props}
  >
    <ChartHeader description={description} heading={heading} value={value} />
    {summary && (
      <p className="ui-sr-only" data-ui-chart-summary>
        {summary}
      </p>
    )}
    {children}
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
)

interface DatumChartProps extends ChartProps {
  onDatumActivate: ((detail: LumenChartDatumActivationDetail) => void) | undefined
}

const DatumChart = ({ onClick, onDatumActivate, ...props }: DatumChartProps) => (
  <Chart
    {...props}
    data-ui-chart-activation={onDatumActivate ? true : undefined}
    data-ui-chart-adapter={onDatumActivate ? 'react' : undefined}
    onClick={event => {
      onClick?.(event)

      if (event.defaultPrevented || event.button !== 0 || !onDatumActivate) return

      const detail = readReactChartDatumActivation(event.currentTarget, event.target)

      if (detail) onDatumActivate(detail)
    }}
  />
)

const ChartDatumActions = ({
  actions,
  label
}: {
  actions: readonly (ReactChartDatumAction | null)[]
  label: string
}) => {
  const available = actions.filter(action => action !== null)

  if (available.length === 0) return null

  return (
    <details className="ui-chart__actions" data-ui-chart-actions>
      <summary>{label}</summary>
      <ul>
        {available.map(action => (
          <li key={action.key}>
            <Button variant="ghost" data-ui-chart-datum={action.serialized}>
              {action.label}
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}

interface ChartLegendProps {
  label?: string
  series: readonly LumenChartSeries[]
}

const ChartLegend = ({ label = 'Chart legend', series }: ChartLegendProps) => (
  <ul aria-label={label} className="ui-chart__legend">
    {series.map((item, index) => (
      <li className={getLumenChartToneClassName(item.tone, index)} key={item.id}>
        <span aria-hidden="true" />
        {item.label}
      </li>
    ))}
  </ul>
)

interface ChartDataTableProps {
  categories: readonly (number | string)[]
  formatCategory?: (category: number | string) => string
  formatValue?: (value: number) => string
  labels?: Partial<LumenChartLabels>
  series: readonly LumenChartSeries[]
}

const ChartDataTable = ({ categories, formatCategory, formatValue = String, labels, series }: ChartDataTableProps) => {
  const resolvedLabels = resolveLumenChartLabels(labels)
  const alignedSeries = series.map(item => alignLumenChartSeries(item, categories))

  return (
    <details className="ui-chart__data">
      <summary>{resolvedLabels.viewData}</summary>
      {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: the scrollable data table stays keyboard reachable (WCAG 2.1.1); this group is not a form fieldset. */}
      <div aria-label={resolvedLabels.chartData} role="group" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">{resolvedLabels.category}</th>
              {series.map(item => (
                <th key={item.id} scope="col">
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map(category => (
              <tr key={getChartCategoryKey(category)}>
                <th scope="row">{getLumenChartCategoryLabel(alignedSeries, category, formatCategory, 'detail')}</th>
                {alignedSeries.map(item => {
                  const datum = item.data.find(candidate => candidate.x === category)

                  return (
                    <td key={item.id}>
                      {datum?.label ?? formatReactChartTableValue(datum?.y, formatValue, resolvedLabels.notAvailable)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

const formatChartPercentage = (percentage: number) =>
  new Intl.NumberFormat(undefined, {
    maximumFractionDigits: percentage < 0.01 ? 1 : 0,
    style: 'percent'
  }).format(percentage)

export interface SparklineProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  area?: boolean
  label?: string
  showEndpoint?: boolean
  tone?: LumenChartTone
  values?: readonly number[]
}

export const Sparkline = ({
  area = false,
  className,
  label = 'Trend',
  showEndpoint = true,
  tone,
  values = emptyChartValues,
  ...props
}: SparklineProps) => {
  const geometry = createLumenLineGeometry(
    values.map((value, index) => ({ x: index, y: value })),
    { height: 40, padding: 3, width: 120 }
  )

  const resolvedTone = resolveLumenChartTone(tone)
  const endpoint = geometry.points.at(-1)

  return (
    <span
      aria-label={label}
      className={composeClassName('ui-sparkline', `ui-chart-tone--${resolvedTone}`, className)}
      role="img"
      {...props}
    >
      <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 120 40">
        {area && geometry.areaPaths.map(path => <path className="ui-sparkline__area" d={path} key={path} />)}
        <path className="ui-sparkline__line" d={geometry.path} />
      </svg>
      {showEndpoint && endpoint && (
        <span
          aria-hidden="true"
          className="ui-sparkline__endpoint"
          style={{ left: `${(endpoint.xCoordinate / 120) * 100}%`, top: `${(endpoint.yCoordinate / 40) * 100}%` }}
        />
      )}
      <span className="ui-sr-only">{label}</span>
    </span>
  )
}

export interface BarChartProps extends Omit<ChartProps, 'children'>, LumenChartSizeOptions {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  categoryWidth?: number
  emptyLabel?: ReactNode
  formatCategory?: (category: number | string) => string
  formatValue?: (value: number) => string
  layout?: LumenBarChartLayout
  labels?: Partial<LumenChartLabels>
  orientation?: LumenChartOrientation
  series?: readonly LumenChartSeries[]
  showLegend?: boolean
  showTable?: boolean
}

export const BarChart = ({
  height: requestedHeight,
  width: requestedWidth,
  categoryWidth,
  className,
  onDatumActivate,
  emptyLabel,
  formatCategory,
  formatValue: formatValueProp,
  layout = 'grouped',
  labels,
  orientation = 'vertical',
  series = emptyChartSeries,
  showLegend = series.length > 1,
  showTable = true,
  summary,
  ...props
}: BarChartProps) => {
  const formatValue = formatValueProp ?? String
  const locale = getChartLocale(props.lang)
  const resolvedLabels = resolveLumenChartLabels(labels)
  const categories = getLumenChartCategories(series)
  const alignedSeries = series.map(item => alignLumenChartSeries(item, categories))

  const motionKeys = new Map(
    alignedSeries.flatMap(item =>
      item.data.map(point => [JSON.stringify([item.id, point.x]), getLumenChartMotionKey(item.id, point)] as const)
    )
  )

  const geometry = createLumenBarGeometry(alignedSeries, {
    axisFontSize: 22,
    ...resolveLumenChartSize({ width: requestedWidth, height: requestedHeight }),
    categoryWidth: categoryWidth ?? 160,
    ...(formatCategory === undefined ? {} : { formatCategory }),
    ...(formatValueProp ? { formatValue: formatValueProp } : {}),
    ...(locale ? { locale } : {}),
    layout,
    orientation
  })

  const hasData = hasLumenChartData(alignedSeries)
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

  const datumActions = onDatumActivate
    ? geometry.marks.map(mark => {
        const item = alignedSeries.find(candidate => candidate.id === mark.seriesId)
        const datum = item?.data.find(candidate => candidate.x === mark.category)

        return item && datum
          ? createReactChartDatumAction(
              createLumenChartDatumActivation(item.id, datum),
              `${getLumenChartCategoryLabel(alignedSeries, mark.category, formatCategory, 'detail')} · ${mark.seriesLabel}: ${formatValue(mark.value)}`,
              resolvedLabels
            )
          : null
      })
    : []

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-bar-chart', className)}
      summary={summary ?? formatLumenChartSummary(alignedSeries, formatValue, resolvedLabels)}
      {...props}
    >
      {showLegend && hasData && <ChartLegend label={resolvedLabels.chartLegend} series={series} />}
      {!hasData && (
        <p className="ui-chart__empty" role="status">
          {emptyLabel ?? resolvedLabels.empty}
        </p>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: the plot keeps the div element shared with the Astro chart markup and its tests. */}
      <div
        aria-label={getChartPlotLabel(props['aria-label'], props.heading, resolvedLabels.chartData)}
        className="ui-chart__plot"
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot scrolls and takes chart keyboard interaction, so it must be focusable.
        tabIndex={0}
        hidden={!hasData}
      >
        <svg
          aria-hidden="true"
          preserveAspectRatio="xMidYMid meet"
          style={chartPlotStyle(geometry.width)}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        >
          <g className="ui-chart__grid">
            {ticks.map((tick, index) => {
              const coordinate =
                orientation === 'horizontal'
                  ? scaleLumenChartValue(tick, geometry.domain, margin.left, geometry.width - margin.right)
                  : scaleLumenChartValue(tick, geometry.domain, geometry.height - margin.bottom, margin.top)

              return orientation === 'horizontal' ? (
                <line key={tick} x1={coordinate} x2={coordinate} y1={margin.top} y2={geometry.height - margin.bottom} />
              ) : (
                <Fragment key={tick}>
                  <line x1={margin.left} x2={geometry.width - margin.right} y1={coordinate} y2={coordinate} />
                  <text x={margin.left - 8} y={coordinate}>
                    {tickLabels[index]}
                  </text>
                </Fragment>
              )
            })}
          </g>
          <g className="ui-chart__axis-labels">
            {orientation === 'horizontal' ? (
              geometry.categories.map(category => (
                <text
                  dominantBaseline="middle"
                  key={getChartCategoryKey(category.category)}
                  textAnchor="end"
                  x={category.x}
                  y={category.y}
                >
                  {getLumenChartCategoryTicks([String(category.label)], { end: margin.left - 16, start: 0 })[0]?.label}
                </text>
              ))
            ) : (
              <>
                <g className="ui-chart__category-labels--regular">
                  {categoryTicks.map(tick => (
                    <text key={tick.index} textAnchor={tick.textAnchor} x={tick.position} y={geometry.height - 20}>
                      {tick.label}
                    </text>
                  ))}
                </g>
                <g className="ui-chart__category-labels--compact">
                  {compactCategoryTicks.map(tick => (
                    <text key={tick.index} textAnchor={tick.textAnchor} x={tick.position} y={geometry.height - 20}>
                      {tick.label}
                    </text>
                  ))}
                </g>
              </>
            )}
          </g>
          {orientation === 'horizontal' && (
            <g className="ui-chart__axis-labels">
              {valueTicks.map(tick => (
                <text key={tick.index} textAnchor={tick.textAnchor} x={tick.position} y={geometry.height - 6}>
                  {tick.label}
                </text>
              ))}
            </g>
          )}
          <g className="ui-bar-chart__marks">
            {geometry.marks.map((mark, index) => (
              <rect
                className={getLumenChartToneClassName(mark.tone)}
                data-ui-chart-motion-key={motionKeys.get(JSON.stringify([mark.seriesId, mark.category]))}
                data-ui-chart-datum={datumActions[index]?.serialized}
                height={mark.height}
                key={`${mark.seriesId}:${getChartCategoryKey(mark.category)}`}
                rx="4"
                width={mark.width}
                x={mark.x}
                y={mark.y}
              >
                <title>
                  {`${getLumenChartCategoryLabel(alignedSeries, mark.category, formatCategory, 'detail')} · ${mark.seriesLabel}: ${formatValue(mark.value)}`}
                </title>
              </rect>
            ))}
            {onDatumActivate &&
              geometry.marks.map((mark, index) => (
                <rect
                  className="ui-chart__datum-hit"
                  key={`${mark.seriesId}:${getChartCategoryKey(mark.category)}`}
                  width={Math.max(12, mark.width)}
                  height={Math.max(12, mark.height)}
                  x={mark.x - Math.max(0, 12 - mark.width) / 2}
                  y={mark.y - Math.max(0, 12 - mark.height) / 2}
                  data-ui-chart-datum={datumActions[index]?.serialized}
                />
              ))}
          </g>
        </svg>
      </div>
      {showTable && hasData && (
        <ChartDataTable
          categories={categories}
          {...(formatCategory === undefined ? {} : { formatCategory })}
          formatValue={formatValue}
          labels={resolvedLabels}
          series={series}
        />
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

export interface LineChartProps extends Omit<ChartProps, 'children'>, LumenLineChartOptions, ChartInteractionProps {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  area?: boolean
  emptyLabel?: ReactNode
  formatCategory?: (category: number | string) => string
  formatValue?: (value: number) => string
  labels?: Partial<LumenChartLabels>
  markers?: 'all' | 'auto' | 'none' | boolean | number
  referenceValue?: number
  series?: readonly LumenChartSeries[]
  showLegend?: boolean
  showTable?: boolean
}

const getLineChartMarkerStep = (markers: LineChartProps['markers'], categoryCount: number): number => {
  if (markers === false || markers === 'none') return Number.POSITIVE_INFINITY

  if (typeof markers === 'number') return Math.max(1, Math.round(markers))

  if (markers === 'auto') return Math.max(1, Math.ceil(categoryCount / 24))

  return 1
}

export const LineChart = ({
  area = false,
  onDatumActivate,
  annotations,
  domain: requestedDomain,
  height: requestedHeight,
  width: requestedWidth,
  xDomain,
  xScale = 'categorical',
  interactive = false,
  syncGroup,
  cursor,
  onCursorChange,
  className,
  emptyLabel,
  formatCategory,
  formatValue: formatValueProp,
  labels,
  markers = 'auto',
  referenceValue,
  series = emptyChartSeries,
  showLegend = series.length > 1,
  showTable = true,
  summary,
  ...props
}: LineChartProps) => {
  const formatValue = formatValueProp ?? String
  const locale = getChartLocale(props.lang)
  const resolvedLabels = resolveLumenChartLabels(labels)

  const model = createLumenLineChartModel(series, {
    xScale,
    ...(formatValueProp ? { formatValue: formatValueProp } : {}),
    ...(locale ? { locale } : {}),
    ...(annotations ? { annotations } : {}),
    ...(requestedDomain ? { domain: requestedDomain } : {}),
    ...(requestedHeight === undefined ? {} : { height: requestedHeight }),
    ...(requestedWidth === undefined ? {} : { width: requestedWidth }),
    ...(xDomain ? { xDomain } : {}),
    ...(referenceValue === undefined ? {} : { referenceValue }),
    ...(formatCategory ? { formatCategory } : {})
  })

  const {
    width,
    height,
    clip,
    paddingBottom,
    paddingLeft,
    paddingRight,
    paddingTop,
    categories,
    categoryTicks,
    domain,
    geometries,
    tickLabels,
    ticks,
    series: alignedSeries
  } = model

  const plotBottom = height - paddingBottom
  const plotRight = width - paddingRight
  const hasData = hasLumenChartData(alignedSeries)
  const markerStep = getLineChartMarkerStep(markers, categories.length)

  const pointActions = onDatumActivate
    ? geometries.map((geometry, index) => {
        const item = alignedSeries[index]

        if (!item) return []

        return geometry.points.map(point =>
          createReactChartDatumAction(
            createLumenChartDatumActivation(item.id, point),
            `${getLumenChartCategoryLabel(alignedSeries, point.x, formatCategory, 'detail')} · ${item.label}: ${formatValue(point.y ?? 0)}`,
            resolvedLabels
          )
        )
      })
    : []

  const datumActions = pointActions.flat()

  const referenceY =
    referenceValue === undefined ? undefined : scaleLumenChartValue(referenceValue, domain, plotBottom, paddingTop)

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-line-chart', className)}
      summary={summary ?? formatLumenChartSummary(alignedSeries, formatValue, resolvedLabels)}
      {...props}
    >
      <ChartInteraction
        interactive={interactive}
        model={model}
        showLegend={showLegend}
        {...(syncGroup ? { syncGroup } : {})}
        {...(cursor === undefined ? {} : { cursor })}
        {...(onCursorChange ? { onCursorChange } : {})}
      >
        {showLegend &&
          hasData &&
          (interactive ? (
            <ul className="ui-chart__legend" aria-label={resolvedLabels.chartLegend}>
              {series.map((item, index) => (
                <li key={item.id} className={getLumenChartToneClassName(item.tone, index)}>
                  <Button aria-pressed="true" data-ui-chart-toggle={item.id} disabled size="sm" variant="ghost">
                    {item.label}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <ChartLegend label={resolvedLabels.chartLegend} series={series} />
          ))}
        {!hasData && (
          <p className="ui-chart__empty" role="status">
            {emptyLabel ?? resolvedLabels.empty}
          </p>
        )}
        {/* biome-ignore lint/a11y/useSemanticElements: the plot keeps the div element shared with the Astro chart markup and its tests. */}
        <div
          aria-label={getChartPlotLabel(props['aria-label'], props.heading, resolvedLabels.chartData)}
          className="ui-chart__plot"
          data-ui-chart-interaction-plot={interactive || undefined}
          role="region"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot scrolls and takes chart keyboard interaction, so it must be focusable.
          tabIndex={0}
          hidden={!hasData}
        >
          <svg
            aria-hidden="true"
            preserveAspectRatio="xMidYMid meet"
            style={chartPlotStyle(width)}
            viewBox={`0 0 ${width} ${height}`}
          >
            <g className="ui-chart__grid">
              {ticks.map((tick, index) => {
                const y = scaleLumenChartValue(tick, domain, plotBottom, paddingTop)

                return (
                  <Fragment key={tick}>
                    <line x1={paddingLeft} x2={plotRight} y1={y} y2={y} />
                    <text x={paddingLeft - 8} y={y}>
                      {tickLabels[index]}
                    </text>
                  </Fragment>
                )
              })}
            </g>
            <g className="ui-chart__axis-labels">
              {categoryTicks.map(tick => (
                <text key={tick.index} textAnchor={tick.textAnchor} x={tick.position} y={height - 14}>
                  {tick.label}
                </text>
              ))}
            </g>
            <svg
              aria-hidden="true"
              x={clip.x}
              y={clip.y}
              width={clip.width}
              height={clip.height}
              viewBox={`${clip.x} ${clip.y} ${clip.width} ${clip.height}`}
              overflow="hidden"
            >
              {referenceY !== undefined && (
                <line className="ui-chart__reference" x1={paddingLeft} x2={plotRight} y1={referenceY} y2={referenceY} />
              )}
              {geometries.map((geometry, index) => {
                const item = series[index]

                if (!item) return null

                const tone = resolveLumenChartTone(item.tone, index)

                return (
                  <g
                    className={composeClassName('ui-line-chart__series', getLumenChartToneClassName(tone))}
                    key={item.id}
                    data-ui-chart-series={item.id}
                  >
                    {area && geometry.areaPaths.length > 0 && (
                      <path
                        data-ui-chart-motion-key={JSON.stringify(['area', item.id])}
                        className="ui-line-chart__area"
                        d={geometry.areaPaths.join(' ')}
                      />
                    )}
                    <path
                      data-ui-chart-motion-key={JSON.stringify(['path', item.id])}
                      className="ui-line-chart__line"
                      data-ui-chart-dash={item.dash}
                      d={geometry.path}
                    />
                    {Number.isFinite(markerStep) &&
                      geometry.points.map(
                        (point, pointIndex) =>
                          pointIndex % markerStep === 0 && (
                            <circle
                              data-ui-chart-datum={pointActions[index]?.[pointIndex]?.serialized}
                              data-ui-chart-motion-key={getLumenChartMotionKey(item.id, point)}
                              className="ui-line-chart__point"
                              cx={point.xCoordinate}
                              cy={point.yCoordinate}
                              key={point.id ?? getChartCategoryKey(point.x)}
                              r="3"
                            >
                              <title>
                                {`${getLumenChartCategoryLabel(alignedSeries, point.x, formatCategory, 'detail')} · ${item.label}: ${formatValue(point.y ?? 0)}`}
                              </title>
                            </circle>
                          )
                      )}
                    {onDatumActivate &&
                      geometry.points.map((point, pointIndex) => (
                        <circle
                          className="ui-chart__datum-hit"
                          key={point.id ?? getChartCategoryKey(point.x)}
                          cx={point.xCoordinate}
                          cy={point.yCoordinate}
                          r="10"
                          data-ui-chart-datum={pointActions[index]?.[pointIndex]?.serialized}
                        />
                      ))}
                  </g>
                )
              })}
            </svg>
            {model.annotationMarks.map(mark => (
              <g
                key={mark.id}
                className={composeClassName('ui-chart__annotation', getLumenChartToneClassName(mark.tone))}
              >
                {mark.axis === 'x' ? (
                  <>
                    <line x1={mark.coordinate} x2={mark.coordinate} y1={paddingTop} y2={plotBottom} />
                    <text x={mark.coordinate + 4} y={paddingTop - 8}>
                      {mark.label}
                    </text>
                  </>
                ) : (
                  <>
                    <line x1={paddingLeft} x2={plotRight} y1={mark.coordinate} y2={mark.coordinate} />
                    <text textAnchor="end" x={plotRight} y={mark.coordinate - 8}>
                      {mark.label}
                    </text>
                  </>
                )}
              </g>
            ))}
            {interactive && (
              <line
                className="ui-chart__crosshair"
                data-ui-chart-crosshair
                style={{ display: 'none' }}
                y1={paddingTop}
                y2={plotBottom}
              />
            )}
          </svg>
        </div>
        {model.annotationMarks.length > 0 && (
          <ul className="ui-sr-only">
            {model.annotationMarks.map(mark => (
              <li key={mark.id}>
                {mark.label}:{' '}
                {mark.axis === 'x'
                  ? getLumenChartCategoryLabel(alignedSeries, mark.value, formatCategory, 'detail')
                  : formatValue(Number(mark.value))}
              </li>
            ))}
          </ul>
        )}
        {interactive && hasData && (
          <ChartInspection
            model={model}
            {...(formatCategory ? { formatCategory } : {})}
            formatValue={formatValue}
            labels={resolvedLabels}
          />
        )}
      </ChartInteraction>
      {showTable && hasData && (
        <ChartDataTable
          categories={categories}
          {...(formatCategory === undefined ? {} : { formatCategory })}
          formatValue={formatValue}
          labels={resolvedLabels}
          series={series}
        />
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

export interface PieChartProps extends Omit<ChartProps, 'children'> {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  centerLabel?: ReactNode
  centerValue?: ReactNode
  labels?: Partial<LumenChartLabels>
  series?: LumenChartSeries
  showLegend?: boolean
  showTable?: boolean
  valueFormatter?: (value: number) => string
  variant?: LumenPieChartVariant
}

export const PieChart = ({
  centerLabel,
  centerValue,
  className,
  onDatumActivate,
  labels,
  series = emptyPieSeries,
  showLegend = true,
  showTable = true,
  summary,
  valueFormatter = String,
  variant = 'donut',
  ...props
}: PieChartProps) => {
  const resolvedLabels = resolveLumenChartLabels(labels)
  const geometry = createLumenPieGeometry(series.data, { variant })
  const hasData = hasLumenPieData(series.data)

  const renderedSeries = {
    ...series,
    data: series.data.filter(datum => datum.y !== null && Number.isFinite(datum.y) && datum.y > 0)
  }

  const hasCenterLabel = centerLabel !== null && centerLabel !== undefined
  const hasCenterValue = centerValue !== null && centerValue !== undefined

  const datumActions = onDatumActivate
    ? geometry.slices.map((slice, index) => {
        const datum = renderedSeries.data[index]

        return datum
          ? createReactChartDatumAction(
              createLumenChartDatumActivation(series.id, datum),
              `${slice.label} · ${series.label}: ${valueFormatter(slice.value)}`,
              resolvedLabels
            )
          : null
      })
    : []

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-pie-chart', getLumenPieChartVariantClassName(variant), className)}
      summary={summary ?? formatLumenChartSummary([renderedSeries], valueFormatter, resolvedLabels)}
      {...props}
    >
      {showLegend && hasData && (
        <ul aria-label={resolvedLabels.chartLegend} className="ui-chart__legend">
          {geometry.slices.map(slice => (
            <li className={getLumenChartToneClassName(slice.tone)} key={`${typeof slice.x}:${String(slice.x)}`}>
              <span aria-hidden="true" />
              {slice.label}
            </li>
          ))}
        </ul>
      )}
      {!hasData && (
        <p className="ui-chart__empty" role="status">
          {resolvedLabels.empty}
        </p>
      )}
      <div className="ui-chart__plot ui-pie-chart__plot" hidden={!hasData}>
        <svg aria-hidden="true" preserveAspectRatio="xMidYMid meet" viewBox={`0 0 ${geometry.size} ${geometry.size}`}>
          <g className="ui-pie-chart__slices">
            {geometry.slices.map((slice, index) => (
              <path
                className={getLumenChartToneClassName(slice.tone)}
                data-ui-chart-datum={datumActions[index]?.serialized}
                d={slice.path}
                fillRule="evenodd"
                key={`${typeof slice.x}:${String(slice.x)}`}
              >
                <title>
                  {`${slice.label}: ${valueFormatter(slice.value)} (${formatChartPercentage(slice.percentage)})`}
                </title>
              </path>
            ))}
          </g>
        </svg>
        {variant === 'donut' && (hasCenterLabel || hasCenterValue) && (
          <>
            <div aria-hidden="true" className="ui-pie-chart__center">
              {hasCenterValue && <strong>{centerValue}</strong>}
              {hasCenterLabel && <span>{centerLabel}</span>}
            </div>
            <div className="ui-sr-only">
              {centerValue} {centerLabel}
            </div>
          </>
        )}
      </div>
      {showTable && hasData && (
        <details className="ui-chart__data">
          <summary>{resolvedLabels.viewData}</summary>
          {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: the scrollable data table stays keyboard reachable (WCAG 2.1.1); this group is not a form fieldset. */}
          <div aria-label={resolvedLabels.chartData} role="group" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{resolvedLabels.category}</th>
                  <th scope="col">{resolvedLabels.value}</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <tbody>
                {geometry.slices.map(slice => (
                  <tr key={`${typeof slice.x}:${String(slice.x)}`}>
                    <th scope="row">{slice.label}</th>
                    <td>{valueFormatter(slice.value)}</td>
                    <td>{formatChartPercentage(slice.percentage)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

const emptyScatterReferences: readonly LumenScatterReference[] = []

export interface ScatterChartProps extends Omit<ChartProps, 'children'> {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  formatValue?: (value: number) => string
  formatX?: (value: number | string) => string
  formatY?: (value: number) => string
  xDomain?: Partial<LumenChartDomain>
  domain?: Partial<LumenChartDomain>
  references?: readonly LumenScatterReference[]
  labels?: Partial<LumenChartLabels>
  series?: readonly LumenChartSeries[]
  showLegend?: boolean
  showTable?: boolean
  xScale?: LumenScatterScaleType
}

const ScatterPlotClip = ({ children, plot }: { children: ReactNode; plot: LumenChartPlotFrame }) => {
  const plotId = useId()

  return (
    <>
      <defs>
        <clipPath id={plotId}>
          <rect x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${plotId})`}>{children}</g>
    </>
  )
}

export const ScatterChart = ({
  className,
  onDatumActivate,
  formatValue = String,
  formatX = String,
  formatY = formatValue,
  xDomain,
  domain,
  references = emptyScatterReferences,
  labels,
  series = emptyChartSeries,
  showLegend = series.length > 1,
  showTable = true,
  summary,
  xScale = 'linear',
  ...props
}: ScatterChartProps) => {
  const resolvedLabels = resolveLumenChartLabels(labels)

  const geometry = createLumenScatterGeometry(series, {
    axisFontSize: 22,
    formatValue: formatY,
    paddingRight: 24,
    paddingTop: 16,
    xScale,
    ...(xDomain ? { xDomain } : {}),
    ...(domain ? { domain } : {})
  })

  const { plot } = geometry
  const referenceGeometry = createLumenScatterReferences(references, geometry, xScale)

  const renderedSeries = series
    .map(item => ({
      ...item,
      data: geometry.points.filter(point => point.seriesId === item.id)
    }))
    .filter(item => item.data.length > 0)

  const hasData = geometry.points.length > 0

  const datumActions = onDatumActivate
    ? geometry.points.map(point =>
        createReactChartDatumAction(
          createLumenChartDatumActivation(point.seriesId, point),
          `${point.xLabel ?? formatX(point.x)} · ${point.seriesLabel}: ${point.label ?? formatY(point.y ?? 0)}`,
          resolvedLabels
        )
      )
    : []

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-scatter-chart', className)}
      summary={summary ?? formatLumenChartSummary(renderedSeries, formatY, resolvedLabels)}
      {...props}
    >
      {showLegend && hasData && <ChartLegend label={resolvedLabels.chartLegend} series={series} />}
      {!hasData && (
        <p className="ui-chart__empty" role="status">
          {resolvedLabels.empty}
        </p>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: the plot keeps the div element shared with the Astro chart markup and its tests. */}
      <div
        aria-label={getChartPlotLabel(props['aria-label'], props.heading, resolvedLabels.chartData)}
        className="ui-chart__plot"
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot scrolls and takes chart keyboard interaction, so it must be focusable.
        tabIndex={0}
        hidden={!hasData}
      >
        <svg
          aria-hidden="true"
          style={chartPlotStyle(geometry.width)}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        >
          <ScatterPlotClip plot={plot}>
            <g className="ui-scatter-chart__references">
              {referenceGeometry.map(reference =>
                reference.region ? (
                  <rect
                    key={reference.id}
                    x={Math.min(reference.x1, reference.x2)}
                    y={Math.min(reference.y1, reference.y2)}
                    width={Math.abs(reference.x2 - reference.x1)}
                    height={Math.abs(reference.y2 - reference.y1)}
                  >
                    <title>{reference.label}</title>
                  </rect>
                ) : (
                  <line key={reference.id} x1={reference.x1} x2={reference.x2} y1={reference.y1} y2={reference.y2}>
                    <title>{reference.label}</title>
                  </line>
                )
              )}
            </g>
            <g className="ui-scatter-chart__marks">
              {geometry.points.map((point, pointIndex) => (
                <circle
                  data-ui-chart-datum={datumActions[pointIndex]?.serialized}
                  className={getLumenChartToneClassName(point.tone)}
                  cx={point.xCoordinate}
                  cy={point.yCoordinate}
                  key={`${point.seriesId}:${point.id ?? `${getChartCategoryKey(point.x)}:${pointIndex}`}`}
                  r={point.radius}
                >
                  <title>{`${point.xLabel ?? formatX(point.x)} · ${point.seriesLabel}: ${point.label ?? formatY(point.y ?? 0)}`}</title>
                </circle>
              ))}
            </g>
          </ScatterPlotClip>
          {onDatumActivate &&
            geometry.points.map((point, index) => {
              const visible =
                point.xCoordinate >= plot.left &&
                point.xCoordinate <= plot.right &&
                point.yCoordinate >= plot.top &&
                point.yCoordinate <= plot.bottom

              return visible ? (
                <circle
                  className="ui-chart__datum-hit"
                  key={`${point.seriesId}:${point.id ?? getChartCategoryKey(point.x)}`}
                  cx={point.xCoordinate}
                  cy={point.yCoordinate}
                  r={Math.max(10, point.radius)}
                  data-ui-chart-datum={datumActions[index]?.serialized}
                />
              ) : null
            })}
        </svg>
      </div>
      {referenceGeometry.length > 0 && (
        <ul className="ui-scatter-chart__reference-labels">
          {referenceGeometry.map(reference => (
            <li key={reference.id}>{reference.label}</li>
          ))}
        </ul>
      )}
      {showTable && hasData && (
        <details className="ui-chart__data">
          <summary>{resolvedLabels.viewData}</summary>
          {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: the scrollable data table stays keyboard reachable (WCAG 2.1.1); this group is not a form fieldset. */}
          <div aria-label={resolvedLabels.chartData} role="group" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{resolvedLabels.x}</th>
                  <th scope="col">{resolvedLabels.series}</th>
                  <th scope="col">{resolvedLabels.value}</th>
                  <th scope="col">{resolvedLabels.size}</th>
                </tr>
              </thead>
              <tbody>
                {geometry.points.map((point, pointIndex) => (
                  <tr key={`${point.seriesId}:${point.id ?? `${getChartCategoryKey(point.x)}:${pointIndex}`}`}>
                    <th scope="row">{point.xLabel ?? formatX(point.x)}</th>
                    <td>{point.seriesLabel}</td>
                    <td>{point.label ?? formatY(point.y ?? 0)}</td>
                    <td>{formatReactChartTableValue(point.size, formatValue, resolvedLabels.notAvailable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

export interface HeatmapProps extends Omit<ChartProps, 'children'>, LumenHeatmapOptions {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  showLegend?: boolean
  data?: readonly LumenHeatmapDatum[]
  formatValue?: (value: number) => string
  labels?: Partial<LumenChartLabels>
  showTable?: boolean
}

export const Heatmap = ({
  onDatumActivate,
  colorScale = 'sequential',
  midpoint = 0,
  domain,
  showLegend = true,
  className,
  data = emptyHeatmapData,
  formatValue = String,
  labels,
  showTable = true,
  summary,
  ...props
}: HeatmapProps) => {
  const resolvedLabels = resolveLumenChartLabels(labels)
  const geometry = createLumenHeatmapModel(data, { colorScale, midpoint, ...(domain ? { domain } : {}) })
  const availableCells = geometry.cells.filter(cell => cell.value !== null && Number.isFinite(cell.value))
  const hasData = availableCells.length > 0

  const datumActions = onDatumActivate
    ? availableCells.map(cell =>
        createReactChartDatumAction(
          createLumenHeatmapDatumActivation(cell),
          `${cell.xLabel ?? cell.x} · ${cell.yLabel ?? cell.y}: ${cell.label ?? formatValue(cell.value ?? 0)}`,
          resolvedLabels
        )
      )
    : []

  const datumActionByCell = new Map(availableCells.map((cell, index) => [cell, datumActions[index]]))

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-heatmap', className)}
      summary={summary ?? resolvedLabels.formatHeatmapSummary(availableCells.length)}
      {...props}
    >
      {!hasData && (
        <p className="ui-chart__empty" role="status">
          {resolvedLabels.empty}
        </p>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: the plot keeps the div element shared with the Astro chart markup and its tests. */}
      <div
        aria-label={getChartPlotLabel(props['aria-label'], props.heading, resolvedLabels.chartData)}
        className="ui-chart__plot"
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot scrolls and takes chart keyboard interaction, so it must be focusable.
        tabIndex={0}
        hidden={geometry.cells.length === 0}
      >
        <svg
          aria-hidden="true"
          style={chartPlotStyle(geometry.width)}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        >
          <g className="ui-chart__axis-labels">
            {geometry.xTicks.map(tick => (
              <text key={tick.index} textAnchor={tick.textAnchor} x={tick.position} y="298">
                {tick.label}
              </text>
            ))}
            {geometry.yTicks.map(tick => (
              <text
                className="ui-heatmap__row-label"
                key={getChartCategoryKey(tick.value)}
                textAnchor="end"
                dominantBaseline="middle"
                x="108"
                y={tick.position}
              >
                {tick.label}
              </text>
            ))}
          </g>
          <g className="ui-heatmap__cells">
            {geometry.cells.map(cell => {
              const missing = cell.value === null || !Number.isFinite(cell.value)

              return (
                <g key={JSON.stringify([cell.x, cell.y])}>
                  <rect
                    data-ui-chart-datum={datumActionByCell.get(cell)?.serialized}
                    height={Math.max(0, cell.height - 2)}
                    width={Math.max(0, cell.width - 2)}
                    x={cell.xCoordinate + 1}
                    y={cell.yCoordinate + 1}
                    style={{ fill: getLumenHeatmapColor(cell.value, geometry.domain, colorScale, geometry.midpoint) }}
                  >
                    <title>{`${cell.xLabel ?? cell.x} · ${cell.yLabel ?? cell.y}: ${missing ? resolvedLabels.notAvailable : (cell.label ?? formatValue(cell.value ?? 0))}`}</title>
                  </rect>
                  {missing && (
                    <text
                      className="ui-heatmap__missing"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      x={cell.xCoordinate + cell.width / 2}
                      y={cell.yCoordinate + cell.height / 2}
                    >
                      ×
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>
      {showLegend && geometry.cells.length > 0 && (
        // biome-ignore lint/a11y/useSemanticElements: the legend is a labelled group of text, not form controls.
        <div className="ui-heatmap__legend" aria-label={resolvedLabels.chartLegend} role="group">
          <span>{formatValue(geometry.domain.min)}</span>
          <span style={{ background: geometry.legendBackground }} className="ui-heatmap__scale">
            {colorScale === 'diverging' && (
              <span style={{ left: `${geometry.midpointPercent}%` }}>{formatValue(geometry.midpoint)}</span>
            )}
          </span>
          <span>{formatValue(geometry.domain.max)}</span>
          <span>
            <span aria-hidden="true">×</span> {resolvedLabels.notAvailable}
          </span>
        </div>
      )}
      {showTable && (
        <details className="ui-chart__data">
          <summary>{resolvedLabels.viewData}</summary>
          {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: the scrollable data table stays keyboard reachable (WCAG 2.1.1); this group is not a form fieldset. */}
          <div aria-label={resolvedLabels.chartData} role="group" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{resolvedLabels.column}</th>
                  <th scope="col">{resolvedLabels.row}</th>
                  <th scope="col">{resolvedLabels.value}</th>
                </tr>
              </thead>
              <tbody>
                {geometry.cells.map(cell => (
                  <tr key={cell.id ?? `${getChartCategoryKey(cell.x)}:${getChartCategoryKey(cell.y)}`}>
                    <th scope="row">{cell.xLabel ?? cell.x}</th>
                    <td>{cell.yLabel ?? cell.y}</td>
                    <td>
                      {cell.label ??
                        (cell.value === null || !Number.isFinite(cell.value)
                          ? resolvedLabels.notAvailable
                          : formatValue(cell.value))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

export interface RangeChartProps extends Omit<ChartProps, 'children'>, LumenChartSizeOptions {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  data?: readonly LumenRangeDatum[]
  formatValue?: (value: number) => string
  labels?: Partial<LumenChartLabels>
  showTable?: boolean
  tone?: LumenChartTone
}

export const RangeChart = ({
  height: requestedHeight,
  width: requestedWidth,
  className,
  onDatumActivate,
  data = emptyRangeData,
  formatValue: formatValueProp,
  labels,
  showTable = true,
  summary,
  tone = 'series-1',
  ...props
}: RangeChartProps) => {
  const formatValue = formatValueProp ?? String
  const resolvedLabels = resolveLumenChartLabels(labels)
  const { width, height } = resolveLumenChartSize({ width: requestedWidth, height: requestedHeight }, { height: 320 })
  const padding = 44
  const axisLocale = getChartLocale(props.lang)
  const geometry = createLumenRangeGeometry(data, {
    height,
    padding,
    paddingRight: 24,
    paddingTop: 16,
    width,
    axisFontSize: 22,
    ...(formatValueProp ? { formatValue: formatValueProp } : {}),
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

  const tickLabels = formatLumenChartTicks(ticks, { formatValue: formatValueProp, locale: getChartLocale(props.lang) })

  const datumActions = onDatumActivate
    ? geometry.points.map(point =>
        createReactChartDatumAction(
          createLumenRangeDatumActivation(point),
          `${point.xLabel ?? point.x}: ${point.label ?? `${formatValue(point.low ?? 0)}–${formatValue(point.high ?? 0)}`}`,
          resolvedLabels
        )
      )
    : []

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-range-chart', getLumenChartToneClassName(tone), className)}
      summary={summary ?? resolvedLabels.formatRangeSummary(geometry.points.length)}
      {...props}
    >
      {geometry.points.length === 0 && (
        <p className="ui-chart__empty" role="status">
          {resolvedLabels.empty}
        </p>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: the plot keeps the div element shared with the Astro chart markup and its tests. */}
      <div
        aria-label={getChartPlotLabel(props['aria-label'], props.heading, resolvedLabels.chartData)}
        className="ui-chart__plot"
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot scrolls and takes chart keyboard interaction, so it must be focusable.
        tabIndex={0}
        hidden={geometry.points.length === 0}
      >
        <svg aria-hidden="true" style={chartPlotStyle(width)} viewBox={`0 0 ${width} ${height}`}>
          <g className="ui-chart__grid">
            {ticks.map((tick, index) => {
              const y = scaleLumenChartValue(tick, geometry.domain, plot.bottom, plot.top)

              return (
                <g key={tick}>
                  <line x1={plot.left} x2={plot.right} y1={y} y2={y} />
                  <text x={plot.left - 8} y={y}>
                    {tickLabels[index]}
                  </text>
                </g>
              )
            })}
          </g>
          <g className="ui-chart__axis-labels">
            {categoryTicks.map(tick => (
              <text key={tick.index} x={tick.position} y={height - 12} textAnchor={tick.textAnchor}>
                {tick.label}
              </text>
            ))}
          </g>
          <path className="ui-range-chart__area" d={geometry.areaPath} />
          {geometry.points.map((point, index) => (
            <line
              data-ui-chart-datum={datumActions[index]?.serialized}
              className="ui-range-chart__interval"
              key={point.id ?? getChartCategoryKey(point.x)}
              x1={point.xCoordinate}
              x2={point.xCoordinate}
              y1={point.highCoordinate}
              y2={point.lowCoordinate}
            >
              <title>{`${point.xLabel ?? point.x}: ${point.label ?? `${formatValue(point.low ?? 0)}–${formatValue(point.high ?? 0)}`}`}</title>
            </line>
          ))}
          {onDatumActivate &&
            geometry.points.map((point, index) => (
              <rect
                className="ui-chart__datum-hit"
                key={point.id ?? getChartCategoryKey(point.x)}
                x={point.xCoordinate - 10}
                y={
                  Math.min(point.highCoordinate, point.lowCoordinate) -
                  Math.max(0, 20 - Math.abs(point.highCoordinate - point.lowCoordinate)) / 2
                }
                width="20"
                height={Math.max(20, Math.abs(point.highCoordinate - point.lowCoordinate))}
                data-ui-chart-datum={datumActions[index]?.serialized}
              />
            ))}
        </svg>
      </div>
      {showTable && (
        <details className="ui-chart__data">
          <summary>{resolvedLabels.viewData}</summary>
          {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: the scrollable data table stays keyboard reachable (WCAG 2.1.1); this group is not a form fieldset. */}
          <div aria-label={resolvedLabels.chartData} role="group" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{resolvedLabels.category}</th>
                  <th scope="col">{resolvedLabels.low}</th>
                  <th scope="col">{resolvedLabels.high}</th>
                </tr>
              </thead>
              <tbody>
                {data.map(item => (
                  <tr key={item.id ?? getChartCategoryKey(item.x)}>
                    <th scope="row">{item.xLabel ?? item.x}</th>
                    <td>
                      {item.low === null || !Number.isFinite(item.low)
                        ? resolvedLabels.notAvailable
                        : formatValue(item.low)}
                    </td>
                    <td>
                      {item.high === null || !Number.isFinite(item.high)
                        ? resolvedLabels.notAvailable
                        : formatValue(item.high)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

export interface ComboChartProps extends Omit<ChartProps, 'children'>, LumenChartSizeOptions {
  onDatumActivate?: (detail: LumenChartDatumActivationDetail) => void
  formatValue?: (value: number) => string
  labels?: Partial<LumenChartLabels>
  series?: readonly LumenComboSeries[]
  showLegend?: boolean
  showTable?: boolean
}

export const ComboChart = ({
  height: requestedHeight,
  width: requestedWidth,
  className,
  onDatumActivate,
  formatValue: formatValueProp,
  labels,
  series = emptyComboSeries,
  showLegend = true,
  showTable = true,
  summary,
  ...props
}: ComboChartProps) => {
  const formatValue = formatValueProp ?? String
  const resolvedLabels = resolveLumenChartLabels(labels)
  const { width, height } = resolveLumenChartSize({ width: requestedWidth, height: requestedHeight }, { height: 320 })
  const padding = 44
  const categories = getLumenChartCategories(series)

  const alignedSeries = series.map(item => ({
    ...item,
    data: alignLumenChartSeries(item, categories).data
  }))

  const domain = getLumenChartAxisDomain(alignedSeries.flatMap(item => item.data.map(datum => datum.y)))
  const barSeries = alignedSeries.filter(item => item.mark === 'bar')
  const lineSeries = alignedSeries.filter(item => item.mark !== 'bar')
  const axisLocale = getChartLocale(props.lang)
  const bars = createLumenBarGeometry(barSeries.length > 0 ? barSeries : alignedSeries, {
    domain,
    height,
    width,
    axisFontSize: 22,
    ...(formatValueProp ? { formatValue: formatValueProp } : {}),
    ...(axisLocale ? { locale: axisLocale } : {})
  })
  const barIds = new Set(barSeries.map(item => item.id))
  bars.marks = bars.marks.filter(mark => barIds.has(mark.seriesId))

  const categoryPositions = new Map(
    bars.categories.map(category => [getChartCategoryKey(category.category), category.x])
  )

  const drawableWidth = width - padding * 2

  const alignComboLineDatum = (datum: LumenChartDatum): LumenChartDatum => {
    if (barSeries.length === 0) return datum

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
    ...(barSeries.length === 0
      ? {
          paddingLeft: bars.margin.left,
          paddingRight: bars.margin.right,
          paddingTop: bars.margin.top,
          paddingBottom: bars.margin.bottom
        }
      : {
          paddingBottom: bars.margin.bottom,
          paddingTop: bars.margin.top,
          xDomain: { max: 1, min: 0 },
          xScale: 'linear' as const
        })
  }

  const lines = lineSeries.map(item => createLumenLineGeometry(item.data.map(alignComboLineDatum), lineGeometryOptions))

  const hasData = hasLumenChartData(series)

  const barActions = onDatumActivate
    ? bars.marks.map(mark => {
        const item = barSeries.find(candidate => candidate.id === mark.seriesId)
        const datum = item?.data.find(candidate => candidate.x === mark.category)

        return item && datum
          ? createReactChartDatumAction(
              createLumenChartDatumActivation(item.id, datum),
              `${datum.xLabel ?? datum.x} · ${item.label}: ${datum.label ?? formatValue(mark.value)}`,
              resolvedLabels
            )
          : null
      })
    : []

  const pointActions = onDatumActivate
    ? lines.map((geometry, index) => {
        const item = lineSeries[index]

        return geometry.points.map(point => {
          const datum = item?.data.find(candidate => alignComboLineDatum(candidate).x === point.x)

          return item && datum
            ? createReactChartDatumAction(
                createLumenChartDatumActivation(item.id, datum),
                `${datum.xLabel ?? datum.x} · ${item.label}: ${datum.label ?? formatValue(point.y ?? 0)}`,
                resolvedLabels
              )
            : null
        })
      })
    : []

  const plotTop = bars.margin.top
  const plotBottom = height - bars.margin.bottom
  const plotLeft = bars.margin.left
  const plotRight = width - bars.margin.right
  const ticks = getLumenChartTicks(domain)
  const tickLabels = formatLumenChartTicks(ticks, { formatValue: formatValueProp, locale: getChartLocale(props.lang) })
  const categoryLabels = categories.map(category => getLumenChartCategoryLabel(series, category))

  const categoryTicks = getLumenChartCategoryTicks(categoryLabels, {
    bounds: { end: width, start: 0 },
    maximumFontSize: 22,
    start: plotLeft,
    end: plotRight,
    ...(barSeries.length > 0 ? { positions: bars.categories.map(category => category.x) } : {})
  })

  const datumActions = [...barActions, ...pointActions.flat()]

  return (
    <DatumChart
      onDatumActivate={onDatumActivate}
      className={composeClassName('ui-combo-chart', className)}
      summary={summary ?? formatLumenChartSummary(series, formatValue, resolvedLabels)}
      {...props}
    >
      {showLegend && hasData && <ChartLegend label={resolvedLabels.chartLegend} series={series} />}
      {!hasData && (
        <p className="ui-chart__empty" role="status">
          {resolvedLabels.empty}
        </p>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: the plot keeps the div element shared with the Astro chart markup and its tests. */}
      <div
        aria-label={getChartPlotLabel(props['aria-label'], props.heading, resolvedLabels.chartData)}
        className="ui-chart__plot"
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot scrolls and takes chart keyboard interaction, so it must be focusable.
        tabIndex={0}
        hidden={!hasData}
      >
        <svg aria-hidden="true" style={chartPlotStyle(width)} viewBox={`0 0 ${width} ${height}`}>
          <g className="ui-chart__grid">
            {ticks.map((tick, index) => {
              const y = scaleLumenChartValue(tick, domain, plotBottom, plotTop)

              return (
                <g key={tick}>
                  <line x1={plotLeft} x2={plotRight} y1={y} y2={y} />
                  <text x={plotLeft - 8} y={y}>
                    {tickLabels[index]}
                  </text>
                </g>
              )
            })}
          </g>
          <g className="ui-chart__axis-labels">
            {categoryTicks.map(tick => (
              <text key={tick.index} x={tick.position} y={height - 12} textAnchor={tick.textAnchor}>
                {tick.label}
              </text>
            ))}
          </g>
          <g className="ui-bar-chart__marks">
            {bars.marks.map((mark, index) => (
              <rect
                data-ui-chart-datum={barActions[index]?.serialized}
                className={getLumenChartToneClassName(mark.tone)}
                height={mark.height}
                key={`${mark.seriesId}:${getChartCategoryKey(mark.category)}`}
                rx="4"
                width={mark.width}
                x={mark.x}
                y={mark.y}
              >
                <title>{`${mark.seriesLabel}: ${formatValue(mark.value)}`}</title>
              </rect>
            ))}
            {onDatumActivate &&
              bars.marks.map((mark, index) => (
                <rect
                  className="ui-chart__datum-hit"
                  key={`${mark.seriesId}:${getChartCategoryKey(mark.category)}`}
                  width={Math.max(12, mark.width)}
                  height={Math.max(12, mark.height)}
                  x={mark.x - Math.max(0, 12 - mark.width) / 2}
                  y={mark.y - Math.max(0, 12 - mark.height) / 2}
                  data-ui-chart-datum={barActions[index]?.serialized}
                />
              ))}
          </g>
          {lines.map((geometry, index) => {
            const item = lineSeries[index]

            if (!item) return null

            const tone = resolveLumenChartTone(item.tone, index + barSeries.length)

            return (
              <g className={composeClassName('ui-line-chart__series', getLumenChartToneClassName(tone))} key={item.id}>
                {item.mark === 'area' &&
                  geometry.areaPaths.map(path => <path className="ui-line-chart__area" d={path} key={path} />)}
                <path className="ui-line-chart__line" data-ui-chart-dash={item.dash} d={geometry.path} />
                {geometry.points.map(point => (
                  <circle
                    key={point.id ?? getChartCategoryKey(point.x)}
                    className="ui-line-chart__point"
                    cx={point.xCoordinate}
                    cy={point.yCoordinate}
                    r="3.5"
                  />
                ))}
                {onDatumActivate &&
                  geometry.points.map((point, pointIndex) => (
                    <circle
                      className="ui-chart__datum-hit"
                      key={point.id ?? getChartCategoryKey(point.x)}
                      cx={point.xCoordinate}
                      cy={point.yCoordinate}
                      r="10"
                      data-ui-chart-datum={pointActions[index]?.[pointIndex]?.serialized}
                    />
                  ))}
              </g>
            )
          })}
        </svg>
      </div>
      {showTable && hasData && (
        <ChartDataTable categories={categories} formatValue={formatValue} labels={resolvedLabels} series={series} />
      )}
      {onDatumActivate && <ChartDatumActions actions={datumActions} label={resolvedLabels.exploreData} />}
    </DatumChart>
  )
}

export interface CheckboxGroupProps extends ComponentPropsWithRef<'fieldset'> {
  invalid?: boolean
  legend?: ReactNode
  orientation?: Orientation
}

export const CheckboxGroup = ({
  children,
  className,
  invalid = false,
  legend,
  orientation = 'vertical',
  ...props
}: CheckboxGroupProps) => (
  <fieldset
    aria-invalid={invalid || undefined}
    className={composeClassName('ui-checkbox-group', `ui-checkbox-group--${orientation}`, className)}
    data-invalid={invalid ? 'true' : undefined}
    data-orientation={orientation}
    data-ui-checkbox-group
    {...props}
  >
    {legend && <legend>{legend}</legend>}
    {children}
  </fieldset>
)

export interface CodeProps extends ComponentPropsWithoutRef<'figure'> {
  appearance?: 'default' | 'editorial'
  codeLabel?: string
  copyLabel?: string
  copiedLabel?: string
  errorLabel?: string
  recoveryLabel?: string
  code?: string
  copy?: boolean
  highlighted?: boolean
  label?: ReactNode
  language?: string
  theme?: CodeTheme
  variant?: CodeVariant
  wrap?: boolean
}

const renderCodeToken = (token: LumenCodeToken) => {
  if (!token.kind) return token.value

  return (
    <span className={lumenCodeTokenClassNames[token.kind]} key={`${token.start}-${token.kind}`}>
      {token.value}
    </span>
  )
}

const renderCodeChildren = (code: string | undefined, children: ReactNode, language?: string) =>
  code === undefined ? children : tokenizeLumenCode(code, language).map(renderCodeToken)

interface CodeCopyLabels {
  appearance: 'default' | 'editorial'
  source: ReactNode
  code: string | undefined
  copyLabel: string
  copiedLabel: string
  errorLabel: string
  recoveryLabel: string | undefined
}

const CodeCopyButton = ({
  appearance,
  code,
  copyLabel,
  copiedLabel,
  errorLabel,
  recoveryLabel,
  source
}: CodeCopyLabels) => {
  const tabs = use(TabsContext)
  const recoveryId = useId()
  const recoveryKey = useMemo(() => [code, source, tabs?.value], [code, source, tabs?.value])

  const { accessibleLabel, handleClick, recoveryValue, state } = useCopyFeedback({
    recoveryLabel,
    recoveryKey,
    copiedLabel,
    errorLabel,
    getValue: button => {
      if (code !== undefined) return code

      const content = button.closest('[data-ui-code]')?.querySelector<HTMLElement>('pre code, code')

      // biome-ignore lint/performance/useDomNodeTextContent: copy the rendered text users see; textContent would include hidden markup.
      return content?.innerText ?? content?.textContent ?? undefined
    },
    label: copyLabel
  })

  return (
    <>
      <button
        aria-label={accessibleLabel}
        className={composeClassName('ui-code__copy', state === 'copied' && 'ui-code__copy--copied')}
        data-state={state}
        data-ui-code-copy
        onClick={handleClick}
        title={accessibleLabel}
        type="button"
      >
        {renderIconSvg(Copy, 'ui-code__copy-icon')}
        {renderIconSvg(Check, 'ui-code__check-icon')}
        {appearance === 'editorial' && <span className="ui-code__copy-text">{accessibleLabel}</span>}
      </button>
      <span aria-live="polite" className="ui-sr-only" role="status">
        {state === 'idle'
          ? ''
          : `${accessibleLabel}${state === 'error' && recoveryValue !== undefined && recoveryLabel ? ` ${recoveryLabel}` : ''}`}
      </span>
      {recoveryLabel && recoveryValue !== undefined && (
        <label className="ui-code__recovery" htmlFor={recoveryId}>
          <span>{recoveryLabel}</span>
          <Textarea
            aria-label={recoveryLabel}
            id={recoveryId}
            onClick={event => {
              event.currentTarget.select()
            }}
            onFocus={event => {
              event.currentTarget.select()
            }}
            readOnly
            rows={3}
            value={recoveryValue}
          />
        </label>
      )}
    </>
  )
}

const codeRegionProps = (wrap: boolean, codeLabel: string) =>
  wrap
    ? {}
    : {
        'aria-label': codeLabel,
        role: 'region',
        tabIndex: 0
      }

const decorateCodeRegion = (pre: HTMLPreElement, codeLabel: string): (() => void) => {
  const generated = new Map<string, string>()
  const attributes: Record<string, string> = { tabindex: '0', role: 'region' }

  if (!pre.hasAttribute('aria-labelledby')) attributes['aria-label'] = codeLabel

  for (const [name, value] of Object.entries(attributes)) {
    if (pre.hasAttribute(name)) continue

    pre.setAttribute(name, value)

    generated.set(name, value)
  }

  const releaseOwnership = (records: readonly MutationRecord[]): void => {
    for (const record of records) {
      if (record.attributeName) generated.delete(record.attributeName)
    }
  }

  const Observer = pre.ownerDocument.defaultView?.MutationObserver
  const observer = Observer ? new Observer(releaseOwnership) : undefined

  observer?.observe(pre, { attributes: true, attributeFilter: [...generated.keys()] })

  return () => {
    // Drain pending consumer writes before deciding which attributes are still ours.
    releaseOwnership(observer?.takeRecords() ?? [])

    observer?.disconnect()

    for (const [name, value] of generated) {
      if (pre.getAttribute(name) === value) pre.removeAttribute(name)
    }
  }
}

const HighlightedCode = ({ children, codeLabel, wrap }: { children: ReactNode; codeLabel: string; wrap: boolean }) => {
  const containerRef = useRef<HTMLDivElement>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: code regions are decorated again after the highlighted children render.
  useLayoutEffect(() => {
    if (wrap || !containerRef.current) return

    const restore = [...containerRef.current.querySelectorAll('pre')].map(pre => decorateCodeRegion(pre, codeLabel))

    return () => {
      for (const cleanup of restore) cleanup()
    }
  }, [children, codeLabel, wrap])

  return <div ref={containerRef}>{children}</div>
}

const resolveCodeLabels = ({
  codeLabel,
  copyLabel,
  copiedLabel,
  errorLabel
}: Record<'codeLabel' | 'copyLabel' | 'copiedLabel' | 'errorLabel', string | undefined>) => ({
  codeLabel: codeLabel ?? 'Code example',
  copyLabel: copyLabel ?? 'Copy code to clipboard',
  copiedLabel: copiedLabel ?? 'Code copied to clipboard',
  errorLabel: errorLabel ?? 'Could not copy code. Select and copy it manually.'
})

interface CodeHeaderOptions extends CodeCopyLabels {
  copy: boolean
  label: ReactNode
  language: string | undefined
}

const renderCodeHeader = ({
  appearance,
  code,
  copy,
  copyLabel,
  copiedLabel,
  errorLabel,
  recoveryLabel,
  label,
  language,
  source
}: CodeHeaderOptions) => {
  if (!copy && !label && !language) return null

  return (
    <figcaption className="ui-code__header">
      <span aria-hidden="true" className={appearance === 'editorial' ? 'ui-code__symbol' : 'ui-code__dots'}>
        {appearance === 'editorial' ? (
          renderIconSvg(CodeXml, 'ui-code__symbol-icon')
        ) : (
          <>
            <span className="ui-code__dot ui-code__dot--red" />
            <span className="ui-code__dot ui-code__dot--yellow" />
            <span className="ui-code__dot ui-code__dot--green" />
          </>
        )}
      </span>
      <span className="ui-code__meta">
        {language && <span className="ui-code__language">{language}</span>}
        {label && <span className="ui-code__label">{label}</span>}
      </span>
      {copy && (
        <CodeCopyButton
          appearance={appearance}
          code={code}
          copiedLabel={copiedLabel}
          copyLabel={copyLabel}
          errorLabel={errorLabel}
          recoveryLabel={recoveryLabel}
          source={source}
        />
      )}
    </figcaption>
  )
}

const codeBlockClassName = (appearance: CodeProps['appearance'], wrap: boolean, className?: string) =>
  composeClassName(
    'ui-code ui-code--block',
    appearance === 'editorial' && 'ui-code--editorial',
    wrap && 'ui-code--wrap',
    className
  )

export const Code = ({
  appearance = 'default',
  children,
  className,
  code,
  copy = false,
  codeLabel,
  copyLabel,
  copiedLabel,
  errorLabel,
  recoveryLabel,
  highlighted = false,
  label,
  language,
  theme = 'auto',
  variant = 'inline',
  wrap = false,
  ...props
}: CodeProps) => {
  const labels = resolveCodeLabels({ codeLabel, copyLabel, copiedLabel, errorLabel })
  const codeChildren = renderCodeChildren(code, children, language)

  if (variant === 'block') {
    return (
      <figure
        className={codeBlockClassName(appearance, wrap, className)}
        data-code-theme={theme}
        data-language={language}
        data-slot="code"
        data-ui-code
        data-ui-owner="react"
        {...props}
      >
        {renderCodeHeader({ appearance, code, copy, ...labels, recoveryLabel, label, language, source: children })}
        {highlighted ? (
          <HighlightedCode codeLabel={labels.codeLabel} wrap={wrap}>
            {children}
          </HighlightedCode>
        ) : (
          <pre {...codeRegionProps(wrap, labels.codeLabel)}>
            <code>{codeChildren}</code>
          </pre>
        )}
      </figure>
    )
  }

  return (
    <code
      className={composeClassName('ui-code ui-code--inline', className)}
      data-code-theme={theme}
      data-language={language}
      data-slot="code"
      {...props}
    >
      {code ?? children}
    </code>
  )
}

export interface CopyButtonProps extends ComponentPropsWithoutRef<'button'> {
  copiedContent?: ReactNode
  copiedLabel?: string
  errorContent?: ReactNode
  errorLabel?: string
  label?: string
  recoveryLabel?: string
  resetAfter?: number
  target?: string
  toast?: boolean
  value?: string
  variant?: 'default' | 'destructive' | 'ghost' | 'link' | 'outline' | 'secondary'
  size?: 'default' | 'icon' | 'lg' | 'sm'
}

const readCopyTarget = (target: HTMLElement | null): string | undefined => {
  const view = target?.ownerDocument.defaultView

  if (view && (target instanceof view.HTMLInputElement || target instanceof view.HTMLTextAreaElement)) {
    return target.value
  }

  // biome-ignore lint/performance/useDomNodeTextContent: copy the rendered text users see; textContent would include hidden markup.
  return target?.innerText ?? target?.textContent ?? undefined
}

const resolveCopyText = (
  button: HTMLButtonElement,
  target: string | undefined,
  value: string | undefined
): string | undefined => {
  if (value !== undefined) return value

  if (!target) return undefined

  const targetElement = button.ownerDocument.querySelector<HTMLElement>(target)

  return readCopyTarget(targetElement)
}

const resolveCopyFeedback = (content: ReactNode | undefined, fallback: string): ReactNode => content ?? fallback

interface CopyButtonRecoveryProps {
  accessibleLabel: string
  recoveryLabel: string | undefined
  recoveryValue: string | undefined
  state: ReturnType<typeof useCopyFeedback>['state']
}

const CopyButtonRecovery = ({ accessibleLabel, recoveryLabel, recoveryValue, state }: CopyButtonRecoveryProps) => {
  const recoveryId = useId()

  if (!recoveryLabel) return null

  return (
    <>
      <span aria-live="polite" className="ui-sr-only" role="status">
        {state === 'idle' ? '' : `${accessibleLabel}${recoveryValue === undefined ? '' : ` ${recoveryLabel}`}`}
      </span>
      {recoveryValue !== undefined && (
        <label className="ui-copy-button__recovery" htmlFor={recoveryId}>
          <span>{recoveryLabel}</span>
          <Textarea
            aria-label={recoveryLabel}
            id={recoveryId}
            onClick={event => {
              event.currentTarget.select()
            }}
            onFocus={event => {
              event.currentTarget.select()
            }}
            readOnly
            rows={3}
            value={recoveryValue}
          />
        </label>
      )}
    </>
  )
}

export const CopyButton = ({
  children = 'Copy',
  className,
  copiedContent,
  copiedLabel = 'Copied to clipboard',
  errorContent,
  errorLabel = 'Could not copy to clipboard',
  label = 'Copy to clipboard',
  onClick,
  recoveryLabel,
  resetAfter = 2000,
  size = 'default',
  target,
  toast = false,
  value,
  variant = 'outline',
  ...props
}: CopyButtonProps) => {
  const recoveryKey = useMemo(() => [target, value, recoveryLabel], [target, value, recoveryLabel])

  const { accessibleLabel, handleClick, recoveryValue, state } = useCopyFeedback({
    copiedLabel,
    errorLabel,
    recoveryKey,
    recoveryLabel,
    getValue: button => resolveCopyText(button, target, value),
    label,
    onClick,
    resetAfter,
    toast
  })

  return (
    <>
      <Button
        aria-label={accessibleLabel}
        className={composeClassName('ui-copy-button', className)}
        data-slot="copy-button"
        data-state={state}
        data-ui-copy-button
        data-ui-owner="react"
        onClick={handleClick}
        size={size}
        variant={variant}
        {...props}
      >
        <span aria-hidden="true" data-slot="copy-idle" hidden={state !== 'idle'}>
          {children}
        </span>
        <span aria-hidden="true" data-slot="copy-copied" hidden={state !== 'copied'}>
          {resolveCopyFeedback(copiedContent, copiedLabel)}
        </span>
        <span aria-hidden="true" data-slot="copy-error" hidden={state !== 'error'}>
          {resolveCopyFeedback(errorContent, errorLabel)}
        </span>
      </Button>
      <CopyButtonRecovery
        accessibleLabel={accessibleLabel}
        recoveryLabel={recoveryLabel}
        recoveryValue={recoveryValue}
        state={state}
      />
    </>
  )
}

export interface CodeTabItem {
  code: string
  label: string
  language?: string
  value: string
}

export interface CodeTabsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'defaultValue'> {
  ariaLabel?: string
  copy?: boolean
  codeLabel?: string
  copyLabel?: string
  copiedLabel?: string
  errorLabel?: string
  recoveryLabel?: string
  initialValue?: string
  items?: readonly CodeTabItem[]
  storageKey?: string
  theme?: CodeTheme
  wrap?: boolean
}

export { Combobox, type ComboboxOption, type ComboboxProps } from './combobox.js'

export interface CommandProps extends ComponentPropsWithoutRef<'div'> {
  glass?: LumenGlassProp
}
export const Command = ({ className, glass = false, ...props }: CommandProps) => (
  <div
    className={composeClassName('ui-command', glassClass('ui-command', glass), className)}
    data-ui-command
    {...props}
  />
)

export interface ContextMenuProps extends ComponentPropsWithoutRef<'menu'>, SurfaceProps {}

export const ContextMenu = ({ className, glass = false, ...props }: ContextMenuProps) => (
  <menu
    className={composeClassName('ui-menu', glassSurfaceClass('ui-menu', glass), className)}
    data-surface={resolveSurface(glass)}
    data-ui-context-menu
    role={props.role ?? 'menu'}
    {...props}
  />
)

export type ColorPickerProps = ComponentPropsWithoutRef<'input'>
export const ColorPicker = ({ className, type = 'color', ...props }: ColorPickerProps) => (
  <input className={composeClassName('ui-color-picker', className)} type={type} {...props} />
)

export type DatePickerProps = Omit<ComponentPropsWithoutRef<'input'>, 'defaultValue' | 'type' | 'value'> &
  SurfaceProps & {
    defaultValue?: string
    /** Keep the browser date segments editable next to the calendar button. */
    editable?: boolean
    formatDate?: (value: string) => string
    inputRef?: Ref<HTMLInputElement>
    labels?: { chooseDate?: string; previousMonth?: string; nextMonth?: string }
    locale?: string
    onValueChange?: (value: string) => void
    placeholder?: string
    value?: string
  }

const formatDatePickerDisplayValue = (
  value: string | undefined,
  placeholder: string,
  locale?: string,
  formatDate?: (value: string) => string
): string => {
  const date = parseCalendarDate(value)

  if (!date || !value) return placeholder

  if (formatDate) return formatDate(value)

  return new Intl.DateTimeFormat(getCalendarLocale(locale === undefined || locale === '' ? 'en' : locale), {
    day: 'numeric',
    month: 'short',
    calendar: 'gregory',
    timeZone: 'UTC',
    year: 'numeric'
  }).format(date)
}

const stringifyDatePickerConstraint = (value: number | string | undefined): string | undefined =>
  value === undefined ? undefined : String(value)

const useDatePickerDisclosure = (unavailable: boolean) => {
  const [state, setState] = useState({ unavailable, open: false })

  if (state.unavailable !== unavailable) {
    setState({ unavailable, open: false })
  }

  const setOpen = useCallback(
    (open: boolean) => {
      setState({ unavailable, open: open && !unavailable })
    },
    [unavailable]
  )

  return { open: state.open && !unavailable, setOpen }
}

export const DatePicker = ({
  className,
  editable = false,
  defaultValue,
  disabled,
  formatDate,
  glass = false,
  id,
  inputRef,
  labels,
  locale,
  max,
  min,
  name,
  onChange,
  onInvalid,
  onValueChange,
  placeholder,
  readOnly,
  required,
  value,
  ...props
}: DatePickerProps) => {
  const generatedId = useId()
  const datePickerId = id ?? generatedId
  const nativeInputId = editable ? datePickerId : `${datePickerId}-native`
  const pickingDate = useRef(false)
  const popoverId = `${datePickerId}-popover`
  const rootRef = useRef<HTMLDivElement | null>(null)
  const nativeInputRef = useRef<HTMLInputElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const [internalValue, setInternalValue] = useState(defaultValue ?? '')
  const { open: isOpen, setOpen } = useDatePickerDisclosure(disabled === true || readOnly === true)
  const selectedValue = value ?? internalValue
  const hasSelectedValue = selectedValue !== ''
  const dateLabels = { ...resolveDateControlLabels(locale === undefined || locale === '' ? 'en' : locale), ...labels }
  const placeholderText = placeholder ?? dateLabels.chooseDate
  // DateRangePicker tightens the native limits when the opposite endpoint changes.
  const subscribeBounds = useCallback(
    (notify: () => void) => {
      const input = nativeInputRef.current
      if (!input || !isOpen) return () => undefined

      const observer = new MutationObserver(notify)
      observer.observe(input, { attributes: true, attributeFilter: ['min', 'max'] })
      return () => {
        observer.disconnect()
      }
    },
    [isOpen]
  )
  const maxStr = useSyncExternalStore(
    subscribeBounds,
    () => nativeInputRef.current?.getAttribute('max') ?? stringifyDatePickerConstraint(max),
    () => stringifyDatePickerConstraint(max)
  )
  const minStr = useSyncExternalStore(
    subscribeBounds,
    () => nativeInputRef.current?.getAttribute('min') ?? stringifyDatePickerConstraint(min),
    () => stringifyDatePickerConstraint(min)
  )
  const accessibleLabel = props['aria-label']
  const consumerInvalid = props['aria-invalid']
  const invalidAttemptedRef = useRef(false)
  const focusTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | undefined>(undefined)
  const isOpenRef = useRef(isOpen)

  useLayoutEffect(() => {
    isOpenRef.current = isOpen
  }, [isOpen])

  const closePicker = useCallback(() => {
    setOpen(false)
  }, [setOpen])

  // Lift the calendar into the top layer so scrolling dialogs cannot clip it.
  useFloatingPanel(isOpen, triggerRef, popoverRef, closePicker, {})

  const syncValidity = useCallback(() => {
    const native = nativeInputRef.current
    const trigger = triggerRef.current

    if (!native || !trigger) return

    if (native.validity.valid) invalidAttemptedRef.current = false

    const invalid = consumerInvalid ?? (invalidAttemptedRef.current ? true : undefined)

    if (invalid === undefined) trigger.removeAttribute('aria-invalid')
    else trigger.setAttribute('aria-invalid', String(invalid))
  }, [consumerInvalid])

  // biome-ignore lint/correctness/useExhaustiveDependencies: validity is synced again after the native constraints or value render.
  useLayoutEffect(syncValidity, [disabled, max, min, readOnly, required, selectedValue, syncValidity])

  // biome-ignore lint/correctness/useExhaustiveDependencies: the form prop changes which form resets the control.
  useEffect(() => {
    const owner = nativeInputRef.current?.form
    let active = true
    let resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined

    const reset = (event: Event) => {
      globalThis.clearTimeout(resetTimer)

      resetTimer = globalThis.setTimeout(() => {
        if (!active || event.defaultPrevented || !nativeInputRef.current?.isConnected) return

        invalidAttemptedRef.current = false

        syncValidity()

        if (value === undefined) setInternalValue(defaultValue ?? '')

        setOpen(false)
      })
    }

    owner?.addEventListener('reset', reset)

    return () => {
      active = false

      globalThis.clearTimeout(resetTimer)

      owner?.removeEventListener('reset', reset)
    }
  }, [defaultValue, props.form, value, setOpen, syncValidity])

  useEffect(
    () => () => {
      globalThis.clearTimeout(focusTimerRef.current)
    },
    []
  )

  useEffect(() => {
    if (disabled || readOnly) globalThis.clearTimeout(focusTimerRef.current)
  }, [disabled, readOnly])

  useEffect(() => {
    if (!isOpen) return

    globalThis.clearTimeout(focusTimerRef.current)

    const root = rootRef.current

    if (!root) return

    const owner = root.ownerDocument

    const handlePointerDown = (event: MouseEvent) => {
      if (!event.composedPath().includes(root)) setOpen(false)
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return

      event.preventDefault()

      setOpen(false)

      triggerRef.current?.focus({ preventScroll: true })
    }

    owner.addEventListener('keydown', handleKeyDown)

    owner.addEventListener('mousedown', handlePointerDown)

    rootRef.current?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus({ preventScroll: true })

    return () => {
      owner.removeEventListener('mousedown', handlePointerDown)

      owner.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, setOpen])

  const getActiveFocus = (root: HTMLElement | null): Element | null => {
    if (!root) return null

    const view = root.ownerDocument.defaultView
    const ElementType = view?.Element
    const NodeType = view?.Node
    let focusRoot: Node = root.getRootNode()

    for (;;) {
      if ('activeElement' in focusRoot) {
        const active = focusRoot.activeElement

        if (ElementType && active instanceof ElementType) return active
      }

      if (!('host' in focusRoot) || !NodeType || !(focusRoot.host instanceof NodeType)) break

      focusRoot = focusRoot.host.getRootNode()
    }

    return root.ownerDocument.activeElement
  }

  const hasMovedFocusOutside = (activeBefore: Element | null): boolean => {
    const root = rootRef.current

    if (!root) return true

    const active = getActiveFocus(root)
    const ownerBody = root.ownerDocument.body

    return Boolean(active && active !== activeBefore && active !== ownerBody && !root.contains(active))
  }

  const selectDate = (nextValue: string) => {
    if (disabled || readOnly) return

    const input = nativeInputRef.current
    if ((input?.min && nextValue < input.min) || (input?.max && nextValue > input.max)) return

    const activeBefore = getActiveFocus(rootRef.current)

    if (value === undefined) setInternalValue(nextValue)

    onValueChange?.(nextValue)

    if (nativeInputRef.current) {
      // Use the native setter so React's change event observes the selected value.
      const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

      descriptor?.set?.call(nativeInputRef.current, nextValue)

      pickingDate.current = true
      try {
        nativeInputRef.current.dispatchEvent(new Event('input', { bubbles: true }))
        nativeInputRef.current.dispatchEvent(new Event('change', { bubbles: true }))
      } finally {
        pickingDate.current = false
      }
    }

    setOpen(false)

    globalThis.clearTimeout(focusTimerRef.current)

    if (hasMovedFocusOutside(activeBefore)) return

    focusTimerRef.current = globalThis.setTimeout(() => {
      focusTimerRef.current = undefined

      const trigger = triggerRef.current

      if (
        !trigger?.isConnected ||
        isOpenRef.current ||
        trigger.matches(':disabled') ||
        trigger.getAttribute('aria-disabled') === 'true' ||
        hasMovedFocusOutside(activeBefore)
      )
        return

      trigger.focus()
    })
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the wrapper handles Escape bubbling from the trigger and popover; it is not itself interactive.
    <div
      className={composeClassName(
        'ui-date-picker-field',
        editable && 'ui-date-picker-field--editable',
        glass && 'ui-date-picker-field--glass',
        glass === 'subtle' && 'ui-glass-subtle',
        glass === 'strong' && 'ui-glass-strong',
        className
      )}
      data-placeholder={hasSelectedValue ? undefined : 'true'}
      data-ui-date-picker
      data-ui-owner="react"
      data-ui-glass-track={glass ? true : undefined}
      ref={rootRef}
      onKeyDown={event => {
        if (!isOpen || event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return

        event.preventDefault()

        event.stopPropagation()

        setOpen(false)

        triggerRef.current?.focus({ preventScroll: true })
      }}
    >
      <input
        aria-hidden={editable ? undefined : true}
        className={composeClassName('ui-date-picker ui-date-picker__native', editable && 'ui-input')}
        data-ui-date-picker-native
        data-ui-enhanced={editable ? undefined : 'true'}
        disabled={disabled}
        id={nativeInputId}
        max={max}
        min={min}
        name={name}
        onChange={event => {
          if (value === undefined) setInternalValue(event.currentTarget.value)
          if (editable && !pickingDate.current) onValueChange?.(event.currentTarget.value)

          syncValidity()

          onChange?.(event)
        }}
        onInvalid={event => {
          event.preventDefault()

          invalidAttemptedRef.current = true

          syncValidity()

          if (editable) event.currentTarget.focus()
          else triggerRef.current?.focus()

          onInvalid?.(event)
        }}
        ref={node => {
          nativeInputRef.current = node

          setRefValue(inputRef, node)
        }}
        required={required}
        readOnly={readOnly}
        tabIndex={editable ? undefined : -1}
        type="date"
        value={selectedValue}
        {...props}
      />
      <div className="ui-date-picker__control" data-ui-date-picker-control>
        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: the trigger stands in for the hidden required input, matching the Astro date picker. */}
        <button
          aria-controls={popoverId}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={editable ? dateLabels.chooseDate : accessibleLabel}
          aria-labelledby={editable ? undefined : props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
          aria-errormessage={props['aria-errormessage']}
          aria-invalid={consumerInvalid}
          aria-disabled={readOnly ? true : undefined}
          aria-required={required ?? undefined}
          className="ui-input ui-date-picker ui-date-picker__trigger"
          data-ui-date-picker-trigger
          disabled={disabled}
          id={editable ? `${datePickerId}-trigger` : datePickerId}
          onClick={() => {
            if (disabled || readOnly) return

            setOpen(!isOpen)
          }}
          onKeyDown={event => {
            if (event.key !== 'ArrowDown' || disabled || readOnly) return

            event.preventDefault()

            setOpen(true)
          }}
          ref={triggerRef}
          type="button"
        >
          {!editable && (
            <span data-ui-date-picker-value>
              {formatDatePickerDisplayValue(selectedValue, placeholderText, locale, formatDate)}
            </span>
          )}
          {renderIconSvg(CalendarIcon, 'ui-icon__svg lucide-calendar ui-date-picker__icon')}
        </button>
        <div
          aria-label={dateLabels.chooseDate}
          className="ui-date-picker__popover"
          data-state={isOpen ? 'open' : 'closed'}
          data-ui-date-picker-popover
          hidden={!isOpen}
          id={popoverId}
          ref={popoverRef}
          role="dialog"
        >
          <Calendar
            key={isOpen ? 'open' : 'closed'}
            disabled={disabled}
            readOnly={readOnly}
            labels={dateLabels}
            locale={locale}
            max={maxStr}
            min={minStr}
            onValueChange={selectDate}
            value={selectedValue}
          />
        </div>
      </div>
    </div>
  )
}

export type DateRangePickerProps = ComponentPropsWithoutRef<'div'> & {
  onRangeChange?: (range: { end?: string; start?: string }) => void
}

const getDateRangeState = (start: string, end: string): string => {
  if (!start) return 'empty'

  return end ? 'complete' : 'selecting-end'
}

const syncDateRangePickerElement = (root: HTMLDivElement): { end?: string; start?: string } | undefined => {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('[data-ui-date-picker-native]')]

  const start = inputs[0]
  const end = inputs.at(-1)

  if (!(start && end) || start === end) return {}

  const datePickers = root.querySelectorAll<HTMLElement>('[data-ui-date-picker]')

  datePickers[0]?.setAttribute('data-range-part', 'start')

  datePickers[datePickers.length - 1]?.setAttribute('data-range-part', 'end')

  syncLumenDateRangeBounds(start, end)

  root.dataset.rangeState = getDateRangeState(start.value, end.value)

  // Editable native inputs can emit out-of-range values before browser validation.
  if ([start, end].some(input => input.validity.rangeUnderflow || input.validity.rangeOverflow)) return undefined

  const range: { end?: string; start?: string } = {}

  if (end.value) range.end = end.value

  if (start.value) range.start = start.value

  return range
}

export const DateRangePicker = ({ className, onInput, onRangeChange, ...props }: DateRangePickerProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [, countReset] = useState(0)

  useEffect(() => {
    if (rootRef.current) syncDateRangePickerElement(rootRef.current)
  })

  useEffect(() => {
    const form = rootRef.current?.querySelector<HTMLInputElement>('[data-ui-date-picker-native]')?.form

    const reset = (event: Event): void => {
      // Render again once the date pickers restored their dates, so the effect above reads them.
      globalThis.setTimeout(() => {
        if (!event.defaultPrevented) countReset(count => count + 1)
      })
    }

    form?.addEventListener('reset', reset)

    return () => {
      form?.removeEventListener('reset', reset)
    }
  }, [])

  return (
    <div
      className={composeClassName('ui-date-range-picker', className)}
      data-ui-date-range-picker
      onInput={event => {
        onInput?.(event)

        const range = syncDateRangePickerElement(event.currentTarget)

        if (range) onRangeChange?.(range)
      }}
      ref={rootRef}
      {...props}
    />
  )
}

export interface DrawerProps extends ComponentPropsWithoutRef<'dialog'>, SurfaceProps {}

export const Drawer = ({ className, glass = false, ...props }: DrawerProps) => (
  <dialog
    className={composeClassName('ui-drawer', glassSurfaceClass('ui-drawer', glass), className)}
    data-surface={resolveSurface(glass)}
    data-ui-drawer
    {...props}
  />
)

export type DropdownMenuProps = ComponentPropsWithoutRef<'menu'> & SurfaceProps & Omit<DropdownMenuOptions, 'id'>

export const DropdownMenu = ({
  children,
  className,
  collisionPadding,
  defaultOpen,
  glass = false,
  offset,
  onOpenChange,
  open,
  placement,
  positioning,
  ...props
}: DropdownMenuProps) => {
  const menu = useDropdownMenu({ collisionPadding, defaultOpen, offset, onOpenChange, open, placement, positioning })

  return (
    <DropdownMenuContext value={menu}>
      <menu
        {...menu.rootProps}
        {...props}
        className={composeClassName('ui-menu', glassSurfaceClass('ui-menu', glass), className)}
        data-surface={resolveSurface(glass)}
        data-ui-dropdown-menu
      >
        {children}
      </menu>
    </DropdownMenuContext>
  )
}

export interface DropdownMenuRowActionsProps extends Omit<DropdownMenuProps, 'placement' | 'positioning'> {
  /** A row-specific accessible name, for example “Actions for invoice 124”. */
  label: string
  trigger?: ReactNode
}

/** Keep actions visible in scrolling tables. The anchored panel uses the native popover layer when available. */
export const DropdownMenuRowActions = ({ children, label, trigger = '…', ...props }: DropdownMenuRowActionsProps) => (
  <DropdownMenu {...props} placement="bottom-end" positioning="anchored">
    <DropdownMenuTrigger aria-label={label} className="ui-button ui-button--ghost ui-button--icon">
      {trigger}
    </DropdownMenuTrigger>
    <DropdownMenuContent aria-label={label}>{children}</DropdownMenuContent>
  </DropdownMenu>
)

export type DropdownMenuTriggerProps = ComponentPropsWithoutRef<'button'>
export const DropdownMenuTrigger = ({ onClick, onKeyDown, ...props }: DropdownMenuTriggerProps) => {
  const menu = requireContext(use(DropdownMenuContext), 'DropdownMenuTrigger')

  return (
    <button
      {...menu.triggerProps}
      {...props}
      onClick={composeHandlers(onClick, menu.triggerProps.onClick)}
      onKeyDown={composeHandlers(onKeyDown, menu.triggerProps.onKeyDown)}
      type={props.type ?? 'button'}
    />
  )
}

export type DropdownMenuContentProps = ComponentPropsWithoutRef<'div'>
export const DropdownMenuContent = ({ className, onKeyDown, ...props }: DropdownMenuContentProps) => {
  const menu = requireContext(use(DropdownMenuContext), 'DropdownMenuContent')

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: menu.panelProps and the role fallback make this a menu, which this rule can't resolve.
    <div
      {...menu.panelProps}
      {...props}
      className={composeClassName('ui-menu__content', className)}
      onKeyDown={composeHandlers(onKeyDown, menu.panelProps.onKeyDown)}
      role={props.role ?? 'menu'}
    />
  )
}

export interface DropdownMenuItemProps extends ComponentPropsWithoutRef<'button'> {
  status?: string | undefined
}

export const DropdownMenuItem = ({
  children,
  className,
  disabled = false,
  onClick,
  status,
  ...props
}: DropdownMenuItemProps) => {
  const menu = requireContext(use(DropdownMenuContext), 'DropdownMenuItem')

  return (
    <button
      {...props}
      aria-disabled={disabled || undefined}
      className={composeClassName('ui-menu__item', className)}
      disabled={disabled}
      onClick={event => {
        onClick?.(event)

        if (!event.defaultPrevented && !disabled) menu.close()
      }}
      role={props.role ?? 'menuitem'}
      type={props.type ?? 'button'}
    >
      <span className="ui-menu__item-label">{children}</span>
      {status && <span className="ui-menu__item-status">{status}</span>}
    </button>
  )
}

export type DropdownMenuSeparatorProps = ComponentPropsWithoutRef<'div'>
export const DropdownMenuSeparator = ({ className, ...props }: DropdownMenuSeparatorProps) => (
  <div className={composeClassName('ui-menu__separator', className)} role={props.role ?? 'separator'} {...props} />
)

export interface IllustrationProps extends ComponentPropsWithoutRef<'span'> {
  label?: string
  size?: 'lg' | 'md' | 'sm'
  tone?: 'accent' | 'auto' | 'brand' | 'neutral'
  variant?: 'empty' | 'error' | 'offline' | 'success'
}

const renderIllustrationElement = (element: LumenIllustrationElement, index: number): ReactNode => {
  if (element.kind === 'circle') {
    return <circle key={index} cx={element.cx} cy={element.cy} r={element.r} />
  }

  if (element.kind === 'rounded-rect') {
    return (
      <rect key={index} height={element.height} rx={element.radius} width={element.width} x={element.x} y={element.y} />
    )
  }

  if (element.kind === 'line') {
    const [x1, y1, x2, y2] = element.points

    return <line key={index} x1={x1} x2={x2} y1={y1} y2={y2} />
  }

  const pointPairs: string[] = []

  for (let pointIndex = 0; pointIndex < element.points.length; pointIndex += 2) {
    const x = element.points[pointIndex]
    const y = element.points[pointIndex + 1]

    if (x === undefined || y === undefined) break

    pointPairs.push(`${x},${y}`)
  }

  return createElement(element.kind, { key: index, points: pointPairs.join(' ') })
}

export const Illustration = ({
  className,
  label,
  size = 'md',
  tone = 'auto',
  variant = 'empty',
  ...props
}: IllustrationProps) => (
  // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets role="img" when labelled from a conditional role, which this rule can't resolve.
  <span
    aria-hidden={label ? undefined : true}
    aria-label={label}
    className={composeClassName(
      'ui-illustration',
      `ui-illustration--${variant}`,
      `ui-illustration--${tone}`,
      `ui-illustration--${size}`,
      className
    )}
    role={label ? 'img' : undefined}
    {...props}
  >
    <svg aria-hidden="true" fill="none" viewBox="0 0 120 120">
      <circle className="ui-illustration__wash" cx="60" cy="60" r="48" />
      {lumenIllustrations[variant].elements.map(renderIllustrationElement)}
    </svg>
  </span>
)

type ErrorStateHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface ErrorStateProps extends Omit<ComponentPropsWithoutRef<'section'>, 'title'> {
  actions?: ReactNode
  announce?: LumenErrorStateAnnouncement
  /** Supporting sentence. A not-found state defaults to "This page does not exist or has moved."; pass "" for none. */
  description?: string
  graphic?: false | ReactNode
  headingLevel?: ErrorStateHeadingLevel
  /** Adds a link home before `actions`, for example on a not-found page. Unsafe URLs add nothing. */
  homeHref?: string
  /** Text of the home link. Defaults to "Go to the home page". */
  homeLabel?: string
  /** `not-found` supplies default copy and an icon for a missing page. */
  kind?: LumenErrorStateKind
  layout?: LumenErrorStateLayout
  reference?: string
  referenceLabel?: string
  /** The heading and accessible name. Required unless `kind` is `not-found`, which defaults to "Page not found". */
  title?: string
}

interface ErrorStateAnnouncementProps {
  'aria-live'?: 'assertive' | 'off' | 'polite'
  role?: ComponentPropsWithoutRef<'section'>['role']
}

const resolveErrorStateAnnouncement = (
  announce: LumenErrorStateAnnouncement,
  ariaLive: ErrorStateAnnouncementProps['aria-live'],
  role: ErrorStateAnnouncementProps['role']
): ErrorStateAnnouncementProps => {
  if (announce === 'assertive') {
    return { 'aria-live': ariaLive ?? 'assertive', role: role ?? 'alert' }
  }

  if (announce === 'polite') {
    return { 'aria-live': ariaLive ?? 'polite', role: role ?? 'status' }
  }

  return {
    ...(ariaLive ? { 'aria-live': ariaLive } : {}),
    ...(role ? { role } : {})
  }
}

interface ErrorStateGraphicProps {
  graphic: ErrorStateProps['graphic']
  kind: LumenErrorStateKind
  layout: LumenErrorStateLayout
}

const ErrorStateGraphic = ({ graphic, kind, layout }: ErrorStateGraphicProps) => {
  if (graphic === false) return null

  // A not-found state draws a catalog icon; the other kinds have their own illustration.
  const fallback =
    kind === 'not-found' ? (
      <span className="ui-error-state__icon" data-slot="error-state-icon">
        {renderCatalogIconSvg(FileQuestionMark)}
      </span>
    ) : (
      <Illustration size={layout === 'compact' ? 'sm' : 'md'} variant={kind} />
    )

  return (
    <div aria-hidden="true" className="ui-error-state__graphic" data-slot="error-state-graphic">
      {graphic ?? fallback}
    </div>
  )
}

interface ErrorStateContentProps {
  children: ReactNode
  description: ErrorStateProps['description']
  headingLevel: ErrorStateHeadingLevel
  reference: ErrorStateProps['reference']
  referenceLabel: string
  title: string
  titleId: string | undefined
}

const ErrorStateContent = ({
  children,
  description,
  headingLevel,
  reference,
  referenceLabel,
  title,
  titleId
}: ErrorStateContentProps) => (
  <div className="ui-error-state__content" data-slot="error-state-content">
    {createElement(
      `h${headingLevel}`,
      {
        className: 'ui-error-state__title',
        'data-slot': 'error-state-title',
        id: titleId
      },
      title
    )}
    {description && (
      <p className="ui-error-state__description" data-slot="error-state-description">
        {description}
      </p>
    )}
    {children && (
      <div className="ui-error-state__details" data-slot="error-state-details">
        {children}
      </div>
    )}
    {reference && (
      <p className="ui-error-state__reference" data-slot="error-state-reference">
        <span>{referenceLabel}:</span> <code>{reference}</code>
      </p>
    )}
  </div>
)

interface ErrorStateActionsProps {
  actions: ErrorStateProps['actions']
  home: LumenErrorStateCopy['home']
}

const ErrorStateActions = ({ actions, home }: ErrorStateActionsProps) =>
  home || actions ? (
    <div className="ui-error-state__actions" data-slot="error-state-actions">
      {home ? <ButtonLink href={home.href}>{home.label}</ButtonLink> : null}
      {actions}
    </div>
  ) : null

export const ErrorState = ({
  'aria-live': ariaLive,
  actions,
  announce,
  children,
  className,
  description,
  graphic,
  headingLevel,
  homeHref,
  homeLabel,
  id,
  kind,
  layout,
  reference,
  referenceLabel,
  role,
  title,
  ...props
}: ErrorStateProps) => {
  const copy = resolveLumenErrorStateCopy({ description, homeHref, homeLabel, kind, title })
  const resolvedAnnounce = announce ?? 'off'
  const resolvedHeadingLevel = headingLevel ?? 2
  const resolvedKind = copy.kind
  const resolvedLayout = layout ?? 'default'
  const resolvedReferenceLabel = referenceLabel ?? 'Reference'
  const titleId = id ? `${id}-title` : undefined

  const announcementProps = resolveErrorStateAnnouncement(resolvedAnnounce, ariaLive, role)

  return (
    <section
      aria-label={titleId ? undefined : copy.title}
      aria-labelledby={titleId}
      className={composeClassName(
        'ui-error-state',
        `ui-error-state--${resolvedKind}`,
        `ui-error-state--${resolvedLayout}`,
        className
      )}
      data-kind={resolvedKind}
      data-layout={resolvedLayout}
      data-ui-error-state
      id={id}
      {...announcementProps}
      {...props}
    >
      <ErrorStateGraphic graphic={graphic} kind={resolvedKind} layout={resolvedLayout} />
      <ErrorStateContent
        description={copy.description}
        headingLevel={resolvedHeadingLevel}
        reference={reference}
        referenceLabel={resolvedReferenceLabel}
        title={copy.title}
        titleId={titleId}
      >
        {children}
      </ErrorStateContent>
      <ErrorStateActions actions={actions} home={copy.home} />
    </section>
  )
}

export type KanbanBoardProps = ComponentPropsWithoutRef<'section'>
export const KanbanBoard = ({ className, tabIndex = 0, ...props }: KanbanBoardProps) => (
  // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the board keeps the orientation hint shared with the Astro Kanban markup.
  <section
    aria-orientation="horizontal"
    className={composeClassName('ui-kanban-board ui-kanban', className)}
    data-ui-kanban
    tabIndex={tabIndex}
    {...props}
  />
)

export interface KanbanColumnProps extends ComponentPropsWithoutRef<'section'> {
  value: string
}
export const KanbanColumn = ({ className, value, ...props }: KanbanColumnProps) => (
  <section className={composeClassName('ui-kanban__column', className)} data-ui-kanban-column={value} {...props} />
)

export interface ErrorSummaryProps extends ComponentPropsWithRef<'section'> {
  /** Defaults to what the last attempt of the enclosing Form or DialogForm reported. */
  errors?: LumenFormErrorInput
  heading?: ReactNode
}

export const ErrorSummary = ({
  className,
  errors,
  heading = 'There is a problem',
  id = 'ui-error-summary',
  ...props
}: ErrorSummaryProps) => {
  const form = use(FormContext)
  const normalizedErrors = normalizeLumenFormErrors(errors ?? form?.summary)

  const allErrors: { controlId?: string; label?: string; message: string; name?: string }[] = [
    ...normalizedErrors.form.map(message => ({ message })),
    ...normalizedErrors.fields
  ]

  const headingId = `${id}-heading`

  return (
    <section
      aria-labelledby={headingId}
      className={composeClassName('ui-error-summary', className)}
      data-ui-error-summary
      hidden={allErrors.length === 0}
      id={id}
      tabIndex={-1}
      {...props}
    >
      <h2 id={headingId}>{heading}</h2>
      <ul>
        {allErrors.map(error => (
          <li key={`${error.name ?? 'form'}:${error.controlId ?? ''}:${error.message}`}>
            {error.controlId ? (
              <a href={`#${error.controlId}`}>{getLumenErrorSummaryMessage(error)}</a>
            ) : (
              getLumenErrorSummaryMessage(error)
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export interface FormProps extends Omit<ComponentPropsWithRef<'form'>, 'children'>, LumenFormAppearance {
  children?: ReactNode | ((state: FormState) => ReactNode)
  enhance?: boolean
  /**
   * Errors the page already has, such as the state of a server action. They show until their value
   * changes. Pass state that keeps its identity between renders.
   */
  errors?: LumenFormErrorInput
  /** Shown as a form error when `submit` throws or rejects. Entered values stay in place. */
  failureMessage?: string | undefined
  /**
   * The text for native constraints, such as `resolveLumenValidationMessages('es')`. Without it the
   * browser's text shows, in the browser's language. A control's own `data-error-*` attribute wins.
   */
  messages?: Partial<LumenValidationMessages> | undefined
  /** Runs after a successful `submit`. Call `form.reset()` here to empty the form. */
  onSuccess?: ((form: HTMLFormElement) => void) | undefined
  status?: LumenFormStatus | undefined
  /**
   * Receives the submitted values once the form is valid. Resolve with field or form errors to show
   * them; resolve with nothing for success.
   */
  submit?: FormSubmit | undefined
  /**
   * Checks the values as a whole, such as an end date against its start date, or a schema through
   * `createLumenSchemaValidator`. Its errors show with the native ones and leave once any edit fixes
   * them. It runs on every edit and answers synchronously; return errors that need a request from
   * `submit`.
   */
  validate?: LumenFormValidator | undefined
}

/**
 * A form layout that can also run the submission. With `submit`, `errors`, `validate`, `messages` or
 * a function child it checks each control when it loses focus, shows messages on its fields and in its ErrorSummary,
 * and stays pending while the request runs. Without them it is a plain `<form>`.
 */
export const Form = (props: FormProps) => {
  const {
    'aria-busy': ariaBusy,
    children,
    className,
    enhance = false,
    errors,
    density,
    failureMessage,
    fieldVariant,
    preset,
    labelPlacement,
    messages,
    onSuccess,
    status,
    submit,
    validate,
    ...rest
  } = props

  // Presence, not value: a form whose errors start undefined must not remount when they arrive.
  const managed = ['errors', 'messages', 'submit', 'validate'].some(name => name in props)

  const appearance = resolveLumenFormAppearance({ density, fieldVariant, labelPlacement, preset })

  if (managed || typeof children === 'function') {
    return (
      <ManagedForm
        {...getLumenValidationMessageAttributes(messages)}
        {...appearance}
        {...rest}
        aria-busy={ariaBusy}
        className={className}
        errors={errors}
        failureMessage={failureMessage}
        status={status}
        submit={submit}
        validate={validate}
        onSuccess={onSuccess}
      >
        {children}
      </ManagedForm>
    )
  }

  const currentStatus = status ?? 'idle'

  return (
    <form
      aria-busy={ariaBusy ?? (currentStatus === 'submitting' ? true : undefined)}
      className={composeClassName('ui-form', className)}
      data-status={currentStatus}
      data-ui-form={enhance ? true : undefined}
      {...appearance}
      {...rest}
    >
      {children}
    </form>
  )
}

export interface HoverCardProps extends ComponentPropsWithoutRef<'aside'>, SurfaceProps, Omit<PopoverOptions, 'id'> {}

const containsHoverCardTarget = (
  root: HTMLElement | null,
  panel: HTMLElement | null,
  target: EventTarget | null
): boolean => {
  const NodeType = root?.ownerDocument.defaultView?.Node

  if (!NodeType || !(target instanceof NodeType)) return false

  return root.contains(target) || (panel?.contains(target) ?? false)
}

export const HoverCard = ({
  children,
  className,
  collisionPadding,
  defaultOpen,
  glass = false,
  offset,
  onBlur,
  onFocus,
  onMouseEnter,
  onMouseLeave,
  onOpenChange,
  open,
  placement,
  positioning,
  ...props
}: HoverCardProps) => {
  const popover = usePopover({ collisionPadding, defaultOpen, offset, onOpenChange, open, placement, positioning })
  const { rootRef, panelRef, triggerRef } = popover
  const latestCloseRef = useRef<(() => void) | undefined>(undefined)
  const closeTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | undefined>(undefined)

  const clearCloseTimer = useCallback((): void => {
    if (closeTimerRef.current !== undefined) globalThis.clearTimeout(closeTimerRef.current)

    closeTimerRef.current = undefined
  }, [])

  useLayoutEffect(() => {
    latestCloseRef.current = () => {
      popover.close()
    }
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: popover.open is a trigger; a pending close timer is cleared whenever the card opens or closes.
  useEffect(() => clearCloseTimer, [clearCloseTimer, popover.open])

  const openPreview = (): void => {
    clearCloseTimer()

    const trigger = triggerRef.current

    if (!trigger || trigger.matches(':disabled, [aria-disabled="true"]')) return

    popover.setOpen(true)
  }

  return (
    <PopoverContext value={popover}>
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: the wrapper tracks hover and focus from the trigger and panel inside; it is not itself interactive. */}
      <aside
        {...props}
        className={composeClassName('ui-hover-card', glassSurfaceClass('ui-hover-card', glass), className)}
        data-surface={resolveSurface(glass)}
        data-ui-hover-card
        onBlur={event => {
          onBlur?.(event)

          if (event.defaultPrevented) return

          if (containsHoverCardTarget(rootRef.current, panelRef.current, event.relatedTarget)) return

          clearCloseTimer()

          popover.close()
        }}
        onFocus={event => {
          onFocus?.(event)

          if (event.defaultPrevented) return

          if (!containsHoverCardTarget(rootRef.current, panelRef.current, event.relatedTarget)) openPreview()
        }}
        onMouseEnter={event => {
          onMouseEnter?.(event)

          if (!event.defaultPrevented) openPreview()
        }}
        onMouseLeave={event => {
          onMouseLeave?.(event)

          if (event.defaultPrevented) return

          if (containsHoverCardTarget(rootRef.current, panelRef.current, event.relatedTarget)) return

          const owner = event.currentTarget.ownerDocument

          clearCloseTimer()

          closeTimerRef.current = globalThis.setTimeout(() => {
            closeTimerRef.current = undefined

            if (!containsHoverCardTarget(rootRef.current, panelRef.current, owner.activeElement)) {
              latestCloseRef.current?.()
            }
          }, 150)
        }}
        ref={rootRef}
      >
        {children}
      </aside>
    </PopoverContext>
  )
}

export interface IconProps extends ComponentPropsWithoutRef<'span'>, LivingIconProps {
  decorative?: boolean
  /** Artwork to draw at once, such as `Search` from `@santi020k/lumen-core/icon-data`. Wins over `name`. */
  icon?: LumenIconData
  label?: string
  /** A Lucide icon name, or `prefix:name` for a registered pack. Catalog icons load on demand. */
  name?: LumenIconName
  size?: IconSize
}

type IconRequest = FulfilledReactPromise<LumenIconData | null> | Promise<LumenIconData | null>

// use() reads the status of a fulfilled request, so a module that has already loaded renders on the
// first pass instead of suspending, including on a server that loaded it before rendering.
const settledRequest = <Value,>(value: Value): FulfilledReactPromise<Value> =>
  Object.assign(Promise.resolve(value), { status: 'fulfilled' as const, value })

const NamedIconSvg = ({ fallback, request }: { fallback: ReactNode; request: IconRequest }) => {
  const icon = use(request)

  return icon ? renderCatalogIconSvg(icon) : fallback
}

// Core shares pending loads. Keep the request above Suspense so retries read the same promise,
// while a failed lookup lasts only for this mount or server render.
const NamedIcon = ({ children, name }: { children: ReactNode; name: string }) => {
  const loadedIcon = getLoadedLumenIcon(name)
  const request = useMemo(
    () => (loadedIcon ? settledRequest<LumenIconData | null>(loadedIcon) : loadLumenIcon(name)),
    [loadedIcon, name]
  )

  return (
    <Suspense fallback={children}>
      <NamedIconSvg fallback={children} request={request} />
    </Suspense>
  )
}

// A Living Icon draws imported layer artwork at once and loads any other layer by name, each in its
// own boundary, so one slow layer never blanks the others.
const LivingIcon = ({
  living,
  livingIcons,
  paused,
  progress,
  state,
  transition,
  ...props
}: Omit<IconProps, 'children' | 'icon' | 'name'>) => {
  const livingIcon = resolveLivingIconProps({ living, paused, progress, state, transition })

  if (!livingIcon) return null

  return (
    <IconFrame {...props} livingIcon={livingIcon}>
      {renderLivingIconLayers(livingIcon, layer => {
        const artwork = findLivingIconArtwork(livingIcons, layer.name)

        return artwork ? renderCatalogIconSvg(artwork) : <NamedIcon name={layer.name}>{null}</NamedIcon>
      })}
    </IconFrame>
  )
}

// A named icon suspends inside its own boundary while it loads, so the rest of the page renders. A
// streaming server waits for it, and hydration keeps the server's artwork until the icon loads.
export const Icon = ({ children, icon, name, ...props }: IconProps) => {
  if (props.living && props.living.length > 0) return <LivingIcon {...props} />

  return icon || !name ? (
    <IconView {...props} icon={icon}>
      {children}
    </IconView>
  ) : (
    <IconView {...props}>
      <NamedIcon name={name}>{children}</NamedIcon>
    </IconView>
  )
}

export interface PasswordFieldProps extends Omit<InputProps, 'type' | 'visualSize'> {
  error?: ReactNode
  hideLabel?: string
  hint?: ReactNode
  label?: ReactNode
  showLabel?: string
}

const getPasswordFieldDescribedBy = (
  ariaDescribedBy: string | undefined,
  hintId: string | undefined,
  errorId: string | undefined
): string | undefined => [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined

const usePasswordVisibility = (inputRef: RefObject<HTMLInputElement | null>) => {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const form = inputRef.current?.form

    if (!form) return

    const handleReset = () => {
      setVisible(false)
    }

    const hideAfterSuccess = () => {
      if (form.dataset.status === 'success') setVisible(false)
    }

    // Listening above the form runs after validation, which can still cancel the submission. An accepted
    // one hides the password, so the browser saves it as a password and not as text.
    const hideAfterSubmit = (event: Event) => {
      if (event.target === form && !event.defaultPrevented) setVisible(false)
    }

    const scope = form.getRootNode()

    form.addEventListener('reset', handleReset)

    scope.addEventListener('submit', hideAfterSubmit)

    const observer = new MutationObserver(hideAfterSuccess)

    observer.observe(form, {
      attributeFilter: ['data-status'],
      attributes: true
    })

    return () => {
      form.removeEventListener('reset', handleReset)

      scope.removeEventListener('submit', hideAfterSubmit)

      observer.disconnect()
    }
  }, [inputRef])

  const toggleVisibility = () => {
    setVisible(current => !current)

    inputRef.current?.focus({ preventScroll: true })
  }

  return { toggleVisibility, visible }
}

interface PasswordFieldControlProps {
  controlId: string
  describedBy: string | undefined
  error: ReactNode
  forwardedRef: Ref<HTMLInputElement> | undefined
  hideLabel: string
  inputProps: Omit<InputProps, 'aria-describedby' | 'className' | 'id' | 'name' | 'ref' | 'type'>
  inputRef: RefObject<HTMLInputElement | null>
  name: string | undefined
  showLabel: string
  toggleVisibility: () => void
  visible: boolean
}

const PasswordFieldControl = ({
  controlId,
  describedBy,
  error,
  forwardedRef,
  hideLabel,
  inputProps,
  inputRef,
  name,
  showLabel,
  toggleVisibility,
  visible
}: PasswordFieldControlProps) => (
  <div className="ui-password-field__control" data-ui-password-field>
    <Input
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      {...inputProps}
      aria-describedby={describedBy}
      aria-invalid={error ? true : inputProps['aria-invalid']}
      id={controlId}
      name={name}
      ref={node => {
        inputRef.current = node

        setRefValue(forwardedRef, node)
      }}
      type={visible ? 'text' : 'password'}
    />
    <Button
      aria-controls={controlId}
      aria-label={visible ? hideLabel : showLabel}
      aria-pressed={visible}
      data-ui-password-toggle
      disabled={inputProps.disabled}
      onClick={toggleVisibility}
      size="icon"
      type="button"
      variant="ghost"
    >
      <span aria-hidden="true" className="ui-password-field__icon" data-ui-password-icon="show">
        {renderIconSvg(Eye, 'ui-icon__svg lucide-eye')}
      </span>
      <span aria-hidden="true" className="ui-password-field__icon" data-ui-password-icon="hide">
        {renderIconSvg(EyeOff, 'ui-icon__svg lucide-eye-off')}
      </span>
    </Button>
  </div>
)

interface PasswordFieldMessagesProps {
  error: ReactNode
  errorId: string
  hint: ReactNode
  hintId: string | undefined
}

const PasswordFieldMessages = ({ error, errorId, hint, hintId }: PasswordFieldMessagesProps) => (
  <>
    {hint && (
      <p className="ui-field__hint" data-ui-field-hint id={hintId}>
        {hint}
      </p>
    )}
    <FieldError id={errorId} message={error} />
  </>
)

export const PasswordField = ({
  'aria-describedby': ariaDescribedby,
  className,
  error,
  hideLabel = 'Hide password',
  hint,
  id,
  label = 'Password',
  name,
  ref,
  showLabel = 'Show password',
  ...props
}: PasswordFieldProps) => {
  const generatedId = useId()
  const controlId = id ?? `ui-password-${generatedId}`
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = `${controlId}-error`

  const describedBy = getPasswordFieldDescribedBy(ariaDescribedby, hintId, error ? errorId : undefined)

  const inputRef = useRef<HTMLInputElement | null>(null)
  const { toggleVisibility, visible } = usePasswordVisibility(inputRef)

  return (
    <Field
      className={composeClassName('ui-password-field', className)}
      controlId={controlId}
      invalid={Boolean(error)}
      {...(describedBy ? { describedBy } : {})}
    >
      <Label htmlFor={controlId}>{label}</Label>
      <PasswordFieldControl
        controlId={controlId}
        describedBy={describedBy}
        error={error}
        forwardedRef={ref}
        hideLabel={hideLabel}
        inputProps={props}
        inputRef={inputRef}
        name={name}
        showLabel={showLabel}
        toggleVisibility={toggleVisibility}
        visible={visible}
      />
      <PasswordFieldMessages error={error} errorId={errorId} hint={hint} hintId={hintId} />
    </Field>
  )
}

export type InputGroupProps = ComponentPropsWithoutRef<'div'>
export const InputGroup = ({ className, ...props }: InputGroupProps) => (
  <div className={composeClassName('ui-input-group', className)} {...props} />
)

export interface InputOTPProps extends Omit<ComponentPropsWithRef<'input'>, 'className' | 'maxLength' | 'type'> {
  className?: string | undefined
  inputClassName?: string | undefined
  length?: number
  maxLength?: number
}

export const InputOTP = ({
  'aria-invalid': ariaInvalid,
  className,
  defaultValue,
  disabled = false,
  inputClassName,
  inputMode = 'numeric',
  length = 6,
  maxLength = length,
  pattern = '[0-9]*',
  ref,
  value,
  ...props
}: InputOTPProps) => {
  const otp = useInputOTP({
    defaultValue: toInputValue(defaultValue),
    disabled,
    inputMode,
    inputRef: ref,
    invalid: ariaInvalid === true || ariaInvalid === 'true',
    length,
    pattern,
    value: toInputValue(value)
  })

  return (
    <div {...otp.rootProps} className={composeClassName(otp.rootProps.className, className)}>
      <input
        {...otp.getInputProps({
          ...props,
          'aria-invalid': ariaInvalid,
          className: inputClassName,
          disabled,
          inputMode,
          maxLength,
          pattern
        })}
      />
      <div {...otp.segmentsProps}>
        {otp.segmentIndexes.map(index => (
          <button key={index} {...otp.getSegmentProps(index)} type="button">
            <span data-ui-input-otp-char>{otp.getSegmentChar(index)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export type NumberFieldProps = ComponentPropsWithRef<'input'> & {
  /** Show buttons for native number steps. Supply localized accessible names. */
  stepper?: { decrement: string; increment: string }
}
export const NumberField = ({ className, ref, type = 'number', stepper, ...props }: NumberFieldProps) => {
  const input = (
    <input className={composeClassName('ui-input ui-number-field', className)} ref={ref} type={type} {...props} />
  )
  if (!stepper || type !== 'number' || String(props.step).toLowerCase() === 'any') return input

  const stepButton = (direction: 'decrement' | 'increment') => (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={stepper[direction]}
      disabled={props.disabled === true || props.readOnly === true}
      onClick={event => {
        const field = event.currentTarget.parentElement?.querySelector('input')
        if (!field || field.readOnly || field.matches(':disabled')) return
        const previous = field.value
        if (direction === 'increment') field.stepUp()
        else field.stepDown()
        if (field.value === previous) return
        field.dispatchEvent(new Event('input', { bubbles: true }))
        field.dispatchEvent(new Event('change', { bubbles: true }))
      }}
    >
      {direction === 'increment' ? '+' : '−'}
    </Button>
  )
  return (
    <span className="ui-number-field__stepper">
      {stepButton('decrement')}
      {input}
      {stepButton('increment')}
    </span>
  )
}

export interface ItemProps extends HTMLAttributes<HTMLElement> {
  as?: 'article' | 'div' | 'li' | 'section'
  glass?: LumenGlassProp
}
export const Item = ({ as = 'div', className, glass = false, ...props }: ItemProps) =>
  createElement(as, {
    className: composeClassName('ui-item', glassClass('ui-item', glass), className),
    'data-slot': 'item',
    ...props
  })

/** @deprecated Use `BadgeProps` with `Badge`. */
export interface MarkerProps extends ComponentPropsWithoutRef<'span'> {
  variant?: MarkerVariant
}

/** @deprecated Use `Badge` with `dot`, or `StatusDot` beside plain text. */
export const Marker = ({ className, variant = 'default', ...props }: MarkerProps) => (
  <span
    className={composeClassName('ui-marker', variantClass('ui-marker', variant), className)}
    data-variant={variant}
    {...props}
  />
)

export interface MenubarProps extends ComponentPropsWithRef<'nav'>, SurfaceProps {}

export const Menubar = ({ className, glass = false, onFocus, onKeyDown, ref, ...props }: MenubarProps) => {
  const rovingProps = useRovingGroup({ onFocus, onKeyDown, ref })

  return (
    <nav
      className={composeClassName('ui-menubar', glassSurfaceClass('ui-menubar', glass), className)}
      data-surface={resolveSurface(glass)}
      data-ui-menubar
      {...props}
      {...rovingProps}
    />
  )
}

export interface MessageProps extends ComponentPropsWithoutRef<'article'> {
  from?: MessageFrom
}

export const Message = ({ className, from = 'assistant', ...props }: MessageProps) => (
  <article className={composeClassName('ui-message', `ui-message--${from}`, className)} data-from={from} {...props} />
)

export interface MessageScrollerProps extends ComponentPropsWithoutRef<'div'> {
  glass?: LumenGlassProp
  autoScroll?: boolean
  scrollThreshold?: number
}
export const MessageScroller = ({
  className,
  glass = false,
  autoScroll = false,
  scrollThreshold = 32,
  ...props
}: MessageScrollerProps) => {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current

    if (!root || !autoScroll) return

    const controller = createLumenMessageScrollerController(root, { threshold: scrollThreshold })

    return controller.destroy
  }, [autoScroll, scrollThreshold])

  return (
    <div
      ref={rootRef}
      className={composeClassName('ui-message-scroller', glassClass('ui-message-scroller', glass), className)}
      {...props}
    />
  )
}

export interface NativeSelectProps extends ComponentPropsWithRef<'select'> {
  options?: SelectOption[]
  placeholder?: string
  visualSize?: LumenControlVisualSize
}

export const NativeSelect = ({
  children,
  className,
  defaultValue,
  options = emptyOptions,
  placeholder,
  ref,
  value,
  visualSize = 'default',
  ...props
}: NativeSelectProps) => {
  const placeholderDefaultValue = placeholder && value === undefined && defaultValue === undefined ? '' : undefined

  return (
    <select
      className={composeClassName(
        'ui-select',
        visualSize === 'sm' && 'ui-select--sm',
        visualSize === 'lg' && 'ui-select--lg',
        className
      )}
      defaultValue={defaultValue ?? placeholderDefaultValue}
      ref={ref}
      value={value}
      {...props}
    >
      {placeholder && (
        <option disabled value="">
          {placeholder}
        </option>
      )}
      {children}
      {options.map(normalizeOption).map(option => (
        <option disabled={option.disabled} key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export interface PhoneInputProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  countryOptions?: readonly LumenPhoneCountry[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  errorMessage?: string
  inputProps?: Omit<ComponentPropsWithoutRef<'input'>, 'value' | 'defaultValue' | 'onChange' | 'name' | 'type'>
  inputRef?: Ref<HTMLInputElement>
  countryLabel?: string
  countryName?: string
  defaultCountryValue?: string
  defaultValue?: string
  invalidNumberMessage?: string
  locale?: LumenPhoneCountryOptions['locale']
  name?: string
  onValueChange?: (value: LumenPhoneNumber) => void
  placeholder?: string
  showValidationError?: boolean
  visualSize?: LumenControlVisualSize
  value?: LumenPhoneNumber
}

const emptyPhoneInputProps: NonNullable<PhoneInputProps['inputProps']> = {}

const phoneInputSizeModifiers = (visualSize: LumenControlVisualSize) => {
  if (visualSize === 'sm') {
    return { inputClass: 'ui-input--sm', selectClass: 'ui-select--sm' }
  }

  if (visualSize === 'lg') {
    return { inputClass: 'ui-input--lg', selectClass: 'ui-select--lg' }
  }

  return { inputClass: undefined, selectClass: undefined }
}

interface ResolvedMetadataPhoneInputProps extends PhoneInputProps {
  countryLabel: string
  countryName: string
  defaultCountryValue: string
  invalidNumberMessage: string
  name: string
  placeholder: string
  showValidationError: boolean
  visualSize: LumenControlVisualSize
}

interface MetadataPhoneInputProps extends ResolvedMetadataPhoneInputProps {
  engine: LumenPhoneEngine | null
}

const getPhoneInputOptions = (locale: LumenPhoneCountryOptions['locale']): LumenPhoneCountryOptions =>
  locale === undefined ? {} : { locale }

const getBooleanAttribute = (value: boolean): true | undefined => (value ? true : undefined)

export interface CountryFlagProps extends ComponentPropsWithoutRef<'span'> {
  regionCode: string
  decorative?: boolean
}

// Hydration starts from what the server rendered. A server only has flags it loaded before
// rendering, and the browser can't know which, so hydration renders none and fills them in after.
const isServerRender = typeof document === 'undefined'
const getNoFlagSource = (): undefined => undefined

export const CountryFlag = ({ regionCode, decorative = false, className, ...props }: CountryFlagProps) => {
  const region = regionCode.toUpperCase()
  const hasArtwork = hasLumenPhoneFlag(region)
  // Subscribing loads the flag. Until it arrives, or if it can't load, the slot stays empty rather
  // than keeping another country's flag.
  const subscribe = useCallback(
    (onLoad: () => void) => {
      let current = true

      const load = async () => {
        await loadLumenPhoneFlagSource(region)

        if (current) onLoad()
      }

      if (hasArtwork && !getLoadedLumenPhoneFlagSource(region)) load().catch(() => undefined)

      return () => {
        current = false
      }
    },
    [hasArtwork, region]
  )

  const getSource = useCallback(() => getLoadedLumenPhoneFlagSource(region) ?? undefined, [region])
  const source = useSyncExternalStore(subscribe, getSource, isServerRender ? getSource : getNoFlagSource)

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets role="img" when not decorative from a conditional role, which this rule can't resolve.
    <span
      {...props}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : (props['aria-label'] ?? regionCode.toUpperCase())}
      className={composeClassName('ui-country-flag', className)}
      data-slot="country-flag"
      role={decorative ? undefined : 'img'}
    >
      {hasArtwork ? (
        // A server that preloaded the flag renders its source before the browser has loaded it.
        <img alt="" height={18} src={source} suppressHydrationWarning width={24} />
      ) : (
        region.slice(0, 2)
      )}
    </span>
  )
}

export interface PhoneNumberProps extends ComponentPropsWithoutRef<'span'> {
  value: LumenPhoneNumber
  link?: boolean
}

export const PhoneNumber = ({ value, link = false, className, ...props }: PhoneNumberProps) => {
  const content = (
    <>
      <CountryFlag decorative regionCode={value.country.regionCode} />
      <span>{formatLumenPhoneNumber(value) || '—'}</span>
    </>
  )

  const classes = composeClassName('ui-phone-number', className)

  return link && value.isValid && value.e164 ? (
    <a {...props} className={classes} href={`tel:${value.e164}`} title={value.country.displayName}>
      {content}
    </a>
  ) : (
    <span {...props} className={classes} title={value.country.displayName}>
      {content}
    </span>
  )
}

const resolvePhoneError = (
  errorMessage: string | undefined,
  showValidationError: boolean,
  value: LumenPhoneNumber,
  invalidNumberMessage: string
): string | undefined => {
  if (errorMessage) return errorMessage

  if (showValidationError && value.nationalNumber.length > 0 && !value.isValid) return invalidNumberMessage

  return undefined
}

interface PhoneNumberInputProps {
  controlId: string
  errorId: string
  hasExplicitId: boolean
  inputClass: string | undefined
  inputProps: NonNullable<PhoneInputProps['inputProps']>
  inputRef: Ref<HTMLInputElement> | undefined
  invalid: boolean
  isDisabled: boolean
  isReadOnly: boolean
  name: string
  numberRef: RefObject<HTMLInputElement | null>
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  phoneValue: LumenPhoneNumber
  placeholder: string
  required: boolean | undefined
}

const resolvePhoneAria = (
  inputProps: NonNullable<PhoneInputProps['inputProps']>,
  invalid: boolean,
  errorId: string
) => ({
  'aria-describedby':
    [inputProps['aria-describedby'], invalid ? errorId : undefined].filter(Boolean).join(' ') || undefined,
  'aria-errormessage': invalid ? errorId : inputProps['aria-errormessage'],
  'aria-invalid': invalid ? true : inputProps['aria-invalid']
})

const PhoneNumberInput = ({
  controlId,
  errorId,
  hasExplicitId,
  inputClass,
  inputProps,
  inputRef,
  invalid,
  isDisabled,
  isReadOnly,
  name,
  numberRef,
  onChange,
  phoneValue,
  placeholder,
  required
}: PhoneNumberInputProps) => (
  <input
    {...inputProps}
    {...resolvePhoneAria(inputProps, invalid, errorId)}
    autoComplete={inputProps.autoComplete ?? 'tel-national'}
    aria-label={inputProps['aria-label'] ?? (hasExplicitId ? undefined : placeholder)}
    className={composeClassName('ui-input ui-phone-input__number', inputClass, inputProps.className)}
    disabled={isDisabled}
    id={controlId}
    inputMode="tel"
    name={name}
    onChange={onChange}
    placeholder={placeholder}
    readOnly={isReadOnly}
    ref={node => {
      numberRef.current = node

      setRefValue(inputRef, node)
    }}
    required={required ?? inputProps.required}
    type="tel"
    value={phoneValue.nationalNumber}
  />
)

const PhoneCountryValue = ({
  disabled,
  readOnly,
  form,
  name,
  value
}: {
  disabled: boolean
  readOnly: boolean
  form?: string | undefined
  name: string
  value: string
}) => (readOnly && !disabled ? <input form={form} name={name} type="hidden" value={value} /> : null)

interface OfferedPhoneValueInput {
  awaitsEngine: boolean
  countries: readonly LumenPhoneCountry[]
  defaultCountryValue: string
  initialCountry: LumenPhoneCountry
  locale: LumenPhoneCountryOptions['locale']
  resolver: ReactPhoneResolver
  sourceValue: LumenPhoneNumber
  value: LumenPhoneNumber | undefined
}

const resolveOfferedPhoneValue = ({
  awaitsEngine,
  countries,
  defaultCountryValue,
  initialCountry,
  locale,
  resolver,
  sourceValue,
  value
}: OfferedPhoneValueInput): LumenPhoneNumber => {
  if (value !== undefined) {
    return value.country.regionCode === initialCountry.regionCode && !awaitsEngine
      ? value
      : resolver.resolveOffered(initialCountry, value.nationalNumber)
  }

  const isOffered = countries.some(country => country.regionCode === sourceValue.country.regionCode)
  const keepsCountry = isOffered || countries.length === 0

  if (keepsCountry && !awaitsEngine) return sourceValue

  // The selected country left countryOptions: prefer the default country, else the first option.
  const country = keepsCountry
    ? sourceValue.country
    : resolveReactPhoneInputCountry(countries, defaultCountryValue, locale, undefined)

  return resolver.resolveOffered(country, sourceValue.nationalNumber)
}

const MetadataPhoneInput = ({
  className,
  countryOptions,
  countryLabel,
  countryName,
  disabled,
  readOnly,
  required,
  errorMessage,
  id,
  inputProps = emptyPhoneInputProps,
  inputRef,
  defaultCountryValue,
  defaultValue,
  invalidNumberMessage,
  locale,
  name,
  onValueChange,
  placeholder,
  showValidationError,
  visualSize,
  value,
  engine,
  ...props
}: MetadataPhoneInputProps) => {
  const { selectClass, inputClass } = phoneInputSizeModifiers(visualSize)
  const isDisabled = [disabled, inputProps.disabled].some(Boolean)
  const isReadOnly = [readOnly, inputProps.readOnly].some(Boolean)
  const generatedId = useId()
  const controlId = id ?? inputProps.id ?? generatedId
  const errorId = `${generatedId}-error`
  const numberRef = useRef<HTMLInputElement>(null)
  const selectRef = useRef<HTMLSelectElement>(null)
  const phoneOptions = useMemo(() => getPhoneInputOptions(locale), [locale])

  const metadataCountries = useMemo(
    () => countryOptions ?? getLumenPhoneCountries(phoneOptions),
    [countryOptions, phoneOptions]
  )

  const initialCountry = useMemo(
    () => resolveReactPhoneInputCountry(metadataCountries, defaultCountryValue, locale, value),
    [defaultCountryValue, locale, metadataCountries, value]
  )

  const resolver = useMemo(
    () => createReactPhoneResolver(engine, metadataCountries, phoneOptions),
    [engine, metadataCountries, phoneOptions]
  )

  const [internalValue, setInternalValue] = useState<LumenPhoneNumber>(() =>
    defaultValue
      ? resolver.resolveOffered(initialCountry, defaultValue)
      : { country: initialCountry, e164: null, isValid: false, nationalNumber: '' }
  )

  const [pendingEdit, setPendingEdit] = useState<LumenPhoneNumber>()
  const sourceValue = value ?? internalValue
  const awaitsEngine = resolver.canValidate && isUnresolvedReactPhoneNumber(sourceValue, pendingEdit)

  if (resolver.canValidate && pendingEdit && !awaitsEngine) setPendingEdit(undefined)

  const phoneValue = resolveOfferedPhoneValue({
    awaitsEngine,
    countries: metadataCountries,
    defaultCountryValue,
    initialCountry,
    locale,
    resolver,
    sourceValue,
    value
  })

  const notifiedChangeRef = useRef<string | undefined>(undefined)

  const resolvedOptions = metadataCountries.map(country => ({
    disabled: false,
    label: `${country.displayName} (${country.callingCode})`,
    value: country.regionCode
  }))

  const commitValue = (nextValue: LumenPhoneNumber): void => {
    if (value === undefined) setInternalValue(nextValue)
    else setPendingEdit(resolver.canValidate ? undefined : nextValue)

    onValueChange?.(nextValue)
  }

  const handleCountryChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    const selectedCountry = metadataCountries.find(
      country => country.regionCode === event.currentTarget.value || country.callingCode === event.currentTarget.value
    )

    if (selectedCountry) {
      commitValue(resolver.resolve(selectedCountry, phoneValue.nationalNumber))
    }
  }

  const handleNumberChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const input = event.currentTarget
    const native = event.nativeEvent
    const edit =
      'inputType' in native && native.inputType === 'deleteContentBackward'
        ? resolveLumenPhoneBackspace(phoneValue.nationalNumber, input.value, input.selectionStart ?? input.value.length)
        : null

    const raw = edit?.value ?? input.value
    const caret = edit?.caret ?? input.selectionStart ?? raw.length
    const next = resolver.resolveOffered(phoneValue.country, raw)
    commitValue(next)
    if (caret < raw.length) {
      const position = getLumenPhoneCaret(raw, caret, next.nationalNumber)
      // React restores the controlled value after the input event.
      queueMicrotask(() => {
        if (numberRef.current === input && input.value === next.nationalNumber && input.type === 'tel')
          input.setSelectionRange(position, position)
      })
    }
  }

  // Until the phone engine loads, a number can't be checked, so it isn't reported invalid.
  const effectiveError = resolvePhoneError(
    errorMessage,
    showValidationError && resolver.canValidate,
    phoneValue,
    invalidNumberMessage
  )
  const invalid = Boolean(effectiveError)

  useEffect(() => {
    numberRef.current?.setCustomValidity(effectiveError ?? '')
  }, [effectiveError])

  // The shown value differs from the source when countryOptions no longer offers the selected country
  // and the picker shows a fallback, or when the phone engine has just resolved what was typed before
  // it loaded. Persist it for uncontrolled usage and report it through onValueChange once per change,
  // so a controlled consumer can adopt it without the component overriding application-owned state.
  useEffect(() => {
    if (phoneValue === sourceValue) {
      notifiedChangeRef.current = undefined

      return
    }

    const changeKey = `${sourceValue.country.regionCode} ${sourceValue.nationalNumber}>${phoneValue.country.regionCode} ${phoneValue.nationalNumber}`

    if (notifiedChangeRef.current === changeKey) return

    notifiedChangeRef.current = changeKey

    // eslint-disable-next-line react-hooks/set-state-in-effect -- the change is persisted with its onValueChange notice, which must not run during render.
    if (value === undefined) setInternalValue(phoneValue)

    onValueChange?.(phoneValue)
  }, [onValueChange, phoneValue, sourceValue, value])

  // biome-ignore lint/correctness/useExhaustiveDependencies: the form prop changes which form resets the control.
  useEffect(() => {
    const form = numberRef.current?.form
    let active = true
    let resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined

    const reset = (event: Event): void => {
      globalThis.clearTimeout(resetTimer)

      resetTimer = globalThis.setTimeout(() => {
        const input = numberRef.current

        if (!active || event.defaultPrevented || !input?.isConnected) return

        if (value === undefined) {
          const country = resolveReactPhoneInputCountry(metadataCountries, defaultCountryValue, locale, undefined)

          setInternalValue(resolver.resolveOffered(country, defaultValue ?? ''))

          return
        }

        // Keep the DOM controls aligned with the application-owned value after native reset.
        const select = selectRef.current

        if (select) select.value = phoneValue.country.regionCode

        input.value = phoneValue.nationalNumber
      })
    }

    form?.addEventListener('reset', reset)

    return () => {
      active = false

      globalThis.clearTimeout(resetTimer)

      form?.removeEventListener('reset', reset)
    }
  }, [defaultCountryValue, defaultValue, inputProps.form, locale, metadataCountries, phoneValue, resolver, value])

  return (
    <>
      <div
        className={composeClassName('ui-phone-input ui-input-group', className)}
        data-disabled={getBooleanAttribute(isDisabled)}
        data-invalid={getBooleanAttribute(invalid)}
        data-phone-enhanced="true"
        data-readonly={getBooleanAttribute(isReadOnly)}
        data-size={visualSize}
        data-slot="phone-input"
        {...props}
      >
        <span className="ui-phone-input__picker" data-slot="phone-country">
          <span aria-hidden="true" className="ui-phone-input__selection">
            <CountryFlag decorative regionCode={phoneValue.country.regionCode} />
            <span>{phoneValue.country.callingCode}</span>
            <span className="ui-phone-input__chevron" />
          </span>
          <select
            aria-label={countryLabel}
            className={composeClassName('ui-select ui-phone-input__country', selectClass)}
            disabled={isDisabled || isReadOnly || metadataCountries.length === 0}
            form={inputProps.form}
            name={countryName}
            onChange={handleCountryChange}
            ref={selectRef}
            value={phoneValue.country.regionCode}
          >
            {resolvedOptions.map(option => (
              <option disabled={option.disabled} key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </span>
        <PhoneNumberInput
          controlId={controlId}
          errorId={errorId}
          hasExplicitId={[id, inputProps.id].some(Boolean)}
          inputClass={inputClass}
          inputProps={inputProps}
          inputRef={inputRef}
          invalid={invalid}
          isDisabled={isDisabled}
          isReadOnly={isReadOnly}
          name={name}
          numberRef={numberRef}
          onChange={handleNumberChange}
          phoneValue={phoneValue}
          placeholder={placeholder}
          required={required}
        />
        <PhoneCountryValue
          disabled={isDisabled}
          form={inputProps.form}
          name={countryName}
          readOnly={isReadOnly}
          value={phoneValue.country.regionCode}
        />
      </div>
      {effectiveError && (
        <span className="ui-phone-input__error" id={errorId} role="alert">
          {effectiveError}
        </span>
      )}
    </>
  )
}

// The phone engine, libphonenumber-js with its metadata, loads on demand. A server render waits for
// it, and hydration waits with it, so both render the same markup. A phone input rendered only in the
// browser works as soon as it mounts and formats and validates once the engine arrives.
//
// Once the engine loads, core returns it directly. A failed load keeps its request here, so renders
// don't start a new one each time; inputs rendered in the browser still ask again when they mount.
let phoneEngineRequest: Promise<LumenPhoneEngine | null> | undefined

const requestPhoneEngine = async (): Promise<LumenPhoneEngine | null> => {
  const engine = await loadLumenPhoneEngine()

  if (engine) phoneEngineRequest = undefined

  return engine
}

const getPhoneEngineRequest = (): FulfilledReactPromise<LumenPhoneEngine | null> | Promise<LumenPhoneEngine | null> => {
  const engine = getLoadedLumenPhoneEngine()

  if (engine) return settledRequest<LumenPhoneEngine | null>(engine)

  phoneEngineRequest ??= requestPhoneEngine()

  return phoneEngineRequest
}

const subscribePhoneEngine = (onLoad: () => void) => {
  let current = true

  const load = async () => {
    const engine = await loadLumenPhoneEngine()

    if (current && engine) onLoad()
  }

  if (!getLoadedLumenPhoneEngine()) load().catch(() => undefined)

  return () => {
    current = false
  }
}

const subscribeToNothing = () => () => undefined
const rendersInBrowser = () => false
const rendersServerMarkup = () => true

const EnginePhoneInput = (props: ResolvedMetadataPhoneInputProps) => {
  // The server snapshot is read on the server and while hydrating; later renders read the browser's.
  const matchesServerMarkup = useSyncExternalStore(subscribeToNothing, rendersInBrowser, rendersServerMarkup)
  const loadedEngine = useSyncExternalStore(subscribePhoneEngine, getLoadedLumenPhoneEngine, getLoadedLumenPhoneEngine)
  // A suspended hydration can retry with the browser snapshot. Keep reading through use() on
  // that retry, with an already fulfilled request so a client-only input never suspends.
  const request = useMemo(
    () => (matchesServerMarkup ? getPhoneEngineRequest() : settledRequest(loadedEngine)),
    [matchesServerMarkup, loadedEngine]
  )
  const engine = use(request)

  return <MetadataPhoneInput {...props} engine={engine} />
}

export const PhoneInput = (props: PhoneInputProps) => {
  const resolvedProps: ResolvedMetadataPhoneInputProps = {
    ...props,
    countryLabel: props.countryLabel ?? 'Country code',
    countryName: props.countryName ?? 'country',
    defaultCountryValue: props.defaultCountryValue ?? 'US',
    invalidNumberMessage: props.invalidNumberMessage ?? 'Enter a complete phone number.',
    name: props.name ?? 'phone',
    placeholder: props.placeholder ?? 'Phone number',
    showValidationError: props.showValidationError ?? true,
    visualSize: props.visualSize ?? 'default'
  }

  // A server that renders before the engine has loaded, without streaming, sends the unvalidated input.
  return (
    <Suspense fallback={<MetadataPhoneInput {...resolvedProps} engine={null} />}>
      <EnginePhoneInput {...resolvedProps} />
    </Suspense>
  )
}

export interface NavigationMenuProps extends ComponentPropsWithoutRef<'nav'>, SurfaceProps {
  variant?: 'default' | 'unstyled'
}

export const NavigationMenu = ({ className, glass = false, variant = 'default', ...props }: NavigationMenuProps) => (
  <nav
    className={composeClassName(
      'ui-navigation-menu',
      variant === 'unstyled' && 'ui-navigation-menu--unstyled',
      glassSurfaceClass('ui-navigation-menu', glass),
      className
    )}
    data-slot="navigation-menu"
    data-surface={resolveSurface(glass)}
    data-ui-navigation-menu
    data-variant={variant}
    {...props}
  />
)

export interface ContextNavigationProps extends ComponentPropsWithoutRef<'div'> {
  context?: ReactNode
  variant?: 'default' | 'unstyled'
}

export const ContextNavigation = ({
  children,
  className,
  context,
  variant = 'default',
  ...props
}: ContextNavigationProps) => (
  <div
    className={composeClassName(
      'ui-context-navigation',
      variant === 'unstyled' && 'ui-context-navigation--unstyled',
      className
    )}
    data-slot="context-navigation"
    data-variant={variant}
    {...props}
  >
    {context && (
      <div className="ui-context-navigation__context" data-slot="context-navigation-context">
        {context}
      </div>
    )}
    {children}
  </div>
)

export interface PaginationDataOptions {
  /** Pages pinned at each end. Defaults to 1. */
  boundaries?: number
  /** One-based current page. */
  current: number
  /** Build each page destination; unsafe results render as disabled, non-link entries. */
  href: (page: number) => string
  /** Localized names for the landmark, steps, and page links. */
  labels?: LumenPaginationLabels
  /** Pages shown on each side of the current page. Defaults to 1. */
  siblings?: number
  /** Total page count. */
  total: number
}

type PaginationSlotProps = ComponentPropsWithoutRef<'nav'> & { [Key in keyof PaginationDataOptions]?: never }

type PaginationDataProps = Omit<ComponentPropsWithoutRef<'nav'>, 'children'> &
  PaginationDataOptions & { children?: never }

/** Slot mode renders `children`; data mode (`current`, `total`, `href`) renders the page list. */
export type PaginationProps = PaginationSlotProps | PaginationDataProps

const PaginationStep = ({ step }: { step: LumenPaginationStep }) => (
  <li className="ui-pagination__item">
    {step.href === undefined ? (
      <span
        aria-disabled="true"
        className="ui-pagination__link ui-pagination__step"
        data-step={step.rel === 'prev' ? 'previous' : 'next'}
      >
        {step.label}
      </span>
    ) : (
      <a
        className="ui-pagination__link ui-pagination__step"
        data-step={step.rel === 'prev' ? 'previous' : 'next'}
        href={step.href}
        rel={step.rel}
      >
        {step.label}
      </a>
    )}
  </li>
)

export const Pagination = ({
  'aria-label': ariaLabel,
  boundaries,
  className,
  current,
  href,
  labels,
  siblings,
  total,
  ...props
}: PaginationProps) => {
  // Like the Astro and Elements adapters, data mode needs current, total, and a destination builder;
  // untyped callers that pass only some of them keep slot mode.
  const runtimeTotal: unknown = total
  const runtimeHref: unknown = href

  if (current === undefined || typeof runtimeTotal !== 'number' || typeof runtimeHref !== 'function') {
    return (
      <nav aria-label={ariaLabel ?? 'Pagination'} className={composeClassName('ui-pagination', className)} {...props} />
    )
  }

  const model = createLumenPaginationModel({
    current,
    href,
    total,
    ...(boundaries === undefined ? {} : { boundaries }),
    ...(labels === undefined ? {} : { labels }),
    ...(siblings === undefined ? {} : { siblings })
  })

  return (
    <nav
      aria-label={ariaLabel ?? model.label}
      className={composeClassName('ui-pagination', className)}
      data-ui-pagination-mode="data"
      {...props}
    >
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
      <ul className="ui-pagination__list" role="list">
        <PaginationStep step={model.previous} />
        {model.items.map(item => {
          if (item.type === 'ellipsis') {
            return (
              <li aria-hidden="true" className="ui-pagination__item" data-key={item.key} key={item.key}>
                <span className="ui-pagination__ellipsis">…</span>
              </li>
            )
          }

          return (
            <li className="ui-pagination__item" key={item.page}>
              {item.href === undefined ? (
                <span
                  aria-current={item.current ? 'page' : undefined}
                  aria-disabled={item.current ? undefined : 'true'}
                  className="ui-pagination__link"
                >
                  <span className="ui-sr-only">{item.label}</span>
                  <span aria-hidden="true">{item.page}</span>
                </span>
              ) : (
                <a
                  aria-current={item.current ? 'page' : undefined}
                  aria-label={item.label}
                  className="ui-pagination__link"
                  href={item.href}
                >
                  {item.page}
                </a>
              )}
            </li>
          )
        })}
        <PaginationStep step={model.next} />
      </ul>
    </nav>
  )
}

export type PopoverProps = ComponentPropsWithoutRef<'div'> & SurfaceProps & Omit<PopoverOptions, 'id'>

export const Popover = ({
  children,
  className,
  collisionPadding,
  defaultOpen,
  glass = false,
  offset,
  onOpenChange,
  open,
  placement,
  positioning,
  ...props
}: PopoverProps) => {
  const popover = usePopover({ collisionPadding, defaultOpen, offset, onOpenChange, open, placement, positioning })

  return (
    <PopoverContext value={popover}>
      <div
        {...popover.rootProps}
        {...props}
        className={composeClassName('ui-popover', glassSurfaceClass('ui-popover', glass), className)}
        data-surface={resolveSurface(glass)}
        data-ui-popover
      >
        {children}
      </div>
    </PopoverContext>
  )
}

export type PopoverTriggerProps = ButtonProps
export const PopoverTrigger = ({ onClick, onKeyDown, ref, ...props }: PopoverTriggerProps) => {
  const popover = requireContext(use(PopoverContext), 'PopoverTrigger')

  return (
    <Button
      {...popover.triggerProps}
      {...props}
      onClick={composeHandlers(onClick, popover.triggerProps.onClick)}
      onKeyDown={composeHandlers(onKeyDown, popover.triggerProps.onKeyDown)}
      ref={composeRefs(popover.triggerProps.ref, ref)}
      type={props.type ?? 'button'}
    />
  )
}

export type PopoverPanelProps = ComponentPropsWithoutRef<'div'>
export const PopoverPanel = ({ className, onKeyDown, ...props }: PopoverPanelProps) => {
  const popover = requireContext(use(PopoverContext), 'PopoverPanel')

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/noStaticElementInteractions: popover.panelProps supplies the panel role, which this rule can't resolve.
    <div
      {...popover.panelProps}
      {...props}
      className={composeClassName('ui-popover__panel', className)}
      onKeyDown={composeHandlers(onKeyDown, popover.panelProps.onKeyDown)}
    />
  )
}

export type RadioGroupProps = ComponentPropsWithoutRef<'fieldset'>
export const RadioGroup = ({ className, ...props }: RadioGroupProps) => (
  <fieldset className={composeClassName('ui-radio-group', className)} data-ui-radio-group {...props} />
)

/* Resizable preserves pane element tags while injecting pane sizing props and handles. */
interface ResizablePaneProps {
  className?: string | undefined
  style?: CSSProperties | undefined
}

export interface ResizableProps extends ComponentPropsWithoutRef<'div'> {
  defaultSizes?: number[] | undefined
  direction?: ResizableDirection | undefined
  maxSize?: number | number[] | undefined
  minSize?: number | number[] | undefined
  resetOnDoubleClick?: boolean | undefined
}

const renderResizablePane = (child: ReactNode, panelProps: ComponentPropsWithoutRef<'div'>) => {
  if (isValidElement<ResizablePaneProps>(child)) {
    const childProps = child.props

    return cloneElement(child, {
      ...panelProps,
      className: composeClassName(childProps.className, panelProps.className),
      style: {
        ...childProps.style,
        ...panelProps.style
      }
    })
  }

  return <div {...panelProps}>{child}</div>
}

export const Resizable = ({
  children,
  className,
  defaultSizes,
  direction = 'horizontal',
  maxSize,
  minSize,
  resetOnDoubleClick = true,
  ...props
}: ResizableProps) => {
  const panes = Children.toArray(children)

  const resizable = useResizable({
    defaultSizes,
    direction,
    maxSize,
    minSize,
    panelCount: panes.length,
    resetOnDoubleClick
  })

  return (
    <div {...props} {...resizable.rootProps} className={composeClassName(resizable.rootProps.className, className)}>
      {panes.map((child, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: panes are positional; sizes and handles are tracked by index.
        <Fragment key={index}>
          {renderResizablePane(child, resizable.getPanelProps(index))}
          {index < panes.length - 1 && <button {...resizable.getHandleProps(index)} type="button" />}
        </Fragment>
      ))}
    </div>
  )
}

export interface RichTextEditorProps extends ComponentPropsWithoutRef<'section'> {
  glass?: LumenGlassProp
}
export const RichTextEditor = ({ className, glass = false, ...props }: RichTextEditorProps) => (
  <section
    className={composeClassName('ui-rich-text-editor', glassClass('ui-rich-text-editor', glass), className)}
    data-ui-rich-text-editor
    {...props}
  />
)

export interface ScrollAreaProps extends ComponentPropsWithoutRef<'div'> {
  glass?: LumenGlassProp
}
export const ScrollArea = ({ className, glass = false, ...props }: ScrollAreaProps) => (
  <div className={composeClassName('ui-scroll-area', glassClass('ui-scroll-area', glass), className)} {...props} />
)

export interface ScheduleProps extends ComponentPropsWithoutRef<'section'> {
  glass?: LumenGlassProp
}
export const Schedule = ({ className, glass = false, ...props }: ScheduleProps) => (
  <section
    className={composeClassName('ui-schedule', glassClass('ui-schedule', glass), className)}
    data-ui-schedule
    {...props}
  />
)

export interface SelectProps
  extends Omit<
      NativeSelectProps,
      | 'defaultValue'
      | 'disabled'
      | 'id'
      | 'name'
      | 'onBlur'
      | 'onChange'
      | 'options'
      | 'placeholder'
      | 'required'
      | 'value'
    >,
    SelectOptions {
  /** Shown in the open listbox when there are no options. Localize it with the surrounding copy. */
  emptyMessage?: ReactNode
  glass?: LumenGlassProp
  inputRef?: Ref<HTMLSelectElement>
  onChange?: ComponentPropsWithoutRef<'select'>['onChange']
  visualSize?: LumenControlVisualSize
}

const getSelectSizeClass = (size: SelectProps['visualSize']) => {
  if (size === 'sm') return 'ui-select--sm'

  if (size === 'lg') return 'ui-select--lg'

  return false
}

interface SelectSourceOptions {
  /** True when the first native option already is an empty-value placeholder label option. */
  hasPlaceholderOption: boolean
  options: Option[]
}

/**
 * Declarative children describe the options only when the `options` prop is absent. A first, direct
 * empty-value option is the native placeholder label option: it replaces the generated placeholder
 * option and takes the placeholder as its label when it has no text of its own. Children render
 * before generated options, so they decide the first native option when they contain any.
 */
const useSelectSourceOptions = (
  children: ReactNode,
  options: SelectProps['options'],
  placeholder: string | undefined
): SelectSourceOptions =>
  useMemo(() => {
    const childOptions = parseSelectChildren(children)
    const source: Option[] = (options ?? childOptions).map(option =>
      typeof option === 'string' ? { label: option, value: option } : option
    )

    const hasPlaceholderOption =
      childOptions.length > 0 ? hasSelectPlaceholderLabelChild(children) : source[0]?.value === ''

    // Only the placeholder label option is relabelled; it is the first entry in either source.
    const [first] = source
    const firstFromSource = options === undefined || childOptions.length === 0

    if (hasPlaceholderOption && placeholder && first && !first.label && firstFromSource) {
      source[0] = { ...first, label: placeholder }
    }

    return { hasPlaceholderOption, options: source }
  }, [children, options, placeholder])

// Explicit names win; otherwise the trigger reuses labels associated with the native control.
const resolveSelectName = (
  label: string | undefined,
  labelledBy: string | undefined,
  inferred: string | undefined
): string | undefined => label ?? (labelledBy ? undefined : inferred)

// Children already render natively, so only the `options` prop adds generated native options.
const emptyNativeOptions: Option[] = []

const getSelectNativeOptions = (options: SelectProps['options'], resolved: Option[]): Option[] =>
  options === undefined ? emptyNativeOptions : resolved

/**
 * Keeps the native value empty while the trigger shows placeholder text, so forms never submit an
 * option the person did not choose and `required` reports a missing value.
 */
const SelectPlaceholderOption = ({
  placeholder,
  unmatched
}: {
  placeholder: string | undefined
  unmatched: boolean
}) => {
  if (placeholder) {
    return (
      <option data-ui-select-placeholder disabled value="">
        {placeholder}
      </option>
    )
  }

  return unmatched ? <option data-ui-select-placeholder disabled hidden value="" /> : null
}

const SelectEmptyOption = ({ message = 'No options available', visible }: { message?: ReactNode; visible: boolean }) =>
  visible ? (
    // biome-ignore lint/a11y/useFocusableInteractive: listbox options are reached with aria-activedescendant, so they are not focusable themselves.
    <div aria-disabled="true" className="ui-select__empty" data-ui-select-empty role="option">
      {message}
    </div>
  ) : null

export const Select = ({
  children,
  className,
  defaultValue,
  disabled = false,
  emptyMessage,
  glass = false,
  id,
  inputRef,
  name,
  onBlur,
  onChange,
  onFocus,
  onValueChange,
  options,
  placeholder,
  required = false,
  visualSize = 'default',
  value,
  ...props
}: SelectProps) => {
  const sourceOptions = useSelectSourceOptions(children, options, placeholder)

  const select = useSelect({
    onBlur,
    defaultValue,
    disabled,
    id,
    name,
    onValueChange,
    options: sourceOptions.options,
    placeholder,
    required,
    value
  })

  const sizeClass = getSelectSizeClass(visualSize)
  const accessibleName = resolveSelectName(
    props['aria-label'],
    props['aria-labelledby'],
    select.triggerProps['aria-label']
  )

  return (
    <div
      {...select.rootProps}
      className={composeClassName('ui-select-field', glassClass('ui-select-field', glass), className)}
      data-ui-glass-track={glass ? true : undefined}
    >
      <select
        {...select.nativeSelectProps}
        {...props}
        className={composeClassName('ui-select ui-select__native', sizeClass)}
        onChange={composeHandlers(onChange, select.nativeSelectProps.onChange)}
        onFocus={composeHandlers(onFocus, select.nativeSelectProps.onFocus)}
        ref={inputRef}
        value={select.selectedOption ? select.value : ''}
      >
        {!sourceOptions.hasPlaceholderOption && (
          <SelectPlaceholderOption placeholder={placeholder} unmatched={!select.selectedOption} />
        )}
        {children}
        {getSelectNativeOptions(options, select.options).map(option => (
          <option disabled={option.disabled} key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <div {...select.controlProps} className="ui-select__control">
        <button
          {...select.triggerProps}
          aria-label={accessibleName}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
          aria-invalid={props['aria-invalid']}
          aria-errormessage={props['aria-errormessage']}
          className={composeClassName('ui-select ui-select__trigger', sizeClass)}
          type={select.triggerProps.type ?? 'button'}
        >
          <span data-ui-select-value>{select.triggerText}</span>
        </button>

        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: select.listProps supplies the listbox role, which this rule can't resolve. */}
        <div
          {...select.listProps}
          aria-label={accessibleName}
          aria-labelledby={props['aria-labelledby']}
          className="ui-select__list"
        >
          <SelectEmptyOption message={emptyMessage} visible={!select.options.length} />
          {select.options.map(option => {
            const optionProps = select.getOptionProps(option)

            return (
              <button key={option.value} {...optionProps} type={optionProps.type ?? 'button'}>
                {option.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export interface ListBoxProps
  extends Omit<ComponentPropsWithRef<'select'>, 'children' | 'defaultValue' | 'onChange' | 'size' | 'value'> {
  defaultValue?: string | string[]
  emptyMessage?: ReactNode
  label?: ReactNode
  loading?: boolean
  loadingMessage?: ReactNode
  onValueChange?: (values: string[]) => void
  options?: SelectOption[]
  selectionFollowsFocus?: boolean
  value?: string | string[]
}

interface ListBoxOptionGroup {
  label?: string
  options: (Option & { index: number })[]
}

const groupListBoxOptions = (options: Option[]): ListBoxOptionGroup[] => {
  const groups: ListBoxOptionGroup[] = []

  options.forEach((option, index) => {
    const currentGroup = groups.at(-1)

    if (!currentGroup || currentGroup.label !== option.section) {
      groups.push({
        ...(option.section ? { label: option.section } : {}),
        options: [{ ...option, index }]
      })

      return
    }

    currentGroup.options.push({ ...option, index })
  })

  return groups
}

const getListBoxGroupKey = (group: ListBoxOptionGroup): string => {
  const values = group.options.map(option => option.value).join('|')

  return group.label ? `${group.label}:${values}` : values
}

const optionalTrue = (value: boolean | undefined): true | undefined => (value ? true : undefined)

const ListBoxNativeOptions = ({ groups }: { groups: ListBoxOptionGroup[] }) =>
  groups.map(group => {
    const options = group.options.map(option => (
      <option disabled={option.disabled} key={option.value} value={option.value}>
        {option.label}
      </option>
    ))

    return group.label ? (
      <optgroup key={getListBoxGroupKey(group)} label={group.label}>
        {options}
      </optgroup>
    ) : (
      <Fragment key={getListBoxGroupKey(group)}>{options}</Fragment>
    )
  })

interface ListBoxVisibleOptionsProps {
  activeIndex: number
  controlId: string
  emptyMessage: ReactNode
  groups: ListBoxOptionGroup[]
  loading: boolean
  onSelect: (index: number) => void
  selectedValues: ReadonlySet<string>
}

const ListBoxVisibleOptions = ({
  activeIndex,
  controlId,
  emptyMessage,
  groups,
  loading,
  onSelect,
  selectedValues
}: ListBoxVisibleOptionsProps) => {
  if (loading) return null

  if (!groups.length) {
    return (
      // biome-ignore lint/a11y/useFocusableInteractive: listbox options are reached with aria-activedescendant, so they are not focusable themselves.
      <div aria-disabled="true" className="ui-list-box__empty" role="option">
        {emptyMessage}
      </div>
    )
  }

  return groups.map(group => {
    const groupKey = getListBoxGroupKey(group)
    const safeGroupKey = groupKey.replaceAll(/[^a-zA-Z0-9_-]/g, '-')
    const groupLabelId = group.label ? `${controlId}-group-${safeGroupKey}` : undefined

    const options = group.options.map(option => (
      // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: listbox options are reached with aria-activedescendant; the listbox handles keyboard selection.
      <div
        aria-disabled={option.disabled ? true : undefined}
        id={`${controlId}-option-${option.index}`}
        aria-selected={selectedValues.has(option.value)}
        className={composeClassName(
          'ui-list-box__option',
          option.index === activeIndex && 'ui-list-box__option--active'
        )}
        data-active={option.index === activeIndex ? 'true' : undefined}
        data-ui-list-box-option
        data-value={option.value}
        key={option.value}
        onClick={() => {
          onSelect(option.index)
        }}
        role="option"
      >
        {option.label}
      </div>
    ))

    if (!group.label) return <Fragment key={groupKey}>{options}</Fragment>

    return (
      // biome-ignore lint/a11y/useSemanticElements: option groups inside a listbox use the ARIA group role; a fieldset is not allowed there.
      <div aria-labelledby={groupLabelId} key={groupKey} role="group">
        <div className="ui-list-box__section" id={groupLabelId}>
          {group.label}
        </div>
        {options}
      </div>
    )
  })
}

const normalizeListBoxValues = (value: unknown): string[] => {
  if (typeof value === 'string') return [value]

  return Array.isArray(value) ? value.filter((entry: unknown): entry is string => typeof entry === 'string') : []
}

const findLastEnabledOptionIndex = (options: readonly Option[]): number => {
  let lastEnabledIndex = -1

  for (const [index, option] of options.entries()) {
    if (!option.disabled) lastEnabledIndex = index
  }

  return lastEnabledIndex
}

const getListBoxSelectedValues = (
  controlledValue: string | string[] | undefined,
  internalValues: string[]
): string[] => (controlledValue === undefined ? internalValues : normalizeListBoxValues(controlledValue))

const getListBoxSelectValue = (multiple: boolean, selectedValues: string[]): string | string[] =>
  multiple ? selectedValues : (selectedValues[0] ?? '')

const ListBoxLabel = ({ controlId, label }: { controlId: string; label: ReactNode }) =>
  label ? (
    <label className="ui-label" htmlFor={controlId} id={`${controlId}-label`}>
      {label}
    </label>
  ) : null

type ListBoxAriaProps = Pick<
  ListBoxProps,
  'aria-describedby' | 'aria-errormessage' | 'aria-invalid' | 'aria-label' | 'aria-labelledby'
>

interface ListBoxListState {
  activeOptionId: string | undefined
  controlId: string
  externalLabelledBy: string | undefined
  disabled: boolean
  generatedInvalid: boolean
  label: ReactNode
  loading: boolean
  multiple: boolean
  required: boolean
}

// Labels outside the component that target the hidden select name the visible list.
const readExternalListBoxLabels = (root: HTMLElement): HTMLLabelElement[] => {
  const select = root.querySelector<HTMLSelectElement>('[data-ui-list-box-native]')

  return [...(select?.labels ?? [])].filter(label => !root.contains(label))
}

const mayHoldListBoxLabel = (node: Node, root: HTMLElement): boolean =>
  node.nodeType === 1 &&
  (node.nodeName === 'LABEL' || node.contains(root) || (node as Element).querySelector('label') !== null)

// Only label insertions, removals, `for` or `id` changes, or moving the list itself can change its labels.
const affectsListBoxLabels = (records: readonly MutationRecord[], root: HTMLElement): boolean =>
  records.some(record =>
    record.type === 'attributes'
      ? record.target.nodeName === 'LABEL'
      : [...record.addedNodes, ...record.removedNodes].some(node => mayHoldListBoxLabel(node, root))
  )

// Keeps external label ids current, generating ids only for unnamed labels and releasing them afterwards.
const observeExternalListBoxLabels = (
  root: HTMLElement,
  controlId: string,
  onChange: (ids: string | undefined) => void
): (() => void) => {
  const generated = new Map<HTMLLabelElement, string>()
  let nextIndex = 0

  const release = (label: HTMLLabelElement) => {
    if (label.id === generated.get(label)) label.removeAttribute('id')

    generated.delete(label)
  }

  const sync = () => {
    const labels = readExternalListBoxLabels(root)

    for (const label of generated.keys()) {
      if (!labels.includes(label)) release(label)
    }

    for (const label of labels) {
      if (label.id) continue

      label.id = `${controlId}-external-label-${nextIndex}`

      nextIndex += 1

      generated.set(label, label.id)
    }

    onChange(labels.length ? labels.map(label => label.id).join(' ') : undefined)
  }

  let observedDocument = root.ownerDocument
  let observer: MutationObserver | undefined

  const observeDocument = (): void => {
    observer?.disconnect()

    observedDocument = root.ownerDocument

    const view = observedDocument.defaultView

    observer = view
      ? new view.MutationObserver(records => {
          if (root.ownerDocument !== observedDocument) {
            observeDocument()

            sync()
          } else if (affectsListBoxLabels(records, root)) sync()
        })
      : undefined

    observer?.observe(observedDocument, { attributeFilter: ['for', 'id'], childList: true, subtree: true })
  }

  sync()

  observeDocument()

  return () => {
    observer?.disconnect()

    for (const label of generated.keys()) release(label)
  }
}

// Explicit aria-labelledby wins, then aria-label, then the label prop, then labels pointing at the select.
const resolveListBoxLabelledBy = (props: ListBoxAriaProps, state: ListBoxListState): string | undefined => {
  if (props['aria-labelledby'] !== undefined) return props['aria-labelledby']

  if (props['aria-label'] !== undefined) return undefined

  return state.label ? `${state.controlId}-label` : state.externalLabelledBy
}

// Consumer naming and error semantics describe the visible list, which is the control people operate.
const getListBoxListAria = (props: ListBoxAriaProps, state: ListBoxListState) => ({
  'aria-activedescendant': state.loading ? undefined : state.activeOptionId,
  'aria-busy': optionalTrue(state.loading),
  'aria-describedby': props['aria-describedby'],
  'aria-disabled': optionalTrue(state.disabled || state.loading),
  'aria-errormessage': props['aria-errormessage'],
  'aria-invalid': props['aria-invalid'] ?? (state.generatedInvalid ? true : undefined),
  'aria-label': props['aria-label'],
  'aria-labelledby': resolveListBoxLabelledBy(props, state),
  'aria-multiselectable': optionalTrue(state.multiple),
  'aria-required': optionalTrue(state.required)
})

const isEnabledListBoxOption = (options: readonly Option[], index: number): boolean => {
  const option = options[index]

  return option !== undefined && !option.disabled
}

// Options can change after render, so the active option falls back to the first selected enabled option,
// then the first enabled one, and never rests on a missing or disabled entry.
const resolveListBoxActiveIndex = (
  options: readonly Option[],
  activeIndex: number,
  selectedValues: ReadonlySet<string>
): number => {
  if (isEnabledListBoxOption(options, activeIndex)) return activeIndex

  const selectedIndex = options.findIndex(option => !option.disabled && selectedValues.has(option.value))

  return selectedIndex >= 0 ? selectedIndex : options.findIndex(option => !option.disabled)
}

const isInsideListBox = (root: HTMLElement | null, target: EventTarget | null): boolean => {
  const NodeType = root?.ownerDocument.defaultView?.Node

  return NodeType !== undefined && target instanceof NodeType && root?.contains(target) === true
}

const normalizeListBoxProps = ({
  disabled = false,
  emptyMessage = 'No options available',
  loading = false,
  loadingMessage = 'Loading options',
  multiple = false,
  options = emptyOptions,
  required = false,
  selectionFollowsFocus = false,
  ...props
}: ListBoxProps) => ({
  disabled,
  emptyMessage,
  loading,
  loadingMessage,
  multiple,
  options,
  required,
  selectionFollowsFocus,
  ...props
})

export const ListBox = (inputProps: ListBoxProps) => {
  const {
    className,
    defaultValue,
    disabled,
    emptyMessage,
    id,
    label,
    loading,
    loadingMessage,
    multiple,
    name,
    onValueChange,
    options,
    ref,
    required,
    selectionFollowsFocus,
    value,
    ...props
  } = normalizeListBoxProps(inputProps)

  const generatedId = useId()
  const controlId = id ?? `ui-list-box-${generatedId}`

  const normalizedOptions = options.map(option =>
    typeof option === 'string' ? { label: option, value: option } : option
  )

  const optionGroups = groupListBoxOptions(normalizedOptions)
  const [internalValues, setInternalValues] = useState(() => normalizeListBoxValues(defaultValue))
  const selectedValues = getListBoxSelectedValues(value, internalValues)
  const selectedSet = new Set(selectedValues)
  const firstEnabledIndex = normalizedOptions.findIndex(option => !option.disabled)
  const isEnabledOption = (index: number): boolean => isEnabledListBoxOption(normalizedOptions, index)
  // -1 means "no explicit active option"; see resolveListBoxActiveIndex.
  const [activeIndex, setActiveIndex] = useState(-1)
  const resolvedActiveIndex = resolveListBoxActiveIndex(normalizedOptions, activeIndex, selectedSet)
  const selectRef = useRef<HTMLSelectElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  // Labels that point at the select by id name the visible list, since the select is hidden.
  const [externalLabelledBy, setExternalLabelledBy] = useState<string | undefined>(undefined)

  useLayoutEffect(() => {
    const root = rootRef.current

    if (!root) return

    return observeExternalListBoxLabels(root, controlId, setExternalLabelledBy)
  }, [controlId])

  // Consumer focus callbacks describe the whole control, once per entry and exit.
  const focusWithinRef = useRef(false)
  // Only invalid state Lumen generated from native validation; consumer aria-invalid always wins.
  const [generatedInvalid, setGeneratedInvalid] = useState(false)
  const selectedKey = JSON.stringify(selectedValues)
  const typeaheadRef = useRef('')

  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const commitValues = (nextValues: string[]) => {
    if (value === undefined) {
      setInternalValues(nextValues)
    }

    onValueChange?.(nextValues)

    const select = selectRef.current

    if (!select) return

    for (const option of select.options) {
      option.selected = nextValues.includes(option.value)
    }

    select.dispatchEvent(new Event('input', { bubbles: true }))

    select.dispatchEvent(new Event('change', { bubbles: true }))
  }

  const isListBoxUnavailable = (): boolean => Boolean(disabled || loading || selectRef.current?.matches(':disabled'))

  const selectOption = (index: number) => {
    const option = normalizedOptions[index]

    if (!option || option.disabled || isListBoxUnavailable()) return

    const optionValue = option.value
    let nextValues: string[]

    if (!multiple) {
      nextValues = [optionValue]
    } else if (selectedSet.has(optionValue)) {
      nextValues = selectedValues.filter(selectedValue => selectedValue !== optionValue)
    } else {
      nextValues = [...selectedValues, optionValue]
    }

    commitValues(nextValues)
  }

  const moveActive = (direction: 1 | -1) => {
    if (!normalizedOptions.length || loading) return

    let nextIndex = Math.max(0, resolvedActiveIndex)

    for (const _option of normalizedOptions) {
      nextIndex = (nextIndex + direction + normalizedOptions.length) % normalizedOptions.length

      if (!normalizedOptions[nextIndex]?.disabled) {
        setActiveIndex(nextIndex)

        if (selectionFollowsFocus) selectOption(nextIndex)

        return
      }
    }
  }

  useEffect(
    () => () => {
      if (typeaheadTimerRef.current) clearTimeout(typeaheadTimerRef.current)
    },
    []
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: validity is checked again after the native constraints or value render.
  useEffect(() => {
    const select = selectRef.current

    if (generatedInvalid && select && (!select.willValidate || select.validity.valid)) setGeneratedInvalid(false)
  }, [disabled, generatedInvalid, loading, required, selectedKey])

  const resetSourceRef = useRef({ defaultValue, value })

  useLayoutEffect(() => {
    resetSourceRef.current = { defaultValue, value }
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: the form prop changes which form resets the control.
  useEffect(() => {
    const select = selectRef.current
    const form = select?.form

    if (!select || !form) return

    let resetTimer: ReturnType<typeof setTimeout> | undefined

    // Wait for reset listeners to run so a canceled reset keeps the current selection.
    const handleReset = (event: Event) => {
      clearTimeout(resetTimer)

      resetTimer = setTimeout(() => {
        if (event.defaultPrevented) return

        const source = resetSourceRef.current
        const defaults = normalizeListBoxValues(source.value ?? source.defaultValue)

        if (source.value === undefined) setInternalValues(defaults)

        for (const option of select.options) option.selected = defaults.includes(option.value)

        setGeneratedInvalid(false)

        setActiveIndex(-1)
      })
    }

    form.addEventListener('reset', handleReset)

    return () => {
      clearTimeout(resetTimer)

      form.removeEventListener('reset', handleReset)
    }
  }, [props.form])

  const activateIndex = (index: number) => {
    if (index < 0) return

    setActiveIndex(index)

    if (selectionFollowsFocus) selectOption(index)
  }

  const handleNavigationKey = (key: string): boolean => {
    if (key === 'ArrowDown') moveActive(1)
    else if (key === 'ArrowUp') moveActive(-1)
    else if (key === 'Home') activateIndex(firstEnabledIndex)
    else if (key === 'End') activateIndex(findLastEnabledOptionIndex(normalizedOptions))
    else if (key === 'Enter' || key === ' ') selectOption(resolvedActiveIndex)
    else return false

    return true
  }

  const handleTypeaheadKey = (event: KeyboardEvent<HTMLDivElement>): boolean => {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return false

    typeaheadRef.current += event.key.toLowerCase()

    if (typeaheadTimerRef.current) clearTimeout(typeaheadTimerRef.current)

    typeaheadTimerRef.current = setTimeout(() => {
      typeaheadRef.current = ''
    }, 700)

    const nextIndex = normalizedOptions.findIndex(
      option => !option.disabled && option.label.toLowerCase().startsWith(typeaheadRef.current)
    )

    if (nextIndex >= 0) {
      setActiveIndex(nextIndex)

      if (selectionFollowsFocus) selectOption(nextIndex)
    }

    return true
  }

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isListBoxUnavailable() || event.defaultPrevented || event.nativeEvent.isComposing) return

    if (handleNavigationKey(event.key) || handleTypeaheadKey(event)) event.preventDefault()
  }

  return (
    <div
      className={composeClassName('ui-list-box', className)}
      data-multiple={multiple ? 'true' : undefined}
      data-ui-list-box
      data-ui-owner="react"
      ref={rootRef}
    >
      <ListBoxLabel controlId={controlId} label={label} />
      <select
        {...props}
        // The visible list is the only focus stop and accessible control; the select keeps form semantics.
        aria-hidden="true"
        className="ui-list-box__native"
        data-ui-enhanced
        data-ui-list-box-native
        disabled={disabled || loading}
        id={controlId}
        multiple={multiple}
        name={name}
        onChange={() => {
          // The visible list owns selection; this controlled proxy only carries native form events.
        }}
        onBlur={event => {
          if (!focusWithinRef.current || isInsideListBox(rootRef.current, event.relatedTarget)) return

          focusWithinRef.current = false

          props.onBlur?.(event)
        }}
        onFocus={event => {
          if (!focusWithinRef.current) {
            focusWithinRef.current = true

            props.onFocus?.(event)
          }

          if (event.currentTarget.ownerDocument.activeElement === event.currentTarget) {
            listRef.current?.focus({ preventScroll: true })
          }
        }}
        onInvalid={event => {
          props.onInvalid?.(event)

          event.preventDefault()

          setGeneratedInvalid(true)

          if (isFirstInvalidLumenControl(event.currentTarget)) listRef.current?.focus()
        }}
        ref={node => {
          selectRef.current = node

          setRefValue(ref, node)
        }}
        required={required}
        tabIndex={-1}
        value={getListBoxSelectValue(multiple, selectedValues)}
      >
        {/* An empty choice keeps single selection unselected until the user picks an option. */}
        {multiple ? null : <option value="" />}
        <ListBoxNativeOptions groups={optionGroups} />
      </select>
      <div
        {...getListBoxListAria(props, {
          activeOptionId: resolvedActiveIndex >= 0 ? `${controlId}-option-${resolvedActiveIndex}` : undefined,
          controlId,
          externalLabelledBy,
          disabled,
          generatedInvalid,
          label,
          loading,
          multiple,
          required
        })}
        className="ui-list-box__list"
        data-ui-list-box-list
        onBlur={event => {
          if (isInsideListBox(rootRef.current, event.relatedTarget)) return

          selectRef.current?.dispatchEvent(
            new FocusEvent('focusout', { bubbles: true, relatedTarget: event.relatedTarget })
          )
        }}
        onFocus={event => {
          if (focusWithinRef.current) return

          selectRef.current?.dispatchEvent(
            new FocusEvent('focusin', { bubbles: true, relatedTarget: event.relatedTarget })
          )
        }}
        onKeyDown={handleListKeyDown}
        ref={listRef}
        role="listbox"
        tabIndex={disabled || loading ? undefined : 0}
      >
        <ListBoxVisibleOptions
          activeIndex={resolvedActiveIndex}
          controlId={controlId}
          emptyMessage={emptyMessage}
          groups={optionGroups}
          loading={loading}
          onSelect={index => {
            if (!isEnabledOption(index) || isListBoxUnavailable()) return

            setActiveIndex(index)

            selectOption(index)
          }}
          selectedValues={selectedSet}
        />
      </div>
      {loading ? (
        <p className="ui-list-box__status" role="status">
          {loadingMessage}
        </p>
      ) : null}
    </div>
  )
}

export interface SheetProps extends ComponentPropsWithoutRef<'dialog'>, SurfaceProps {
  /** Inline edge the sheet docks to and slides in from. `start` suits start-edge panels such as filters; RTL pages mirror both. */
  side?: 'start' | 'end'
}

export const Sheet = ({ className, glass = false, side = 'end', ...props }: SheetProps) => (
  <dialog
    className={composeClassName(
      'ui-sheet',
      side === 'start' && 'ui-sheet--start',
      glassSurfaceClass('ui-sheet', glass),
      className
    )}
    data-surface={resolveSurface(glass)}
    data-ui-sheet
    {...props}
  />
)

export {
  SearchDialog,
  type SearchDialogProps,
  SearchDialogTrigger,
  type SearchDialogTriggerProps
} from './search-dialog.js'
export { Sidebar, type SidebarProps, SidebarTrigger, type SidebarTriggerProps } from './sidebar.js'

export type SliderProps = ComponentPropsWithRef<'input'>
export const Slider = ({ className, ref, type = 'range', ...props }: SliderProps) => (
  <input className={composeClassName('ui-slider', className)} ref={ref} type={type} {...props} />
)

export interface ToastViewportProps extends ComponentPropsWithoutRef<'div'> {
  maxCount?: number
  placement?: ToastPlacement
}

export const ToastViewport = ({
  'aria-atomic': ariaAtomic = 'false',
  'aria-label': ariaLabel = 'Notifications',
  'aria-live': ariaLive = 'off',
  className,
  maxCount = 3,
  placement = 'bottom-right',
  ...props
}: ToastViewportProps) => (
  // biome-ignore lint/a11y/useSemanticElements: a named notification region; the div keeps the public HTMLDivElement prop contract.
  <div
    aria-atomic={ariaAtomic}
    aria-label={ariaLabel}
    aria-live={ariaLive}
    className={composeClassName('ui-tvp', className)}
    data-placement={placement}
    data-ui-toast-viewport
    data-ui-toast-max={maxCount}
    role="region"
    {...props}
  />
)

export type SwitchProps = Omit<ComponentPropsWithRef<'input'>, 'type'>
export const Switch = ({ className, ref, role = 'switch', ...props }: SwitchProps) => (
  <input className={composeClassName('ui-switch', className)} ref={ref} role={role} type="checkbox" {...props} />
)

/** Binds the records semantics while the wrapper is mounted; React runs the returned cleanup on detach. */
const bindRecordTableRef = (node: HTMLDivElement | null) => (node ? bindLumenRecordTable(node) : undefined)

export interface TableProps extends ComponentPropsWithoutRef<'div'> {
  stickyFirstColumn?: boolean
  /**
   * Keeps the header row visible while rows scroll inside the table; cap the height with
   * `--ui-table-max-height`. The scrolling wrapper becomes a focusable region named "Table" unless
   * you pass `role`, `tabIndex`, `aria-label` or `aria-labelledby`. Tables inside a DataTableView
   * default to `true`.
   */
  stickyHeader?: boolean
  glass?: LumenGlassProp
  /**
   * While the table is narrower than 48rem, `records` stacks rows into labelled cards and
   * `condensed` hides secondary columns. A records Table restores the table, row group, row, header
   * and cell roles the stacked display drops, and labels each body cell with its column header's
   * text after it mounts. Roles, `data-label` attributes and `.ui-table__label` children you write
   * yourself are kept. Write cells with `TableCell`, whose `record` places a cell in the card.
   * @default "scroll"
   */
  layout?: 'condensed' | 'records' | 'scroll'
  /**
   * With the `scroll` and `condensed` layouts, shows a hint while the table overflows horizontally
   * and makes the wrapper a focusable, named region. A string replaces the default label.
   */
  scrollCue?: boolean | string
}

const hasHorizontalOverflow = (viewport: HTMLElement): boolean => {
  const width = viewport.clientWidth

  return width > 0 && viewport.scrollWidth > width + 1
}

/** Shows the cue only while the viewport overflows, measured like the Astro scroll-cue controller. */
const useScrollCueVisibility = () => {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const viewport = viewportRef.current
    const view = viewport?.ownerDocument.defaultView

    if (!viewport || !view) return

    let frame: number | undefined

    const measure = () => {
      frame = undefined

      setVisible(viewport.isConnected && hasHorizontalOverflow(viewport))
    }

    const schedule = () => {
      frame ??= view.requestAnimationFrame(measure)
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined
    let content: HTMLTableElement | null = null

    // A table can grow, or be replaced, without the viewport resizing: follow the current one.
    const observeContent = () => {
      const next = viewport.querySelector('table')

      if (next !== content) {
        if (content) observer?.unobserve(content)

        if (next) observer?.observe(next)

        content = next
      }

      schedule()
    }

    const mutations = typeof MutationObserver === 'function' ? new MutationObserver(observeContent) : undefined

    observer?.observe(viewport)

    mutations?.observe(viewport, { childList: true, subtree: true })

    observeContent()

    return () => {
      observer?.disconnect()

      mutations?.disconnect()

      if (frame !== undefined) view.cancelAnimationFrame(frame)
    }
  }, [])

  return { viewportRef, visible }
}

interface TableScrollFrameProps extends ComponentPropsWithoutRef<'div'> {
  cueLabel: string
}

/** The scrolling viewport is a named region that takes keyboard focus, in the Astro attribute order. */
const tableViewportProps = (label: string | undefined, labelledBy: string | undefined) => ({
  'aria-label': label ?? (labelledBy ? undefined : 'Table'),
  'aria-labelledby': labelledBy,
  'data-scroll-cue-viewport': '',
  role: 'region',
  tabIndex: 0
})

/** The Astro Table scroll-cue markup: the cue sits before a keyboard-scrollable, named region. */
const TableScrollFrame = ({
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  cueLabel,
  ...props
}: TableScrollFrameProps) => {
  const messageId = useId()
  const { viewportRef, visible } = useScrollCueVisibility()

  return (
    <div className="ui-table-scroll" data-ui-scroll-cue="" data-ui-owner="react">
      <div className="ui-scroll-cue" data-scroll-cue-message="" data-slot="scroll-cue" hidden={!visible} id={messageId}>
        {renderCatalogIconSvg(MoveHorizontal)}
        <span>{cueLabel}</span>
      </div>
      <div
        aria-describedby={[ariaDescribedBy, visible && messageId].filter(Boolean).join(' ') || undefined}
        {...tableViewportProps(ariaLabel, ariaLabelledBy)}
        {...props}
        ref={viewportRef}
      />
    </div>
  )
}

/** Styles the native `<table>` it wraps: `caption`, `thead`, `tbody` and `tfoot` children. */
export const Table = ({
  children,
  className,
  glass = false,
  layout = 'scroll',
  scrollCue = false,
  stickyFirstColumn = false,
  stickyHeader,
  ...props
}: TableProps) => {
  const viewDefaults = use(DataTableViewTableContext)
  const sticky = (stickyHeader ?? viewDefaults?.stickyHeader) === true
  const wrapClassName = composeClassName(
    'ui-table-wrap',
    glassClass('ui-table-wrap', glass),
    layout === 'records' && 'ui-table-wrap--records',
    layout === 'condensed' && 'ui-table-wrap--condensed',
    stickyFirstColumn && 'ui-table-wrap--sticky-column',
    sticky && 'ui-table-wrap--sticky-header',
    className
  )
  // The view's defaults are this table's; a table nested in a cell starts fresh.
  const content = <DataTableViewTableContext value={undefined}>{children}</DataTableViewTableContext>

  if (scrollCue !== false && scrollCue !== '' && (layout === 'scroll' || layout === 'condensed')) {
    const cueLabel = typeof scrollCue === 'string' ? scrollCue : lumenDataTableDefaults.scrollCueLabel

    return (
      <TableScrollFrame className={wrapClassName} cueLabel={cueLabel} data-slot="table" {...props}>
        {content}
      </TableScrollFrame>
    )
  }

  return (
    <div
      className={wrapClassName}
      data-slot="table"
      ref={layout === 'records' ? bindRecordTableRef : undefined}
      {...props}
      {...(sticky ? stickyTableRegionProps(props) : undefined)}
    >
      {content}
    </div>
  )
}

export interface TabsProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue' | 'id' | 'onChange'>,
    Omit<TabsOptions, 'id'> {
  indicator?: boolean
  /** Adds the liquid indicator motion. It implies `indicator` and changes no events or semantics. */
  liquid?: boolean
  glass?: LumenGlassProp
}
export const Tabs = ({
  children,
  className,
  defaultValue,
  glass = false,
  indicator = false,
  liquid = false,
  onValueChange,
  orientation,
  value,
  ...props
}: TabsProps) => {
  const tabs = useTabs({ defaultValue, onValueChange, orientation, value })
  const isLiquid = liquid
  const showIndicator = indicator || isLiquid

  // The binder reads `data-ui-liquid` live, so only `showIndicator` starts or stops it.
  useEffect(() => {
    if (showIndicator && tabs.rootRef.current) return bindLumenTabIndicator(tabs.rootRef.current)
  }, [showIndicator, tabs.rootRef])

  return (
    <TabsContext value={tabs}>
      <div
        {...tabs.rootProps}
        {...props}
        className={composeClassName('ui-tabs', glassClass('ui-tabs', glass), className)}
        data-ui-tab-indicator={showIndicator || undefined}
        {...(isLiquid ? { 'data-ui-liquid': 'true' } : undefined)}
      >
        {children}
      </div>
    </TabsContext>
  )
}

export type TabsListProps = ComponentPropsWithoutRef<'div'>
export const TabsList = ({ ...props }: TabsListProps) => {
  const tabs = requireContext(use(TabsContext), 'TabsList')

  return <div {...tabs.listProps} {...props} />
}

export interface TabsTriggerProps extends ComponentPropsWithoutRef<'button'> {
  value: string
}
export const TabsTrigger = ({ onClick, onKeyDown, value, ...props }: TabsTriggerProps) => {
  const tabs = requireContext(use(TabsContext), 'TabsTrigger')

  return (
    <button
      {...tabs.getTriggerProps(value, props)}
      onClick={composeHandlers(onClick, tabs.getTriggerProps(value).onClick)}
      onKeyDown={composeHandlers(onKeyDown, tabs.getTriggerProps(value).onKeyDown)}
      type={props.type ?? 'button'}
    />
  )
}

export interface TabsPanelProps extends ComponentPropsWithoutRef<'div'> {
  value: string
}
export const TabsPanel = ({ value, ...props }: TabsPanelProps) => {
  const tabs = requireContext(use(TabsContext), 'TabsPanel')

  return <div {...tabs.getPanelProps(value, props)} />
}

const emptyCodeTabItems: readonly CodeTabItem[] = []

export const CodeTabs = ({
  ariaLabel = 'Code examples',
  className,
  copy = true,
  codeLabel,
  copyLabel,
  copiedLabel,
  errorLabel,
  recoveryLabel,
  initialValue,
  items = emptyCodeTabItems,
  storageKey,
  theme = 'auto',
  wrap = true,
  ...props
}: CodeTabsProps) => {
  const labels = resolveCodeLabels({ codeLabel, copyLabel, copiedLabel, errorLabel })
  const selectedValue = initialValue ?? items[0]?.value

  const [value, setValue] = useState(() => {
    let storedValue: string | null = null

    if (storageKey && typeof localStorage !== 'undefined') {
      try {
        storedValue = localStorage.getItem(storageKey)
      } catch {
        // Storage can be unavailable in privacy modes; tab selection should still work.
      }
    }

    return storedValue && items.some(item => item.value === storedValue) ? storedValue : (selectedValue ?? '')
  })

  useEffect(() => {
    const synchronize = (event: Event) => {
      const detail = (event as CustomEvent<LumenTabsChangeDetail>).detail

      if (
        storageKey &&
        detail.storageKey === storageKey &&
        detail.value &&
        items.some(item => item.value === detail.value)
      ) {
        setValue(detail.value)
      }
    }

    document.addEventListener('ui:tabs-change', synchronize)

    return () => {
      document.removeEventListener('ui:tabs-change', synchronize)
    }
  }, [items, storageKey])

  const selectValue = (nextValue: string) => {
    setValue(nextValue)

    if (storageKey) {
      try {
        localStorage.setItem(storageKey, nextValue)
      } catch {
        // Storage can be unavailable in privacy modes; tab selection should still work.
      }
    }

    document.dispatchEvent(
      new CustomEvent<LumenTabsChangeDetail>('ui:tabs-change', {
        detail: { storageKey, value: nextValue }
      })
    )
  }

  return (
    <Tabs
      className={composeClassName('ui-code-tabs', className)}
      data-slot="code-tabs"
      data-storage-key={storageKey}
      onValueChange={selectValue}
      value={value}
      {...props}
    >
      <TabsList aria-label={ariaLabel} className="ui-code-tabs__list">
        {items.map(item => (
          <TabsTrigger className="ui-code-tabs__tab" key={item.value} value={item.value}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map(item => (
        <TabsPanel className="ui-code-tabs__panel" key={item.value} value={item.value}>
          <Code
            code={item.code}
            copy={copy}
            {...(recoveryLabel === undefined ? {} : { recoveryLabel })}
            {...labels}
            {...(item.language === undefined ? {} : { language: item.language })}
            theme={theme}
            variant="block"
            wrap={wrap}
          />
        </TabsPanel>
      ))}
    </Tabs>
  )
}

export type TagGroupProps = ComponentPropsWithoutRef<'div'>
export const TagGroup = ({ className, role = 'list', ...props }: TagGroupProps) => (
  <ListMotion className={composeClassName('ui-tag-group', className)} role={role} {...props} as="div" />
)

export interface ThemeBuilderProps extends ComponentPropsWithoutRef<'section'> {
  glass?: LumenGlassProp
}
export const ThemeBuilder = ({ className, glass = false, ...props }: ThemeBuilderProps) => (
  <section
    className={composeClassName('ui-theme-builder', glassClass('ui-theme-builder', glass), className)}
    data-ui-theme-builder
    {...props}
  />
)

export type TimeFieldProps = ComponentPropsWithRef<'input'>
export const TimeField = ({ className, ref, type = 'time', ...props }: TimeFieldProps) => (
  <input className={composeClassName('ui-input ui-time-field', className)} ref={ref} type={type} {...props} />
)

export interface ToastProps extends ComponentPropsWithoutRef<'aside'>, SurfaceProps {
  /** Use off when another status region already announces the same result. */
  announce?: 'assertive' | 'off' | 'polite'
  variant?: AlertVariant
}

export const Toast = ({
  'aria-live': ariaLive,
  announce,
  className,
  glass = false,
  role,
  variant = 'default',
  ...props
}: ToastProps) => {
  const announcement = ariaLive ?? announce ?? (variant === 'destructive' ? 'assertive' : 'polite')
  let announcementRole: 'alert' | 'group' | 'status' = 'status'

  if (announcement === 'off') announcementRole = 'group'
  else if (announcement === 'assertive') announcementRole = 'alert'

  return (
    <aside
      aria-live={announcement}
      className={composeClassName(
        'ui-toast',
        variantClass('ui-toast', variant),
        glassSurfaceClass('ui-toast', glass),
        className
      )}
      data-surface={resolveSurface(glass)}
      data-ui-toast
      data-variant={variant}
      role={role ?? announcementRole}
      {...props}
    />
  )
}

export interface ToggleProps extends ComponentPropsWithoutRef<'button'> {
  controlled?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  pressed?: boolean
}

interface TogglePressedState {
  currentPressed: boolean
  isExternallyControlled: boolean
  renderedPressed: ToggleProps['aria-pressed']
}

const resolveTogglePressed = (
  pressed: boolean | undefined,
  ariaPressed: ToggleProps['aria-pressed'],
  uncontrolledPressed: boolean
): TogglePressedState => {
  if (pressed !== undefined) {
    return {
      currentPressed: pressed,
      isExternallyControlled: true,
      renderedPressed: pressed
    }
  }

  if (ariaPressed !== undefined) {
    return {
      currentPressed: ariaPressed === true || ariaPressed === 'true',
      isExternallyControlled: true,
      renderedPressed: ariaPressed
    }
  }

  return {
    currentPressed: uncontrolledPressed,
    isExternallyControlled: false,
    renderedPressed: uncontrolledPressed
  }
}

const isToggleDisabled = (
  button: HTMLButtonElement,
  disabled: boolean | undefined,
  ariaDisabled: ToggleProps['aria-disabled']
): boolean =>
  disabled === true ||
  ariaDisabled === true ||
  ariaDisabled === 'true' ||
  button.matches(':disabled, [aria-disabled="true"]')

const isToggleControlled = (button: HTMLButtonElement, controlled: boolean, isExternallyControlled: boolean): boolean =>
  isExternallyControlled || controlled || button.hasAttribute('data-ui-controlled')

export const Toggle = ({
  'aria-pressed': ariaPressed,
  className,
  controlled = false,
  defaultPressed = false,
  onClick,
  onPressedChange,
  pressed,
  type = 'button',
  ...props
}: ToggleProps) => {
  const [uncontrolledPressed, setUncontrolledPressed] = useState(defaultPressed)
  const { currentPressed, isExternallyControlled, renderedPressed } = resolveTogglePressed(
    pressed,
    ariaPressed,
    uncontrolledPressed
  )

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget

    onClick?.(event)

    if (event.defaultPrevented || isToggleDisabled(button, props.disabled, props['aria-disabled'])) return

    const nextPressed = !currentPressed
    const intent = new CustomEvent<{ pressed: boolean }>('ui:toggle-intent', {
      bubbles: true,
      cancelable: true,
      detail: { pressed: nextPressed }
    })

    button.dispatchEvent(intent)

    if (intent.defaultPrevented) return

    onPressedChange?.(nextPressed)

    if (!isToggleControlled(button, controlled, isExternallyControlled)) setUncontrolledPressed(nextPressed)
  }

  return (
    <button
      aria-pressed={renderedPressed}
      className={composeClassName('ui-toggle', className)}
      data-ui-controlled={controlled || undefined}
      data-ui-toggle
      onClick={handleClick}
      type={type}
      {...props}
    />
  )
}

export type ToggleGroupProps = ComponentPropsWithRef<'div'>
export const ToggleGroup = ({ className, onFocus, onKeyDown, ref, ...props }: ToggleGroupProps) => {
  const rovingProps = useRovingGroup({ onFocus, onKeyDown, ref })

  return (
    <div className={composeClassName('ui-toggle-group', className)} data-ui-toggle-group {...props} {...rovingProps} />
  )
}

export type TooltipProps = ComponentPropsWithoutRef<'span'> & Omit<TooltipOptions, 'id'>
export const Tooltip = ({
  children,
  className,
  defaultOpen,
  delay,
  onBlur,
  onFocus,
  onKeyDown,
  onMouseEnter,
  onMouseLeave,
  onOpenChange,
  open,
  ...props
}: TooltipProps) => {
  const tooltip = useTooltip({ defaultOpen, delay, onOpenChange, open })

  return (
    <TooltipContext value={tooltip}>
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/noStaticElementInteractions: tooltip.rootProps tracks focus and Escape from the trigger inside; the wrapper is not interactive. */}
      <span
        {...tooltip.rootProps}
        {...props}
        className={composeClassName('ui-tooltip', className)}
        onBlur={composeHandlers(onBlur, tooltip.rootProps.onBlur)}
        onFocus={composeHandlers(onFocus, tooltip.rootProps.onFocus)}
        onKeyDown={composeHandlers(onKeyDown, tooltip.rootProps.onKeyDown)}
        onMouseEnter={composeHandlers(onMouseEnter, tooltip.rootProps.onMouseEnter)}
        onMouseLeave={composeHandlers(onMouseLeave, tooltip.rootProps.onMouseLeave)}
      >
        {children}
      </span>
    </TooltipContext>
  )
}

export type TooltipContentProps = ComponentPropsWithoutRef<'span'>
export const TooltipContent = ({ ...props }: TooltipContentProps) => {
  const tooltip = requireContext(use(TooltipContext), 'TooltipContent')

  return <span {...tooltip.tooltipProps} {...props} />
}

export interface TreeProps extends ComponentPropsWithoutRef<'div'> {
  glass?: LumenGlassProp
}
export const Tree = ({ className, glass = false, role = 'tree', ...props }: TreeProps) => (
  <div className={composeClassName('ui-tree', glassClass('ui-tree', glass), className)} role={role} {...props} />
)

export interface TreeGridProps extends ComponentPropsWithoutRef<'div'> {
  glass?: LumenGlassProp
}
export const TreeGrid = ({ className, glass = false, role = 'treegrid', ...props }: TreeGridProps) => (
  <div
    className={composeClassName('ui-tree-grid', glassClass('ui-tree-grid', glass), className)}
    role={role}
    {...props}
  />
)

export { VirtualList, type VirtualListDataProps, type VirtualListProps } from './virtual-list.js'

export type BackToTopProps = ComponentPropsWithoutRef<'button'> & {
  /**
   * CSS selector focused after activation, and before a focused button hides (for example `#main`).
   * Setting it, or `revealAfter`, makes the button scroll the page to the top when activated.
   */
  focusTarget?: string
  /**
   * Scroll distance in pixels after which the button appears, fixed to the bottom end corner unless
   * your styles place it elsewhere. Omit to keep it always visible where you write it.
   */
  revealAfter?: number
}

const backToTopFocusableSelector =
  'a[href], area[href], button, input, select, textarea, iframe, summary, [contenteditable=""], [contenteditable="true"], [tabindex]'

const findBackToTopTarget = (selector: string | undefined): HTMLElement | undefined => {
  if (!selector) return undefined

  try {
    const target = document.querySelector(selector)

    return target instanceof HTMLElement ? target : undefined
  } catch {
    return undefined
  }
}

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

const normalizeRevealAfter = (value: number | undefined): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined

export const BackToTop = ({
  className,
  focusTarget,
  onClick,
  revealAfter,
  type = 'button',
  ...props
}: BackToTopProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const reveal = normalizeRevealAfter(revealAfter)
  const focus = focusTarget?.trim() ? focusTarget : undefined
  const scrolls = reveal !== undefined || focus !== undefined
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (reveal === undefined) return

    let frame: number | undefined

    const update = (): void => {
      frame = undefined

      const button = buttonRef.current
      const shouldShow = window.scrollY > reveal

      if (!shouldShow && button?.ownerDocument.activeElement === button) {
        const target = findBackToTopTarget(focus)

        // Without a focus target, keep a focused control visible until keyboard focus moves on.
        if (!target) return

        focusBackToTopTarget(target)
      }

      setVisible(shouldShow)
    }

    const schedule = (): void => {
      frame ??= window.requestAnimationFrame(update)
    }

    const button = buttonRef.current
    const listenerOptions: AddEventListenerOptions = { passive: true }

    window.addEventListener('scroll', schedule, listenerOptions)

    window.addEventListener('resize', schedule, listenerOptions)

    button?.addEventListener('blur', schedule)

    schedule()

    return () => {
      window.removeEventListener('scroll', schedule, listenerOptions)

      window.removeEventListener('resize', schedule, listenerOptions)

      button?.removeEventListener('blur', schedule)

      if (frame !== undefined) window.cancelAnimationFrame(frame)
    }
  }, [focus, reveal])

  const handleClick: NonNullable<ComponentPropsWithoutRef<'button'>['onClick']> = event => {
    onClick?.(event)

    if (!scrolls || event.defaultPrevented) return

    window.scrollTo({
      behavior:
        typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      top: 0
    })

    const target = findBackToTopTarget(focus)

    if (target) focusBackToTopTarget(target)
  }

  const hidden = reveal !== undefined && !visible
  let state: 'hidden' | 'visible' | undefined

  if (reveal !== undefined) state = hidden ? 'hidden' : 'visible'

  return (
    <button
      className={composeClassName('ui-back-to-top', className)}
      data-state={state}
      data-ui-back-to-top-reveal={reveal}
      inert={hidden || undefined}
      onClick={scrolls ? handleClick : onClick}
      ref={buttonRef}
      type={type}
      {...props}
    />
  )
}

export interface CalloutProps extends ComponentPropsWithoutRef<'aside'> {
  /** Adds an emphasized label above the content. */
  label?: string
}
export const Callout = ({ children, className, label, ...props }: CalloutProps) => (
  <aside className={composeClassName('ui-callout', className)} {...props}>
    {label ? (
      <>
        <p className="ui-callout__label">{label}</p>
        <div className="ui-callout__content">{children}</div>
      </>
    ) : (
      children
    )}
  </aside>
)

export type EyebrowProps = ComponentPropsWithoutRef<'p'>
export const Eyebrow = ({ className, ...props }: EyebrowProps) => (
  <p className={composeClassName('ui-eyebrow', className)} {...props} />
)

export interface FloatingBadgeProps extends ComponentPropsWithoutRef<'span'> {
  /** Pins the badge over a corner of its nearest positioned ancestor. Omit it to place the badge yourself. */
  placement?: 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start'
}
export const FloatingBadge = ({ className, placement, ...props }: FloatingBadgeProps) => (
  <span
    className={composeClassName('ui-floating-badge', placement && `ui-floating-badge--${placement}`, className)}
    data-placement={placement}
    {...props}
  />
)

export type FormattedDateProps = ComponentPropsWithoutRef<'time'>
export const FormattedDate = ({ className, ...props }: FormattedDateProps) => (
  <time className={composeClassName('ui-formatted-date', className)} {...props} />
)

export type ImageProps<T extends ElementType = 'img'> = {
  as?: T
  className?: string
  fit?: 'contain' | 'cover'
  invertOnDark?: boolean
  loading?: 'eager' | 'lazy'
  radius?: 'full' | 'lg' | 'md' | 'none' | 'sm'
  style?: CSSProperties
  /**
   * Names the element for shared-element view transitions. The element with the same name on the
   * next page or view morphs from this one; names must be unique on a page.
   */
  transitionName?: string
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'className' | 'fit' | 'loading' | 'radius' | 'style' | 'transitionName'>

export const Image = <T extends ElementType = 'img'>({
  as,
  className,
  fit = 'cover',
  invertOnDark = false,
  loading,
  radius = 'lg',
  style,
  transitionName,
  ...props
}: ImageProps<T>) => {
  const Component = as ?? 'img'
  const resolvedLoading = loading ?? (as ? undefined : 'lazy')
  const resolvedStyle = withLumenTransitionName(style, transitionName)

  return createElement(Component, {
    ...props,
    className: composeClassName(
      'ui-image',
      invertOnDark && 'ui-image--invert-dark',
      `ui-image--fit-${fit}`,
      `ui-image--radius-${radius}`,
      className
    ),
    ...(resolvedLoading ? { loading: resolvedLoading } : {}),
    ...(resolvedStyle ? { style: resolvedStyle } : {})
  })
}

export type PillProps = ComponentPropsWithoutRef<'span'> & {
  count?: number | string
  href?: string
  variant?: 'brand' | 'neutral' | 'outline'
}
export const Pill = ({ className, count, children, href, variant = 'neutral', ...props }: PillProps) => {
  const content = (
    <>
      {children}
      {count !== undefined && <span className="ui-pill__count">{count}</span>}
    </>
  )

  return href ? (
    <a
      className={composeClassName('ui-pill', variantClass('ui-pill', variant, 'neutral'), className)}
      data-variant={variant}
      href={href}
      {...props}
    >
      {content}
    </a>
  ) : (
    <span
      className={composeClassName('ui-pill', variantClass('ui-pill', variant, 'neutral'), className)}
      data-variant={variant}
      {...props}
    >
      {content}
    </span>
  )
}

export interface ProseProps extends ComponentPropsWithoutRef<'div'> {
  appearance?: 'default' | 'editorial'
}
export const Prose = ({ appearance = 'default', className, ...props }: ProseProps) => (
  <div
    className={composeClassName('ui-prose', appearance === 'editorial' && 'ui-prose--editorial', className)}
    data-slot="prose"
    {...props}
  />
)

export type ThemeToggleProps = ComponentPropsWithoutRef<'button'>
export const ThemeToggle = ({ className, type = 'button', ...props }: ThemeToggleProps) => (
  <button className={composeClassName('ui-theme-toggle', className)} data-slot="theme-toggle" type={type} {...props}>
    <span className="ui-sr-only">Toggle color theme</span>
    <IconView data-slot="theme-toggle-sun" className="ui-theme-toggle__sun" icon={Sun} />
    <IconView data-slot="theme-toggle-moon" className="ui-theme-toggle__moon" icon={Moon} />
  </button>
)

export interface LanguageToggleProps
  extends Omit<ComponentPropsWithoutRef<'button'>, 'defaultValue' | 'value'>,
    LanguageToggleOptions {
  variant?: 'default' | 'segmented' | undefined
  labelTemplate?: string | undefined
}

export const LanguageToggle = ({ variant, ...props }: LanguageToggleProps) => {
  const value = props.value ?? props.defaultValue
  const links = resolveLumenLanguageLinks(props.locales, value, variant)

  if (!links) return <LanguageButton {...props} />
  if (!links.length) return null

  const { current } = getLumenLocalePair(normalizeLumenLocales(props.locales), value)
  const template = props.labelTemplate ?? 'Change language from {current} to {next}'

  return (
    <span
      className={composeClassName('ui-language-toggle', props.className)}
      data-slot="language-links"
      data-variant={variant}
      id={props.id}
      title={props.title}
    >
      {links.map(link => (
        <a
          aria-current={link.current ? 'page' : undefined}
          aria-label={
            variant === 'segmented'
              ? undefined
              : (props['aria-label'] ?? formatLumenLanguageLabel(template, current, link))
          }
          href={link.href}
          hrefLang={link.value}
          key={link.value}
          lang={link.value}
        >
          {variant === 'segmented' ? link.label : (props.children ?? link.label)}
        </a>
      ))}
    </span>
  )
}

const LanguageButton = ({
  children,
  className,
  defaultValue,
  labelTemplate = 'Change language from {current} to {next}',
  locales,
  onClick,
  onValueChange,
  storageKey,
  type = 'button',
  value,
  ...props
}: LanguageToggleProps) => {
  const language = useLanguageToggle({
    defaultValue,
    locales,
    onValueChange,
    storageKey,
    value
  })

  const accessibleLabel = formatLumenLanguageLabel(labelTemplate, language.currentLocale, language.nextLocale)

  return (
    <button
      aria-label={accessibleLabel}
      className={composeClassName('ui-language-toggle', className)}
      data-ui-language-next-value={language.nextLocale.value}
      data-ui-language-toggle
      data-ui-language-value={language.value}
      onClick={event => {
        onClick?.(event)

        if (event.defaultPrevented) return

        language.selectNext()

        event.currentTarget.dispatchEvent(
          new CustomEvent('ui:language-change', {
            bubbles: true,
            detail: {
              previousValue: language.currentLocale.value,
              value: language.nextLocale.value
            }
          })
        )
      }}
      type={type}
      {...props}
    >
      {children ?? <span lang={language.nextLocale.value}>{language.nextLocale.label}</span>}
    </button>
  )
}

/** @deprecated Use `DotFieldProps` with `DotField`. */
export interface ParticlesProps extends ComponentPropsWithoutRef<'div'> {
  density?: 'low' | 'medium' | 'high'
}

interface ParticleItem {
  id: string
  style: CSSProperties
}

const particleDensityConfig = { high: 40, low: 15, medium: 25 } as const

const particleTones = ['var(--brand)', 'var(--accent)', 'var(--glow, var(--brand))']

const createParticles = (density: NonNullable<ParticlesProps['density']>): ParticleItem[] =>
  Array.from({ length: particleDensityConfig[density] }, (_, index) => {
    const size = Math.random() * 12 + 8
    const left = Math.random() * 100
    const top = Math.random() * 100

    return {
      id: `${index}-${left}-${top}`,
      style: {
        '--ui-particle-delay': `${Math.random() * 8}s`,
        '--ui-particle-duration': `${20 + Math.random() * 15}s`,
        '--ui-particle-left': `${left}%`,
        '--ui-particle-size': `${size}px`,
        '--ui-particle-tone': particleTones[Math.floor(Math.random() * particleTones.length)],
        '--ui-particle-top': `${top}%`
      } as CSSProperties
    }
  })

/** @deprecated Use `DotField`. It keeps its content readable and follows the page theme. */
export const Particles = ({ children, className, density = 'medium', ...props }: ParticlesProps) => {
  const [particles, setParticles] = useState<ParticleItem[]>([])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Particle geometry is client-only to keep SSR output stable while retaining per-load variation.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random geometry must not render during SSR or hydration.
    setParticles(createParticles(density))
  }, [density])

  return (
    <div
      aria-hidden="true"
      className={composeClassName('ui-particles', className)}
      data-ui-particles={density}
      {...props}
    >
      {children}
      {particles.map(particle => (
        <span className="ui-particles__particle" key={particle.id} style={particle.style} />
      ))}
    </div>
  )
}

type MotionAnimation = LumenRevealAnimation

type MotionDuration = LumenMotionDuration

export interface ScrollRevealProps extends ComponentPropsWithoutRef<'div'> {
  animation?: MotionAnimation
  delay?: number
  /** Travel for slide-up reveals. */
  distance?: LumenRevealDistance
  duration?: MotionDuration
  once?: boolean
  threshold?: number
}
export const ScrollReveal = ({
  animation = 'fade',
  className,
  delay = 0,
  distance = 'md',
  duration = 'slow',
  once = true,
  style,
  threshold = 0.15,
  ...props
}: ScrollRevealProps) => {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    return createLumenRevealController(root, { once, threshold }).destroy
  }, [once, threshold])

  return (
    <div
      className={composeClassName(
        'ui-scroll-reveal',
        `ui-scroll-reveal-${animation}`,
        `ui-motion-duration-${duration}`,
        `ui-reveal-distance-${distance}`,
        className
      )}
      data-ui-reveal-once={String(once)}
      data-ui-reveal-threshold={normalizeLumenRevealThreshold(threshold)}
      data-ui-scroll-reveal
      ref={rootRef}
      style={
        {
          ...style,
          '--ui-reveal-delay': `${Math.max(0, delay)}ms`
        } as CSSProperties
      }
      {...props}
    />
  )
}

export interface RevealGroupProps extends ComponentPropsWithoutRef<'div'> {
  animation?: MotionAnimation
  delay?: number
  /** Travel for slide-up reveals. */
  distance?: LumenRevealDistance
  duration?: MotionDuration
  once?: boolean
  stagger?: number
  threshold?: number
}
export const RevealGroup = ({
  animation = 'slide-up',
  className,
  delay = 0,
  distance = 'md',
  duration = 'slow',
  once = true,
  stagger = 80,
  style,
  threshold = 0.15,
  ...props
}: RevealGroupProps) => {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    for (const [index, child] of [...root.children].entries()) {
      if (child instanceof HTMLElement) {
        child.style.setProperty('--ui-reveal-index', String(index))
      }
    }

    return createLumenRevealController(root, { once, threshold }).destroy
  }, [once, threshold])

  return (
    <div
      className={composeClassName(
        'ui-reveal-group',
        `ui-reveal-group-${animation}`,
        `ui-motion-duration-${duration}`,
        `ui-reveal-distance-${distance}`,
        className
      )}
      data-ui-reveal-group
      data-ui-reveal-once={String(once)}
      data-ui-reveal-threshold={normalizeLumenRevealThreshold(threshold)}
      ref={rootRef}
      style={
        {
          ...style,
          '--ui-reveal-delay': `${Math.max(0, delay)}ms`,
          '--ui-reveal-stagger': `${Math.max(0, stagger)}ms`
        } as CSSProperties
      }
      {...props}
    />
  )
}

export interface AnimatedNumberProps extends Omit<ComponentPropsWithoutRef<'span'>, 'prefix'> {
  decimals?: number
  duration?: MotionDuration
  from?: number
  /** Groups thousands with the locale separator; turn it off for years and identifiers. */
  grouping?: boolean
  locale?: string
  prefix?: string
  suffix?: string
  value: number
  /** `count` eases up from `from`; `odometer` rolls each digit on a reel the first time it is seen. */
  variant?: LumenAnimatedNumberVariant
}

type OdometerReelStyle = CSSProperties & Record<'--ui-odometer-digit' | '--ui-odometer-index', number>

const reelStyle = (digit: number, index: number): OdometerReelStyle => ({
  '--ui-odometer-digit': digit,
  '--ui-odometer-index': index
})

/** The odometer rolls over the longer scene duration unless one is given. */
const resolveAnimatedNumberDuration = (
  duration: MotionDuration | undefined,
  variant: LumenAnimatedNumberVariant
): MotionDuration => duration ?? (variant === 'odometer' ? 'scene' : 'slow')

const animatedNumberClassName = (
  variant: LumenAnimatedNumberVariant,
  duration: MotionDuration,
  className: string | undefined
): string =>
  composeClassName(
    'ui-animated-number',
    variant === 'odometer' && 'ui-animated-number--odometer',
    `ui-motion-duration-${duration}`,
    className
  )

const OdometerOutput = ({ formatted }: { formatted: string }) => (
  <>
    {splitLumenOdometer(formatted).map((part, position) =>
      part.kind === 'text' ? (
        part.value
      ) : (
        <span
          className="ui-animated-number__digit"
          key={`digit-${String(position)}`}
          style={reelStyle(part.digit, part.index)}
        >
          <span className="ui-animated-number__placeholder">{part.digit}</span>
          <span className="ui-animated-number__reel" />
        </span>
      )
    )}
  </>
)

export const AnimatedNumber = ({
  className,
  decimals = 0,
  duration,
  from = 0,
  grouping = true,
  locale,
  prefix = '',
  suffix = '',
  value,
  variant,
  ...props
}: AnimatedNumberProps) => {
  const outputRef = useRef<HTMLSpanElement>(null)
  const safeVariant = normalizeLumenAnimatedNumberVariant(variant)
  const safeDuration = resolveAnimatedNumberDuration(duration, safeVariant)
  const safeDecimals = Math.max(0, Math.min(20, Math.floor(decimals)))

  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        maximumFractionDigits: safeDecimals,
        minimumFractionDigits: safeDecimals,
        useGrouping: grouping
      }),
    [grouping, locale, safeDecimals]
  )

  const formattedValue = `${prefix}${formatter.format(value)}${suffix}`
  const rootClassName = animatedNumberClassName(safeVariant, safeDuration, className)

  // Odometer reels roll in CSS once the shared reveal controller sees the number. React rewrites
  // the class attribute when it changes, dropping the revealed state, so rebind then.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a changed class attribute drops the revealed state, so the controller binds again.
  useEffect(() => {
    const root = outputRef.current?.parentElement

    if (!root || safeVariant !== 'odometer') return

    return createLumenRevealController(root).destroy
  }, [rootClassName, safeVariant])

  useEffect(() => {
    const output = outputRef.current

    if (!output || safeVariant === 'odometer') return

    const format = (current: number) => `${prefix}${formatter.format(current)}${suffix}`

    const root = output.parentElement

    if (root) return bindLumenNumberCount(root, output, from, value, format)
  }, [formatter, from, prefix, safeVariant, suffix, value])

  return (
    <span
      className={rootClassName}
      data-ui-animated-number
      data-variant={safeVariant === 'odometer' ? 'odometer' : undefined}
      {...props}
    >
      <span aria-hidden="true" data-ui-animated-number-output ref={outputRef}>
        {safeVariant === 'odometer' ? <OdometerOutput formatted={formattedValue} /> : formattedValue}
      </span>
      <span className="ui-sr-only">{formattedValue}</span>
    </span>
  )
}

export type StatProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T> & {
  label?: string
  value?: string
  variant?: 'accent' | 'bare' | 'default' | 'glass'
  /** Colors StatValue and StatIcon parts with an AA-contrast semantic tone. */
  tone?: LumenStatTone
}
export const Stat = <T extends ElementType = 'div'>({
  as,
  className,
  label,
  value,
  variant = 'default',
  tone = 'default',
  children,
  ...props
}: StatProps<T>) => (
  <Primitive
    {...(as ? { as } : {})}
    className={composeClassName(
      variant !== 'default' && `ui-stat--${variant}`,
      getLumenStatToneClassName(tone),
      className
    )}
    data-slot="stat"
    data-tone={tone === 'default' ? undefined : tone}
    data-variant={variant}
    {...props}
    uiClassName="ui-stat"
  >
    {label && (
      <div className="ui-stat-label" data-slot="stat-label">
        {label}
      </div>
    )}
    {value && (
      <div className="ui-stat-value" data-slot="stat-value">
        {value}
      </div>
    )}
    {children}
  </Primitive>
)

export type StatLabelProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>
export const StatLabel = <T extends ElementType = 'div'>({ as, ...props }: StatLabelProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="stat-label" {...props} uiClassName="ui-stat-label" />
)

export type StatValueProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>
export const StatValue = <T extends ElementType = 'div'>({ as, ...props }: StatValueProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="stat-value" {...props} uiClassName="ui-stat-value" />
)

export type StatDescriptionProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>
export const StatDescription = <T extends ElementType = 'div'>({ as, ...props }: StatDescriptionProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="stat-description" {...props} uiClassName="ui-stat-description" />
)

export type StatIconProps = ComponentPropsWithRef<'span'>
export const StatIcon = ({ className, ...props }: StatIconProps) => (
  <span className={composeClassName('ui-stat-icon', className)} data-slot="stat-icon" {...props} />
)

type StatTrendTone = 'danger' | 'neutral' | 'success' | 'warning'

export type StatTrendProps = ComponentPropsWithRef<'span'> & {
  tone?: StatTrendTone
}
export const StatTrend = ({ className, tone = 'neutral', ...props }: StatTrendProps) => (
  <span
    className={composeClassName('ui-stat-trend', `ui-stat-trend--${tone}`, className)}
    data-slot="stat-trend"
    data-tone={tone}
    {...props}
  />
)

/** @deprecated Use `CalloutProps` with `Callout`. */
export interface NoteProps extends ComponentPropsWithoutRef<'div'> {
  label?: string
  borderPosition?: 'left' | 'right' | 'none'
}
/** @deprecated Use `Callout`, which takes the same `label`. */
export const Note = ({ className, label, borderPosition = 'left', children, ...props }: NoteProps) => (
  <div className={composeClassName('ui-note', `ui-note--border-${borderPosition}`, className)} {...props}>
    {label && <p className="ui-note__label">{label}</p>}
    <div className="ui-note__content">{children}</div>
  </div>
)

export interface RatingProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  defaultValue?: number
  max?: number
  /** Submits the selected score under this name. */
  name?: string
  onValueChange?: (value: number) => void
  readonly?: boolean
  /** Names each star, with `{star}` and `{max}` placeholders. */
  starLabel?: string
  value?: number
}

const getRatingStars = (root: HTMLElement): HTMLButtonElement[] => [
  ...root.querySelectorAll<HTMLButtonElement>('.ui-rating__star')
]

export const Rating = ({
  className,
  defaultValue = 0,
  max = lumenRatingDefaults.max,
  name,
  onValueChange,
  readonly = false,
  starLabel,
  value,
  ...props
}: RatingProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [score, setScore, restoreScore] = useControllableState<number>({ defaultValue, onChange: onValueChange, value })
  const checkedStar = Math.floor(score)
  // Each pick gets one commit to take effect, even if a controlled parent rejects it.
  const [pick, setPick] = useState<{ star: number }>()
  const handledPick = useRef(pick)

  useLayoutEffect(() => {
    if (!pick || handledPick.current === pick) return

    handledPick.current = pick
    const input = inputRef.current

    if (pick.star !== score || !input) return

    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, [pick, score])

  // One tab stop: the selected star, or the first one while nothing is selected.
  const tabStop = Math.max(1, checkedStar)
  const stars = Array.from({ length: max }, (_, i) => i + 1)

  useEffect(() => {
    const form = rootRef.current?.closest('form')
    let resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined

    const reset = (event: Event): void => {
      globalThis.clearTimeout(resetTimer)

      resetTimer = globalThis.setTimeout(() => {
        if (!event.defaultPrevented) restoreScore(defaultValue)
      })
    }

    form?.addEventListener('reset', reset)

    return () => {
      globalThis.clearTimeout(resetTimer)

      form?.removeEventListener('reset', reset)
    }
  }, [defaultValue, restoreScore])

  const select = (star: number): void => {
    if (star === score) return

    setPick({ star })
    setScore(star)
  }

  const handleStarKeyDown = (event: KeyboardEvent<HTMLButtonElement>, star: number): void => {
    const root = rootRef.current

    if (!root || event.defaultPrevented || event.nativeEvent.isComposing) return

    if (event.altKey || event.ctrlKey || event.metaKey) return

    const next = getLumenRatingKeyStar(root, event.key, star, max)

    if (next === undefined) return

    event.preventDefault()

    select(next)

    getRatingStars(root)[next - 1]?.focus()
  }

  const rootProps = {
    className: composeClassName('ui-rating', readonly && 'ui-rating--readonly', className),
    'data-ui-owner': 'react',
    'data-ui-rating': true,
    'data-value': score,
    'data-max': max,
    'data-readonly': readonly ? 'true' : 'false'
  }

  const formInput = name && (
    <input data-ui-rating-input disabled={score <= 0} name={name} ref={inputRef} type="hidden" value={score} />
  )

  if (readonly) {
    return (
      <div
        aria-label={props['aria-labelledby'] ? undefined : `${score} out of ${max}`}
        {...rootProps}
        role="img"
        {...props}
        ref={rootRef}
      >
        {stars.map(star => (
          <button
            key={star}
            type="button"
            className="ui-rating__star"
            data-active={star <= score ? 'true' : 'false'}
            disabled
            aria-label={formatLumenRatingStarLabel(starLabel, star, max)}
          >
            <IconView icon={Star} />
          </button>
        ))}
        {formInput}
      </div>
    )
  }

  return (
    <div {...rootProps} role="radiogroup" {...props} ref={rootRef}>
      {stars.map(star => (
        // biome-ignore lint/a11y/useSemanticElements: the stars are buttons styled as a row; the group adds the arrow keys and form value of radio buttons.
        <button
          key={star}
          type="button"
          className="ui-rating__star"
          data-active={star <= score ? 'true' : 'false'}
          role="radio"
          aria-checked={star === checkedStar}
          aria-label={formatLumenRatingStarLabel(starLabel, star, max)}
          onClick={event => {
            if (!event.defaultPrevented) select(star)
          }}
          onKeyDown={event => {
            handleStarKeyDown(event, star)
          }}
          tabIndex={star === tabStop ? 0 : -1}
        >
          <IconView icon={Star} />
        </button>
      ))}
      {formInput}
    </div>
  )
}

export type TimelineProps = ComponentPropsWithoutRef<'ol'>
export const Timeline = ({ className, ...props }: TimelineProps) => (
  <ol data-slot="timeline" className={composeClassName('ui-timeline', className)} {...props} />
)

export type TimelineItemProps = ComponentPropsWithoutRef<'li'> & {
  dot?: React.ReactNode
}
export const TimelineItem = ({ className, children, dot, ...props }: TimelineItemProps) => (
  <li data-slot="timeline-item" className={composeClassName('ui-timeline-item', className)} {...props}>
    <div data-slot="timeline-item-tail" className="ui-timeline-item__tail" />
    <div data-slot="timeline-item-dot" className="ui-timeline-item__dot">
      {dot}
    </div>
    <div data-slot="timeline-item-content" className="ui-timeline-item__content">
      {children}
    </div>
  </li>
)

export type AnimatedLogoProps = ComponentPropsWithoutRef<'span'> & {
  animation?: 'reveal' | 'sequence'
}
export const AnimatedLogo = ({ animation = 'reveal', className, ...props }: AnimatedLogoProps) => (
  <span
    className={composeClassName('ui-animated-logo', className)}
    data-animation={animation}
    data-ui-animated-logo
    {...props}
  />
)

export interface GraphicProps extends ComponentPropsWithoutRef<'div'> {
  label?: string
  size?: 'lg' | 'md' | 'sm'
  tone?: 'accent' | 'brand' | 'neutral'
  variant?: 'glow' | 'grid' | 'orbit'
}

export const Graphic = ({
  children,
  className,
  label,
  size = 'md',
  tone = 'brand',
  variant = 'orbit',
  ...props
}: GraphicProps) => (
  // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets role="img" when labelled from a conditional role, which this rule can't resolve.
  <div
    aria-hidden={label ? undefined : true}
    aria-label={label}
    className={composeClassName(
      'ui-graphic',
      `ui-graphic--${variant}`,
      `ui-graphic--${tone}`,
      `ui-graphic--${size}`,
      className
    )}
    role={label ? 'img' : undefined}
    {...props}
  >
    <div className="ui-graphic__content">{children}</div>
  </div>
)

export interface BackdropProps extends ComponentPropsWithoutRef<'div'> {
  intensity?: 'medium' | 'strong' | 'subtle'
  tone?: 'accent' | 'brand' | 'neutral'
  variant?: 'aurora' | 'dots' | 'grid' | 'rays'
}

export const Backdrop = ({
  children,
  className,
  intensity = 'medium',
  tone = 'brand',
  variant = 'aurora',
  ...props
}: BackdropProps) => (
  <div
    className={composeClassName(
      'ui-backdrop',
      `ui-backdrop--${variant}`,
      `ui-backdrop--${tone}`,
      `ui-backdrop--${intensity}`,
      className
    )}
    {...props}
  >
    <div className="ui-backdrop__content">{children}</div>
  </div>
)

/** @deprecated Compose `Image` with `Badge` for the facts around it. */
export type AnimatedPortraitProps = ComponentPropsWithoutRef<'div'>
/** @deprecated Compose `Image` with `Badge` for the facts around it. */
export const AnimatedPortrait = ({ className, ...props }: AnimatedPortraitProps) => (
  <div
    className={composeClassName(
      'ui-animated-portrait relative isolate w-full animate-reveal-lcp motion-reduce:animate-none',
      className
    )}
    {...props}
  />
)

export type ButtonLinkProps = ComponentPropsWithRef<'a'> & {
  asChild?: boolean
  /** Opens the link in a new tab and adds `noreferrer noopener` to `rel`. */
  newTab?: boolean
  shape?: 'default' | 'icon'
  /** Draws a decorative trailing arrow: `arrow-up-right` with `newTab`, otherwise `arrow-right`. */
  showArrow?: boolean
  variant?: 'ghost' | 'inline' | 'outline' | 'primary' | 'secondary' | 'unstyled'
}

type ButtonLinkChildProps = ButtonChildProps & { rel?: string | undefined; target?: string | undefined }

const getButtonLinkNewTabRel = (...values: (string | undefined)[]): string => {
  const tokens = new Set(['noreferrer', 'noopener'])

  for (const rel of values) {
    for (const token of rel?.split(/\s+/) ?? []) {
      if (token) tokens.add(token)
    }
  }

  return [...tokens].join(' ')
}

const ButtonLinkArrow = ({ newTab }: { newTab: boolean }) => (
  <Icon
    className="size-4 shrink-0 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none"
    decorative
    icon={newTab ? ArrowUpRight : ArrowRight}
  />
)

const getButtonLinkVariantClass = (variant: NonNullable<ButtonLinkProps['variant']>): string => {
  if (variant === 'unstyled') return 'ui-button-link--unstyled'

  if (variant === 'inline') return 'ui-button ui-button--inline'

  return `ui-button ui-button--${variant} rounded-[var(--ui-button-link-radius,9999px)] border`
}

export const ButtonLink = ({
  asChild = false,
  children,
  className,
  newTab = false,
  ref,
  rel,
  shape = 'default',
  showArrow = false,
  target,
  variant: variantProp = 'primary',
  ...props
}: ButtonLinkProps) => {
  // Untyped callers can pass a Button-only variant such as `destructive`; render the default style instead.
  const variant = normalizeLumenButtonLinkVariant(variantProp)
  const variantClass = getButtonLinkVariantClass(variant)

  const shapeClass = shape === 'icon' && variant !== 'inline' ? 'ui-button-link--icon' : undefined

  const buttonLinkClassName = composeClassName(
    'ui-button-link',
    variant !== 'unstyled' &&
      'group inline-flex cursor-pointer items-center justify-center gap-2 text-sm font-semibold tracking-[0.01em]',
    variantClass,
    shapeClass,
    className
  )

  if (asChild) {
    const child = children

    if (!isValidElement<ButtonLinkChildProps>(child)) {
      throw new Error('ButtonLink with asChild requires exactly one valid React element child.')
    }

    const ChildComponent = child.type

    const linkProps = newTab
      ? { rel: getButtonLinkNewTabRel(child.props.rel, rel), target: '_blank' }
      : { rel: rel ?? child.props.rel, target: target ?? child.props.target }

    return (
      <ChildComponent
        {...child.props}
        {...props}
        {...linkProps}
        className={composeClassName(buttonLinkClassName, child.props.className)}
        data-slot="button-link"
        ref={ref as Ref<HTMLElement>}
      >
        {showArrow ? (
          <>
            {child.props.children}
            <ButtonLinkArrow newTab={newTab} />
          </>
        ) : (
          child.props.children
        )}
      </ChildComponent>
    )
  }

  return (
    <a
      className={buttonLinkClassName}
      data-slot="button-link"
      ref={ref}
      {...props}
      rel={newTab ? getButtonLinkNewTabRel(rel) : rel}
      target={newTab ? '_blank' : target}
    >
      {children}
      {showArrow ? <ButtonLinkArrow newTab={newTab} /> : null}
    </a>
  )
}

export type CoverImageProps = ComponentPropsWithoutRef<'div'> & {
  hover?: boolean
  showBottomGradient?: boolean
}
export const CoverImage = ({
  className,
  hover = false,
  showBottomGradient = false,
  children,
  ...props
}: CoverImageProps) => (
  <div
    className={composeClassName(
      'ui-cover-image relative overflow-hidden bg-surface-muted',
      hover && 'ui-cover-image--hover',
      className
    )}
    {...props}
  >
    {children}
    {showBottomGradient && <div aria-hidden="true" className="ui-cover-image__bottom-gradient" />}
  </div>
)

export type GradientDividerProps = ComponentPropsWithoutRef<'div'>
export const GradientDivider = ({ className, ...props }: GradientDividerProps) => (
  <div
    aria-hidden="true"
    className={composeClassName('ui-gradient-divider pointer-events-none flex justify-center', className)}
    {...props}
  >
    <div
      className="
        via-brand/40 h-px w-full max-w-5xl bg-linear-to-r from-transparent
        to-transparent
      "
    />
  </div>
)

export type StepItem = string | { description?: string; title: string }
export interface StepperProps extends ComponentPropsWithoutRef<'ol'> {
  currentStep?: number
  orientation?: Orientation
  steps?: StepItem[]
}

const emptySteps: StepItem[] = []
const normalizeStep = (step: StepItem) => (typeof step === 'string' ? { description: undefined, title: step } : step)

export const Stepper = ({
  children,
  className,
  currentStep = 0,
  orientation = 'horizontal',
  steps = emptySteps,
  ...props
}: StepperProps) => (
  <ol
    className={composeClassName('ui-stepper', orientation === 'vertical' && 'ui-stepper--vertical', className)}
    data-orientation={orientation}
    {...props}
  >
    {steps.map(normalizeStep).map((step, index) => {
      let state: 'complete' | 'current' | 'upcoming' = 'upcoming'

      if (index < currentStep) {
        state = 'complete'
      } else if (index === currentStep) {
        state = 'current'
      }

      return (
        <li
          aria-current={state === 'current' ? 'step' : undefined}
          className="ui-stepper__step"
          data-state={state}
          key={step.title}
        >
          <span className="ui-stepper__marker">{index + 1}</span>
          <span className="ui-stepper__content">
            <span className="ui-stepper__title">{step.title}</span>
            {step.description && <span className="ui-stepper__description">{step.description}</span>}
          </span>
        </li>
      )
    })}
    {children}
  </ol>
)

export interface FileUploadProps
  extends Omit<ComponentPropsWithRef<'input'>, 'type' | 'size' | 'value' | 'defaultValue'> {
  hint?: ReactNode
  inputClassName?: string
  label?: ReactNode
  /** Announced when a drop includes files that `accept` excludes. */
  rejectedFilesLabel?: string
  selectedFilesLabel?: string
}
export const FileUpload = ({
  children,
  className,
  hint,
  id,
  inputClassName,
  label = 'Choose a file or drag it here',
  rejectedFilesLabel = 'Files of other types were not added',
  selectedFilesLabel = '{count} files selected',
  onChange,
  ref,
  ...props
}: FileUploadProps) => {
  const generatedId = useId()
  const inputId = id ?? `ui-file-upload-${generatedId.replaceAll(':', '')}`
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [rejected, setRejected] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: the form prop changes which form resets the control.
  useEffect(() => {
    const owner = inputRef.current?.ownerDocument
    let active = true

    const reset = (event: Event): void => {
      if (event.target !== inputRef.current?.form) return

      queueMicrotask(() => {
        if (!active || event.defaultPrevented) return

        setSelectedFiles([])

        setRejected(false)
      })
    }

    owner?.addEventListener('reset', reset)

    return () => {
      active = false

      owner?.removeEventListener('reset', reset)
    }
  }, [props.form])

  const selectedFileText =
    selectedFiles.length > 1
      ? selectedFilesLabel.replaceAll('{count}', String(selectedFiles.length))
      : (selectedFiles[0] ?? '')

  const selectionState = selectedFiles.length > 0 ? 'selected' : 'idle'

  const isBlocked = (event: DragEvent<HTMLLabelElement>): boolean =>
    !inputRef.current || blockLumenDisabledFileDrag(inputRef.current, event.nativeEvent)

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: dropping files is a pointer shortcut; the file input inside is the keyboard path.
    <label
      className={composeClassName('ui-file-upload', className)}
      data-state={dragging ? 'drag-over' : selectionState}
      data-ui-file-upload
      htmlFor={inputId}
      onDragLeave={event => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return

        setDragging(false)
      }}
      onDragOver={event => {
        if (isBlocked(event)) return

        event.preventDefault()

        setDragging(true)
      }}
      onDrop={event => {
        setDragging(false)

        if (event.defaultPrevented || !inputRef.current || isBlocked(event)) return

        event.preventDefault()

        setRejected(dropLumenFiles(inputRef.current, event.dataTransfer.files).rejected)
      }}
    >
      <input
        className={composeClassName('ui-file-upload__input', inputClassName)}
        data-ui-file-upload-input
        id={inputId}
        onChange={event => {
          setSelectedFiles([...(event.currentTarget.files ?? [])].map(file => file.name))

          setRejected(false)

          onChange?.(event)
        }}
        ref={element => {
          inputRef.current = element

          if (typeof ref === 'function') return ref(element)

          if (ref) ref.current = element
        }}
        type="file"
        {...props}
        defaultValue={undefined}
        value={undefined}
      />
      {renderIconSvg(Upload, 'ui-icon__svg lucide-upload ui-file-upload__icon')}
      <span className="ui-file-upload__prompt">{children ?? label}</span>
      {hint && <span className="ui-file-upload__hint">{hint}</span>}
      <span aria-live="polite" className="ui-file-upload__files" data-ui-file-upload-files>
        {[selectedFileText, rejected && rejectedFilesLabel].filter(Boolean).join('. ')}
      </span>
    </label>
  )
}

export type { TourStep } from './tour-helpers.js'

export interface TourProps extends Omit<ComponentPropsWithoutRef<'div'>, 'hidden'> {
  closeLabel?: string
  defaultOpen?: boolean
  defaultStep?: number
  label?: string
  nextLabel?: string
  onOpenChange?: (open: boolean) => void
  onStepChange?: (step: number) => void
  open?: boolean
  prevLabel?: string
  step?: number
  steps?: TourStep[]
}

const emptyTourSteps: TourStep[] = []

const advanceTourStep = (
  activeStep: number,
  stepCount: number,
  setTourStep: (next: number) => void,
  closeTour: () => void
): void => {
  if (activeStep < stepCount - 1) setTourStep(activeStep + 1)
  else closeTour()
}

const useTourOpenState = (open: boolean | undefined, defaultOpen: boolean | undefined) => {
  const [localOpen, setLocalOpen] = useState(defaultOpen === true)

  return { isOpen: open ?? localOpen, setLocalOpen }
}

export const Tour = ({
  children,
  className,
  closeLabel = 'Done',
  defaultOpen,
  defaultStep = 0,
  id,
  label = 'Guided tour',
  nextLabel = 'Next',
  onClick,
  onOpenChange,
  onStepChange,
  open,
  prevLabel,
  step,
  steps = emptyTourSteps,
  ...props
}: TourProps) => {
  const { isOpen, setLocalOpen } = useTourOpenState(open, defaultOpen)
  const [localStep, setLocalStep] = useState(() => clampTourStep(defaultStep, steps.length))
  const activeStep = clampTourStep(step ?? localStep, steps.length)
  const activeTarget = steps[activeStep]?.target
  const rootRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(false)
  const previousFocusRef = useRef<Element | null>(null)

  const setTourOpen = useCallback(
    (nextOpen: boolean): void => {
      if (open === undefined) setLocalOpen(nextOpen)

      onOpenChange?.(nextOpen)
    },
    [onOpenChange, open, setLocalOpen]
  )

  const setTourStep = useCallback(
    (nextStep: number): void => {
      const clamped = clampTourStep(nextStep, steps.length)

      if (step === undefined) setLocalStep(clamped)

      onStepChange?.(clamped)
    },
    [onStepChange, step, steps.length]
  )

  const closeTour = useCallback((): void => {
    setTourOpen(false)
  }, [setTourOpen])

  const openFromTrigger = useCallback((): void => {
    if (activeStep !== 0) setTourStep(0)

    if (!isOpen) setTourOpen(true)
  }, [activeStep, isOpen, setTourOpen, setTourStep])

  useTourEscapeListener(rootRef, isOpen, closeTour)

  useTourOpenerListener(rootRef, id, openFromTrigger)

  // biome-ignore lint/correctness/useExhaustiveDependencies: the step is positioned again when its target or the step count changes.
  useEffect(() => {
    const root = rootRef.current
    const popover = popoverRef.current

    if (!root || !popover) return

    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false

        const restore = previousFocusRef.current

        previousFocusRef.current = null

        restoreTourFocus(root, restore)
      }

      return
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true

      previousFocusRef.current = getTourActiveElement(root)
    }

    positionAndFocusTourStep(root, popover, activeStep)
  }, [activeStep, activeTarget, isOpen, steps.length])

  const handleRootClick = (event: ReactMouseEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented) return

    const target = event.target
    const htmlElement = event.currentTarget.ownerDocument.defaultView?.HTMLElement

    if (!htmlElement || !(target instanceof htmlElement)) return

    if (target.closest('[data-ui-tour-next]')) {
      advanceTourStep(activeStep, steps.length, setTourStep, closeTour)
    } else if (target.closest('[data-ui-tour-prev]')) {
      if (activeStep > 0) setTourStep(activeStep - 1)
    } else if (target.closest('[data-ui-tour-close]') || target.hasAttribute('data-ui-tour-backdrop')) {
      closeTour()
    }
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the root delegates clicks from its native step buttons and backdrop; keyboard users activate those buttons directly.
    <div
      className={composeClassName('ui-tour', className)}
      data-ui-bound="true"
      data-ui-owner="react"
      data-ui-tour
      id={id}
      onClick={composeHandlers(onClick, handleRootClick)}
      ref={rootRef}
      {...props}
      hidden={!isOpen}
    >
      <div aria-hidden="true" className="ui-tour__backdrop" data-ui-tour-backdrop />
      <div
        aria-label={label}
        aria-modal="false"
        className="ui-tour__popover"
        data-ui-tour-popover
        ref={popoverRef}
        role="dialog"
        tabIndex={-1}
      >
        {resolveTourStepEntries(steps).map(({ key, step: stepItem }, index) => (
          <div
            className="ui-tour__step"
            data-target={stepItem.target}
            data-ui-tour-step
            hidden={index !== activeStep}
            key={key}
          >
            {stepItem.title && <p className="ui-tour__title">{stepItem.title}</p>}
            <p className="ui-tour__content">{stepItem.content}</p>
            <div className="ui-tour__actions">
              {index > 0 && prevLabel && (
                <button className="ui-button ui-button--ghost ui-button--sm" data-ui-tour-prev type="button">
                  {prevLabel}
                </button>
              )}
              <button className="ui-button ui-button--ghost ui-button--sm" data-ui-tour-close type="button">
                {closeLabel}
              </button>
              {index < steps.length - 1 && (
                <button className="ui-button ui-button--default ui-button--sm" data-ui-tour-next type="button">
                  {nextLabel}
                </button>
              )}
            </div>
          </div>
        ))}
        {children}
      </div>
    </div>
  )
}

export interface SegmentedProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  defaultValue?: string
  name?: string
  onValueChange?: (value: string) => void
  options?: SelectOption[]
  visualSize?: LumenControlVisualSize
  value?: string
}
export const Segmented = ({
  children,
  className,
  defaultValue,
  name = 'segmented',
  onValueChange,
  options = emptyOptions,
  visualSize = 'default',
  value,
  ...props
}: SegmentedProps) => (
  // biome-ignore lint/a11y/useSemanticElements: a fieldset adds default border, padding and min-width that the segmented control styles don't reset.
  <div
    className={composeClassName(
      'ui-segmented',
      visualSize === 'sm' && 'ui-segmented--sm',
      visualSize === 'lg' && 'ui-segmented--lg',
      className
    )}
    role="group"
    {...props}
  >
    {options.map(normalizeOption).map(option => (
      <label className="ui-segmented__option" key={option.value}>
        <input
          checked={value === undefined ? undefined : value === option.value}
          defaultChecked={value === undefined ? defaultValue === option.value : undefined}
          className="ui-segmented__input"
          disabled={option.disabled}
          name={name}
          type="radio"
          value={option.value}
          onChange={() => onValueChange?.(option.value)}
        />
        <span className="ui-segmented__label">{option.label}</span>
      </label>
    ))}
    {children}
  </div>
)

export interface ToolbarProps extends ComponentPropsWithRef<'div'> {
  orientation?: Orientation
}
export const Toolbar = ({
  'aria-label': ariaLabel = 'Toolbar',
  className,
  onFocus,
  onKeyDown,
  orientation = 'horizontal',
  ref,
  ...props
}: ToolbarProps) => {
  const rovingProps = useRovingGroup({ onFocus, onKeyDown, ref })

  return (
    <div
      aria-label={ariaLabel}
      aria-orientation={orientation}
      className={composeClassName('ui-toolbar', orientation === 'vertical' && 'ui-toolbar--vertical', className)}
      data-orientation={orientation}
      data-ui-toolbar
      role="toolbar"
      {...props}
      {...rovingProps}
    />
  )
}

export interface DescriptionsItem {
  label: ReactNode
  value: ReactNode
}
export interface DescriptionsProps extends ComponentPropsWithoutRef<'dl'> {
  columns?: number
  items?: DescriptionsItem[]
}

const emptyDescriptionsItems: DescriptionsItem[] = []

export const Descriptions = ({
  children,
  className,
  columns = 1,
  items = emptyDescriptionsItems,
  style,
  ...props
}: DescriptionsProps) => (
  <dl
    className={composeClassName('ui-descriptions', className)}
    data-columns={columns}
    style={{ ['--ui-descriptions-columns' as string]: columns, ...style }}
    {...props}
  >
    {items.map((item, index) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: description rows are static and order-stable.
      <div className="ui-descriptions__item" key={index}>
        <dt className="ui-descriptions__term">{item.label}</dt>
        <dd className="ui-descriptions__detail">{item.value}</dd>
      </div>
    ))}
    {children}
  </dl>
)

export interface PopconfirmProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onCancel' | 'title'> {
  cancelLabel?: string
  confirmLabel?: string
  defaultOpen?: boolean
  disabled?: boolean
  onCancel?: (event: ReactMouseEvent<HTMLButtonElement>) => void
  onConfirm?: (event: ReactMouseEvent<HTMLButtonElement>) => void
  onOpenChange?: (open: boolean) => void
  open?: boolean
  title?: ReactNode
}

const isPopconfirmTriggerDisabled = (trigger: HTMLElement): boolean =>
  trigger.matches(':disabled, [aria-disabled="true"]')

// Like React, skip null, undefined and booleans and flatten arrays; also unwrap fragments.
const popconfirmTriggerItems = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap(child =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? popconfirmTriggerItems(child.props.children)
      : [child]
  )

const isPopconfirmTextChild = (child: ReactNode): child is bigint | number | string =>
  typeof child === 'bigint' || typeof child === 'number' || typeof child === 'string'

const popconfirmTriggerChild = (children: ReactNode): ReactNode => {
  const items = popconfirmTriggerItems(children)

  // Interpolated text such as `Delete {name}` arrives as several text children: join it into one label.
  if (items.length > 0 && items.every(isPopconfirmTextChild)) return items.join('')

  // Same-line JSX such as `<Popconfirm> <Button /> </Popconfirm>` adds whitespace text around the element.
  const elements = items.filter(item => typeof item !== 'string' || item.trim() !== '')

  if (elements.length !== 1)
    throw new TypeError(
      'Popconfirm accepts one trigger element, or text and number children only. Wrap other content in one element.'
    )

  return elements[0]
}

const restorePopconfirmFocus = (panel: HTMLElement | null, trigger: HTMLElement | null, hadFocus: boolean): void => {
  if (!panel) return

  const activeElement = panel.ownerDocument.activeElement
  const focusWasHidden = activeElement === panel.ownerDocument.body && hadFocus

  if (focusWasHidden || (activeElement && panel.contains(activeElement))) trigger?.focus({ preventScroll: true })
}

const isPopconfirmSlottedTrigger = (child: ReactNode): boolean => {
  if (!isValidElement<{ href?: string }>(child)) return false

  return (
    typeof child.type !== 'string' || child.type === 'button' || (child.type === 'a' && child.props.href !== undefined)
  )
}

export const Popconfirm = ({
  cancelLabel = 'Cancel',
  children,
  className,
  confirmLabel = 'Confirm',
  defaultOpen,
  disabled = false,
  onCancel,
  onConfirm,
  onOpenChange,
  open,
  title = 'Are you sure?',
  ...props
}: PopconfirmProps) => {
  const triggerChild = popconfirmTriggerChild(children)
  const popover = usePopover({ defaultOpen, onOpenChange, open })
  const titleId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const panelHadFocusRef = useRef(false)
  const wasOpenRef = useRef(false)
  const { panelRef, triggerRef } = popover

  useEffect(() => {
    if (popover.open === wasOpenRef.current) return

    wasOpenRef.current = popover.open

    if (popover.open) cancelRef.current?.focus({ preventScroll: true })
    else {
      restorePopconfirmFocus(panelRef.current, triggerRef.current, panelHadFocusRef.current)

      panelHadFocusRef.current = false
    }
  }, [panelRef, popover.open, triggerRef])

  const complete =
    (handler: PopconfirmProps['onConfirm']) =>
    (event: ReactMouseEvent<HTMLButtonElement>): void => {
      handler?.(event)

      if (!event.defaultPrevented) popover.close()
    }

  return (
    <div
      {...popover.rootProps}
      {...props}
      className={composeClassName('ui-popover ui-popconfirm', className)}
      data-surface="default"
      data-ui-popconfirm
      data-ui-popover
    >
      <span className="ui-popconfirm__trigger">
        <Button
          {...popover.triggerProps}
          aria-haspopup="dialog"
          asChild={isPopconfirmSlottedTrigger(triggerChild)}
          disabled={disabled}
          onClick={event => {
            if (!isPopconfirmTriggerDisabled(event.currentTarget)) popover.triggerProps.onClick?.(event)
          }}
          onKeyDown={event => {
            if (!isPopconfirmTriggerDisabled(event.currentTarget)) popover.triggerProps.onKeyDown?.(event)
          }}
        >
          {triggerChild}
        </Button>
      </span>
      <div
        {...popover.panelProps}
        aria-labelledby={titleId}
        className="ui-popover__panel ui-popconfirm__panel"
        onBlurCapture={event => {
          if (
            event.relatedTarget instanceof HTMLElement &&
            event.relatedTarget !== event.currentTarget.ownerDocument.body &&
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            panelHadFocusRef.current = false
          }
        }}
        onFocusCapture={() => {
          panelHadFocusRef.current = true
        }}
        role="dialog"
      >
        <p className="ui-popconfirm__message" id={titleId}>
          {title}
        </p>
        <div className="ui-popconfirm__actions">
          <Button
            data-ui-popconfirm-cancel
            onClick={complete(onCancel)}
            ref={cancelRef}
            size="sm"
            type="button"
            variant="ghost"
          >
            {cancelLabel}
          </Button>
          <Button
            data-ui-popconfirm-confirm
            onClick={complete(onConfirm)}
            size="sm"
            type="button"
            variant="destructive"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

export interface TransferItem {
  disabled?: boolean
  key: string
  label: ReactNode
}
export interface TransferProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  defaultValue?: readonly string[]
  disabled?: boolean
  /** Message shown in a list with no items. Defaults to `No items`. */
  emptyLabel?: ReactNode
  items?: TransferItem[]
  name?: string
  onValueChange?: (value: string[]) => void
  sourceTitle?: string
  targetItems?: TransferItem[]
  targetTitle?: string
  value?: readonly string[]
}

const emptyTransferItems: TransferItem[] = []

const uniqueTransferItems = (items: readonly TransferItem[]): TransferItem[] => {
  const seen = new Set<string>()

  return items.filter(item => {
    if (seen.has(item.key)) return false

    seen.add(item.key)

    return true
  })
}

const transferTargetKeys = (keys: readonly string[], items: readonly TransferItem[]): string[] => {
  const available = new Set(items.map(item => item.key))

  return [...new Set(keys)].filter(key => available.has(key))
}

interface TransferListProps {
  checked: ReadonlySet<string>
  disabled: boolean
  emptyLabel: ReactNode
  items: TransferItem[]
  onToggle: (key: string, checked: boolean) => void
  side: 'source' | 'target'
  title: string
  titleId: string
}

const TransferList = ({ checked, disabled, emptyLabel, items, onToggle, side, title, titleId }: TransferListProps) => (
  <div className="ui-transfer__panel">
    <p className="ui-transfer__title" id={titleId}>
      {title}
    </p>
    <ul aria-labelledby={titleId} className="ui-transfer__list" data-side={side} data-ui-transfer-list>
      {items.map(item => (
        <li className="ui-transfer__item" key={item.key}>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: the Lumen Checkbox renders the native input inside this label, which this rule can't resolve. */}
          <label className="ui-transfer__option">
            <Checkbox
              checked={checked.has(item.key)}
              data-ui-transfer-item
              disabled={disabled || item.disabled}
              onChange={event => {
                onToggle(item.key, event.currentTarget.checked)
              }}
              value={item.key}
            />
            <span>{item.label}</span>
          </label>
        </li>
      ))}
    </ul>
    <p className="ui-transfer__empty" data-ui-transfer-empty={side} hidden={items.length > 0}>
      {emptyLabel}
    </p>
  </div>
)

const useTransferChecked = (targetKeys: readonly string[]) => {
  const signature = JSON.stringify(targetKeys)

  const [selection, setSelection] = useState(() => ({
    keys: new Set<string>(),
    signature,
    targetKeys
  }))

  let checked = selection.keys

  if (selection.signature !== signature) {
    const before = new Set(selection.targetKeys)
    const after = new Set(targetKeys)

    checked = new Set([...checked].filter(key => before.has(key) === after.has(key)))

    setSelection({ keys: checked, signature, targetKeys })
  }

  const updateChecked = useCallback((update: (keys: ReadonlySet<string>) => Set<string>): void => {
    setSelection(current => ({ ...current, keys: update(current.keys) }))
  }, [])

  return { checked, updateChecked }
}

const TransferState = ({
  className,
  defaultValue,
  disabled = false,
  emptyLabel = 'No items',
  items = emptyTransferItems,
  name,
  onValueChange,
  sourceTitle = 'Available',
  targetItems = emptyTransferItems,
  targetTitle = 'Selected',
  value,
  ...props
}: TransferProps) => {
  const catalog = uniqueTransferItems([...items, ...targetItems])

  const initialValues = useMemo(() => defaultValue ?? targetItems.map(item => item.key), [defaultValue, targetItems])

  const [uncontrolled, setUncontrolled] = useState(() => [...initialValues])
  const selectedValues = value ?? uncontrolled
  const targetKeys = transferTargetKeys(selectedValues, catalog)
  const targetSet = new Set(targetKeys)
  const { checked, updateChecked } = useTransferChecked(targetKeys)
  const source = catalog.filter(item => !targetSet.has(item.key))
  const itemMap = new Map(catalog.map(item => [item.key, item]))

  const target = targetKeys.flatMap(key => {
    const item = itemMap.get(key)

    return item ? [item] : []
  })

  const sourceTitleId = useId()
  const targetTitleId = useId()
  const rootRef = useRef<HTMLDivElement>(null)

  const pendingMoveRef = useRef<
    | {
        button: HTMLButtonElement
        hadFocus: boolean
        keys: string[]
        toTarget: boolean
      }
    | undefined
  >(undefined)

  useLayoutEffect(() => {
    const pending = pendingMoveRef.current

    if (!pending?.keys.every(key => targetSet.has(key) === pending.toTarget)) return

    pendingMoveRef.current = undefined

    const moved = new Set(pending.keys)
    const active = pending.button.ownerDocument.activeElement
    const retainedFocus = active === pending.button || active === pending.button.ownerDocument.body

    if (!pending.hadFocus || !retainedFocus) return

    const destination = [
      ...(rootRef.current?.querySelectorAll<HTMLInputElement>('input[data-ui-transfer-item]') ?? [])
    ].find(input => moved.has(input.value) && !input.disabled)

    destination?.focus({ preventScroll: true })
  })

  const toggle = (key: string, isChecked: boolean): void => {
    if (disabled || itemMap.get(key)?.disabled) return

    updateChecked(current => {
      const next = new Set(current)

      if (isChecked) next.add(key)
      else next.delete(key)

      return next
    })
  }

  const selectedSource = source.filter(item => checked.has(item.key) && !item.disabled)
  const selectedTarget = target.filter(item => checked.has(item.key) && !item.disabled)

  const move = (toTarget: boolean, button: HTMLButtonElement): void => {
    if (disabled) return

    const moved = (toTarget ? selectedSource : selectedTarget).map(item => item.key)

    if (!moved.length) return

    const movedSet = new Set(moved)
    const next = toTarget ? [...targetKeys, ...moved] : targetKeys.filter(key => !movedSet.has(key))

    pendingMoveRef.current = {
      button,
      hadFocus: button.ownerDocument.activeElement === button,
      keys: moved,
      toTarget
    }

    if (value === undefined) setUncontrolled(next)

    onValueChange?.(next)
  }

  useEffect(() => {
    const form = rootRef.current?.closest('form')

    if (!form) return

    let active = true

    const reset = (event: Event): void => {
      queueMicrotask(() => {
        if (!active || event.defaultPrevented) return

        pendingMoveRef.current = undefined

        if (value === undefined) setUncontrolled([...initialValues])

        updateChecked(() => new Set())
      })
    }

    form.addEventListener('reset', reset)

    return () => {
      active = false

      form.removeEventListener('reset', reset)
    }
  }, [initialValues, updateChecked, value])

  return (
    <div
      {...props}
      className={composeClassName('ui-transfer', className)}
      data-ui-owner="react"
      data-ui-transfer
      data-ui-transfer-name={name}
      ref={rootRef}
    >
      <TransferList
        checked={checked}
        disabled={disabled}
        emptyLabel={emptyLabel}
        items={source}
        onToggle={toggle}
        side="source"
        title={sourceTitle}
        titleId={sourceTitleId}
      />
      <div className="ui-transfer__controls">
        <Button
          aria-label={`Move to ${targetTitle}`}
          data-ui-transfer-move="target"
          disabled={disabled || selectedSource.length === 0}
          onClick={event => {
            move(true, event.currentTarget)
          }}
          size="icon"
          type="button"
          variant="outline"
        >
          <IconView icon={ChevronRight} />
        </Button>
        <Button
          aria-label={`Move to ${sourceTitle}`}
          data-ui-transfer-move="source"
          disabled={disabled || selectedTarget.length === 0}
          onClick={event => {
            move(false, event.currentTarget)
          }}
          size="icon"
          type="button"
          variant="outline"
        >
          <IconView icon={ChevronLeft} />
        </Button>
      </div>
      <TransferList
        checked={checked}
        disabled={disabled}
        emptyLabel={emptyLabel}
        items={target}
        onToggle={toggle}
        side="target"
        title={targetTitle}
        titleId={targetTitleId}
      />
      {name && targetKeys.map(key => <input disabled={disabled} key={key} name={name} type="hidden" value={key} />)}
    </div>
  )
}

export const Transfer = (props: TransferProps) => (
  <TransferState
    key={JSON.stringify(props.defaultValue ?? props.targetItems?.map(item => item.key) ?? [])}
    {...props}
  />
)

export type { CascaderOption } from './cascader-helpers.js'

export interface CascaderProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  defaultValue?: string
  disabled?: boolean
  name?: string
  onValueChange?: (value: string) => void
  options?: CascaderOption[]
  placeholder?: string
  value?: string
}

const emptyCascaderOptions: CascaderOption[] = []
const emptyCascaderPath: string[] = []

interface CascaderMenuProps extends Omit<CascaderProps, 'defaultValue' | 'onValueChange' | 'value'> {
  controlled: boolean
  defaultSelectedPath: string[]
  onSelectValue: (value: string) => void
  onUncontrolledReset: () => void
  options: CascaderOption[]
  selected: CascaderLeafMatch | undefined
}

const findPreviousVisibleCascaderColumn = (
  columns: CascaderColumn[],
  columnIndex: number,
  openPath: readonly string[],
  maxOpenDepth: number
): CascaderColumn | undefined => {
  for (let index = columnIndex - 1; index >= 0; index--) {
    const candidate = columns[index]

    if (candidate && isCascaderColumnVisible(candidate, openPath, maxOpenDepth)) return candidate
  }

  return undefined
}

interface CascaderPendingFocus {
  columnId: string
  mode: 'active' | 'first-enabled'
}

const useCascaderPath = (selected: CascaderLeafMatch | undefined) => {
  const selectedPath = selected?.path ?? emptyCascaderPath
  const selectedPathKey = selectedPath.join('\0')
  const [syncedPathKey, setSyncedPathKey] = useState(selectedPathKey)
  const [openPath, setOpenPath] = useState<string[]>(() => selectedPath)
  const [maxOpenDepth, setMaxOpenDepth] = useState(() => selectedPath.length)

  if (syncedPathKey !== selectedPathKey) {
    setSyncedPathKey(selectedPathKey)

    setOpenPath(selectedPath)

    setMaxOpenDepth(selectedPath.length)
  }

  return { maxOpenDepth, openPath, selectedPath, setMaxOpenDepth, setOpenPath }
}

const CascaderMenu = ({
  children,
  className,
  controlled,
  defaultSelectedPath,
  disabled = false,
  id,
  name,
  onSelectValue,
  onUncontrolledReset,
  options,
  placeholder = 'Select…',
  selected,
  ...props
}: CascaderMenuProps) => {
  const generatedId = useId().replaceAll(':', '')
  const cascaderId = id ?? `ui-cascader-${generatedId}`
  const panelId = `${cascaderId}-panel`
  const columns = useMemo(() => buildCascaderColumns(options, cascaderId), [cascaderId, options])
  const { maxOpenDepth, openPath, selectedPath, setMaxOpenDepth, setOpenPath } = useCascaderPath(selected)
  const [disclosure, setDisclosure] = useState({ disabled, open: false })

  if (disclosure.disabled !== disabled) setDisclosure({ disabled, open: false })

  const { close, open, panelProps, panelRef, rootProps, rootRef, setOpen, triggerProps, triggerRef } = usePopover({
    id: panelId,
    onOpenChange: next => {
      setDisclosure({ disabled, open: next && !disabled })

      if (next) {
        setOpenPath(selectedPath)

        setMaxOpenDepth(selectedPath.length)
      }
    },
    open: disclosure.open && !disabled
  })

  const inputRef = useRef<HTMLInputElement>(null)
  const wasOpenRef = useRef(false)
  const pendingFocusRef = useRef<CascaderPendingFocus | null>(null)

  useCascaderReset(
    rootRef,
    inputRef,
    () => {
      onUncontrolledReset()

      const resetPath = controlled ? selectedPath : defaultSelectedPath

      setOpenPath(resetPath)

      setMaxOpenDepth(resetPath.length)
    },
    () => {
      if (open) restoreCascaderFocus(panelRef.current, triggerRef.current, false)

      close()
    }
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus moves again after the open path or visible depth renders new columns.
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false

      pendingFocusRef.current = null

      return
    }

    const pending = pendingFocusRef.current

    if (pending) {
      pendingFocusRef.current = null

      focusCascaderOptionInColumn(findCascaderColumnById(panelRef.current, pending.columnId), pending.mode)

      wasOpenRef.current = true

      return
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true

      focusCascaderInitialOption(panelRef.current)
    }
  }, [maxOpenDepth, open, openPath, panelRef])

  const selectOption = (event: ReactMouseEvent<HTMLButtonElement>, option: CascaderRenderedOption): void => {
    const button = event.currentTarget

    if (event.defaultPrevented || button.matches(':disabled, [aria-disabled="true"]')) return

    if (button.closest('[hidden], [inert]')) return

    if (option.nextId) {
      setOpenPath([...option.path])

      setMaxOpenDepth(option.path.length)

      return
    }

    close()

    restoreCascaderFocus(panelRef.current, triggerRef.current, true)

    rootRef.current?.dispatchEvent(
      new CustomEvent('ui:cascader-change', {
        bubbles: true,
        detail: { value: option.value }
      })
    )

    onSelectValue(option.value)
  }

  const handleHorizontalKey = (
    event: KeyboardEvent<HTMLDivElement>,
    columnIndex: number,
    optionButton: HTMLButtonElement
  ): void => {
    const column = columns[columnIndex]

    if (!column) return

    if (event.key === 'ArrowRight') {
      if (optionButton.matches(':disabled, [aria-disabled="true"]')) return

      const option = column.options.find(candidate => candidate.value === optionButton.dataset.value)

      if (!option?.nextId) return

      event.preventDefault()

      pendingFocusRef.current = { columnId: option.nextId, mode: 'first-enabled' }

      setOpenPath([...option.path])

      setMaxOpenDepth(option.path.length)

      return
    }

    if (event.key === 'ArrowLeft' && column.depth > 0) {
      const previous = findPreviousVisibleCascaderColumn(columns, columnIndex, openPath, maxOpenDepth)

      if (!previous) return

      event.preventDefault()

      pendingFocusRef.current = { columnId: previous.id, mode: 'active' }

      setMaxOpenDepth(column.depth - 1)
    }
  }

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (ignoreCascaderKey(event)) return

    if (event.key === 'Escape') {
      panelProps.onKeyDown?.(event)

      return
    }

    const resolved = resolveCascaderOptionTarget(event.target, event.currentTarget, rootRef.current)

    if (!resolved) return

    const { columnElement, optionButton } = resolved

    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()

      const columnOptions = getCascaderColumnOptions(columnElement)
      const nextIndex = getLoopedCascaderIndex(event.key, columnOptions.indexOf(optionButton), columnOptions.length)

      columnOptions[nextIndex]?.focus({ preventScroll: true })

      return
    }

    const columnIndex = columns.findIndex(candidate => candidate.id === columnElement.id)

    if (columnIndex !== -1) handleHorizontalKey(event, columnIndex, optionButton)
  }

  return (
    <div
      {...rootProps}
      {...props}
      className={composeClassName('ui-cascader', className)}
      data-surface="default"
      data-ui-cascader
      data-ui-cascader-bound="true"
      data-ui-owner="react"
      data-ui-popover
      id={id}
    >
      <button
        {...triggerProps}
        aria-controls={panelId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        className="ui-select ui-select__trigger ui-cascader__trigger"
        disabled={disabled}
        onClick={event => {
          if (!disabled && !event.currentTarget.matches(':disabled')) triggerProps.onClick?.(event)
        }}
        onKeyDown={event => {
          if (ignoreCascaderKey(event) || event.currentTarget.matches(':disabled')) return

          if (['ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) {
            event.preventDefault()

            if (open) focusCascaderInitialOption(panelRef.current)
            else setOpen(true)
          } else triggerProps.onKeyDown?.(event)
        }}
        role="combobox"
        type="button"
      >
        <span data-ui-cascader-placeholder={placeholder} data-ui-cascader-value>
          {selected ? selected.label : placeholder}
        </span>
      </button>
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the panel handles arrow keys bubbling from its option buttons; it is not itself interactive. */}
      <div {...panelProps} className="ui-cascader__panel" data-ui-panel onKeyDown={handlePanelKeyDown}>
        {columns.map(column => {
          const visible = isCascaderColumnVisible(column, openPath, maxOpenDepth)

          return (
            <ol
              aria-label={column.root ? 'Options' : 'Sub-options'}
              className="ui-cascader__column"
              hidden={!visible}
              id={column.id}
              key={column.id}
              // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the cascader column markup is shared with the Astro runtime; its options are buttons.
              role="listbox"
            >
              {column.options.map(option => {
                const isActive = visible && openPath[column.depth] === option.value
                const isOptionDisabled = disabled || option.disabled

                return (
                  <li key={option.value} role="presentation">
                    <button
                      aria-disabled={isOptionDisabled ? 'true' : undefined}
                      aria-selected={isActive ? 'true' : 'false'}
                      className="ui-cascader__option"
                      data-active={isActive ? 'true' : 'false'}
                      data-label={getCascaderDataLabel(option.label)}
                      data-ui-cascader-next={option.nextId ? `#${option.nextId}` : undefined}
                      data-ui-cascader-option
                      data-value={option.value}
                      onClick={event => {
                        selectOption(event, option)
                      }}
                      role="option"
                      type="button"
                    >
                      <span>{option.label}</span>
                      {option.nextId && <IconView icon={ChevronRight} size="sm" />}
                    </button>
                  </li>
                )
              })}
            </ol>
          )
        })}
        {children}
      </div>
      {name && (
        <input
          data-ui-cascader-input
          disabled={disabled}
          name={name}
          ref={inputRef}
          type="hidden"
          value={selected?.value ?? ''}
        />
      )}
    </div>
  )
}

export const Cascader = ({
  defaultValue,
  onValueChange,
  options = emptyCascaderOptions,
  value,
  ...props
}: CascaderProps) => {
  const [localValue, setLocalValue] = useState(defaultValue)
  const currentValue = value ?? localValue
  const selected = useMemo(() => findCascaderLeafMatch(options, currentValue), [currentValue, options])

  const defaultSelectedPath = useMemo(
    () => findCascaderLeafMatch(options, defaultValue)?.path ?? emptyCascaderPath,
    [defaultValue, options]
  )

  return (
    <CascaderMenu
      {...props}
      controlled={value !== undefined}
      defaultSelectedPath={defaultSelectedPath}
      onSelectValue={nextValue => {
        if (value === undefined) setLocalValue(nextValue)

        onValueChange?.(nextValue)
      }}
      onUncontrolledReset={() => {
        if (value === undefined) setLocalValue(defaultValue)
      }}
      options={options}
      selected={selected}
    />
  )
}

export interface TreeSelectNode {
  children?: TreeSelectNode[]
  disabled?: boolean
  label: ReactNode
  value: string
}

export interface TreeSelectProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  defaultValue?: string
  disabled?: boolean
  name?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  treeData?: TreeSelectNode[]
  value?: string
}

interface TreeSelectRow {
  depth: number
  parentValue: string | undefined
  disabled: boolean
  label: ReactNode
  value: string
}

const flattenTreeSelect = (nodes: TreeSelectNode[]): TreeSelectRow[] => {
  const rows: TreeSelectRow[] = []
  const seen = new Set<string>()

  const branches: { disabled: boolean; nodes: ArrayIterator<TreeSelectNode>; parentValue: string | undefined }[] = [
    { disabled: false, nodes: nodes.values(), parentValue: undefined }
  ]

  while (branches.length) {
    const branch = branches.at(-1)

    if (!branch) break

    const next = branch.nodes.next()

    if (next.done) {
      branches.pop()

      continue
    }

    const node = next.value

    if (seen.has(node.value)) continue

    seen.add(node.value)

    const disabled = branch.disabled || Boolean(node.disabled)

    rows.push({
      depth: branches.length,
      disabled,
      label: node.label,
      parentValue: branch.parentValue,
      value: node.value
    })

    if (node.children?.length) branches.push({ disabled, nodes: node.children.values(), parentValue: node.value })
  }

  return rows
}

const visibleTreeSelectRows = (rows: TreeSelectRow[], collapsed: ReadonlySet<string>) => {
  let hiddenBelow = Number.POSITIVE_INFINITY

  return rows.flatMap((row, index) => {
    if (row.depth > hiddenBelow) return []

    const hasChildren = (rows[index + 1]?.depth ?? 0) > row.depth
    const expanded = hasChildren ? !collapsed.has(row.value) : undefined

    hiddenBelow = expanded === false ? row.depth : Number.POSITIVE_INFINITY

    return [{ expanded, row }]
  })
}

const ignoreTreeSelectKey = (event: KeyboardEvent): boolean =>
  event.defaultPrevented ||
  event.nativeEvent.isComposing ||
  event.altKey ||
  event.ctrlKey ||
  event.metaKey ||
  event.shiftKey

const getTreeSelectFocusIndex = (key: string, current: HTMLButtonElement, items: HTMLButtonElement[]): number => {
  const index = items.indexOf(current)

  if (key === 'ArrowDown') return Math.min(index + 1, items.length - 1)

  if (key === 'ArrowUp') return Math.max(index - 1, 0)

  if (key === 'ArrowRight') return items.findIndex(item => item.dataset.parentValue === current.dataset.value)

  if (key === 'ArrowLeft') return items.findIndex(item => item.dataset.value === current.dataset.parentValue)

  return 0
}

const focusTreeSelectItem = (tree: HTMLDivElement | null, key = 'selected', current?: HTMLButtonElement): void => {
  if (!tree) return

  const items = Array.from(tree.querySelectorAll<HTMLButtonElement>(':scope > button')).filter(
    item => !item.matches(':disabled, [aria-disabled="true"]') && !item.closest('[hidden], [inert]')
  )

  if (!items.length) return

  let index = 0

  if (key === 'selected')
    index = Math.max(
      0,
      items.findIndex(item => item.getAttribute('aria-selected') === 'true')
    )
  else if (key === 'End') index = items.length - 1
  else if (current) {
    index = getTreeSelectFocusIndex(key, current, items)
  }

  items[index]?.focus({ preventScroll: true })
}

const getTreeSelectActiveElement = (panel: HTMLElement): Element | null => {
  const owner = panel.ownerDocument
  const scope = panel.getRootNode()
  const shadowRoot = owner.defaultView?.ShadowRoot

  if (shadowRoot && scope instanceof shadowRoot) return scope.activeElement ?? owner.activeElement

  return owner.activeElement
}

const restoreTreeSelectFocus = (
  panel: HTMLElement | null,
  trigger: HTMLElement | null,
  pointerActivation = false
): void => {
  if (!panel || !trigger) return

  const active = getTreeSelectActiveElement(panel)
  const enclosingDialog = active?.matches('dialog[open]') && active.contains(panel)
  const fallback = pointerActivation && (active === panel.ownerDocument.body || enclosingDialog)

  if (panel.contains(active) || fallback) trigger.focus({ preventScroll: true })
}

const useTreeSelectReset = (rootRef: RefObject<HTMLElement | null>, restore: () => void, close: () => void): void => {
  const resetRef = useRef({ close, restore })

  useLayoutEffect(() => {
    resetRef.current = { close, restore }
  }, [close, restore])

  useEffect(() => {
    const root = rootRef.current
    const form = root?.closest('form')

    if (!root || !form) return

    let mounted = true

    const reset = (event: Event): void => {
      queueMicrotask(() => {
        if (!mounted || event.defaultPrevented) return

        resetRef.current.restore()

        resetRef.current.close()
      })
    }

    form.addEventListener('reset', reset)

    return () => {
      mounted = false

      form.removeEventListener('reset', reset)
    }
  }, [rootRef])
}

interface TreeSelectMenuProps extends Omit<TreeSelectProps, 'defaultValue' | 'onValueChange' | 'treeData' | 'value'> {
  onRestore: () => void
  onSelectValue: (value: string) => void
  rows: TreeSelectRow[]
  selected: TreeSelectRow | undefined
}

const TreeSelectMenu = ({
  children,
  className,
  disabled = false,
  name,
  onRestore,
  onSelectValue,
  placeholder = 'Select…',
  rows,
  selected,
  ...props
}: TreeSelectMenuProps) => {
  const [disclosure, setDisclosure] = useState({ disabled, open: false })
  const [collapsed, setCollapsed] = useState(() => new Set<string>())

  if (disclosure.disabled !== disabled) setDisclosure({ disabled, open: false })

  const { close, open, panelProps, panelRef, rootProps, rootRef, setOpen, triggerProps, triggerRef } = usePopover({
    onOpenChange: next => {
      setDisclosure({ disabled, open: next && !disabled })

      if (next) setCollapsed(new Set())
    },
    open: disclosure.open && !disabled
  })

  const treeId = useId()
  const treeRef = useRef<HTMLDivElement>(null)

  useTreeSelectReset(rootRef, onRestore, () => {
    if (open) restoreTreeSelectFocus(panelRef.current, triggerRef.current)

    close()
  })

  useEffect(() => {
    if (open) focusTreeSelectItem(treeRef.current)
  }, [open])

  const select = (event: ReactMouseEvent<HTMLButtonElement>, nextValue: string): void => {
    const button = event.currentTarget

    if (event.defaultPrevented || button.matches(':disabled, [aria-disabled="true"]')) return

    if (button.closest('[hidden], [inert]')) return

    close()

    restoreTreeSelectFocus(panelRef.current, triggerRef.current, true)

    onSelectValue(nextValue)

    rootRef.current?.dispatchEvent(
      new CustomEvent('ui:tree-select-change', {
        bubbles: true,
        detail: { value: nextValue }
      })
    )
  }

  const navigate = (
    event: KeyboardEvent<HTMLButtonElement>,
    row: TreeSelectRow,
    expanded: boolean | undefined
  ): void => {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowLeft', 'ArrowRight']

    if (ignoreTreeSelectKey(event) || !keys.includes(event.key)) return

    event.preventDefault()

    if (event.key === 'ArrowLeft' && expanded === true) {
      setCollapsed(current => new Set(current).add(row.value))
    } else if (event.key === 'ArrowRight' && expanded === false) {
      setCollapsed(current => {
        const next = new Set(current)

        next.delete(row.value)

        return next
      })
    } else focusTreeSelectItem(treeRef.current, event.key, event.currentTarget)
  }

  return (
    <div
      {...rootProps}
      {...props}
      className={composeClassName('ui-tree-select', className)}
      data-surface="default"
      data-ui-owner="react"
      data-ui-popover
      data-ui-tree-select
      data-ui-tree-select-bound="true"
    >
      <button
        {...triggerProps}
        aria-controls={treeId}
        aria-haspopup="tree"
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        className="ui-select ui-select__trigger ui-tree-select__trigger"
        disabled={disabled}
        onKeyDown={event => {
          if (ignoreTreeSelectKey(event) || event.currentTarget.matches(':disabled')) return

          if (['ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) {
            event.preventDefault()

            if (open) focusTreeSelectItem(treeRef.current)
            else setOpen(true)
          } else triggerProps.onKeyDown?.(event)
        }}
        type="button"
      >
        <span data-ui-tree-select-placeholder={placeholder} data-ui-tree-select-value>
          {selected ? selected.label : placeholder}
        </span>
      </button>
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the panel forwards Escape bubbling from the tree inside; it is not itself interactive. */}
      <div
        {...panelProps}
        className="ui-tree-select__panel"
        data-ui-panel
        onKeyDown={event => {
          if (event.key === 'Escape' && !ignoreTreeSelectKey(event)) panelProps.onKeyDown?.(event)
        }}
      >
        <div
          aria-label={props['aria-label'] ?? placeholder}
          aria-labelledby={props['aria-labelledby']}
          className="ui-tree-select__tree"
          id={treeId}
          ref={treeRef}
          role="tree"
        >
          {visibleTreeSelectRows(rows, collapsed).map(({ expanded, row }) => (
            <button
              aria-expanded={expanded}
              aria-level={row.depth}
              aria-selected={row.value === selected?.value}
              className="ui-tree-select__option"
              data-active={row.value === selected?.value}
              data-parent-value={row.parentValue}
              data-value={row.value}
              disabled={disabled || row.disabled}
              key={row.value}
              onClick={event => {
                select(event, row.value)
              }}
              onKeyDown={event => {
                navigate(event, row, expanded)
              }}
              role="treeitem"
              style={{ ['--ui-tree-depth' as string]: row.depth - 1 }}
              tabIndex={-1}
              type="button"
            >
              {row.label}
            </button>
          ))}
        </div>
        {children}
      </div>
      {name && (
        <input data-ui-tree-select-input disabled={disabled} name={name} type="hidden" value={selected?.value ?? ''} />
      )}
    </div>
  )
}

const emptyTreeSelectNodes: TreeSelectNode[] = []

export const TreeSelect = ({
  defaultValue,
  onValueChange,
  treeData = emptyTreeSelectNodes,
  value,
  ...props
}: TreeSelectProps) => {
  const [localValue, setLocalValue] = useState(defaultValue)
  const currentValue = value ?? localValue
  const rows = useMemo(() => flattenTreeSelect(treeData), [treeData])

  return (
    <TreeSelectMenu
      {...props}
      onRestore={() => {
        if (value === undefined) setLocalValue(defaultValue)
      }}
      onSelectValue={nextValue => {
        if (value === undefined) setLocalValue(nextValue)

        onValueChange?.(nextValue)
      }}
      rows={rows}
      selected={rows.find(row => row.value === currentValue)}
    />
  )
}

export interface MentionsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue' | 'onChange'> {
  defaultValue?: string
  label?: string
  name?: string
  onValueChange?: (value: string) => void
  options?: SelectOption[]
  placeholder?: string
  trigger?: string
  value?: string
}

const ignoresMentionsKeyboard = (event: KeyboardEvent<HTMLTextAreaElement>): boolean =>
  event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey

const isMentionsNavKey = (key: string): boolean =>
  key === 'ArrowDown' || key === 'ArrowUp' || key === 'End' || key === 'Home'

export const Mentions = ({
  className,
  defaultValue = '',
  label = 'Mentions',
  name,
  onValueChange,
  options = emptyOptions,
  placeholder,
  trigger = '@',
  value,
  ...props
}: MentionsProps) => {
  const generatedId = useId()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const pendingCaretRef = useRef<{ position: number; value: string } | null>(null)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [internalValue, setInternalValue] = useState(defaultValue)
  const [query, setQuery] = useState<string | null>(null)
  const currentValue = value ?? internalValue

  useLayoutEffect(() => {
    const pending = pendingCaretRef.current
    const input = inputRef.current

    if (!pending) return

    pendingCaretRef.current = null

    if (!input || currentValue !== pending.value) return

    input.focus()

    input.setSelectionRange(pending.position, pending.position)
  }, [currentValue])

  const listId = `ui-mentions-${generatedId}-list`
  const normalizedOptions = options.map(normalizeOption)

  const visibleOptions =
    query === null ? [] : normalizedOptions.filter(option => option.value.toLowerCase().startsWith(query))

  const expanded = visibleOptions.length > 0

  const resolvedActiveIndex = expanded ? Math.min(Math.max(activeIndex, 0), visibleOptions.length - 1) : -1

  const activeOption = visibleOptions[resolvedActiveIndex]

  const setNextValue = (nextValue: string): void => {
    if (value === undefined) setInternalValue(nextValue)

    onValueChange?.(nextValue)
  }

  const closeList = (): void => {
    setQuery(null)

    setActiveIndex(-1)
  }

  // Moving the caret without typing (arrows, Home/End, pointer) changes which mention the list belongs to.
  const syncQueryToCaret = (input: HTMLTextAreaElement): void => {
    const match = matchLumenMention(input.value, input.selectionStart, trigger)
    const nextQuery = match ? match.query.toLowerCase() : null

    if (nextQuery === query) return

    setQuery(nextQuery)

    setActiveIndex(nextQuery === null ? -1 : 0)
  }

  const insertMention = (mention: string): void => {
    const caret = inputRef.current?.selectionStart ?? currentValue.length

    // The caret may have left the mention since the list was filtered.
    if (!matchLumenMention(currentValue, caret, trigger)) {
      closeList()

      return
    }

    const next = insertLumenMention(currentValue, caret, trigger, mention)

    pendingCaretRef.current = { position: next.caret, value: next.text }

    setNextValue(next.text)

    closeList()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (ignoresMentionsKeyboard(event)) return

    if (event.key === 'Escape' && expanded) {
      event.preventDefault()

      closeList()

      return
    }

    if (expanded && isMentionsNavKey(event.key)) {
      event.preventDefault()

      setActiveIndex(current => {
        if (event.key === 'Home') return 0

        if (event.key === 'End') return visibleOptions.length - 1

        if (event.key === 'ArrowDown') return (current + 1) % visibleOptions.length

        return (current - 1 + visibleOptions.length) % visibleOptions.length
      })

      return
    }

    if (event.key === 'Enter' && activeOption) {
      const caret = event.currentTarget.selectionStart

      // A stale list must not swallow Enter once the caret is outside every mention.
      if (!matchLumenMention(event.currentTarget.value, caret, trigger)) {
        closeList()

        return
      }

      event.preventDefault()

      insertMention(activeOption.value)
    }
  }

  return (
    <div
      className={composeClassName('ui-mentions', className)}
      data-ui-mentions
      data-ui-mentions-trigger={trigger}
      {...props}
    >
      <textarea
        aria-activedescendant={activeOption ? `${listId}-option-${resolvedActiveIndex}` : undefined}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={expanded}
        aria-label={label}
        className="ui-textarea ui-mentions__input"
        data-ui-mentions-input
        name={name}
        onBlur={() => {
          pendingCaretRef.current = null

          closeList()
        }}
        onChange={event => {
          pendingCaretRef.current = null

          const nextValue = event.currentTarget.value

          const match = matchLumenMention(nextValue, event.currentTarget.selectionStart, trigger)

          const nextQuery = match ? match.query.toLowerCase() : null

          setNextValue(nextValue)

          setQuery(nextQuery)

          setActiveIndex(nextQuery === null ? -1 : 0)
        }}
        onKeyDown={handleKeyDown}
        onSelect={event => {
          syncQueryToCaret(event.currentTarget)
        }}
        placeholder={placeholder}
        ref={inputRef}
        role="combobox"
        rows={3}
        value={currentValue}
      />
      {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the mentions list markup is shared with the Astro runtime; its options are buttons. */}
      <ul className="ui-mentions__list" data-ui-mentions-list hidden={!expanded} id={listId} role="listbox">
        {visibleOptions.map((option, index) => (
          <li key={option.value}>
            <button
              aria-selected={index === resolvedActiveIndex}
              className="ui-mentions__option"
              data-ui-mentions-option
              data-value={option.value}
              id={`${listId}-option-${index}`}
              onClick={() => {
                insertMention(option.value)
              }}
              onMouseDown={event => {
                event.preventDefault()
              }}
              role="option"
              tabIndex={-1}
              type="button"
            >
              {option.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export interface WatermarkProps extends ComponentPropsWithoutRef<'div'> {
  content?: string
  gap?: number
  rotate?: number
  text?: string
}
export const Watermark = ({
  children,
  className,
  content,
  gap = 120,
  rotate = -22,
  style,
  text = 'Confidential',
  ...props
}: WatermarkProps) => {
  const watermarkText = content ?? text
  const tileSize = Math.max(1, gap)

  const watermarkXmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  }

  const escapedWatermarkText = watermarkText.replaceAll(
    /[&<>"']/g,
    character => watermarkXmlEntities[character] ?? character
  )

  const watermarkSvg = [
    '<svg xmlns="http://www.w3.org/2000/svg"',
    ` width="${tileSize}" height="${tileSize}" viewBox="0 0 ${tileSize} ${tileSize}">`,
    `<text x="${tileSize / 2}" y="${tileSize / 2}" dominant-baseline="middle" text-anchor="middle"`,
    ` transform="rotate(${rotate} ${tileSize / 2} ${tileSize / 2})"`,
    ' fill="black" font-family="Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif" font-size="16" font-weight="500" letter-spacing="1.6">',
    `${escapedWatermarkText}</text></svg>`
  ].join('')

  const watermarkImage = `url("data:image/svg+xml,${encodeURIComponent(watermarkSvg)}")`

  return (
    <div
      className={composeClassName('ui-watermark', className)}
      data-ui-watermark
      style={{
        ['--ui-watermark-gap' as string]: `${tileSize}px`,
        ['--ui-watermark-image' as string]: watermarkImage,
        ...style
      }}
      {...props}
    >
      {children}
      <div aria-hidden="true" className="ui-watermark__overlay" data-text={watermarkText} />
    </div>
  )
}

/** @deprecated Use `position: sticky` with an inset in your own CSS. */
export interface AffixProps extends ComponentPropsWithoutRef<'div'> {
  offset?: number
  offsetBottom?: number
  offsetTop?: number
  position?: 'bottom' | 'top'
}
/** @deprecated Use `position: sticky` with an inset in your own CSS. */
export const Affix = ({
  className,
  offset = 0,
  offsetBottom,
  offsetTop,
  position: positionProp,
  style,
  ...props
}: AffixProps) => {
  const position = positionProp ?? (offsetBottom === undefined ? 'top' : 'bottom')

  const resolvedOffset = offsetBottom ?? offsetTop ?? offset

  return (
    <div
      className={composeClassName('ui-affix', position === 'bottom' && 'ui-affix--bottom', className)}
      data-position={position}
      style={{
        ['--ui-affix-offset' as string]: `${resolvedOffset}px`,
        ...style
      }}
      {...props}
    />
  )
}

export interface SpeedDialAction {
  icon?: string
  label: string
  value?: string
}
export interface SpeedDialProps extends ComponentPropsWithoutRef<'div'> {
  actions?: SpeedDialAction[]
  defaultOpen?: boolean
  direction?: 'down' | 'left' | 'right' | 'up'
  label?: string
}

const emptySpeedDialActions: SpeedDialAction[] = []

const speedDialNavigationKeys = ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'End', 'Home']

const getSpeedDialNavigationIndex = (key: string, currentIndex: number, itemCount: number) => {
  if (key === 'Home') return 0

  if (key === 'End') return itemCount - 1

  if (key === 'ArrowDown' || key === 'ArrowRight') return (currentIndex + 1) % itemCount

  return (currentIndex - 1 + itemCount) % itemCount
}

export const SpeedDial = ({
  actions = emptySpeedDialActions,
  children,
  className,
  defaultOpen = false,
  direction = 'up',
  label = 'Actions',
  onBlur,
  ...props
}: SpeedDialProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const menuRef = useRef<HTMLMenuElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const close = (restoreFocus = false) => {
    setIsOpen(false)

    if (restoreFocus) triggerRef.current?.focus()
  }

  const focusAction = (position: 'first' | 'last') => {
    setIsOpen(true)

    requestAnimationFrame(() => {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"], button:not([disabled]), a[href]')

      const target = position === 'first' ? items?.[0] : items?.[items.length - 1]

      target?.focus()
    })
  }

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/noStaticElementInteractions: the wrapper handles Escape and outside focus from the speed dial buttons; it is not interactive.
    <div
      className={composeClassName('ui-speed-dial', `ui-speed-dial--${direction}`, className)}
      {...props}
      data-direction={direction}
      data-state={isOpen ? 'open' : 'closed'}
      data-ui-bound="true"
      data-ui-speed-dial
      onBlur={event => {
        onBlur?.(event)

        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
    >
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={label}
        className="ui-speed-dial__trigger"
        data-ui-speed-dial-trigger
        onClick={() => {
          setIsOpen(open => !open)
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') close()

          if (['ArrowDown', 'ArrowRight'].includes(event.key)) {
            event.preventDefault()

            focusAction('first')

            return
          }

          if (['ArrowLeft', 'ArrowUp'].includes(event.key)) {
            event.preventDefault()

            focusAction('last')
          }
        }}
        ref={triggerRef}
        type="button"
      >
        <span aria-hidden="true" className="ui-speed-dial__icon" />
      </button>
      <menu
        aria-label={label}
        className="ui-speed-dial__actions"
        data-ui-speed-dial-actions
        onClick={event => {
          if ((event.target as HTMLElement).closest('[role="menuitem"], button, a')) close()
        }}
        onKeyDown={event => {
          const items = [
            ...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"], button:not([disabled]), a[href]') ??
              [])
          ]

          if (event.key === 'Escape') {
            event.preventDefault()

            close(true)

            return
          }

          if (!speedDialNavigationKeys.includes(event.key)) return

          const currentIndex = items.indexOf(document.activeElement as HTMLElement)

          const targetIndex = getSpeedDialNavigationIndex(event.key, currentIndex, items.length)

          event.preventDefault()

          items[targetIndex]?.focus()
        }}
        ref={menuRef}
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the action menu markup is shared with the Astro runtime; its items are buttons.
        role="menu"
      >
        {actions.map((action, index) => (
          <li
            key={action.value ?? action.label}
            role="presentation"
            style={{ '--ui-speed-dial-index': index } as CSSProperties}
          >
            <button
              aria-label={action.label}
              className="ui-speed-dial__action"
              data-icon={action.icon}
              data-value={action.value ?? action.label}
              role="menuitem"
              type="button"
            >
              {action.icon && <Icon className="ui-speed-dial__action-icon" name={action.icon} />}
              <span className="ui-speed-dial__action-label">{action.label}</span>
            </button>
          </li>
        ))}
        {children}
      </menu>
    </div>
  )
}

export type DescriptionItemProps = ComponentPropsWithRef<'div'>
export const DescriptionItem = ({ className, ...props }: DescriptionItemProps) => (
  <div
    {...props}
    className={composeClassName('ui-description-item', 'ui-descriptions__item', className)}
    data-slot="description-item"
  />
)

export type DescriptionTermProps = ComponentPropsWithRef<'dt'>
export const DescriptionTerm = ({ className, ...props }: DescriptionTermProps) => (
  <dt
    {...props}
    className={composeClassName('ui-description-term', 'ui-descriptions__term', className)}
    data-slot="description-term"
  />
)

export type DescriptionDetailProps = ComponentPropsWithRef<'dd'>
export const DescriptionDetail = ({ className, ...props }: DescriptionDetailProps) => (
  <dd
    {...props}
    className={composeClassName('ui-description-detail', 'ui-descriptions__detail', className)}
    data-slot="description-detail"
  />
)

export type { FormState } from './form-context.js'
export {
  Checkbox,
  type CheckboxProps,
  Field,
  FieldError,
  type FieldErrorProps,
  type FieldProps
} from './form-primitives.js'
export type { FormSubmit } from './use-managed-form.js'
