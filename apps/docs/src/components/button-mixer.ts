export const effects = [
  { id: 'orbit', label: 'Border', directions: ['Clockwise', 'Reverse'], duration: 1250, color: '#19bfe9' },
  { id: 'shine', label: 'Shine', directions: ['Right', 'Left'], duration: 850, color: '#ffffff' },
  { id: 'roll', label: 'Rolling text', directions: ['Up', 'Down'], duration: 480, color: '#ffffff' },
  { id: 'launch', label: 'Moving icon', directions: ['Right', 'Left'], duration: 620, color: '#ffffff' }
] as const

export const presets = [
  {
    label: 'Start building',
    icon: 'arrow-right',
    variant: 'default',
    pill: true,
    success: false,
    enabled: ['orbit', 'shine', 'roll', 'launch']
  },
  { label: 'Remix', icon: 'sparkles', variant: 'soft', pill: false, success: false, enabled: ['orbit', 'roll'] },
  { label: 'Publish', icon: 'send', variant: 'default', pill: false, success: true, enabled: ['shine', 'launch'] },
  {
    label: 'Discover',
    icon: 'arrow-up-right',
    variant: 'wave',
    pill: true,
    success: false,
    enabled: ['shine', 'roll', 'launch']
  }
] as const

type Effect = (typeof effects)[number]['id']
type Preset = (typeof presets)[number]
export interface Setting {
  id: Effect
  enabled: boolean
  duration: number
  reversed: boolean
  color?: string
}

export function initialSettings(preset: Preset): Setting[] {
  return effects.map(({ id, duration }) => ({
    id,
    duration,
    enabled: preset.enabled.some(key => key === id),
    reversed: false
  }))
}

export function mix(preset: Preset, settings: Setting[]) {
  const declarations: string[] = []
  const props = ['size="lg"']
  if (preset.pill) props.push('shape="pill"')
  if (preset.success) props.push('tone="success"')
  if (preset.variant !== 'default') props.push(`variant="${preset.variant}"`)
  let label: string = preset.label
  for (const { id, enabled, duration, reversed, color } of settings) {
    if (!enabled) continue
    const prefix = id === 'roll' ? '--ui-text-roll' : `--ui-button-${id}`
    if (id === 'roll') label = `<TextRoll mode="chars" text="${preset.label}" />`
    else props.push(id)
    declarations.push(`${prefix}-duration: ${duration}ms`)
    if (reversed) declarations.push(id === 'roll' ? '--ui-text-roll-distance: -1.25em' : `${prefix}-direction: reverse`)
    if (color)
      declarations.push(`${prefix}-color: ${id === 'shine' ? `color-mix(in srgb, ${color} 45%, transparent)` : color}`)
  }
  const styleAttribute = declarations.length ? `\n  style="\n    ${declarations.join(';\n    ')};\n  "` : ''
  return {
    style: declarations.join('; '),
    code: `<Button ${props.join(' ')}${styleAttribute}>\n  ${label}\n  <Icon name="${preset.icon}" decorative />\n</Button>`
  }
}
