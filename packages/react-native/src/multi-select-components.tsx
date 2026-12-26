import { type ComponentRef, type ReactElement, useRef, useState } from 'react'
import { FlatList, Platform, type PressableProps, type TextInput, View } from 'react-native'

import { LumenChip, LumenFieldGroup } from './additional-components.js'
import type { LumenAutocompleteOption } from './advanced-form-components.js'
import { useLumenFieldCellInset } from './field-frame-hook.js'
import { LumenSearchField } from './form-components.js'
import { LumenButton } from './foundation-primitives.js'
import { LumenListBoxOptionRow, LumenListBoxStatus } from './list-box.js'
import { LumenSheet, type LumenSheetProps } from './overlay-components.js'
import { resolveLumenKeyName } from './radio-keyboard.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { useLumenTheme } from './theme-context.js'
import { LumenTreeFieldTrigger } from './tree-select-components.js'

export interface LumenMultiSelectProps {
  chooseLabel?: string
  clearSearchLabel?: string
  description?: string
  doneLabel?: string
  emptyLabel?: string
  enabled?: boolean
  errorMessage?: string
  label: string
  loading?: boolean
  loadingLabel?: string
  onQueryChange: (query: string) => void
  onRetry?: () => void
  onValuesChange: (values: Set<string>) => void
  options: readonly LumenAutocompleteOption[]
  query: string
  readOnly?: boolean
  removeLabel?: (label: string) => string
  resultsErrorMessage?: string
  retryLabel?: string
  safeAreaInsets?: NonNullable<LumenSheetProps['safeAreaInsets']>
  searchLabel?: string
  selectionLabel?: (count: number) => string
  values: ReadonlySet<string>
}

const validateOptions = (options: readonly LumenAutocompleteOption[]): void => {
  if (
    options.some(option => !option.value.trim() || !option.label.trim()) ||
    new Set(options.map(option => option.value)).size !== options.length
  ) {
    throw new Error('MultiSelect options require unique, nonempty values and nonempty labels')
  }
}

type OptionKeyEvent = Parameters<NonNullable<PressableProps['onKeyDown']>>[0]

const toggleValue = (props: LumenMultiSelectProps, value: string): void => {
  const proposal = new Set(props.values)

  if (proposal.has(value)) proposal.delete(value)
  else proposal.add(value)

  props.onValuesChange(proposal)
}

interface ResultOptionProps {
  item: LumenAutocompleteOption
  props: LumenMultiSelectProps
}

const ResultOption = ({ item, props }: ResultOptionProps): ReactElement => {
  const checked = props.values.has(item.value)
  const disabled = item.disabled ?? false

  const toggle = (): void => {
    if (disabled || props.enabled === false || props.readOnly) return

    toggleValue(props, item.value)
  }

  return (
    <LumenListBoxOptionRow
      accessibilityHint={item.description}
      accessibilityLabel={item.label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      aria-disabled={disabled}
      aria-label={item.label}
      description={item.description}
      disabled={disabled}
      label={item.label}
      // Like LumenCheckbox, web rows also toggle with Space.
      onKeyDown={(event: OptionKeyEvent) => {
        const key = resolveLumenKeyName(event)

        if (Platform.OS !== 'web' || event.defaultPrevented || (key !== ' ' && key !== 'Spacebar')) return

        event.preventDefault()

        if (!('repeat' in event.nativeEvent && event.nativeEvent.repeat === true)) toggle()
      }}
      onPress={toggle}
      selected={checked}
    />
  )
}

const Results = (props: LumenMultiSelectProps): ReactElement => {
  if (props.loading)
    return (
      <LumenListBoxStatus accessibilityLiveRegion="polite">
        {props.loadingLabel ?? 'Loading options'}
      </LumenListBoxStatus>
    )

  if (props.resultsErrorMessage)
    return (
      <View>
        <LumenListBoxStatus accessibilityLiveRegion="polite">{props.resultsErrorMessage}</LumenListBoxStatus>
        {props.onRetry ? (
          <LumenButton
            onPress={() => {
              if (props.enabled !== false && !props.readOnly) props.onRetry?.()
            }}
          >
            {props.retryLabel ?? 'Retry'}
          </LumenButton>
        ) : null}
      </View>
    )

  return (
    <FlatList
      data={props.options}
      style={{ maxHeight: 280, flexShrink: 1 }}
      keyExtractor={option => option.value}
      ListEmptyComponent={<LumenListBoxStatus>{props.emptyLabel ?? 'No matching options'}</LumenListBoxStatus>}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => <ResultOption item={item} props={props} />}
    />
  )
}

