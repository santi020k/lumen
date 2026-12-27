// cspell:words planeta corto respuesta gira diez
import {
  LumenButton,
  LumenCard,
  type LumenDotDensity,
  LumenDotField,
  LumenDotShape,
  LumenDotStatus,
  type LumenDotStatusPattern,
  type LumenDotStatusState,
  LumenDotSurface,
  type LumenDotSurfaceStatus,
  LumenDotVeil,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoChoice, DemoControls, DemoLanguage } from './DemoControls'

const densityOptions = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' }
] as const

const patternOptions = [
  { label: 'Ripple', value: 'ripple' },
  { label: 'Orbit', value: 'orbit' },
  { label: 'Scan', value: 'scan' }
] as const

const statusOptions = [
  { label: 'Pending', value: 'pending' },
  { label: 'Success', value: 'success' },
  { label: 'Error', value: 'error' }
] as const

const surfaceOptions = [
  { label: 'Pending', value: 'pending' },
  { label: 'Ready', value: 'ready' },
  { label: 'Error', value: 'error' }
] as const

const statusLabels = { error: 'Backup failed', pending: 'Backing up', success: 'Backup finished' } as const
const surfaceLabels = { error: 'Card declined', pending: 'Adding card', ready: 'Card added' } as const

/** Path data of a star in a 24 by 24 box. */
const starPath = 'M12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3Z'

export const DotFieldParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [calm, setCalm] = useState(true)
  const [density, setDensity] = useState<LumenDotDensity>('medium')

  return (
    <View style={{ gap: theme.spacing.md }} testID="dot-field-parity-example">
      <LumenDotField calm={calm} density={density} style={{ minHeight: 280 }}>
        <View style={{ alignItems: 'center', gap: theme.spacing.sm }}>
          <LumenText variant="title">No projects yet</LumenText>
          <LumenText tone="soft">Tap the dots to send a ripple.</LumenText>
          <LumenButton size="sm">Create project</LumenButton>
        </View>
      </LumenDotField>
      <DemoControls>
        <DemoChoice label="Density" onValueChange={setDensity} options={densityOptions} value={density} />
        <DemoCheckbox checked={calm} label="Calm around content" onCheckedChange={setCalm} />
      </DemoControls>
    </View>
  )
}

export const DotSurfaceParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [status, setStatus] = useState<LumenDotSurfaceStatus>('pending')

  return (
    <View style={{ gap: theme.spacing.md }} testID="dot-surface-parity-example">
      <LumenDotSurface
        cornerRadius={theme.radii.lg}
        label={surfaceLabels[status]}
        status={status}
        style={{ margin: theme.spacing.lg }}
      >
        <LumenCard>
          <View style={{ gap: theme.spacing.sm }}>
            <LumenText variant="title">Visa ending in 4242</LumenText>
            <LumenText tone="soft">Expires in August 2029</LumenText>
            <LumenButton intent="secondary" size="sm">
              Remove card
            </LumenButton>
          </View>
        </LumenCard>
      </LumenDotSurface>
      <DemoControls>
        <DemoChoice label="Status" onValueChange={setStatus} options={surfaceOptions} value={status} />
      </DemoControls>
    </View>
  )
}

export const DotStatusParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [pattern, setPattern] = useState<LumenDotStatusPattern>('ripple')
  const [status, setStatus] = useState<LumenDotStatusState>('pending')

  return (
    <View style={{ gap: theme.spacing.md }} testID="dot-status-parity-example">
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xl }}>
        <LumenDotStatus label={statusLabels[status]} pattern={pattern} size="lg" status={status} />
        <LumenDotStatus pattern={pattern} status={status} />
        <LumenDotStatus pattern={pattern} size="sm" status={status} />
      </View>
      <LumenText tone="soft">{statusLabels[status]}</LumenText>
      <DemoControls>
        <DemoChoice label="Status" onValueChange={setStatus} options={statusOptions} value={status} />
        <DemoChoice label="Pattern" onValueChange={setPattern} options={patternOptions} value={pattern} />
      </DemoControls>
    </View>
  )
}

export const DotShapeParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [count, setCount] = useState(128)

  return (
    <View style={{ gap: theme.spacing.lg }} testID="dot-shape-parity-example">
      <LumenDotShape count={count} label={`${count} people online`} size={96} text={String(count)} />
      <LumenDotShape label="Star" path={starPath} size={96} tone="accent" />
      <DemoControls>
        <DemoActions>
          <DemoAction
            label="Add people"
            onPress={() => {
              setCount(count >= 900 ? 128 : count + 157)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}

export const DotVeilParityExample = (): ReactElement => {
  const theme = useLumenTheme()
  const [spanish, setSpanish] = useState(false)
  const [open, setOpen] = useState(false)
  return (
    <View style={{ gap: theme.spacing.md }} testID="dot-veil-parity-example">
      <LumenText variant="title">
        {spanish ? '¿Qué planeta tiene el día más corto?' : 'Which planet has the shortest day?'}
      </LumenText>
      <LumenDotVeil
        label={spanish ? 'la respuesta' : 'the answer'}
        labels={spanish ? { show: 'Mostrar {label}', hide: 'Ocultar {label}' } : {}}
        open={open}
        onOpenChange={setOpen}
        tone="brand"
      >
        <LumenText>
          {spanish ? 'Júpiter gira en menos de diez horas.' : 'Jupiter spins once in just under ten hours.'}
        </LumenText>
      </LumenDotVeil>
      <DemoControls>
        <DemoLanguage spanish={spanish} onSpanishChange={setSpanish} />
      </DemoControls>
    </View>
  )
}
