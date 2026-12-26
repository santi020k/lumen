// @vitest-environment jsdom

import type { ReactElement } from 'react'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it, vi } from 'vitest'

import * as LumenReact from './index.js'
import {
  Accordion,
  type AccordionProps,
  Alert,
  type AlertProps,
  AnimatedNumber,
  Button,
  type ButtonProps,
  Calendar,
  Card,
  type CardProps,
  Code,
  DataTable,
  DatePicker,
  DateRangePicker,
  Dialog,
  type DialogProps,
  DropdownMenu,
  Empty,
  type EmptyProps,
  Field,
  type FieldProps,
  Input,
  InputOTP,
  type InputProps,
  KanbanBoard,
  type KanbanBoardProps,
  KanbanColumn,
  type KanbanColumnProps,
  lumenComponentNames,
  Popover,
  Resizable,
  RevealGroup,
  ScrollProgress,
  type ScrollProgressProps,
  ScrollReveal,
  Select,
  Stat,
  type StatProps,
  Table,
  type TableProps,
  ToastProvider,
  useCalendar,
  useContextMenu,
  useDateRangePicker,
  useDialog,
  useDropdownMenu,
  useFormValidation,
  useInputOTP,
  useKanban,
  usePopover,
  useResizable,
  useRichTextEditor,
  useSchedule,
  useSelect,
  useTabs,
  useThemeBuilder,
  useToast,
  useTooltip,
  VirtualList,
  Watermark
} from './index.js'

const renderComponent = (component: unknown, props: Record<string, unknown> = {}, ref: unknown = null): unknown =>
  (component as (componentProps: Record<string, unknown>) => unknown)({
    ...props,
    ...(ref ? { ref } : {})
  })

// Props a catalog component documents as required. Every other component renders without props.
const requiredCatalogProps: Partial<Record<(typeof lumenComponentNames)[number], Record<string, unknown>>> = {
  // Popconfirm requires one trigger element, or text and number children.
  Popconfirm: { children: 'Delete' },
  // SearchDialog names the dialog its triggers open; SearchDialogTrigger names that dialog and a fallback page.
  SearchDialog: { id: 'site-search' },
  SearchDialogTrigger: { fallbackHref: '/search/', target: 'site-search' },
  // SidebarTrigger names the Sidebar it opens.
  SidebarTrigger: { target: 'app-nav' }
}

const requiredElement = <Value>(value: Value | undefined): Value => {
  if (value === undefined) throw new Error('Expected a rendered DataTable element.')

  return value
}

const withHookDispatcher = <Value>(callback: () => Value): Value => {
  if (!('__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE' in React)) {
    throw new Error('The React hook dispatcher is unavailable')
  }

  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE

  if (!internals || typeof internals !== 'object' || !('H' in internals)) {
    throw new Error('The React hook dispatcher has an unexpected shape')
  }

  const previousDispatcher = internals.H
  const states: unknown[] = []
  const refs: { current: unknown }[] = []
  let stateIndex = 0
  let refIndex = 0
  let idIndex = 0

  internals.H = {
    useCallback: (value: unknown) => value,
    use: (context: { _currentValue?: unknown }) => context._currentValue,
    useContext: (context: { _currentValue?: unknown }) => context._currentValue,
    useEffect: () => null,
    useLayoutEffect: () => null,
    useId: () => `test-${++idIndex}`,
    useMemo: (factory: () => unknown) => factory(),
    // Rendering never dispatches, so the reducer only needs its initial state.
    useReducer: (_reducer: unknown, initialArg: unknown, init?: (initialArg: unknown) => unknown) => [
      init ? init(initialArg) : initialArg,
      () => undefined
    ],
    useSyncExternalStore: (_subscribe: unknown, _getSnapshot: unknown, getServerSnapshot: () => unknown) =>
      getServerSnapshot(),
    useRef: (initialValue: unknown) => {
      const index = refIndex++
      refs[index] ??= { current: initialValue }

      return refs[index]
    },
    useState: (initialValue: unknown) => {
      const index = stateIndex++

      states[index] ??= typeof initialValue === 'function' ? (initialValue as () => unknown)() : initialValue

      return [
        states[index],
        (nextValue: unknown) => {
          states[index] =
            typeof nextValue === 'function' ? (nextValue as (previous: unknown) => unknown)(states[index]) : nextValue
        }
      ]
    }
  }

  try {
    return callback()
  } finally {
    internals.H = previousDispatcher
  }
}

const requireElement = <ElementType extends Element>(
  root: ParentNode,
  selector: string,
  elementType: new () => ElementType
): ElementType => {
  const element = root.querySelector(selector)

  if (!(element instanceof elementType)) throw new Error(`Expected test fixture matching ${selector}.`)

  return element
}

const replaceElementFromPoint = (callback: (x: number, y: number) => Element | null): (() => void) => {
  const descriptor = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')

  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: callback
  })

  return () => {
    if (descriptor) Object.defineProperty(document, 'elementFromPoint', descriptor)
    else Reflect.deleteProperty(document, 'elementFromPoint')
  }
}

const makeDateRangeInput = (value: string): HTMLInputElement => {
  const input: {
    closest: (selector: string) => HTMLElement | null
    max: string | undefined
    min: string | undefined
    removeAttribute: (name: string) => void
    value: string
  } = {
    closest: vi.fn(() => null),
    max: '',
    min: '',
    removeAttribute: vi.fn((name: string) => {
      if (name === 'max') input.max = undefined
      if (name === 'min') input.min = undefined
    }),
    value
  }

  return input as unknown as HTMLInputElement
}

