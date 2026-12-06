import { type ReactElement, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  I18nManager,
  Platform,
  Pressable,
  Text,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenText } from './primitives.js'
import { resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenCheckbox } from './selection-components.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'
import {
  isLumenTreeIdSet,
  LumenTreeModel,
  type LumenTreeNode,
  type LumenTreeRow,
  type LumenTreeRowAppearance,
  lumenTreeRowMetrics,
  resolveLumenTreeChevronRotation,
  resolveLumenTreeGuides,
  resolveLumenTreeIndent,
  resolveLumenTreeRowAppearance
} from './tree-recipes.js'

export interface LumenTreeProps extends Omit<ViewProps, 'children'> {
  label: string
  nodes: readonly LumenTreeNode[]
  expandedIds: ReadonlySet<string>
  onExpandedChange: (expandedIds: Set<string>) => void
  selectedIds?: ReadonlySet<string> | undefined
  onSelectionChange?: ((selectedIds: Set<string>) => void) | undefined
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  error?: string | null | undefined
  loadingLabel?: string | undefined
  emptyLabel?: string | undefined
  invalidLabel?: string | undefined
  formatDisclosure?: ((label: string, expanded: boolean) => string) | undefined
  formatLevel?: ((depth: number) => string) | undefined
}

interface TreeMotion {
  reducedMotion: boolean
  rtl: boolean
}

interface TreeRowPosition {
  previousDepth: number | undefined
  nextDepth: number | undefined
}

interface TreeRowProps extends TreeRowPosition {
  row: LumenTreeRow
  model: LumenTreeModel
  props: LumenTreeProps
  motion: TreeMotion
}

/** Values one row resolves once and shares between its frame variants. */
interface TreeRowParts {
  appearance: LumenTreeRowAppearance
  disabled: boolean
  expanded: boolean
  frame: ViewStyle
  leading: ReactElement
  level: string
  pressHandlers: { onPressIn: () => void; onPressOut: () => void }
  selected: boolean
}

const emptyTreeSelection: ReadonlySet<string> = new Set()
const minimumTouchTarget = 44
const { chevronSize, hitSlop } = lumenTreeRowMetrics
const rowHitSlop = { bottom: hitSlop, top: hitSlop }
// A bare chevron is 14pt, so its disclosure needs slop on every side to reach the touch target.
const disclosureHitSlop = (minimumTouchTarget - chevronSize) / 2
// Selection checkboxes fill the row's content box between its vertical padding.
const checkboxHeight = lumenTreeRowMetrics.minHeight - lumenTreeRowMetrics.paddingVertical * 2
const checkboxHitSlop = (minimumTouchTarget - checkboxHeight) / 2

const validTreeContent = (model: LumenTreeModel, selection: unknown): boolean =>
  model.valid && (selection === undefined || isLumenTreeIdSet(selection))

const formatTreeDisclosure = (label: string, expanded: boolean): string =>
  `${expanded ? 'Collapse' : 'Expand'} ${label}`
const formatTreeLevel = (depth: number): string => `Level ${depth + 1}`

/** Tracks the platform reduce-motion preference, defaulting to no animation until it is known. */
const useReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(true)

  useEffect(() => {
    let active = true
    let changed = false

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true

      setReduced(value)
    })

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active && !changed) setReduced(value)

        return value
      })
      .catch(() => {
        /* Keep the conservative no-animation fallback. */
      })

    return () => {
      active = false

      subscription.remove()
    }
  }, [])

  return reduced
}

/** The disclosure chevron turns with the standard motion token; reduced motion snaps it into place. */
const TreeChevron = ({
  color,
  expanded,
  motion
}: {
  color: string
  expanded: boolean
  motion: TreeMotion
}): ReactElement => {
  const theme = useLumenTheme()
  const degrees = resolveLumenTreeChevronRotation(expanded, motion.rtl)
  const appliedDegrees = useRef(degrees)

  const [rotation] = useState(() => {
    const value = new Animated.Value(degrees)

    return { rotate: value.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }), value }
  })

  useEffect(() => {
    const turned = appliedDegrees.current !== degrees

    appliedDegrees.current = degrees

    const animation =
      turned && !motion.reducedMotion
        ? Animated.timing(rotation.value, {
            duration: theme.durations.standard,
            easing: Easing.bezier(...lumenEasings.standard),
            toValue: degrees,
            useNativeDriver: Platform.OS !== 'web'
          })
        : undefined

    if (animation) animation.start()
    else rotation.value.setValue(degrees)

    return () => {
      animation?.stop()
    }
  }, [degrees, motion.reducedMotion, rotation, theme.durations.standard])

  return (
    <Animated.View style={{ transform: [{ rotate: rotation.rotate }] }}>
      <LumenGlyphIcon color={color} icon={LumenChevronRightIconGraphic} size={chevronSize} />
    </Animated.View>
  )
}