const SelectedValues = (props: LumenMultiSelectProps & { editable: boolean }): ReactElement | null => {
  const theme = useLumenTheme()
  const inset = useLumenFieldCellInset()
  const removeLabel = props.removeLabel ?? (label => `Remove ${label}`)

  if (props.values.size === 0) return null

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, ...inset }}>
      {Array.from(props.values, value => {
        const option = props.options.find(candidate => candidate.value === value)
        const label = option?.label ?? value

        return (
          <LumenChip
            disabled={!props.editable || (option?.disabled ?? false)}
            key={value}
            label={label}
            onRemove={() => {
              if (!props.editable || option?.disabled) return

              const proposal = new Set(props.values)

              proposal.delete(value)

              props.onValuesChange(proposal)
            }}
            removeLabel={removeLabel(label)}
          />
        )
      })}
    </View>
  )
}

const fieldGroupProps = (props: LumenMultiSelectProps) => ({
  label: props.label,
  ...(props.description === undefined ? {} : { description: props.description }),
  ...(props.errorMessage === undefined ? {} : { errorMessage: props.errorMessage })
})

const MultiSelectControl = (props: LumenMultiSelectProps): ReactElement => {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<ComponentRef<typeof View>>(null)
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null)
  const editable = props.enabled !== false && !props.readOnly
  const selectionLabel = props.selectionLabel ?? (count => `${count} selected`)
  const chooseLabel = props.chooseLabel ?? 'Choose options'

  validateOptions(props.options)

  return (
    <LumenFieldGroup {...fieldGroupProps(props)}>
      <LumenTreeFieldTrigger
        accessibilityLabel={`${chooseLabel} · ${selectionLabel(props.values.size)}`}
        disabled={!editable}
        expanded={open && editable}
        icon={LumenChevronDownIconGraphic}
        invalid={Boolean(props.errorMessage)}
        onPress={() => {
          if (editable) setOpen(true)
        }}
        placeholder={props.values.size === 0}
        readOnly={props.readOnly ?? false}
        ref={triggerRef}
        text={props.values.size === 0 ? chooseLabel : selectionLabel(props.values.size)}
      />
      <SelectedValues {...props} editable={editable} />
      <LumenSheet
        avoidKeyboard
        {...(props.safeAreaInsets === undefined ? {} : { safeAreaInsets: props.safeAreaInsets })}
        initialFocusRef={searchRef}
        returnFocusRef={triggerRef}
        title={props.label}
        visible={open && editable}
        onDismiss={() => {
          setOpen(false)
        }}
        scrollable={false}
        actions={
          <LumenButton
            onPress={() => {
              setOpen(false)
            }}
          >
            {props.doneLabel ?? 'Done'}
          </LumenButton>
        }
      >
        <LumenSearchField
          ref={searchRef}
          accessibilityLabel={props.searchLabel ?? 'Search options'}
          clearLabel={props.clearSearchLabel ?? 'Clear search'}
          prompt={props.searchLabel ?? 'Search options'}
          value={props.query}
          onChangeText={query => {
            if (editable) props.onQueryChange(query)
          }}
        />
        <Results {...props} />
      </LumenSheet>
    </LumenFieldGroup>
  )
}

/** Controlled selection and search; switching to a blocked state closes the transient sheet. */
export const LumenMultiSelect = (props: LumenMultiSelectProps): ReactElement => (
  <MultiSelectControl key={`${props.enabled ?? true}-${props.readOnly ?? false}`} {...props} />
)
