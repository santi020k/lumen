/** Browser-safe configuration shared by Lumen Create and the local CLI. */
export const lumenCreateFrameworks = ['astro', 'react', 'elements', 'react-native', 'swiftui', 'compose'] as const
export const lumenCreateThemes = ['default', 'glass', 'paper', 'santi020k', 'custom'] as const
export const applicationTemplates = ['saas', 'finance', 'productivity', 'commerce', 'ai', 'desktop'] as const
export const lumenCreateTemplates = [
  'blank',
  'analytics-dashboard',
  'saas-admin',
  'auth-onboarding',
  ...applicationTemplates,
  'settings'
] as const

export const isApplicationTemplate = (value: string): value is (typeof applicationTemplates)[number] =>
  applicationTemplates.some(name => name === value)

export type LumenCreateFramework = (typeof lumenCreateFrameworks)[number]
export type LumenCreateTheme = (typeof lumenCreateThemes)[number]
export type LumenCreateTemplate = (typeof lumenCreateTemplates)[number]

export interface LumenCreateConfig {
  framework: LumenCreateFramework
  theme: LumenCreateTheme
  template: LumenCreateTemplate
  scheme: 'light' | 'dark'
  hue: number
  accentHue: number
}

export const isLumenCreateWeb = (framework: LumenCreateFramework): framework is 'astro' | 'react' | 'elements' =>
  framework === 'astro' || framework === 'react' || framework === 'elements'

const choice = <T extends string>(value: unknown, choices: readonly T[], fallback: T, label: string): T => {
  if (value === undefined || value === null || value === '') return fallback

  const selected = choices.find(item => item === value)

  if (!selected) throw new Error(`Invalid ${label}. Choose ${choices.join(', ')}.`)

  return selected
}

const hueValue = (value: unknown, fallback: number): number => {
  if (value === undefined || value === null || value === '') return fallback

  if (typeof value !== 'number' && typeof value !== 'string') throw new Error('A hue must be a number from 0 to 360.')

  const hue = Number(value)

  if (!Number.isFinite(hue) || hue < 0 || hue > 360) throw new Error('A hue must be a number from 0 to 360.')

  return Math.round(hue * 100) / 100
}

export const createLumenConfig = (
  input: Readonly<Partial<Record<keyof LumenCreateConfig, unknown>>> = {}
): LumenCreateConfig => {
  const config: LumenCreateConfig = {
    framework: choice(input.framework, lumenCreateFrameworks, 'astro', 'framework'),
    theme: choice(input.theme, lumenCreateThemes, 'default', 'theme'),
    template: choice(input.template, lumenCreateTemplates, 'blank', 'template'),
    scheme: choice(input.scheme, ['light', 'dark'], 'light', 'scheme'),
    hue: hueValue(input.hue, 264),
    accentHue: hueValue(input.accentHue, 54)
  }

  if (isApplicationTemplate(config.template) && config.framework !== 'react') {
    throw new Error('Choose React for the application starters.')
  }

  if (isLumenCreateWeb(config.framework) && config.template === 'settings') {
    throw new Error('Choose React Native, SwiftUI or Compose for the settings starter.')
  }

  if (!isLumenCreateWeb(config.framework) && config.template !== 'blank' && config.template !== 'settings') {
    throw new Error('Native starters support the blank and settings templates.')
  }

  if (!isLumenCreateWeb(config.framework) && config.theme === 'custom') {
    throw new Error(
      'Custom hue export currently targets web. Choose a named native theme and customize its typed palette.'
    )
  }

  return config
}

export const lumenCreateQuery = (input: LumenCreateConfig): string => {
  const config = createLumenConfig(input)

  const params = new URLSearchParams({
    framework: config.framework,
    theme: config.theme,
    template: config.template,
    scheme: config.scheme
  })

  if (config.theme === 'custom') {
    params.set('hue', String(config.hue))

    params.set('accentHue', String(config.accentHue))
  }

  return params.toString()
}

export const lumenCreateCommand = (input: LumenCreateConfig, dryRun = true): string => {
  const config = createLumenConfig(input)
  const options = [
    `--framework ${config.framework}`,
    `--theme ${config.theme}`,
    `--template ${config.template}`,
    `--scheme ${config.scheme}`
  ]

  if (config.theme === 'custom') options.push(`--hue ${config.hue}`, `--accent-hue ${config.accentHue}`)

  return `pnpm dlx @santi020k/lumen create ${options.join(' ')} --cwd ./my-lumen-app${dryRun ? ' --dry-run' : ''}`
}
