/**
 * Code export for the playground scene studio.
 *
 * `exportScene` reads the studio's URL parameters and writes one copyable file that composes the
 * scene for a framework: the card, its title, every visible layer in on-screen order (duplicates
 * included), the theme and, where the platform has a matching API, the backdrop and motion.
 *
 * The six built-in layers are written here from the public APIs the docs examples use. Inserted
 * catalog components reuse their real documentation examples, passed in as `sources`; this module
 * stays free of server-only imports so the studio can load it on demand in the browser. Anything a
 * platform can't express is listed in the file header instead of being approximated.
 */
import {
  type BuiltinLayer,
  builtinLayers,
  type GlobalMotion,
  insertKey,
  isBuiltinLayer,
  type LayerState,
  layerNames,
  type PlaybackEntry,
  playbackPlan,
  readDelay,
  readDuration,
  readEasing,
  readLayers,
  readTrigger
} from './scene-layers'
import { animations, effects, scenes } from './scene-options'

export const exportFrameworks = [
  { id: 'astro', label: 'Astro' },
  { id: 'react', label: 'React' },
  { id: 'elements', label: 'Elements' },
  { id: 'dioxus', label: 'Dioxus' },
  { id: 'react-native', label: 'React Native' },
  { id: 'swiftui', label: 'SwiftUI' },
  { id: 'compose', label: 'Compose' },
  { id: 'arkui', label: 'ArkUI' },
  { id: 'gpui', label: 'GPUI' }
] as const satisfies readonly { id: string; label: string }[]

export type SceneFrameworkId = (typeof exportFrameworks)[number]['id']

/** The copyable docs examples of one component, keyed by framework. */
export interface SceneExportSource {
  /** Component name, such as `Button`. */
  name: string
  snippets: Partial<Record<SceneFrameworkId, string>>
}

/** Docs examples keyed by component slug, such as `button`. */
export type SceneExportSources = Readonly<Record<string, SceneExportSource>>

const docsOrigin = 'https://lumen.santi020k.com'
const maxSnippetLength = 40_000
const maxNameLength = 64

/** Labels used by the component pages (`buildSnippets` and `playgroundTargets`). */
const sourceLabels: Readonly<Record<string, SceneFrameworkId>> = {
  ArkUI: 'arkui',
  Astro: 'astro',
  Compose: 'compose',
  Dioxus: 'dioxus',
  Elements: 'elements',
  GPUI: 'gpui',
  React: 'react',
  'React Native': 'react-native',
  SwiftUI: 'swiftui'
}

/** Turn a component page's examples into a source. The first example per framework wins. */
export const toSceneExportSource = (
  name: string,
  examples: readonly { code: string; label: string }[]
): SceneExportSource => {
  const snippets: Partial<Record<SceneFrameworkId, string>> = {}

  for (const example of examples) {
    const id = sourceLabels[example.label]

    if (id && snippets[id] === undefined && typeof example.code === 'string') snippets[id] = example.code
  }

  return { name, snippets }
}

// Text helpers. Every value from the URL or from a source passes through one of these before it
// reaches generated code.

const isLower = (code: number): boolean => code >= 97 && code <= 122
const isUpper = (code: number): boolean => code >= 65 && code <= 90
const isDigit = (code: number): boolean => code >= 48 && code <= 57

/** Lowercase words joined by single hyphens, checked with a linear scan. */
const isToken = (value: string): boolean => {
  if (value.length === 0 || value.length > maxNameLength) return false

  let previousHyphen = true

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (code === 45) {
      if (previousHyphen) return false

      previousHyphen = true
    } else if (isLower(code) || isDigit(code)) {
      previousHyphen = false
    } else {
      return false
    }
  }

  return !previousHyphen
}

/** A PascalCase identifier such as `DatePicker`. */
const isComponentName = (value: string): boolean => {
  if (value.length === 0 || value.length > maxNameLength || !isUpper(value.charCodeAt(0))) return false

  for (let index = 1; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (!isUpper(code) && !isLower(code) && !isDigit(code)) return false
  }

  return true
}

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)

/** `date-picker` to `DatePicker`, `flower-2` to `Flower2`. */
const pascalCase = (slug: string): string => slug.split('-').map(capitalize).join('')

