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

/** Elements constructors the root and `/define` entries stopped exporting in Lumen 7, by new subpath. */
const lumen7ElementsFamilyExports: ReadonlyMap<
  string,
  '@santi020k/lumen-elements/charts' | '@santi020k/lumen-elements/phone'
> = new Map([
  ...[
    'LumenBarChartElement',
    'LumenBoxPlotElement',
    'LumenBulletChartElement',
    'LumenCalendarHeatmapElement',
    'LumenComboChartElement',
    'LumenDumbbellChartElement',
    'LumenFunnelChartElement',
    'LumenHeatmapElement',
    'LumenHistogramElement',
    'LumenLineChartElement',
    'LumenLollipopChartElement',
    'LumenPieChartElement',
    'LumenRangeChartElement',
    'LumenScatterChartElement',
    'LumenSparklineElement',
    'LumenWaterfallChartElement'
  ].map(name => [name, '@santi020k/lumen-elements/charts'] as const),
  ...['LumenCountryFlagElement', 'LumenPhoneInputElement', 'LumenPhoneNumberElement'].map(
    name => [name, '@santi020k/lumen-elements/phone'] as const
  )
])

const lumen7ElementsModules: ReadonlySet<string> = new Set([
  '@santi020k/lumen-elements',
  '@santi020k/lumen-elements/define'
])

const reactNativeModule = '@santi020k/lumen-react-native'

type ReactNativeTarget =
  | '@santi020k/lumen-core/phone'
  | '@santi020k/lumen-react-native/icons'
  | '@santi020k/lumen-react-native/phone'

/** Names the React Native root entry stopped exporting in Lumen 7, by the module that serves them. */
const lumen7ReactNativeExports: ReadonlyMap<string, ReactNativeTarget> = new Map([
  ...['getLumenIconGraphic', 'LumenIconName', 'lumenIconNames', 'lumenIcons'].map(
    name => [name, '@santi020k/lumen-react-native/icons'] as const
  ),
  ...[
    'createEmptyLumenPhoneNumber',
    'getLumenPhoneCountries',
    'getLumenPhoneCountry',
    'LumenCountryFlag',
    'LumenPhoneCountry',
    'LumenPhoneCountryOptions',
    'LumenPhoneInput',
    'LumenPhoneInputProps',
    'LumenPhoneNumber',
    'LumenPhoneNumberView'
  ].map(name => [name, '@santi020k/lumen-react-native/phone'] as const),
  // `/phone` loads the phone engine on demand, so the synchronous resolver stays in core.
  ['resolveLumenPhoneNumber', '@santi020k/lumen-core/phone']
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

export interface Lumen7ElementsFamilyMove {
  kind: 'elements-family-export'
  local: string
  module: string
  moved: string
  target: string
}

export interface Lumen7ReactNativeMove {
  kind: 'react-native-export'
  local: string
  module: string
  moved: string
  target: ReactNativeTarget
}

export type Lumen7Removal =
  | Lumen7ElementsFamilyMove
  | Lumen7FlagSourceMove
  | Lumen7IconCatalogMove
  | Lumen7PhoneMove
  | Lumen7ReactNativeMove

/** Finds Lumen 7 moved core, Elements and React Native imports used by one consumer source file. */
export const findLumen7Removals = (source: string, file: string): Lumen7Removal[] => {
  if (
    file.endsWith('.css') ||
    !(
      source.includes('@santi020k/lumen-core') ||
      source.includes('@santi020k/lumen-elements') ||
      source.includes(reactNativeModule)
    )
  ) {
    return []
  }

  return readModuleBindings(source, file).flatMap((binding): Lumen7Removal[] => {
    const reactNativeTarget =
      binding.module === reactNativeModule ? lumen7ReactNativeExports.get(binding.imported) : undefined

    if (reactNativeTarget) {
      return [
        {
          kind: 'react-native-export',
          local: binding.local,
          module: binding.module,
          moved: binding.imported,
          target: reactNativeTarget
        }
      ]
    }

    const familyModule = lumen7ElementsModules.has(binding.module)
      ? lumen7ElementsFamilyExports.get(binding.imported)
      : undefined

    if (familyModule) {
      return [
        {
          kind: 'elements-family-export',
          local: binding.local,
          module: binding.module,
          moved: binding.imported,
          target: familyModule
        }
      ]
    }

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
