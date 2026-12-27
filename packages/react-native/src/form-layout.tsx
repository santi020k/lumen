import type { LumenFieldSpan, LumenFieldVariant, LumenLabelPlacement } from '@santi020k/lumen-core/form-appearance'
import {
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  use,
  useCallback,
  useMemo,
  useState
} from 'react'
import { type TextStyle, useWindowDimensions, View, type ViewProps } from 'react-native'

import { useLumenAiChangeAnnouncement } from './ai-hooks.js'
import { LumenAiLiveRegion } from './ai-shared.js'
import {
  type LumenChoiceRow,
  LumenChoiceRowContext,
  type LumenFieldAppearance,
  LumenFieldAppearanceContext,
  type LumenFieldCell,
  LumenFieldCellContext,
  useLumenFieldAppearance
} from './form-appearance-context.js'
import {
  isLumenFieldSetStacked,
  isLumenFormLayoutWide,
  type LumenFieldCellState,
  lumenFormSectionMetrics,
  resolveLumenFieldCellRing,
  resolveLumenFieldEdge,
  resolveLumenFieldFill,
  resolveLumenFieldSpanStyle
} from './form-look-recipes.js'
import { LumenText } from './foundation-primitives.js'
import { useLumenIncreasedContrast } from './increased-contrast.js'
import type { LumenViewRef } from './native-ref-types.js'
import type { LumenSafeAreaInsets } from './overlay-components.js'
import { resolveLumenControlBorderWidth } from './recipes.js'
import { useLumenSafeAreaInsets } from './safe-area.js'
import { useLumenTheme } from './theme-context.js'
import { resolveLumenKeyedChildren } from './workflow-recipes.js'

export interface LumenFormAppearanceProps {
  children: ReactNode
  /**
   * How framed fields draw their box. `outline` is the default box; `filled` tints it over a bottom line;
   * `underline` keeps only the line; `quiet` tints it and shows the frame on focus and errors.
   */
  fieldVariant?: LumenFieldVariant | undefined
  /**
   * Where framed fields draw their label. `inside` puts it at the top of the frame. `start` puts it in a leading
   * column while the field is at least 400 wide, and on top otherwise or at accessibility text sizes.
   */
  labelPlacement?: LumenLabelPlacement | undefined
}

/**
 * Sets the look and label placement of every field inside it, without adding a view. The nearest one wins, and an
 * omitted prop keeps the outer value, so `outline` and `top` return to the defaults.
 */
export const LumenFormAppearance = ({
  children,
  fieldVariant,
  labelPlacement
}: LumenFormAppearanceProps): ReactElement => {
  const parent = useLumenFieldAppearance()
  const increasedContrast = useLumenIncreasedContrast()
  const { fontScale } = useWindowDimensions()
  const variant = fieldVariant ?? parent.fieldVariant
  const placement = labelPlacement ?? parent.labelPlacement

  const value = useMemo<LumenFieldAppearance>(
    () => ({ fieldVariant: variant, fontScale, increasedContrast, labelPlacement: placement }),
    [fontScale, increasedContrast, placement, variant]
  )

  return <LumenFieldAppearanceContext value={value}>{children}</LumenFieldAppearanceContext>
}

const Legend = ({ children }: { children: string }): ReactElement => <LumenText variant="label">{children}</LumenText>

const noFields: ReadonlyMap<string, LumenFieldCellState> = new Map()

/** Whether the joined frame puts every field on its own row. */
const FieldSetStackedContext = createContext(false)

export interface LumenFieldSetItemProps extends ViewProps {
  children: ReactNode
  ref?: LumenViewRef
  /** The share of a row the field takes. Narrow frames and accessibility text sizes give every field a full row. */
  span?: LumenFieldSpan | undefined
}

