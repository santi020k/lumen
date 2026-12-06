import {
  LumenButton,
  LumenCard,
  LumenSegmentedControl,
  LumenSheet,
  LumenText,
  LumenTextField,
  LumenThemeScope,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ComponentRef, useRef, useState } from 'react'
import { type TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { harborTheme } from './playground-theme'
import { headingTextStyle } from './playground-ui.internal'

const HarborPreview = () => {
  const theme = useLumenTheme()
  const insets = useSafeAreaInsets()
  const [visible, setVisible] = useState(false)
  const [draft, setDraft] = useState('')
  const triggerRef = useRef<ComponentRef<typeof View>>(null)
  const fieldRef = useRef<ComponentRef<typeof TextInput>>(null)

  return (
    <LumenCard padding="lg" style={{ gap: theme.spacing.md }}>
      <LumenText accessibilityRole="header" style={headingTextStyle(theme, 18)} variant="title">
        Harbor preview
      </LumenText>
      <LumenText tone="muted" variant="caption">{`Harbor is using ${theme.scheme} mode.`}</LumenText>
      <LumenButton
        ref={triggerRef}
        onPress={() => {
          setVisible(true)
        }}
      >
        Edit preview note
      </LumenButton>
      <LumenSheet
        actions={
          <LumenButton
            onPress={() => {
              setVisible(false)
            }}
          >
            Done
          </LumenButton>
        }
        avoidKeyboard
        initialFocusRef={fieldRef}
        onDismiss={() => {
          setVisible(false)
        }}
        returnFocusRef={triggerRef}
        safeAreaInsets={insets}
        title="Preview note"
        visible={visible}
      >
        <LumenTextField accessibilityLabel="Harbor note" onChangeText={setDraft} ref={fieldRef} value={draft} />
      </LumenSheet>
    </LumenCard>
  )
}

/** An open subsection: a nested theme scope keeps its own actions inside the playground theme. */
export const ThemeScopePreview = () => {
  const theme = useLumenTheme()
  const [scheme, setScheme] = useState<'inherit' | 'light'>('inherit')

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ gap: theme.spacing.xs }}>
        <LumenText accessibilityRole="header" variant="label">
          Scoped theme
        </LumenText>
        <LumenText tone="muted" variant="caption">
          Harbor is a local theme nested inside the playground theme, with its own actions and scheme.
        </LumenText>
      </View>
      <LumenSegmentedControl
        label="Harbor appearance"
        onValueChange={value => {
          if (value === 'inherit' || value === 'light') setScheme(value)
        }}
        options={[
          { label: 'Follow playground', value: 'inherit' },
          { label: 'Always light', value: 'light' }
        ]}
        value={scheme}
      />
      <LumenThemeScope definition={harborTheme} {...(scheme === 'light' && { scheme })}>
        <HarborPreview />
      </LumenThemeScope>
    </View>
  )
}
