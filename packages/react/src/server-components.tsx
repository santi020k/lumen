import {
  formatLumenNumber,
  getLumenWorkspacePanelBodyClasses,
  isLumenStepsMarkerHidden,
  type LumenFeatureGridColumns,
  type LumenFeatureGridVariant,
  type LumenHeadingLevel,
  type LumenHeroLayout,
  type LumenNumberFormatOptions,
  type LumenPageNavLabels,
  type LumenPageNavLink,
  type LumenSectionHeaderSize,
  type LumenSettingsRowIds,
  type LumenSiteFooterLink,
  type LumenStepsLayout,
  type LumenTextRole,
  type LumenWorkspacePanelLayout,
  lumenFormattedNumberFallback,
  normalizeLumenTextRole,
  resolveLumenFeatureGridColumns,
  resolveLumenFeatureGridVariant,
  resolveLumenHeadingLevel,
  resolveLumenHeroLayout,
  resolveLumenMeterSegments,
  resolveLumenMeterValueText,
  resolveLumenOptionalText,
  resolveLumenPageNavLabels,
  resolveLumenPageNavLink,
  resolveLumenSectionHeaderSize,
  resolveLumenSectionHelp,
  resolveLumenSettingsRowIds,
  resolveLumenSidebarItemBadge,
  resolveLumenSidebarItemLink,
  resolveLumenSiteFooterLinks,
  resolveLumenStepsCounterOffset,
  resolveLumenStepsLayout,
  resolveLumenStepsStart,
  resolveLumenWorkspacePanelLayout
} from '@santi020k/lumen-core'
import { ArrowLeft, ArrowRight } from '@santi020k/lumen-core/component-icons'
import {
  type LumenSkeletonAnimation,
  type LumenSkeletonPattern,
  type LumenSkeletonShape,
  type LumenSkeletonSize,
  normalizeLumenProgress,
  resolveLumenLoadingSemantics,
  resolveLumenSkeletonAnimation,
  resolveLumenSkeletonPattern,
  resolveLumenSkeletonSemantics,
  resolveLumenSkeletonShape,
  resolveLumenSkeletonSize,
  resolveLumenSkeletonState
} from '@santi020k/lumen-core/loading'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  createElement,
  type ElementType,
  type ReactNode,
  useId
} from 'react'

import { renderCatalogIconSvg } from './icon-svg.js'

export {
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
  type LumenGlassProp,
  type LumenPrimitiveProps
} from './card.js'
export { Input, type InputProps } from './input.js'
export { Label, type LabelProps } from './label.js'

type BadgeVariant = 'default' | 'destructive' | 'info' | 'outline' | 'secondary' | 'success' | 'warning'

export interface BadgeProps extends ComponentPropsWithRef<'span'> {
  /** Leads the label with a decorative status dot in the badge's tone. */
  dot?: boolean
  variant?: BadgeVariant
}

export const Badge = ({ children, className, dot = false, variant = 'default', ...props }: BadgeProps) => (
  <span className={composeClassName('ui-badge', `ui-badge--${variant}`, className)} data-variant={variant} {...props}>
    {dot && <span aria-hidden="true" className="ui-status-dot" />}
    {children}
  </span>
)

export interface ContainerProps extends ComponentPropsWithRef<'div'> {
  as?: ElementType
  size?: 'full' | 'lg' | 'md' | 'sm'
}

export const Container = ({ as = 'div', className, size = 'lg', ...props }: ContainerProps) =>
  createElement(as, {
    className: composeClassName('ui-container', `ui-container--${size}`, className),
    'data-size': size,
    'data-ui-container': true,
    ...props
  })

/** @deprecated Set the `dir` attribute on the element that needs it. */
export type DirectionProps = ComponentPropsWithoutRef<'div'>

/** @deprecated Set the `dir` attribute on the element that needs it. */
export const Direction = ({ className, dir = 'ltr', ...props }: DirectionProps) => (
  <div className={composeClassName('ui-direction', className)} dir={dir} {...props} />
)

export interface GridProps extends ComponentPropsWithRef<'div'> {
  as?: ElementType
  columns?: 1 | 2 | 3 | 4 | 6 | 12 | 'auto'
  gap?:
    | '2xl'
    | '3xl'
    | '4xl'
    | '5xl'
    | 'group'
    | 'lg'
    | 'md'
    | 'none'
    | 'page'
    | 'related'
    | 'section'
    | 'sm'
    | 'xl'
    | 'xs'
  minItemWidth?: string
}

type LumenCSSProperties = CSSProperties & Record<`--ui-${string}`, number | string | undefined>

export const Grid = ({
  as = 'div',
  className,
  columns = 'auto',
  gap = 'group',
  minItemWidth,
  style,
  ...props
}: GridProps) => {
  const gridStyle: LumenCSSProperties = {
    ...style,
    '--ui-grid-min': minItemWidth
  }

  return createElement(as, {
    className: composeClassName('ui-grid', `ui-grid--columns-${columns}`, `ui-grid--gap-${gap}`, className),
    'data-columns': columns,
    'data-ui-grid': true,
    style: gridStyle,
    ...props
  })
}

type Orientation = 'horizontal' | 'vertical'

export interface ProgressProps extends ComponentPropsWithoutRef<'div'> {
  /** Adds the liquid fill style. It is CSS only and changes no values or semantics. */
  liquid?: boolean
  max?: number
  /** Shows the value beside the bar; the root keeps its progressbar role and values. */
  showValue?: boolean
  value?: number
  /** With `showValue`, the visible value and `aria-valuetext`. Defaults to the rounded percentage. */
  valueLabel?: string
}

