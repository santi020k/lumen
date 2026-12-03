import { LumenBreadcrumb } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

export const BreadcrumbParityExample = (): ReactElement => {
  const [disabled, setDisabled] = useState(false)
  const [spanish, setSpanish] = useState(false)
  const [longPath, setLongPath] = useState(false)
  const [lastId, setLastId] = useState('none')

  const items = [
    { id: 'home', label: spanish ? 'Inicio' : 'Home' },
    { id: 'library', label: spanish ? 'Biblioteca' : 'Library' },
    { id: 'locked', label: spanish ? 'Archivo bloqueado' : 'Locked archive', disabled: true },
    ...(longPath
      ? [
          {
            id: 'platforms',
            label: spanish ? 'Plataformas y componentes compartidos' : 'Platforms and shared components'
          },
          { id: 'guides', label: spanish ? 'Guías de navegación accesible' : 'Accessible navigation guides' }
        ]
      : []),
    { id: 'current', label: spanish ? 'Ruta actual' : 'Current location' }
  ]

  return (
    <View style={{ gap: 16 }}>
      <LumenBreadcrumb
        label={spanish ? 'Ubicación' : 'Location'}
        currentLabel={spanish ? 'Página actual' : 'Current page'}
        items={items}
        disabled={disabled}
        onNavigate={setLastId}
      />
      <DemoReadout text={`Host navigation ID: ${lastId}`} />
      <DemoControls>
        <DemoCheckbox label="Disable trail" checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label="Long trail" checked={longPath} onCheckedChange={setLongPath} />
        <DemoCheckbox label="Español" checked={spanish} onCheckedChange={setSpanish} />
      </DemoControls>
    </View>
  )
}
