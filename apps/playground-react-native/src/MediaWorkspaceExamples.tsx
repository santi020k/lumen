import { LumenMediaFilmstrip, LumenMediaThumbnail, LumenMediaViewport } from '@santi020k/lumen-react-native'
import { useState } from 'react'
import { Image, View } from 'react-native'

import { useDemoArt } from './demo-art'

const fillImage = { height: '100%', width: '100%' } as const

/** Selected tile IDs in selection order, so each tile can show its pick number. */
const toggleSelection = (current: readonly string[], id: string, selected: boolean): readonly string[] =>
  selected ? [...current.filter(item => item !== id), id] : current.filter(item => item !== id)

const selectionOrder = (selection: readonly string[], id: string): number | undefined => {
  const index = selection.indexOf(id)

  return index === -1 ? undefined : index + 1
}

export const MediaWorkspaceExamples = ({ isVisible }: { isVisible: (name: string) => boolean }) => {
  const art = useDemoArt()
  const [viewport, setViewport] = useState({ zoom: 1, x: 0, y: 0 })
  const [selected, setSelected] = useState(true)
  const [strip, setStrip] = useState<readonly string[]>(['landscape'])

  const stripTile = (id: string) => ({
    onSelectionChange: (next: boolean) => {
      setStrip(current => toggleSelection(current, id, next))
    },
    order: selectionOrder(strip, id),
    selected: strip.includes(id)
  })

  return (
    <>
      {isVisible('Media viewport') && (
        <View testID="component-media-viewport">
          <LumenMediaViewport label="Inspect landscape" value={viewport} onValueChange={setViewport}>
            <Image accessibilityIgnoresInvertColors source={art.landscape} style={fillImage} />
          </LumenMediaViewport>
        </View>
      )}
      {isVisible('Media thumbnail') && (
        <View testID="component-media-thumbnail" style={{ alignItems: 'flex-start' }}>
          <LumenMediaThumbnail
            label="Landscape"
            selected={selected}
            order={selected ? 1 : undefined}
            onSelectionChange={setSelected}
          >
            <Image accessibilityIgnoresInvertColors source={art.landscape} style={fillImage} />
          </LumenMediaThumbnail>
        </View>
      )}
      {isVisible('Media filmstrip') && (
        <View testID="component-media-filmstrip">
          <LumenMediaFilmstrip label="Photos" selectionLabel={`${strip.length} selected`}>
            <LumenMediaThumbnail label="Landscape" {...stripTile('landscape')}>
              <Image accessibilityIgnoresInvertColors source={art.landscape} style={fillImage} />
            </LumenMediaThumbnail>
            {/* The failed tile sits second so phone captures show the error state beside a picked tile. */}
            <LumenMediaThumbnail
              label="Unavailable photo"
              selected={false}
              state="error"
              stateLabel="Could not load preview"
              onSelectionChange={() => undefined}
            >
              <Image accessibilityIgnoresInvertColors source={art.landscapeMuted} style={fillImage} />
            </LumenMediaThumbnail>
            <LumenMediaThumbnail label="Portrait" {...stripTile('portrait')}>
              <Image accessibilityIgnoresInvertColors source={art.portrait} style={fillImage} />
            </LumenMediaThumbnail>
          </LumenMediaFilmstrip>
        </View>
      )}
    </>
  )
}
