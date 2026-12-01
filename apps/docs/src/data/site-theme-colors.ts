import figmaTokens from '../../../../registry/figma-theme-tokens.json'
import tokenDocument from '../../../../tokens/lumen.tokens.json'
import harborCss from '../../public/examples/themes/harbor.css?raw'

const foundation = tokenDocument.$extensions['com.santi020k.lumen']
const roles = ['canvas', 'surface', 'brand', 'accent', 'ink'] as const

type Palette = Readonly<Record<string, string>>

interface Modes {
  light: Palette
  dark: Palette
}

const swatches = (palette: Palette): readonly string[] =>
  roles.map(role => {
    const value = palette[role] ?? (role === 'brand' ? palette['brand-solid'] : undefined)

    if (!value) throw new Error(`Missing theme preview color: ${role}`)

    return `hsl(${value})`
  })

const colors = (modes: Modes) => ({ light: swatches(modes.light), dark: swatches(modes.dark) })

export const readingThemeColors = (id: keyof typeof foundation.readingThemes) => colors(foundation.readingThemes[id])

export const presetThemeColors = (name: keyof typeof foundation.themePresets) => {
  const preset: { colors: Record<'light' | 'dark', Record<string, { css: string }>> } = foundation.themePresets[name]

  const mode = (scheme: 'light' | 'dark') => ({
    ...Object.fromEntries(
      roles.map(role => [role, tokenDocument.color[scheme][role].$extensions['com.santi020k.lumen'].cssValue])
    ),
    ...Object.fromEntries(Object.entries(preset.colors[scheme]).map(([role, value]) => [role, value.css]))
  })

  return colors({ light: mode('light'), dark: mode('dark') })
}

export const santiThemeColors = colors({
  light: figmaTokens.modes['santi020k Light'],
  dark: figmaTokens.modes['santi020k Dark']
})

// Mono is web-only. Regression coverage keeps these small previews aligned with its root CSS.
export const monoThemeColors = colors({
  light: { canvas: '0 0% 100%', surface: '0 0% 96%', brand: '0 0% 4%', accent: '0 0% 4%', ink: '0 0% 4%' },
  dark: { canvas: '0 0% 4%', surface: '0 0% 8%', brand: '0 0% 100%', accent: '0 0% 100%', ink: '0 0% 100%' }
})

// The example owns its palette; read only its literal private declarations, never arbitrary CSS.
const harborModes: Modes = { light: {}, dark: {} }
let harborScheme: 'light' | 'dark' = 'light'

for (const line of harborCss.split('\n')) {
  const declaration = line.trim()

  if (!declaration.startsWith('--example-harbor-') || !declaration.endsWith(';')) continue

  const separator = declaration.indexOf(':')
  const name = declaration.slice('--example-harbor-'.length, separator)
  const value = declaration.slice(separator + 1, -1).trim()

  if (name === 'scheme') {
    if (value === 'light' || value === 'dark') harborScheme = value
  } else {
    harborModes[harborScheme] = { ...harborModes[harborScheme], [name === 'action' ? 'brand' : name]: value }
  }
}

export const harborThemeColors = colors(harborModes)
