import { type ReactElement, useEffect, useState } from 'react'

import { isLumenCommandGroupsValid, type LumenCommandItem } from './command-recipes.js'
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

const Results = ({ query, options }: { query: string; options: LumenSearchDialogProps }) => {
  const [response, setResponse] = useState<{
    attempt: number
    provider: LumenSearchDialogProps['provider']
    items: readonly LumenCommandItem[] | 'error'
  } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { provider } = options
  const items = response?.provider === provider && response.attempt === attempt ? response.items : null
  const lang = language(options.locale)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const load = async () => {
      try {
        const matches = await provider(query, signal)
        if (signal.aborted) return
        const valid = isLumenCommandGroupsValid([{ id: 'results', label: '', items: matches }])
        setResponse({ attempt, provider, items: valid ? matches : 'error' })
      } catch {
        if (!signal.aborted) setResponse({ attempt, provider, items: 'error' })
      }
    }
    void load()
    return () => {
      controller.abort()
    }
  }, [attempt, provider, query])

  if (items === 'error') {
    return (
      <LumenStack gap="sm">
        <LumenText accessibilityRole="alert">{options.errorLabel ?? nativeLabels.search_unavailable[lang]}</LumenText>
        <LumenButton
          onPress={() => {
            setAttempt(value => value + 1)
          }}
        >
          {options.retryLabel ?? nativeLabels.retry[lang]}
        </LumenButton>
      </LumenStack>
    )
  }

  if (!items?.length) {
    const pending = options.loadingLabel ?? nativeLabels.searching[lang]
    const empty = options.emptyLabel ?? nativeLabels.no_results[lang]
    return <LumenText accessibilityLiveRegion="polite">{items ? empty : pending}</LumenText>
  }

  return (
    <LumenStack gap="xs">
      {items.map(item => {
        const label = item.label.trim() || item.id
        return (
          <LumenButton
            accessibilityLabel={item.detail ? `${label}, ${item.detail}` : label}
            disabled={item.disabled === true}
            intent="quiet"
            key={item.id}
            onPress={() => {
              options.onSelect(item)
            }}
          >
            {label}
          </LumenButton>
        )
      })}
    </LumenStack>
  )
}

const SearchContent = (options: LumenSearchDialogProps) => {
  const [input, setInput] = useState('')
  const lang = language(options.locale)
  const query = input.trim()
  const minimum = Math.max(0, Math.floor(options.minQueryLength ?? 1))
  const label = options.searchLabel ?? nativeLabels.search[lang]
  const hint = options.hint ? <LumenText>{options.hint}</LumenText> : null
  return (
    <LumenStack gap="sm">
      <LumenSearchField
        accessibilityLabel={label}
        autoFocus
        clearLabel={options.clearLabel ?? nativeLabels.clear_search[lang]}
        onChangeText={setInput}
        prompt={label}
        value={input}
      />
      {query.length >= minimum ? <Results key={query} query={query} options={options} /> : hint}
    </LumenStack>
  )
}

export const LumenSearchDialog = (props: LumenSearchDialogProps): ReactElement => {
  const { visible, onDismiss, title, returnFocusRef, safeAreaInsets, closeLabel } = props
  return (
    <LumenSheet
      avoidKeyboard
      closeLabel={closeLabel ?? nativeLabels.close[language(props.locale)]}
      onDismiss={onDismiss}
      presentation="adaptive"
      title={title}
      visible={visible}
      {...(returnFocusRef && { returnFocusRef })}
      {...(safeAreaInsets && { safeAreaInsets })}
    >
      {visible ? <SearchContent {...props} /> : null}
    </LumenSheet>
  )
}
