export const templateThemeStorageKey = 'lumen-template-theme'

export const templateThemeFamilies = [
  { label: 'Lumen', value: 'lumen', preset: null },
  { label: 'Lumen Classic', value: 'classic', preset: 'classic' },
  { label: 'Studio', value: 'studio', preset: 'studio' },
  { label: 'Paper', value: 'paper', preset: 'paper' },
  { label: 'Field', value: 'field', preset: 'field' },
  { label: 'Clay', value: 'clay', preset: 'clay' },
  { label: 'Luminous', value: 'luminous', preset: 'luminous' },
  { label: 'Voltage', value: 'voltage', preset: 'voltage' },
  { label: 'Signal', value: 'signal', preset: 'signal' },
  { label: 'KinJar', value: 'kinjar', preset: 'kinjar' },
  { label: 'Glass', value: 'glass', preset: 'glass' },
  { label: 'Santi020k', value: 'santi020k', preset: null },
  { label: 'Santi020k Mono', value: 'santi020k-mono', preset: null }
] as const

export type TemplateThemeFamily = (typeof templateThemeFamilies)[number]
export type TemplateColorMode = 'light' | 'dark'

export const createTemplateTheme = (family: TemplateThemeFamily, mode: TemplateColorMode) => ({
  family,
  mode,
  key: `${family.value}-${mode}`,
  rootTheme: `${family.value.startsWith('santi020k') ? family.value : 'lumen'}-${mode}`
})

export type TemplateTheme = ReturnType<typeof createTemplateTheme>

export const templateThemePreferences: Readonly<Record<string, TemplateTheme>> = {
  light: createTemplateTheme(templateThemeFamilies[0], 'light'),
  dark: createTemplateTheme(templateThemeFamilies[0], 'dark'),
  ...Object.fromEntries(
    templateThemeFamilies.flatMap(family =>
      (['light', 'dark'] as const).map(mode => {
        const theme = createTemplateTheme(family, mode)

        return [theme.key, theme]
      })
    )
  )
}

export const resolveTemplateTheme = (preference: unknown, systemMode: TemplateColorMode): TemplateTheme => {
  if (typeof preference === 'string' && Object.hasOwn(templateThemePreferences, preference)) {
    const theme = templateThemePreferences[preference]

    if (theme) return theme
  }

  return createTemplateTheme(templateThemeFamilies[0], systemMode)
}
