import { encodeScenes } from './dot-studio-scenes.js'
import { motionScenes, sceneFromArt } from './studio-presets.js'

/**
 * The scene each component opens with in Studio, matching the Remix in Studio links on Lumen's own
 * component pages. Components Studio can't draw have no entry.
 */
export const remixScenes: Readonly<Record<string, string>> = {
  DotAudio: '#mode=audio',
  DotDrawing: '#mode=draw',
  DotField: '#mode=field&pattern=knot',
  DotGeometry: encodeScenes([sceneFromArt({ pattern: 'torus' })]),
  DotGradient: encodeScenes([sceneFromArt({ pattern: 'aurora' })]),
  DotIllustration: encodeScenes([sceneFromArt({ pattern: 'dashboard' })]),
  DotImage: '#mode=image',
  DotPhysics: encodeScenes([sceneFromArt({ pattern: 'sphere', gesture: 'repel', turbulence: 0.45 })]),
  DotScene: '#mode=field',
  DotSequence: encodeScenes(motionScenes()),
  DotSignature: '#mode=signature',
  DotSpectrum: '#mode=field',
  DotText: '#mode=text'
}