const TreeLabel = ({ appearance, label }: { appearance: LumenTreeRowAppearance; label: string }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <Text
      style={[
        {
          color: appearance.color,
          flexShrink: 1,
          fontSize: theme.fontSizes.sm,
          fontWeight: appearance.fontWeight,
          lineHeight: theme.fontSizes.sm * 1.25
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS)
      ]}
    >
      {label}
    </Text>
  )
}

/** Multi-selection rows: a compact disclosure for branches, then the selection checkbox, which owns the label. */
const SelectableTreeRow = ({ row, model, props, parts }: TreeRowProps & { parts: TreeRowParts }): ReactElement => {
  const readOnly = Boolean(props.readOnly)
  const formatDisclosure = props.formatDisclosure ?? formatTreeDisclosure

  return (
    <View style={parts.frame}>
      {row.hasChildren ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={formatDisclosure(row.node.label, parts.expanded)}
          accessibilityState={{ disabled: parts.disabled, expanded: parts.expanded }}
          accessibilityValue={{ text: parts.level }}
          disabled={parts.disabled}
          hitSlop={disclosureHitSlop}
          onPress={() => {
            if (!parts.disabled) props.onExpandedChange(model.togglingExpansion(row.node.id, props.expandedIds))
          }}
          {...parts.pressHandlers}
        >
          {parts.leading}
        </Pressable>
      ) : (
        parts.leading
      )}
      <LumenCheckbox
        accessibilityLabel={row.node.label}
        accessibilityValue={{ text: parts.level }}
        label={row.node.label}
        checked={parts.selected}
        disabled={parts.disabled || readOnly}
        hitSlop={{ bottom: checkboxHitSlop, top: checkboxHitSlop }}
        onCheckedChange={() => {
          if (!parts.disabled && !readOnly) {
            props.onSelectionChange?.(model.togglingSelection(row.node.id, props.selectedIds ?? emptyTreeSelection))
          }
        }}
        {...parts.pressHandlers}
        style={{ alignItems: 'center', flex: 1, minHeight: checkboxHeight, paddingVertical: 0 }}
      />
    </View>
  )
}

/** Rows without a selection control: branches are one disclosure row, leaves one accessible element. */
const TreeRowFrame = ({ row, model, props, parts }: TreeRowProps & { parts: TreeRowParts }): ReactElement => {
  const label = <TreeLabel appearance={parts.appearance} label={row.node.label} />

  if (!row.hasChildren) {
    return (
      <View
        accessible
        accessibilityLabel={row.node.label}
        accessibilityState={{ disabled: parts.disabled, selected: parts.selected }}
        accessibilityValue={{ text: parts.level }}
        style={parts.frame}
      >
        {parts.leading}
        {label}
      </View>
    )
  }

  const formatDisclosure = props.formatDisclosure ?? formatTreeDisclosure

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={formatDisclosure(row.node.label, parts.expanded)}
      accessibilityState={{ disabled: parts.disabled, expanded: parts.expanded, selected: parts.selected }}
      accessibilityValue={{ text: parts.level }}
      disabled={parts.disabled}
      hitSlop={rowHitSlop}
      onPress={() => {
        if (!parts.disabled) props.onExpandedChange(model.togglingExpansion(row.node.id, props.expandedIds))
      }}
      {...parts.pressHandlers}
      style={parts.frame}
    >
      {parts.leading}
      {label}
    </Pressable>
  )
}

