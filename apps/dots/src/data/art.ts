import type { DotCompositionInput } from '@santi020k/lumen-core/dot-studio'
import { encodeScenes } from '../../../docs/src/lib/dot-studio-scenes'
import { presetProject, presets, projectFor, sceneFromArt } from '../../../docs/src/lib/studio-presets'

export const openArt = (art: DotCompositionInput) => `/studio?${encodeScenes([sceneFromArt(art)]).slice(1)}`
const gallery = (name: string, art: DotCompositionInput) => ({
  name,
  art,
  config: JSON.stringify(art),
  href: openArt(art)
})

export const studies = [
  gallery('Torus', {
    pattern: 'torus',
    scale: 1.09,
    density: 3800,
    size: 2.04,
    rotation: 0.22,
    gesture: 'swirl',
    colors: ['#2617aa', '#3733ff', '#6553fe', '#bc6dff']
  }),
  gallery('Helix', {
    pattern: 'helix',
    density: 2350,
    size: 2.1,
    gesture: 'repel',
    turbulence: 0.36,
    colors: ['#ce3d16', '#ff572b', '#ff8454']
  }),
  gallery('Orbital', {
    pattern: 'sphere',
    density: 1820,
    rotation: 0.36,
    size: 2.36,
    gesture: 'attract',
    colors: ['#064f65', '#00879a', '#03bc8d']
  }),
  gallery('Trefoil', {
    pattern: 'knot',
    turbulence: 0.7,
    density: 2530,
    size: 2.2,
    gesture: 'repel',
    colors: ['#b91b66', '#fa4c81', '#7344ff']
  })
] as const

export const galleryPresets = presets.map(preset => {
  const { scenes, layers } = presetProject(preset)
  const href = preset.id ? `/studio?preset=${encodeURIComponent(preset.id)}` : openArt(preset.art)
  return { name: preset.name, art: preset.art, href, config: JSON.stringify(projectFor(scenes, layers)) }
})

export type Artwork = ReturnType<typeof gallery>
