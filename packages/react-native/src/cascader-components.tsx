import { type ReactElement, useState } from 'react'
import { I18nManager, View, type ViewProps } from 'react-native'

import { LumenCascaderModel } from './cascader-recipes.js'
import { LumenExpandableContent } from './expandable-content.js'
import { LumenFieldLayout } from './field-layout.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenText } from './primitives.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { useLumenTheme } from './theme-context.js'
import { type LumenTreeNode, lumenTreeRowMetrics } from './tree-recipes.js'
import { LumenTreeFieldTrigger, LumenTreeOptionRow, LumenTreePanel } from './tree-select-components.js'

export interface LumenCascaderProps extends Omit<ViewProps, 'children'> {
  label: string
  nodes: readonly LumenTreeNode[]
  selectedPath: readonly string[]
  onSelectionChange: (path: readonly string[]) => void
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  error?: string | null | undefined
  loadingLabel?: string | undefined
  emptyLabel?: string | undefined
  invalidLabel?: string | undefined
  unknownSelectionLabel?: string | undefined
  placeholder?: string | undefined
  backLabel?: string | undefined
  formatDisclosure?: ((label: string) => string) | undefined
}

// Cascader options are 6×8 rows, like web `.ui-cascader__option`.
const optionPaddingVertical = 6

const defaultDisclosure = (name: string): string => `Open ${name}`

const selectionLabel = (props: LumenCascaderProps, model: LumenCascaderModel): string => {
  if (!model.isPathValid(props.selectedPath)) return props.unknownSelectionLabel ?? 'Unavailable selection'

  if (props.selectedPath.length === 0) return props.placeholder ?? 'Select…'

  return props.selectedPath.map(id => model.tree.node(id)?.label ?? id).join(' / ')
}

/** Horizontal chevrons point toward the reading direction, so they mirror in right-to-left layouts. */
const DirectionalChevron = ({ icon }: { icon: LumenIconGraphic }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <LumenGlyphIcon
      color={theme.colors.inkMuted}
      icon={icon}
      size={lumenTreeRowMetrics.chevronSize}
      style={I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
    />
  )
}

const CascaderOption = ({
  node,
  model,
  props,
  browse,
  close
}: {
  node: LumenTreeNode
  model: LumenCascaderModel
  props: LumenCascaderProps
  browse: (id: string) => void
  close: () => void
}): ReactElement => {
  const branch = model.tree.childrenOf(node.id).length > 0
  const leafBlocked = Boolean(props.readOnly) || !model.canSelect(node.id)
  const blocked = Boolean(props.disabled) || model.tree.isDisabled(node.id) || (!branch && leafBlocked)
  const disclosure = props.formatDisclosure ?? defaultDisclosure

  return (
    <LumenTreeOptionRow
      accessibilityLabel={branch ? disclosure(node.label) : node.label}
      blocked={blocked}
      label={node.label}
      onPress={() => {
        if (blocked) return

        if (branch) {
          browse(node.id)

          return
        }

        props.onSelectionChange(model.selecting(node.id, props.selectedPath))

        close()
      }}
      paddingVertical={optionPaddingVertical}
      selected={!branch && model.isPathValid(props.selectedPath) && props.selectedPath.at(-1) === node.id}
      trailing={branch ? <DirectionalChevron icon={LumenChevronRightIconGraphic} /> : null}
    />
  )
}

const browsingParent = (id: string | null, model: LumenCascaderModel): LumenTreeNode | undefined => {
  if (!id || model.tree.isDisabled(id)) return undefined

  return model.tree.node(id)
}

