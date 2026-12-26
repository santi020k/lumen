import {
  type DotComposition,
  type DotCompositionInput,
  type DotProject,
  normalizeDotComposition
} from '@santi020k/lumen-core/dot-studio'
import { readScene, type StudioScene } from './dot-studio-scenes.js'

export const presets: { name: string; art: DotCompositionInput }[] = [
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
  { name: 'Lumen in motion', art: { pattern: 'text', text: 'Lumen' } }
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
export const projectFor = (scenes: StudioScene[]): DotProject => ({
  scenes: scenes.map(studioArt),
  layers: [],
  playback: scenes[0]?.playback ?? 'loop'
})
export const initialScene = () => sceneFromArt({ pattern: 'spectrum', density: 1800, duration: 0.8 })

export const motionScenes = () =>
  (['text', 'heart', 'globe', 'galaxy', 'layers', 'text'] as const).map(pattern =>
    sceneFromArt({ pattern, seconds: 2, duration: 1 })
  )
