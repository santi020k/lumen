import { type Design, darkMix, mix, parseSavedMixes, presets, type SavedMix } from './button-mixer'
import { customize, parseTokens, type Tokens, tokenDeclarations } from './button-mixer-tokens'

type Recipe = ReturnType<typeof mix>

export function buttonClass(name: string) {
  const words = name.toLowerCase().match(/[a-z0-9]+/gu)
  return `btn-${words?.join('-') || 'custom'}`
}

interface Parts {
  // Light (default) and shared tokens, then dark tokens; all live in one :root.
  variables: string[]
  darkVariables: string[]
  // Theme mappings for the light and dark containers.
  light: string[]
  dark: string[]
  rules: string[]
}

function declarationMap(recipe: Recipe) {
  const map = new Map<string, string>()
  for (const declaration of recipe.declarations) {
    const colon = declaration.indexOf(':')
    map.set(declaration.slice(0, colon), declaration.slice(colon + 2))
  }
  return map
}

const tokenFor = (name: string, property: string) => `--${name}-${property.replace(/^--ui-(?:button-)?/u, '')}`
const gradientValue = (angle: string, from: string, to: string) =>
  `linear-gradient(var(${angle}), var(${from}), var(${to}))`

// A value both themes share: the original single-theme output.
function addShared(parts: Parts, recipe: Recipe, name: string, global: boolean, property: string, value: string) {
  if (global && property.startsWith('--ui-')) {
    parts.variables.push(`${property}: ${value}`)
    return
  }
  const token = tokenFor(name, property)
  if (property === 'background' && recipe.gradient) {
    const { angle, from, to } = recipe.gradient
    parts.variables.push(`--${name}-from: ${from}`, `--${name}-to: ${to}`, `--${name}-angle: ${angle}deg`)
    parts.variables.push(`${token}: ${gradientValue(`--${name}-angle`, `--${name}-from`, `--${name}-to`)}`)
  } else parts.variables.push(`${token}: ${value}`)
  parts.rules.push(`${property}: var(${token})`)
}

// A value that differs per theme. A missing side is the theme default, so its
// token is `initial`: var() then fails over to Lumen's own fallback instead of
// inheriting the other theme's color. Theme containers pick the token, so the
// nearest data-theme wins and edits to the :root tokens apply live.
function addThemed(
  parts: Parts,
  [recipe, darkRecipe]: [Recipe, Recipe],
  name: string,
  global: boolean,
  property: string,
  [lightValue, darkValue]: [string | undefined, string | undefined]
) {
  const token = tokenFor(name, property)
  const light = recipe.gradient
  const dark = darkRecipe.gradient
  if (property === 'background' && light && dark && lightValue !== undefined && darkValue !== undefined) {
    const angle = `--${name}-angle`
    let darkAngle = angle
    parts.variables.push(`--${name}-from: ${light.from}`, `--${name}-to: ${light.to}`, `${angle}: ${light.angle}deg`)
    parts.variables.push(`${token}: ${gradientValue(angle, `--${name}-from`, `--${name}-to`)}`)
    parts.darkVariables.push(`--${name}-from-dark: ${dark.from}`, `--${name}-to-dark: ${dark.to}`)
    if (dark.angle !== light.angle) {
      darkAngle = `--${name}-angle-dark`
      parts.darkVariables.push(`${darkAngle}: ${dark.angle}deg`)
    }
    parts.darkVariables.push(`${token}-dark: ${gradientValue(darkAngle, `--${name}-from-dark`, `--${name}-to-dark`)}`)
  } else {
    parts.variables.push(`${token}: ${lightValue ?? 'initial'}`)
    parts.darkVariables.push(`${token}-dark: ${darkValue ?? 'initial'}`)
  }
  const target = global && property.startsWith('--ui-') ? property : `${token}-theme`
  parts.light.push(`${target}: var(${token})`)
  parts.dark.push(`${target}: var(${token}-dark)`)
  if (target !== property) parts.rules.push(`${property}: var(${target})`)
}