/** One field of a `LumenFieldSet`. Wrap a field in it to share a row; other children take a full row. */
export const LumenFieldSetItem = ({
  children,
  ref,
  span = 'full',
  style,
  ...props
}: LumenFieldSetItemProps): ReactElement => {
  const theme = useLumenTheme()
  const { fieldVariant } = useLumenFieldAppearance()
  const stacked = use(FieldSetStackedContext)
  const [fields, setFields] = useState(noFields)

  const report = useCallback((field: string, state: LumenFieldCellState | null) => {
    setFields(current => {
      const next = new Map(current)

      if (state === null) next.delete(field)
      else next.set(field, state)

      return next
    })
  }, [])

  const cell = useMemo<LumenFieldCell>(() => ({ report }), [report])
  const states = [...fields.values()]

  const ring = resolveLumenFieldCellRing(theme, {
    focused: states.some(state => state.focused),
    invalid: states.some(state => state.invalid)
  })

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor:
            fieldVariant === 'filled' || fieldVariant === 'soft'
              ? resolveLumenFieldFill(theme.colors)
              : theme.colors.surface,
          minWidth: 0
        },
        resolveLumenFieldSpanStyle(span, stacked),
        style
      ]}
    >
      <LumenFieldCellContext value={cell}>{children}</LumenFieldCellContext>
      {ring ? (
        <View pointerEvents="none" style={[{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }, ring]} />
      ) : null}
    </View>
  )
}

export interface LumenFieldSetProps extends ViewProps {
  /** Fields, or `LumenFieldSetItem` around the ones that share a row. */
  children: ReactNode
  /** Visible name of the group. Without one, pass `accessibilityLabel`. */
  legend?: string | undefined
  ref?: LumenViewRef
}

/**
 * Joins related fields, such as the lines of an address, in one rounded frame. Each field draws its label as a
 * caption inside its cell, and the cell shows focus and errors. `LumenFieldGroup` is the label, description and
 * error around a single field; use it inside to label a control that has no label of its own.
 */
export const LumenFieldSet = ({ children, legend, ref, style, ...props }: LumenFieldSetProps): ReactElement => {
  const theme = useLumenTheme()
  const { fontScale } = useWindowDimensions()
  const parent = useLumenFieldAppearance()
  const [width, setWidth] = useState<number | null>(null)
  // Captions in the cells grow with the text even when no LumenFormAppearance measured its scale.
  const appearance = useMemo<LumenFieldAppearance>(() => ({ ...parent, fontScale }), [fontScale, parent])
  const edge = resolveLumenFieldEdge(theme.colors)
  const divider = resolveLumenControlBorderWidth(theme)

  return (
    <View accessibilityLabel={legend} {...props} ref={ref} role="group" style={[{ gap: theme.spacing.sm }, style]}>
      {legend ? <Legend>{legend}</Legend> : null}
      <View
        onLayout={event => {
          setWidth(event.nativeEvent.layout.width)
        }}
        style={{
          // The space between cells shows this color, so any mix of spans gets even dividers.
          backgroundColor: edge,
          borderColor: edge,
          borderRadius: theme.radii.md,
          borderWidth: divider,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: divider,
          overflow: 'hidden'
        }}
      >
        <FieldSetStackedContext value={isLumenFieldSetStacked(width, fontScale)}>
          <LumenFieldAppearanceContext value={appearance}>
            {resolveLumenKeyedChildren(children).map(({ key, node }) =>
              isValidElement(node) && node.type === LumenFieldSetItem ? (
                node
              ) : (
                <LumenFieldSetItem key={key}>{node}</LumenFieldSetItem>
              )
            )}
          </LumenFieldAppearanceContext>
        </FieldSetStackedContext>
      </View>
    </View>
  )
}

export interface LumenFormSectionProps extends ViewProps {
  children: ReactNode
  /** Supporting sentence under the title. */
  description?: string | undefined
  /** Hairline under the section. Turn it off for the last section, or before sticky actions. Defaults to true. */
  divider?: boolean | undefined
  ref?: LumenViewRef
  /** Heading that names the section and its fields. */
  title: string
}

/** A titled part of a form. Its text sits beside the fields from 640 wide, and above them otherwise. */
export const LumenFormSection = ({
  children,
  description,
  divider = true,
  onLayout,
  ref,
  style,
  title,
  ...props
}: LumenFormSectionProps): ReactElement => {
  const theme = useLumenTheme()
  const { fontScale } = useWindowDimensions()
  const [width, setWidth] = useState(0)
  const wide = isLumenFormLayoutWide(width, lumenFormSectionMetrics.minWidth, fontScale)

  return (
    <View
      accessibilityLabel={title}
      {...props}
      ref={ref}
      onLayout={event => {
        setWidth(event.nativeEvent.layout.width)

        onLayout?.(event)
      }}
      role="group"
      style={[
        {
          flexDirection: wide ? 'row' : 'column',
          gap: wide ? lumenFormSectionMetrics.columnGap : lumenFormSectionMetrics.rowGap,
          paddingVertical: lumenFormSectionMetrics.padding
        },
        divider
          ? { borderBottomColor: theme.colors.line, borderBottomWidth: resolveLumenControlBorderWidth(theme) }
          : null,
        style
      ]}
    >
      <View style={[{ gap: theme.spacing.xs }, wide ? { flex: 5, minWidth: 0 } : null]}>
        <LumenText
          accessibilityRole="header"
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.md,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            lineHeight: theme.fontSizes.md * 1.4
          }}
        >
          {title}
        </LumenText>
        {description ? (
          <LumenText style={{ fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 }} tone="soft">
            {description}
          </LumenText>
        ) : null}
      </View>
      <View style={[{ gap: theme.spacing.lg }, wide ? { flex: 8, minWidth: 0 } : null]}>{children}</View>
    </View>
  )
}

