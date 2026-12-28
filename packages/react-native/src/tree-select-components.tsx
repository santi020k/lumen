import { type ReactElement, type ReactNode, useState } from 'react'
import { FlatList, Platform, Pressable, Text, View, type ViewProps } from 'react-native'

import { LumenExpandableContent } from './expandable-content.js'
import { useLumenFieldCellInset, useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel, LumenFieldLayout } from './field-layout.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { nativeLabels } from './native-labels.generated.js'
import { nativeLanguage } from './native-language.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenText } from './primitives.js'
import {
  resolveLumenBorderWidth,
  resolveLumenControlMinHeight,
  resolveLumenControlPaddingVertical,
  resolveLumenFontFamilyStyle,
  resolveLumenShadowStyle
} from './recipes.js'
import { LumenRotatingGlyph } from './rotating-glyph.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { useLumenTheme } from './theme-context.js'
import {
  type LumenTreeNode,
  type LumenTreeOptionAppearance,
  type LumenTreeRow,
  lumenTreeRowMetrics,
  resolveLumenTreeIndent,
  resolveLumenTreeOptionAppearance
} from './tree-recipes.js'
import { LumenTreeSelectModel } from './tree-select-recipes.js'

export interface LumenTreeSelectProps extends Pick<ViewProps, 'style' | 'testID' | 'nativeID' | 'accessibilityHint'> {
  label: string
  nodes: readonly LumenTreeNode[]
  value: string | null
  onValueChange: (value: string) => void
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  error?: string | null | undefined
  placeholder?: string | undefined
  unknownSelectionLabel?: string | undefined
  loadingLabel?: string | undefined
  emptyLabel?: string | undefined
  invalidLabel?: string | undefined
  locale?: string | undefined
  expandedLabel?: string | undefined
  collapsedLabel?: string | undefined
  formatOption?: ((label: string, path: readonly string[], level: number) => string) | undefined
}

// Picker panels sit 6pt below their trigger, with 6pt padding and 2pt between options.
const panelMetrics = { gap: 2, offset: 6, padding: 6 } as const
const triggerIconSize = 16
const optionHitSlop = { bottom: lumenTreeRowMetrics.hitSlop, top: lumenTreeRowMetrics.hitSlop }

export interface LumenTreeFieldTriggerProps {
  accessibilityHint?: string | undefined
  accessibilityLabel: string
  /** Picker triggers announce as a combobox; panel disclosures default to a button. */
  accessibilityRole?: 'button' | 'combobox' | undefined
  accessibilityValue?: { text: string } | undefined
  disabled: boolean
  expanded: boolean
  icon: LumenIconGraphic
  /**
   * Degrees the trailing icon turns; TreeSelect and Picker flip their chevron while open. Setting it
   * animates each change with the standard motion token, snapping under reduced motion.
   */
  iconRotation?: number | undefined
  /** Draws the invalid field edge and exposes `aria-invalid`. */
  invalid?: boolean | undefined
  /** Makes the selection text a polite live region, so Android announces selection changes. */
  liveRegion?: boolean | undefined
  onPress: () => void
  /** Draws the text in muted ink, as an empty field draws its placeholder. */
  placeholder: boolean
  readOnly: boolean
  ref?: LumenViewRef | undefined
  text: string
}

/**
 * A field-styled disclosure for picker panels, shared by TreeSelect, Cascader, Picker and
 * MultiSelect. It uses the text field chrome, drawing the focus edge while its panel is open.
 * Internal to the package.
 */
