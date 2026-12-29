import { lumenButtonPresets as buttons } from '@santi020k/lumen-core'
import { type Overrides, parseOverrides } from './button-mixer-tokens'

export const effects = [
  { id: 'orbit', label: 'Border', directions: ['Clockwise', 'Reverse'], duration: 1250, color: '#19bfe9' },
  { id: 'shine', label: 'Shine', directions: ['Right', 'Left'], duration: 850, color: '#ffffff' },
  { id: 'roll', label: 'Rolling text', directions: ['Up', 'Down'], duration: 480, color: '#ffffff' },
  { id: 'launch', label: 'Moving icon', directions: ['Right', 'Left'], duration: 620, color: '#ffffff' }
] as const

// Rolling labels use TextRoll, so they stay separate from the Button props.
export const presets = [
  { label: 'Start building', icon: 'arrow-right', button: buttons.start, roll: true },
  { label: 'Remix', icon: 'sparkles', button: buttons.remix, roll: true },
  { label: 'Publish', icon: 'send', button: buttons.publish, roll: false },
  { label: 'Discover', icon: 'arrow-up-right', button: buttons.discover, roll: true }
] as const

type Effect = (typeof effects)[number]['id']
type Preset = (typeof presets)[number]
export interface Setting {
  id: Effect
  enabled: boolean
  duration: number
  reversed: boolean
  color?: string
  // Dark effect color. Read only when the design has a dark palette; absent means the theme default.
  darkColor?: string
}

export function initialSettings(preset: Preset): Setting[] {
  return effects.map(({ id, duration }) => ({
    id,
    duration,
    enabled: id === 'roll' ? preset.roll : id in preset.button,
    reversed: false
  }))
}

export const mixerIcons = [
  'none',
  'arrow-right',
  'sparkles',
  'send',
  'arrow-up-right',
  'download',
  'heart',
  'plus',
  'check',
  'zap',
  'play',
  'star'
] as const

export const mixerSizes = ['sm', 'default', 'lg'] as const
export const mixerShapes = ['default', 'pill', 'square'] as const
export const durationBounds = { min: 150, max: 2500 } as const
export const maxSavedMixes = 24
export const maxNameLength = 40
export const maxLabelLength = 64
export const maxCollectionLength = 32

export interface Design {
  states?: Overrides
  label: string
  icon: string
  size: 'sm' | 'default' | 'lg'
  shape: 'default' | 'pill' | 'square'
  gradient: boolean
  from: string
  to: string
  angle: number
  ink: string
  // Separate dark palette. Its gradient colors apply only when gradient is true.
  dark?: DarkPalette
}

export interface DarkPalette {
  from: string
  to: string
  ink: string
}

export interface SavedMix {
  name: string
  base: number
  design: Design
  settings: Setting[]
  // Private library metadata. Stored and exported, never shared through links. Absent means false or none.
  favorite?: boolean
  collection?: string
}

const defaultGradient = { from: '#6435db', to: '#b51d69', angle: 115, ink: '#ffffff' } as const

export function initialDesign(preset: Preset): Design {
  const { button } = preset
  return {
    label: preset.label,
    icon: preset.icon,
    size: button.size,
    shape: 'shape' in button ? button.shape : 'default',
    gradient: false,
    ...defaultGradient
  }
}

const isHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
const hasControl = (value: string) => {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    if (code < 32 || code === 127) return true
  }
  return false
}
const isIcon = (value: unknown): value is (typeof mixerIcons)[number] => mixerIcons.some(icon => icon === value)
const isAngle = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 360
const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;' }
const jsEscapes: Record<string, string> = {
  '&': '\\u0026',
  '<': '\\u003c',
  '>': '\\u003e',
  '{': '\\u007b',
  '}': '\\u007d'
}

// Text content: escape markup and Astro expression braces.
const escapeText = (value: string) => value.replace(/[&<>{}]/g, character => entities[character] ?? character)