export interface LumenFormActionsProps extends ViewProps {
  /** The buttons, in reading order. */
  children: ReactNode
  ref?: LumenViewRef
  /** Overrides the inherited safe area of a `sticky` bar. */
  safeAreaInsets?: LumenSafeAreaInsets | undefined
  /** Short state before the buttons, such as "Unsaved changes". Its changes are announced politely. */
  status?: string | undefined
  /**
   * Draws a bar on the canvas with a top hairline and safe-area padding. Render it below the scroll view; it
   * doesn't position itself.
   */
  sticky?: boolean | undefined
}

/** The form's closing row: an optional status at the start, then its buttons at the end. It wraps when narrow. */
export const LumenFormActions = ({
  children,
  ref,
  safeAreaInsets,
  status = '',
  sticky = false,
  style,
  ...props
}: LumenFormActionsProps): ReactElement => {
  const theme = useLumenTheme()
  const insets = useLumenSafeAreaInsets(safeAreaInsets)
  const announced = useLumenAiChangeAnnouncement(status)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          justifyContent: 'flex-end',
          paddingTop: theme.spacing.xs
        },
        sticky
          ? {
              backgroundColor: theme.colors.canvas,
              borderTopColor: theme.colors.line,
              borderTopWidth: resolveLumenControlBorderWidth(theme),
              paddingBottom: theme.spacing.md + insets.bottom,
              paddingLeft: theme.spacing.lg + insets.left,
              paddingRight: theme.spacing.lg + insets.right,
              paddingTop: theme.spacing.md
            }
          : null,
        style
      ]}
    >
      {status ? (
        <LumenText
          style={{
            flexShrink: 1,
            fontSize: theme.fontSizes.sm,
            lineHeight: theme.fontSizes.sm * 1.5,
            marginEnd: 'auto'
          }}
          tone="soft"
        >
          {status}
        </LumenText>
      ) : null}
      {children}
      <LumenAiLiveRegion message={announced} />
    </View>
  )
}

export interface LumenChoiceListProps extends ViewProps {
  /** `LumenCheckboxCard` items, or one `LumenRadioCardGroup`. */
  children: ReactNode
  /** Visible question or name of the choices. Without one, pass `accessibilityLabel`. */
  legend?: string | undefined
  ref?: LumenViewRef
}

/**
 * Selection cards as rows in one frame, with the check or radio mark at the end of each row. With a `legend`, a
 * radio group keeps its label for assistive technology and doesn't draw it again.
 */
export const LumenChoiceList = ({ children, legend, ref, style, ...props }: LumenChoiceListProps): ReactElement => {
  const theme = useLumenTheme()
  const border = resolveLumenControlBorderWidth(theme)
  const hasLegend = Boolean(legend)
  const row = useMemo<LumenChoiceRow>(() => ({ legend: hasLegend }), [hasLegend])

  return (
    <View accessibilityLabel={legend} {...props} ref={ref} role="group" style={[{ gap: theme.spacing.sm }, style]}>
      {legend ? <Legend>{legend}</Legend> : null}
      <View
        style={{
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenFieldEdge(theme.colors),
          borderRadius: theme.radii.md,
          borderWidth: border,
          overflow: 'hidden'
        }}
      >
        <LumenChoiceRowContext value={row}>
          {resolveLumenKeyedChildren(children).map(({ key, node, position }) => (
            <View
              key={key}
              style={position > 0 ? { borderTopColor: theme.colors.line, borderTopWidth: border } : undefined}
            >
              {node}
            </View>
          ))}
        </LumenChoiceRowContext>
      </View>
    </View>
  )
}
