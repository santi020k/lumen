import { isPalette, type Palette, paletteCss, paletteName } from './palette.js'

export const versions = ['7.2.0', '7.1.0', '7.0.0', '6.2.0', '6.0.0', '5.0.0', '4.4.0'] as const
export type LumenVersion = (typeof versions)[number]

const appearanceOptions = {
  project: 'Use project appearance',
  lumen: 'Lumen',
  paper: 'Paper',
  field: 'Field',
  classic: 'Lumen Classic',
  luminous: 'Luminous',
  voltage: 'Voltage',
  signal: 'Signal',
  studio: 'Studio',
  mono: 'Mono',
  aura: 'Aura',
  dots: 'Dots',
  glass: 'Glass'
} as const

export type ColorScheme = 'light' | 'dark'
const isColorScheme = (value: unknown): value is ColorScheme => value === 'light' || value === 'dark'

// The santi020k website palettes pair a light and a dark data-theme. Mono ships in Lumen 6.
const brandFamilies = { santi020k: 'santi020k', 'santi020k-mono': 'santi020k Mono' } as const

export type BrandFamily = keyof typeof brandFamilies
type BrandMode = `${BrandFamily}-${ColorScheme}`

export type Appearance = keyof typeof appearanceOptions | BrandMode

export const isBrandFamily = (value: unknown): value is BrandFamily =>
  typeof value === 'string' && Object.hasOwn(brandFamilies, value)

export const isBrandMode = (value: unknown): value is BrandMode =>
  typeof value === 'string' &&
  (value.endsWith('-light') || value.endsWith('-dark')) &&
  isBrandFamily(value.slice(0, value.lastIndexOf('-')))

export const brandMode = (family: BrandFamily, scheme: ColorScheme): BrandMode => `${family}-${scheme}`

export const brandFamilyOf = (appearance: Appearance): BrandFamily | null => {
  if (!isBrandMode(appearance)) return null

  return appearance.startsWith('santi020k-mono-') ? 'santi020k-mono' : 'santi020k'
}

export const brandFamilyLabel = (family: BrandFamily) => brandFamilies[family]

export type WebPlatform = 'astro' | 'react' | 'elements'
export const isWebPlatform = (value: unknown): value is WebPlatform =>
  value === 'astro' || value === 'react' || value === 'elements'
export const adapterVersion = (platform: WebPlatform, version: LumenVersion) =>
  version === '4.4.0' && platform !== 'astro' ? '4.3.0' : version

export interface WebTarget {
  platform?: WebPlatform
  version: LumenVersion
  appearance: Appearance
  scheme?: ColorScheme
  palette?: Palette
}

export const defaultTarget: WebTarget = { platform: 'astro', version: versions[0], appearance: 'project' }

export const platforms = {
  astro: { label: 'Astro', language: 'html', extension: 'astro' },
  react: { label: 'React', language: 'tsx', extension: 'tsx' },
  elements: { label: 'Web Components', language: 'html', extension: 'html' },
  'react-native': { label: 'React Native', language: 'tsx', extension: 'tsx' },
  compose: { label: 'Android · Jetpack Compose', language: 'kotlin', extension: 'kt' },
  'swiftui-ios': { label: 'iPhone · SwiftUI', language: 'swift', extension: 'swift' },
  'swiftui-macos': { label: 'Mac · SwiftUI', language: 'swift', extension: 'swift' }
} as const

export type Platform = keyof typeof platforms
export type NativePlatform = Exclude<Platform, WebPlatform>
const nativeVersions = {
  'react-native': ['7.2.0', '7.1.0', '7.0.0', '6.0.0', '4.1.0'],
  compose: ['7.2.0', '7.1.0', '7.0.0', '6.1.0', '6.0.0', '4.1.0'],
  'swiftui-ios': ['7.2.0', '7.1.0', '7.0.0', '6.2.0', '6.0.0', '5.0.0'],
  'swiftui-macos': ['7.2.0', '7.1.0', '7.0.0', '6.2.0', '6.0.0', '5.0.0']
} as const satisfies Record<NativePlatform, readonly string[]>

export const nativeVersionsFor = (platform: NativePlatform) => nativeVersions[platform]

const isNativeVersion = <P extends NativePlatform>(
  platform: P,
  version: unknown
): version is (typeof nativeVersions)[P][number] => {
  const options: readonly unknown[] = nativeVersions[platform]

  return options.includes(version)
}

export type NativeTarget =
  | { platform: 'react-native'; version: (typeof nativeVersions)['react-native'][number]; appearance: 'project' }
  | { platform: 'compose'; version: (typeof nativeVersions.compose)[number]; appearance: 'project' }
  | {
      platform: 'swiftui-ios' | 'swiftui-macos'
      version: (typeof nativeVersions)['swiftui-ios'][number]
      appearance: 'project'
    }
