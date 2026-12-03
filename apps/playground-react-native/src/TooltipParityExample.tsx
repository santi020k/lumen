import { LumenButton, LumenTooltip, useLumenTheme } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

export const TooltipParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [visible, setVisible] = useState(false)
  const [disabled, setDisabled] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <View style={{ alignItems: 'flex-start' }}>
        <LumenTooltip
          label="Project privacy help"
          text="This playground uses synthetic project information."
          visible={visible}
          onVisibleChange={setVisible}
          disabled={disabled}
          dismissLabel="Close explanation"
        />
      </View>
      <DemoReadout text={`Host visibility: ${visible ? 'shown' : 'hidden'}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <LumenButton
          disabled={disabled}
          intent="outline"
          onPress={() => {
            setVisible(true)
          }}
          size="sm"
        >
          Show help explicitly
        </LumenButton>
        <LumenButton
          intent="quiet"
          onPress={() => {
            setVisible(false)
          }}
          size="sm"
        >
          Dismiss help explicitly
        </LumenButton>
      </View>
      <DemoControls>
        <DemoCheckbox label="Disable help" checked={disabled} onCheckedChange={setDisabled} />
      </DemoControls>
    </View>
  )
}