/** `flower-2` to `flower2`, `arrow-right` to `arrowRight`. */
const camelCase = (slug: string): string => {
  const pascal = pascalCase(slug)

  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

const isControl = (code: number): boolean => code < 32 || code === 127

/** One line of plain text without control characters. */
const singleLine = (value: string): string => {
  let output = ''

  for (const character of value) output += isControl(character.charCodeAt(0)) ? ' ' : character

  return output.trim()
}

/**
 * Text safe inside `/* *\/`, `//` and `<!-- -->` comments, including comments that end up inside
 * an inline `<script>`: angle brackets become angle quotation marks.
 */
const commentText = (value: string): string => {
  let output = ''

  for (const character of singleLine(value)) {
    const previous = output.at(-1)

    // Break `*/`, `--` and `-->` apart so the text can't close or invalidate the comment.
    if ((character === '/' && previous === '*') || (character === '-' && previous === '-')) output += ' '

    if (character === '<') output += '‹'
    else if (character === '>') output += '›'
    else output += character
  }

  return output
}

const escapeHtml = (value: string): string => {
  let output = ''

  for (const character of value) {
    if (character === '&') output += '&amp;'
    else if (character === '<') output += '&lt;'
    else if (character === '>') output += '&gt;'
    else if (character === '"') output += '&quot;'
    else if (character === "'") output += '&#39;'
    else output += character
  }

  return output
}

/** A JavaScript string literal that can't end a surrounding `<script>` or `<style>` block. */
const jsString = (value: string): string =>
  JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029')

const hex = (code: number): string => code.toString(16).toUpperCase()

interface QuoteRules {
  /** Characters that need a backslash, besides the backslash itself. */
  escaped: string
  /** Escape for other control characters. */
  control: (code: number) => string
  quote: string
  /** Extra replacements, such as doubled braces in Dioxus `rsx!` strings. */
  extra?: Readonly<Record<string, string>>
}

const quoted = (value: string, rules: QuoteRules): string => {
  let output = rules.quote

  for (const character of value) {
    const code = character.charCodeAt(0)
    const extra = rules.extra?.[character]

    if (extra !== undefined) output += extra
    else if (character === '\\' || rules.escaped.includes(character)) output += `\\${character}`
    else if (character === '\n') output += String.raw`\n`
    else if (character === '\r') output += String.raw`\r`
    else if (character === '\t') output += String.raw`\t`
    else if (isControl(code)) output += rules.control(code)
    else output += character
  }

  return output + rules.quote
}

const rustString = (value: string): string =>
  quoted(value, { control: code => `\\u{${hex(code)}}`, escaped: '"', quote: '"' })

/** `rsx!` text interpolates `{name}`, so literal braces are doubled. */
const rsxString = (value: string): string =>
  quoted(value, { control: code => `\\u{${hex(code)}}`, escaped: '"', extra: { '{': '{{', '}': '}}' }, quote: '"' })

const swiftString = (value: string): string =>
  quoted(value, { control: code => `\\u{${hex(code)}}`, escaped: '"', quote: '"' })

const kotlinString = (value: string): string =>
  quoted(value, {
    control: code => `\\u${hex(code).padStart(4, '0')}`,
    escaped: '"$',
    quote: '"'
  })

/** A single-quoted JavaScript, TypeScript or ArkTS string literal. */
const singleQuoted = (value: string): string =>
  quoted(value, { control: code => `\\u${hex(code).padStart(4, '0')}`, escaped: "'", quote: "'" })

const normalizeNewlines = (value: string): string => value.replaceAll('\r\n', '\n').replaceAll('\r', '\n')

const trimBlankLines = (lines: readonly string[]): string[] => {
  let start = 0
  let end = lines.length

  while (start < end && (lines[start] ?? '').trim() === '') start += 1

  while (end > start && (lines[end - 1] ?? '').trim() === '') end -= 1

  return lines.slice(start, end)
}

const indent = (text: string, spaces: number): string => {
  const pad = ' '.repeat(spaces)

  return text
    .split('\n')
    .map(line => (line.trim() ? pad + line : ''))
    .join('\n')
}

/** Remove the common leading indentation so a block can be re-indented. */
const dedent = (text: string): string => {
  const lines = text.split('\n')
  let common = Number.POSITIVE_INFINITY

  for (const line of lines) {
    if (!line.trim()) continue

    let count = 0

    while (line[count] === ' ') count += 1

    common = Math.min(common, count)
  }

  if (!Number.isFinite(common) || common === 0) return text

  return lines.map(line => line.slice(Math.min(common, line.length))).join('\n')
}

const readIdentifier = (line: string, start: number): string => {
  let end = start

  while (end < line.length) {
    const code = line.charCodeAt(end)

    if (!isUpper(code) && !isLower(code) && !isDigit(code) && code !== 95 && code !== 36) break

    end += 1
  }

  return line.slice(start, end)
}

// Scene model.

type Mode = 'dark' | 'light'
type Layout = 'grid' | 'row' | 'stack'
type Spacing = 'auto' | 'tight' | 'wide'
type Scene = (typeof scenes)[number]

interface SceneInsert {
  /** Identifier used for the example's local component, such as `DatePicker`. */
  ident: string
  key: string
  label: string
  /** Index among the inserts with the same slug, starting at 1. */
  repeat: number
  slug: string
  source: SceneExportSource | undefined
}

type SceneItem = { key: BuiltinLayer; type: 'layer' } | { insert: SceneInsert; type: 'insert' } | { type: 'title' }

interface SceneModel {
  dots: boolean
  effect: string
  effectLabel: string
  entries: ReadonlyMap<string, PlaybackEntry>
  family: string
  global: GlobalMotion
  glass: boolean
  intensity: number
  items: SceneItem[]
  layerEffects: string[]
  layout: Layout
  mode: Mode
  ribbons: boolean
  scene: Scene
  spacing: Spacing
  title: string
  whole: boolean
}

const familyLabels: Readonly<Record<string, string>> = {
  aura: 'Aura',
  classic: 'Lumen Classic',
  dots: 'Dots',
  glass: 'Glass',
  harbor: 'Harbor',
  lumen: 'Lumen',
  luminous: 'Luminous',
  mono: 'Mono',
  paper: 'Paper',
  santi020k: 'Santi020k',
  'santi020k-mono': 'Santi020k Mono',
  signal: 'Signal',
  studio: 'Studio',
  voltage: 'Voltage'
}

/** Themes every adapter ships as a named theme or preset with its own stylesheet. */
const namedThemes: readonly string[] = [
  'aura',
  'classic',
  'dots',
  'luminous',
  'mono',
  'paper',
  'signal',
  'studio',
  'voltage'
]

const isNamedTheme = (family: string): boolean => namedThemes.includes(family)

const readToggle = (params: URLSearchParams, key: string): boolean =>
  params.has(key) ? params.get(key) === 'true' : true

const readIntensity = (value: string | null): number => {
  if (value === null || value === '' || value.length > 6) return 90

  const number = Number(value)

  return Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 90
}

const readModel = (params: URLSearchParams, sources: SceneExportSources | undefined): SceneModel => {
  const scene = scenes.find(item => item.id === params.get('scene')) ?? scenes[0]
  const themeParam = params.get('theme') ?? scene.theme
  const family = familyLabels[themeParam] === undefined ? 'lumen' : themeParam
  const effect = effects.find(([id]) => id === params.get('effect'))?.[0] ?? scene.effect
  const global: GlobalMotion = {
    animation: animations.find(([id]) => id === params.get('motion'))?.[0] ?? scene.animation,
    delay: readDelay(params.get('delay')),
    duration: readDuration(params.get('ms'), 700),
    easing: readEasing(params.get('easing')),
    loop: params.get('loop') === 'true',
    stagger: params.has('stagger') ? params.get('stagger') === 'true' : true,
    trigger: readTrigger(params.get('trigger'))
  }
  const state: LayerState = readLayers(params, isToken)
  const shown = params.get('layers')?.split(',')
  const builtinVisible = (key: BuiltinLayer) => (shown ? shown.includes(key) : scene.layers.some(id => id === key))
  const isVisible = (key: string) => (isBuiltinLayer(key) ? builtinVisible(key) : !state.hidden.includes(key))
  const visible = state.order.filter(isVisible)
  const sourceOf = (slug: string) => (Object.hasOwn(sources ?? {}, slug) ? sources?.[slug] : undefined)
  const nameOf = (slug: string) => {
    const name = sourceOf(slug)?.name

    return name && isComponentName(name) ? name : pascalCase(slug)
  }
  const labels = layerNames(state.inserts, nameOf)
  const repeats = new Map<string, number>()
  const inserts = new Map<string, SceneInsert>()

  state.inserts.forEach((slug, index) => {
    const repeat = (repeats.get(slug) ?? 0) + 1

    repeats.set(slug, repeat)

    const key = insertKey(index)

    inserts.set(key, { ident: nameOf(slug), key, label: labels[index] ?? slug, repeat, slug, source: sourceOf(slug) })
  })

  const items: SceneItem[] = []

  for (const key of visible) {
    if (isBuiltinLayer(key)) items.push({ key, type: 'layer' })
    else {
      const insert = inserts.get(key)

      if (insert) items.push({ insert, type: 'insert' })
    }
  }

  // The title follows the first two layers, as in the studio card.
  items.splice(state.order.slice(0, 2).filter(isVisible).length, 0, { type: 'title' })

  const plan = playbackPlan(state, visible, global)
  const layout = params.get('layout')
  const spacing = params.get('spacing')
  const title = singleLine(params.get('title')?.slice(0, 45) ?? '') || scene.title

  return {
    dots: readToggle(params, 'Dots'),
    effect,
    effectLabel: effects.find(([id]) => id === effect)?.[1] ?? effect,
    entries: new Map(plan.entries.map(entry => [entry.key, entry])),
    family,
    global,
    glass: readToggle(params, 'Glass'),
    intensity: readIntensity(params.get('intensity')),
    items,
    layerEffects: visible.filter(key => (state.effects[key]?.length ?? 0) > 0),
    layout: layout === 'row' || layout === 'grid' ? layout : 'stack',
    mode: (params.get('mode') ?? scene.mode) === 'light' ? 'light' : 'dark',
    ribbons: readToggle(params, 'Ribbons'),
    scene,
    spacing: spacing === 'tight' || spacing === 'wide' ? spacing : 'auto',
    title,
    whole: plan.whole
  }
}

const builtinLabels: Readonly<Record<BuiltinLayer, string>> = {
  action: 'Button',
  badge: 'Badge',
  icon: 'Icon',
  input: 'Text field',
  progress: 'Progress',
  rating: 'Rating'
}

const insertsOf = (model: SceneModel): SceneInsert[] =>
  model.items.flatMap(item => (item.type === 'insert' ? [item.insert] : []))

const layerVisible = (model: SceneModel, key: BuiltinLayer): boolean =>
  model.items.some(item => item.type === 'layer' && item.key === key)

/** One entry per slug, in first-appearance order. */
const uniqueInserts = (model: SceneModel): SceneInsert[] => {
  const seen = new Set<string>()

  return insertsOf(model).filter(insert => {
    if (seen.has(insert.slug)) return false

    seen.add(insert.slug)

    return true
  })
}

const docsLink = (slug: string): string => `${docsOrigin}/docs/components/${slug}`

const frameworkLabel = (framework: SceneFrameworkId): string =>
  exportFrameworks.find(item => item.id === framework)?.label ?? framework

/** The example for an insert, or a reason it can't be composed. */
const snippetOf = (insert: SceneInsert, framework: SceneFrameworkId): { code: string } | { missing: string } => {
  if (!insert.source) return { missing: `${insert.label}: example not loaded. Copy it from ${docsLink(insert.slug)}` }

  const code = insert.source.snippets[framework]

  if (typeof code !== 'string' || code.trim() === '')
    return { missing: `${insert.label}: Lumen has no ${frameworkLabel(framework)} implementation documented` }

  if (code.length > maxSnippetLength)
    return { missing: `${insert.label}: example too long to compose. Copy it from ${docsLink(insert.slug)}` }

  return { code: normalizeNewlines(code) }
}

/** Header lines shared by every framework. */
const headerLines = (model: SceneModel, framework: SceneFrameworkId, notes: readonly string[]): string[] => {
  const animation = animations.find(([id]) => id === model.global.animation)?.[1] ?? model.global.animation
  const motion = `${animation}, ${model.global.duration} ms${model.global.stagger ? ', staggered' : ''}`
  const unique = [...new Set(notes.map(commentText))]

  return [
    `${commentText(model.title)}: scene composed in the Lumen playground for ${frameworkLabel(framework)}.`,
    `Theme: ${familyLabels[model.family] ?? model.family} ${model.mode}. Backdrop: ${model.effectLabel}. Motion: ${motion}.`,
    ...(unique.length ? ['Not exported:', ...unique.map(note => `- ${note}`)] : [])
  ]
}

const blockComment = (lines: readonly string[]): string =>
  ['/**', ...lines.map(line => (line ? ` * ${line}` : ' *')), ' */'].join('\n')

const lineComment = (lines: readonly string[]): string => lines.map(line => `// ${line}`).join('\n')

const htmlComment = (lines: readonly string[]): string => ['<!--', ...lines.map(line => `  ${line}`), '-->'].join('\n')

/** Notes every export shares: studio-only art and per-layer effects. */
const commonNotes = (model: SceneModel): string[] => {
  const notes: string[] = []

  if (model.ribbons) notes.push('Ribbons are playground artwork, not a Lumen component')

  if (model.layerEffects.length) notes.push('Per-layer glass, glow, shadow and lift are playground styles')

  return notes
}

const themeNotes = (
  model: SceneModel,
  supported: (family: string) => boolean,
  framework: SceneFrameworkId
): string[] => {
  if (model.family === 'harbor')
    return ['Harbor is a docs example palette. Generate your own with createLumenPalette; the default theme is used']

  if (model.family === 'lumen' || supported(model.family)) return []

  return [
    `${familyLabels[model.family] ?? model.family} has no ${frameworkLabel(framework)} theme; the default theme is used`
  ]
}

const repeatedIdNote = (insert: SceneInsert, code: string): string | undefined =>
  code.includes('id="') || code.includes("id='") || code.includes('id: "') || code.includes('id={')
    ? `${insert.ident} appears more than once and its example sets ids. Give each copy unique ids`
    : undefined

// Web motion: CSS keyframes and one class per animated entry, matching the studio's Web Animations.

const keyframeRules: Readonly<Record<string, string>> = {
  fade: 'from { opacity: 0 } to { opacity: 1 }',
  flip: 'from { opacity: 0; transform: perspective(700px) rotateX(-75deg) } to { opacity: 1; transform: perspective(700px) rotateX(0) }',
  rise: 'from { opacity: 0; transform: translateY(38px) } to { opacity: 1; transform: translateY(0) }',
  spin: 'from { opacity: 0; transform: rotate(-18deg) scale(.65) } to { opacity: 1; transform: rotate(0) scale(1) }',
  spring:
    '0% { opacity: 0; transform: scale(.55) } 62% { opacity: 1; transform: scale(1.08) } 84% { transform: scale(.97) } 100% { transform: scale(1) }',
  zoom: 'from { opacity: 0; filter: blur(10px); transform: scale(1.35) } to { opacity: 1; filter: blur(0); transform: scale(1) }'
}

interface WebMotion {
  classOf: (key: string) => string | undefined
  css: string
  notes: string[]
}

const webMotion = (model: SceneModel): WebMotion => {
  const classes = new Map<string, string>()
  const rules: string[] = []
  const used = new Set<string>()
  const notes: string[] = []

  for (const entry of model.entries.values()) {
    if (entry.trigger === 'click' || entry.trigger === 'visibility') {
      notes.push('Click and scroll-into-view triggers need a script; those layers are exported without motion')
      continue
    }

    const name = `scene-motion-${classes.size}`
    const animation = keyframeRules[entry.animation] ? entry.animation : 'rise'
    const declaration = `animation: scene-${animation} ${entry.duration}ms ${entry.easing} ${entry.delay}ms both${entry.loop ? ' infinite' : ''};`

    classes.set(entry.key, name)
    used.add(animation)

    if (entry.trigger === 'hover') {
      const selector =
        entry.scope === 'layer'
          ? `.lumen-scene .${name}:hover, .lumen-scene .${name}:focus-within`
          : `.lumen-scene:hover .${name}, .lumen-scene:focus-within .${name}`

      rules.push(`  ${selector} { ${declaration} }`)
    } else {
      rules.push(`  .lumen-scene .${name} { ${declaration} }`)
    }

    if (entry.loop) notes.push('Looping layers repeat on their own CSS cycle instead of the studio’s shared restart')
  }

  const frames = [...used].map(id => `  @keyframes scene-${id} { ${keyframeRules[id] ?? ''} }`)
  const css = rules.length
    ? [
        '/* Motion runs only when people have not asked for reduced motion. */',
        '@media (prefers-reduced-motion: no-preference) {',
        ...frames,
        ...rules,
        '}'
      ].join('\n')
    : ''

  return { classOf: key => classes.get(key), css, notes }
}

/** The entry key that animates an item: the whole card, the title, or a layer. */
const motionKey = (item: SceneItem): string => {
  if (item.type === 'title') return 'title'

  return item.type === 'layer' ? item.key : item.insert.key
}

// JavaScript module parsing for React, React Native and Astro front matter.

interface ImportDecl {
  defaultName?: string
  module: string
  named: string[]
  namespace?: string
  sideEffect: boolean
  typeOnly: boolean
}

const parseImport = (text: string): ImportDecl | undefined => {
  let rest = text.replaceAll('\n', ' ').trim()

  if (!rest.startsWith('import')) return

  rest = rest.slice(6).trim()

  if (rest.endsWith(';')) rest = rest.slice(0, -1).trim()

  const quote = rest.at(-1)

  if ((quote !== "'" && quote !== '"') || rest.length < 2) return

  const open = rest.lastIndexOf(quote, rest.length - 2)

  if (open < 0) return

  const module = rest.slice(open + 1, -1)
  const head = rest.slice(0, open).trim()

  if (!head) return { module, named: [], sideEffect: true, typeOnly: false }

  if (!head.endsWith('from')) return

  let clause = head.slice(0, -4).trim()
  let typeOnly = false

  if (clause.startsWith('type ')) {
    typeOnly = true
    clause = clause.slice(5).trim()
  }

  const named: string[] = []
  let lead = clause
  const brace = clause.indexOf('{')

  if (brace >= 0) {
    const close = clause.indexOf('}', brace)

    if (close < 0) return

    for (const part of clause.slice(brace + 1, close).split(',')) {
      const name = part.trim()

      if (name) named.push(name)
    }

    lead = clause.slice(0, brace).trim()

    if (lead.endsWith(',')) lead = lead.slice(0, -1).trim()
  }

  const decl: ImportDecl = { module, named, sideEffect: false, typeOnly }

  if (lead.startsWith('* as ')) decl.namespace = lead.slice(5).trim()
  else if (lead) decl.defaultName = lead

  return decl
}

const importComplete = (text: string): boolean => {
  const trimmed = text.trimEnd()
  const end = trimmed.endsWith(';') ? trimmed.slice(0, -1) : trimmed
  const last = end.at(-1)

  return last === "'" || last === '"'
}

const sortKey = (name: string): string => (name.startsWith('type ') ? name.slice(5) : name).toLowerCase()

/** Imports merged by module, so composed examples share one import per package. */
class ImportSet {
  private readonly entries = new Map<
    string,
    { defaults: Set<string>; module: string; named: Set<string>; namespaces: Set<string>; typeOnly: boolean }
  >()

  private readonly raw: string[] = []
  private readonly sideEffects: string[] = []

  add(decl: ImportDecl): void {
    if (decl.sideEffect) {
      if (!this.sideEffects.includes(decl.module)) this.sideEffects.push(decl.module)

      return
    }

    const key = `${decl.typeOnly ? 'type ' : ''}${decl.module}`
    const entry = this.entries.get(key) ?? {
      defaults: new Set<string>(),
      module: decl.module,
      named: new Set<string>(),
      namespaces: new Set<string>(),
      typeOnly: decl.typeOnly
    }

    if (decl.defaultName) entry.defaults.add(decl.defaultName)

    if (decl.namespace) entry.namespaces.add(decl.namespace)

    for (const name of decl.named) entry.named.add(name)

    this.entries.set(key, entry)
  }

  addNamed(module: string, names: readonly string[]): void {
    this.add({ module, named: [...names], sideEffect: false, typeOnly: false })
  }

  addText(text: string): void {
    const decl = parseImport(text)

    if (decl) this.add(decl)
    else if (!this.raw.includes(text.trim())) this.raw.push(text.trim())
  }

  render(quote: (value: string) => string): string[] {
    const lines = this.sideEffects.map(module => `import ${quote(module)}`)

    for (const entry of this.entries.values()) {
      const from = quote(entry.module)
      const prefix = entry.typeOnly ? 'import type ' : 'import '

      for (const namespace of entry.namespaces) lines.push(`${prefix}* as ${namespace} from ${from}`)

      const defaults = [...entry.defaults]
      const named = [...entry.named].sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
      const braces = named.length ? `{ ${named.join(', ')} }` : ''
      const first = defaults.shift()

      if (first || braces) lines.push(`${prefix}${[first, braces].filter(Boolean).join(', ')} from ${from}`)

      for (const name of defaults) lines.push(`${prefix}${name} from ${from}`)
    }

    return [...lines, ...this.raw]
  }
}

interface JsModule {
  body: string
  directives: string[]
  imports: string[]
}

const parseJsModule = (code: string): JsModule => {
  const lines = normalizeNewlines(code).split('\n')
  const body: string[] = []
  const imports: string[] = []
  const directives: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    const trimmed = line.trim()
    const directive = trimmed.endsWith(';') ? trimmed.slice(0, -1) : trimmed

    if (body.every(item => !item.trim()) && (directive === "'use client'" || directive === '"use client"')) {
      directives.push('use client')
      continue
    }

    if (line.startsWith('import ') || line.startsWith('import{')) {
      const parts = [line]

      // A statement ends on the line that ends with its module specifier; check only that line.
      while (!importComplete(parts.at(-1) ?? '') && index + 1 < lines.length) {
        index += 1
        parts.push(lines[index] ?? '')
      }

      const text = parts.join('\n')

      imports.push(text)
      continue
    }

    body.push(line)
  }

  return { body: trimBlankLines(body).join('\n'), directives, imports }
}