function styleParts(recipe: Recipe, name: string, global: boolean, darkRecipe?: Recipe) {
  const parts: Parts = { variables: [], darkVariables: [], light: [], dark: [], rules: [] }
  const light = declarationMap(recipe)
  const dark = darkRecipe ? declarationMap(darkRecipe) : light
  const properties = [...light.keys()]
  for (const property of dark.keys()) if (!light.has(property)) properties.push(property)
  for (const property of properties) {
    const lightValue = light.get(property)
    const darkValue = dark.get(property)
    if (lightValue !== undefined && lightValue === darkValue)
      addShared(parts, recipe, name, global, property, lightValue)
    else addThemed(parts, [recipe, darkRecipe ?? recipe], name, global, property, [lightValue, darkValue])
  }
  return parts
}

const block = (selector: string, entries: string[]) =>
  entries.length ? `${selector} {\n  ${entries.join(';\n  ')};\n}` : ''

// Comments only ever hold fixed vocabulary, but never let one close early.
const comment = (text: string) => `/* ${text.replaceAll('*/', '* /')} */`

const indent = (text: string) =>
  text
    .split('\n')
    .map(line => `  ${line}`)
    .join('\n')

// Any data-theme that is not dark is an explicit light container, nested ones
// included. Without a data-theme on the root, the system preference decides.
const lightSelector = ':root,\n[data-theme],\n[data-lumen-scheme="light"]'
const darkSelector =
  ':is([data-theme="dark"], [data-theme$="-dark"], .dark):not([data-lumen-scheme="light"]),\n[data-lumen-scheme="dark"]'
const systemDarkSelector = ':root:not([data-theme], [data-lumen-scheme], .dark)'

function themeBlocks(light: string[], dark: string[]) {
  if (!light.length) return []
  return [
    comment(
      'Use data-theme="lumen-light" or "lumen-dark", data-lumen-scheme="light" or "dark", or .dark. Without an explicit theme the system color scheme decides.'
    ),
    block(lightSelector, light),
    block(darkSelector, dark),
    `@media (prefers-color-scheme: dark) {\n${indent(block(systemDarkSelector, dark))}\n}`
  ]
}

// Custom fills must yield to Lumen's disabled styles, as in the mixer.
function classRules(name: string, parts: Parts, recipe: Recipe) {
  const normal = block(`.${name}`, parts.rules)
  if (!recipe.gradient && !parts.rules.some(rule => rule.startsWith('background:'))) return normal
  const disabled = block(`.${name}:is(:disabled, [disabled], [aria-disabled="true"])`, [
    'background: revert-layer',
    'color: revert-layer'
  ])
  return [normal, disabled].join('\n\n')
}

// Keep appearance on the class. Only Lumen's inherited effect variables may
// become global defaults, so a gradient never recolors unrelated buttons.
// A dark recipe adds dark tokens and theme mappings for what differs from light.
export function buttonStyles(
  recipe: Recipe,
  name: string,
  global: boolean,
  darkRecipe?: Recipe,
  options: { design?: Design; tokens?: Tokens; preview?: boolean } = {}
) {
  const tokens = parseTokens(options.tokens)
  const parts = styleParts(recipe, name, global, darkRecipe)
  const extra = customize(parts, name, options.design?.angle ?? 115, options.design?.states, tokens, options.preview)
  parts.variables.unshift(...tokenDeclarations(tokens))
  return (
    [
      block(':root', [...parts.variables, ...parts.darkVariables]),
      ...themeBlocks(parts.light, parts.dark),
      classRules(name, parts, recipe),
      extra
    ]
      .filter(Boolean)
      .join('\n\n') || '/* This button uses only the Lumen theme defaults. */'
  )
}

function usageHint(recipe: Recipe, name: string) {
  const opening = ['<Button', ...recipe.props, `class="${name}">`].join(' ')
  const extras: string[] = []
  if (recipe.label.startsWith('<TextRoll ')) extras.push('a TextRoll label')
  if (recipe.icon) extras.push(`the ${recipe.icon} icon`)
  return comment(`.${name}: use ${opening}${extras.length ? ` with ${extras.join(' and ')}` : ''}`)
}

