import {
  getLumenCharacterCountSnapshot,
  type LumenCharacterCountTemplate,
  resolveLumenCharacterCountConfig
} from '@santi020k/lumen-core/character-count'
import type { LumenFieldError, LumenFormErrorInput } from '@santi020k/lumen-core/forms'
import { type ReactElement, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  type HostInstance,
  Platform,
  Pressable,
  type StyleProp,
  TextInput,
  type TextInputProps,
  type TextProps,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { useLumenAiChangeAnnouncement } from './ai-hooks.js'
import { LumenAiLiveRegion } from './ai-shared.js'
import { LumenControlContentContext } from './control-content-context.js'
import { LumenExpandableContent } from './expandable-content.js'
import { useLumenFieldContext, useLumenFieldFocus } from './field-context.js'
import { type LumenFieldFrame, useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel } from './field-layout.js'
import { LumenButton, LumenText } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import {
  mixLumenColors,
  resolveLumenControlBorderWidth,
  resolveLumenControlPaddingVertical,
  resolveLumenFontFamilyStyle,
  withLumenAlpha
} from './recipes.js'
import { LumenRotatingGlyph } from './rotating-glyph.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenCircleExclamationPointIconGraphic } from './static-icons/circle-exclamation-point.generated.js'
import { LumenListFilterIconGraphic } from './static-icons/list-filter.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlHeights, lumenControlMetrics } from './tokens.generated.js'
import { useLumenCharacterCountAnnouncement, useLumenControllableOpen } from './workflow-hooks.js'
import {
  formatLumenFilterBarFilter,
  formatLumenFilterBarRemoveLabel,
  type LumenFilterBarFilter,
  resolveLumenErrorSummaryEntries,
  resolveLumenInputGroupHint,
  resolveLumenKeyedChildren,
  resolveLumenTouchSlop,
  resolveLumenUniqueItems
} from './workflow-recipes.js'

// Web `.ui-input-group`: addons sit 8 apart, text addons pad 12, an icon sits 12 from the start edge and a
// trailing button 4 from the end edge. Addon text is 14pt; the field keeps the 16pt touch field text.
const inputGroupMetrics = { addonPadding: 12, gap: 8, iconInset: 12, trailingInset: 4 } as const

/** A leading icon starts on the look's own inset, and drops to the value's line below an inside label. */
const resolveLeadingInset = (frame: LumenFieldFrame): ViewStyle => ({
  marginStart: frame.outline ? inputGroupMetrics.iconInset : frame.inset,
  ...(frame.labelShift > 0 ? { paddingTop: frame.labelShift } : {})
})

/** Every look but the default draws one fill, so an addon drops its own and keeps only the divider. */
const resolveAddonLook = (frame: LumenFieldFrame, side: 'leading' | 'trailing'): ViewStyle | null => {
  if (frame.outline && frame.insideLabel === null) return null

  return {
    backgroundColor: 'transparent',
    ...(frame.insideLabel === null ? {} : { borderColor: 'transparent', ...frame.labelSpace }),
    ...(side === 'leading' ? { paddingStart: frame.inset } : { paddingEnd: frame.inset })
  }
}

interface InputGroupAddonProps {
  frame: LumenFieldFrame
  id: string
  side: 'leading' | 'trailing'
  text: string
}

const InputGroupAddon = ({ frame, id, side, text }: InputGroupAddonProps): ReactElement => {
  const theme = useLumenTheme()
  const border = resolveLumenControlBorderWidth(theme)
  // The frame does not clip, so the muted addon rounds its own outer corners inside the border.
  const corner = Math.max(0, theme.radii.sm - border)

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        alignSelf: 'stretch',
        backgroundColor: theme.colors.surfaceMuted,
        borderColor: theme.colors.line,
        justifyContent: 'center',
        paddingHorizontal: inputGroupMetrics.addonPadding,
        ...(side === 'leading'
          ? {
              borderBottomStartRadius: corner,
              borderEndWidth: border,
              borderTopStartRadius: corner,
              marginEnd: -inputGroupMetrics.gap
            }
          : {
              borderBottomEndRadius: corner,
              borderStartWidth: border,
              borderTopEndRadius: corner,
              marginStart: -inputGroupMetrics.gap
            }),
        ...resolveAddonLook(frame, side)
      }}
    >
      <LumenText
        nativeID={id}
        numberOfLines={1}
        style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.4 }}
      >
        {text}
      </LumenText>
    </View>
  )
}