const jsDeclarationPrefixes = [
  'export default function ',
  'export async function ',
  'export function ',
  'export const ',
  'async function ',
  'function ',
  'const '
]

const exportKeywords = ['async ', 'class ', 'const ', 'enum ', 'function ', 'interface ', 'let ', 'type ']

const stripExport = (line: string): string => {
  if (line.startsWith('export default ')) return line.slice(15)

  if (line.startsWith('export ') && exportKeywords.some(keyword => line.startsWith(keyword, 7))) return line.slice(7)

  return line
}

interface JsDeclaration {
  exported: boolean
  line: number
  name: string
  prefix: string
}

const jsDeclarations = (lines: readonly string[]): JsDeclaration[] => {
  const result: JsDeclaration[] = []

  lines.forEach((line, index) => {
    const prefix = jsDeclarationPrefixes.find(item => line.startsWith(item))

    if (!prefix) return

    const name = readIdentifier(line, prefix.length)

    if (name) result.push({ exported: prefix.startsWith('export'), line: index, name, prefix })
  })

  return result
}

/** Names declared at the top level, for collision checks. */
const topLevelNames = (lines: readonly string[]): string[] => {
  const names: string[] = []

  for (const raw of lines) {
    const line = stripExport(raw)

    for (const prefix of ['async function ', 'function ', 'const ', 'let ', 'type ', 'interface ', 'class ', 'enum ']) {
      if (!line.startsWith(prefix)) continue

      const name = readIdentifier(line, prefix.length)

      if (name) names.push(name)

      break
    }
  }

  return names
}

interface LocalComponent {
  code: string
  fragment: boolean
  names: string[]
  needsProps: boolean
}

/**
 * Turn an example module body into a local component named `target`. The example's `Example`
 * component, or its last exported component, is renamed; a bare JSX fragment is wrapped.
 */
