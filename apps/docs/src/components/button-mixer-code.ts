import { type Design, mix, parseSavedMixes, presets, type SavedMix } from './button-mixer'

type Recipe = ReturnType<typeof mix>

export function buttonClass(name: string) {
  const words = name.toLowerCase().match(/[a-z0-9]+/gu)
  return `btn-${words?.join('-') || 'custom'}`
}

function styleParts(recipe: Recipe, name: string, global: boolean) {
  const variables: string[] = []
  const rules: string[] = []
  for (const declaration of recipe.declarations) {
    const colon = declaration.indexOf(':')
    const property = declaration.slice(0, colon)
    const value = declaration.slice(colon + 2)
    if (global && property.startsWith('--ui-')) {
      variables.push(declaration)
      continue
    }
    const token = `--${name}-${property.replace(/^--ui-(?:button-)?/u, '')}`
    if (property === 'background' && recipe.gradient) {
      const { angle, from, to } = recipe.gradient
      variables.push(`--${name}-from: ${from}`, `--${name}-to: ${to}`, `--${name}-angle: ${angle}deg`)
      variables.push(`${token}: linear-gradient(var(--${name}-angle), var(--${name}-from), var(--${name}-to))`)
    } else variables.push(`${token}: ${value}`)
    rules.push(`${property}: var(${token})`)
  }
  return { variables, rules }
}

const block = (selector: string, entries: string[]) =>
  entries.length ? `${selector} {\n  ${entries.join(';\n  ')};\n}` : ''

// Keep appearance on the class. Only Lumen's inherited effect variables may
// become global defaults, so a gradient never recolors unrelated buttons.
export function buttonStyles(recipe: Recipe, name: string, global: boolean) {
  const { variables, rules } = styleParts(recipe, name, global)
  return (
    [block(':root', variables), block(`.${name}`, rules)].filter(Boolean).join('\n\n') ||
    '/* This button uses only the Lumen theme defaults. */'
  )
}

// Comments only ever hold fixed vocabulary, but never let one close early.
const comment = (text: string) => `/* ${text.replaceAll('*/', '* /')} */`

function usageHint(recipe: Recipe, name: string) {
  const opening = ['<Button', ...recipe.props, `class="${name}">`].join(' ')
  const extras: string[] = []
  if (recipe.label.startsWith('<TextRoll ')) extras.push('a TextRoll label')
  if (recipe.icon) extras.push(`the ${recipe.icon} icon`)
  return comment(`.${name}: use ${opening}${extras.length ? ` with ${extras.join(' and ')}` : ''}`)
}

// Saved mixes may come from storage or an import, so they are revalidated and
// only slugs, validated colors, numbers and fixed prop names reach the CSS.
export function buttonLibrary(items: readonly SavedMix[]): { css: string; classes: string[] } {
  const used = new Set<string>()
  const classes: string[] = []
  const variables: string[] = []
  const sections: string[] = []
  for (const item of parseSavedMixes(JSON.stringify(items))) {
    const preset = presets[item.base]
    if (!preset) continue
    const base = buttonClass(item.name)
    let name = base
    for (let suffix = 2; used.has(name); suffix++) name = `${base}-${suffix}`
    used.add(name)
    classes.push(name)
    const recipe = mix(preset, item.settings, item.design)
    const parts = styleParts(recipe, name, false)
    variables.push(...parts.variables)
    const rule = block(`.${name}`, parts.rules) || comment(`.${name} uses only the Lumen theme defaults.`)
    sections.push(`${usageHint(recipe, name)}\n${rule}`)
  }
  if (!classes.length) return { css: comment('No saved button presets.'), classes }
  const header = comment(
    'Lumen button presets. Each class maps its own variables into Lumen variables. CSS cannot add effect markup, so also pass the Button props, label and icon noted above each class.'
  )
  return { css: [header, block(':root', variables), ...sections].filter(Boolean).join('\n\n'), classes }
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