export const LumenTreeFieldTrigger = ({ ref, ...props }: LumenTreeFieldTriggerProps): ReactElement => {
  const theme = useLumenTheme()
  const invalid = props.invalid ?? false

  const frame = useLumenFieldFrame(
    { disabled: props.disabled, focused: props.expanded, invalid, readOnly: props.readOnly },
    resolveLumenControlMinHeight('md')
  )

  return (
    <Pressable
      ref={ref}
      accessibilityHint={props.accessibilityHint}
      accessibilityRole={props.accessibilityRole ?? 'button'}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled, expanded: props.expanded }}
      accessibilityValue={props.accessibilityValue}
      aria-invalid={invalid || undefined}
      disabled={props.disabled}
      onPress={() => {
        if (!props.disabled) props.onPress()
      }}
      style={{
        ...frame.container,
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        minHeight: frame.minHeight,
        paddingHorizontal: frame.inset,
        paddingVertical: resolveLumenControlPaddingVertical(theme),
        ...frame.labelSpace
      }}
    >
      <LumenFieldFrameLabel end={frame.inset} start={frame.inset}>
        {frame.insideLabel}
      </LumenFieldFrameLabel>
      <Text
        accessibilityLiveRegion={props.liveRegion ? 'polite' : undefined}
        style={[
          { color: props.placeholder ? theme.colors.inkMuted : frame.color, flex: 1, fontSize: theme.fontSizes.md },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {props.text}
      </Text>
      {props.iconRotation === undefined ? (
        <LumenGlyphIcon color={theme.colors.inkMuted} icon={props.icon} size={triggerIconSize} />
      ) : (
        // Turns with the standard motion token, like the tree disclosure chevron; reduced motion snaps it.
        <LumenRotatingGlyph
          color={theme.colors.inkMuted}
          degrees={props.iconRotation}
          icon={props.icon}
          size={triggerIconSize}
        />
      )}
    </Pressable>
  )
}

/** The surface that holds picker options below a field trigger. Internal to the package. */
export const LumenTreePanel = ({ children }: { children: ReactNode }): ReactElement => {
  const theme = useLumenTheme()
  const inset = useLumenFieldCellInset()

  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.md,
          borderWidth: resolveLumenBorderWidth(theme),
          gap: panelMetrics.gap,
          marginTop: panelMetrics.offset,
          padding: panelMetrics.padding
        },
        resolveLumenShadowStyle(theme, 'lg'),
        inset
      ]}
    >
      {children}
    </View>
  )
}

export interface LumenTreeOptionRowProps {
  accessibilityLabel: string
  blocked: boolean
  /** Extra leading inset for hierarchy depth. */
  indent?: number | undefined
  label: string
  leading?: ReactNode
  onPress: () => void
  paddingVertical: number
  selected: boolean
  trailing?: ReactNode
}

/**
 * A TreeSelect or Cascader option: a quiet 32pt row whose hit slop reaches the 44pt touch target.
 * Internal to the package.
 */
export const LumenTreeOptionRow = (props: LumenTreeOptionRowProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  const appearance = (pressed: boolean): LumenTreeOptionAppearance =>
    resolveLumenTreeOptionAppearance(theme, { blocked: props.blocked, pressed, selected: props.selected })

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.blocked, selected: props.selected }}
      disabled={props.blocked}
      hitSlop={optionHitSlop}
      onPress={props.onPress}
      style={({ pressed }) => {
        const colors = appearance(pressed)

        return {
          alignItems: 'center',
          backgroundColor: colors.backgroundColor,
          borderRadius: theme.radii.sm,
          flexDirection: 'row',
          gap: lumenTreeRowMetrics.gap,
          minHeight: lumenTreeRowMetrics.minHeight,
          opacity: colors.opacity,
          paddingEnd: lumenTreeRowMetrics.paddingHorizontal,
          paddingStart: lumenTreeRowMetrics.paddingHorizontal + (props.indent ?? 0),
          paddingVertical: props.paddingVertical
        }
      }}
    >
      {({ pressed }) => {
        const colors = appearance(pressed)

        return (
          <>
            {props.leading}
            <Text
              style={[
                { color: colors.color, flex: 1, fontSize: theme.fontSizes.sm, fontWeight: colors.fontWeight },
                fontFamily
              ]}
            >
              {props.label}
            </Text>
            {props.trailing}
          </>
        )
      }}
    </Pressable>
  )
}

const defaultOption = (_label: string, path: readonly string[], level: number): string =>
  `${path.join(' / ')}, level ${level}`

const statusLabel = (props: LumenTreeSelectProps, model: LumenTreeSelectModel): string | null => {
  if (props.loading) return props.loadingLabel ?? 'Loading'

  if (props.error !== undefined && props.error !== null) return props.error

  if (!model.valid) return props.invalidLabel ?? 'Invalid options'

  return null
}