const toLocalComponent = (body: string, target: string): LocalComponent | undefined => {
  const lines = body.split('\n')
  const declarations = jsDeclarations(lines)
  const main =
    declarations.find(item => item.name === 'Example') ??
    [...declarations].reverse().find(item => item.exported && isUpper(item.name.charCodeAt(0)))

  if (!main) {
    const trimmed = body.trim()

    if (!trimmed.startsWith('<') && !trimmed.startsWith('{')) return

    return {
      code: [
        `function ${target}() {`,
        '  // From the docs example. Declare the state and handlers it refers to.',
        '  return (',
        '    <>',
        indent(dedent(trimmed), 6),
        '    </>',
        '  )',
        '}'
      ].join('\n'),
      fragment: true,
      names: [target],
      needsProps: false
    }
  }

  const original = lines[main.line] ?? ''
  const after = original.slice(main.prefix.length + main.name.length)
  let keyword = 'const '

  if (main.prefix.includes('async')) keyword = 'async function '
  else if (main.prefix.includes('function')) keyword = 'function '

  let rest = after.trimStart()

  if (rest.startsWith('=')) rest = rest.slice(1).trimStart()

  if (rest.startsWith('async ')) rest = rest.slice(6).trimStart()

  const needsProps = rest.startsWith('(') && !rest.startsWith('()')

  lines[main.line] = `${keyword}${target}${after}`

  const code = lines.map(stripExport).join('\n')

  return { code, fragment: false, names: topLevelNames(code.split('\n')), needsProps }
}

// Layout values.

const webGap: Readonly<Record<Spacing, string>> = { auto: 'group', tight: 'related', wide: 'section' }
const nativeGap: Readonly<Record<Spacing, number>> = { auto: 16, tight: 8, wide: 24 }
const dioxusGap: Readonly<Record<Spacing, string>> = { auto: 'Group', tight: 'Related', wide: 'Section' }
const gridMinimum = '12rem'

// Web exports.

type WebFramework = 'astro' | 'elements' | 'react'

interface WebTheme {
  attributes: [string, string][]
  css: string | undefined
  notes: string[]
}

const webTheme = (model: SceneModel, framework: WebFramework): WebTheme => {
  const family = model.family
  const notes = themeNotes(model, id => id !== 'harbor', framework)
  const dataTheme = `${family.startsWith('santi020k') ? family : 'lumen'}-${model.mode}`
  const preset = isNamedTheme(family) || family === 'glass' ? family : undefined
  const attributes: [string, string][] = [['data-theme', dataTheme]]

  if (preset) attributes.push(['data-lumen-preset', preset])

  attributes.push(['data-lumen-scheme', model.mode])

  return { attributes, css: isNamedTheme(family) || family === 'santi020k' ? family : undefined, notes }
}

const intensityValue = (model: SceneModel): string => String(Math.round(model.intensity) / 100)

interface WebParts {
  /** Lumen components the built-in markup uses. */
  components: Set<string>
  notes: string[]
}

/** Built-in layer markup for Astro and React, which share JSX-like syntax. */
const inputLabel = (model: SceneModel) => (model.scene.id === 'login' ? 'Email address' : 'Sample note')
const inputPlaceholder = (model: SceneModel) => (model.scene.id === 'login' ? 'Email address' : 'Add a note…')

const jsxLayer = (key: BuiltinLayer, model: SceneModel, react: boolean): string => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `<Icon name="${scene.icon}" decorative size="xl" />`
    case 'badge':
      return `<Badge variant="secondary" dot>${escapeHtml(scene.caption)}</Badge>`
    case 'progress':
      return '<Progress aria-label="Completion" value={68} />'
    case 'rating':
      return `<Rating aria-label="Rate the experience" ${react ? 'defaultValue' : 'value'}={4} />`
    case 'input':
      return `<Input aria-label="${inputLabel(model)}" placeholder="${inputPlaceholder(model)}" ${react ? 'maxLength' : 'maxlength'}={80} />`
    case 'action':
      return `<Button liquid>${escapeHtml(scene.action)}<Icon name="arrow-right" decorative size="sm" /></Button>`
  }
}

const elementsLayer = (key: BuiltinLayer, model: SceneModel): string => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `<lumen-icon name="${scene.icon}" decorative size="xl"></lumen-icon>`
    case 'badge':
      return `<lumen-badge variant="secondary" dot>${escapeHtml(scene.caption)}</lumen-badge>`
    case 'progress':
      return '<lumen-progress aria-label="Completion" value="68"></lumen-progress>'
    case 'rating':
      return '<lumen-rating aria-label="Rate the experience" value="4"></lumen-rating>'
    case 'input':
      return `<lumen-input aria-label="${inputLabel(model)}" placeholder="${inputPlaceholder(model)}" maxlength="80"></lumen-input>`
    case 'action':
      return `<lumen-button liquid>${escapeHtml(scene.action)}<lumen-icon name="arrow-right" decorative size="sm"></lumen-icon></lumen-button>`
  }
}

const layerComponents: Readonly<Record<BuiltinLayer, readonly string[]>> = {
  action: ['Button', 'Icon'],
  badge: ['Badge'],
  icon: ['Icon'],
  input: ['Input'],
  progress: ['Progress'],
  rating: ['Rating']
}

const webParts = (model: SceneModel): WebParts => {
  const components = new Set<string>(['Card', 'CardTitle', 'VisualEffect', model.layout === 'grid' ? 'Grid' : 'Stack'])

  if (model.dots) components.add('DotField')

  for (const key of builtinLayers)
    if (layerVisible(model, key)) for (const name of layerComponents[key]) components.add(name)

  return { components, notes: [] }
}

const layoutOpen = (model: SceneModel, framework: WebFramework): string => {
  const gap = webGap[model.spacing]
  const tag = (name: string) => (framework === 'elements' ? `lumen-${name.toLowerCase()}` : name)

  if (model.layout === 'grid') {
    const minimum = framework === 'elements' ? `style="--ui-grid-min: ${gridMinimum}"` : `minItemWidth="${gridMinimum}"`

    return `<${tag('Grid')} columns="auto" gap="${gap}" ${minimum}>`
  }

  if (model.layout === 'row') return `<${tag('Stack')} direction="horizontal" gap="${gap}" align="center" wrap>`

  return `<${tag('Stack')} gap="${gap}">`
}

const layoutClose = (model: SceneModel, framework: WebFramework): string => {
  const name = model.layout === 'grid' ? 'Grid' : 'Stack'

  return framework === 'elements' ? `</lumen-${name.toLowerCase()}>` : `</${name}>`
}

/** Wrap an item in its motion class, when it has one. */
const withMotion = (markup: string, className: string | undefined, react: boolean): string =>
  className ? `<div ${react ? 'className' : 'class'}="${className}">\n${indent(markup, 2)}\n</div>` : markup

interface WebInsertResult {
  markup: string
}

const webScene = (
  model: SceneModel,
  framework: WebFramework,
  /** Extra markup placed last inside the scene section, such as React's motion `<style>`. */
  trailing: string | undefined,
  insertMarkup: (insert: SceneInsert) => WebInsertResult
): {
  markup: string
  notes: string[]
  css: string
} => {
  const react = framework === 'react'
  const motion = webMotion(model)
  const theme = webTheme(model, framework)
  const classOf = (item: SceneItem) => (model.whole ? undefined : motion.classOf(motionKey(item)))
  const children = model.items.map(item => {
    let markup: string

    if (item.type === 'title') {
      if (framework === 'elements') markup = `<lumen-card-title>${escapeHtml(model.title)}</lumen-card-title>`
      else markup = `<CardTitle>{${jsString(model.title)}}</CardTitle>`
    } else if (item.type === 'layer') {
      markup = framework === 'elements' ? elementsLayer(item.key, model) : jsxLayer(item.key, model, react)
    } else {
      markup = insertMarkup(item.insert).markup
    }

    return withMotion(markup, classOf(item), react)
  })
  const cardClass = model.whole ? motion.classOf('card') : undefined
  const glass = model.glass ? ' glass' : ''
  const cardOpen = framework === 'elements' ? `<lumen-card${glass}>` : `<Card${glass}>`
  const cardClose = framework === 'elements' ? '</lumen-card>' : '</Card>'
  const card = [
    cardOpen,
    indent(
      [layoutOpen(model, framework), ...children.map(child => indent(child, 2)), layoutClose(model, framework)].join(
        '\n'
      ),
      2
    ),
    cardClose
  ].join('\n')
  const intensity = intensityValue(model)
  const effectOpen =
    framework === 'elements'
      ? `<lumen-visual-effect animated variant="${model.effect}" intensity="${intensity}">`
      : `<VisualEffect animated variant="${model.effect}" intensity={${intensity}}>`
  const effectClose = framework === 'elements' ? '</lumen-visual-effect>' : '</VisualEffect>'
  const dotMarkup =
    framework === 'elements'
      ? '<lumen-dot-field backdrop calm="false" density="medium" interactive pattern="wave"></lumen-dot-field>'
      : '<DotField backdrop calm={false} density="medium" interactive pattern="wave" />'
  const dots = model.dots ? dotMarkup : undefined
  const effect = [
    effectOpen,
    ...(dots ? [indent(dots, 2)] : []),
    indent(withMotion(card, cardClass, react), 2),
    effectClose
  ].join('\n')
  const attributes = theme.attributes.map(([name, value]) => ` ${name}="${value}"`).join('')
  const markup = [
    `<section ${react ? 'className' : 'class'}="lumen-scene"${attributes}>`,
    indent(effect, 2),
    ...(trailing ? [indent(trailing, 2)] : []),
    '</section>'
  ].join('\n')

  return { css: motion.css, markup, notes: [...theme.notes, ...motion.notes] }
}