// Saved mixes may come from storage or an import, so they are revalidated and
// only slugs, validated colors, numbers and fixed prop names reach the CSS.
export function buttonLibrary(items: readonly SavedMix[], shared: Tokens = {}): { css: string; classes: string[] } {
  const used = new Set<string>()
  const tokens = new Set<string>()
  const classes: string[] = []
  const tokensConfig = parseTokens(shared)
  const variables = tokenDeclarations(tokensConfig)
  const darkVariables: string[] = []
  const light: string[] = []
  const dark: string[] = []
  const sections: string[] = []
  for (const item of parseSavedMixes(JSON.stringify(items))) {
    const preset = presets[item.base]
    if (!preset) continue
    const base = buttonClass(item.name)
    const recipe = mix(preset, item.settings, item.design)
    const night = darkMix(preset, item.settings, item.design)
    // A preset named "A Orbit" can own the same color token as the border on "A".
    const candidate = (name: string) => {
      const parts = styleParts(recipe, name, false, night)
      const keys = parts.variables.map(entry => entry.slice(0, entry.indexOf(':')))
      return { name, parts, keys }
    }
    let entry = candidate(base)
    for (let suffix = 2; used.has(entry.name) || entry.keys.some(key => tokens.has(key)); suffix++) {
      entry = candidate(`${base}-${suffix}`)
    }
    const { name, parts, keys } = entry
    for (const key of keys) tokens.add(key)
    used.add(name)
    classes.push(name)
    const extra = customize(parts, name, item.design.angle, item.design.states, tokensConfig)
    variables.push(...parts.variables)
    darkVariables.push(...parts.darkVariables)
    light.push(...parts.light)
    dark.push(...parts.dark)
    const rule = classRules(name, parts, recipe) || comment(`.${name} uses only the Lumen theme defaults.`)
    sections.push([`${usageHint(recipe, name)}\n${rule}`, extra].filter(Boolean).join('\n\n'))
  }
  if (!classes.length) return { css: comment('No saved button presets.'), classes }
  const header = comment(
    'Lumen button presets. Each class maps its own variables into Lumen variables. CSS cannot add effect markup, so also pass the Button props, label and icon noted above each class.'
  )
  const root = block(':root', [...new Set([...variables, ...darkVariables])])
  return { css: [header, root, ...themeBlocks(light, dark), ...sections].filter(Boolean).join('\n\n'), classes }
}

function reactButton(recipe: Recipe, name: string, file: string) {
  const { props, declarations, icon, label } = recipe
  const inline = !name && declarations.length > 0
  const components = ['Button']
  if (icon) components.push('Icon')
  if (label.startsWith('<TextRoll ')) components.push('TextRoll')
  const lines = [
    `import { ${components.join(', ')} } from '@santi020k/lumen-react'`,
    "import '@santi020k/lumen-react/styles.css'"
  ]
  if (name) lines.push(`import './${file}.css'`)
  if (inline) {
    const properties = declarations.map(entry => {
      const index = entry.indexOf(':')
      const key = entry.slice(0, index)
      return `  '${key === 'border-radius' ? 'borderRadius' : key}': '${entry.slice(index + 2)}'`
    })
    lines.push('', `const buttonStyle = {\n${properties.join(',\n')}\n}`)
  }
  const attributes = [...props]
  if (name) attributes.push(`className="${name}"`)
  if (inline) attributes.push('style={buttonStyle}')
  const opening = ['Button', ...attributes].join(' ')
  lines.push('', 'export function PresetButton() {', '  return (', `    <${opening}>`, `      ${label}`)
  if (icon) lines.push(`      <Icon name="${icon}" decorative />`)
  lines.push('    </Button>', '  )', '}')
  return lines.join('\n')
}

export function buttonSource(recipe: Recipe, design: Design, language: string, name = '', file = name) {
  const { props, label, icon } = recipe
  if (language === 'react') return reactButton(recipe, name, file)
  if (language === 'elements') {
    const attributes = [...props]
    if (name) attributes.push(`class="${name}"`)
    else if (recipe.style) attributes.push(`style="${recipe.style}"`)
    const lines = [`<${['lumen-button', ...attributes].join(' ')}>`]
    if (label.startsWith('<TextRoll ')) {
      const text = design.label
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
      lines.push(`  <lumen-text-roll mode="chars" text="${text}"></lumen-text-roll>`)
    } else lines.push(`  ${label}`)
    if (icon) lines.push(`  <lumen-icon name="${icon}" decorative></lumen-icon>`)
    lines.push('</lumen-button>')
    return lines.join('\n')
  }
  if (!name) return recipe.code
  const opening = ['Button', ...props, `class="${name}"`].join(' ')
  const glyph = icon ? `\n  <Icon name="${icon}" decorative />` : ''
  return `<${opening}>\n  ${label}${glyph}\n</Button>`
}
