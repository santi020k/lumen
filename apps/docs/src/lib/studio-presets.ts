import {
  type DotComposition,
  type DotCompositionInput,
  type DotProject,
  normalizeDotComposition
} from '@santi020k/lumen-core/dot-studio'
import afterglow from '../data/afterglow.json'
import { readScene, type StudioScene } from './dot-studio-scenes.js'

export interface StudioLayer {
  id: string
  name: string
  scene: StudioScene
  hidden: boolean
  locked: boolean
}

export interface StudioProject {
  scenes: StudioScene[]
  /** Topmost background first, as displayed in the inspector. */
  layers: StudioLayer[]
}

interface StudioPreset {
  name: string
  art: DotCompositionInput
  id?: string
  sequence?: () => StudioScene[]
  layers?: { name: string; art: DotCompositionInput }[]
}

/** Look of the Afterglow portrait, reused when an image is imported in the Afterglow style. */
export const afterglowImageStyle = {
  imageStyle: 'afterglow',
  gesture: 'swirl',
  colors: ['#5212c6', '#ff2a78', '#ff2f00'],
  size: 1.65,
  scale: 1.23,
  exposure: 0.95,
  contrast: 1.07,
  saturation: 1.06,
  cutoff: 0.15,
  brilliance: 0.74,
  bloom: 0.94,
  bloomTint: 0.68,
  glow: 2.4,
  flowDirection: 0,
  flow: 0.22
} satisfies Partial<DotComposition>