const astroExport = (model: SceneModel): string => {
  const parts = webParts(model)
  const imports = new ImportSet()
  const statements: string[] = []
  const notes = [...commonNotes(model), ...parts.notes]
  const declared = new Map<string, string>()
  const bodies = new Map<string, string>()

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'astro')

    if (!('code' in snippet)) continue

    const code = snippet.code
    let frontmatter = ''
    let body = code.trim()

    if (body.startsWith('---\n')) {
      const end = body.indexOf('\n---', 3)

      if (end > 0) {
        frontmatter = body.slice(4, end)
        body = body.slice(end + 4).trim()
      }
    }

    const module = parseJsModule(frontmatter)

    for (const text of module.imports) imports.addText(text)

    if (module.body) {
      for (const name of topLevelNames(module.body.split('\n'))) {
        const owner = declared.get(name)

        if (owner && owner !== insert.ident) notes.push(`${insert.ident} and ${owner} both declare ${name}; rename one`)

        declared.set(name, insert.ident)
      }

      statements.push(`// ${commentText(insert.ident)} example`, module.body)
    }

    bodies.set(insert.slug, body)
  }

  const scene = webScene(model, 'astro', undefined, insert => {
    const body = bodies.get(insert.slug)

    if (body === undefined) {
      const snippet = snippetOf(insert, 'astro')

      return { markup: htmlComment(['missing' in snippet ? commentText(snippet.missing) : insert.label]) }
    }

    if (insert.repeat === 2) {
      const note = repeatedIdNote(insert, body)

      if (note) notes.push(note)
    }

    return { markup: body }
  })

  imports.addNamed('@santi020k/lumen-astro', [...parts.components])

  const theme = webTheme(model, 'astro')

  if (model.family === 'santi020k-mono')
    notes.push('Santi020k Mono is defined in the full Lumen stylesheet, which Astro components do not import')

  const themeImport = theme.css ? [`import '@santi020k/lumen-astro/styles/themes/${theme.css}.css'`] : []
  const frontmatter = [
    ...themeImport,
    ...imports.render(singleQuoted),
    ...(statements.length ? ['', ...statements] : [])
  ]

  return [
    '---',
    blockComment(headerLines(model, 'astro', [...notes, ...scene.notes])),
    ...frontmatter,
    '---',
    '',
    scene.markup,
    ...(scene.css ? ['', '<style>', indent(scene.css, 2), '</style>'] : []),
    ''
  ].join('\n')
}

const reactExport = (model: SceneModel): string => {
  const parts = webParts(model)
  const imports = new ImportSet()
  const notes = [...commonNotes(model), ...parts.notes]
  const directives = new Set<string>()
  const definitions: string[] = []
  const declared = new Map<string, string>()
  const components = new Map<string, LocalComponent>()

  imports.add({ module: '@santi020k/lumen-react/styles.css', named: [], sideEffect: true, typeOnly: false })

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'react')

    if (!('code' in snippet)) continue

    const module = parseJsModule(snippet.code)
    const local = toLocalComponent(module.body, `${insert.ident}Example`)

    if (!local) {
      notes.push(`${insert.label}: its React example could not be composed. Copy it from ${docsLink(insert.slug)}`)
      continue
    }

    for (const directive of module.directives) directives.add(directive)

    for (const text of module.imports) imports.addText(text)

    for (const name of local.names) {
      const owner = declared.get(name)

      if (owner && owner !== insert.ident) notes.push(`${insert.ident} and ${owner} both declare ${name}; rename one`)

      declared.set(name, insert.ident)
    }

    if (local.needsProps) notes.push(`${insert.ident}Example takes props in its docs example; pass them in Scene`)

    components.set(insert.slug, local)
    definitions.push(local.code)
  }

  const css = webMotion(model).css
  const scene = webScene(model, 'react', css ? '<style>{sceneMotion}</style>' : undefined, insert => {
    const local = components.get(insert.slug)

    if (!local) {
      const snippet = snippetOf(insert, 'react')
      const reason = 'missing' in snippet ? snippet.missing : `${insert.label}: example could not be composed`

      return { markup: `{/* ${commentText(reason)} */}` }
    }

    if (insert.repeat === 2) {
      const note = repeatedIdNote(insert, local.code)

      if (note) notes.push(note)
    }

    return { markup: `<${insert.ident}Example />` }
  })

  imports.addNamed('@santi020k/lumen-react', [...parts.components])

  return [
    ...(directives.size ? ["'use client'", ''] : []),
    blockComment(headerLines(model, 'react', [...notes, ...scene.notes])),
    ...imports.render(singleQuoted),
    '',
    ...(definitions.length ? [definitions.join('\n\n'), ''] : []),
    ...(css ? [`const sceneMotion = ${jsString(css)}`, ''] : []),
    'export function Scene() {',
    '  return (',
    indent(scene.markup, 4),
    '  )',
    '}',
    ''
  ].join('\n')
}

interface ElementsSnippet {
  all: boolean
  extraImports: string[]
  markup: string
  registrations: string[]
}

const readQuotedNames = (text: string): string[] => {
  const names: string[] = []
  let cursor = 0

  while (cursor < text.length) {
    const character = text[cursor]

    if (character === "'" || character === '"') {
      const end = text.indexOf(character, cursor + 1)

      if (end < 0) break

      const name = text.slice(cursor + 1, end)

      if (isComponentName(name)) names.push(name)

      cursor = end + 1
    } else {
      cursor += 1
    }
  }

  return names
}

const parseElementsSnippet = (code: string): ElementsSnippet => {
  const open = '<script type="module">'
  const close = '</script>'
  const result: ElementsSnippet = { all: false, extraImports: [], markup: '', registrations: [] }
  let markup = ''
  let cursor = 0

  while (cursor < code.length) {
    const start = code.indexOf(open, cursor)

    if (start < 0) {
      markup += code.slice(cursor)
      break
    }

    const end = code.indexOf(close, start + open.length)

    if (end < 0) {
      markup += code.slice(cursor)
      break
    }

    const content = code.slice(start + open.length, end)
    const call = content.lastIndexOf('defineLumenElements(')

    if (call < 0) {
      markup += code.slice(cursor, end + close.length)
    } else {
      markup += code.slice(cursor, start)

      const argsEnd = content.indexOf(')', call)
      const args = content.slice(call + 'defineLumenElements('.length, argsEnd < 0 ? content.length : argsEnd)

      if (args.trim() === '') result.all = true
      else result.registrations.push(...readQuotedNames(args))

      for (const line of content.split('\n')) {
        const trimmed = line.trim()

        if (trimmed.startsWith('import ') && !trimmed.includes('@santi020k/lumen-elements/define'))
          result.extraImports.push(trimmed)
      }
    }

    cursor = end + close.length
  }

  result.markup = trimBlankLines(markup.split('\n')).join('\n')

  return result
}

const elementsExport = (model: SceneModel): string => {
  const parts = webParts(model)
  const notes = [...commonNotes(model), ...parts.notes]
  const registrations = new Set<string>(parts.components)
  const extraImports = new Set<string>()
  const bodies = new Map<string, string>()
  let all = false

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'elements')

    if (!('code' in snippet)) continue

    const parsed = parseElementsSnippet(snippet.code)

    all ||= parsed.all

    for (const name of parsed.registrations) registrations.add(name)

    for (const line of parsed.extraImports) extraImports.add(line)

    bodies.set(insert.slug, parsed.markup)
  }

  const scene = webScene(model, 'elements', undefined, insert => {
    const body = bodies.get(insert.slug)

    if (body === undefined) {
      const snippet = snippetOf(insert, 'elements')

      return { markup: htmlComment(['missing' in snippet ? commentText(snippet.missing) : insert.label]) }
    }

    if (insert.repeat === 2) {
      const note = repeatedIdNote(insert, body)

      if (note) notes.push(note)
    }

    return { markup: body }
  })
  const names = [...registrations].sort((a, b) => a.localeCompare(b))
  const register = all ? 'defineLumenElements()' : `defineLumenElements([${names.map(name => `'${name}'`).join(', ')}])`
  const script = [
    '<script type="module">',
    "  import '@santi020k/lumen-elements/styles.css'",
    ...[...extraImports].filter(line => !line.includes('/styles.css')).map(line => `  ${line}`),
    "  import { defineLumenElements } from '@santi020k/lumen-elements/define'",
    '',
    `  ${register}`,
    '</script>'
  ]

  return [
    htmlComment(headerLines(model, 'elements', [...notes, ...scene.notes])),
    ...script,
    '',
    scene.markup,
    ...(scene.css ? ['', '<style>', indent(scene.css, 2), '</style>'] : []),
    ''
  ].join('\n')
}

// Dioxus export.

const dioxusPresets: readonly string[] = namedThemes

interface RustItems {
  body: string
  uses: string[]
}

const parseRust = (code: string): RustItems => {
  const lines = code.split('\n')
  const uses: string[] = []
  const body: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''

    if (line.startsWith('use ')) {
      let text = line

      while (!text.trimEnd().endsWith(';') && index + 1 < lines.length) {
        index += 1
        text += `\n${lines[index] ?? ''}`
      }

      uses.push(text)
      continue
    }

    body.push(line)
  }

  return { body: trimBlankLines(body).join('\n'), uses }
}

/** Rename `fn Example(` to the target name. Returns undefined when the example has no `Example`. */
const renameRustExample = (body: string, target: string): string | undefined => {
  const lines = body.split('\n')
  const index = lines.findIndex(line => line.startsWith('fn Example(') || line.startsWith('pub fn Example('))

  if (index < 0) return

  const line = lines[index] ?? ''

  lines[index] = line.replace('fn Example(', `fn ${target}(`)

  return lines.join('\n')
}