export interface LumenInputGroupProps
  extends Omit<
    TextInputProps,
    'accessibilityLabel' | 'children' | 'editable' | 'onChangeText' | 'readOnly' | 'style' | 'value'
  > {
  /** Accessible name of the field. It isn't drawn: pair the group with `LumenFieldGroup` for a visible label. */
  label: string
  value: string
  onValueChange: (value: string) => void
  /** Muted text joined to the start of the field, such as `https://`. It's read after the field name. */
  leadingText?: string
  /** Muted text joined to the end of the field, such as `.com` or a unit. */
  trailingText?: string
  /** A decorative icon or other content drawn inside the frame before the text. */
  leading?: ReactNode
  /** An action drawn inside the frame after the text, such as an icon button. It keeps its own name. */
  trailing?: ReactNode
  invalid?: boolean
  readOnly?: boolean
  disabled?: boolean
  ref?: LumenTextInputRef
  /** Styles the group frame. */
  style?: StyleProp<ViewStyle>
  /** Web description IDs. Without it, the group reads the enclosing field group's description and error. */
  'aria-describedby'?: string
}

/**
 * A text field joined with text, icon or button addons in one frame. The frame takes the field focus ring;
 * invalid groups mix danger into the edge and read-only groups fill with the muted surface.
 */
