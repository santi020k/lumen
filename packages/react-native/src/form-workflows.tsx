import { type ReactElement, useState } from 'react'
import { useWindowDimensions, View } from 'react-native'

import type { LumenCommandItem } from './command-recipes.js'
import { LumenSearchField } from './form-components.js'
import { LumenButton, LumenText, LumenTextField } from './foundation-primitives.js'
import { LumenStack } from './layout-primitives.js'
import { nativeLabels } from './native-labels.generated.js'
import {
  LumenAdaptiveModal,
  type LumenAdaptiveModalProps,
  LumenSheet,
  type LumenSheetProps
} from './overlay-components.js'
import { type SearchDialogResultState, useSearchDialogResults } from './search-dialog-hooks.js'
import { SearchDialogResultList } from './search-dialog-results.js'
import { isSheetSpaceCompact } from './sheet-layout.js'
import { useLumenTheme } from './theme-context.js'

const language = (locale?: string) => (locale?.split(/[-_]/u, 1)[0]?.toLowerCase() === 'es' ? 'es' : 'en')

export interface LumenDialogFormProps extends Omit<LumenAdaptiveModalProps, 'confirmLoading' | 'onConfirm'> {
  locale?: string
  onSubmit: () => void
  pending?: boolean
}

/** The host owns submission and validation. The adaptive modal gates every dismissal path while saving. */
export const LumenDialogForm = ({
  locale,
  pending = false,
  onSubmit,
  ...props
}: LumenDialogFormProps): ReactElement => {
  const lang = language(locale)
  return (
    <LumenAdaptiveModal
      cancelLabel={nativeLabels.cancel[lang]}
      confirmLabel={nativeLabels.save[lang]}
      {...props}
      confirmDisabled={pending || props.confirmDisabled === true}
      confirmLoading={pending}
      onConfirm={() => {
        if (!pending && !props.confirmDisabled) onSubmit()
      }}
    />
  )
}

export interface LumenInlineEditProps {
  label: string
  value: string
  editing: boolean
  onEditingChange: (editing: boolean) => void
  /** Close the editor on successful save. Keep it open on error to preserve the draft. */
  onSave: (value: string) => void
  error?: string
  pending?: boolean
  locale?: string
  cancelLabel?: string
  editLabel?: string
  saveLabel?: string
}

const Draft = (props: LumenInlineEditProps) => {
  const [draft, setDraft] = useState(props.value)
  const lang = language(props.locale)
  const save = () => {
    if (!props.pending) props.onSave(draft)
  }

  return (
    <LumenStack gap="sm">
      <LumenTextField
        accessibilityLabel={props.label}
        autoFocus
        editable={!props.pending}
        error={Boolean(props.error)}
        onChangeText={setDraft}
        onSubmitEditing={save}
        value={draft}
      />
      {props.error ? <LumenText accessibilityRole="alert">{props.error}</LumenText> : null}
      <LumenStack direction="row" gap="sm" wrap>
        <LumenButton
          disabled={props.pending === true}
          intent="quiet"
          onPress={() => {
            props.onEditingChange(false)
          }}
        >
          {props.cancelLabel ?? nativeLabels.cancel[lang]}
        </LumenButton>
        <LumenButton loading={props.pending === true} onPress={save}>
          {props.saveLabel ?? nativeLabels.save[lang]}
        </LumenButton>
      </LumenStack>
    </LumenStack>
  )
}

export const LumenInlineEdit = (props: LumenInlineEditProps): ReactElement => {
  if (props.editing) return <Draft {...props} />
  const edit = props.editLabel ?? nativeLabels.edit[language(props.locale)]
  return (
    <LumenStack direction="row" gap="sm" align="center" wrap>
      <LumenText>{props.value}</LumenText>
      <LumenButton
        accessibilityLabel={`${edit} ${props.label}`}
        intent="quiet"
        onPress={() => {
          props.onEditingChange(true)
        }}
      >
        {edit}
      </LumenButton>
    </LumenStack>
  )
}