export type ExportTarget = WebTarget | NativeTarget
export const isNativeTarget = (target: ExportTarget): target is NativeTarget => {
  const platform = target.platform ?? 'astro'

  return !isWebPlatform(platform)
}
export const isPlatform = (value: unknown): value is Platform =>
  typeof value === 'string' && Object.hasOwn(platforms, value)

export const defaultFor = (platform: Platform): ExportTarget => {
  if (isWebPlatform(platform)) return { ...defaultTarget, platform }

  // Each adapter defaults to its own newest release, so the branches keep their version types apart.
  if (platform === 'react-native') return { platform, version: nativeVersions[platform][0], appearance: 'project' }

  if (platform === 'compose') return { platform, version: nativeVersions[platform][0], appearance: 'project' }

  return { platform, version: nativeVersions[platform][0], appearance: 'project' }
}

/** Lumen 7 minors share the split native resources, the Swift mirror and the Mono preset. */
const supportsV7Features = (version: unknown): version is '7.2.0' | '7.1.0' | '7.0.0' =>
  version === '7.2.0' || version === '7.1.0' || version === '7.0.0'

/** Dots ships its theme stylesheet and preset with Lumen 7.1 and stays in later Lumen 7 minors. */
const supportsDots = (version: unknown): version is '7.2.0' | '7.1.0' => version === '7.2.0' || version === '7.1.0'

// Lumen 7 retains the independent tone, appearance and palette controls introduced in v6.
export const supportsV6Features = (
  version: unknown
): version is '7.2.0' | '7.1.0' | '7.0.0' | '6.0.0' | '6.1.0' | '6.2.0' =>
  supportsV7Features(version) || version === '6.0.0' || version === '6.1.0' || version === '6.2.0'
export const targetSupportsV6Features = (target: ExportTarget) => supportsV6Features(target.version)

export const nativeBaseline = {
  'react-native': 'iOS 15.1+ and Android API 24+',
  compose: 'Android API 23+',
  'swiftui-ios': 'iOS 16+',
  'swiftui-macos': 'macOS 13+'
}
const nativeSetup = {
  'react-native': (version: string) =>
    `Use @santi020k/lumen-react-native ${version} with React 19.2+ and React Native 0.86.2+ (iOS 15.1+ or Android API 24+). Mount LumenProvider with scheme="system" at the app root, or keep the existing provider.`,
  compose: (version: string) =>
    `Use com.santi020k:lumen-compose:${version} in an Android app (API 23+). Place LumenSelection() inside your existing LumenTheme. Add the app package declaration to the generated Kotlin file.`,
  'swiftui-ios': (version: string) =>
    `Link the LumenUI Swift package product (v${version} contract, Swift tools 6.0) to the iPhone app target, iOS 16+. Present LumenSelection() under the existing app theme.`,
  'swiftui-macos': (version: string) =>
    `Link the LumenUI Swift package product (v${version} contract, Swift tools 6.0) to the Mac app target, macOS 13+. Present LumenSelection() under the existing app theme.`
} satisfies Record<NativePlatform, (version: string) => string>

export const nativeSetupFor = (target: NativeTarget) => {
  const setup = nativeSetup[target.platform](target.version)

  if (!supportsV7Features(target.version)) return setup

  if (target.platform === 'react-native')
    return `${setup} Import phone controls from @santi020k/lumen-react-native/phone. Use static icon graphics from individual icon entries.`

  if (target.platform === 'compose')
    return `${setup} Add lumen-compose-icons, lumen-compose-phone, lumen-compose-qr or lumen-compose-fonts at ${target.version} only for features you use.`

  return `${setup} Use https://github.com/santi020k/lumen-swift and link LumenIcons, LumenPhone or LumenFonts only as needed.`
}

export const isVersion = (value: unknown): value is LumenVersion => versions.some(version => version === value)

export const supportsAppearance = (version: LumenVersion, value: unknown): value is Appearance => {
  if (value === 'mono') return supportsV7Features(version)
  if (value === 'dots') return supportsDots(version)
  if (isBrandMode(value)) return supportsV6Features(version) || brandFamilyOf(value) === 'santi020k'

  if (typeof value !== 'string' || !Object.hasOwn(appearanceOptions, value)) return false

  // Field shipped in Lumen 5; Lumen 6 replaces it with generated palettes. Studio ships in every
  // release: Lumen 6 replaces the color-only Lumen 5 preset with the Studio product theme.
  if (supportsV6Features(version)) return !['field', 'clay', 'kinjar'].includes(value)

  // Appearances introduced in Lumen 6.
  if (['lumen', 'classic', 'luminous', 'voltage', 'signal', 'aura'].includes(value)) return false

  return version === '5.0.0' || (value !== 'paper' && value !== 'field')
}

