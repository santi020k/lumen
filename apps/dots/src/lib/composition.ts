import type { DotCompositionInput } from '@santi020k/lumen-core/dot-studio'
import { encodeStudioProject } from '../../../docs/src/lib/studio-document'
import { layerFromArt, projectFor, sceneFromArt } from '../../../docs/src/lib/studio-presets'
import { studies } from '../data/art'
import { wordArt } from './wordmark'

export const forms = [
  { name: 'Globe', art: { pattern: 'globe', density: 4400, size: 1.9, gesture: 'swirl' } },
  { name: 'Wave', art: { pattern: 'wave', density: 3100, size: 1.9, gesture: 'ripple' } },
  studies[0],
  studies[1],
  studies[3]
] satisfies { name: string; art: DotCompositionInput }[]

// The preview and Studio share the same foreground and editable background.
export const composition = (word: string, palette: number, index: number) => {
  const text = wordArt(word, palette)
  const form = forms[index] ?? studies[0]
  const shape = { ...form.art, colors: text.colors }
  const scenes = [sceneFromArt(text)]
  const layers = [layerFromArt('layer-0', form.name, { ...shape, opacity: 0.42 })]
  return {
    shape: JSON.stringify(shape),
    config: JSON.stringify(projectFor(scenes, layers)),
    href: `/studio${encodeStudioProject({ scenes, layers })}`
  }
}
