import type { Design, mix } from './button-mixer'

type Recipe = ReturnType<typeof mix>

export function buttonClass(name: string) {
  const words = name.toLowerCase().match(/[a-z0-9]+/gu)
  return `btn-${words?.join('-') || 'custom'}`
}

// Keep appearance on the class. Only Lumen's inherited effect variables may
// become global defaults, so a gradient never recolors unrelated buttons.
export function buttonStyles(recipe: Recipe, name: string, global: boolean) {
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
  const block = (selector: string, entries: string[]) =>
    entries.length ? `${selector} {\n  ${entries.join(';\n  ')};\n}` : ''
  return (
    [block(':root', variables), block(`.${name}`, rules)].filter(Boolean).join('\n\n') ||
    '/* This button uses only the Lumen theme defaults. */'
  )
}

function reactButton(recipe: Recipe, name: string) {
  const { props, declarations, icon, label } = recipe
  const inline = !name && declarations.length > 0
  const components = ['Button']
  if (icon) components.push('Icon')
  if (label.startsWith('<TextRoll ')) components.push('TextRoll')
  const lines = [
    `import { ${components.join(', ')} } from '@santi020k/lumen-react'`,
    "import '@santi020k/lumen-react/styles.css'"
  ]
  if (name) lines.push(`import './${name}.css'`)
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

export function buttonSource(recipe: Recipe, design: Design, language: string, name = '') {
  const { props, label, icon } = recipe
  if (language === 'react') return reactButton(recipe, name)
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