const TreeRowView = (rowProps: TreeRowProps): ReactElement => {
  const { row, props, motion } = rowProps
  const theme = useLumenTheme()
  const [pressed, setPressed] = useState(false)
  const disabled = Boolean(props.disabled) || row.disabled
  const expanded = Set.prototype.has.call(props.expandedIds, row.node.id)
  const selected = Set.prototype.has.call(props.selectedIds ?? emptyTreeSelection, row.node.id)
  const appearance = resolveLumenTreeRowAppearance(theme, { disabled, parent: row.hasChildren, pressed, selected })

  const parts: TreeRowParts = {
    appearance,
    disabled,
    expanded,
    frame: {
      alignItems: 'center',
      backgroundColor: appearance.backgroundColor,
      borderRadius: theme.radii.sm,
      flexDirection: 'row',
      gap: lumenTreeRowMetrics.gap,
      marginStart: resolveLumenTreeIndent(row.depth),
      minHeight: lumenTreeRowMetrics.minHeight,
      paddingHorizontal: lumenTreeRowMetrics.paddingHorizontal,
      paddingVertical: lumenTreeRowMetrics.paddingVertical
    },
    leading: row.hasChildren ? (
      <TreeChevron color={appearance.chevronColor} expanded={expanded} motion={motion} />
    ) : (
      // Leaves reserve the disclosure slot so every label at one level starts on the same edge.
      <View style={{ height: chevronSize, width: chevronSize }} />
    ),
    // The depth is announced as the row's accessibility value instead of drawn as text.
    level: (props.formatLevel ?? formatTreeLevel)(row.depth),
    pressHandlers: {
      onPressIn: () => {
        setPressed(true)
      },
      onPressOut: () => {
        setPressed(false)
      }
    },
    selected
  }

  const selectable = props.onSelectionChange !== undefined && row.node.selectable !== false

  return (
    <View>
      {/* One 1pt guide per indented ancestor level, under that ancestor's chevron. */}
      {resolveLumenTreeGuides(row.depth, rowProps.previousDepth, rowProps.nextDepth).map(guide => (
        <View
          key={guide.start}
          style={{
            backgroundColor: theme.colors.line,
            bottom: guide.bottom,
            pointerEvents: 'none',
            position: 'absolute',
            start: guide.start,
            top: guide.top,
            width: lumenTreeRowMetrics.guideWidth
          }}
        />
      ))}
      {selectable ? <SelectableTreeRow {...rowProps} parts={parts} /> : <TreeRowFrame {...rowProps} parts={parts} />}
    </View>
  )
}

const TreeContent = (props: LumenTreeProps): ReactElement => {
  const reducedMotion = useReducedMotion()
  const model = new LumenTreeModel(props.nodes)

  if (props.loading) return <LumenText accessibilityRole="progressbar">{props.loadingLabel ?? 'Loading'}</LumenText>

  if (props.error) return <LumenText accessibilityRole="alert">{props.error}</LumenText>

  if (!validTreeContent(model, props.selectedIds)) {
    return <LumenText accessibilityRole="alert">{props.invalidLabel ?? 'Invalid tree data'}</LumenText>
  }

  if (props.nodes.length === 0) return <LumenText>{props.emptyLabel ?? 'No items'}</LumenText>

  const rows = model.visibleRows(props.expandedIds)

  if (rows.length === 0)
    return <LumenText accessibilityRole="alert">{props.invalidLabel ?? 'Invalid tree data'}</LumenText>

  const motion: TreeMotion = { reducedMotion, rtl: I18nManager.isRTL }

  return (
    <View style={{ gap: lumenTreeRowMetrics.listGap, padding: lumenTreeRowMetrics.listPadding }}>
      {rows.map((row, index) => (
        <TreeRowView
          key={row.node.id}
          row={row}
          model={model}
          props={props}
          motion={motion}
          previousDepth={rows[index - 1]?.depth}
          nextDepth={rows[index + 1]?.depth}
        />
      ))}
    </View>
  )
}

export const LumenTree = ({
  label,
  nodes,
  expandedIds,
  onExpandedChange,
  selectedIds,
  onSelectionChange,
  disabled,
  readOnly,
  loading,
  error,
  loadingLabel,
  emptyLabel,
  invalidLabel,
  formatDisclosure,
  formatLevel,
  style,
  ...props
}: LumenTreeProps): ReactElement => (
  <View {...props} accessibilityLabel={label} style={style}>
    <LumenText>{label}</LumenText>
    <TreeContent
      label={label}
      nodes={nodes}
      expandedIds={expandedIds}
      onExpandedChange={onExpandedChange}
      selectedIds={selectedIds}
      onSelectionChange={onSelectionChange}
      disabled={disabled}
      readOnly={readOnly}
      loading={loading}
      error={error}
      loadingLabel={loadingLabel}
      emptyLabel={emptyLabel}
      invalidLabel={invalidLabel}
      formatDisclosure={formatDisclosure}
      formatLevel={formatLevel}
    />
  </View>
)
