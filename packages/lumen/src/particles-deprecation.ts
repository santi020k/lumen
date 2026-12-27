import type { ModuleBinding } from './v6-removals.js'

const reactModule = '@santi020k/lumen-react'

/** Exports of the deprecated Particles component, by the module that provides them. */
const particleExports: ReadonlyMap<string, readonly string[]> = new Map([
  ['@santi020k/lumen-astro', ['Particles']],
  ['@santi020k/lumen-astro/components/Particles', ['default']],
  ['@santi020k/lumen-astro/components/Particles.astro', ['default']],
  ['@santi020k/lumen-elements', ['LumenParticlesElement']],
  ['@santi020k/lumen-elements/define', ['LumenParticlesElement']],
  [reactModule, ['Particles', 'ParticlesProps']],
  [`${reactModule}/server`, ['Particles', 'ParticlesProps']]
])

const particleStylesheets = ['', '-astro', '-core', '-elements', '-react'].map(
  suffix => `@santi020k/lumen${suffix}/styles/components/particles.css`
)
const particleTag = '<lumen-particles'
const tagEnds = new Set([' ', '/', '>', '\n', '\r', '\t'])

export interface ParticlesUse {
  kind: 'element' | 'export' | 'stylesheet'
  name: string
}

const hasParticlesTag = (source: string): boolean => {
  let index = source.indexOf(particleTag)

  while (index >= 0) {
    const end = index + particleTag.length

    // `<lumen-particles-hero>` is somebody else's element.
    if (tagEnds.has(source.charAt(end))) return true

    index = source.indexOf(particleTag, end)
  }

  return false
}

/** Finds imports, stylesheets and elements of Particles, which Lumen 7.1 deprecated in favor of DotField. */
export const findParticlesUses = (source: string, bindings: readonly ModuleBinding[]): ParticlesUse[] => {
  const uses: ParticlesUse[] = bindings
    .filter(binding => particleExports.get(binding.module)?.includes(binding.imported))
    .map(binding => ({
      kind: 'export',
      name: binding.imported === 'default' ? binding.module : `${binding.imported} from ${binding.module}`
    }))

  for (const name of particleStylesheets.filter(path => source.includes(path))) {
    uses.push({ kind: 'stylesheet', name })
  }

  if (hasParticlesTag(source)) uses.push({ kind: 'element', name: 'lumen-particles' })

  return uses
}
