import {
  LumenButton,
  LumenCheckbox,
  LumenDisclosure,
  LumenSegmentedControl,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ReactElement, type ReactNode, useState } from 'react'
import { StyleSheet, View } from 'react-native'

interface DemoControlsProps {
  children: ReactNode
  /** Start collapsed, for harnesses that only exercise edge states. Every demo can still be collapsed. */
  collapsible?: boolean
  title?: string
}

/**
 * Quiet state controls under a parity demo. The demonstrated component leads; its states follow under a
 * hairline in one disclosure, so every demo collapses its controls the same way: segmented choices for
 * enumerations, checkboxes for booleans, then small secondary actions, never a stack of full-width
 * primary buttons. Controls start open unless `collapsible` asks for a closed start.
 */
export const DemoControls = ({
  children,
  collapsible = false,
  title = 'Demo controls'
}: DemoControlsProps): ReactElement => {
  const theme = useLumenTheme()
  const [expanded, setExpanded] = useState(!collapsible)

  return (
    <View
      style={{
        borderTopColor: theme.colors.line,
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: theme.spacing.sm
      }}
    >
      <LumenDisclosure expanded={expanded} onExpandedChange={setExpanded} title={title}>
        <View
          style={{
            columnGap: theme.spacing.lg,
            flexDirection: 'row',
            flexWrap: 'wrap',
            paddingTop: theme.spacing.xs,
            rowGap: theme.spacing.sm
          }}
        >
          {children}
        </View>
      </LumenDisclosure>
    </View>
  )
}

interface DemoCheckboxProps {
  checked: boolean
  label: string
  onCheckedChange: (checked: boolean) => void
}

/** A two-up checkbox row for a demo state. */
export const DemoCheckbox = ({ checked, label, onCheckedChange }: DemoCheckboxProps): ReactElement => (
  <LumenCheckbox
    checked={checked}
    label={label}
    onCheckedChange={onCheckedChange}
    style={{ flexBasis: '40%', flexGrow: 1 }}
  />
)

interface DemoChoiceOption<Value extends string> {
  label: string
  value: Value
}

interface DemoChoiceProps<Value extends string> {
  label: string
  onValueChange: (value: Value) => void
  options: readonly DemoChoiceOption<Value>[]
  value: Value
}

/**
 * A segmented choice for an enumerated demo state, such as a status or a scale. It takes its own line in
 * the wrapping controls row, and its segments hug their labels like the web control.
 */
export const DemoChoice = <Value extends string>({
  label,
  onValueChange,
  options,
  value
}: DemoChoiceProps<Value>): ReactElement => (
  <LumenSegmentedControl
    label={label}
    onValueChange={next => {
      const option = options.find(candidate => candidate.value === next)

      if (option) onValueChange(option.value)
    }}
    options={options}
    style={{ flexBasis: '100%' }}
    value={value}
  />
)

const demoLanguageOptions = [
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' }
] as const

/** The demo copy language, matching the bilingual language control used across the playground. */
export const DemoLanguage = ({
  onSpanishChange,
  spanish
}: {
  onSpanishChange: (spanish: boolean) => void
  spanish: boolean
}): ReactElement => (
  <DemoChoice
    label="Language / Idioma"
    onValueChange={value => {
      onSpanishChange(value === 'es')
    }}
    options={demoLanguageOptions}
    value={spanish ? 'es' : 'en'}
  />
)

/** A full-width wrapping row of demo actions. */
export const DemoActions = ({ children }: { children: ReactNode }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={{ flexBasis: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>{children}</View>
  )
}

interface DemoActionProps {
  disabled?: boolean
  label: string
  onPress: () => void
}

/** A one-shot demo action, such as restore or an invalid preset, as a small secondary button. */
export const DemoAction = ({ disabled = false, label, onPress }: DemoActionProps): ReactElement => (
  <LumenButton disabled={disabled} intent="secondary" onPress={onPress} size="sm">
    {label}
  </LumenButton>
)

/** Host-owned state a demo reports, such as a controlled ID, in a muted caption. */
export const DemoReadout = ({ text }: { text: string }): ReactElement => (
  <LumenText accessibilityLiveRegion="polite" tone="muted" variant="caption">
    {text}
  </LumenText>
)