const dioxusLayer = (key: BuiltinLayer, model: SceneModel): string => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `Icon { name: ${rsxString(scene.icon)}, size: IconSize::Xl }`
    case 'badge':
      return `Badge { dot: true, variant: BadgeVariant::Secondary, ${rsxString(scene.caption)} }`
    case 'progress':
      return 'Progress { value: 68.0, aria_label: "Completion" }'
    case 'rating':
      return [
        'Rating {',
        '    aria_label: "Rate the experience",',
        '    value: rating(),',
        '    on_value_change: move |next| rating.set(next),',
        '}'
      ].join('\n')
    case 'input':
      return [
        'Input {',
        `    aria_label: "${inputLabel(model)}",`,
        `    placeholder: "${inputPlaceholder(model)}",`,
        '    maxlength: "80",',
        '    value: note(),',
        '    oninput: move |event: FormEvent| note.set(event.value()),',
        '}'
      ].join('\n')
    case 'action':
      return `Button { liquid: true, ${rsxString(scene.action)} Icon { name: "arrow-right", size: IconSize::Sm } }`
  }
}

const dioxusExport = (model: SceneModel): string => {
  const notes = [...commonNotes(model), ...themeNotes(model, id => dioxusPresets.includes(id), 'dioxus')]
  const uses = new Set<string>(['use dioxus::prelude::*;', 'use lumen_dioxus::prelude::*;'])
  const definitions: string[] = []
  const composed = new Set<string>()
  const motion = webMotion(model)

  notes.push('VisualEffect, DotField and Card glass are not mapped for Dioxus here; add them from the crate docs')

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'dioxus')

    if (!('code' in snippet)) continue

    const parsed = parseRust(snippet.code)
    const renamed = renameRustExample(parsed.body, `${insert.ident}Example`)

    if (!renamed) {
      notes.push(`${insert.label}: its Dioxus example could not be composed. Copy it from ${docsLink(insert.slug)}`)
      continue
    }

    for (const line of parsed.uses) uses.add(line)

    definitions.push(renamed)
    composed.add(insert.slug)
  }

  const classOf = (item: SceneItem) => (model.whole ? undefined : motion.classOf(motionKey(item)))
  const wrap = (markup: string, className: string | undefined) =>
    className ? `div { class: ${rsxString(className)},\n${indent(markup, 4)}\n}` : markup
  const children = model.items.map(item => {
    let markup: string

    if (item.type === 'title') markup = `CardTitle { ${rsxString(model.title)} }`
    else if (item.type === 'layer') markup = dioxusLayer(item.key, model)
    else if (composed.has(item.insert.slug)) markup = `${item.insert.ident}Example {}`
    else {
      const snippet = snippetOf(item.insert, 'dioxus')

      markup = `// ${commentText('missing' in snippet ? snippet.missing : `${item.insert.label}: example could not be composed`)}`
    }

    return wrap(markup, classOf(item))
  })
  const gap = dioxusGap[model.spacing]
  let container = `Stack { gap: GridGap::${gap},`

  if (model.layout === 'row')
    container = `Stack { direction: Orientation::Horizontal, gap: GridGap::${gap}, align: StackAlign::Center, wrap: true,`
  else if (model.layout === 'grid') container = `Grid { gap: GridGap::${gap}, min_item_width: "${gridMinimum}",`

  const card = wrap(
    ['Card {', indent([container, ...children.map(child => indent(child, 4)), '}'].join('\n'), 4), '}'].join('\n'),
    model.whole ? motion.classOf('card') : undefined
  )
  const preset = dioxusPresets.includes(model.family) ? `, preset: LumenPreset::${capitalize(model.family)}` : ''
  const scheme = model.mode === 'light' ? 'Light' : 'Dark'
  const state = [
    ...(layerVisible(model, 'rating') ? ['    let mut rating = use_signal(|| 4.0);'] : []),
    ...(layerVisible(model, 'input') ? ['    let mut note = use_signal(String::new);'] : [])
  ]
  const theme = [
    `LumenTheme { scheme: LumenScheme::${scheme}${preset},`,
    ...(motion.css ? ['    style { "{SCENE_MOTION}" }'] : []),
    indent(card, 4),
    '}'
  ].join('\n')

  return [
    lineComment(headerLines(model, 'dioxus', [...notes, ...motion.notes])),
    ...uses,
    '',
    ...(definitions.length ? [definitions.join('\n\n'), ''] : []),
    ...(motion.css ? [`const SCENE_MOTION: &str = r#"${motion.css}"#;`, ''] : []),
    '#[component]',
    'pub fn Scene() -> Element {',
    ...state,
    ...(state.length ? [''] : []),
    '    rsx! {',
    '        LumenStyles {}',
    indent(theme, 8),
    '    }',
    '}',
    ''
  ].join('\n')
}

// Native exports.

const nativeMissing = (insert: SceneInsert, framework: SceneFrameworkId, prefix = '//'): string => {
  const snippet = snippetOf(insert, framework)

  return `${prefix} ${commentText('missing' in snippet ? snippet.missing : `${insert.label}: example could not be composed`)}`
}

const reactNativeLayer = (key: BuiltinLayer, model: SceneModel): string => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `<LumenIcon decorative icon={Lumen${pascalCase(scene.icon)}IconGraphic} size="lg" />`
    case 'badge':
      return `<LumenBadge>${escapeHtml(scene.caption)}</LumenBadge>`
    case 'progress':
      return '<LumenProgress label="Completion" value={68} />'
    case 'rating':
      return '<LumenRating label="Rate the experience" value={rating} onValueChange={setRating} />'
    case 'input':
      return [
        '<LumenTextField',
        `  accessibilityLabel="${inputLabel(model)}"`,
        '  maxLength={80}',
        '  onChangeText={setNote}',
        `  placeholder="${inputPlaceholder(model)}"`,
        '  value={note}',
        '/>'
      ].join('\n')
    case 'action':
      return `<LumenButton onPress={() => {}}>${escapeHtml(scene.action)}</LumenButton>`
  }
}

const reactNativeExport = (model: SceneModel): string => {
  const imports = new ImportSet()
  const notes = [
    ...commonNotes(model),
    ...themeNotes(model, id => isNamedTheme(id) || id === 'santi020k' || id === 'glass', 'react-native')
  ]
  const definitions: string[] = []
  const composed = new Map<string, LocalComponent>()
  const declared = new Map<string, string>()
  const lumen = new Set<string>(['LumenCard', 'LumenText'])

  notes.push(`Backdrop ${model.effectLabel}${model.dots ? ', Dots' : ''} and Glass are web visual effects`)

  for (const entry of model.entries.values()) {
    if (entry.trigger !== 'entrance') notes.push('Hover, click and visibility triggers have no React Native equivalent')
    else if (entry.animation !== 'rise' && entry.animation !== 'fade')
      notes.push(`LumenEntrance fades and rises; the ${entry.animation} motion is not available`)

    if (entry.loop) notes.push('LumenEntrance plays once; looping is not available')
  }

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'react-native')

    if (!('code' in snippet)) continue

    const module = parseJsModule(snippet.code)
    const local = toLocalComponent(module.body, `${insert.ident}Example`)

    if (!local) continue

    for (const text of module.imports) imports.addText(text)

    for (const name of local.names) {
      const owner = declared.get(name)

      if (owner && owner !== insert.ident) notes.push(`${insert.ident} and ${owner} both declare ${name}; rename one`)

      declared.set(name, insert.ident)
    }

    if (local.needsProps) notes.push(`${insert.ident}Example takes props in its docs example; pass them in Scene`)

    composed.set(insert.slug, local)
    definitions.push(local.code)
  }

  for (const key of builtinLayers) {
    if (!layerVisible(model, key)) continue

    if (key === 'icon') {
      lumen.add('LumenIcon')
      imports.addNamed(`@santi020k/lumen-react-native/icons/${model.scene.icon}`, [
        `Lumen${pascalCase(model.scene.icon)}IconGraphic`
      ])
    } else if (key === 'badge') lumen.add('LumenBadge')
    else if (key === 'progress') lumen.add('LumenProgress')
    else if (key === 'rating') lumen.add('LumenRating')
    else if (key === 'input') lumen.add('LumenTextField')
    else lumen.add('LumenButton')
  }

  const entryFor = (item: SceneItem) => (model.whole ? undefined : model.entries.get(motionKey(item)))
  const entrance = (markup: string, entry: PlaybackEntry | undefined) => {
    if (entry?.trigger !== 'entrance') return markup

    lumen.add('LumenEntrance')

    return `<LumenEntrance delay={${entry.delay}} duration={${entry.duration}}>\n${indent(markup, 2)}\n</LumenEntrance>`
  }
  const children = model.items.map(item => {
    let markup: string

    if (item.type === 'title') markup = `<LumenText variant="title">{${jsString(model.title)}}</LumenText>`
    else if (item.type === 'layer') markup = reactNativeLayer(item.key, model)
    else if (composed.has(item.insert.slug)) markup = `<${item.insert.ident}Example />`
    else markup = `{/* ${nativeMissing(item.insert, 'react-native', '').trim()} */}`

    return entrance(markup, entryFor(item))
  })
  const gap = nativeGap[model.spacing]
  let style = `{{ gap: ${gap} }}`

  if (model.layout === 'row') style = `{{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: ${gap} }}`
  else if (model.layout === 'grid') style = `{{ flexDirection: 'row', flexWrap: 'wrap', gap: ${gap} }}`

  if (model.layout === 'grid') notes.push('React Native has no auto-fit grid; the layout wraps items in rows')

  const cardEntry = model.whole ? model.entries.get('card') : undefined
  const card = entrance(
    [
      '<LumenCard>',
      `  <View style=${style}>`,
      ...children.map(child => indent(child, 4)),
      '  </View>',
      '</LumenCard>'
    ].join('\n'),
    cardEntry
  )
  const family = model.family
  let provider = `<LumenProvider scheme="${model.mode}">`

  if (isNamedTheme(family) || family === 'santi020k') {
    imports.addNamed(`@santi020k/lumen-react-native/themes/${family}`, [`${family}Theme`])
    provider = `<LumenProvider definition={${family}Theme} scheme="${model.mode}">`
  } else if (family === 'glass') provider = `<LumenProvider preset="glass" scheme="${model.mode}">`

  const state = [
    ...(layerVisible(model, 'rating') ? ['  const [rating, setRating] = useState(4)'] : []),
    ...(layerVisible(model, 'input') ? ["  const [note, setNote] = useState('')"] : [])
  ]

  if (state.length) imports.addNamed('react', ['useState'])

  imports.addNamed('react-native', ['View'])
  imports.addNamed('@santi020k/lumen-react-native', [...lumen])
  imports.addNamed('@santi020k/lumen-react-native/foundations', ['LumenProvider'])

  return [
    blockComment(headerLines(model, 'react-native', notes)),
    ...imports.render(singleQuoted),
    '',
    ...(definitions.length ? [definitions.join('\n\n'), ''] : []),
    'export function Scene() {',
    ...state,
    ...(state.length ? [''] : []),
    '  return (',
    indent([provider, indent(card, 2), '</LumenProvider>'].join('\n'), 4),
    '  )',
    '}',
    ''
  ].join('\n')
}

