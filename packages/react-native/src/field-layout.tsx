import { type ReactElement, type ReactNode, useCallback, useState } from 'react'
import { type TextStyle, View, type ViewProps, type ViewStyle } from 'react-native'

import {
  LumenChoiceRowContext,
  LumenFieldAppearanceContext,
  LumenFieldCellContext,
  type LumenFieldLabelSlot,
  LumenFieldLabelSlotContext,
  lumenDefaultFieldAppearance,
  useLumenFieldAppearance,
  useLumenFieldCell
} from './form-appearance-context.js'
import {
  isLumenFormLayoutWide,
  lumenFieldLabelMetrics,
  resolveLumenFieldCaptionStyle,
  resolveLumenStartLabelOffset
} from './form-look-recipes.js'
import type { LumenViewRef } from './native-ref-types.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenFieldFrameLabelProps {
  children: ReactNode
  /** Multiline text starts below the label, so scrolled lines never run behind it. */
  multiline?: boolean
  /** Space from the frame's leading side to the text the label sits above. */
  start: number
  /** Space from the frame's trailing side. */
  end: number
}

/**
 * The label a field draws inside its frame. It lets touches through, so pressing it reaches the control. Internal
 * to the package.
 */
export const LumenFieldFrameLabel = ({
  children,
  end,
  multiline = false,
  start
}: LumenFieldFrameLabelProps): ReactElement | null => {
  if (children === null) return null

  return (
    <View
      pointerEvents="none"
      style={
        multiline
          ? { paddingEnd: end, paddingStart: start, paddingTop: lumenFieldLabelMetrics.insideTop }
          : { end, position: 'absolute', start, top: lumenFieldLabelMetrics.insideTop }
      }
    >
      {children}
    </View>
  )
}

export interface LumenFieldLayoutProps extends ViewProps {
  children: ReactNode
  /** Guidance above the control. It moves below once the label sits inside or beside the control. */
  description?: ReactNode
  /** The message under the control. */
  error?: ReactNode
  /** Space between the label, the control and its messages. */
  gap: number
  /** Draws the label. A label inside its frame gets the caption style, and keeps to one line. */
  label: (caption: TextStyle | null) => ReactNode
  ref?: LumenViewRef | undefined
}

type FieldLayoutBodyProps = LumenFieldLayoutProps & { slot: LumenFieldLabelSlot }

/** The label sits in the control's frame, or stays on top when no control takes it. */
const InsideLabelLayout = ({
  children,
  description,
  error,
  gap,
  label,
  ref,
  slot,
  style,
  ...props
}: FieldLayoutBodyProps): ReactElement => {
  const theme = useLumenTheme()
  const grouped = useLumenFieldCell() !== null
  const claimed = slot.owner !== null
  const caption = resolveLumenFieldCaptionStyle(theme)
  let layout: ViewStyle = { gap }

  // A framed control fills its cell. Anything else keeps the cell's own padding.
  if (grouped) {
    layout = claimed
      ? { flexGrow: 1 }
      : { flexGrow: 1, gap, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm }
  }

  const messages = (
    <>
      {claimed ? description : null}
      {error}
    </>
  )

  const hasMessages = Boolean(error) || (claimed && Boolean(description))

  return (
    <View ref={ref} {...props} style={[layout, style]}>
      {claimed ? null : label(grouped ? caption : null)}
      {claimed ? null : description}
      <LumenFieldLabelSlotContext value={{ ...slot, label: label(caption) }}>{children}</LumenFieldLabelSlotContext>
      {grouped && claimed && hasMessages ? (
        <View style={{ gap, paddingBottom: theme.spacing.sm, paddingHorizontal: theme.spacing.md }}>{messages}</View>
      ) : (
        messages
      )}
    </View>
  )
}

/** The label takes a leading column while the field is wide enough, and sits on top otherwise. */
const StartLabelLayout = ({
  children,
  description,
  error,
  gap,
  label,
  ref,
  slot,
  style,
  ...props
}: FieldLayoutBodyProps): ReactElement => {
  const theme = useLumenTheme()
  const { fontScale } = useLumenFieldAppearance()
  const [width, setWidth] = useState(0)

  const beside = slot.owner !== null && isLumenFormLayoutWide(width, lumenFieldLabelMetrics.startMinWidth, fontScale)

  const layout: ViewStyle = beside
    ? { alignItems: 'flex-start', columnGap: lumenFieldLabelMetrics.columnGap, flexDirection: 'row' }
    : { gap }

  return (
    <View
      ref={ref}
      {...props}
      onLayout={event => {
        setWidth(event.nativeEvent.layout.width)

        props.onLayout?.(event)
      }}
      style={[layout, style]}
    >
      <View
        style={
          beside
            ? { paddingTop: resolveLumenStartLabelOffset(theme), width: lumenFieldLabelMetrics.columnWidth }
            : undefined
        }
      >
        {label(null)}
      </View>
      <View style={beside ? { flex: 1, gap, minWidth: 0 } : { gap }}>
        {beside ? null : description}
        <LumenFieldLabelSlotContext value={slot}>{children}</LumenFieldLabelSlotContext>
        {beside ? description : null}
        {error}
      </View>
    </View>
  )
}

/**
 * A field's label, control and messages. It places the label where the form appearance asks, and inside the
 * frame in every cell of a joined field set. Only a control with one frame gives up its top label. Internal to
 * the package.
 */
export const LumenFieldLayout = (fieldProps: LumenFieldLayoutProps): ReactElement => {
  const { labelPlacement } = useLumenFieldAppearance()
  const grouped = useLumenFieldCell() !== null
  const [owner, setOwner] = useState<string | null>(null)

  const claim = useCallback((control: string) => {
    setOwner(current => current ?? control)

    return () => {
      setOwner(current => (current === control ? null : current))
    }
  }, [])

  const placement = grouped ? 'inside' : labelPlacement

  if (placement === 'inside') {
    return <InsideLabelLayout {...fieldProps} slot={{ claim, label: null, owner, placement }} />
  }

  if (placement === 'start') {
    return <StartLabelLayout {...fieldProps} slot={{ claim, label: null, owner, placement }} />
  }

  const { children, description, error, gap, label, ref, style, ...props } = fieldProps

  return (
    <View ref={ref} {...props} style={[{ gap }, style]}>
      {label(null)}
      {description}
      {/* A field with its label on top never hands that label to an outer field. */}
      <LumenFieldLabelSlotContext value={null}>{children}</LumenFieldLabelSlotContext>
      {error}
    </View>
  )
}

/**
 * Keeps an outer field's cell, label and list rows away from content that isn't part of it, such as a sheet
 * opened from that field. The look still applies. Internal to the package.
 */
export const LumenFieldScopeReset = ({ children }: { children: ReactNode }): ReactElement => (
  <LumenFieldCellContext value={null}>
    <LumenFieldLabelSlotContext value={null}>
      <LumenChoiceRowContext value={null}>{children}</LumenChoiceRowContext>
    </LumenFieldLabelSlotContext>
  </LumenFieldCellContext>
)

/** Keeps every look away from a control that draws its own edges, such as code cells. Internal to the package. */
export const LumenUnframedField = ({ children }: { children: ReactNode }): ReactElement => (
  <LumenFieldAppearanceContext value={lumenDefaultFieldAppearance}>
    <LumenFieldScopeReset>{children}</LumenFieldScopeReset>
  </LumenFieldAppearanceContext>
)