const CascaderOptions = ({
  model,
  props,
  close
}: {
  model: LumenCascaderModel
  props: LumenCascaderProps
  close: () => void
}): ReactElement => {
  const [browsingId, setBrowsingId] = useState<string | null>(null)
  const parent = browsingParent(browsingId, model)
  const options = model.tree.childrenOf(parent?.id ?? null)
  const backLabel = props.backLabel ?? 'Back'

  return (
    <LumenTreePanel>
      {parent ? (
        <LumenTreeOptionRow
          accessibilityLabel={backLabel}
          blocked={Boolean(props.disabled)}
          label={backLabel}
          leading={<DirectionalChevron icon={LumenChevronLeftIconGraphic} />}
          onPress={() => {
            if (!props.disabled) setBrowsingId(parent.parentId ?? null)
          }}
          paddingVertical={optionPaddingVertical}
          selected={false}
        />
      ) : null}
      {parent ? (
        <LumenText
          tone="muted"
          variant="caption"
          style={{
            paddingHorizontal: lumenTreeRowMetrics.paddingHorizontal,
            paddingVertical: lumenTreeRowMetrics.paddingVertical
          }}
        >
          {model.tree
            .path(parent.id)
            .map(node => node.label)
            .join(' / ')}
        </LumenText>
      ) : null}
      {options.length === 0 ? <LumenText>{props.emptyLabel ?? 'No options'}</LumenText> : null}
      {options.map(node => (
        <CascaderOption key={node.id} node={node} model={model} props={props} browse={setBrowsingId} close={close} />
      ))}
    </LumenTreePanel>
  )
}

/** Loading, error and invalid graphs replace the trigger, so no stale action stays reachable. */
const CascaderStatus = ({ props }: { props: LumenCascaderProps }): ReactElement => {
  if (props.loading) return <LumenText accessibilityRole="progressbar">{props.loadingLabel ?? 'Loading'}</LumenText>

  if (props.error) return <LumenText accessibilityRole="alert">{props.error}</LumenText>

  return <LumenText accessibilityRole="alert">{props.invalidLabel ?? 'Invalid options'}</LumenText>
}

export const LumenCascader = ({
  label,
  nodes,
  selectedPath,
  onSelectionChange,
  disabled,
  readOnly,
  loading,
  error,
  loadingLabel,
  emptyLabel,
  invalidLabel,
  unknownSelectionLabel,
  placeholder,
  backLabel,
  formatDisclosure,
  style,
  ...viewProps
}: LumenCascaderProps): ReactElement => {
  const theme = useLumenTheme()
  const [open, setOpen] = useState(false)

  const props: LumenCascaderProps = {
    label,
    nodes,
    selectedPath,
    onSelectionChange,
    disabled,
    readOnly,
    loading,
    error,
    loadingLabel,
    emptyLabel,
    invalidLabel,
    unknownSelectionLabel,
    placeholder,
    backLabel,
    formatDisclosure
  }

  const model = new LumenCascaderModel(nodes)
  const selection = selectionLabel(props, model)
  const ready = !loading && !error && model.tree.valid

  return (
    <LumenFieldLayout
      {...viewProps}
      accessibilityLabel={label}
      gap={theme.spacing.sm}
      label={caption => (
        <LumenText numberOfLines={caption ? 1 : undefined} style={caption} variant="label">
          {label}
        </LumenText>
      )}
      style={style}
    >
      {ready ? (
        <View>
          <LumenTreeFieldTrigger
            accessibilityLabel={`${label}: ${selection}`}
            disabled={Boolean(disabled)}
            expanded={open}
            // A chevron-down trigger, like the web cascader and the tree select, turns while open.
            icon={LumenChevronDownIconGraphic}
            iconRotation={open ? 180 : 0}
            liveRegion
            onPress={() => {
              setOpen(current => !current)
            }}
            placeholder={model.isPathValid(selectedPath) && selectedPath.length === 0}
            readOnly={Boolean(readOnly)}
            text={selection}
          />
          <LumenExpandableContent expanded={open}>
            {() => (
              <CascaderOptions
                model={model}
                props={props}
                close={() => {
                  setOpen(false)
                }}
              />
            )}
          </LumenExpandableContent>
        </View>
      ) : (
        <>
          <LumenText accessibilityLiveRegion="polite">{selection}</LumenText>
          <CascaderStatus props={props} />
        </>
      )}
    </LumenFieldLayout>
  )
}