interface NativeParsed {
  body: string
  imports: string[]
}

const parseNativeImports = (code: string): NativeParsed => {
  const imports: string[] = []
  const body: string[] = []

  for (const line of code.split('\n')) {
    if (line.startsWith('import ')) imports.push(line.trim())
    else body.push(line)
  }

  return { body: trimBlankLines(body).join('\n'), imports }
}

/** Find the last `struct Name: View` in a SwiftUI example. */
const swiftViewName = (body: string): string | undefined => {
  let name: string | undefined

  for (const line of body.split('\n')) {
    if (!line.startsWith('struct ')) continue

    const ident = readIdentifier(line, 7)

    if (
      ident &&
      line
        .slice(7 + ident.length)
        .trimStart()
        .startsWith(': View')
    )
      name = ident
  }

  return name
}

const swiftLayer = (key: BuiltinLayer, model: SceneModel): string => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `LumenIcon(name: .${camelCase(scene.icon)}, size: .lg)`
    case 'badge':
      return `LumenBadge(${swiftString(scene.caption)})`
    case 'progress':
      return 'LumenProgress(value: 68, label: "Completion")'
    case 'rating':
      return 'LumenRating("Rate the experience", value: $rating)'
    case 'input':
      return `LumenTextField("${inputLabel(model)}", text: $note)`
    case 'action':
      return `LumenButton(${swiftString(scene.action)}) {}`
  }
}

const swiftExport = (model: SceneModel): string => {
  const notes = [
    ...commonNotes(model),
    ...themeNotes(model, id => isNamedTheme(id) || id === 'santi020k', 'swiftui'),
    `Backdrop ${model.effectLabel}${model.dots ? ', Dots' : ''} and Glass are web visual effects`,
    'Studio motion is not mapped to SwiftUI; add your own transitions'
  ]
  const imports = new Set<string>(['import LumenUI', 'import SwiftUI'])
  const definitions: string[] = []
  const views = new Map<string, string>()

  if (layerVisible(model, 'icon')) imports.add('import LumenIcons')

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'swiftui')

    if (!('code' in snippet)) continue

    const parsed = parseNativeImports(snippet.code)

    for (const line of parsed.imports) imports.add(line)

    const name = swiftViewName(parsed.body)

    if (name) {
      definitions.push(parsed.body)
      views.set(insert.slug, `${name}()`)
    } else {
      views.set(
        insert.slug,
        `// From the ${commentText(insert.ident)} docs example. Declare the state it refers to.\n${dedent(parsed.body)}`
      )
    }
  }

  const children = model.items.map(item => {
    if (item.type === 'title') return `LumenText(.verbatim(${swiftString(model.title)}), variant: .title)`

    if (item.type === 'layer') return swiftLayer(item.key, model)

    return views.get(item.insert.slug) ?? nativeMissing(item.insert, 'swiftui')
  })
  const gap = nativeGap[model.spacing]
  let open = `VStack(alignment: .leading, spacing: ${gap}) {`

  if (model.layout === 'row') open = `HStack(alignment: .center, spacing: ${gap}) {`
  else if (model.layout === 'grid')
    open = `LazyVGrid(columns: [GridItem(.adaptive(minimum: 160), spacing: ${gap})], alignment: .leading, spacing: ${gap}) {`

  const family = model.family
  let theme = `.lumenTheme(.${model.mode})`

  if (isNamedTheme(family) || family === 'santi020k') theme = `.lumenThemeScope(.${family}, scheme: .${model.mode})`

  if (family === 'glass') notes.push('Glass: pass LumenTheme(preset: .glass, scheme:) at your app root')

  const state = [
    ...(layerVisible(model, 'rating') ? ['    @State private var rating = 4'] : []),
    ...(layerVisible(model, 'input') ? ['    @State private var note = ""'] : [])
  ]

  return [
    lineComment(headerLines(model, 'swiftui', notes)),
    ...[...imports].sort((a, b) => a.localeCompare(b)),
    '',
    ...(definitions.length ? [definitions.join('\n\n'), ''] : []),
    'struct SceneView: View {',
    ...state,
    ...(state.length ? [''] : []),
    '    var body: some View {',
    '        LumenCard {',
    indent([open, ...children.map(child => indent(child, 4)), '}'].join('\n'), 12),
    '        }',
    `        ${theme}`,
    '    }',
    '}',
    ''
  ].join('\n')
}

/** Find the last `fun Name()` without parameters in a Compose example. */
const composeFunction = (body: string): { name: string; parameters: boolean } | undefined => {
  let result: { name: string; parameters: boolean } | undefined

  for (const line of body.split('\n')) {
    if (!line.startsWith('fun ')) continue

    const name = readIdentifier(line, 4)

    if (name) result = { name, parameters: !line.slice(4 + name.length).startsWith('()') }
  }

  return result
}

const composeLayer = (key: BuiltinLayer, model: SceneModel): string => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `LumenIcon(LumenIcons.${pascalCase(scene.icon)}, contentDescription = null, size = LumenIconSize.Lg)`
    case 'badge':
      return `LumenBadge(text = ${kotlinString(scene.caption)})`
    case 'progress':
      return 'LumenProgress(value = 68f, label = "Completion")'
    case 'rating':
      return 'LumenRating("Rate the experience", rating, { rating = it })'
    case 'input':
      return `LumenTextField(value = note, onValueChange = { note = it }, label = "${inputLabel(model)}")`
    case 'action':
      return `LumenButton(onClick = {}) { LumenText(${kotlinString(scene.action)}) }`
  }
}

const composeExport = (model: SceneModel): string => {
  const notes = [
    ...commonNotes(model),
    ...themeNotes(model, id => isNamedTheme(id) || id === 'santi020k' || id === 'glass', 'compose'),
    `Backdrop ${model.effectLabel}${model.dots ? ', Dots' : ''} and Glass are web visual effects`,
    'Studio motion is not mapped to Compose; add your own animations'
  ]
  const imports = new Set<string>([
    'import androidx.compose.foundation.layout.*',
    'import androidx.compose.runtime.*',
    'import androidx.compose.ui.unit.dp',
    'import com.santi020k.lumen.*'
  ])
  const definitions: string[] = []
  const calls = new Map<string, string>()

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'compose')

    if (!('code' in snippet)) continue

    const parsed = parseNativeImports(snippet.code)

    for (const line of parsed.imports) imports.add(line)

    const fn = composeFunction(parsed.body)

    if (fn) {
      definitions.push(parsed.body)
      calls.set(
        insert.slug,
        fn.parameters ? `// ${fn.name} takes parameters; call it with your values` : `${fn.name}()`
      )
    } else {
      calls.set(
        insert.slug,
        `// From the ${commentText(insert.ident)} docs example. Declare the state it refers to.\n${dedent(parsed.body)}`
      )
    }
  }

  const children = model.items.map(item => {
    if (item.type === 'title') return `LumenText(${kotlinString(model.title)}, variant = LumenTextVariant.Title)`

    if (item.type === 'layer') return composeLayer(item.key, model)

    return calls.get(item.insert.slug) ?? nativeMissing(item.insert, 'compose')
  })
  const gap = nativeGap[model.spacing]
  let open = `Column(verticalArrangement = Arrangement.spacedBy(${gap}.dp)) {`
  let optIn = false

  if (model.layout === 'row') {
    imports.add('import androidx.compose.ui.Alignment')
    open = `Row(horizontalArrangement = Arrangement.spacedBy(${gap}.dp), verticalAlignment = Alignment.CenterVertically) {`
  } else if (model.layout === 'grid') {
    optIn = true
    open = `FlowRow(horizontalArrangement = Arrangement.spacedBy(${gap}.dp), verticalArrangement = Arrangement.spacedBy(${gap}.dp)) {`
  }

  const dark = String(model.mode === 'dark')
  const family = model.family
  const content = [
    'LumenCard {',
    indent([open, ...children.map(child => indent(child, 4)), '}'].join('\n'), 4),
    '}'
  ].join('\n')
  let themed = [`LumenTheme(darkTheme = ${dark}) {`, indent(content, 4), '}']

  if (isNamedTheme(family) || family === 'santi020k')
    themed = [
      `LumenTheme(darkTheme = ${dark}) {`,
      `    LumenThemeScope(LumenNamedThemes.${capitalize(family)}, darkTheme = ${dark}) {`,
      indent(content, 8),
      '    }',
      '}'
    ]
  else if (family === 'glass')
    themed = [`LumenTheme(preset = LumenThemePreset.Glass, darkTheme = ${dark}) {`, indent(content, 4), '}']

  const state = [
    ...(layerVisible(model, 'rating') ? ['    var rating by remember { mutableStateOf(4) }'] : []),
    ...(layerVisible(model, 'input') ? ['    var note by remember { mutableStateOf("") }'] : [])
  ]

  return [
    lineComment(headerLines(model, 'compose', notes)),
    ...[...imports].sort((a, b) => a.localeCompare(b)),
    '',
    ...(definitions.length ? [definitions.join('\n\n'), ''] : []),
    ...(optIn ? ['@OptIn(ExperimentalLayoutApi::class)'] : []),
    '@Composable',
    'fun SceneExample() {',
    ...state,
    ...(state.length ? [''] : []),
    indent(themed.join('\n'), 4),
    '}',
    ''
  ].join('\n')
}