export const presets: StudioPreset[] = [
  {
    id: 'cosmic-lumen',
    name: 'Cosmic Lumen',
    art: {
      pattern: 'text',
      text: 'Lumen',
      colors: ['#f7ddff', '#becaff', '#9fffff'],
      gesture: 'magnet',
      size: 2.25,
      density: 2250
    },
    layers: [
      {
        name: 'Spiral galaxy',
        art: {
          pattern: 'galaxy',
          rotation: 0.26,
          scale: 1.22,
          colors: ['#6a72ff', '#f485ff', '#b596ff'],
          opacity: 0.54,
          density: 1200
        }
      },
      {
        name: 'Distant stars',
        art: { pattern: 'starfield', speed: 0.4, opacity: 0.8, density: 470, size: 1.1, colors: ['#9796ff', '#d2f3ff'] }
      }
    ]
  },
  {
    id: 'northern-lights',
    name: 'Northern Lights',
    art: {
      pattern: 'text',
      text: 'Aurora',
      font: 'Georgia',
      weight: 700,
      colors: ['#faffff', '#b2fff4'],
      density: 1900,
      size: 2.1
    },
    layers: [
      {
        name: 'Fireflies',
        art: { pattern: 'fireflies', density: 125, size: 1.8, glow: 6, colors: ['#66f7fc', '#eeeaff'] }
      },
      {
        name: 'Polar sky',
        art: {
          pattern: 'aurora',
          amplitude: 1.4,
          colors: ['#088eff', '#18e6ba', '#7e67ff'],
          opacity: 0.69,
          density: 1850,
          scale: 1.16
        }
      }
    ]
  },
  {
    id: 'neural-core',
    name: 'Neural Core',
    art: { pattern: 'sphere', scale: 0.66, density: 1100, colors: ['#7cf8fc', '#f2ecff', '#ab82ff'], rotation: 0.65 },
    layers: [
      {
        name: 'Connections',
        art: {
          pattern: 'network',
          density: 170,
          size: 3,
          gesture: 'attract',
          colors: ['#8deaff', '#6a85ff'],
          opacity: 0.6
        }
      },
      {
        name: 'Pulse',
        art: {
          pattern: 'breathing',
          shape: 'ring',
          density: 480,
          opacity: 0.54,
          glow: 2,
          scale: 1.25,
          colors: ['#cf6cff', '#4b88ff']
        }
      }
    ]
  },
  {
    id: 'liquid-identity',
    name: 'Liquid Identity',
    art: {
      pattern: 'liquid',
      text: 'Flow',
      density: 1850,
      amplitude: 0.68,
      size: 2.25,
      colors: ['#dfffff', '#ffc6e8'],
      gesture: 'swirl'
    },
    layers: [
      {
        name: 'Current',
        art: {
          pattern: 'wave',
          opacity: 0.62,
          amplitude: 0.88,
          colors: ['#5982ff', '#35f6fb', '#ac69ff'],
          density: 1430
        }
      },
      {
        name: 'Undertow',
        art: {
          pattern: 'spectrum',
          amplitude: 1.38,
          speed: 0.5,
          opacity: 0.48,
          colors: ['#4079ff', '#976aff', '#db83ff']
        }
      }
    ]
  },
  {
    id: 'deep-space',
    name: 'Deep Space',
    art: { pattern: 'black-hole', size: 2, glow: 3, colors: ['#fd6440', '#fff8ad', '#ff791b'], rotation: 1.05 },
    layers: [
      {
        name: 'Orbital dust',
        art: { pattern: 'orbit', scale: 1.12, opacity: 0.66, density: 430, colors: ['#ff8877', '#ffc476'] }
      },
      {
        name: 'Starfield',
        art: { pattern: 'starfield', opacity: 0.8, density: 860, size: 1.1, colors: ['#6e78ff', '#ffffff'] }
      }
    ]
  },
  {
    id: 'digital-garden',
    name: 'Digital Garden',
    art: {
      pattern: 'fingerprint',
      scale: 0.96,
      density: 1750,
      size: 1.55,
      colors: ['#afffcb', '#eaffba', '#65fbc8'],
      gesture: 'repel'
    },
    layers: [
      {
        name: 'Lanterns',
        art: { pattern: 'fireflies', density: 160, size: 2.3, glow: 6, colors: ['#fff762', '#aafa9b'] }
      },
      {
        name: 'Foliage',
        art: { pattern: 'terrain', opacity: 0.4, speed: 0.5, density: 1200, colors: ['#11a98c', '#4eccc8', '#aad23b'] }
      }
    ]
  },
  {
    id: 'afterglow',
    name: 'Afterglow',
    art: { pattern: 'image', pixels: afterglow.pixels, ...afterglowImageStyle, effect: 'fade', duration: 0.6 },
    layers: [
      {
        name: 'Distant sparks',
        art: {
          pattern: 'starfield',
          gesture: 'none',
          colors: ['#ff7831', '#d63861', '#a158fa'],
          size: 0.85,
          density: 220,
          opacity: 0.38,
          speed: 0.3
        }
      },
      {
        name: 'Floating embers',
        art: {
          pattern: 'fireflies',
          gesture: 'none',
          colors: ['#ff5227', '#ff9941', '#fc7ed7'],
          size: 1.15,
          density: 100,
          opacity: 0.6,
          glow: 3,
          speed: 0.4
        }
      }
    ]
  },
  {
    id: 'solar-tide',
    name: 'Solar Tide',
    art: {
      pattern: 'ribbon',
      colors: ['#ffb449', '#ff405a', '#9969ff'],
      gesture: 'swirl',
      density: 16800,
      glow: 4,
      size: 0.58,
      speed: 0.5,
      amplitude: 1.06,
      rotation: 0.84,
      seconds: 8
    }
  },
  { name: 'Aurora', art: { pattern: 'aurora', colors: ['#2ccaff', '#55f4ad', '#bc8aff'], amplitude: 1.35 } },
  {
    name: 'Black hole',
    art: { pattern: 'black-hole', colors: ['#ff8057', '#ffe79b', '#ff6832'], rotation: 1.2, glow: 3 }
  },
  { name: 'Neural network', art: { pattern: 'network', density: 180, size: 3, gesture: 'attract' } },
  { name: 'Ocean waves', art: { pattern: 'wave', colors: ['#417bff', '#57eaff', '#cefeff'], amplitude: 0.8 } },
  { name: 'Liquid typography', art: { pattern: 'liquid', text: 'Lumen', gesture: 'swirl' } },
  { name: 'Starfield', art: { pattern: 'starfield', density: 1100, colors: ['#82aeff', '#ffffff', '#9a7cff'] } },
  { name: 'Fingerprint', art: { pattern: 'fingerprint', density: 2100, size: 1.5, gesture: 'repel' } },
  {
    name: 'Fireflies',
    art: { pattern: 'fireflies', glow: 6, density: 170, size: 3, colors: ['#faff86', '#88ffcb', '#ffd432'] }
  },
  { name: 'Digital rain', art: { pattern: 'rain', shape: 'square', colors: ['#24cb94', '#bcff7e', '#23f58c'] } },
  { name: 'Magnetic letters', art: { pattern: 'magnet', text: 'Lumen', gesture: 'magnet', elasticity: 0.9 } },
  { name: 'Breathing sphere', art: { pattern: 'breathing', shape: 'ring', size: 2.4 } },
  { name: 'Particle fireworks', art: { pattern: 'fireworks', gesture: 'explode', glow: 2 } },
  {
    id: 'lumen-in-motion',
    name: 'Lumen in motion',
    art: { pattern: 'text', text: 'Lumen' },
    sequence: () => motionScenes()
  }
]
export const sceneFromArt = (source: DotCompositionInput): StudioScene => {
  const design = normalizeDotComposition(source)
  const pattern = design.pattern
  let mode: StudioScene['mode'] = 'shape'
  if (['text', 'liquid', 'magnet'].includes(pattern)) mode = 'text'
  if (['knot', 'orbit', 'wave', 'spectrum'].includes(pattern)) mode = 'field'
  if (
    pattern === 'signature' ||
    pattern === 'image' ||
    pattern === 'svg' ||
    pattern === 'draw' ||
    pattern === 'icon' ||
    pattern === 'audio'
  )
    mode = pattern
  const field = pattern === 'wave' || pattern === 'orbit' || pattern === 'knot' ? pattern : 'spectrum'
  return {
    ...readScene(new URLSearchParams()),
    mode,
    pattern: field,
    design,
    word: design.text,
    cells: design.cells,
    effect: design.effect,
    duration: Math.round(design.duration * 1000),
    speed: design.speed
  }
}
export const studioArt = (scene: StudioScene): DotComposition => {
  const design = scene.design
  const mode = scene.mode
  const text = mode === 'text'
  let pattern: DotComposition['pattern']
  if (mode === 'field') pattern = scene.pattern
  else if (mode === 'shape') pattern = design?.pattern ?? 'sphere'
  else if (text && design && (design.pattern === 'liquid' || design.pattern === 'magnet')) pattern = design.pattern
  else pattern = mode
  const colors =
    design?.colors ??
    { neutral: ['#c5cede', '#eff4ff'], accent: ['#ff80c9', '#ffb471'], brand: ['#9581ff', '#ff76cd', '#60efe4'] }[
      scene.tone
    ]
  return normalizeDotComposition({
    ...design,
    pattern,
    colors,
    pixels: mode === 'image' || mode === 'icon' || mode === 'signature' ? design?.pixels : '',
    levels: mode === 'audio' ? design?.levels : [],
    text: text || mode === 'signature' ? scene.word : 'Lumen',
    cells: mode === 'draw' || mode === 'svg' ? scene.cells : '',
    speed: scene.speed,
    effect: scene.effect,
    duration: scene.duration / 1000
  })
}
export const layerFromArt = (id: string, name: string, art: DotCompositionInput): StudioLayer => ({
  id,
  name,
  scene: sceneFromArt(art),
  hidden: false,
  locked: false
})
export const presetProject = (preset: StudioPreset): StudioProject => ({
  scenes: preset.sequence?.() ?? [sceneFromArt(preset.art)],
  layers: (preset.layers ?? []).map((item, index) => layerFromArt(`layer-${index}`, item.name, item.art))
})
export const projectFor = (scenes: StudioScene[], layers: readonly StudioLayer[] = []): DotProject => ({
  scenes: scenes.map(studioArt),
  layers: layers
    .filter(layer => !layer.hidden)
    .reverse()
    .map(layer => studioArt(layer.scene)),
  playback: scenes[0]?.playback ?? 'loop'
})
export const initialScene = () => sceneFromArt({ pattern: 'spectrum', density: 1800, duration: 0.8 })

export const motionScenes = () =>
  (['text', 'heart', 'globe', 'galaxy', 'layers', 'text'] as const).map(pattern =>
    sceneFromArt({ pattern, seconds: 2, duration: 1 })
  )