export const Progress = ({
  className,
  liquid = false,
  max = 100,
  showValue = false,
  value = 0,
  valueLabel,
  ...props
}: ProgressProps) => {
  const { max: safeMax, percentage, value: safeValue } = normalizeLumenProgress(max, value)
  // An empty label falls back to the percentage, as in Elements, instead of an empty aria-valuetext.
  const label = valueLabel === '' ? undefined : valueLabel
  const bar = <span className="ui-progress__bar" data-slot="progress-indicator" style={{ width: `${percentage}%` }} />

  return (
    <div
      aria-valuemax={safeMax}
      aria-valuemin={0}
      aria-valuenow={safeValue}
      aria-valuetext={showValue ? label : undefined}
      className={composeClassName('ui-progress', showValue && 'ui-progress--with-value', className)}
      role="progressbar"
      {...props}
      {...(liquid ? { 'data-ui-liquid': 'true' } : undefined)}
    >
      {showValue ? (
        <>
          <span className="ui-progress__track">{bar}</span>
          <span aria-hidden="true" className="ui-progress__value">
            {label ?? `${Math.round(percentage)}%`}
          </span>
        </>
      ) : (
        bar
      )}
    </div>
  )
}

export interface SeparatorProps extends ComponentPropsWithRef<'hr'> {
  orientation?: Orientation
}

export const Separator = ({ className, orientation = 'horizontal', ...props }: SeparatorProps) => (
  <hr
    aria-orientation={orientation}
    className={composeClassName('ui-separator', `ui-separator--${orientation}`, className)}
    data-orientation={orientation}
    {...props}
  />
)

export interface SkeletonProps extends ComponentPropsWithRef<'div'> {
  /** `shimmer` (default) keeps the existing sweep; `pulse` fades; `none` is static. */
  animation?: LumenSkeletonAnimation
  /** Pixels for numbers, or a CSS length such as `0.75rem` or `60%`. */
  height?: LumenSkeletonSize
  /**
   * Set when the Skeleton wraps the real content: `false` hides the content and sizes the
   * placeholder from it, and `true` crossfades the content in. Leave it unset for a plain placeholder.
   */
  loaded?: boolean
  /** Override the theme fill. Dots uses a stationary grid and other themes use a solid fill. */
  pattern?: LumenSkeletonPattern
  shape?: LumenSkeletonShape
  width?: LumenSkeletonSize
}

export const Skeleton = ({
  animation,
  'aria-hidden': ariaHidden,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
  height,
  loaded,
  pattern,
  role,
  shape,
  style,
  width,
  ...props
}: SkeletonProps) => {
  const state = resolveLumenSkeletonState(loaded)
  const semantics = resolveLumenSkeletonSemantics({ ariaHidden, ariaLabel, ariaLabelledby, role }, state)
  const resolvedShape = resolveLumenSkeletonShape(shape)
  const resolvedAnimation = resolveLumenSkeletonAnimation(animation)

  const skeletonStyle: LumenCSSProperties = {
    '--ui-skeleton-height': resolveLumenSkeletonSize(height),
    '--ui-skeleton-width': resolveLumenSkeletonSize(width),
    ...style
  }

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets its loading role from a conditional role, which this rule can't resolve.
    <div
      aria-hidden={ariaHidden ?? (semantics.ariaHidden ? true : undefined)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      className={composeClassName(
        'ui-skeleton',
        resolvedShape !== 'rectangle' && `ui-skeleton--${resolvedShape}`,
        resolveLumenSkeletonPattern(pattern) === 'dots' && 'ui-skeleton--dots',
        pattern === 'solid' && 'ui-skeleton--solid',
        resolvedAnimation === 'pulse' && 'ui-skeleton--pulse',
        resolvedAnimation === 'none' && 'ui-skeleton--static',
        className
      )}
      data-state={state}
      role={role ?? semantics.role}
      style={skeletonStyle}
      {...props}
    />
  )
}

/** Whether an optional slot prop renders anything. */
const hasSlotContent = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false

export interface SiteFooterProps extends ComponentPropsWithRef<'footer'> {
  /** Logo lockup and a short description shown before the navigation groups. */
  brand?: ReactNode
  /** Copyright and credit line, such as "© 2026 Acme. Built with Lumen." It opens the bottom row. */
  colophon?: ReactNode
  /** Legal links and notices in the bottom row, after the colophon. */
  legal?: ReactNode
  /** Accessible name of the footer navigation landmark. */
  navLabel?: string
}

/** Website footer. Pass navigation groups as children, usually one `SiteFooterGroup` each. */
export const SiteFooter = ({
  brand,
  children,
  className,
  colophon,
  legal,
  navLabel = 'Footer',
  ...props
}: SiteFooterProps) => {
  const hasBrand = hasSlotContent(brand)
  const hasNavigation = hasSlotContent(children)
  const hasColophon = hasSlotContent(colophon)

  return (
    <footer className={composeClassName('ui-site-footer', className)} data-slot="site-footer" {...props}>
      <div className="ui-site-footer__inner" data-slot="site-footer-inner">
        {hasBrand || hasNavigation ? (
          <div className="ui-site-footer__top" data-slot="site-footer-top">
            {hasBrand ? (
              <div className="ui-site-footer__brand" data-slot="site-footer-brand">
                {brand}
              </div>
            ) : null}
            {hasNavigation ? (
              <nav
                aria-label={resolveLumenOptionalText(navLabel) ?? 'Footer'}
                className="ui-site-footer__nav"
                data-slot="site-footer-nav"
              >
                {children}
              </nav>
            ) : null}
          </div>
        ) : null}
        {hasColophon || hasSlotContent(legal) ? (
          <div className="ui-site-footer__legal" data-slot="site-footer-legal">
            {hasColophon ? (
              <div className="ui-site-footer__colophon" data-slot="site-footer-colophon">
                {colophon}
              </div>
            ) : null}
            {legal}
          </div>
        ) : null}
      </div>
    </footer>
  )
}

export interface SiteFooterGroupProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** Heading element for the title. Defaults to 2; other values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /** Renders each link as a list item in place of `children`. Unsafe or unlabeled links are omitted. */
  links?: readonly LumenSiteFooterLink[]
  /** The group heading, such as "Product". */
  title: ReactNode
}