describe('@santi020k/lumen-react', () => {
  it('exports one React component for every shared catalog name', () => {
    for (const componentName of lumenComponentNames) {
      // biome-ignore lint/performance/noDynamicNamespaceImportAccess: the test checks every catalog export by name; tree shaking does not apply to tests.
      expect(LumenReact[componentName]).toBeTypeOf('function')
    }
  })

  it('renders every catalog component with its documented defaults', () => {
    for (const componentName of lumenComponentNames) {
      // biome-ignore lint/performance/noDynamicNamespaceImportAccess: the test checks every catalog export by name; tree shaking does not apply to tests.
      const component = LumenReact[componentName] as unknown

      expect(() =>
        withHookDispatcher(() => renderComponent(component, requiredCatalogProps[componentName]))
      ).not.toThrow()
    }

    expect(() => withHookDispatcher(() => renderComponent(LumenReact.Popconfirm))).toThrow(
      'Popconfirm accepts one trigger element, or text and number children only.'
    )
  })

  it('exports shared metadata', () => {
    expect(lumenComponentNames).toContain('Button')
    expect(lumenComponentNames).toContain('ErrorState')
  })

  it('exposes the shared motion vocabulary on React primitives', () => {
    const scrollReveal = withHookDispatcher(() =>
      ScrollReveal({
        animation: 'slide-up',
        delay: 60,
        duration: 'slow',
        once: false,
        threshold: 0.25
      })
    ) as ReactElement<{
      className?: string
      style?: React.CSSProperties
      'data-ui-reveal-once'?: string
      'data-ui-reveal-threshold'?: number
    }>
    const revealGroup = withHookDispatcher(() =>
      RevealGroup({
        children: 'Steps',
        stagger: 90
      })
    ) as ReactElement<{ className?: string; style?: React.CSSProperties }>
    const animatedNumber = withHookDispatcher(() =>
      AnimatedNumber({
        decimals: 1,
        suffix: '%',
        value: 99.8
      })
    ) as ReactElement<{
      className?: string
      children: ReactElement<{ children: string }>[]
    }>

    expect(scrollReveal.props.className).toContain('ui-motion-duration-slow')
    expect(scrollReveal.props['data-ui-reveal-once']).toBe('false')
    expect(scrollReveal.props['data-ui-reveal-threshold']).toBe(0.25)
    expect(scrollReveal.props.style).toMatchObject({
      '--ui-reveal-delay': '60ms'
    })
    expect(revealGroup.props.className).toContain('ui-reveal-group-slide-up')
    expect(revealGroup.props.style).toMatchObject({
      '--ui-reveal-stagger': '90ms'
    })
    expect(animatedNumber.props.className).toContain('ui-animated-number')
    expect(animatedNumber.props.children[1]?.props.children).toBe('99.8%')
  })

  it('renders an accessible document scroll progress primitive', () => {
    const progress = withHookDispatcher(() =>
      ScrollProgress({
        'aria-label': 'Article progress',
        position: 'bottom'
      })
    ) as ReactElement<{
      'aria-label': string
      'aria-valuenow': number
      className: string
      role: string
    }>

    expect(progress.props['aria-label']).toBe('Article progress')
    expect(progress.props['aria-valuenow']).toBe(0)
    expect(progress.props.className).toBe('ui-scroll-progress ui-scroll-progress--bottom')
    expect(progress.props.role).toBe('progressbar')
  })

  it('maps scroll progress tones to modifier classes and keeps brand markup unchanged', () => {
    const render = (tone?: ScrollProgressProps['tone']) =>
      (withHookDispatcher(() => ScrollProgress(tone ? { tone } : {})) as ReactElement<{ className: string }>).props
        .className

    expect(render()).toBe('ui-scroll-progress')
    expect(render('brand')).toBe('ui-scroll-progress')
    expect(render('danger')).toBe('ui-scroll-progress ui-scroll-progress--danger')
    expect(render('ink')).toBe('ui-scroll-progress ui-scroll-progress--ink')
  })

  it('applies default button classes and type', () => {
    const button = renderComponent(Button, {
      children: 'Save'
    }) as ReactElement<ButtonProps>

    expect(button.props.className).toBe('ui-button ui-button--default ui-button--default-size')
    expect(button.props.type).toBe('button')
  })

  it('renders Button through one child with consumer classes and destination', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Button,
        {
          asChild: true,
          variant: 'secondary'
        },
        React.createElement('a', { className: 'product-link', href: '/projects' }, 'Projects')
      )
    )

    expect(html).toContain('<a ')
    expect(html).toContain('class="ui-button ui-button--secondary ui-button--default-size product-link"')
    expect(html).toContain('href="/projects"')
    expect(html).toContain('data-slot="button"')
    expect(html).toContain('>Projects</span>')
  })

  it('supports the flush accordion variant', () => {
    const accordion = Accordion({
      children: 'Frequently asked questions',
      className: 'custom-accordion',
      variant: 'flush'
    }) as ReactElement<AccordionProps & { 'data-variant': string }>

    expect(accordion.props.className).toBe('ui-accordion ui-accordion--flush custom-accordion')
    expect(accordion.props['data-variant']).toBe('flush')
  })

  it('renders hairline accordions whose items inherit or override the disclosure icon', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        LumenReact.Accordion,
        { icon: 'plus', variant: 'hairline' },
        React.createElement(LumenReact.Collapsible, { open: true }, React.createElement('summary', null, 'Shipping')),
        React.createElement(
          LumenReact.Collapsible,
          { icon: 'chevron' },
          React.createElement('summary', null, 'Returns')
        )
      )
    )

    expect(html).toContain('class="ui-accordion ui-accordion--hairline ui-accordion--icon-plus"')
    expect(html).toContain('data-variant="hairline"')
    expect(html).toContain('<details class="ui-collapsible" data-ui-collapsible="true" open="">')
    expect(html).toContain('class="ui-collapsible ui-collapsible--icon-chevron"')
  })

  it('keeps default disclosure markup unchanged and supports removing the icon', () => {
    expect(renderToStaticMarkup(React.createElement(LumenReact.Accordion))).toBe(
      '<div class="ui-accordion" data-variant="default"></div>'
    )
    expect(renderToStaticMarkup(React.createElement(LumenReact.Accordion, { icon: 'none' }))).toContain(
      'class="ui-accordion ui-accordion--icon-none"'
    )
    expect(
      renderToStaticMarkup(React.createElement(LumenReact.Collapsible, { className: 'faq', icon: 'none' }))
    ).toContain('class="ui-collapsible ui-collapsible--icon-none faq"')
    expect(renderToStaticMarkup(React.createElement(LumenReact.Collapsible))).toContain('class="ui-collapsible"')
  })

  it('supports polymorphic cards and glass surfaces', () => {
    const card = Card({
      as: 'section',
      className: 'custom-card',
      glass: true,
      variant: 'interactive'
    }) as ReactElement<CardProps<'section'> & { uiClassName: string }>

    expect(card.props.as).toBe('section')
    expect(card.props.className).toBe('ui-card--comfortable ui-card--interactive ui-card--glass custom-card')
    expect(card.props['data-variant']).toBe('interactive')
    expect(card.props.uiClassName).toBe('ui-card')
  })

  it('renders Kanban layout and compact empty states', () => {
    const board = KanbanBoard({ 'aria-label': 'Delivery board' }) as ReactElement<
      KanbanBoardProps & { 'data-ui-kanban': boolean }
    >
    const column = KanbanColumn({ value: 'planned' }) as ReactElement<
      KanbanColumnProps & { 'data-ui-kanban-column': string }
    >
    const empty = Empty({ variant: 'compact' }) as ReactElement<EmptyProps>

    expect(board.props.className).toBe('ui-kanban-board ui-kanban')
    expect(board.props['data-ui-kanban']).toBe(true)
    expect(board.props.tabIndex).toBe(0)
    expect(column.props.className).toBe('ui-kanban__column')
    expect(column.props['data-ui-kanban-column']).toBe('planned')
    expect(empty.props.className).toBe('ui-empty ui-empty--compact')
  })

  it('supports a semantic root element and visual variant for stats', () => {
    const stat = Stat({
      as: 'article',
      children: 'Compared with last month',
      className: 'custom-stat',
      label: 'Revenue',
      value: '$42k',
      variant: 'accent'
    }) as ReactElement<StatProps<'article'> & { 'data-variant': string; uiClassName: string }>

    expect(stat.props.as).toBe('article')
    expect(stat.props.className).toBe('ui-stat--accent custom-stat')
    expect(stat.props['data-variant']).toBe('accent')
    expect(stat.props.uiClassName).toBe('ui-stat')
  })

  it('supports glass overlay surfaces', () => {
    const dialog = withHookDispatcher(
      () =>
        Dialog({
          className: 'custom-dialog',
          glass: true,
          layout: 'fullscreen'
        }) as ReactElement<DialogProps & { 'data-layout': string }>
    )

    expect(dialog.props.className).toBe('ui-dialog ui-dialog--fullscreen ui-dialog--glass custom-dialog')
    expect(dialog.props['data-layout']).toBe('fullscreen')
    expect(dialog.props['data-surface']).toBe('glass')
  })

  it('opts dialogs into the responsive bottom-drawer layout', () => {
    const dialog = withHookDispatcher(
      () => Dialog({ layout: 'responsive' }) as ReactElement<DialogProps & { 'data-layout': string }>
    )

    expect(dialog.props.className).toBe('ui-dialog ui-dialog--responsive')
    expect(dialog.props['data-layout']).toBe('responsive')
  })

  it('keeps the centered layout by default', () => {
    const dialog = withHookDispatcher(() => Dialog({}) as ReactElement<DialogProps & { 'data-layout': string }>)

    expect(dialog.props.className).toBe('ui-dialog')
    expect(dialog.props['data-layout']).toBe('centered')
  })

  it('supports glass on structural surfaces', () => {
    const alert = Alert({
      className: 'custom-alert',
      glass: true
    }) as ReactElement<AlertProps>
    const table = withHookDispatcher(() =>
      Table({
        className: 'custom-table',
        glass: true
      })
    ) as ReactElement<TableProps>

    expect(alert.props.className).toBe('ui-alert ui-alert--glass custom-alert')
    expect(table.props.className).toBe('ui-table-wrap ui-table-wrap--glass custom-table')
  })

  it('renders inline and block code primitives', () => {
    const inlineCode = Code({
      children: 'const answer = 42',
      className: 'custom-code'
    }) as ReactElement
    const blockCode = Code({
      code: `
        const answer = "42";
      `,
      copy: true,
      label: 'Example',
      language: 'ts',
      theme: 'santi020k',
      variant: 'block',
      wrap: true
    }) as ReactElement
    const inlineProps = inlineCode.props as Record<string, unknown>
    const blockProps = blockCode.props as Record<string, unknown>
    const blockChildren = blockProps.children as ReactElement[]
    const header = blockChildren[0] as ReactElement<Record<string, unknown>>
    const headerProps = header.props
    const headerChildren = headerProps.children as ReactElement[]
    const copyButton = headerChildren[2] as ReactElement<Record<string, unknown>>
    const copyButtonProps = copyButton.props
    const pre = blockChildren[1] as ReactElement<Record<string, unknown>>
    const codeElement = pre.props.children as ReactElement<Record<string, unknown>>
    const tokenChildren = codeElement.props.children as (ReactElement<Record<string, unknown>> | string)[]
    const keyword = tokenChildren[0] as ReactElement<Record<string, unknown>>
    const stringToken = tokenChildren[6] as ReactElement<Record<string, unknown>>

    expect(inlineCode.type).toBe('code')
    expect(inlineProps.className).toBe('ui-code ui-code--inline custom-code')
    expect(inlineProps['data-code-theme']).toBe('auto')

    expect(blockCode.type).toBe('figure')
    expect(blockProps.className).toBe('ui-code ui-code--block ui-code--wrap')
    expect(blockProps['data-code-theme']).toBe('santi020k')
    expect(blockProps['data-language']).toBe('ts')
    expect(blockProps['data-ui-code']).toBe(true)
    expect(header.type).toBe('figcaption')
    expect(copyButtonProps.copyLabel).toBe('Copy code to clipboard')
    expect(keyword.props.className).toBe('ui-code__token--keyword')
    expect(stringToken.props.className).toBe('ui-code__token--string')
  })

  it('renders a repeatable watermark tile from its content and layout props', () => {
    const watermark = Watermark({
      children: 'Protected content',
      content: 'Draft & review',
      gap: 144,
      rotate: -30
    }) as ReactElement
    const props = watermark.props as Record<string, unknown>
    const style = props.style as Record<string, string>

    expect(style['--ui-watermark-gap']).toBe('144px')
    expect(style['--ui-watermark-image']).toContain('data:image/svg+xml')
    const watermarkImage = decodeURIComponent(style['--ui-watermark-image'] ?? '')

    expect(watermarkImage).toContain('Draft &amp; review')
    expect(watermarkImage).toContain('rotate(-30 72 72)')
    expect(watermarkImage).toContain(
      'font-family="Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"'
    )
    expect(watermarkImage).not.toContain('Montserrat')
  })

  it('defaults inputs to text fields', () => {
    const ref = React.createRef<HTMLInputElement>()
    const input = renderComponent(
      Input,
      {
        className: 'custom-input',
        size: 32
      },
      ref
    ) as ReactElement<InputProps & { ref?: React.Ref<HTMLInputElement> }>

    expect(input.props.className).toBe('ui-input custom-input')
    expect(input.props.ref).toBe(ref)
    expect(input.props.size).toBe(32)
    expect(input.props.type).toBe('text')
  })

  it('renders calendar grid and hidden input', () => {
    const calendar = withHookDispatcher(
      () =>
        Calendar({
          month: '2026-07',
          name: 'delivery',
          value: '2026-07-10'
        }) as ReactElement
    )
    const calendarProps = calendar.props as Record<string, unknown>
    const children = calendarProps.children as ReactElement<Record<string, unknown>>[]
    const [input, header, table] = children

    if (!header || !table) throw new Error('Expected the calendar header and grid')

    const label = (header.props.children as ReactElement<Record<string, unknown>>[])[1]
    const body = (table.props.children as ReactElement<Record<string, unknown>>[])[1]

    if (!body) throw new Error('Expected the calendar body')

    const firstRow = (body.props.children as ReactElement<Record<string, unknown>>[])[0]

    if (!firstRow) throw new Error('Expected a calendar week')

    const firstDay = (firstRow.props.children as ReactElement<Record<string, unknown>>[])[0]

    expect(calendarProps.className).toBe('ui-calendar')
    expect(calendarProps['data-ui-calendar']).toBe(true)
    expect(input?.props.name).toBe('delivery')
    expect(input?.props.value).toBe('2026-07-10')
    expect(label?.props.children).toBe('July 2026')
    expect(table.props.role).toBe('grid')
    expect(firstDay?.props['data-date']).toBe('2026-06-29')
  })

  it('renders DatePicker as a custom Calendar disclosure', () => {
    const picker = withHookDispatcher(
      () =>
        DatePicker({
          'aria-label': 'Launch date',
          defaultValue: '2026-07-24',
          glass: 'subtle'
        }) as ReactElement
    )
    const rootProps = picker.props as Record<string, unknown>
    const children = rootProps.children as ReactElement<Record<string, unknown>>[]
    const native = children[0]
    const control = children[1]
    const controlChildren = control?.props.children as ReactElement<Record<string, unknown>>[]
    const trigger = controlChildren[0]
    const popover = controlChildren[1]
    const calendar = popover?.props.children as ReactElement

    expect(rootProps['data-ui-date-picker']).toBe(true)
    expect(rootProps.className).toBe('ui-date-picker-field ui-date-picker-field--glass ui-glass-subtle')
    expect(rootProps['data-ui-glass-track']).toBe(true)
    expect(native?.props.type).toBe('date')
    expect(native?.props['data-ui-enhanced']).toBe('true')
    expect(native?.props.tabIndex).toBe(-1)
    expect(trigger?.props['aria-label']).toBe('Launch date')
    expect(trigger?.props['aria-expanded']).toBe(false)
    expect(popover?.props.hidden).toBe(true)
    expect(calendar.type).toBe(Calendar)
  })

  it('renders Select glass intensity on its enhanced field wrapper', () => {
    const select = withHookDispatcher(
      () =>
        Select({
          glass: 'strong',
          options: ['Astro', 'React'],
          placeholder: 'Choose a framework'
        }) as ReactElement
    )
    const rootProps = select.props as Record<string, unknown>

    expect(rootProps.className).toBe('ui-select-field ui-select-field--glass ui-glass-strong')
    expect(rootProps['data-ui-glass-track']).toBe(true)
  })

  it('renders DateRangePicker as a synchronized custom range control', () => {
    const range = withHookDispatcher(
      () =>
        DateRangePicker({
          children: 'Range'
        }) as ReactElement
    )
    const rangeProps = range.props as Record<string, unknown>

    expect(rangeProps.className).toBe('ui-date-range-picker')
    expect(rangeProps['data-ui-date-range-picker']).toBe(true)
    expect(rangeProps.onInput).toBeTypeOf('function')
  })

  it('exposes calendar selection helpers', () => {
    const changes: string[] = []
    const calendar = withHookDispatcher(() =>
      useCalendar({
        month: '2026-07',
        onValueChange: value => {
          changes.push(value)
        }
      })
    )

    calendar.selectDate('2026-07-15')

    expect(calendar.month).toBe('2026-07')
    expect(changes).toEqual(['2026-07-15'])
    expect(calendar.previousProps['data-ui-calendar-prev']).toBe(true)
    expect(calendar.nextProps['data-ui-calendar-next']).toBe(true)
  })

  it('renders input OTP as native input plus visual segments', () => {
    const otp = withHookDispatcher(
      () =>
        InputOTP({
          defaultValue: '12a3',
          length: 4,
          name: 'code'
        }) as ReactElement
    )
    const otpProps = otp.props as Record<string, unknown>
    const children = otpProps.children as ReactElement<Record<string, unknown>>[]
    const nativeInput = children[0]
    const segmentsRoot = children[1]
    const segments = segmentsRoot?.props.children as ReactElement<Record<string, unknown>>[]
    const firstSegment = segments[0]
    const firstChar = firstSegment?.props.children as ReactElement<Record<string, unknown>>

    expect(otp.type).toBe('div')
    expect(otpProps.className).toBe('ui-input-otp-field')
    expect(otpProps['data-ui-input-otp']).toBe(true)
    expect(nativeInput?.props.className).toBe('ui-input-otp ui-input-otp__native')
    expect(nativeInput?.props['data-ui-input-otp-native']).toBe(true)
    expect(nativeInput?.props.name).toBe('code')
    expect(nativeInput?.props.value).toBe('123')
    expect(segmentsRoot?.props.className).toBe('ui-input-otp__segments')
    expect(segments).toHaveLength(4)
    expect(firstSegment?.props['data-ui-input-otp-segment']).toBe(true)
    expect(firstChar.props['data-ui-input-otp-char']).toBe(true)
    expect(firstChar.props.children).toBe('1')
  })

  it('exposes input OTP sanitizing props', () => {
    const changes: string[] = []
    const otp = withHookDispatcher(() =>
      useInputOTP({
        length: 4,
        onValueChange: value => {
          changes.push(value)
        }
      })
    )
    const input = {
      ownerDocument: { activeElement: null },
      selectionStart: 6,
      value: '12ab34'
    } as HTMLInputElement
    const inputProps = otp.getInputProps()
    const segmentProps = otp.getSegmentProps(2)

    inputProps.onInput?.({
      currentTarget: input
    } as unknown as Parameters<NonNullable<typeof inputProps.onInput>>[0])

    expect(input.value).toBe('1234')
    expect(changes).toEqual(['1234'])
    expect(segmentProps['data-index']).toBe(2)
    expect(segmentProps['data-ui-input-otp-segment']).toBe(true)
  })

  it('sanitizes input OTP setValue and exposes native input props', () => {
    const changes: string[] = []
    const otp = withHookDispatcher(() =>
      useInputOTP({
        invalid: true,
        length: 4,
        onValueChange: value => {
          changes.push(value)
        }
      })
    )
    const inputProps = otp.getInputProps()

    expect(inputProps.autoComplete).toBe('one-time-code')
    expect(inputProps.maxLength).toBe(4)
    expect(inputProps.className).toBe('ui-input-otp ui-input-otp__native')
    expect(inputProps['data-ui-input-otp-native']).toBe(true)
    expect(inputProps['aria-invalid']).toBe(true)

    expect(otp.setValue('12ab99')).toBe('1299')
    expect(changes).toEqual(['1299'])
  })

  it('renders input OTP segment characters with placeholder padding', () => {
    const otp = withHookDispatcher(() => useInputOTP({ defaultValue: '12', length: 4 }))

    expect(otp.segmentIndexes).toEqual([0, 1, 2, 3])
    expect(otp.getSegmentChar(0)).toBe('1')
    expect(otp.getSegmentChar(1)).toBe('2')
    expect(otp.getSegmentChar(2)).toBe(' ')
  })

  it('exposes form validation and field contracts', () => {
    const field = Field({
      children: 'Email',
      controlId: 'email',
      describedBy: 'email-hint'
    }) as ReactElement<FieldProps>
    const fieldProps = field.props as FieldProps & Record<`data-${string}`, unknown>
    const validation = withHookDispatcher(() => useFormValidation())

    expect(fieldProps.className).toBe('ui-field')
    expect(fieldProps['data-ui-field']).toBe(true)
    expect(fieldProps['data-ui-field-control']).toBe('email')
    expect(fieldProps['data-ui-field-describedby']).toBe('email-hint')
    expect(validation.formProps['data-ui-form']).toBe(true)
    expect(validation.formProps.noValidate).toBe(true)
    expect(validation.validateForm).toBeTypeOf('function')
    expect(validation.validateControl).toBeTypeOf('function')
  })

  it('exposes date range picker syncing props', () => {
    const changes: unknown[] = []
    const picker = withHookDispatcher(() =>
      useDateRangePicker({
        onRangeChange: detail => {
          changes.push(detail)
        }
      })
    )
    const start = makeDateRangeInput('2026-07-10')
    const end = makeDateRangeInput('2026-07-08')
    const startProps = picker.getStartProps()
    const endProps = picker.getEndProps()

    expect(picker.rootProps['data-ui-date-range-picker']).toBe(true)
    expect(startProps.type).toBe('date')
    expect(endProps.type).toBe('date')

    startProps.onChange?.({
      currentTarget: start
    } as unknown as Parameters<NonNullable<typeof startProps.onChange>>[0])
    endProps.onChange?.({
      currentTarget: end
    } as unknown as Parameters<NonNullable<typeof endProps.onChange>>[0])

    expect(end.min).toBe('2026-07-10')
    expect(end.value).toBe('2026-07-10')
    expect(start.max).toBe('2026-07-10')
    expect(changes.at(-1)).toEqual({ end: '2026-07-10', start: '2026-07-10' })
  })

  it('exposes rich text command props and events', () => {
    const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document')
    const execCommand = vi.fn(() => true)
    const commands: string[] = []

    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { execCommand }
    })

    try {
      const editor = withHookDispatcher(() =>
        useRichTextEditor({
          onCommand: detail => {
            commands.push(detail.command)
          }
        })
      )
      const commandProps = editor.getCommandProps('bold', {
        'data-ui-editor-value': 'strong'
      })
      const editableProps = editor.getEditableProps()

      expect(editor.rootProps['data-ui-rich-text-editor']).toBe(true)
      expect(commandProps['data-ui-editor-command']).toBe('bold')
      expect(commandProps.type).toBe('button')
      expect(editableProps['data-ui-rich-text-editable']).toBe(true)
      expect(editableProps.role).toBe('textbox')

      commandProps.onClick?.({
        currentTarget: {
          closest: vi.fn(() => null),
          dataset: { uiEditorValue: 'strong' }
        }
      } as unknown as Parameters<NonNullable<typeof commandProps.onClick>>[0])

      expect(execCommand).toHaveBeenCalledWith('bold', false, 'strong')
      expect(commands).toEqual(['bold'])
    } finally {
      if (documentDescriptor) {
        Object.defineProperty(globalThis, 'document', documentDescriptor)
      } else {
        delete (globalThis as { document?: Document }).document
      }
    }
  })

  it('exposes schedule drag and drop props', () => {
    const changes: unknown[] = []
    const schedule = withHookDispatcher(() =>
      useSchedule({
        onChange: detail => {
          changes.push(detail)
        }
      })
    )
    const root = {
      dataset: {},
      dispatchEvent: vi.fn()
    } as unknown as HTMLElement
    const scheduleEvent = {
      closest: vi.fn(() => root),
      id: 'schedule-planning',
      textContent: 'Planning'
    } as unknown as HTMLElement
    const slot = {
      closest: vi.fn(() => root),
      dataset: {}
    } as unknown as HTMLElement
    const transferData: Record<string, string> = {}
    const dataTransfer = {
      getData: vi.fn((type: string) => transferData[type] ?? ''),
      setData: vi.fn((type: string, value: string) => {
        transferData[type] = value
      })
    }
    const eventProps = schedule.getEventProps('schedule-planning')
    const slotProps = schedule.getSlotProps('friday')

    expect(schedule.rootProps['data-ui-schedule']).toBe(true)
    expect(eventProps['data-ui-schedule-event']).toBe(true)
    expect(eventProps['data-ui-draggable']).toBe(true)
    expect(eventProps.draggable).toBe(true)
    expect(eventProps.id).toBe('schedule-planning')
    expect(slotProps['data-ui-schedule-slot']).toBe('friday')

    eventProps.onDragStart?.({
      currentTarget: scheduleEvent,
      dataTransfer
    } as unknown as Parameters<NonNullable<typeof eventProps.onDragStart>>[0])

    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'schedule-planning')
    expect(root.dataset.uiDragging).toBe('true')

    eventProps.onDragEnd?.({
      currentTarget: scheduleEvent
    } as Parameters<NonNullable<typeof eventProps.onDragEnd>>[0])

    expect(root.dataset.uiDragging).toBeUndefined()

    slotProps.onDragOver?.({
      currentTarget: slot,
      preventDefault: vi.fn()
    } as unknown as Parameters<NonNullable<typeof slotProps.onDragOver>>[0])

    expect(slot.dataset.state).toBe('drag-over')

    slotProps.onDrop?.({
      currentTarget: slot,
      dataTransfer,
      preventDefault: vi.fn()
    } as unknown as Parameters<NonNullable<typeof slotProps.onDrop>>[0])

    expect(slot.dataset.state).toBeUndefined()
    expect(changes).toEqual([{ eventId: 'schedule-planning', slot: 'friday' }])
  })

  it('emits controlled Kanban move requests without moving items', () => {
    const changes: unknown[] = []
    const kanban = withHookDispatcher(() =>
      useKanban({
        onMoveRequest: detail => changes.push(detail)
      })
    )
    const accepted = kanban.requestMove({
      fromColumn: 'inbox',
      input: 'keyboard',
      itemId: 'feedback-1',
      toColumn: 'planned'
    })

    expect(accepted).toBe(true)
    expect(changes).toEqual([
      {
        fromColumn: 'inbox',
        input: 'keyboard',
        itemId: 'feedback-1',
        toColumn: 'planned'
      }
    ])
    expect(kanban.rootRef.current).toBeNull()
  })

  it('scopes Kanban touch drops and clears cancelled pointer state', () => {
    const changes: unknown[] = []
    const kanban = withHookDispatcher(() =>
      useKanban({
        onMoveRequest: detail => changes.push(detail)
      })
    )
    const root = document.createElement('section')
    const foreignRoot = document.createElement('section')

    root.dataset.uiKanban = ''
    root.innerHTML = `
      <div data-ui-kanban-column="inbox">
        <article data-ui-kanban-item="feedback-1">
          <button data-ui-kanban-handle="feedback-1">Move</button>
        </article>
      </div>
      <div data-ui-kanban-column="planned"></div>
    `
    foreignRoot.dataset.uiKanban = ''
    foreignRoot.innerHTML = '<div data-ui-kanban-column="foreign"></div>'
    document.body.append(root, foreignRoot)
    kanban.rootRef.current = root

    const handle = requireElement(root, '[data-ui-kanban-handle]', HTMLButtonElement)
    const item = requireElement(root, '[data-ui-kanban-item]', HTMLElement)
    const planned = requireElement(root, '[data-ui-kanban-column="planned"]', HTMLElement)
    const foreign = requireElement(foreignRoot, '[data-ui-kanban-column]', HTMLElement)

    handle.setPointerCapture = vi.fn()

    let hitTarget: Element = foreign
    const restoreElementFromPoint = replaceElementFromPoint(() => hitTarget)

    const handleProps = kanban.getHandleProps('feedback-1')
    const pointerEvent = (clientX = 20, clientY = 20) =>
      ({
        clientX,
        clientY,
        currentTarget: handle,
        pointerId: 7,
        pointerType: 'touch'
      }) as Parameters<NonNullable<typeof handleProps.onPointerDown>>[0]

    if (
      !handleProps.onPointerCancel ||
      !handleProps.onPointerDown ||
      !handleProps.onPointerMove ||
      !handleProps.onPointerUp
    )
      throw new Error('Expected complete Kanban pointer handlers.')

    try {
      handleProps.onPointerDown(pointerEvent(0, 0))
      handleProps.onPointerMove(pointerEvent())
      handleProps.onPointerUp(pointerEvent())

      expect(changes).toEqual([])
      expect(foreign.dataset.state).toBeUndefined()

      hitTarget = planned
      handleProps.onPointerDown(pointerEvent(0, 0))
      handleProps.onPointerMove(pointerEvent())

      expect(item.dataset.state).toBe('dragging')
      expect(planned.dataset.state).toBe('drop-target')

      handleProps.onPointerCancel(pointerEvent())

      expect(item.dataset.state).toBeUndefined()
      expect(planned.dataset.state).toBeUndefined()

      handleProps.onPointerUp(pointerEvent())
      expect(changes).toEqual([])
    } finally {
      restoreElementFromPoint()
      root.remove()
      foreignRoot.remove()
    }
  })

  it('renders data display runtime contracts', () => {
    const table = withHookDispatcher(() =>
      DataTable({
        columns: [
          { key: 'name', sortable: true },
          { key: 'count', sort: 'number', sortable: true }
        ],
        name: 'rows',
        rows: [
          { count: { sortValue: 2, value: '2' }, id: 'beta', name: 'Beta' },
          { count: { sortValue: 1, value: '1' }, id: 'alpha', name: 'Alpha' }
        ],
        selectable: true
      })
    ) as ReactElement
    const tableProps = table.props as Record<string, unknown> & {
      children: (ReactElement<Record<string, unknown>> | false)[]
    }
    // The first child is the loading status, which stays mounted and is empty unless `loading` is
    // set. The second resets the DataTableView defaults for tables nested inside this one.
    const [loadingStatus, viewReset] = tableProps.children

    if (!loadingStatus || !viewReset) throw new Error('Expected DataTable to render its status and table.')

    const renderedTable = viewReset.props.children as ReactElement<Record<string, unknown>>

    expect(renderToStaticMarkup(loadingStatus)).toBe('<span class="ui-sr-only" role="status"></span>')
    expect(tableProps['aria-busy']).toBeUndefined()
    const tableChildren = renderedTable.props.children as ReactElement<Record<string, unknown>>[]
    const [thead, tbody] = tableChildren

    if (!thead || !tbody) throw new Error('Expected DataTable to render table sections.')

    const headerRow = thead.props.children as ReactElement<Record<string, unknown>>
    // The selectable column renders before the mapped column cells.
    const headers = (headerRow.props.children as ReactElement<Record<string, unknown>>[][]).flat()
    const rows = tbody.props.children as ReactElement<Record<string, unknown>>[]
    const firstRowCells = (requiredElement(rows[0]).props.children as ReactElement<Record<string, unknown>>[][]).flat()

    const selectionHeader = requiredElement(headers[0])
    const nameHeader = requiredElement(headers[1])
    const countHeader = requiredElement(headers[2])
    const firstRow = requiredElement(rows[0])
    const selectionCell = requiredElement(firstRowCells[0])
    const countCell = requiredElement(firstRowCells[2])

    expect(tableProps['data-ui-datatable']).toBe(true)
    expect(tableProps['data-ui-datatable-name']).toBe('rows')
    expect(tableProps['data-ui-datatable-selectable']).toBe('true')
    expect(tableProps['data-ui-datatable-selection-bound']).toBe('true')
    expect(selectionHeader.props.className).toBe('ui-data-table__selection')
    expect(nameHeader.props['data-ui-datatable-sortable']).toBe('true')
    const firstSortButton = nameHeader.props.children as ReactElement<{
      className?: string
    }>

    expect(firstSortButton.props.className).toBe('ui-data-table__sort')
    expect(countHeader.props['data-ui-datatable-sort-type']).toBe('number')
    expect(firstRow.props['data-value']).toBe('beta')
    expect(firstRow.props).not.toHaveProperty('aria-selected')
    expect(selectionCell.props.className).toBe('ui-data-table__selection')
    expect(countCell.props['data-sort-value']).toBe('2')
  })

  it('renders the mounted virtual list runtime contract', () => {
    const virtualList = withHookDispatcher(() =>
      VirtualList({
        itemSize: 48,
        overscan: 2
      })
    ) as ReactElement<Record<string, unknown>>
    const renderedList = document.createElement('div')

    renderedList.innerHTML = renderToStaticMarkup(virtualList)

    expect(renderedList.firstElementChild?.hasAttribute('data-ui-virtual-list')).toBe(true)
    expect(renderedList.firstElementChild?.getAttribute('data-ui-item-size')).toBe('48')
    expect(renderedList.firstElementChild?.getAttribute('data-ui-overscan')).toBe('2')
  })

  it('renders resizable panes with separator handles', () => {
    const resizable = withHookDispatcher(
      () =>
        Resizable({
          children: [
            React.createElement('aside', { key: 'nav' }, 'Navigation'),
            React.createElement('main', { key: 'main' }, 'Editor')
          ],
          defaultSizes: [25, 75]
        }) as ReactElement
    )
    const resizableProps = resizable.props as Record<string, unknown>
    const children = resizableProps.children as ReactElement<Record<string, unknown>>[]
    const firstFragment = children[0]

    if (!firstFragment) throw new Error('Expected the first resizable pane')

    const firstFragmentChildren = firstFragment.props.children as ReactElement<Record<string, unknown>>[]
    const firstPane = firstFragmentChildren[0]
    const firstHandle = firstFragmentChildren[1]

    expect(resizableProps.className).toBe('ui-resizable')
    expect(resizableProps['data-ui-resizable']).toBe(true)
    expect(firstPane?.props['data-ui-resizable-panel']).toBe(true)
    expect(firstPane?.props.style).toMatchObject({ '--ui-resizable-size': '25%' })
    expect(firstHandle?.props.className).toBe('ui-resizable__handle')
    expect(firstHandle?.props.role).toBe('separator')
    expect(firstHandle?.props['aria-orientation']).toBe('vertical')
  })

  it.each([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN, 1001, Number.MAX_SAFE_INTEGER])(
    'rejects unsafe resizable panel counts before allocation (%s)',
    panelCount => {
      expect(() => withHookDispatcher(() => useResizable({ panelCount }))).toThrow(RangeError)
    }
  )

  it.each([
    [1000, 1000],
    [2.9, 2],
    [-1, 0],
    [0, 0]
  ])('retains bounded resizable panel count normalization (%s)', (panelCount, expected) => {
    const resizable = withHookDispatcher(() => useResizable({ panelCount }))

    expect(resizable.panelIndexes).toHaveLength(expected)
    expect(resizable.handleIndexes).toHaveLength(Math.max(0, expected - 1))
    expect(resizable.sizes).toHaveLength(expected)
  })

  it('exposes resizable keyboard sizing props', () => {
    const changes: number[][] = []
    const resizable = withHookDispatcher(() =>
      useResizable({
        defaultSizes: [30, 70],
        onSizesChange: sizes => {
          changes.push(sizes)
        },
        panelCount: 2
      })
    )
    const handleProps = resizable.getHandleProps(0)
    const preventDefault = vi.fn()

    handleProps.onKeyDown?.({
      key: 'ArrowRight',
      currentTarget: document.createElement('div'),
      preventDefault,
      shiftKey: false
    } as unknown as Parameters<NonNullable<typeof handleProps.onKeyDown>>[0])

    expect(preventDefault).toHaveBeenCalled()
    expect(changes.at(-1)).toEqual([32, 68])
  })

  it('resizes with keyboard steps, bounds, and double-click reset', () => {
    const changes: number[][] = []
    const resizable = withHookDispatcher(() =>
      useResizable({
        defaultSizes: [30, 70],
        onSizesChange: sizes => {
          changes.push(sizes)
        },
        panelCount: 2
      })
    )
    const handle = resizable.getHandleProps(0)
    const key = (init: { key: string; shiftKey?: boolean }): void => {
      handle.onKeyDown?.({
        preventDefault: vi.fn(),
        currentTarget: document.createElement('div'),
        shiftKey: false,
        ...init
      } as unknown as Parameters<NonNullable<typeof handle.onKeyDown>>[0])
    }

    key({ key: 'ArrowLeft' })
    expect(changes.at(-1)).toEqual([28, 72])

    key({ key: 'ArrowRight', shiftKey: true })
    expect(changes.at(-1)).toEqual([40, 60])

    key({ key: 'Home' })
    expect(changes.at(-1)).toEqual([12, 88])

    key({ key: 'End' })
    expect(changes.at(-1)).toEqual([88, 12])

    handle.onDoubleClick?.({} as Parameters<NonNullable<typeof handle.onDoubleClick>>[0])
    expect(changes.at(-1)).toEqual([30, 70])

    expect(handle['aria-valuemin']).toBe(12)
    expect(handle['aria-valuemax']).toBe(88)
    expect(handle['aria-valuenow']).toBe(30)
    expect((resizable.getPanelProps(0).style as Record<string, string>)['--ui-resizable-size']).toBe('30%')
  })

  it('exposes disclosure semantics for popovers and dropdown menus', () => {
    const popover = withHookDispatcher(() => usePopover({ defaultOpen: true }))
    const dropdown = withHookDispatcher(() => useDropdownMenu({ defaultOpen: false }))

    expect(popover.triggerProps['aria-haspopup']).toBe('menu')
    expect(popover.triggerProps['aria-expanded']).toBe(true)
    expect(popover.panelProps.hidden).toBe(false)
    expect(popover.panelProps['data-state']).toBe('open')

    expect(dropdown.triggerProps['aria-haspopup']).toBe('menu')
    expect(dropdown.triggerProps['aria-expanded']).toBe(false)
    expect(dropdown.panelProps.hidden).toBe(true)
    expect(dropdown.panelProps['data-state']).toBe('closed')
  })

  it('exposes context menu trigger and menu props', () => {
    const changes: boolean[] = []
    const contextMenu = withHookDispatcher(() =>
      useContextMenu({
        id: 'actions-menu',
        onOpenChange: open => {
          changes.push(open)
        }
      })
    )

    expect(contextMenu.triggerProps['data-ui-context-menu-trigger']).toBe('actions-menu')
    expect(contextMenu.triggerProps['aria-haspopup']).toBe('menu')
    expect(contextMenu.menuProps['data-ui-context-menu']).toBe(true)
    expect(contextMenu.menuProps.role).toBe('menu')
    expect(contextMenu.menuProps.hidden).toBe(true)
    expect(contextMenu.menuProps['data-state']).toBe('closed')

    contextMenu.triggerProps.onContextMenu?.({
      clientX: 24,
      clientY: 32,
      currentTarget: {
        getBoundingClientRect: () => ({ left: 0, top: 0 })
      },
      preventDefault: vi.fn()
    } as unknown as Parameters<NonNullable<typeof contextMenu.triggerProps.onContextMenu>>[0])

    expect(changes).toEqual([true])
  })

  it('exposes tabs roving aria state', () => {
    const tabs = withHookDispatcher(() => useTabs({ defaultValue: 'overview' }))
    const overview = tabs.getTriggerProps('overview')
    const settings = tabs.getTriggerProps('settings')
    const panel = tabs.getPanelProps('overview')

    expect(tabs.rootProps['data-ui-tabs']).toBe(true)
    expect(tabs.listProps.role).toBe('tablist')
    expect(overview['aria-selected']).toBe(true)
    expect(overview.tabIndex).toBe(0)
    expect(settings['aria-selected']).toBe(false)
    expect(settings.tabIndex).toBe(-1)
    expect(panel.role).toBe('tabpanel')
    expect(panel.hidden).toBe(false)
  })

  it('exposes select listbox state and option selection', () => {
    const select = withHookDispatcher(() =>
      useSelect({
        defaultValue: 'beta',
        options: ['Alpha', { label: 'Beta', value: 'beta' }],
        placeholder: 'Pick one',
        required: true
      })
    )
    const option = select.getOptionProps({ label: 'Beta', value: 'beta' })

    expect(select.rootProps['data-ui-select']).toBe(true)
    expect(select.rootProps['data-placeholder']).toBe('false')
    expect(select.triggerProps.role).toBe('combobox')
    expect(select.triggerProps['aria-haspopup']).toBe('listbox')
    expect(select.triggerProps['aria-required']).toBe(true)
    expect(select.triggerText).toBe('Beta')
    expect(select.listProps.role).toBe('listbox')
    expect(option.role).toBe('option')
    expect(option['aria-selected']).toBe(true)
  })

  it('exposes theme builder tokens and control props', () => {
    const theme = withHookDispatcher(() =>
      useThemeBuilder({
        defaultAccentHue: 140,
        defaultHue: 260,
        defaultScheme: 'dark'
      })
    )
    const manualMode = theme.getModeProps('manual')
    const figmaFormat = theme.getExportFormatProps('figma')

    expect(theme.rootProps['data-ui-theme-builder']).toBe(true)
    expect(theme.hue).toBe(260)
    expect(theme.accentHue).toBe(140)
    expect(theme.tokens.brand).toBe('260 88% 70%')
    expect(theme.tokens['glass-bg']).toBeTypeOf('string')
    expect(theme.tokens['glass-shadow']).toBeTypeOf('string')
    expect(theme.previewStyle['--brand' as keyof typeof theme.previewStyle]).toBe('260 88% 70%')
    expect(theme.exportValue).toContain('color-scheme: dark;')
    expect(theme.exportValue).toContain('--glass-bg:')
    expect(theme.hueProps['data-ui-theme-brand-hue']).toBe(true)
    expect(theme.accentHueProps['data-ui-theme-accent-hue']).toBe(true)
    expect(theme.outputProps.value).toContain('--brand: 260 88% 70%;')
    expect(manualMode['data-ui-theme-mode']).toBe('manual')
    expect(manualMode['aria-pressed']).toBe(false)
    expect(figmaFormat['data-ui-theme-export-format']).toBe('figma')
  })

  it('keeps presets scoped and exposes controlled preset selection', () => {
    const theme = withHookDispatcher(() =>
      useThemeBuilder({ preset: 'glass', defaultScheme: 'dark', radiusScale: 2, elevation: 'flat' })
    )

    expect(theme.preset).toBe('glass')
    expect(theme.tokens.canvas).toBe('240 12% 7%')
    // v6 corners are 6/10/12px, so the glass radius (1.4 × 10px) doubles to 1.75rem, as in core.
    expect(theme.tokens['ui-radius']).toMatch(/^\d+(?:\.\d+)?rem$/u)
    expect(Number.parseFloat(theme.tokens['ui-radius'] ?? '')).toBeCloseTo(1.75)
    expect(theme.getPresetProps('glass')['aria-pressed']).toBe(true)
    expect(theme.getPresetProps('default')['aria-pressed']).toBe(false)
    expect(theme.outputProps.value).toContain('--ui-shadow-sm: none;')
  })

  it('exposes theme builder scheme, hue, and color control props', () => {
    const schemes: string[] = []
    const hues: number[] = []
    const theme = withHookDispatcher(() =>
      useThemeBuilder({
        defaultHue: 260,
        defaultScheme: 'dark',
        onHueChange: value => {
          hues.push(value)
        },
        onSchemeChange: value => {
          schemes.push(value)
        }
      })
    )

    expect(theme.getSchemeProps('dark')['aria-pressed']).toBe(true)
    expect(theme.getSchemeProps('light')['aria-pressed']).toBe(false)
    expect(theme.getSchemeProps('dark')['data-ui-theme-scheme']).toBe('dark')
    expect(theme.hueProps.min).toBe(0)
    expect(theme.hueProps.max).toBe(359)
    expect(theme.hueProps.type).toBe('range')
    expect(theme.hueProps.value).toBe(260)
    expect(theme.primaryColorProps.type).toBe('color')
    expect(theme.secondaryColorProps.type).toBe('color')
    expect(theme.exportButtonProps.type).toBe('button')
    expect(theme.outputProps.readOnly).toBe(true)

    theme
      .getSchemeProps('light')
      .onClick?.({} as Parameters<NonNullable<ReturnType<typeof theme.getSchemeProps>['onClick']>>[0])
    expect(schemes).toEqual(['light'])

    theme.hueProps.onChange?.({
      currentTarget: { value: '120' }
    } as unknown as Parameters<NonNullable<typeof theme.hueProps.onChange>>[0])
    expect(hues).toEqual([120])
  })

  it('exposes tooltip escape-dismissable aria state', () => {
    const tooltip = withHookDispatcher(() => useTooltip({ defaultOpen: true }))

    expect(tooltip.rootProps['data-ui-tooltip']).toBe(true)
    expect(tooltip.rootProps['aria-describedby']).toMatch(/^ui-tooltip-/)
    expect(tooltip.tooltipProps.role).toBe('tooltip')
    expect(tooltip.tooltipProps.hidden).toBe(false)
  })

  it('exposes toast provider controller api', () => {
    const provider = withHookDispatcher(
      () =>
        ToastProvider({ maxCount: 2, placement: 'top-right' }) as ReactElement<{
          value: {
            create: (detail: { title: string }) => string
            dismiss: (id?: string) => void
            update: (id: string, detail: { title: string }) => void
          }
        }>
    )
    const id = provider.props.value.create({ title: 'Saved' })

    expect(id).toMatch(/^ui-toast-/)
    expect(provider.props.value.update).toBeTypeOf('function')
    expect(provider.props.value.dismiss).toBeTypeOf('function')
  })

  it('exposes modal dialog aria contracts and open toggles', () => {
    const changes: boolean[] = []
    const dialog = withHookDispatcher(() =>
      useDialog({
        onOpenChange: open => {
          changes.push(open)
        }
      })
    )

    expect(dialog.dialogProps.role).toBe('dialog')
    expect(dialog.dialogProps['aria-modal']).toBe(true)
    expect(dialog.dialogProps['data-ui-dialog']).toBe(true)
    expect(dialog.dialogProps['data-ui-alert-dialog']).toBeUndefined()
    expect(dialog.triggerProps['aria-haspopup']).toBe('dialog')
    expect(dialog.triggerProps.type).toBe('button')
    expect(dialog.closeProps.type).toBe('button')

    dialog.triggerProps.onClick?.({} as Parameters<NonNullable<typeof dialog.triggerProps.onClick>>[0])
    dialog.closeProps.onClick?.({} as Parameters<NonNullable<typeof dialog.closeProps.onClick>>[0])

    expect(changes).toEqual([true, false])
  })

  it('exposes alert dialog semantics separately from ordinary dialogs', () => {
    const alert = withHookDispatcher(() => useDialog({ alert: true }))

    expect(alert.dialogProps.role).toBe('alertdialog')
    expect(alert.dialogProps['data-ui-alert-dialog']).toBe(true)
    expect(alert.dialogProps['data-ui-dialog']).toBeUndefined()
  })

  it('requires a toast provider ancestor', () => {
    expect(() => withHookDispatcher(() => useToast())).toThrow('useToast must be used inside a ToastProvider.')
  })

  it('activates tabs through trigger clicks', () => {
    const changes: string[] = []
    const scrollIntoView = vi.fn()
    const tabs = withHookDispatcher(() =>
      useTabs({
        defaultValue: 'overview',
        onValueChange: value => {
          changes.push(value)
        }
      })
    )
    const settings = tabs.getTriggerProps('settings')

    settings.onClick?.({ currentTarget: { scrollIntoView } } as unknown as Parameters<
      NonNullable<typeof settings.onClick>
    >[0])

    expect(changes).toEqual(['settings'])
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
  })

  it('selects enabled options and ignores disabled ones', () => {
    const changes: string[] = []
    const select = withHookDispatcher(() =>
      useSelect({
        onValueChange: value => {
          changes.push(value)
        },
        options: ['Alpha', { label: 'Beta', value: 'beta' }, { disabled: true, label: 'Gamma', value: 'gamma' }]
      })
    )
    const beta = select.getOptionProps({ label: 'Beta', value: 'beta' })
    const gamma = select.getOptionProps({
      disabled: true,
      label: 'Gamma',
      value: 'gamma'
    })

    expect(gamma['aria-disabled']).toBe('true')
    expect(gamma.disabled).toBe(true)

    gamma.onClick?.({} as Parameters<NonNullable<typeof gamma.onClick>>[0])
    expect(changes).toEqual([])

    beta.onClick?.({} as Parameters<NonNullable<typeof beta.onClick>>[0])
    expect(changes).toEqual(['beta'])
  })

  it('falls back to the default select trigger label', () => {
    const empty = withHookDispatcher(() => useSelect())
    const placeholder = withHookDispatcher(() => useSelect({ placeholder: 'Choose' }))

    expect(empty.triggerText).toBe('Select an option')
    expect(empty.rootProps['data-placeholder']).toBe('true')
    expect(placeholder.triggerText).toBe('Choose')
  })

  it('syncs the native select change back to state', () => {
    const changes: string[] = []
    const select = withHookDispatcher(() =>
      useSelect({
        onValueChange: value => {
          changes.push(value)
        },
        options: ['Alpha', 'Beta']
      })
    )

    select.nativeSelectProps.onChange?.({
      currentTarget: { value: 'Beta' }
    } as unknown as Parameters<NonNullable<typeof select.nativeSelectProps.onChange>>[0])

    expect(changes).toEqual(['Beta'])
  })

  it('toggles disclosure open state through the trigger', () => {
    const changes: boolean[] = []
    const popover = withHookDispatcher(() =>
      usePopover({
        onOpenChange: open => {
          changes.push(open)
        }
      })
    )

    popover.triggerProps.onClick?.({} as Parameters<NonNullable<typeof popover.triggerProps.onClick>>[0])

    expect(changes).toEqual([true])
  })

  it('opens tooltips after the scheduled focus delay', () => {
    vi.useFakeTimers()

    try {
      const changes: boolean[] = []
      const tooltip = withHookDispatcher(() =>
        useTooltip({
          delay: 0,
          onOpenChange: open => {
            changes.push(open)
          }
        })
      )

      tooltip.rootProps.onFocus?.({} as Parameters<NonNullable<typeof tooltip.rootProps.onFocus>>[0])

      expect(changes).toEqual([])

      vi.advanceTimersByTime(0)

      expect(changes).toEqual([true])
    } finally {
      vi.useRealTimers()
    }
  })

  it('reflects field validity onto controls', () => {
    const validation = withHookDispatcher(() => useFormValidation())
    const control = {
      closest: () => null,
      dataset: {} as Record<string, string>,
      removeAttribute: vi.fn(),
      setAttribute: vi.fn()
    }

    validation.setFieldValidity(
      control as unknown as Parameters<typeof validation.setFieldValidity>[0],
      true,
      'Required'
    )

    expect(control.setAttribute).toHaveBeenCalledWith('aria-invalid', 'true')
    expect(control.dataset.uiValidationInvalid).toBe('true')

    validation.setFieldValidity(control as unknown as Parameters<typeof validation.setFieldValidity>[0], false)

    expect(control.removeAttribute).toHaveBeenCalledWith('aria-invalid')
    expect(control.dataset.uiValidationInvalid).toBeUndefined()
  })

  it('treats detached controls as valid', () => {
    const validation = withHookDispatcher(() => useFormValidation())
    const control = {
      form: null,
      validity: { valid: true },
      value: ''
    }

    expect(validation.validateControl(control as unknown as Parameters<typeof validation.validateControl>[0])).toBe(
      true
    )
  })

  it('builds a six-week calendar grid with weekday and month labels', () => {
    const calendar = withHookDispatcher(() =>
      useCalendar({
        month: '2026-07',
        name: 'delivery',
        value: '2026-07-10'
      })
    )

    expect(calendar.month).toBe('2026-07')
    expect(calendar.weekdays).toHaveLength(7)
    expect(calendar.weeks).toHaveLength(6)
    expect(calendar.weeks.every(week => week.length === 7)).toBe(true)
    expect(calendar.label).toContain('2026')
    expect(calendar.inputProps.name).toBe('delivery')
    expect(calendar.inputProps.type).toBe('hidden')
    expect(calendar.inputProps.value).toBe('2026-07-10')
    expect(calendar.previousProps.disabled).toBe(false)
    expect(calendar.nextProps.disabled).toBe(false)
  })

  it('clamps calendar selection to the max boundary and disables forward navigation', () => {
    const changes: string[] = []
    const calendar = withHookDispatcher(() =>
      useCalendar({
        max: '2026-07-15',
        month: '2026-07',
        onValueChange: value => {
          changes.push(value)
        }
      })
    )

    calendar.selectDate('2026-07-20')

    expect(changes).toEqual(['2026-07-15'])
    expect(calendar.nextProps.disabled).toBe(true)
  })

  it('ignores calendar selection while disabled', () => {
    const changes: string[] = []
    const calendar = withHookDispatcher(() =>
      useCalendar({
        disabled: true,
        month: '2026-07',
        onValueChange: value => {
          changes.push(value)
        }
      })
    )

    calendar.selectDate('2026-07-10')

    expect(changes).toEqual([])
    expect(calendar.rootProps['data-disabled']).toBe('true')
  })

  it('exposes calendar day cell props and click selection', () => {
    const changes: string[] = []
    const calendar = withHookDispatcher(() =>
      useCalendar({
        month: '2026-07',
        onValueChange: value => {
          changes.push(value)
        }
      })
    )
    const firstOfMonth = calendar.weeks.flat().find(day => day.date === '2026-07-01')

    if (!firstOfMonth) throw new Error('Expected 2026-07-01 in the calendar grid.')

    const dayProps = calendar.getDayProps(firstOfMonth)

    expect(dayProps.role).toBe('gridcell')
    expect(dayProps['data-date']).toBe('2026-07-01')
    expect(dayProps['data-ui-calendar-day']).toBe(true)

    dayProps.onClick?.({} as Parameters<NonNullable<typeof dayProps.onClick>>[0])

    expect(changes).toEqual(['2026-07-01'])
  })

  it('composes popover and dropdown surfaces over disclosure hooks', () => {
    const popover = withHookDispatcher(() => Popover({ glass: true }) as ReactElement<{ children: ReactElement }>)
    const dropdown = withHookDispatcher(
      () =>
        DropdownMenu({ glass: true }) as ReactElement<{
          children: ReactElement
        }>
    )
    const popoverProps = popover.props.children.props as Record<string, unknown>
    const dropdownRoot = dropdown.props.children
    const dropdownProps = dropdownRoot.props as Record<string, unknown>

    expect(popoverProps.className).toBe('ui-popover ui-popover--glass')
    expect(popoverProps['data-surface']).toBe('glass')
    expect(popoverProps['data-ui-popover']).toBe(true)
    expect(dropdownRoot.type).toBe('menu')
    expect(dropdownProps.className).toBe('ui-menu ui-menu--glass')
    expect(dropdownProps['data-surface']).toBe('glass')
    expect(dropdownProps['data-ui-dropdown-menu']).toBe(true)
  })
})