// Attribute values become a JavaScript string expression when they hold anything beyond plain text.
function attribute(name: string, value: string) {
  if (/^[\w .,!?'-]*$/.test(value)) return `${name}="${value}"`
  return `${name}={${JSON.stringify(value).replace(/[&<>{}]/g, character => jsEscapes[character] ?? character)}}`
}

export function mix(preset: Preset, settings: Setting[], design: Design = initialDesign(preset)) {
  const declarations: string[] = []
  const { button } = preset
  const icon = isIcon(design.icon) && design.icon !== 'none' ? design.icon : undefined
  const props: string[] = []
  if (mixerSizes.some(size => size === design.size) && design.size !== 'default') props.push(`size="${design.size}"`)
  if (design.shape === 'pill') props.push('shape="pill"')
  if (design.shape === 'square') declarations.push('border-radius: 0')
  let gradient: { from: string; to: string; angle: number } | undefined
  if (design.gradient) {
    const from = isHex(design.from) ? design.from : defaultGradient.from
    const to = isHex(design.to) ? design.to : defaultGradient.to
    const angle = isAngle(design.angle) ? design.angle : defaultGradient.angle
    gradient = { from, to, angle }
    declarations.push(`background: linear-gradient(${angle}deg, ${from}, ${to})`)
    declarations.push(`color: ${isHex(design.ink) ? design.ink : defaultGradient.ink}`)
  } else {
    if ('tone' in button) props.push(`tone="${button.tone}"`)
    if (button.variant !== 'default') props.push(`variant="${button.variant}"`)
  }
  let label = escapeText(design.label)
  for (const { id, enabled, duration, reversed, color } of settings) {
    if (!enabled || (id === 'launch' && !icon)) continue
    const prefix = id === 'roll' ? '--ui-text-roll' : `--ui-button-${id}`
    if (id === 'roll') label = `<TextRoll mode="chars" ${attribute('text', design.label)} />`
    else props.push(id)
    declarations.push(`${prefix}-duration: ${duration}ms`)
    if (reversed) declarations.push(id === 'roll' ? '--ui-text-roll-distance: -1.25em' : `${prefix}-direction: reverse`)
    if (color && isHex(color))
      declarations.push(`${prefix}-color: ${id === 'shine' ? `color-mix(in srgb, ${color} 45%, transparent)` : color}`)
  }
  const styleAttribute = declarations.length ? `\n  style="\n    ${declarations.join(';\n    ')};\n  "` : ''
  const opening = props.length ? `<Button ${props.join(' ')}` : '<Button'
  const iconLine = icon ? `\n  <Icon name="${icon}" decorative />` : ''
  return {
    declarations,
    gradient,
    props,
    icon,
    label,
    style: declarations.join('; '),
    code: `${opening}${styleAttribute}>\n  ${label}${iconLine}\n</Button>`
  }
}

// The dark recipe. Without a dark palette it is the light recipe. With one, the
// gradient takes the dark colors and every effect color comes from darkColor
// alone, so an unset dark color stays on the theme default instead of the light color.
export function darkMix(preset: Preset, settings: Setting[], design: Design = initialDesign(preset)) {
  const { dark } = design
  if (!dark) return mix(preset, settings, design)
  const darkDesign: Design = design.gradient ? { ...design, from: dark.from, to: dark.to, ink: dark.ink } : design
  const darkSettings = settings.map(({ id, enabled, duration, reversed, darkColor }) => {
    const setting: Setting = { id, enabled, duration, reversed }
    if (darkColor !== undefined) setting.color = darkColor
    return setting
  })
  return mix(preset, darkSettings, darkDesign)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function parseText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  return text.length > 0 && text.length <= max && !hasControl(text) ? text : undefined
}

function parseDesign(value: unknown): Design | undefined {
  if (!isRecord(value)) return undefined
  const { icon, size, shape, gradient, from, to, angle, ink } = value
  const label = parseText(value.label, maxLabelLength)
  if (label === undefined || !isIcon(icon) || typeof gradient !== 'boolean') return undefined
  const validSize = mixerSizes.find(option => option === size)
  const validShape = mixerShapes.find(option => option === shape)
  if (!validSize || !validShape) return undefined
  if (!isHex(from) || !isHex(to) || !isHex(ink) || !isAngle(angle)) return undefined
  const design: Design = { label, icon, size: validSize, shape: validShape, gradient, from, to, angle, ink }
  if (value.states !== undefined) {
    const states = parseOverrides(value.states)
    if (!states) return
    if (Object.keys(states).length) design.states = states
  }
  if (value.dark === undefined) return design
  if (!isRecord(value.dark)) return undefined
  const dark = value.dark
  if (!isHex(dark.from) || !isHex(dark.to) || !isHex(dark.ink)) return undefined
  design.dark = { from: dark.from, to: dark.to, ink: dark.ink }
  return design
}

function parseSettings(value: unknown): Setting[] | undefined {
  if (!Array.isArray(value) || value.length !== effects.length) return undefined
  const settings: Setting[] = []
  for (const [index, effect] of effects.entries()) {
    const item: unknown = value[index]
    if (!isRecord(item) || item.id !== effect.id) return undefined
    const { enabled, reversed, duration, color, darkColor } = item
    if (typeof enabled !== 'boolean' || typeof reversed !== 'boolean') return undefined
    if (
      typeof duration !== 'number' ||
      !Number.isInteger(duration) ||
      duration < durationBounds.min ||
      duration > durationBounds.max ||
      duration % 10 !== 0
    )
      return undefined
    if (color !== undefined && !isHex(color)) return undefined
    if (darkColor !== undefined && !isHex(darkColor)) return undefined
    const setting: Setting = { id: effect.id, enabled, duration, reversed }
    if (color !== undefined) setting.color = color
    if (darkColor !== undefined) setting.darkColor = darkColor
    settings.push(setting)
  }
  return settings
}

// Saved mixes come from storage, so anything malformed is dropped instead of trusted.
export function parseSavedMixes(raw: string): SavedMix[] {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const mixes: SavedMix[] = []
  for (const item of data) {
    if (mixes.length === maxSavedMixes) break
    if (!isRecord(item)) continue
    const name = parseText(item.name, maxNameLength)
    const { base } = item
    if (name === undefined || typeof base !== 'number' || !Number.isInteger(base) || base < 0 || base >= presets.length)
      continue
    const design = parseDesign(item.design)
    const settings = parseSettings(item.settings)
    if (!design || !settings) continue
    const saved: SavedMix = { name, base, design, settings }
    // Invalid metadata is dropped on its own so a damaged flag never costs the whole preset.
    if (item.favorite === true) saved.favorite = true
    const collection = parseText(item.collection, maxCollectionLength)
    if (collection !== undefined) saved.collection = collection
    mixes.push(saved)
  }
  return mixes
}