/** Generated palettes need the Lumen 6 web contract and recolor named presets, not the fixed santi020k themes. */
export const supportsPalette = (version: LumenVersion, appearance: Appearance) =>
  supportsV6Features(version) && !isBrandMode(appearance)

export const readTarget = (
  platform: unknown,
  version: unknown,
  appearance: unknown,
  scheme?: unknown,
  palette?: unknown
): ExportTarget | null => {
  const web = platform === undefined ? 'astro' : platform

  if (isWebPlatform(web)) {
    if (!isVersion(version) || !supportsAppearance(version, appearance)) return null

    if (scheme !== undefined && (!supportsV6Features(version) || isBrandMode(appearance) || !isColorScheme(scheme)))
      return null

    if (palette !== undefined && (!supportsPalette(version, appearance) || !isPalette(palette))) return null

    return {
      platform: web,
      version,
      appearance,
      ...(isColorScheme(scheme) ? { scheme } : {}),
      ...(isPalette(palette) ? { palette } : {})
    }
  }

  if (!isPlatform(platform)) return null

  if (appearance !== 'project' || scheme !== undefined || palette !== undefined) return null

  if (platform === 'react-native' && isNativeVersion(platform, version)) return { platform, version, appearance }

  if (platform === 'compose' && isNativeVersion(platform, version)) return { platform, version, appearance }

  if ((platform === 'swiftui-ios' || platform === 'swiftui-macos') && isNativeVersion(platform, version))
    return { platform, version, appearance }

  return null
}

export const appearancesFor = (version: LumenVersion) => [
  ...Object.entries(appearanceOptions)
    .filter(([value]) => supportsAppearance(version, value))
    .map(([value, label]) => ({ value, label })),
  ...Object.entries(brandFamilies)
    .filter(([family]) => supportsAppearance(version, `${family}-light`))
    .map(([value, label]) => ({ value, label }))
]

export const needsGlassEffect = (target: WebTarget, used: boolean) =>
  used && target.version !== '4.4.0' && target.appearance !== 'glass'

export const appearanceStylesheet = (appearance: Appearance) => {
  if (appearance === 'project' || appearance === 'lumen') return null

  return appearance === 'glass' ? 'effects/glass' : `themes/${isBrandMode(appearance) ? 'santi020k' : appearance}`
}

export const startingModeFor = (target: WebTarget): ColorScheme | 'project' => {
  if (isBrandMode(target.appearance)) return target.appearance.endsWith('-dark') ? 'dark' : 'light'

  return target.scheme ?? 'project'
}

export const rootThemeAttributes = ({ appearance, scheme, palette }: WebTarget): [string, string][] => {
  if (isBrandMode(appearance)) return [['data-theme', appearance]]

  const attributes: [string, string][] = []

  if (appearance !== 'project') attributes.push(['data-lumen-preset', appearance === 'lumen' ? 'default' : appearance])
  if (scheme) attributes.push(['data-theme', scheme])
  if (palette) attributes.push(['data-lumen-palette', paletteName(palette)])

  return attributes
}

export const layoutFor = (target: WebTarget, usesGlass = false, runtime = true) => {
  const { appearance, version, palette } = target
  const imports = runtime ? ["import UIPrimitives from '@santi020k/lumen-astro/runtime'"] : []
  const attribute = rootThemeAttributes(target)
    .map(([name, value]) => ` ${name}="${value}"`)
    .join('')

  if (version === '4.4.0') {
    imports.push("import '@santi020k/lumen-astro/styles.css'")
  } else {
    const stylesheet = appearanceStylesheet(appearance)

    if (stylesheet) imports.push(`import '@santi020k/lumen-astro/styles/${stylesheet}.css'`)
  }

  if (needsGlassEffect(target, usesGlass)) imports.push("import '@santi020k/lumen-astro/styles/effects/glass.css'")

  // Astro leaves inline style contents unparsed, so the generated palette needs no escaping.
  const paletteBlock = palette
    ? ['', '    <style is:inline>', paletteCss(palette), '    </style>', '  '].join('\n')
    : ''

  return `---\n${imports.join('\n')}\n\ninterface Props { title: string }\n---\n<html lang="en"${attribute}>\n  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>{Astro.props.title}</title>${paletteBlock}</head>\n  <body><slot />${runtime ? '<UIPrimitives />' : ''}</body>\n</html>\n`
}