/** Drop a `LumenTheme() { … }` wrapper from an ArkUI example; the scene supplies its own theme. */
const unwrapArkTheme = (body: string): string => {
  const trimmed = body.trim()

  if (!trimmed.startsWith('LumenTheme(') || !trimmed.endsWith('}')) return trimmed

  const open = trimmed.indexOf('{', trimmed.indexOf(')'))

  if (open < 0) return trimmed

  return dedent(trimBlankLines(trimmed.slice(open + 1, -1).split('\n')).join('\n'))
}

const arkLayerImports: Readonly<Record<BuiltinLayer, readonly string[]>> = {
  action: ['LumenButton'],
  badge: ['LumenBadge'],
  icon: ['LumenIcon', 'LumenIconName'],
  input: ['LumenTextField'],
  progress: ['LumenProgress'],
  rating: []
}

/** `Lumen…` identifiers an ArkUI fragment refers to, so the merged import names them. */
const readArkComponents = (body: string): string[] => {
  const names = new Set<string>()
  let cursor = body.indexOf('Lumen')

  while (cursor >= 0) {
    const previous = cursor > 0 ? body.charCodeAt(cursor - 1) : 32
    const name = readIdentifier(body, cursor)
    const partOfWord = isUpper(previous) || isLower(previous) || isDigit(previous) || previous === 46

    if (name.length > 5 && !partOfWord) names.add(name)

    cursor = body.indexOf('Lumen', cursor + Math.max(name.length, 5))
  }

  return [...names]
}

const arkLayer = (key: BuiltinLayer, model: SceneModel): string | undefined => {
  const scene = model.scene

  switch (key) {
    case 'icon':
      return `LumenIcon({ name: LumenIconName.${pascalCase(scene.icon)}, iconSize: 24 })`
    case 'badge':
      return `LumenBadge({ label: ${singleQuoted(scene.caption)} })`
    case 'progress':
      return "LumenProgress({ value: 68, max: 100, label: 'Completion' })"
    case 'rating':
      return
    case 'input':
      return [
        'LumenTextField({',
        '  value: this.note,',
        `  label: '${inputLabel(model)}',`,
        `  placeholder: '${inputPlaceholder(model)}',`,
        '  onValueChange: (value: string) => {',
        '    this.note = value',
        '  }',
        '})'
      ].join('\n')
    case 'action':
      return `LumenButton({ label: ${singleQuoted(scene.action)}, onPress: () => {} })`
  }
}

const arkExport = (model: SceneModel): string => {
  const notes = [
    ...commonNotes(model),
    ...themeNotes(model, id => isNamedTheme(id) || id === 'santi020k', 'arkui'),
    `Backdrop ${model.effectLabel}${model.dots ? ', Dots' : ''} and Glass are web visual effects`,
    'Studio motion is not mapped to ArkUI; add your own animations'
  ]
  const imports = new Set<string>([
    'LumenCard',
    'LumenText',
    'LumenTextVariant',
    'LumenTheme',
    'LumenColorSchemePreference'
  ])
  const fragments = new Map<string, string>()

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'arkui')

    if (!('code' in snippet)) continue

    const parsed = parseNativeImports(snippet.code)

    fragments.set(
      insert.slug,
      `// From the ${commentText(insert.ident)} docs example. Declare the state it refers to.\n${unwrapArkTheme(parsed.body)}`
    )

    for (const name of readArkComponents(parsed.body)) imports.add(name)
  }

  const children = model.items.map(item => {
    if (item.type === 'title')
      return `LumenText({ text: ${singleQuoted(model.title)}, variant: LumenTextVariant.Title })`

    if (item.type === 'layer') {
      const markup = arkLayer(item.key, model)

      if (!markup) return `// ${builtinLabels[item.key]}: Lumen has no ArkUI implementation documented`

      for (const name of arkLayerImports[item.key]) imports.add(name)

      return markup
    }

    return fragments.get(item.insert.slug) ?? nativeMissing(item.insert, 'arkui')
  })
  const gap = nativeGap[model.spacing]
  let open = `Column({ space: ${gap} }) {`

  if (model.layout === 'row') open = `Row({ space: ${gap} }) {`
  else if (model.layout === 'grid') {
    open = 'Flex({ wrap: FlexWrap.Wrap }) {'
    notes.push('ArkUI Flex has no gap here; add margins to space the wrapped items')
  }

  const family = model.family
  const scheme = `colorScheme: LumenColorSchemePreference.${model.mode === 'light' ? 'Light' : 'Dark'}`
  let theme = `LumenTheme({ ${scheme} }) {`

  if (isNamedTheme(family) || family === 'santi020k') {
    imports.add('LumenNamedThemes')
    theme = `LumenTheme({ namedTheme: LumenNamedThemes.${capitalize(family)}, ${scheme} }) {`
  }

  const names = [...imports].sort((a, b) => a.localeCompare(b))

  return [
    lineComment(headerLines(model, 'arkui', notes)),
    `import { ${names.join(', ')} } from '@santi020k/lumen-arkui'`,
    '',
    '@Entry',
    '@Component',
    'struct SceneView {',
    ...(layerVisible(model, 'input') ? ["  @State note: string = ''", ''] : []),
    '  build() {',
    '    Column() {',
    indent(theme, 6),
    '        LumenCard({ fillsWidth: true }) {',
    indent([open, ...children.map(child => indent(child, 2)), '}'].join('\n'), 10),
    '        }',
    '      }',
    '    }',
    '  }',
    '}',
    ''
  ].join('\n')
}

/** The widget expression from a GPUI example (`let widget = …;`). */
const gpuiWidget = (code: string): string | undefined => {
  const marker = 'let widget = '
  const start = code.indexOf(marker)

  if (start < 0) return

  const end = code.lastIndexOf(';')

  return end > start ? code.slice(start + marker.length, end).trim() : undefined
}

const gpuiExport = (model: SceneModel): string => {
  const notes = [
    ...commonNotes(model),
    ...themeNotes(model, id => dioxusPresets.includes(id), 'gpui'),
    'lumen-gpui has no Icon, Badge, Progress, Rating, text field or button widget; build those with gpui-kit controls',
    `Backdrop ${model.effectLabel}, Dots, Glass and studio motion are web-only`
  ]
  const uses = new Set<string>([
    'use gpui_kit::{Context, IntoElement, ParentElement as _, Render, Styled as _, Window, div};',
    'use lumen_gpui::prelude::*;'
  ])
  const widgets = new Map<string, string>()

  for (const insert of uniqueInserts(model)) {
    const snippet = snippetOf(insert, 'gpui')

    if (!('code' in snippet)) continue

    const widget = gpuiWidget(snippet.code)

    if (!widget) continue

    widgets.set(insert.slug, widget)

    for (const line of parseRust(snippet.code).uses) uses.add(line)
  }

  const children = model.items.map(item => {
    if (item.type === 'title') return `.child(${rustString(model.title)})`

    if (item.type === 'layer') return `// ${builtinLabels[item.key]}: no lumen-gpui widget`

    const widget = widgets.get(item.insert.slug)

    if (widget?.includes('window, cx'))
      return `// ${commentText(item.insert.ident)} needs window and cx: create it in the view constructor`

    return widget ? `.child(${widget})` : nativeMissing(item.insert, 'gpui')
  })
  const gapMethod = { auto: 'gap_4', tight: 'gap_2', wide: 'gap_6' }[model.spacing]
  const direction = { stack: '.flex_col()', row: '.flex_row().items_center()', grid: '.flex_row().flex_wrap()' }[
    model.layout
  ]
  const preset = dioxusPresets.includes(model.family) ? capitalize(model.family) : 'Default'
  const scheme = model.mode === 'light' ? 'Light' : 'Dark'

  return [
    lineComment(headerLines(model, 'gpui', notes)),
    ...uses,
    '',
    'struct Scene;',
    '',
    'impl Render for Scene {',
    '    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {',
    '        div()',
    '            .flex()',
    `            ${direction}`,
    `            .${gapMethod}()`,
    ...children.map(child => `            ${child}`),
    '    }',
    '}',
    '',
    '// At startup, before opening the window:',
    `// lumen_gpui::init_with(LumenGpuiOptions::new(LumenPreset::${preset}).scheme(LumenScheme::${scheme}), cx);`,
    ''
  ].join('\n')
}

const generators: Readonly<Record<SceneFrameworkId, (model: SceneModel) => string>> = {
  arkui: arkExport,
  astro: astroExport,
  compose: composeExport,
  dioxus: dioxusExport,
  elements: elementsExport,
  gpui: gpuiExport,
  react: reactExport,
  'react-native': reactNativeExport,
  swiftui: swiftExport
}

const isFramework = (value: string): value is SceneFrameworkId => exportFrameworks.some(item => item.id === value)

/**
 * Compose the scene described by studio parameters as code for one framework. Unknown framework
 * ids fall back to Astro, the reference implementation.
 */
export const exportScene = (params: URLSearchParams, framework: string, sources?: SceneExportSources): string => {
  const model = readModel(params, sources)
  const id = isFramework(framework) ? framework : 'astro'

  return generators[id](model)
}
