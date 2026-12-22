import { lumenIconLoaders as loaders } from './icon-loaders.generated.js'
import { lumenIconModuleAliases } from './icon-modules.generated.js'
import type { LumenIconData } from './icon-packs.js'

export interface LumenIconModule {
  load: () => Promise<{ default: LumenIconData }>
  name: string
}

/**
 * Finds the Lucide module of a kebab-case icon name. Takes the names `getLumenIcon` takes: Lucide
 * names and the kebab-case export names, but not the former names Lumen 6 removed.
 */
export const findLumenIconModule = (iconName: string): LumenIconModule | undefined => {
  const name = Object.hasOwn(lumenIconModuleAliases, iconName) ? lumenIconModuleAliases[iconName] : iconName

  if (!name || !Object.hasOwn(loaders, name)) return undefined

  const load = loaders[name]

  return load ? { load, name } : undefined
}
