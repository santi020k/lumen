export const versions = ['6.0.0', '5.0.0', '4.4.0'] as const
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
  glass: 'Glass'
} as const

type BrandMode = 'santi020k-light' | 'santi020k-dark'

export type Appearance = keyof typeof appearanceOptions | BrandMode
export type ColorScheme = 'light' | 'dark'
const isColorScheme = (value: unknown): value is ColorScheme => value === 'light' || value === 'dark'

export const isBrandMode = (value: unknown): value is BrandMode =>
  value === 'santi020k-light' || value === 'santi020k-dark'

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
  'react-native': ['4.3.0', '4.1.0'],
  compose: ['5.0.0', '4.1.0'],
  'swiftui-ios': ['6.0.0', '5.0.0'],
  'swiftui-macos': ['6.0.0', '5.0.0']
} as const satisfies Record<NativePlatform, readonly string[]>

export const nativeVersionsFor = (platform: NativePlatform) => nativeVersions[platform]

export type NativeTarget =
  | { platform: 'react-native'; version: '4.3.0' | '4.1.0'; appearance: 'project' }
  | { platform: 'compose'; version: '5.0.0' | '4.1.0'; appearance: 'project' }
  | { platform: 'swiftui-ios' | 'swiftui-macos'; version: '6.0.0' | '5.0.0'; appearance: 'project' }
export type ExportTarget = WebTarget | NativeTarget
export const isNativeTarget = (target: ExportTarget): target is NativeTarget => {
  const platform = target.platform ?? 'astro'

  return !isWebPlatform(platform)
}
export const isPlatform = (value: unknown): value is Platform =>
  typeof value === 'string' && Object.hasOwn(platforms, value)

export const defaultFor = (platform: Platform): ExportTarget => {
  if (isWebPlatform(platform)) return { ...defaultTarget, platform }

  if (platform === 'react-native') return { platform, version: '4.3.0', appearance: 'project' }

  if (platform === 'compose') return { platform, version: '5.0.0', appearance: 'project' }

  return { platform, version: '6.0.0', appearance: 'project' }
}

export const isV6Target = (target: ExportTarget) => {
  if (target.platform === 'react-native') return target.version === '4.3.0'

  if (target.platform === 'compose') return target.version === '5.0.0'

  return target.version === '6.0.0'
}

export const v6ReleaseNotice =
  'Lumen 6 release candidate: this bundled contract does not establish package publication. Confirm the matching package is available or use the release workspace before installing.'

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

  return isV6Target(target) ? `${v6ReleaseNotice}\n\n${setup}` : setup
}

export const isVersion = (value: unknown): value is LumenVersion => versions.some(version => version === value)

export const supportsAppearance = (version: LumenVersion, value: unknown): value is Appearance => {
  if (isBrandMode(value)) return true

  if (typeof value !== 'string' || !Object.hasOwn(appearanceOptions, value)) return false

  // Field shipped in Lumen 5; Lumen 6 replaces it with generated palettes. Studio ships in every
  // release: Lumen 6 replaces the color-only Lumen 5 preset with the Studio product theme.
  if (version === '6.0.0') return !['field', 'clay', 'kinjar'].includes(value)

  // Appearances introduced in Lumen 6.
  if (['lumen', 'classic', 'luminous', 'voltage', 'signal'].includes(value)) return false

  return version === '5.0.0' || (value !== 'paper' && value !== 'field')
}

export const readTarget = (
  platform: unknown,
  version: unknown,
  appearance: unknown,
  scheme?: unknown
): ExportTarget | null => {
  const web = platform === undefined ? 'astro' : platform

  if (isWebPlatform(web)) {
    if (!isVersion(version) || !supportsAppearance(version, appearance)) return null

    if (scheme !== undefined && (version !== '6.0.0' || isBrandMode(appearance) || !isColorScheme(scheme))) return null

    return { platform: web, version, appearance, ...(isColorScheme(scheme) ? { scheme } : {}) }
  }

  if (!isPlatform(platform)) return null

  if (appearance !== 'project' || scheme !== undefined) return null

  if (platform === 'react-native' && (version === '4.3.0' || version === '4.1.0'))
    return { platform, version, appearance }

  if (platform === 'compose' && (version === '5.0.0' || version === '4.1.0')) return { platform, version, appearance }

  if ((platform === 'swiftui-ios' || platform === 'swiftui-macos') && (version === '6.0.0' || version === '5.0.0'))
    return { platform, version, appearance }

  return null
}

export const appearancesFor = (version: LumenVersion) => [
  ...Object.entries(appearanceOptions)
    .filter(([value]) => supportsAppearance(version, value))
    .map(([value, label]) => ({ value, label })),
  { value: 'santi020k', label: 'santi020k' }
]

export const needsGlassEffect = (target: WebTarget, used: boolean) =>
  used && target.version !== '4.4.0' && target.appearance !== 'glass'

export const appearanceStylesheet = (appearance: Appearance) => {
  if (appearance === 'project' || appearance === 'lumen') return null

  return appearance === 'glass' ? 'effects/glass' : `themes/${isBrandMode(appearance) ? 'santi020k' : appearance}`
}

export const startingModeFor = (target: WebTarget): ColorScheme | 'project' => {
  if (isBrandMode(target.appearance)) return target.appearance === 'santi020k-dark' ? 'dark' : 'light'

  return target.scheme ?? 'project'
}

export const rootThemeAttributes = ({ appearance, scheme }: WebTarget): [string, string][] => {
  if (isBrandMode(appearance)) return [['data-theme', appearance]]

  const attributes: [string, string][] = []

  if (appearance !== 'project') attributes.push(['data-lumen-preset', appearance === 'lumen' ? 'default' : appearance])
  if (scheme) attributes.push(['data-theme', scheme])

  return attributes
}

export const layoutFor = (target: WebTarget, usesGlass = false, runtime = true) => {
  const { appearance, version } = target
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

  return `---\n${imports.join('\n')}\n\ninterface Props { title: string }\n---\n<html lang="en"${attribute}>\n  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>{Astro.props.title}</title></head>\n  <body><slot />${runtime ? '<UIPrimitives />' : ''}</body>\n</html>\n`
}