export interface LumenSearchDialogProps
  extends Pick<LumenSheetProps, 'visible' | 'onDismiss' | 'returnFocusRef' | 'safeAreaInsets' | 'closeLabel'> {
  title: string
  locale?: string
  minQueryLength?: number
  hint?: string
  clearLabel?: string
  emptyLabel?: string
  errorLabel?: string
  retryLabel?: string
  loadingLabel?: string
  searchLabel?: string
  /** Return ranked matches. Cancel transport work when the signal aborts. */
  provider: (query: string, signal: AbortSignal) => Promise<readonly LumenCommandItem[]>
  onSelect: (item: LumenCommandItem) => void
}

const noMatches: readonly LumenCommandItem[] = Object.freeze([])

/** The hint, progress, empty or error message shown above the rows. */
const SearchStatus = ({
  options,
  retry,
  state
}: {
  options: LumenSearchDialogProps
  retry: () => void
  state: SearchDialogResultState
}): ReactElement | null => {
  const lang = language(options.locale)

  if (state === 'idle') return options.hint ? <LumenText>{options.hint}</LumenText> : null

  if (state === 'error') {
    return (
      <LumenStack gap="sm">
        <LumenText accessibilityRole="alert">{options.errorLabel ?? nativeLabels.search_unavailable[lang]}</LumenText>
        <LumenButton onPress={retry}>{options.retryLabel ?? nativeLabels.retry[lang]}</LumenButton>
      </LumenStack>
    )
  }

  if (state === 'pending') {
    return (
      <LumenText accessibilityLiveRegion="polite">{options.loadingLabel ?? nativeLabels.searching[lang]}</LumenText>
    )
  }

  if (state.length === 0) {
    return <LumenText accessibilityLiveRegion="polite">{options.emptyLabel ?? nativeLabels.no_results[lang]}</LumenText>
  }

  return null
}

/**
 * The typed text lives here, so it survives the switch between the regular and compact layouts.
 * Regular windows keep the search field above the list. Short windows and large text move it into
 * the list header, so the field scrolls away with the rows and the list stays the only scroller.
 */
const SearchContent = (options: LumenSearchDialogProps) => {
  const theme = useLumenTheme()
  const window = useWindowDimensions()
  const [input, setInput] = useState('')
  const lang = language(options.locale)
  const trimmed = input.trim()
  const minimum = Math.max(0, Math.floor(options.minQueryLength ?? 1))
  const query = trimmed.length >= minimum ? trimmed : null
  const { retry, state } = useSearchDialogResults(query, options.provider)
  const label = options.searchLabel ?? nativeLabels.search[lang]
  const compact = isSheetSpaceCompact(window)

  const field = (
    <LumenSearchField
      accessibilityLabel={label}
      autoFocus
      clearLabel={options.clearLabel ?? nativeLabels.clear_search[lang]}
      onChangeText={setInput}
      prompt={label}
      value={input}
    />
  )

  const status = <SearchStatus options={options} retry={retry} state={state} />
  const gap = theme.spacing.sm

  return (
    <View style={{ flexShrink: 1, gap, minHeight: 0 }}>
      {compact ? null : field}
      <SearchDialogResultList
        accessibilityLabel={label}
        header={
          compact ? (
            <View style={{ gap, paddingBottom: gap }}>
              {field}
              {status}
            </View>
          ) : (
            status
          )
        }
        items={typeof state === 'string' ? noMatches : state}
        onSelect={options.onSelect}
        query={query ?? ''}
      />
    </View>
  )
}

export const LumenSearchDialog = (props: LumenSearchDialogProps): ReactElement => {
  const { visible, onDismiss, title, returnFocusRef, safeAreaInsets, closeLabel } = props
  return (
    // The result list is the dialog's only vertical scroller, so the sheet body doesn't scroll.
    <LumenSheet
      avoidKeyboard
      closeLabel={closeLabel ?? nativeLabels.close[language(props.locale)]}
      onDismiss={onDismiss}
      presentation="adaptive"
      scrollable={false}
      title={title}
      visible={visible}
      {...(returnFocusRef && { returnFocusRef })}
      {...(safeAreaInsets && { safeAreaInsets })}
    >
      {visible ? <SearchContent {...props} /> : null}
    </LumenSheet>
  )
}
