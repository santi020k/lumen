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
  /** Collapse the controls behind a quiet disclosure, for harnesses that only exercise edge states. */
  collapsible?: boolean
  title?: string
}

/**
 * Quiet state controls under a parity demo. The demonstrated component leads; its states follow under a
 * hairline: segmented choices for enumerations, checkboxes for booleans, then small secondary actions,
 * never a stack of full-width primary buttons.
 */
export const DemoControls = ({
  children,
  collapsible = false,
  title = 'Demo states'
}: DemoControlsProps): ReactElement => {
  const theme = useLumenTheme()
  const [expanded, setExpanded] = useState(false)

  const controls = (
    <View style={{ columnGap: theme.spacing.lg, flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.spacing.xs }}>
      {children}
    </View>
  )

  if (collapsible) {
    return (
      <LumenDisclosure expanded={expanded} onExpandedChange={setExpanded} title={title}>
        {controls}
      </LumenDisclosure>
    )
  }

  return (
    <View
      style={{
        borderTopColor: theme.colors.line,
        borderTopWidth: StyleSheet.hairlineWidth,
        gap: theme.spacing.xs,
        paddingTop: theme.spacing.md
      }}
    >
      <LumenText tone="muted" variant="caption">
        {title}
      </LumenText>
      {controls}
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