/**
 * A titled list of links in a `SiteFooter`. Pass `links`, or `<li>` items as children for links
 * that need more than an href and a label.
 */
export const SiteFooterGroup = ({
  children,
  className,
  headingLevel,
  links,
  title,
  ...props
}: SiteFooterGroupProps) => (
  <div className={composeClassName('ui-site-footer__group', className)} data-slot="site-footer-group" {...props}>
    {createElement(
      `h${resolveLumenHeadingLevel(headingLevel, 2)}`,
      { className: 'ui-site-footer__group-title', 'data-slot': 'site-footer-group-title' },
      title
    )}
    <ul className="ui-site-footer__group-list" data-slot="site-footer-group-list">
      {links
        ? resolveLumenSiteFooterLinks(links).map(link => (
            <li key={`${link.href} ${link.label}`}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))
        : children}
    </ul>
  </div>
)

export interface AppHeaderProps extends ComponentPropsWithRef<'header'> {
  /** Trailing controls such as search, notifications, or the account menu. */
  actions?: ReactNode
  /** Leading control, usually the sidebar trigger. */
  leading?: ReactNode
  /** Badges, StatusDot, or metadata. Wraps below the title on narrow widths. */
  status?: ReactNode
  /** Keep the bar pinned to the top of its scroll container. */
  sticky?: boolean
}

/** Top bar of an application shell. Children are the title or context, such as a Breadcrumb. */
export const AppHeader = ({
  actions,
  children,
  className,
  leading,
  status,
  sticky = false,
  ...props
}: AppHeaderProps) => (
  <header
    className={composeClassName('ui-app-header', sticky && 'ui-app-header--sticky', className)}
    data-slot="app-header"
    data-sticky={sticky ? 'true' : 'false'}
    {...props}
  >
    {hasSlotContent(leading) ? (
      <div className="ui-app-header__leading" data-slot="app-header-leading">
        {leading}
      </div>
    ) : null}
    <div className="ui-app-header__title" data-slot="app-header-title">
      {children}
    </div>
    {hasSlotContent(status) ? (
      <div className="ui-app-header__status" data-slot="app-header-status">
        {status}
      </div>
    ) : null}
    {hasSlotContent(actions) ? (
      <div className="ui-app-header__actions" data-slot="app-header-actions">
        {actions}
      </div>
    ) : null}
  </header>
)

export interface PageNavProps extends Omit<ComponentPropsWithRef<'nav'>, 'children'> {
  /** Localized landmark name and direction labels. `aria-label` overrides `labels.label`. */
  labels?: LumenPageNavLabels
  /** The following page in the series. Unsafe or untitled links are omitted. */
  next?: LumenPageNavLink
  /** Optional position text, such as "Part 2 of 5". */
  position?: string
  /** The preceding page in the series. Unsafe or untitled links are omitted. */
  previous?: LumenPageNavLink
}

const pageNavArrows = { next: ArrowRight, previous: ArrowLeft } as const

/** Previous and next links between pages of a series. Pure layout; renders on the server. */
export const PageNav = ({
  'aria-label': ariaLabel,
  className,
  labels,
  next,
  position,
  previous,
  ...props
}: PageNavProps) => {
  const copy = resolveLumenPageNavLabels(labels)
  const positionText = resolveLumenOptionalText(position)

  const sides = [
    { direction: 'previous', label: copy.previous, link: resolveLumenPageNavLink(previous), rel: 'prev' },
    { direction: 'next', label: copy.next, link: resolveLumenPageNavLink(next), rel: 'next' }
  ] as const

  return (
    <nav
      aria-label={resolveLumenOptionalText(ariaLabel) ?? copy.label}
      className={composeClassName('ui-page-nav', className)}
      data-slot="page-nav"
      {...props}
    >
      {positionText ? (
        <p className="ui-page-nav__position" data-slot="page-nav-position">
          {positionText}
        </p>
      ) : null}
      {sides.map(side =>
        side.link ? (
          <a
            className="ui-page-nav__link"
            data-direction={side.direction}
            data-slot={`page-nav-${side.direction}`}
            href={side.link.href}
            key={side.direction}
            rel={side.rel}
          >
            <span className="ui-page-nav__direction">
              {renderCatalogIconSvg(pageNavArrows[side.direction], 'ui-page-nav__icon')}
              <span>{side.label}</span>
            </span>
            <span className="ui-page-nav__title">{side.link.title}</span>
          </a>
        ) : null
      )}
    </nav>
  )
}

export type StatusDotTone = 'brand' | 'current' | 'danger' | 'neutral' | 'success' | 'warning'

export interface StatusDotProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** Accessible name. Omit when nearby text already states the status. */
  label?: string
  /** Animate a soft ring around the dot. Suppressed when the user prefers reduced motion. */
  pulse?: boolean
  /** Semantic color. `current` follows the surrounding text or Badge variant. */
  tone?: StatusDotTone
}

export const StatusDot = ({ className, label, pulse = false, tone = 'current', ...props }: StatusDotProps) => {
  const resolvedLabel = resolveLumenOptionalText(label)

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the dot gets role="img" whenever it is labelled, from a conditional role this rule can't resolve.
    <span
      aria-hidden={resolvedLabel ? undefined : true}
      aria-label={resolvedLabel}
      className={composeClassName(
        'ui-status-dot',
        tone !== 'current' && `ui-status-dot--${tone}`,
        pulse && 'ui-status-dot--pulse',
        className
      )}
      data-tone={tone}
      role={resolvedLabel ? 'img' : undefined}
      {...props}
    />
  )
}

const hasHeaderContent = (value: ReactNode): boolean =>
  typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null && value !== false