export const LumenInputGroup = ({
  'aria-describedby': ariaDescribedBy,
  accessibilityHint,
  accessibilityState,
  disabled = false,
  invalid = false,
  label,
  leading,
  leadingText,
  onBlur,
  onFocus,
  onValueChange,
  placeholderTextColor,
  readOnly = false,
  ref,
  style,
  trailing,
  trailingText,
  value,
  ...props
}: LumenInputGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const field = useLumenFieldContext()
  const focus = useLumenFieldFocus(onFocus, onBlur)
  const id = useId().replaceAll(':', '')
  const leadingId = `${id}-leading`
  const trailingId = `${id}-trailing`
  const isInvalid = invalid || (field?.error ?? false)

  const frame = useLumenFieldFrame(
    { disabled, focused: focus.focused, invalid: isInvalid, readOnly },
    lumenControlHeights.md
  )

  // Text beside an addon keeps clear of it in looks without side padding.
  const addonGap = Math.max(frame.inset, frame.prefixGap)

  const describedBy =
    [ariaDescribedBy, leadingText ? leadingId : undefined, trailingText ? trailingId : undefined]
      .concat(ariaDescribedBy === undefined ? [field?.descriptionId, field?.errorId] : [])
      .filter((entry): entry is string => Boolean(entry))
      .join(' ') || undefined

  return (
    <View
      style={[
        {
          ...frame.container,
          alignItems: 'center',
          flexDirection: 'row',
          gap: inputGroupMetrics.gap,
          minHeight: frame.minHeight
        },
        style
      ]}
    >
      <LumenFieldFrameLabel end={frame.inset} start={frame.inset}>
        {frame.insideLabel}
      </LumenFieldFrameLabel>
      {leadingText ? <InputGroupAddon frame={frame} id={leadingId} side="leading" text={leadingText} /> : null}
      {leading === undefined ? null : (
        <View style={resolveLeadingInset(frame)}>
          <LumenControlContentContext value={theme.colors.inkMuted}>{leading}</LumenControlContentContext>
        </View>
      )}
      <TextInput
        ref={ref}
        {...props}
        accessibilityHint={resolveLumenInputGroupHint(
          accessibilityHint ?? field?.description,
          leadingText,
          trailingText
        )}
        accessibilityLabel={label}
        accessibilityState={{ ...accessibilityState, disabled }}
        aria-describedby={describedBy}
        aria-invalid={isInvalid || undefined}
        aria-required={field?.required === true ? true : undefined}
        editable={!disabled}
        onBlur={focus.onBlur}
        onChangeText={onValueChange}
        onFocus={focus.onFocus}
        placeholderTextColor={placeholderTextColor ?? theme.colors.inkMuted}
        // React Native lets a defined `readOnly` override `editable`, so pass it only when set.
        readOnly={readOnly || undefined}
        style={[
          {
            alignSelf: 'stretch',
            color: frame.color,
            flex: 1,
            fontSize: theme.fontSizes.md,
            minHeight: frame.contentMinHeight,
            minWidth: 0,
            paddingEnd: trailingText || trailing !== undefined ? addonGap : frame.inset,
            paddingStart: leadingText || leading !== undefined ? addonGap : frame.inset,
            paddingVertical: resolveLumenControlPaddingVertical(theme),
            ...frame.labelSpace
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
        value={value}
      />
      {trailing === undefined ? null : (
        // A trailing action keeps its full touch target by overlapping the frame's own border.
        <View style={{ marginEnd: inputGroupMetrics.trailingInset, marginVertical: -frame.container.borderWidth }}>
          <LumenControlContentContext value={theme.colors.inkMuted}>{trailing}</LumenControlContentContext>
        </View>
      )}
      {trailingText ? <InputGroupAddon frame={frame} id={trailingId} side="trailing" text={trailingText} /> : null}
    </View>
  )
}

export interface LumenCharacterCountProps extends Omit<TextProps, 'accessibilityLiveRegion' | 'children'> {
  /** The paired field's current value. The counter never truncates it. */
  text: string
  /** Maximum user-perceived characters: a positive integer up to one billion. Invalid limits draw nothing. */
  max: number
  /** Remaining counts that announce once when typing crosses them. Defaults to 20, 10 and 0. */
  announceAt?: readonly number[]
  locale?: string
  /** Remaining text with `{count}`, or one template per plural category. */
  remainingLabel?: LumenCharacterCountTemplate
  /** Over-limit text with `{count}`, or one template per plural category. */
  overLabel?: LumenCharacterCountTemplate
}

/**
 * Remaining characters for a field, counted as grapheme clusters. Warning color at the first threshold below
 * the limit, danger past it. Crossing a threshold while typing, or entering or leaving the over-limit state, is
 * announced politely; the first render, deletions and a changed limit are not. React Native exposes no IME
 * composition events, so composed text is counted as it arrives.
 */
export const LumenCharacterCount = ({
  announceAt,
  locale,
  max,
  overLabel,
  remainingLabel,
  style,
  text,
  ...props
}: LumenCharacterCountProps): ReactElement | null => {
  const config = resolveLumenCharacterCountConfig({ announceAt, locale, max, overLabel, remainingLabel })
  const snapshot = getLumenCharacterCountSnapshot(config, text)
  const announcement = useLumenCharacterCountAnnouncement(config, snapshot)

  if (!snapshot.text && !announcement) return null

  const tone = { near: 'warning', over: 'danger', within: 'soft' } as const

  return (
    <View>
      {snapshot.text ? (
        <LumenText
          {...props}
          accessibilityLiveRegion="none"
          tone={tone[snapshot.state]}
          style={[
            { fontSize: 13, fontVariant: ['tabular-nums'], lineHeight: 13 * 1.5 },
            snapshot.state === 'over' && { fontWeight: '600' },
            style
          ]}
        >
          {snapshot.text}
        </LumenText>
      ) : null}
      <LumenAiLiveRegion message={announcement} />
    </View>
  )
}

const focusAccessibility = (target: HostInstance | null): void => {
  if (!target) return

  target.focus()

  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

export interface LumenErrorSummaryProps extends Omit<ViewProps, 'children'> {
  /** Field errors, a name-to-messages record, or `{ fields, form }`, like the web ErrorSummary. */
  errors: LumenFormErrorInput
  heading?: string
  /** Moves focus to the field that owns the error. Field entries are buttons only when this is set. */
  onSelectError?: (error: LumenFieldError) => void
  /**
   * Moves accessibility focus to the heading whenever errors appear: when the summary first renders with
   * errors, such as right after a submit, and each time errors return after the summary was empty.
   */
  focusOnAppear?: boolean
  ref?: LumenViewRef
}

// Web `.ui-error-summary`: an 18pt alert icon beside a 15pt heading on a 1.4 line, a 14pt list 4 apart.
const errorSummaryMetrics = { headingLineHeight: 21, headingSize: 15, iconSize: 18, itemLineHeight: 21 } as const

/**
 * Lists form problems after a failed submit. Form-level messages come first, then field errors, which become
 * buttons that call `onSelectError`. Nothing renders without errors. Whenever errors appear, including a first
 * render with errors, accessibility focus moves to the heading.
 */
export const LumenErrorSummary = ({
  errors,
  focusOnAppear = true,
  heading = 'There is a problem',
  onSelectError,
  style,
  ...props
}: LumenErrorSummaryProps): ReactElement | null => {
  const theme = useLumenTheme()
  const entries = resolveLumenErrorSummaryEntries(errors)
  const visible = entries.length > 0
  const headingRef = useRef<HostInstance>(null)
  // Each "no errors → errors" change, a first render with errors included, asks for focus once. The request
  // is tracked in render state, so a Strict Mode effect replay schedules it again instead of losing it.
  const [shown, setShown] = useState(visible)
  const [focusRequest, setFocusRequest] = useState(visible && focusOnAppear ? 1 : 0)

  if (shown !== visible) {
    setShown(visible)

    if (visible && focusOnAppear) setFocusRequest(request => request + 1)
  }

  useEffect(() => {
    if (focusRequest === 0) return

    // Wait a frame so the new heading is in the accessibility tree before focus moves to it.
    const frame = requestAnimationFrame(() => {
      focusAccessibility(headingRef.current)
    })

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [focusRequest])

  if (!visible) return null

  const danger = theme.colors.danger
  const linkColor = mixLumenColors(danger, theme.colors.ink, 0.78)

  return (
    <View
      {...props}
      style={[
        {
          alignItems: 'flex-start',
          backgroundColor: mixLumenColors(danger, theme.colors.surface, 0.06),
          borderColor: mixLumenColors(danger, theme.colors.line, 0.3),
          borderRadius: theme.radii.md,
          borderWidth: resolveLumenControlBorderWidth(theme),
          flexDirection: 'row',
          gap: 12,
          paddingHorizontal: 18,
          paddingVertical: 16
        },
        style
      ]}
    >
      <LumenGlyphIcon
        color={danger}
        icon={LumenCircleExclamationPointIconGraphic}
        size={errorSummaryMetrics.iconSize}
        style={{ marginTop: (errorSummaryMetrics.headingLineHeight - errorSummaryMetrics.iconSize) / 2 }}
      />
      <View style={{ flex: 1, gap: 6, minWidth: 0 }}>
        <View
          ref={headingRef}
          accessible
          accessibilityRole="header"
          // The heading is a programmatic focus target, not a control. A solid zero-width outline replaces the
          // browser's `auto` focus ring, which Chrome draws whatever the width.
          style={Platform.OS === 'web' ? { outlineStyle: 'solid', outlineWidth: 0 } : undefined}
          tabIndex={-1}
        >
          <LumenText
            style={{
              color: theme.colors.ink,
              fontSize: errorSummaryMetrics.headingSize,
              fontWeight: '600',
              lineHeight: errorSummaryMetrics.headingLineHeight
            }}
          >
            {heading}
          </LumenText>
        </View>
        <View accessibilityRole="list" style={{ gap: 4 }}>
          {entries.map(entry => {
            const { field } = entry
            const itemText = {
              fontSize: theme.fontSizes.sm,
              lineHeight: errorSummaryMetrics.itemLineHeight
            }

            if (!field || !onSelectError) {
              return (
                <View key={entry.key} role="listitem">
                  <LumenText style={[itemText, { color: theme.colors.ink }]}>{entry.message}</LumenText>
                </View>
              )
            }

            return (
              <View key={entry.key} role="listitem">
                <Pressable
                  accessibilityLabel={entry.message}
                  accessibilityRole="button"
                  // Each line reaches the platform touch target through its slop.
                  hitSlop={resolveLumenTouchSlop(Platform.OS, errorSummaryMetrics.itemLineHeight)}
                  onPress={() => {
                    onSelectError(field)
                  }}
                  style={({ pressed }) => ({ alignSelf: 'flex-start', opacity: pressed ? 0.72 : 1 })}
                >
                  <LumenText
                    style={[
                      itemText,
                      {
                        color: linkColor,
                        fontWeight: '500',
                        textDecorationColor: withLumenAlpha(danger, 0.4),
                        textDecorationLine: 'underline'
                      }
                    ]}
                  >
                    {entry.message}
                  </LumenText>
                </Pressable>
              </View>
            )
          })}
        </View>
      </View>
    </View>
  )
}

export interface LumenFilterBarProps extends Omit<ViewProps, 'children'> {
  /** Names the bar and labels its disclosure. */
  label?: string
  /** Active filters. A filter repeating an earlier `id` is left out. */
  filters?: readonly LumenFilterBarFilter[]
  /** Called with a filter's `id`. Without it, active filters are plain pills. */
  onRemoveFilter?: (id: string) => void
  /** Shows the reset action while filters are active. */
  onReset?: () => void
  resetLabel?: string
  /** Accessible name of a filter's remove control. Defaults to "Remove {label}: {value}". */
  removeLabel?: (filter: LumenFilterBarFilter) => string
  /** A complete localized result message, such as "24 results". Announced politely when it changes. */
  resultLabel?: string
  /** Turns off removal and reset while results load. */
  pending?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Extra actions after the active filters, such as a save button. */
  actions?: ReactNode
  /** The filter controls shown while the bar is open. They wrap, and the first one grows. */
  children?: ReactNode
  ref?: LumenViewRef
}

// Web `.ui-filter-bar`: an 8pt rhythm, a 32pt summary with 16pt glyphs, and 28pt active filter pills.
const filterBarMetrics = { controlBasis: 192, glyph: 16, pill: 28, summary: 32 } as const

interface FilterPillProps {
  filter: LumenFilterBarFilter
  label: string
  onRemove: (() => void) | undefined
  pending: boolean
}

const FilterPill = ({ filter, label, onRemove, pending }: FilterPillProps): ReactElement => {
  const theme = useLumenTheme()
  const text = formatLumenFilterBarFilter(filter)

  const frame = {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.full,
    borderWidth: resolveLumenControlBorderWidth(theme),
    flexDirection: 'row',
    gap: 4,
    minHeight: filterBarMetrics.pill,
    paddingHorizontal: 10
  } satisfies ViewStyle

  const labelText = (
    <LumenText style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '500', lineHeight: 16 }}>
      {text}
    </LumenText>
  )

  if (!onRemove) return <View style={frame}>{labelText}</View>

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: pending }}
      disabled={pending}
      // The 28pt pill reaches the platform touch target through its slop.
      hitSlop={resolveLumenTouchSlop(Platform.OS, filterBarMetrics.pill)}
      onPress={onRemove}
      style={({ pressed }) => [
        frame,
        {
          backgroundColor: pressed ? theme.colors.surfaceStrong : theme.colors.surfaceMuted,
          opacity: pending ? lumenControlMetrics.disabledOpacity : 1
        }
      ]}
    >
      {labelText}
      <LumenGlyphIcon color={theme.colors.inkMuted} icon={LumenXIconGraphic} size={12} />
    </Pressable>
  )
}

