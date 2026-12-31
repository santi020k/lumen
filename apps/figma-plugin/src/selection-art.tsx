import {
  createLumenPalette,
  createLumenReadingThemePack,
  type LumenReadingTheme,
  renderLumenIconDataSvg
} from '@santi020k/lumen-core'
import { Avatar, Badge, Card, Progress } from '@santi020k/lumen-react'
import { AppWindowMac, Atom, Blocks, Box, Icon, Rocket, Smartphone, Tablet } from '@santi020k/lumen-react/icons'
import { useMemo } from 'react'

import { type Palette, paletteSeeds } from './palette.js'
import { type Appearance, type ExportTarget, isBrandMode, isNativeTarget, type Platform } from './targets.js'

const platformIcons = {
  astro: Rocket,
  react: Atom,
  elements: Blocks,
  'react-native': Box,
  compose: Tablet,
  'swiftui-ios': Smartphone,
  'swiftui-macos': AppWindowMac
}

export const PlatformIcon = ({ platform }: { platform: Platform }) => <Icon icon={platformIcons[platform]} size="sm" />

const readingThemes = [
  'paper',
  'luminous',
  'voltage',
  'signal',
  'classic',
  'studio',
  'mono',
  'aura',
  'dots'
] as const satisfies readonly LumenReadingTheme[]

const preset = (appearance: Appearance) => {
  const name = readingThemes.find(theme => theme === appearance)
  if (name) return createLumenReadingThemePack(name).modes
  if (appearance === 'field') return createLumenPalette(paletteSeeds('field'))
  return null
}

// The installed Select accepts text labels. Decorate its option slots with the same
// offline token samples as the preview. Only catalog constants enter these selectors.
const swatchRule = (field: string, name: string, colors: Record<string, string>) =>
  `.${field} [data-value="${name}"], .${field}[data-choice="${name}"] [data-ui-select-value] {
    --chip-paper: ${colors.surface};
    --chip-ink: ${colors.ink};
    --chip-brand: ${colors.brand};
    --chip-accent: ${colors.accent};
  }`

const themeChips = [...readingThemes, 'field' as const]
  .map(name => {
    const colors = preset(name)
    return colors ? swatchRule('appearance-field', name, colors.light) : ''
  })
  .join('\n')
const paletteChips = (['field', 'clay', 'kinjar'] as const)
  .map(name => swatchRule('palette-field', name, createLumenPalette(paletteSeeds(name)).light))
  .join('\n')

const frameworkIcons = Object.entries(platformIcons)
  .map(([name, icon]) => {
    const svg = encodeURIComponent(renderLumenIconDataSvg(icon))
    return `.platform-field [data-value="${name}"]::before { mask: url("data:image/svg+xml,${svg}") center / contain no-repeat; }`
  })
  .join('\n')

export const PickerSamples = () => <style>{themeChips + paletteChips + frameworkIcons}</style>

const sample = (appearance: Appearance, palette: Palette | undefined, dark: boolean) => {
  const mode = dark ? 'dark' : 'light'
  const base: Record<string, string> | undefined = preset(appearance)?.[mode]
  const colors = palette ? createLumenPalette(paletteSeeds(palette))[mode] : base
  if (!colors) return {}
  return {
    '--surface': colors.surface,
    '--surface-muted': colors['surface-muted'],
    '--ink': colors.ink,
    '--brand': colors.brand,
    '--brand-solid': colors['brand-solid'],
    '--brand-soft': colors['brand-soft'],
    '--on-brand': colors['on-brand'],
    '--line': colors.line,
    '--ui-radius': base?.['ui-radius']
  }
}

// Keep the real component sample inert and separate from the user's Figma document.
export const SelectionArt = ({ target, editorDark }: { target: ExportTarget; editorDark: boolean }) => {
  const web = isNativeTarget(target) ? undefined : target
  const theme = isBrandMode(target.appearance) ? target.appearance : web?.scheme
  const dark = theme ? theme.endsWith('dark') : editorDark
  const tokens = useMemo(() => sample(target.appearance, web?.palette, dark), [target.appearance, web?.palette, dark])
  return (
    <Card
      aria-hidden="true"
      className="selection-art"
      data-theme={theme}
      style={{ ...tokens, color: 'hsl(var(--brand))' }}
    >
      <div className="sample-row">
        <Avatar fallback="Lu" size="sm" />
        <Badge>Design</Badge>
      </div>
      <Progress aria-label="Example progress" value={68} />
    </Card>
  )
}