interface HeaderLayoutProps {
  actions?: ReactNode
  /** Extra content under the header, such as a meta row or tabs. */
  children?: ReactNode
  /** Supporting sentence under the title. */
  description?: ReactNode
  /** Short context label above the title. */
  eyebrow?: ReactNode
  /** Heading element for the title. Invalid values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /** Icon or avatar tile before the text. */
  leading?: ReactNode
  title: ReactNode
}

const headerLayoutClassNames = {
  'page-header': {
    actions: 'ui-page-header__actions',
    body: 'ui-page-header__body',
    content: 'ui-page-header__content',
    description: 'ui-page-header__description',
    eyebrow: 'ui-eyebrow ui-page-header__eyebrow',
    leading: 'ui-page-header__leading',
    title: 'ui-page-header__title'
  },
  'section-header': {
    actions: 'ui-section-header__actions',
    body: 'ui-section-header__body',
    content: 'ui-section-header__content',
    description: 'ui-section-header__description',
    eyebrow: 'ui-eyebrow ui-section-header__eyebrow',
    leading: 'ui-section-header__leading',
    title: 'ui-section-header__title'
  }
} as const

interface HeaderLayoutPartsProps extends HeaderLayoutProps {
  help?: ReactNode
  count?: ReactNode
  level: LumenHeadingLevel
  part: keyof typeof headerLayoutClassNames
}

const HeaderLayoutParts = ({
  actions,
  children,
  count,
  description,
  eyebrow,
  help,
  leading,
  level,
  part,
  title
}: HeaderLayoutPartsProps) => {
  const classNames = headerLayoutClassNames[part]

  return (
    <>
      {hasHeaderContent(leading) && (
        <div className={classNames.leading} data-slot={`${part}-leading`}>
          {leading}
        </div>
      )}
      <div className={classNames.content} data-slot={`${part}-content`}>
        {hasHeaderContent(eyebrow) && (
          <p className={classNames.eyebrow} data-slot={`${part}-eyebrow`}>
            {eyebrow}
          </p>
        )}
        {createElement(`h${level}`, { className: classNames.title, 'data-slot': `${part}-title` }, title, count)}
        {hasHeaderContent(description) && (
          <p className={classNames.description} data-slot={`${part}-description`}>
            {description}
          </p>
        )}
        {help}
      </div>
      {hasHeaderContent(actions) && (
        <div className={classNames.actions} data-slot={`${part}-actions`}>
          {actions}
        </div>
      )}
      {hasHeaderContent(children) && (
        <div className={classNames.body} data-slot={`${part}-body`}>
          {children}
        </div>
      )}
    </>
  )
}

export interface PageHeaderProps
  extends HeaderLayoutProps,
    Omit<ComponentPropsWithRef<'header'>, 'children' | 'title'> {}

/** Top of a page or app view: eyebrow, title, description, actions, and optional leading tile. */
export const PageHeader = ({
  actions,
  children,
  className,
  description,
  eyebrow,
  headingLevel,
  leading,
  title,
  ...props
}: PageHeaderProps) => (
  <header className={composeClassName('ui-page-header', className)} data-slot="page-header" {...props}>
    <HeaderLayoutParts
      actions={actions}
      description={description}
      eyebrow={eyebrow}
      leading={leading}
      level={resolveLumenHeadingLevel(headingLevel, 1)}
      part="page-header"
      title={title}
    >
      {children}
    </HeaderLayoutParts>
  </header>
)

export interface SectionHeaderProps extends PageHeaderProps {
  /** Contextual help with a localized trigger. Blank help omits the disclosure. */
  help?: string
  helpLabel?: string
  helpMode?: 'inline' | 'popover'
  /** Visual hierarchy independent of headingLevel. Defaults to md. */
  size?: LumenSectionHeaderSize
  /** Neutral count after the title, read as "Title (count)" by assistive technology. */
  count?: number | string
}

const SectionHelp = ({ inline, label, text }: NonNullable<ReturnType<typeof resolveLumenSectionHelp>>) => {
  const id = useId()

  return (
    <div className="ui-section-header__help" data-slot="section-header-help">
      {inline ? (
        <details>
          <summary>{label}</summary>
          <p>{text}</p>
        </details>
      ) : (
        <>
          <button type="button" popoverTarget={id}>
            {label}
          </button>
          <div id={id} popover="auto">
            {text}
          </div>
        </>
      )}
    </div>
  )
}

/** Heading row for a section inside a page, with an optional neutral count. */
export const SectionHeader = ({
  actions,
  children,
  className,
  count,
  description,
  eyebrow,
  headingLevel,
  help,
  helpLabel,
  helpMode,
  leading,
  size,
  title,
  ...props
}: SectionHeaderProps) => {
  const hint = resolveLumenSectionHelp(help, helpLabel, helpMode)
  const countText = count === undefined ? '' : String(count).trim()

  return (
    <header
      className={composeClassName(
        'ui-section-header',
        resolveLumenSectionHeaderSize(size) === 'sm' && 'ui-section-header--sm',
        className
      )}
      data-slot="section-header"
      {...props}
    >
      <HeaderLayoutParts
        actions={actions}
        count={
          countText ? (
            <span className="ui-section-header__count" data-slot="section-header-count">
              <span className="ui-sr-only"> (</span>
              {countText}
              <span className="ui-sr-only">)</span>
            </span>
          ) : undefined
        }
        description={description}
        eyebrow={eyebrow}
        help={hint && <SectionHelp {...hint} />}
        leading={leading}
        level={resolveLumenHeadingLevel(headingLevel, 2)}
        part="section-header"
        title={title}
      >
        {children}
      </HeaderLayoutParts>
    </header>
  )
}

export interface WorkspacePanelProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** Controls at the end of the header, such as a filter or a primary action. */
  actions?: ReactNode
  /** The panel's content. */
  children?: ReactNode
  /** Supporting sentence under the title. */
  description?: ReactNode
  /** Heading element for the title. Defaults to 2; invalid values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /**
   * `rail` places the header beside the body once the panel itself is 56rem wide, so give it a
   * width from its parent. `stack` keeps the header above the body at every width.
   * @default "stack"
   */
  layout?: LumenWorkspacePanelLayout
  /** Spaces a group of controls or cards inside the body. */
  padded?: boolean
  /** Panel title, which names the panel. */
  title: ReactNode
}

