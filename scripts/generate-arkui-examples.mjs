// cspell:words ArkUI ArkTS ets
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { formatGenerated } from './format-generated.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const examplesDirectory = path.join(root, 'registry/arkui-examples')
const registry = JSON.parse(await fs.readFile(path.join(root, 'registry/native-components.json'), 'utf8'))
const components = new Map(registry.components.map(component => [component.id, component]))
const entries = []
for (const file of (await fs.readdir(examplesDirectory)).filter(file => file.endsWith('.json')).sort()) {
  const data = JSON.parse(await fs.readFile(path.join(examplesDirectory, file), 'utf8'))
  if (!Array.isArray(data)) throw new Error(`Expected example array in ${file}`)
  entries.push(...data)
}
const ids = new Set()
const output = {}
const checkOnly = process.argv.includes('--check')
const generatedFiles = new Map()
const galleryImports = []
const galleryCases = []
const galleryOptions = []
const exampleDirectory = path.join(root, 'apps/playground-arkui/harmony/entry/src/main/ets/examples')

for (const entry of entries.sort((a, b) => a.id.localeCompare(b.id))) {
  const component = components.get(entry.id)
  if (!component?.symbols.arkUI || ids.has(entry.id))
    throw new Error(`Unregistered or duplicate ArkUI example: ${entry.id}`)
  if (
    !Array.isArray(entry.imports) ||
    !entry.imports.every(value => typeof value === 'string') ||
    !Array.isArray(entry.state) ||
    !entry.state.every(value => typeof value === 'string') ||
    typeof entry.body !== 'string'
  ) {
    throw new Error(`Malformed ArkUI example: ${entry.id}`)
  }
  ids.add(entry.id)
  const symbol = component.symbols.arkUI
  const exampleName = `ArkUI${symbol.slice('Lumen'.length)}Example`
  const source = await fs.readFile(
    path.join(root, 'packages/arkui/src/main/ets', entry.id === 'theme' ? 'theme' : 'components', `${symbol}.ets`),
    'utf8'
  )
  const api = []
  const publicStart = source.indexOf(`export struct ${symbol} `)
  const publicEnd = source.indexOf('\n}', publicStart)
  if (publicStart < 0 || publicEnd < 0) throw new Error(`Missing ArkUI component declaration: ${symbol}`)
  // Component declarations use an unindented closing brace; sibling exported structs have their own API.
  const publicSource = source.slice(publicStart, publicEnd)
  const sourceLines = publicSource.split('\n')
  for (let lineIndex = 0; lineIndex < sourceLines.length; lineIndex++) {
    let line = sourceLines[lineIndex]
    if (!line.startsWith('  ') || line.startsWith('   ')) continue
    if (line.trimEnd().endsWith('=')) line += ` ${sourceLines[lineIndex + 1]?.trim() ?? ''}`
    // Plain public fields include callback/formatter inputs, not only onChange-style handlers.
    // Decorated local state, storage links and private fields are not constructor inputs.
    if (!line.includes('@Prop') && !line.includes('@BuilderParam') && !/^\s*(?:@Require\s+)?\w+\??\s*:/.test(line))
      continue
    const declaration = line.replace(/@\w+(?:\([^)]*\))?\s*/g, '').trim()
    const match = /^(\w+)\??\s*:\s*(.*)$/.exec(declaration)
    if (!match) continue
    const [, name, signature] = match
    const split = signature.indexOf(' = ')
    const values = split < 0 ? signature : signature.slice(0, split)
    let defaultValue = split < 0 ? 'Optional' : signature.slice(split + 3)
    if (defaultValue.startsWith('lumenNativeLabel(')) defaultValue = 'Localized label'
    if (defaultValue.includes('=> lumenCarouselPosition(')) defaultValue = 'Localized slide position'
    if (line.includes('@Require')) defaultValue = 'Required'
    let description = 'Native component input. See the usage example and package contract.'
    if (name.startsWith('on')) description = 'Host callback; application state and side effects stay in the caller.'
    else if (line.includes('@BuilderParam'))
      description = 'Native content builder preserving child controls and accessibility.'
    else if (name === 'labels') description = 'Localizable labels and value formatters.'
    else if (name === 'isDisabled') description = 'Disables user actions without changing the host value.'
    else if (name === 'readOnly') description = 'Prevents value changes while retaining supported browsing.'
    else if (name === 'fontFamily') description = 'Bundled Lumen font family or host-registered font name.'
    api.push({ name, values, defaultValue, description })
  }
  const extraImports = entry.extraImports ?? []
  if (!Array.isArray(extraImports) || !extraImports.every(value => typeof value === 'string'))
    throw new Error(`Invalid extra imports: ${entry.id}`)
  const code = `import { ${[...new Set(entry.imports)].join(', ')} } from '@santi020k/lumen-arkui'\n${extraImports.join('\n')}\n@Component\nexport struct ${exampleName} {\n${entry.state.map(value => `  ${value}`).join('\n')}\n  build() {\n    Column({ space: 16 }) {\n${entry.body
    .split('\n')
    .map(line => `      ${line}`)
    .join('\n')}\n    }.width('100%')\n  }\n}\n`
  output[entry.id] = { exportName: symbol, code, api }
  const outputPath = path.join(exampleDirectory, `${exampleName}.ets`)
  generatedFiles.set(outputPath, `// Generated by scripts/generate-arkui-examples.mjs. Do not edit.\n${code}`)
  // The application root already provides the one global theme; never nest the theme demo in it.
  if (entry.id === 'theme') continue
  galleryImports.push(`import { ${exampleName} } from './${exampleName}'`)
  galleryOptions.push(`{ value: '${entry.id}', label: '${symbol.slice('Lumen'.length)}' }`)
  galleryCases.push(
    `      ${galleryCases.length === 0 ? 'if' : 'else if'} (this.selected === '${entry.id}') {\n        ${exampleName}()\n      }`
  )
}
const expected = registry.components.filter(component => component.symbols.arkUI).map(component => component.id)
const missing = expected.filter(id => !ids.has(id))
if (missing.length > 0) throw new Error(`Missing ArkUI examples: ${missing.join(', ')}`)
const gallery = `// Generated by scripts/generate-arkui-examples.mjs. Do not edit.\nimport { LumenPicker, LumenFormOption } from '@santi020k/lumen-arkui'\n${galleryImports.join('\n')}\n\nexport const arkuiCatalogOptions: LumenFormOption[] = [${galleryOptions.join(',\n    ')}]\n\n@Component\nexport struct ArkUICatalog {\n  @State selected: string = 'button'\n  private options: LumenFormOption[] = arkuiCatalogOptions\n  build() {\n    Column({ space: 16 }) {\n      LumenPicker({ label: 'Component example', value: this.selected, options: this.options, onValueChange: (value: string) => { this.selected = value } })\n${galleryCases.join('\n')}\n    }.width('100%')\n  }\n}\n`
const galleryPath = path.join(exampleDirectory, 'ArkUICatalog.ets')
generatedFiles.set(galleryPath, gallery)
const docsPath = path.join(root, 'apps/docs/src/data/arkui-components.generated.ts')
generatedFiles.set(
  docsPath,
  formatGenerated(
    path.relative(root, docsPath),
    `// Generated by scripts/generate-arkui-examples.mjs. Do not edit.\ninterface ArkUIComponentExample { exportName: string; code: string; api: { name: string; values: string; defaultValue: string; description: string }[] }\nexport const arkuiComponentExamples: Record<string, ArkUIComponentExample> = ${JSON.stringify(output, null, 2)}\n`
  )
)
for (const [file, content] of generatedFiles) {
  if (checkOnly) {
    const current = await fs.readFile(file, 'utf8').catch(() => '')
    if (current !== content) throw new Error(`ArkUI example output is stale: ${path.relative(root, file)}`)
  } else {
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.writeFile(file, content)
  }
}
process.stdout.write(`Generated ${ids.size} ArkUI examples, native catalog, and documentation API data.\n`)
