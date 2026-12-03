import { LumenButton, LumenStepper } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const english = {
  label: 'Example progress',
  horizontal: 'Horizontal layout',
  invalid: 'Duplicate IDs',
  unavailable: 'Steps unavailable',
  back: 'Back',
  next: 'Next',
  reset: 'Reset progress',
  past: 'Past the end',
  negative: 'Negative index',
  nonfinite: 'Nonfinite index',
  titles: ['Choose an accessible experience with a longer title', 'Review the details', 'Confirm'],
  description: 'The host owns navigation and saves progress.',
  states: { complete: 'Complete', current: 'Current', upcoming: 'Upcoming' },
  host: (value: number): string => `Host index: ${value}`
}

const spanish = {
  label: 'Progreso del ejemplo',
  horizontal: 'Vista horizontal',
  invalid: 'IDs duplicados',
  unavailable: 'Pasos no disponibles',
  back: 'Atrás',
  next: 'Siguiente',
  reset: 'Reiniciar',
  past: 'Después del final',
  negative: 'Índice negativo',
  nonfinite: 'Índice no finito',
  titles: ['Elegir una experiencia accesible con un título largo', 'Revisar los detalles', 'Confirmar'],
  description: 'La aplicación controla el progreso.',
  states: { complete: 'Completado', current: 'Actual', upcoming: 'Pendiente' },
  host: (value: number): string => `Índice del host: ${value}`
}

export const StepperParityExample = (): ReactElement => {
  const [current, setCurrent] = useState(1)
  const [horizontal, setHorizontal] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [localized, setLocalized] = useState(false)
  const copy = localized ? spanish : english
  const steps = copy.titles.map((title, index) => ({
    id: invalid ? 'duplicate' : `step-${index}`,
    title,
    description: copy.description
  }))

  const move = (offset: number): void => {
    setCurrent(value => Math.min(3, Math.max(0, (Number.isFinite(value) ? value : 0) + offset)))
  }

  return (
    <View style={{ gap: 16 }}>
      <LumenStepper
        label={copy.label}
        steps={steps}
        currentStep={current}
        orientation={horizontal ? 'horizontal' : 'vertical'}
        formatState={state => copy.states[state]}
        invalidText={copy.unavailable}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <LumenButton
          intent="outline"
          onPress={() => {
            move(-1)
          }}
          size="sm"
        >
          {copy.back}
        </LumenButton>
        <LumenButton
          onPress={() => {
            move(1)
          }}
          size="sm"
        >
          {copy.next}
        </LumenButton>
      </View>
      <DemoReadout text={copy.host(current)} />
      <DemoControls>
        <DemoCheckbox label="Español" checked={localized} onCheckedChange={setLocalized} />
        <DemoCheckbox label={copy.horizontal} checked={horizontal} onCheckedChange={setHorizontal} />
        <DemoCheckbox label={copy.invalid} checked={invalid} onCheckedChange={setInvalid} />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setCurrent(0)
            }}
            size="sm"
          >
            {copy.reset}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setCurrent(99)
            }}
            size="sm"
          >
            {copy.past}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setCurrent(-3)
            }}
            size="sm"
          >
            {copy.negative}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setCurrent(Number.NaN)
            }}
            size="sm"
          >
            {copy.nonfinite}
          </LumenButton>
        </DemoActions>
      </DemoControls>
    </View>
  )
}