/** A titled panel that groups a heading, optional controls and the content they describe. */
export const WorkspacePanel = ({
  actions,
  children,
  className,
  description,
  headingLevel,
  id,
  layout,
  padded = false,
  title,
  ...props
}: WorkspacePanelProps) => {
  const generatedId = useId()
  const titleId = `${id ?? generatedId}-title`

  return (
    <section
      aria-labelledby={titleId}
      className={composeClassName('ui-workspace-panel', className)}
      data-layout={resolveLumenWorkspacePanelLayout(layout)}
      data-slot="workspace-panel"
      id={id}
      {...props}
    >
      <header className="ui-workspace-panel__header" data-slot="workspace-panel-header">
        <div className="ui-workspace-panel__heading" data-slot="workspace-panel-heading">
          {createElement(
            `h${resolveLumenHeadingLevel(headingLevel, 2)}`,
            { className: 'ui-workspace-panel__title', 'data-slot': 'workspace-panel-title', id: titleId },
            title
          )}
          {hasHeaderContent(description) && (
            <p className="ui-workspace-panel__description" data-slot="workspace-panel-description">
              {description}
            </p>
          )}
        </div>
        {hasHeaderContent(actions) && (
          <div className="ui-workspace-panel__actions" data-slot="workspace-panel-actions">
            {actions}
          </div>
        )}
      </header>
      <div className={composeClassName(...getLumenWorkspacePanelBodyClasses(padded))} data-slot="workspace-panel-body">
        {children}
      </div>
    </section>
  )
}

