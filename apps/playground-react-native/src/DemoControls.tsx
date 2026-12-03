import { LumenCheckbox, LumenDisclosure, LumenText, useLumenTheme } from '@santi020k/lumen-react-native'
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
 * hairline as compact checkbox rows and quiet actions, never as a stack of full-width primary buttons.
 */
export const DemoControls = ({
  children,
  collapsible = false,
  title = 'Demo states'
}: DemoControlsProps): ReactElement => {
  const theme = useLumenTheme()
  const [expanded, setExpanded] = useState(false)

  const controls = (
    <View style={{ columnGap: theme.spacing.lg, flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>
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

/** A full-width wrapping row of quiet demo actions. */
export const DemoActions = ({ children }: { children: ReactNode }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={{ flexBasis: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>{children}</View>
  )
}

/** Host-owned state a demo reports, such as a controlled ID, in a muted caption. */
export const DemoReadout = ({ text }: { text: string }): ReactElement => (
  <LumenText accessibilityLiveRegion="polite" tone="muted" variant="caption">
    {text}
  </LumenText>
)