const TreeSelectOption = ({
  props,
  model,
  row,
  close
}: {
  props: LumenTreeSelectProps
  model: LumenTreeSelectModel
  row: LumenTreeRow
  close: () => void
}): ReactElement => {
  const theme = useLumenTheme()
  const blocked = (props.disabled ?? false) || (props.readOnly ?? false) || !model.canSelect(row.node.id)
  const path = model.tree.path(row.node.id).map(node => node.label)
  const name = (props.formatOption ?? defaultOption)(row.node.label, path, row.depth + 1)

  return (
    <LumenTreeOptionRow
      accessibilityLabel={name}
      blocked={blocked}
      indent={resolveLumenTreeIndent(row.depth)}
      label={row.node.label}
      leading={
        // Every branch is shown open, so parents carry a static down chevron and leaves reserve its slot.
        row.hasChildren ? (
          <LumenGlyphIcon
            color={theme.colors.inkMuted}
            icon={LumenChevronDownIconGraphic}
            size={lumenTreeRowMetrics.chevronSize}
          />
        ) : (
          <View style={{ height: lumenTreeRowMetrics.chevronSize, width: lumenTreeRowMetrics.chevronSize }} />
        )
      }
      onPress={() => {
        if (blocked) return

        const next = model.selecting(row.node.id, props.value)

        if (next !== null && next !== props.value) props.onValueChange(next)

        close()
      }}
      paddingVertical={lumenTreeRowMetrics.paddingVertical}
      selected={props.value === row.node.id}
    />
  )
}

export const LumenTreeSelect = (props: LumenTreeSelectProps): ReactElement => {
  const theme = useLumenTheme()
  const [open, setOpen] = useState(false)
  const lang = nativeLanguage(props.locale)
  const model = new LumenTreeSelectModel(props.nodes)
  const status = statusLabel(props, model)
  const selection = model.selectionLabel(
    props.value,
    props.placeholder ?? 'Select…',
    props.unknownSelectionLabel ?? 'Unavailable selection'
  )

  return (
    <LumenFieldLayout
      testID={props.testID}
      nativeID={props.nativeID}
      accessibilityLabel={props.label}
      accessibilityHint={props.accessibilityHint}
      gap={theme.spacing.sm}
      label={caption => (
        <LumenText numberOfLines={caption ? 1 : undefined} style={caption} variant="label">
          {props.label}
        </LumenText>
      )}
      style={props.style}
    >
      {status === null ? null : <LumenText accessibilityLiveRegion="polite">{selection}</LumenText>}
      {status === null ? (
        <View>
          <LumenTreeFieldTrigger
            accessibilityLabel={`${props.label}: ${selection}`}
            accessibilityValue={{
              text: open
                ? (props.expandedLabel ?? nativeLabels.expanded[lang])
                : (props.collapsedLabel ?? nativeLabels.collapsed[lang])
            }}
            disabled={props.disabled ?? false}
            expanded={open}
            icon={LumenChevronDownIconGraphic}
            iconRotation={open ? 180 : 0}
            onPress={() => {
              setOpen(current => !current)
            }}
            placeholder={props.value === null}
            readOnly={props.readOnly ?? false}
            text={selection}
          />
          <LumenExpandableContent expanded={open}>
            {() => (
              <LumenTreePanel>
                <FlatList
                  nestedScrollEnabled
                  style={{ maxHeight: 320 }}
                  contentContainerStyle={{ gap: panelMetrics.gap }}
                  accessibilityLabel={props.label}
                  data={model.rows}
                  keyExtractor={row => row.node.id}
                  ListEmptyComponent={<LumenText>{props.emptyLabel ?? 'No options'}</LumenText>}
                  renderItem={({ item }) => (
                    <TreeSelectOption
                      props={props}
                      model={model}
                      row={item}
                      close={() => {
                        setOpen(false)
                      }}
                    />
                  )}
                />
              </LumenTreePanel>
            )}
          </LumenExpandableContent>
        </View>
      ) : (
        <LumenText accessibilityLiveRegion="polite">{status}</LumenText>
      )}
    </LumenFieldLayout>
  )
}