export interface HeroProps extends Omit<ComponentPropsWithRef<'section'>, 'children' | 'title'> {
  actions?: ReactNode
  /** Media or visual. Sits beside the copy on wide `split` containers and below it otherwise. */
  aside?: ReactNode
  /** Extra content under the copy. */
  children?: ReactNode
  /** Supporting paragraph under the title. */
  description?: ReactNode
  /** Short context label above the title. */
  eyebrow?: ReactNode
  /** Small block under the actions, such as an InstallCommand. Rendered in a `<div>`. */
  footnote?: ReactNode
  /** Heading element for the title. Defaults to 1; invalid values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  layout?: LumenHeroLayout
  title: ReactNode
}

/** Landing hero labelled by its own heading. Works without client JavaScript. */
export const Hero = ({
  actions,
  aside,
  children,
  className,
  description,
  eyebrow,
  footnote,
  headingLevel,
  id,
  layout,
  title,
  ...props
}: HeroProps) => {
  const generatedId = useId()
  const titleId = `${id ?? generatedId}-title`
  const resolvedLayout = resolveLumenHeroLayout(layout)

  return (
    <section
      aria-labelledby={titleId}
      className={composeClassName('ui-hero', `ui-hero--${resolvedLayout}`, className)}
      data-layout={resolvedLayout}
      data-slot="hero"
      id={id}
      {...props}
    >
      <div className="ui-hero__content" data-slot="hero-content">
        {hasHeaderContent(eyebrow) && (
          <p className="ui-eyebrow ui-hero__eyebrow" data-slot="hero-eyebrow">
            {eyebrow}
          </p>
        )}
        {createElement(
          `h${resolveLumenHeadingLevel(headingLevel, 1)}`,
          { className: 'ui-hero__title', 'data-slot': 'hero-title', id: titleId },
          title
        )}
        {hasHeaderContent(description) && (
          <p className="ui-hero__description" data-slot="hero-description">
            {description}
          </p>
        )}
        {hasHeaderContent(actions) && (
          <div className="ui-hero__actions" data-slot="hero-actions">
            {actions}
          </div>
        )}
        {hasHeaderContent(footnote) && (
          <div className="ui-hero__footnote" data-slot="hero-footnote">
            {footnote}
          </div>
        )}
        {hasHeaderContent(children) && (
          <div className="ui-hero__body" data-slot="hero-body">
            {children}
          </div>
        )}
      </div>
      {hasHeaderContent(aside) && (
        <div className="ui-hero__aside" data-slot="hero-aside">
          {aside}
        </div>
      )}
    </section>
  )
}

export interface StepsProps extends Omit<ComponentPropsWithRef<'ol'>, 'start'> {
  /** `list` stacks numbered steps; `rail` adds a vertical connector between markers. */
  layout?: LumenStepsLayout
  /** First number shown. Maps to the native `start` attribute and the visual markers. */
  start?: number
}

/** Numbered documentation or quick-start steps. Use Stepper for multi-step task progress. */
export const Steps = ({ className, layout, start, style, ...props }: StepsProps) => {
  const resolvedLayout = resolveLumenStepsLayout(layout)
  const resolvedStart = resolveLumenStepsStart(start)
  const counterOffset = resolveLumenStepsCounterOffset(start)
  const offsetStyle: LumenCSSProperties = { ...style, '--ui-steps-offset': counterOffset }
  const stepsStyle = counterOffset === undefined ? style : offsetStyle

  return (
    <ol
      className={composeClassName('ui-steps', `ui-steps--${resolvedLayout}`, className)}
      data-layout={resolvedLayout}
      data-slot="steps"
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none.
      role="list"
      start={resolvedStart === 1 ? undefined : resolvedStart}
      style={stepsStyle}
      {...props}
    />
  )
}

export interface StepsItemProps extends Omit<ComponentPropsWithRef<'li'>, 'title'> {
  /** Expose a custom marker to assistive technology when it adds meaning beyond the position. */
  announceMarker?: boolean
  /** Step body: text, a Code block, an InstallCommand, or links. */
  children?: ReactNode
  /** Heading element for the title. Defaults to 3; invalid values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /** Custom marker such as "01", "A", or an icon. Defaults to the step number. */
  marker?: ReactNode
  title: ReactNode
}

/** One step inside Steps. The marker is hidden from screen readers, which already announce the list position. */
export const StepsItem = ({
  announceMarker = false,
  children,
  className,
  headingLevel,
  marker,
  title,
  ...props
}: StepsItemProps) => {
  const hasMarker = hasHeaderContent(marker)

  return (
    <li className={composeClassName('ui-steps__item', className)} data-slot="steps-item" {...props}>
      <span
        aria-hidden={isLumenStepsMarkerHidden({ announceMarker, hasMarker }) ? true : undefined}
        className="ui-steps__marker"
        data-slot="steps-marker"
      >
        {hasMarker ? marker : null}
      </span>
      <div className="ui-steps__content" data-slot="steps-content">
        {hasHeaderContent(title) &&
          createElement(
            `h${resolveLumenHeadingLevel(headingLevel, 3)}`,
            { className: 'ui-steps__title', 'data-slot': 'steps-title' },
            title
          )}
        {hasHeaderContent(children) && (
          <div className="ui-steps__body" data-slot="steps-body">
            {children}
          </div>
        )}
      </div>
    </li>
  )
}

export interface FeatureGridProps extends ComponentPropsWithRef<'ul'> {
  /** Most columns shown on wide containers. Narrow containers drop to fewer columns. */
  columns?: LumenFeatureGridColumns
  /** `plain` lays features on the page; `card` frames each feature in a bordered surface. */
  variant?: LumenFeatureGridVariant
}

/** Responsive list of product features. Each child should be a FeatureGridItem. */
export const FeatureGrid = ({ className, columns, variant, ...props }: FeatureGridProps) => {
  const resolvedColumns = resolveLumenFeatureGridColumns(columns)
  const resolvedVariant = resolveLumenFeatureGridVariant(variant)

  return (
    <ul
      className={composeClassName(
        'ui-feature-grid',
        `ui-feature-grid--columns-${resolvedColumns}`,
        `ui-feature-grid--${resolvedVariant}`,
        className
      )}
      data-columns={resolvedColumns}
      data-slot="feature-grid"
      data-variant={resolvedVariant}
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none.
      role="list"
      {...props}
    />
  )
}

export interface FeatureGridItemProps extends Omit<ComponentPropsWithRef<'li'>, 'title'> {
  /** Extra content under the description, such as secondary links. */
  children?: ReactNode
  /** Supporting sentence under the title. */
  description?: ReactNode
  /** Heading element for the title. Defaults to 3; invalid values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /** Turns the title into a link. In the card variant the whole card becomes the click target. */
  href?: string
  /** Decorative icon above the title. Takes precedence over `index`. */
  icon?: ReactNode
  /** Decorative index such as "01", shown above the title. */
  index?: ReactNode
  title: ReactNode
}

/** One feature inside FeatureGrid. Icon and index markers are decorative. */
export const FeatureGridItem = ({
  children,
  className,
  description,
  headingLevel,
  href,
  icon,
  index,
  title,
  ...props
}: FeatureGridItemProps) => {
  const hasIcon = hasHeaderContent(icon)

  return (
    <li className={composeClassName('ui-feature-grid__item', className)} data-slot="feature-grid-item" {...props}>
      {hasIcon && (
        <span aria-hidden="true" className="ui-feature-grid__icon" data-slot="feature-grid-icon">
          {icon}
        </span>
      )}
      {!hasIcon && hasHeaderContent(index) && (
        <span aria-hidden="true" className="ui-feature-grid__index" data-slot="feature-grid-index">
          {index}
        </span>
      )}
      {createElement(
        `h${resolveLumenHeadingLevel(headingLevel, 3)}`,
        { className: 'ui-feature-grid__title', 'data-slot': 'feature-grid-title' },
        href ? (
          <a className="ui-feature-grid__link" data-slot="feature-grid-link" href={href}>
            {title}
          </a>
        ) : (
          title
        )
      )}
      {hasHeaderContent(description) && (
        <p className="ui-feature-grid__description" data-slot="feature-grid-description">
          {description}
        </p>
      )}
      {hasHeaderContent(children) && (
        <div className="ui-feature-grid__body" data-slot="feature-grid-body">
          {children}
        </div>
      )}
    </li>
  )
}

export interface MeterProps extends ComponentPropsWithRef<'meter'> {
  /** Locale for the numbers in the value text. Defaults to `en`. */
  locale?: string
  /**
   * Draws one mark per slot, such as 5 for "3 of 5 seats". Use whole counts from 2 to 24, normally
   * `max - min`; other values render the continuous bar.
   */
  segments?: number
  /**
   * Accessible value text with `{value}`, `{min}`, and `{max}` placeholders. Segmented meters
   * default to "{value} of {max}"; an explicit `aria-valuetext` wins.
   */
  valueLabel?: string
}

/** Native `<meter>` for a measurement in a known range, with optional quota segments. */
export const Meter = ({ children, className, locale, segments, style, valueLabel, ...props }: MeterProps) => {
  const resolvedSegments = resolveLumenMeterSegments(segments)

  const valueText = resolveLumenMeterValueText({
    locale,
    max: props.max,
    min: props.min,
    segmented: resolvedSegments !== undefined,
    value: props.value,
    valueLabel
  })

  const segmentStyle: LumenCSSProperties = { ...style, '--ui-meter-segments': resolvedSegments }

  return (
    <meter
      aria-valuetext={valueText}
      className={composeClassName('ui-meter', resolvedSegments !== undefined && 'ui-meter--segmented', className)}
      data-segments={resolvedSegments}
      style={resolvedSegments === undefined ? style : segmentStyle}
      {...props}
    >
      {children ?? valueText}
    </meter>
  )
}

export interface FormattedNumberProps
  extends Omit<ComponentPropsWithoutRef<'data'>, 'children' | 'value'>,
    LumenNumberFormatOptions {
  /** Text shown when `value` is not a finite number. */
  fallback?: string
  /** The number. Numeric strings are accepted; anything else renders the fallback. */
  value: number | string
}

/**
 * Display-only number formatted with `Intl.NumberFormat` on the server or client. Renders
 * `<data value>` with the machine-readable number; compact numbers, units, and ambiguous currency
 * symbols add a screen-reader-only long reading.
 */
export const FormattedNumber = ({
  className,
  currency,
  currencyDisplay,
  currencyName,
  fallback = lumenFormattedNumberFallback,
  format,
  locale,
  maximumFractionDigits,
  minimumFractionDigits,
  notation,
  signDisplay,
  unit,
  unitDisplay,
  value,
  ...props
}: FormattedNumberProps) => {
  const formatted = formatLumenNumber(
    value,
    {
      currency,
      currencyDisplay,
      currencyName,
      format,
      locale,
      maximumFractionDigits,
      minimumFractionDigits,
      notation,
      signDisplay,
      unit,
      unitDisplay
    },
    fallback
  )

  const content =
    formatted.accessibleText === undefined ? (
      formatted.text
    ) : (
      <>
        <span aria-hidden="true" data-slot="formatted-number-text">
          {formatted.text}
        </span>
        <span className="ui-sr-only">{formatted.accessibleText}</span>
      </>
    )

  // <data value> carries the machine-readable number; invalid input has none, so it renders a span.
  return createElement(
    formatted.valid ? 'data' : 'span',
    {
      className: composeClassName('ui-formatted-number', className),
      'data-invalid': formatted.valid ? undefined : '',
      'data-slot': 'formatted-number',
      ...props,
      value: formatted.value
    },
    content
  )
}

export interface StatGroupProps extends ComponentPropsWithRef<'div'> {
  /** Joins the Stats into one framed strip with dividers between them. */
  dividers?: boolean
}

/** A responsive row of Stats that wraps on narrow widths. Name the group with `aria-label` or `aria-labelledby`. */
export const StatGroup = ({ className, dividers = false, ...props }: StatGroupProps) => (
  // biome-ignore lint/a11y/useSemanticElements: the group holds read-only stats, not form controls, matching the Astro StatGroup markup.
  <div
    className={composeClassName('ui-stat-group', dividers && 'ui-stat-group--dividers', className)}
    data-dividers={dividers ? '' : undefined}
    data-slot="stat-group"
    role="group"
    {...props}
  />
)

export type SpinnerProps = ComponentPropsWithoutRef<'span'>

export const Spinner = ({
  'aria-hidden': ariaHidden,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
  role,
  ...props
}: SpinnerProps) => {
  const semantics = resolveLumenLoadingSemantics({ ariaHidden, ariaLabel, ariaLabelledby, role })

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets its loading role from a conditional role, which this rule can't resolve.
    <span
      aria-hidden={ariaHidden ?? (semantics.ariaHidden ? true : undefined)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      className={composeClassName('ui-spinner', className)}
      role={role ?? semantics.role}
      {...props}
    />
  )
}

export interface StackProps extends ComponentPropsWithRef<'div'> {
  align?: 'center' | 'end' | 'start' | 'stretch'
  as?: ElementType
  direction?: Orientation
  gap?:
    | '2xl'
    | '3xl'
    | '4xl'
    | '5xl'
    | 'group'
    | 'lg'
    | 'md'
    | 'none'
    | 'page'
    | 'related'
    | 'section'
    | 'sm'
    | 'xl'
    | 'xs'
  justify?: 'between' | 'center' | 'end' | 'start'
  wrap?: boolean
}

export const Stack = ({
  align = 'stretch',
  as = 'div',
  className,
  direction = 'vertical',
  gap = 'group',
  justify = 'start',
  wrap = false,
  ...props
}: StackProps) =>
  createElement(as, {
    className: composeClassName(
      'ui-stack',
      `ui-stack--${direction}`,
      `ui-stack--gap-${gap}`,
      `ui-stack--align-${align}`,
      `ui-stack--justify-${justify}`,
      wrap && 'ui-stack--wrap',
      className
    ),
    'data-direction': direction,
    'data-ui-stack': true,
    ...props
  })

export type TextareaProps = ComponentPropsWithRef<'textarea'>

export const Textarea = ({ className, ref, rows = 4, ...props }: TextareaProps) => (
  <textarea className={composeClassName('ui-textarea', className)} ref={ref} rows={rows} {...props} />
)

export interface TypographyProps extends ComponentPropsWithoutRef<'div'> {
  /** Applies one type role to this text. Omit it for article content with headings and lists. */
  variant?: LumenTextRole
}

export const Typography = ({ className, variant, ...props }: TypographyProps) => {
  const role = normalizeLumenTextRole(variant)

  return <div className={composeClassName('ui-typography', role && `ui-typography--${role}`, className)} {...props} />
}

export interface VisuallyHiddenProps extends ComponentPropsWithRef<'span'> {
  focusable?: boolean
}

export const VisuallyHidden = ({ className, focusable = false, ...props }: VisuallyHiddenProps) => (
  <span
    className={composeClassName('ui-visually-hidden', focusable && 'ui-visually-hidden--focusable', className)}
    data-ui-visually-hidden
    {...props}
  />
)

export type DialogHeaderProps = ComponentPropsWithRef<'header'>
export const DialogHeader = ({ className, ...props }: DialogHeaderProps) => (
  <header {...props} className={composeClassName('ui-dialog-header', className)} data-slot="dialog-header" />
)

export type DialogTitleProps = ComponentPropsWithRef<'h2'> & { as?: 'h2' | 'h3' | 'h4' }
export const DialogTitle = ({ as: Tag = 'h2', className, ...props }: DialogTitleProps) => (
  <Tag {...props} className={composeClassName('ui-dialog-title', className)} data-slot="dialog-title" />
)

export type DialogBodyProps = ComponentPropsWithRef<'div'>
export const DialogBody = ({ className, ...props }: DialogBodyProps) => (
  <div {...props} className={composeClassName('ui-dialog-body', className)} data-slot="dialog-body" />
)

export type DialogFooterProps = ComponentPropsWithRef<'footer'>
export const DialogFooter = ({ className, ...props }: DialogFooterProps) => (
  <footer {...props} className={composeClassName('ui-dialog-footer', className)} data-slot="dialog-footer" />
)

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

export type AttachmentListProps = ComponentPropsWithRef<'ul'>
export const AttachmentList = ({ className, ...props }: AttachmentListProps) => (
  <ul {...props} className={composeClassName('ui-attachment-list', className)} data-slot="attachment-list" />
)

/** Attributes SettingsRow hands to a render-function child so the control is named and described by the row. */
export interface SettingsRowControlProps {
  'aria-describedby': string | undefined
  'aria-labelledby': string
  id: string
}

export interface SettingsRowProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'title'> {
  /**
   * The control at the end of the row. Pass a function to receive `id`, `aria-labelledby`,
   * and `aria-describedby` and spread them on the control, so the row names and describes it.
   */
  children?: ((control: SettingsRowControlProps) => ReactNode) | ReactNode
  /** Id of the control. The label points at it with `for`, and the label and description ids derive from it. */
  controlId?: string
  /** Supporting sentence under the label, exposed as `${controlId}-description`. */
  description?: ReactNode
  /** Visible label. It becomes the accessible name of the control. */
  label: ReactNode
  /** Icon or graphic before the text. Mark decorative icons as hidden. */
  leading?: ReactNode
}

const resolveSettingsRowControl = (
  children: SettingsRowProps['children'],
  ids: LumenSettingsRowIds,
  prefix: string,
  hasDescription: boolean
): { control: ReactNode; controlId: string | undefined } => {
  if (typeof children !== 'function') return { control: children, controlId: ids.controlId }

  const controlId = ids.controlId ?? `${prefix}-control`

  return {
    control: children({
      'aria-describedby': hasDescription ? ids.descriptionId : undefined,
      'aria-labelledby': ids.labelId,
      id: controlId
    }),
    controlId
  }
}

/** A label and description on the start side with a control on the end side. Stacks in narrow containers. */
export const SettingsRow = ({
  children,
  className,
  controlId,
  description,
  id,
  label,
  leading,
  ...props
}: SettingsRowProps) => {
  const generatedId = useId()
  const prefix = id ?? generatedId
  const ids = resolveLumenSettingsRowIds(controlId, prefix)
  const hasDescription = hasHeaderContent(description)
  const resolved = resolveSettingsRowControl(children, ids, prefix, hasDescription)
  const labelProps = { className: 'ui-settings-row__label', 'data-slot': 'settings-row-label', id: ids.labelId }

  return (
    <div className={composeClassName('ui-settings-row', className)} data-slot="settings-row" id={id} {...props}>
      {hasSlotContent(leading) ? (
        <div className="ui-settings-row__leading" data-slot="settings-row-leading">
          {leading}
        </div>
      ) : null}
      <div className="ui-settings-row__content" data-slot="settings-row-content">
        {resolved.controlId ? (
          <label {...labelProps} htmlFor={resolved.controlId}>
            {label}
          </label>
        ) : (
          <span {...labelProps}>{label}</span>
        )}
        {hasDescription ? (
          <p className="ui-settings-row__description" data-slot="settings-row-description" id={ids.descriptionId}>
            {description}
          </p>
        ) : null}
      </div>
      {hasHeaderContent(resolved.control) ? (
        <div className="ui-settings-row__control" data-slot="settings-row-control">
          {resolved.control}
        </div>
      ) : null}
    </div>
  )
}

export interface SidebarItemProps extends Omit<ComponentPropsWithRef<'a'>, 'children'> {
  /** Trailing count or short status, read as "Label (badge)" by assistive technology. */
  badge?: number | string
  /** Marks the link as the current page with `aria-current="page"` and selected styling. */
  current?: boolean
  /** Secondary line under the label. */
  description?: ReactNode
  /** Renders the link without `href`, with `aria-disabled="true"`, so it cannot navigate or take focus. */
  disabled?: boolean
  /** Leading icon. It is hidden from assistive technology because the label names the link. */
  icon?: ReactNode
  /** Visible link text. */
  label: ReactNode
}

/** A navigation link for Sidebar with an optional icon, a two-line label, and a trailing count. */
export const SidebarItem = ({
  badge,
  className,
  current = false,
  description,
  disabled = false,
  href,
  icon,
  label,
  ...props
}: SidebarItemProps) => {
  const link = resolveLumenSidebarItemLink({ current, disabled, href })
  const badgeText = resolveLumenSidebarItemBadge(badge)

  return (
    <a
      aria-current={link['aria-current']}
      aria-disabled={link['aria-disabled']}
      className={composeClassName('ui-sidebar-item', className)}
      data-slot="sidebar-item"
      href={link.href}
      role={link.role}
      {...props}
    >
      {hasSlotContent(icon) ? (
        <span aria-hidden="true" className="ui-sidebar-item__icon" data-slot="sidebar-item-icon">
          {icon}
        </span>
      ) : null}
      <span className="ui-sidebar-item__text" data-slot="sidebar-item-text">
        <span className="ui-sidebar-item__label" data-slot="sidebar-item-label">
          {label}
        </span>
        {hasHeaderContent(description) ? (
          <span className="ui-sidebar-item__description" data-slot="sidebar-item-description">
            {description}
          </span>
        ) : null}
      </span>
      {badgeText ? (
        <span className="ui-sidebar-item__badge" data-slot="sidebar-item-badge">
          <span className="ui-sr-only"> (</span>
          {badgeText}
          <span className="ui-sr-only">)</span>
        </span>
      ) : null}
    </a>
  )
}
