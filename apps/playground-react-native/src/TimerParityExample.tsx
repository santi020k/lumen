import { LumenText, LumenTimer } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoControls } from './DemoControls'

export const TimerParityExample = (): ReactElement => {
  const [target, setTarget] = useState(() => Date.now() + 65_000)
  const [start] = useState(() => Date.now() - 3_665_000)
  const [completed, setCompleted] = useState(false)
  const status = completed ? 'Countdown finished' : 'The countdown continues while the app is in the background.'

  return (
    <View testID="timer-parity-example" style={{ gap: 16 }}>
      <LumenTimer
        label="Time remaining"
        to={target}
        units={['minutes', 'seconds']}
        announce="complete"
        completeLabel="Countdown finished"
        onComplete={() => {
          setCompleted(true)
        }}
      />
      <LumenText>{status}</LumenText>
      <LumenTimer label="Elapsed time" mode="elapsed" from={start} format="units" locale="es-CO" />
      <LumenTimer label="Waiting for a deadline" />
      <DemoControls>
        <DemoActions>
          <DemoAction
            label="Restart five-second countdown"
            onPress={() => {
              setCompleted(false)

              setTarget(Date.now() + 5_000)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
