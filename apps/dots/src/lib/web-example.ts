import type { DotsConfig } from '@santi020k/lumen-dots'
import { modes } from '../../../docs/src/lib/dot-studio-scenes.js'
import { openStudioProject } from '../../../docs/src/lib/studio-document.js'
import { presets, projectFor } from '../../../docs/src/lib/studio-presets.js'

export const exampleScene = {
  pattern: 'galaxy',
  gesture: 'swirl',
  colors: ['#8981ff', '#fe74c6', '#8bffed']
} satisfies DotsConfig

/** Decode a pasted share locally. The input URL is never loaded. */
export const readSharedProject = (address: string) => {
  if (address.length > 600000 || !URL.canParse(address, 'https://dots.example')) return
  const url = new URL(address, 'https://dots.example')
  const studioUrl = url.pathname.replace(/\/$/u, '')
  if (!['http:', 'https:'].includes(url.protocol) || !['/dots', '/studio'].includes(studioUrl)) return
  const shared = url.hash.startsWith('#mode=')
  const params = shared ? new URLSearchParams(url.hash.slice(1)) : url.searchParams
  const mode = params.get('mode')
  const id = params.get('preset')
  if (!modes.some(value => value === mode) && (shared || !id || !presets.some(item => item.id === id))) return
  const { scenes, layers } = openStudioProject({ studioUrl }, url)
  return projectFor(scenes, layers)
}

export const webExample = (config: DotsConfig) =>
  [
    "import { mountDots } from '@santi020k/lumen-dots'",
    '',
    "const hero = document.querySelector('#hero')",
    `const stop = mountDots(hero, ${JSON.stringify(config, null, 2).replaceAll('<', '\\u003c')})`,
    '',
    '// Call stop() when you remove the hero.'
  ].join('\n')
