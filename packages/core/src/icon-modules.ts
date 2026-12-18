import { lucideDynamicIconImports } from '@lucide/icons/dynamic'
import { lumenIconModuleAliases, lumenRetiredIconModuleNames } from './icon-modules.generated.js'
import type { LumenIconData } from './icon-packs.js'

// The icon loader imports this module on first use, so the map of about 2,500 icon modules, roughly
// 30 KB gzip once bundled, stays out of a page's first bundle.
const loaders: Readonly<Record<string, () => Promise<{ default: LumenIconData }>>> = lucideDynamicIconImports

const retiredModuleNames = new Set(lumenRetiredIconModuleNames)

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

  if (!name || retiredModuleNames.has(name) || !Object.hasOwn(loaders, name)) return undefined

  const load = loaders[name]

  return load ? { load, name } : undefined
}
