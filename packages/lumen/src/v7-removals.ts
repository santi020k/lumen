import { readModuleBindings } from './v6-removals.js'

const phoneModule = '@santi020k/lumen-core/phone'

/** Phone helpers and types the core root entry stopped re-exporting in Lumen 7. */
const lumen7PhoneExports: ReadonlySet<string> = new Set([
  'createEmptyLumenPhoneNumber',
  'formatLumenPhoneNumber',
  'getLumenPhoneCountries',
  'getLumenPhoneCountry',
  'getLumenPhoneFlag',
  'LumenPhoneCountry',
  'LumenPhoneCountryOptions',
  'LumenPhoneNumber',
  'resolveLumenPhoneNumber',
  'sanitizeLumenPhoneInput'
])

/** Icon catalog helpers the core root entry stopped re-exporting in Lumen 7. */
const lumen7IconCatalogExports: ReadonlySet<string> = new Set([
  'getLumenIcon',
  'lumenIconNames',
  'lumenIcons',
  'renderLumenIconSvg',
  'resolveLumenIconName'
])

/** Modules that exported `getLumenPhoneFlagSource` before Lumen 7 split the flag artwork out. */
const lumen7FlagSourceModules: ReadonlySet<string> = new Set(['@santi020k/lumen-core', phoneModule])

export interface Lumen7PhoneMove {
  kind: 'phone-export'
  local: string
  module: string
  moved: string
}

export interface Lumen7FlagSourceMove {
  kind: 'phone-flag-source'
  local: string
  module: string
}

export interface Lumen7IconCatalogMove {
  kind: 'icon-catalog-export'
  local: string
  module: string
  moved: string
}

export type Lumen7Removal = Lumen7FlagSourceMove | Lumen7IconCatalogMove | Lumen7PhoneMove

/** Finds Lumen 7 moved core imports used by one consumer source file. */
export const findLumen7Removals = (source: string, file: string): Lumen7Removal[] => {
  if (file.endsWith('.css') || !source.includes('@santi020k/lumen-core')) return []

  return readModuleBindings(source, file).flatMap((binding): Lumen7Removal[] => {
    if (binding.imported === 'getLumenPhoneFlagSource' && lumen7FlagSourceModules.has(binding.module)) {
      return [{ kind: 'phone-flag-source', local: binding.local, module: binding.module }]
    }

    if (binding.module === '@santi020k/lumen-core' && lumen7PhoneExports.has(binding.imported)) {
      return [{ kind: 'phone-export', local: binding.local, module: binding.module, moved: binding.imported }]
    }

    if (binding.module === '@santi020k/lumen-core' && lumen7IconCatalogExports.has(binding.imported)) {
      return [{ kind: 'icon-catalog-export', local: binding.local, module: binding.module, moved: binding.imported }]
    }

    return []
  })
}
