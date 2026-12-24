import { LumenButton, LumenIconButton, LumenSurface, LumenText, useLumenTheme } from '@santi020k/lumen-react-native'
import { LumenPlusIconGraphic } from '@santi020k/lumen-react-native/icons/plus'
import { LumenTrashIconGraphic } from '@santi020k/lumen-react-native/icons/trash'
import { type ReactElement, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { ButtonToneAuditState } from './button-tone-audit-link'

export const ButtonToneAudit = ({ state }: { state: ButtonToneAuditState }): ReactElement => {
  const theme = useLumenTheme()
  const [activationCount, setActivationCount] = useState(0)

  const activate = (): void => {
    setActivationCount(count => count + 1)
  }

  return (
    <SafeAreaView style={{ backgroundColor: theme.colors.canvas, flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg }}>
        <LumenSurface padding="none" radius="none" tone="canvas">
          <View style={{ gap: theme.spacing.lg }}>
            <View>
              <LumenText variant="title">Native actions</LumenText>
              <LumenText tone="soft">
                React Native ·{state} · Activations:
                {activationCount}
              </LumenText>
            </View>
            {(['primary', 'secondary', 'quiet'] as const).map(intent => (
              <View key={intent} style={{ gap: theme.spacing.sm }}>
                <LumenText variant="label">{intent}</LumenText>
                {(['danger', 'success'] as const).map(tone => {
                  const label = tone === 'danger' ? 'Remove device' : 'Connect device'

                  return (
                    <View
                      key={tone}
                      style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}
                    >
                      <LumenButton
                        disabled={state === 'disabled'}
                        intent={intent}
                        loading={state === 'loading'}
                        onPress={activate}
                        tone={tone}
                      >
                        {label}
                      </LumenButton>
                      <LumenIconButton
                        disabled={state !== 'ready'}
                        intent={intent}
                        label={label}
                        icon={tone === 'danger' ? LumenTrashIconGraphic : LumenPlusIconGraphic}
                        onPress={activate}
                        tone={tone}
                      />
                    </View>
                  )
                })}
              </View>
            ))}
          </View>
        </LumenSurface>
      </ScrollView>
    </SafeAreaView>
  )
}