/**
 * A disclosure of filter controls with the active filters under it. The summary toggles the controls and
 * exposes its expanded state; active filters are removable pills; the reset action appears while filters are
 * active. `pending` turns removal and reset off and marks the bar busy.
 */
export const LumenFilterBar = ({
  actions,
  children,
  defaultOpen = true,
  filters: filterInput = [],
  label = 'Filters',
  onOpenChange,
  onRemoveFilter,
  onReset,
  open: openProp,
  pending = false,
  removeLabel = formatLumenFilterBarRemoveLabel,
  resetLabel = 'Reset filters',
  resultLabel,
  style,
  ...props
}: LumenFilterBarProps): ReactElement => {
  const theme = useLumenTheme()
  const { open, setOpen } = useLumenControllableOpen(openProp, defaultOpen, onOpenChange)
  const announcement = useLumenAiChangeAnnouncement(resultLabel ?? '')
  const controls = resolveLumenKeyedChildren(children)
  const filters = resolveLumenUniqueItems(filterInput, filter => filter.id)
  const showReset = onReset !== undefined && filters.length > 0
  const hasActiveRow = filters.length > 0 || showReset || actions !== undefined

  return (
    <View
      {...props}
      accessibilityLabel={label}
      accessibilityState={{ busy: pending }}
      aria-busy={pending}
      role="group"
      style={[{ gap: theme.spacing.sm, minWidth: 0 }, style]}
    >
      <View>
        <View
          style={{
            alignItems: 'flex-start',
            flexDirection: 'row',
            gap: theme.spacing.sm,
            justifyContent: 'space-between'
          }}
        >
          <Pressable
            accessibilityLabel={label}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            aria-expanded={open}
            // The 32pt summary reaches the platform touch target through its slop.
            hitSlop={resolveLumenTouchSlop(Platform.OS, filterBarMetrics.summary)}
            onPress={() => {
              setOpen(!open)
            }}
            style={({ pressed }) => ({
              alignItems: 'center',
              backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
              borderRadius: theme.radii.sm,
              flexDirection: 'row',
              gap: 6,
              marginStart: -theme.spacing.sm,
              minHeight: filterBarMetrics.summary,
              paddingEnd: 6,
              paddingStart: theme.spacing.sm
            })}
          >
            <LumenGlyphIcon
              color={theme.colors.inkMuted}
              icon={LumenListFilterIconGraphic}
              size={filterBarMetrics.glyph}
            />
            <LumenText
              style={{
                color: theme.colors.ink,
                fontSize: theme.fontSizes.sm,
                fontWeight: '600',
                lineHeight: theme.fontSizes.sm * 1.4
              }}
            >
              {label}
            </LumenText>
            <LumenRotatingGlyph
              color={theme.colors.inkMuted}
              degrees={open ? 180 : 0}
              icon={LumenChevronDownIconGraphic}
              size={filterBarMetrics.glyph}
            />
          </Pressable>
          {resultLabel ? (
            <View
              style={{ flexShrink: 1, justifyContent: 'center', maxWidth: '50%', minHeight: filterBarMetrics.summary }}
            >
              <LumenText
                accessibilityLiveRegion="none"
                style={{
                  color: theme.colors.inkSoft,
                  fontSize: 13,
                  fontVariant: ['tabular-nums'],
                  lineHeight: 13 * 1.5,
                  textAlign: 'right'
                }}
              >
                {resultLabel}
              </LumenText>
            </View>
          ) : null}
        </View>
        <LumenExpandableContent expanded={open && controls.length > 0}>
          {() => (
            <View
              style={{
                alignItems: 'flex-end',
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.sm,
                paddingTop: theme.spacing.sm
              }}
            >
              {controls.map(control => (
                <View
                  key={control.key}
                  // Each control shares the row like web `flex: 1 1 12rem`, and the first grows twice as fast.
                  style={{
                    flexBasis: filterBarMetrics.controlBasis,
                    flexGrow: control.position === 0 ? 2 : 1,
                    flexShrink: 1,
                    minWidth: 0
                  }}
                >
                  {control.node}
                </View>
              ))}
            </View>
          )}
        </LumenExpandableContent>
      </View>
      {hasActiveRow ? (
        <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {filters.map(filter => (
            <FilterPill
              key={filter.id}
              filter={filter}
              label={removeLabel(filter)}
              onRemove={
                onRemoveFilter
                  ? () => {
                      onRemoveFilter(filter.id)
                    }
                  : undefined
              }
              pending={pending}
            />
          ))}
          {showReset ? (
            <LumenButton
              disabled={pending}
              hitSlop={resolveLumenTouchSlop(Platform.OS, lumenControlHeights.sm)}
              intent="quiet"
              onPress={onReset}
              size="sm"
            >
              {resetLabel}
            </LumenButton>
          ) : null}
          {actions}
        </View>
      ) : null}
      <LumenAiLiveRegion message={announcement} />
    </View>
  )
}
