// cspell:words Índice Diapositivas Diapositiva anterior siguiente Vacío inválido Restaurar Deshabilitado cargando

import {
  LumenButton,
  LumenCard,
  LumenCarousel,
  type LumenCarouselSlide,
  LumenText
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const fixture: readonly LumenCarouselSlide[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'storefront', label: 'Storefront' }
]

const descriptions: Readonly<Record<string, string>> = {
  dashboard: 'Metrics, filters, and saved views.',
  portfolio: 'Case studies with editorial layouts.',
  storefront: 'Product grids, cart, and checkout.'
}

export const CarouselParityExample = (): ReactElement => {
  const [index, setIndex] = useState(0)
  const [lastAction, setLastAction] = useState('none')
  const [spanish, setSpanish] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [empty, setEmpty] = useState(false)
  const [status, setStatus] = useState<'ready' | 'loading' | 'error'>('ready')

  return (
    <View testID="carousel-parity-example" style={{ gap: 16 }}>
      <LumenCarousel
        label={spanish ? 'Diapositivas de ejemplo' : 'Example slides'}
        slides={empty ? [] : fixture}
        index={index}
        onIndexChange={setIndex}
        disabled={disabled}
        status={status}
        labels={
          spanish
            ? {
                previous: 'Diapositiva anterior',
                next: 'Diapositiva siguiente',
                empty: 'Sin diapositivas',
                invalid: 'Índice inválido',
                loading: 'Cargando diapositivas',
                error: 'No se pudieron cargar las diapositivas',
                position: (slide: LumenCarouselSlide, page: number, count: number) =>
                  `${slide.label}, diapositiva ${page + 1} de ${count}`
              }
            : undefined
        }
        renderSlide={(slide: LumenCarouselSlide) => (
          <LumenCard style={{ flex: 1, gap: 12, justifyContent: 'center' }}>
            <LumenText variant="label">{slide.label}</LumenText>
            {spanish ? null : (
              <LumenText tone="muted" variant="caption">
                {descriptions[slide.id] ?? ''}
              </LumenText>
            )}
            <LumenButton
              intent="outline"
              onPress={() => {
                setLastAction(slide.id)
              }}
              size="sm"
              style={{ alignSelf: 'flex-start' }}
            >
              {`Open ${slide.label}`}
            </LumenButton>
          </LumenCard>
        )}
      />
      <DemoReadout text={`Index ${String(index)} · Slide action: ${lastAction}`} />
      <DemoControls>
        <DemoCheckbox label="Español" checked={spanish} onCheckedChange={setSpanish} />
        <DemoCheckbox label={spanish ? 'Deshabilitado' : 'Disabled'} checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label={spanish ? 'Vacío' : 'Empty'} checked={empty} onCheckedChange={setEmpty} />
        <DemoCheckbox
          label={spanish ? 'Cargando' : 'Loading'}
          checked={status === 'loading'}
          onCheckedChange={checked => {
            setStatus(checked ? 'loading' : 'ready')
          }}
        />
        <DemoCheckbox
          label="Error"
          checked={status === 'error'}
          onCheckedChange={checked => {
            setStatus(checked ? 'error' : 'ready')
          }}
        />
        <DemoActions>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setIndex(99)
            }}
            size="sm"
          >
            {spanish ? 'Índice inválido' : 'Invalid index'}
          </LumenButton>
          <LumenButton
            intent="quiet"
            onPress={() => {
              setIndex(0)

              setEmpty(false)

              setStatus('ready')
            }}
            size="sm"
          >
            {spanish ? 'Restaurar' : 'Restore'}
          </LumenButton>
        </DemoActions>
      </DemoControls>
    </View>
  )
}
