export const states = ['default', 'hover', 'pressed', 'focus', 'disabled'] as const
export const modes = ['light', 'dark'] as const
export const fields = ['from', 'to', 'ink', 'border'] as const
export type Mode = (typeof modes)[number]
export type State = (typeof states)[number]
export type Palette = Record<(typeof fields)[number], string>
export type Overrides = Partial<Record<State, Partial<Record<Mode, Palette>>>>
export const metrics = [
  { key: 'radius', label: 'Radius', min: 0, max: 50, value: 12, unit: 'px' },
  { key: 'padding', label: 'Side padding', min: 4, max: 36, value: 16, unit: 'px' },
  { key: 'gap', label: 'Icon gap', min: 0, max: 20, value: 8, unit: 'px' },
  { key: 'shadow', label: 'Shadow', min: 0, max: 24, value: 6, unit: 'px' },
  { key: 'tempo', label: 'Duration', min: 25, max: 200, value: 100, unit: '%' }
] as const
export type Metric = (typeof metrics)[number]['key']
export type Tokens = Partial<Record<Metric, number>> & { states?: Overrides }

const record = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
export function parseOverrides(data: unknown): Overrides | undefined {
  if (!record(data)) return
  const result: Overrides = {}
  for (const state of states) {
    const entry = data[state]
    if (entry === undefined) continue
    if (!record(entry)) return
    for (const mode of modes) {
      const colors = entry[mode]
      if (colors === undefined) continue
      if (!record(colors)) return
      const palette: Palette = { from: '', to: '', ink: '', border: '' }
      for (const field of fields) {
        const hex = colors[field]
        if (typeof hex !== 'string' || !/^#[a-f0-9]{6}$/iu.test(hex)) return
        palette[field] = hex
      }
      result[state] = { ...result[state], [mode]: palette }
    }
  }
  return result
}
export function parseTokens(data: unknown): Tokens {
  const result: Tokens = {}
  if (!record(data)) return result
  for (const { key, min, max } of metrics) {
    const value = data[key]
    if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max) result[key] = value
  }
  const colors = parseOverrides(data.states)
  if (colors && Object.keys(colors).length) result.states = colors
  return result
}

const metricProperties = {
  radius: '--mix-global-radius',
  padding: '--mix-global-padding',
  gap: '--mix-global-gap',
  shadow: '--mix-global-shadow',
  tempo: '--mix-global-tempo'
} as const satisfies { [Key in Metric]: `--mix-global-${Key}` }

export function tokenDeclarations(tokens: Tokens) {
  return metrics.flatMap(({ key }) => {
    const n = tokens[key]
    if (n === undefined) return []
    return [`${metricProperties[key]}: ${key === 'tempo' ? n / 100 : `${n}px`}`]
  })
}

const disabled = ':is(:disabled, [disabled], [aria-disabled="true"])'
const triggers = { default: '', hover: ':hover', focus: ':focus-visible', pressed: ':active', disabled }
interface RuleParts {
  variables: string[]
  light: string[]
  dark: string[]
  rules: string[]
}

export function customize(
  parts: RuleParts,
  name: string,
  angle: number,
  local: Overrides = {},
  tokens: Tokens = {},
  preview = false
) {
  const { rules } = parts
  if (tokens.radius !== undefined) rules.push(`border-radius: var(${metricProperties.radius})`)
  if (tokens.padding !== undefined) rules.push(`padding-inline: var(${metricProperties.padding})`)
  if (tokens.gap !== undefined) rules.push(`gap: var(${metricProperties.gap})`)
  if (tokens.shadow !== undefined)
    rules.push(
      `box-shadow: 0 calc(var(${metricProperties.shadow}) / 3) var(${metricProperties.shadow}) rgb(0 0 0 / 22%)`
    )
  if (tokens.tempo !== undefined) {
    for (const [i, rule] of parts.variables.entries()) {
      if (rule.startsWith('--ui-') && rule.includes('-duration: ')) {
        const [property, value] = rule.split(': ')
        parts.variables[i] = `${property}: calc(${value} * var(${metricProperties.tempo}))`
      }
    }
    for (const [i, rule] of rules.entries()) {
      if (rule.includes('-duration: ')) {
        const [property, value] = rule.split(': ')
        rules[i] = `${property}: calc(${value} * var(${metricProperties.tempo}))`
      }
    }
  }
  const blocks: string[] = []
  const base = (prop: string) =>
    rules.findLast(r => r.startsWith(`${prop}: `))?.slice(prop.length + 2) ?? 'revert-layer'
  for (const state of ['default', 'hover', 'focus', 'pressed', 'disabled'] as const) {
    const shared = tokens.states?.[state]
    if (!shared && !local[state]) continue
    const prefix = `--mix-${name}-${state}`
    const entries: string[] = []
    for (const mode of modes) {
      const palette = local[state]?.[mode]
      const resolved = palette ?? shared?.[mode]
      const source = palette ? prefix : `--mix-global-${state}`
      const key = `${source}-${mode}`
      if (resolved) for (const field of fields) parts.variables.push(`${key}-${field}: ${resolved[field]}`)
      for (const [prop, value] of [
        ['background', `linear-gradient(${angle}deg, var(${key}-from), var(${key}-to))`],
        ['color', `var(${key}-ink)`],
        ['border-color', `var(${key}-border)`]
      ] as const) {
        const token = `${prefix}-${prop}`
        parts[mode].push(`${token}: ${resolved ? value : 'initial'}`)
        if (mode === 'light') {
          const fallback = state === 'disabled' ? 'revert-layer' : base(prop)
          const declaration = `${prop}: var(${token}, ${fallback})`
          const destination = state === 'default' ? rules : entries
          destination.push(declaration)
          // A rolled label remains visible after the transition. Keep its ink in sync with an explicit state.
          if (prop === 'color') destination.push(`--ui-text-roll-color: var(${token}, ${base('--ui-text-roll-color')})`)
          if (state === 'focus' && prop === 'border-color')
            entries.push(`outline-color: var(${token}, hsl(var(--brand)))`)
        }
      }
    }
    if (state === 'default') continue
    const pseudo = triggers[state]
    const trigger =
      preview && state !== 'disabled' ? `:is([data-state="${state}"], [data-state="default"]${pseudo})` : pseudo
    const enabled = state === 'disabled' ? '' : `:not(${disabled})`
    blocks.push(`.${name}${trigger}${enabled} {\n  ${entries.join(';\n  ')};\n}`)
  }
  return blocks.join('\n\n')
}
